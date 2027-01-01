import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { chmodSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as wait } from "node:timers/promises";
import { migrateDatabase, openRegionalDatabase } from "../../src/infrastructure/database/regional-database.js";
import { provisionBusiness } from "../../src/cli/provision-business.js";
import { completeStarter, starterForm } from "../../dashboard/src/services/first-business.js";
import { createRegionalBackup, restoreRegionalBackup, verifyRegionalBackup } from "../../src/operations/regional-backup.js";
import { checkBackup } from "../../deploy/aws/phone-beta/backup-preflight.mjs";
import { checkHost } from "../../deploy/aws/phone-beta/preflight.mjs";
import { collect, publish, fresh, enoughSpace } from "../../deploy/aws/phone-beta/monitor.mjs";

process.umask(0o077);
const root = realpathSync(mkdtempSync(join(tmpdir(),"yibo-host-drill-")));
const dbPath = join(root,"us.sqlite"), snapshot = join(root,"snapshot"), restored = join(root,"restored");
const tenantId = "sunrise", email = "owner@example.test", password = randomUUID();
const release = "b".repeat(40);
const host = "127.0.0.1";
const socket = createServer();
socket.listen(0,host);
await once(socket,"listening");
const port = (socket.address() as {port:number}).port;
socket.close();
await once(socket,"close");
const origin = "http://" + host + ":" + port;
const env = {
  PATH:process.env.PATH, DOTENV_CONFIG_PATH:"/dev/null", YIBO_REGION:"US", YIBO_TENANT_ID:tenantId,
  YIBO_DATABASE_US:dbPath, YIBO_INSTANCE_LOCK:"1", YIBO_INSTANCE_LOCK_PATH:join(root,"phone.lock"),
  YIBO_DASHBOARD_ORIGIN:origin, HOST:host, PORT:String(port), YIBO_RUNTIME:"in-memory",
  YIBO_PRIVATE_BETA:"1", YIBO_HOSTED_VOICE_LAB:"0", YIBO_BACKUP_ROOT:root, YIBO_RELEASE_SHA:release,
};
const settings = { ...env, NODE_ENV:"production", PORT:"3000", YIBO_DASHBOARD_ORIGIN:"https://beta.example.test",
  GOOGLE_REDIRECT_URI:"https://beta.example.test/api/integrations/google/callback",
  ASTERISK_ARI_URL:"http://10.1.1.1:8088", YIBO_ASTERISK_MEDIA_HOST:"10.1.1.2", ASTERISK_ARI_APPLICATION:"yibo-beta-sunrise" };
let child: ReturnType<typeof spawn> | undefined;
let cookie = "";
const args = ["--import","tsx","src/main.ts"];
async function start(path: string) {
  cookie = "";
  child = spawn(process.execPath,args,{ env:{...env,YIBO_DATABASE_US:path},stdio:["ignore","pipe","ignore"] });
  // Only probe this child's listener after its own startup message.
  let ready = false;
  child.stdout!.on("data", data => { if (String(data).includes("YIBO API listening")) ready = true; });
  for(let i=0;i<160 && !ready && child.exitCode===null;i++) await wait(50);
  assert(ready, "disposable API failed to start");
  const login = await fetch(origin+"/api/auth/login",{method:"POST",headers:{origin,"content-type":"application/json"},
    body:JSON.stringify({email,password}),signal:AbortSignal.timeout(3000)});
  assert.equal(login.status,200);
  cookie = login.headers.get("set-cookie")!.split(";")[0]!;
}
async function stop(signal: NodeJS.Signals) {
  if (!child || child.exitCode!==null || child.signalCode) return;
  const ended = once(child,"exit");
  child.kill(signal);
  const timer = setTimeout(()=>child?.kill("SIGKILL"),4000);
  try { const [,actual] = await ended; if(signal==="SIGTERM") assert.equal(actual,null); }
  finally { clearTimeout(timer); child=undefined; }
}
async function request(url:string,method="GET",body?:object) {
  const response = await fetch(origin+url,{method,signal:AbortSignal.timeout(5000),
    headers:{origin,cookie,"if-match":'"1"',"idempotency-key":"sample-host-drill",...(body?{"content-type":"application/json"}:{})},
    body:body?JSON.stringify(body):undefined});
  assert(response.ok, url+" "+response.status);
  return response.json() as Promise<any>;
}
try {
  const db = openRegionalDatabase("US",dbPath);
  migrateDatabase(db);
  await provisionBusiness(db,{tenantId,region:"US",name:"Sunrise Studio",phone:"+19155550140",email,password});
  db.close();
  checkHost(settings,root);
  for (const override of [{HOST:"0.0.0.0"},{YIBO_INSTANCE_LOCK:"0"},{YIBO_TENANT_ID:"unknown"},
    {ASTERISK_ARI_URL:"http://203.0.113.3:8088"},{ASTERISK_ARI_APPLICATION:"yibo-accept001-isolated"},
    {GOOGLE_REDIRECT_URI:"https://other.example.test/api/integrations/google/callback"}])
    assert.throws(()=>checkHost({...settings,...override},root));
  chmodSync(dbPath,0o644);
  assert.throws(()=>checkHost(settings,root));
  chmodSync(dbPath,0o600);
  await start(dbPath);
  const duplicate = spawnSync(process.execPath,args,{env,encoding:"utf8",timeout:5000});
  assert.equal(duplicate.status,1);
  assert(duplicate.stderr.includes("Could not acquire instance lock"));
  const config = "/api/admin/business-configuration";
  const initial = (await request(config)).configuration;
  const configuration = completeStarter(initial,{...starterForm(initial)!, street:"101 Example Street",city:"El Paso",
    person:"Jordan Sample",days:[0,1,2,3,4,5,6]},"staff");
  await request(config,"PUT",{configuration});
  const customer = await request("/api/customers","POST",{phone:"+12025550139",name:"Taylor Example"});
  const startAt = new Date().toISOString().slice(0,10);
  const appointmentTime = new Date(Date.parse(startAt+"T16:00:00Z")+7*86400000).toISOString();
  const booking = await request("/api/appointments","POST",{customerId:customer.id,employeeId:"staff",
    locationId:"default",serviceId:"visit",startAt:appointmentTime});
  const verifyBooking = async () => {
    const item = await request("/api/locations/default/appointments/"+booking.id);
    assert.equal(item.status,"CONFIRMED");
    assert.equal(item.startAt,appointmentTime);
    assert.equal(item.customerId,customer.id);
  };
  await verifyBooking();
  const manifest = await createRegionalBackup({sources:[{region:"US",path:dbPath}],directory:snapshot,release});
  await verifyRegionalBackup(snapshot);
  const fetchLocal = (url:string, options:RequestInit)=>fetch(origin+new URL(url).pathname,options);
  const space = {bavail:900000,bsize:4096,blocks:1000000};
  const backup = { ...env, YIBO_BACKUP_REGIONS:"US" };
  checkBackup(backup,root,root,()=>space);
  assert.throws(()=>checkBackup({...backup,YIBO_TENANT_ID:"other"},root,root,()=>space),/WRONG_WORKSPACE/);
  assert.throws(()=>checkBackup(backup,root,root,()=>({...space,bavail:1})),/LOW_SPACE/);
  const monitoring = await collect(env,fetchLocal,()=>space,()=>"failed");
  assert.deepEqual(monitoring,{ApiHealthy:1,PhoneConnected:0,DatabaseHealthy:1,DiskHealthy:1,BackupFresh:0,BackupJobHealthy:0});
  const receipt = {sources:[dbPath],createdAt:manifest.createdAt,release};
  writeFileSync(join(root,"last-upload.json"),JSON.stringify(receipt));
  assert(!fresh(receipt,dbPath,release,Date.parse(receipt.createdAt)+91*60000));
  assert(!fresh(receipt,dbPath,release,Date.parse(receipt.createdAt)-1000));
  assert(!fresh(receipt,"different",release,Date.now()));
  assert(!fresh(receipt,dbPath,"c".repeat(40),Date.now()));
  assert(!enoughSpace({...space,bavail:10000}));
  const good = await collect(env,async(url:string)=>url.endsWith("/phone")?new Response(null,{status:204}):Response.json({status:"ok"}),()=>space,()=>"success");
  assert(Object.values(good).every(n=>n===1));
  const alarms = JSON.parse(readFileSync("deploy/aws/phone-beta/alarms.json","utf8")).Resources;
  const calls:string[][]=[];
  publish(good,"beta-01","us-west-2",(_cmd:string,params:string[])=>calls.push(params));
  assert.equal(calls.length,1);
  const command = calls[0]!;
  const data = JSON.parse(command[command.indexOf("--metric-data")+1]!);
  assert.equal(data.length,6);
  for(const metric of data){
    assert.deepEqual(metric.Dimensions,[{Name:"Host",Value:"beta-01"}]);
    const alarm=alarms[metric.MetricName+"Alarm"].Properties;
    assert.equal(alarm.MetricName,metric.MetricName);
    assert.equal(alarm.TreatMissingData,"breaching");
    assert.equal(alarm.EvaluationPeriods,2);
  }
  await stop("SIGKILL");
  const down = await collect({...env,YIBO_DATABASE_US:join(root,"absent.sqlite")},async()=>{throw Error();},()=>({...space,bavail:1}),()=>{throw Error();});
  assert(Object.values(down).every(n=>n===0));
  await start(dbPath);
  await verifyBooking();
  await stop("SIGTERM");
  await restoreRegionalBackup(snapshot,restored);
  await verifyRegionalBackup(restored);
  checkHost({...settings,YIBO_INSTANCE_LOCK_PATH:join(restored,"phone.lock"),YIBO_DATABASE_US:join(restored,"us.sqlite")},restored);
  await start(join(restored,"us.sqlite"));
  await verifyBooking();
  await stop("SIGTERM");
  await verifyRegionalBackup(snapshot);
  console.log("Isolated private beta recovery drill passed");
} finally {
  await stop("SIGKILL");
  rmSync(root,{force:true,recursive:true});
}
