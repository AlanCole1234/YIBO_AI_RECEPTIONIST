import { execFileSync } from "node:child_process";
import { expect, it } from "vitest";

it("isolates two provisioned owner workspaces on a shared regional SQLite database", () => {
  const output = execFileSync(process.execPath, ["--import", "tsx", "tests/fixtures/two-workspaces.ts"], {
    encoding: "utf8", env: { PATH: process.env.PATH }, timeout: 25000,
  });
  expect(output).toContain("Two independent owner workspaces verified");
}, 30000);
