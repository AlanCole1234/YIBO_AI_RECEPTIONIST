import { mkdir, mkdtemp, writeFile } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';import {fileURLToPath} from 'node:url';
import {randomUUID} from 'node:crypto';
import { isolatedTestCalendar } from './isolated-test-calendar.mjs';
import { buildConfiguredApplication } from '../src/bootstrap/build-configured-application.js';
import { resolvedAiCapabilities } from "../src/modules/business/index.js";
import { DEVELOPMENT_US_BUSINESS } from '../src/app/development-fixtures.js';
import { normalizeDateTimeForTimezone } from '../src/modules/scheduling/domain/time.js';

process.umask(0o077);
const checkout=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const root=resolve(checkout,'data/isolated-phone-recovery');await mkdir(root,{recursive:true,mode:0o700});
const run=await mkdtemp(resolve(root,'booking-check-'));
const tenant='tenant-yibo-calendar-check-'+randomUUID();
let phase='calendar verification';let cleanup:undefined|(()=>Promise<void>);
try {
 const calendar=await isolatedTestCalendar(checkout,tenant);
 const business=structuredClone(DEVELOPMENT_US_BUSINESS);business.tenantId=tenant;business.businessId=tenant;business.name='YIBO Isolated Booking Test';
 const location = business.locations[0]!;
 location.aiCapabilities = { ...resolvedAiCapabilities(location), afterHoursBehavior: "BOOK",
   transferToHuman: false, sendAppointmentEmails: false };
 const app=await buildConfiguredApplication({environment:{YIBO_RUNTIME:'in-memory',YIBO_DATABASE_US:resolve(run,'test.sqlite'),YIBO_REGION:'US'},tenantId:tenant,businesses:[business],calendar:calendar.adapter,enableAsteriskTelephony:false});
 const customer=await app.customers.findOrCreateByPhone({tenantId:tenant,phone:'+19155550123',name:'Alex Test'});if(!customer.ok)throw Error('Synthetic customer failed');
 // Prefer an exact 09:00 and 10:00 weekday pair; skip unavailable days, never change either requested time.
 let starts:string[]=[];let date='';
 phase='availability';
 for(let offset=2;offset<23;offset++) {
  const day=new Date(Date.now()+offset*86400000);if([0,6].includes(day.getUTCDay()))continue;
  date=day.toISOString().slice(0,10);
  const times=['09:00','10:00'].map(t=>normalizeDateTimeForTimezone(date+'T'+t,'America/Denver')?.toISOString());
  if(times.some(t=>!t))throw Error('Time resolution failed');
  let available=true;
  for(const startAt of times){const result=await app.scheduling.validateSlot({tenantId:tenant,locationId:'default',serviceId:'consultation',employeeId:'employee-us-1',startAt:startAt!});if(!result.ok)available=false;}
  if(available){starts=times as string[];break;}
 }
 if(starts.length!==2)throw Error('No available exact-time pair');
 phase='phone tool preparation';
 const config = app.agentConfiguration.recommended("en-US", business.name, "gpt-realtime-2.1");
 await app.agentConfiguration.update(tenant, config);
 const context = { tenantId: tenant, locationId: "default", customerId: customer.value.id, callId: randomUUID(), turnSequence: 1 };
 const agent = await app.agents.prepare({ ...context, channel: "phone" });
 if (!agent.ok) throw Error("Agent unavailable");
 const tool = async (name: "update_customer" | "check_availability" | "create_appointment", args: Record<string, string>) => {
   const result = await agent.value.toolExecutor.execute(context, { name, arguments: args, toolCallId: randomUUID() });
   if (!result.ok) {
     console.log("Create result code:", result.error.code);
     throw Error("Tool failed");
   }
   return result.data as { requestedSlot?: { slotReference: string }; confirmed?: boolean; startAt?: string };
 };
 phase = "contact";
 await tool("update_customer", { name: "Alex Test", phone: "+19155550123" });
 phase = "exact time check";
 const choice = await tool("check_availability", {
   service: "Consultation", dateExpression: date, requestedLocalDateTime: date + "T09:00",
 });
 if (!choice.requestedSlot?.slotReference) throw Error("Missing verified slot");
 phase = "booking";
 context.turnSequence++;
 const result = await tool("create_appointment", { slotReference: choice.requestedSlot.slotReference });
 const rows = await app.appointments.listUpcomingAppointments(context);
 if (rows.length !== 1) throw Error("Unexpected appointment count");
 const original = rows[0]!;
 let latest = original;
 await writeFile(resolve(run,'owned-appointment.json'),JSON.stringify({tenantId:tenant,appointmentId:original.id,externalEventId:original.externalCalendarEventId}),{mode:0o600});
 cleanup=async()=>{const r=await app.appointments.cancelAppointment({tenantId:tenant,locationId:'default',appointmentId:original.id,idempotencyKey:'cleanup-'+tenant});if(!r.ok)throw Error('Cleanup failed');};
 if (!result.confirmed || result.startAt !== starts[0] || original.status !== "CONFIRMED" || original.startAt !== starts[0]) {
   throw Error("Agent and stored booking differ");
 }
 console.log("PASS: phone tools verified contact, exact slot and one confirmed database row.");
 const assertEvent=async(start:string)=>{const event=await calendar.readOwned(original.externalCalendarEventId!);if(!event||event.id!==original.externalCalendarEventId||new Date(event.start.dateTime).toISOString()!==start||event.extendedProperties?.private?.yiboTenantId!==tenant||!event.summary?.startsWith('[YIBO TEST]'))throw Error('Event verification failed');};
 await assertEvent(starts[0]!);
 console.log('PASS: booked exact 09:00 America/Denver; Google instant matches UTC storage.');
 phase='rescheduling';
 const moved=await app.appointments.rescheduleAppointment({tenantId:tenant,locationId:'default',appointmentId:original.id,startAt:starts[1]!,idempotencyKey:'move-'+tenant});if(!moved.ok)throw Error('Move failed');latest=moved.value;
 if(latest.externalCalendarEventId!==original.externalCalendarEventId)throw Error('Identity changed');await assertEvent(starts[1]!);
 console.log('PASS: rescheduled to exact 10:00 America/Denver; same Google event.');
 phase='cancellation';await cleanup();cleanup=undefined;
 const event=await calendar.readOwned(original.externalCalendarEventId!);if(event&&event.status!=='cancelled')throw Error('Event still active');
 console.log('PASS: cancellation verified; test event is no longer active.');
 await writeFile(resolve(run,'result.json'),JSON.stringify({passed:true,date,timezone:'America/Denver',calendarTimezone:calendar.calendarTimezone,booking:'09:00',rescheduling:'10:00',cancelled:true}),{mode:0o600});
 console.log('Live calendar lifecycle passed. No voice connection or production configuration changed.');
} catch (error) {
 if(error instanceof Error)console.log('Failure class:',error.name,'database constraint:',/constraint/i.test(error.message),'guard rejection:',/Calendar operation not allowed|Wrong event owner|Unscoped event search|Event is outside/i.test(error.message));
 console.error('Test stopped during '+phase+'; raw provider details suppressed.');
 if(cleanup){try{await cleanup();console.log('Owned test appointment cancelled after failure.');}catch{console.error('Test cleanup needs review; ownership manifest retained in private run directory.');}}
 process.exitCode=1;
}
