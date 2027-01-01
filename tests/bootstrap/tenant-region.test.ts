import { execFileSync } from "node:child_process";
import { it } from "vitest";

it("rejects a mismatched region before opening or seeding either database", () => {
  execFileSync(process.execPath, ["--import", "tsx", "--input-type=module", "-e", `
    import assert from "node:assert/strict";
    import { buildConfiguredApplication } from "./src/bootstrap/build-configured-application.ts";
    await assert.rejects(buildConfiguredApplication({
      tenantId: "tenant-yibo-demo-us",
      environment: { YIBO_REGION: "MX", YIBO_DATABASE_US: ":memory:", YIBO_DATABASE_MX: ":memory:" },
    }), /YIBO_REGION does not match/);
  `], { stdio: "pipe" });
});
