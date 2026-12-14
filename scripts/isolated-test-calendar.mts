import { readFile } from 'node:fs/promises';
import { DatabaseSync } from 'node:sqlite';
import { resolve } from 'node:path';
import { parse } from 'dotenv';
import { SqliteGoogleTokenStore } from '../src/infrastructure/database/sqlite-google-token-store.js';
import { GoogleOAuthService } from '../src/modules/integrations/google/google-oauth-service.js';
import { GoogleCalendarAdapter } from '../src/modules/integrations/google/google-calendar-adapter.js';

/** Existing isolated grant, in-memory refresh, one verified test calendar and tenant. */
export async function isolatedTestCalendar(checkout: string, tenantId: string) {
 const env = parse(await readFile(resolve(checkout,'../../.env')));
 const directory=resolve(checkout,'data/isolated-phone-recovery/calendar-authorization');
 const key=(await readFile(resolve(directory,'encryption.key'),'utf8')).trim();
 const db=new DatabaseSync(resolve(directory,'authorization.sqlite'),{readOnly:true});
 let token: import("../src/modules/integrations/google/contracts.js").GoogleToken | null;
 try {token=await new SqliteGoogleTokenStore(db,'US',key).get('tenant-yibo-7001-audio-recovery');} finally {db.close();}
 const oauth=new GoogleOAuthService({clientId:env.GOOGLE_CLIENT_ID,clientSecret:env.GOOGLE_CLIENT_SECRET,redirectUri:env.GOOGLE_REDIRECT_URI,stateSigningKey:key},{get:async id=>id===tenantId?token:null,save:async(id,value)=>{if(id!==tenantId)throw Error('Wrong tenant');token=value;}});
 const access=await oauth.accessToken(tenantId);
 const calendarId=env.GOOGLE_CALENDAR_ID;
 if(!access||!calendarId)throw Error('Test authorization unavailable');
 const base=`https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calendarId)}/events`;
 const metadata=await fetch(base+'?maxResults=1&fields=summary,timeZone,accessRole',{headers:{authorization:`Bearer ${access}`},signal:AbortSignal.timeout(10000)});
 if(!metadata.ok)throw Error('Cannot verify test calendar');
 const info=await metadata.json() as {summary?:string;timeZone?:string;accessRole?:string};
 if(info.summary!=='YIBO Test Appointments'||!['owner','writer'].includes(info.accessRole??''))throw Error('Calendar identity/access mismatch');
 const owned = new Set<string>();
 const guardedFetch: typeof fetch=async(input,init)=>{
  const url=new URL(String(input));const method=init?.method??'GET';
  if(url.origin!=='https://www.googleapis.com')throw Error('Unexpected provider');
  if(url.pathname==='/calendar/v3/freeBusy'&&method==='POST') {
   const body=JSON.parse(String(init?.body));
   if(body.items?.length!==1||body.items[0].id!==calendarId)throw Error('Wrong freebusy target');
  } else if(url.href.split('?')[0]===base&&method==='GET') {
   if(!url.searchParams.get('privateExtendedProperty')?.startsWith('yiboOperationId='))throw Error('Unscoped event search');
  } else if(url.href.split('?')[0]===base&&method==='POST') {
   const body=JSON.parse(String(init?.body));
   if(body.extendedProperties?.private?.yiboTenantId!==tenantId||!body.id||!body.extendedProperties.private.yiboAppointmentId)throw Error('Wrong event owner');
   body.summary='[YIBO TEST] 7001 recovery — Consultation';body.description='Isolated YIBO booking acceptance. Synthetic test appointment.';
   owned.add(body.id);
   init={...init,body:JSON.stringify(body)};
  } else if(url.href.split('?')[0].startsWith(base+'/')&&['GET','PATCH','DELETE'].includes(method)) {
   const id=decodeURIComponent(url.pathname.slice(new URL(base).pathname.length+1));
   if(!owned.has(id))throw Error('Event is outside this test run');
  } else throw Error('Calendar operation not allowed');
  return fetch(input,{...init,redirect:'error',signal:AbortSignal.timeout(10000)});
 };
 const adapter=new GoogleCalendarAdapter({resolve:async query=>query.tenantId===tenantId&&query.locationId==='default'
  ? {ok:true,value:{calendarId,timezone:'America/Denver',source:'location'}} : {ok:false,error:{code:'CALENDAR_NOT_CONFIGURED'}}},oauth,guardedFetch);
 return {adapter,calendarTimezone:info.timeZone,
  async readOwned(id:string) {
   if(!owned.has(id))throw Error('Not test-owned');
   const access=await oauth.accessToken(tenantId);if(!access)throw Error('Authorization unavailable');
   const response=await guardedFetch(base+'/'+encodeURIComponent(id),{headers:{authorization:`Bearer ${access}`}});
   if([404,410].includes(response.status))return null;
   if(!response.ok)throw Error('Owned event read failed');
   return await response.json() as {id:string;status?:string;summary?:string;start:{dateTime:string;timeZone?:string};end:{dateTime:string};extendedProperties?:{private?:{yiboTenantId?:string}}};
  }
 };
}
