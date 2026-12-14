// Local Google reauthorization for the isolated test only. No ARI or calendar writes.
import { createServer } from "node:http";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { randomBytes } from "node:crypto";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "dotenv";
import { DatabaseSync } from "node:sqlite";
import { GoogleOAuthService } from "../src/modules/integrations/google/google-oauth-service.js";
import { SqliteGoogleTokenStore } from "../src/infrastructure/database/sqlite-google-token-store.js";

process.umask(0o077);
const checkout = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const directory = resolve(checkout, "data/isolated-phone-recovery/calendar-authorization");
await mkdir(directory, { recursive: true, mode: 0o700 });
const env = parse(await readFile(resolve(checkout, "../../.env")));
if (env.GOOGLE_REDIRECT_URI !== "http://localhost:3000/api/integrations/google/callback") throw new Error("Unexpected callback; review required");
const keyPath = resolve(directory, "encryption.key");
let key: string;
try { key = (await readFile(keyPath, "utf8")).trim(); }
catch (error) {
  if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  key = randomBytes(32).toString("hex");
  await writeFile(keyPath, key, { mode: 0o600, flag: "wx" });
}
const db = new DatabaseSync(resolve(directory, "authorization.sqlite"));
db.exec("CREATE TABLE IF NOT EXISTS google_calendar_tokens (region_id TEXT NOT NULL, tenant_id TEXT NOT NULL, encrypted_token TEXT NOT NULL, updated_at TEXT NOT NULL, PRIMARY KEY(region_id,tenant_id))");
const tenant = "tenant-yibo-7001-audio-recovery";
const oauth = new GoogleOAuthService({clientId:env.GOOGLE_CLIENT_ID,clientSecret:env.GOOGLE_CLIENT_SECRET,redirectUri:env.GOOGLE_REDIRECT_URI,stateSigningKey:key},new SqliteGoogleTokenStore(db,"US",key));
const csrf = randomBytes(32).toString("hex");
const page = (body: string) => `<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"><title>YIBO test calendar</title><style>body{font:18px system-ui;background:#f2f9ff;color:#18374d;max-width:650px;margin:70px auto;padding:24px}main{background:white;padding:32px;border:1px solid #d5e8f6;border-radius:18px}button{font:inherit;padding:14px 20px;background:#246ca4;color:white;border:0;border-radius:8px}</style></head><body><main>${body}</main></body></html>`;
const server = createServer(async (req,res) => {
 res.setHeader("Cache-Control","no-store");res.setHeader("Referrer-Policy","same-origin");res.setHeader("X-Content-Type-Options","nosniff");
 if (!['localhost:3000','127.0.0.1:3000'].includes(req.headers.host??'')) {res.writeHead(403).end();return;}
 try {
  const url=new URL(req.url??'/', 'http://localhost:3000');
  if(req.method==='GET'&&['/','/connect'].includes(url.pathname)) {
   res.setHeader('Content-Type','text/html');res.end(page(`<h1>Reconnect the YIBO test calendar</h1><p>The audio test passed. Google requires a fresh sign-in before we can test booking.</p><p>Use the Google account that owns <strong>YIBO Test Appointments</strong>. This saves authorization only in a separate local test store. It does not book appointments or change calendar settings.</p><form method="post" action="http://localhost:3000/connect"><input type="hidden" name="csrf" value="${csrf}"><button>Continue to Google</button></form>`));return;
  }
  if(req.method==='POST'&&url.pathname==='/connect') {
   if(req.headers.origin!=='http://localhost:3000') {res.writeHead(403,{'Content-Type':'text/html'}).end(page('<h1>Please reopen the connection page</h1><p>The sign-in request could not be verified. <a href="http://localhost:3000/connect">Open a fresh connection page</a> and try again.</p>'));return;}
   let body='';for await(const chunk of req){body+=chunk;if(body.length>1024){res.writeHead(413).end();return;}}
   if(new URLSearchParams(body).get('csrf')!==csrf){res.writeHead(403).end();return;}
   const target=oauth.authorizationUrl(tenant,'http://localhost:3000/');if(!target)throw Error('Unavailable');
   res.writeHead(303,{Location:target}).end();return;
  }
  if(req.method==='GET'&&url.pathname==='/api/integrations/google/callback') {
   const completed=await oauth.completeAuthorization(url.searchParams.get('code')??'',url.searchParams.get('state')??'');
   res.setHeader('Content-Type','text/html');
   res.end(page(completed?'<h1>Google reconnected</h1><p>The authorization is saved in the isolated local test store. Return to the chat so we can verify the test calendar before enabling booking.</p>':'<h1>Connection not completed</h1><p>No working authorization was saved by this attempt. Return to the chat for help.</p>'));
   console.log(completed?'Isolated Google authorization saved.':'Google authorization not completed.');return;
  }
  res.writeHead(404).end();
 } catch {res.writeHead(500,{'Content-Type':'text/plain'}).end('Connection could not be completed. Return to the chat.');console.log('Local authorization request failed; sensitive details suppressed.');}
});
server.on('error',()=>{console.error('Local authorization listener unavailable; no existing service was stopped.');db.close();process.exitCode=1;});
server.listen(3000,'localhost',()=>console.log('Local reconnection page ready: http://localhost:3000'));
for(const signal of ['SIGINT','SIGTERM'] as const)process.once(signal,()=>{server.close(()=>{db.close();process.exit(0);});});
