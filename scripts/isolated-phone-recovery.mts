/** Local 7001 recovery. Default is an offline check; --connect is an explicit activation. */
import { readFile, mkdir, lstat } from "node:fs/promises";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { randomBytes } from "node:crypto";
import { parse } from "dotenv";
import { buildConfiguredApplication } from "../src/bootstrap/build-configured-application.js";
import { buildAsteriskIntegration } from "../src/bootstrap/asterisk-integration.js";
import { acquireInstanceLock } from "../src/bootstrap/instance-lock.js";
import { createApiServer } from "../src/api/index.js";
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
const releaseLock = acquireInstanceLock(resolve(stateDirectory, "instance.lock"));
let phase = "local preparation";
let shutdown: (() => Promise<void>) | undefined;
try {
  // Deliberately never inherit process.env, Google, email, or the working database.
  const environment: NodeJS.ProcessEnv = {
    YIBO_RUNTIME: connect ? "openai-realtime" : "in-memory",
    YIBO_DATABASE_US: resolve(stateDirectory, "audio-test.sqlite"),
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
  business.tenantId = "tenant-yibo-7001-audio-recovery";
  business.businessId = "business-yibo-7001-audio-recovery";
  business.name = "YIBO Isolated Audio Test";
  business.locations[0]!.name = business.name;
  const telephony = connect ? buildAsteriskIntegration(environment) : undefined;
  const app = await buildConfiguredApplication({
    environment, tenantId: business.tenantId, businesses: [business], enableAsteriskTelephony: false,
    ...(telephony ? { telephonyGateway: telephony.telephony, voiceGateway: telephony.voice } : {}),
  });
  const config = await app.agentConfiguration.get(business.tenantId);
  if (!config) throw new Error("Missing test agent configuration");
  config.enabledTools = [];
  for (const policy of Object.values(config.toolPolicies.channels)) {
    policy.enabledTools = []; policy.toolChoice = "auto"; policy.parallelToolCalls = false;
  }
  config.identity.instructions = "This is an isolated audio connection test. Clearly say that bookings and calendar changes are unavailable in this test. Help the caller test hearing, speech, interruptions, and goodbye. Never claim to book or change an appointment.";
  await app.agentConfiguration.update(business.tenantId, config);
  const server = await createApiServer(app);
  shutdown = async () => { await app.telephony.close?.(); await server.close(); releaseLock(); };
  const health = await server.inject({ method: "GET", url: "/api/health" });
  if (health.statusCode !== 200) throw new Error("Local health check failed");
  if (!connect) {
    console.log("PASS: isolated database, agent configuration, and API health. No credentials loaded, no ARI subscription, no provider requests. Booking/transfer tools disabled.");
    await shutdown();
  } else {
    phase = "local API listener";
    await server.listen({ host: "127.0.0.1", port: 3114 });
    phase = "isolated ARI subscription";
    await telephony!.client.connect();
    console.log("Isolated 7001 audio test connected; API 127.0.0.1:3114, RTP 50500–50509. Booking and transfers disabled. Ctrl-C stops this test only.");
    for (const signal of ["SIGINT", "SIGTERM"] as const) process.once(signal, () => { void shutdown!().then(() => process.exit(0)); });
  }
} catch {
  // Provider exceptions may contain sensitive URLs: never print raw errors.
  console.error(`Recovery stopped during ${phase}. No raw provider error displayed.`);
  if (shutdown) await shutdown().catch(() => undefined);
  releaseLock();
  process.exitCode = 1;
}
