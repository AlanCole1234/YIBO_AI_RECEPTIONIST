import { operationalLog } from "../shared/observability/operational-log.js";

/** Do not queue another sweep behind a slow provider, or log provider payloads. */
export function bookingRecoveryTask(recover: () => Promise<{ held: string[] }>, log = operationalLog) {
  let running = false;
  return async () => {
    if (running) {
      log("calendar.recovery.still_running");
      return;
    }
    running = true;
    try {
      const { held } = await recover();
      if (held.length) log("calendar.recovery.held", { sampleCount: held.length });
    } catch {
      log("calendar.recovery.failed", { code: "RUNTIME_ERROR" });
    } finally {
      running = false;
    }
  };
}
