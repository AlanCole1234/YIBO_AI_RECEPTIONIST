/** Isolated 7001 booking acceptance. Explicit activation replaces the audio-only test, never production. */
import { readFile, mkdir, lstat } from "node:fs/promises";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { randomBytes } from "node:crypto";
import { parse } from "dotenv";
import { buildConfiguredApplication } from "../src/bootstrap/build-configured-application.js";
import { buildAsteriskIntegration } from "../src/bootstrap/asterisk-integration.js";
import { acquireInstanceLock } from "../src/bootstrap/instance-lock.js";
import { createApiServer } from "../src/api/index.js";
import { startIsolatedAriWatchdog } from "./isolated-ari-watchdog.mjs";
import { isolatedTestCalendar } from "./isolated-test-calendar.mjs";
import { DEVELOPMENT_US_BUSINESS } from "../src/app/development-fixtures.js";

const applicationName = "yibo-accept001-isolated";
const checkout = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const stateDirectory = resolve(checkout, "data/isolated-phone-recovery");
const args = process.argv.slice(2);
if (args.length > 1 || args.some(arg => !["--check", "--connect"].includes(arg))) {
  console.error("Use --check (offline, default) or --connect (activates the isolated phone application).");
  process.exit(1);
}
const connect = args.includes("--connect");
process.umask(0o077);
await mkdir(stateDirectory, { recursive: true, mode: 0o700 });
const metadata = await lstat(stateDirectory);
if (!metadata.isDirectory() || metadata.isSymbolicLink() || (metadata.mode & 0o077)) {
  console.error("Recovery directory must be private, mode 0700, and not a symlink.");
  process.exit(1);
}
const releaseLock = acquireInstanceLock(resolve(stateDirectory, connect ? "instance.lock" : "booking-check.lock"));
let watchdog: ReturnType<typeof startIsolatedAriWatchdog> | undefined;
let phase = "local preparation";
let shutdown: (() => Promise<void>) | undefined;
try {
  // Deliberately never inherit process.env, Google, email, or the working database.
  const environment: NodeJS.ProcessEnv = {
    YIBO_RUNTIME: connect ? "openai-realtime" : "in-memory",
    YIBO_DATABASE_US: resolve(stateDirectory, "booking-test.sqlite"),
    YIBO_REGION: "US",
    YIBO_ADMIN_SESSION_KEY: randomBytes(32).toString("hex"),
    YIBO_DASHBOARD_ORIGIN: "http://127.0.0.1:3114",
    YIBO_CALL_RECORDING: "off", YIBO_OUTBOUND_DIALING: "off",
    YIBO_EXTERNAL_TRANSFER: "off", YIBO_CALL_MAX_MINUTES: "5",
  };
  if (connect) {
    phase = "private connection settings";
    const source = parse(await readFile(resolve(checkout, "../../.env")));
    for (const key of ["OPENAI_API_KEY", "ASTERISK_ARI_URL", "ASTERISK_ARI_USERNAME", "ASTERISK_ARI_PASSWORD", "YIBO_ASTERISK_MEDIA_HOST"]) {
      if (!source[key]?.trim()) throw new Error("Required private connection setting missing");
      environment[key] = source[key].trim();
    }
    environment.ASTERISK_ARI_APPLICATION = applicationName;
    environment.YIBO_ASTERISK_MEDIA_PORT_START = "50500";
    environment.YIBO_ASTERISK_MEDIA_PORT_END = "50509";
    const origin = new URL(environment.ASTERISK_ARI_URL!);
    if (origin.username || origin.password || origin.search || !["http:", "https:"].includes(origin.protocol)) throw new Error("Invalid ARI URL");
    phase = "read-only ARI inventory";
    // Inventory only: never steal an existing subscription or join an active test.
    for (const resource of ["applications", "channels", "bridges"]) {
      const response = await fetch(new URL(`/ari/${resource}`, origin), {
        headers: { Authorization: `Basic ${Buffer.from(`${environment.ASTERISK_ARI_USERNAME}:${environment.ASTERISK_ARI_PASSWORD}`).toString("base64")}` },
        signal: AbortSignal.timeout(5000), redirect: "error",
      });
      if (!response.ok) throw new Error("ARI inventory failed");
      const values = await response.json() as Array<{ name?: string }>;
      if (!Array.isArray(values) || (resource === "applications"
        ? values.some(value => value.name === applicationName) : values.length > 0)) throw new Error("PBX is busy or application already owned");
    }
  }
  phase = "isolated application setup";
  const business = structuredClone(DEVELOPMENT_US_BUSINESS);
  business.tenantId = "tenant-yibo-7001-booking-recovery";
  business.businessId = "business-yibo-7001-booking-recovery";
  business.name = "YIBO Isolated Booking Test";
  business.locations[0]!.name = business.name;
  const calendar = connect ? await isolatedTestCalendar(checkout, business.tenantId) : undefined;
  const telephony = connect ? buildAsteriskIntegration(environment) : undefined;
  const app = await buildConfiguredApplication({
    environment, tenantId: business.tenantId, businesses: [business], enableAsteriskTelephony: false,
    ...(calendar ? { calendar: calendar.adapter } : {}),
    ...(telephony ? { telephonyGateway: telephony.telephony, voiceGateway: telephony.voice } : {}),
  });
  const config = app.agentConfiguration.recommended("en-US",business.name,"gpt-realtime-2.1");
  config.enabledTools = config.enabledTools.filter(tool => tool !== "transfer_to_human");
  for (const policy of Object.values(config.toolPolicies.channels)) {
    policy.enabledTools = policy.enabledTools.filter(tool => config.enabledTools.includes(tool));
    policy.parallelToolCalls = false;
  }
  config.identity.instructions += "\nThis is an isolated booking acceptance test using YIBO Test Appointments, not a live business. Use synthetic contact details. Book only after the caller confirms the exact date, time, and America/Denver timezone. Allow rescheduling and cancellation only of the caller's appointment from this test. Never transfer the call. Explain that a successful booking creates a clearly labeled test event. Ask the caller to cancel their test appointment before finishing.";
  await app.agentConfiguration.update(business.tenantId, config);
  const server = await createApiServer(app);
  shutdown = async () => { watchdog?.stop(); await app.telephony.close?.(); await server.close(); releaseLock(); };
  const health = await server.inject({ method: "GET", url: "/api/health" });
  if (health.statusCode !== 200) throw new Error("Local health check failed");
  if (!connect) {
    console.log("PASS: isolated database, agent configuration, and API health. No credentials loaded, no ARI subscription, no provider requests. Booking configuration ready; transfers disabled.");
    await shutdown();
  } else {
    phase = "local API listener";
    await server.listen({ host: "127.0.0.1", port: 3114 });
    phase = "isolated ARI subscription";
    await telephony!.client.connect();
    watchdog = startIsolatedAriWatchdog({
      registered: async () => {
        const response = await fetch(new URL("/ari/applications", environment.ASTERISK_ARI_URL!), {
          headers: { Authorization: `Basic ${Buffer.from(`${environment.ASTERISK_ARI_USERNAME}:${environment.ASTERISK_ARI_PASSWORD}`).toString("base64")}` },
          signal: AbortSignal.timeout(5000), redirect: "error",
        });
        if (!response.ok) throw new Error("ARI inventory unavailable");
        const apps = await response.json() as Array<{ name: string }>;
        if (!Array.isArray(apps)) throw new Error("Invalid inventory");
        return apps.some(app => app.name === applicationName);
      },
      reconnect: async () => { telephony!.client.close(); await telephony!.client.connect(); },
      report: event => console.log(JSON.stringify({ event, timestamp: new Date().toISOString() })),
    });
    console.log("Isolated 7001 booking test connected; API 127.0.0.1:3114, RTP 50500–50509. Verified test-calendar booking enabled; transfers disabled. Ctrl-C stops this test only.");
    for (const signal of ["SIGINT", "SIGTERM"] as const) process.once(signal, () => { void shutdown!().then(() => process.exit(0)); });
  }
} catch {
  // Provider exceptions may contain sensitive URLs: never print raw errors.
  console.error(`Recovery stopped during ${phase}. No raw provider error displayed.`);
  if (shutdown) await shutdown().catch(() => undefined);
  releaseLock();
  process.exitCode = 1;
}
