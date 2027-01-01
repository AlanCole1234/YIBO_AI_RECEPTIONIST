import { expect, it, vi } from "vitest";
import { bookingRecoveryTask } from "../../src/operations/booking-recovery-task.js";

it("reports slow, failed and held recoveries without queuing sweeps or disclosing private details", async () => {
  const log = vi.fn();
  const recover = vi.fn(async () => ({ held: ["private-id"] }))
    .mockRejectedValueOnce(Error("private-error"));
  const run = bookingRecoveryTask(recover, log);
  const first = run();
  await run();
  await first;
  await run();
  expect(recover).toHaveBeenCalledTimes(2);
  expect(log.mock.calls).toEqual([
    ["calendar.recovery.still_running"],
    ["calendar.recovery.failed", { code: "RUNTIME_ERROR" }],
    ["calendar.recovery.held", { sampleCount: 1 }],
  ]);
});
