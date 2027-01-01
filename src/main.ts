import "dotenv/config";
import { bookingRecoveryTask } from "./operations/booking-recovery-task.js";
import { buildConfiguredApplication } from "./bootstrap/build-configured-application.js";
import { acquireInstanceLock } from "./bootstrap/instance-lock.js";
import { registerPhoneProbe } from "./api/routes/health.js";
import { createApiServer } from "./api/index.js";

const releaseInstanceLock = process.env.YIBO_INSTANCE_LOCK === "1"
  ? acquireInstanceLock(process.env.YIBO_INSTANCE_LOCK_PATH?.trim() || "data/yibo-instance.lock")
  : undefined;

const port = Number(process.env.PORT ?? 3000);
const host = process.env.HOST?.trim() || "127.0.0.1";
const application = await buildConfiguredApplication({
  environment: process.env,
  enableAsteriskTelephony: true,
  ...(process.env.YIBO_TENANT_ID?.trim() ? { tenantId: process.env.YIBO_TENANT_ID.trim() } : {}),
});
const server = await createApiServer(application);

if (process.env.YIBO_PRIVATE_BETA === "1" && host === "127.0.0.1") {
  registerPhoneProbe(server, () => application.telephony.isConnected?.() === true);
}
await server.listen({ port, host });
console.log(`YIBO API listening on ${host}:${port}`);
console.log(`Local tenant: ${application.tenantId}`);

const stuckBookingRecovery = setInterval(bookingRecoveryTask(
  () => application.appointments.recoverStuckBookings(application.tenantId),
), 60_000);
stuckBookingRecovery.unref();

let stopping = false;
const shutdown = async () => {
  if (stopping) return;
  stopping = true;
  clearInterval(stuckBookingRecovery);
  await application.telephony.close?.();
  await server.close();
  releaseInstanceLock?.();
};
process.once("SIGINT", () => { void shutdown(); });
process.once("SIGTERM", () => { void shutdown(); });
