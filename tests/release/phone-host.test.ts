import { execFileSync, spawnSync } from "node:child_process";
import { readFileSync, mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it } from "vitest";

it("preflights the phone host template and a restored synthetic regional database offline", () => {
  const root = mkdtempSync(join(tmpdir(), "yibo-host-test-"));
  const source = join(root, "source.sqlite");
  const snapshot = join(root, "snapshot");
  const restored = join(root, "restored");
  const config = join(root, "phone.env");
  const env = { PATH: process.env.PATH, DOTENV_CONFIG_PATH: "/dev/null" };
  const node = (args: string[]) => execFileSync(process.execPath, args, { env, stdio: "pipe", encoding: "utf8" });
  try {
    node(["--import", "tsx", "--input-type=module", "-e", `
      import { DEVELOPMENT_US_BUSINESS } from "./src/app/development-fixtures.ts";
      import { upgradeBusinessProfile } from "./src/modules/business/index.ts";
      import { openRegionalDatabase, migrateDatabase, seedBusiness } from "./src/infrastructure/database/regional-database.ts";
      const db = openRegionalDatabase("US", process.argv[1]);
      migrateDatabase(db);
      seedBusiness(db, upgradeBusinessProfile(structuredClone(DEVELOPMENT_US_BUSINESS)));
      db.close();
    `, source]);
    const blank = "deploy/aws/phone-beta/phone.env.example";
    const preflight = "scripts/release-preflight.mjs";
    expect(spawnSync(process.execPath, ["--env-file=" + blank, preflight], { env }).status).toBe(1);
    const fields: Record<string, string> = {
      YIBO_TENANT_ID: "tenant-yibo-demo-us", YIBO_DATABASE_US: source,
      YIBO_DASHBOARD_ORIGIN: "https://beta.example.test",
      GOOGLE_REDIRECT_URI: "https://beta.example.test/api/integrations/google/callback",
      YIBO_ADMIN_SESSION_KEY: "s".repeat(32), YIBO_TOKEN_ENCRYPTION_KEY: "a".repeat(64),
      ASTERISK_ARI_URL: "http://10.0.0.1:8088", YIBO_ASTERISK_MEDIA_HOST: "10.0.0.2",
      YIBO_ASTERISK_MEDIA_PORT_START: "20000", YIBO_ASTERISK_MEDIA_PORT_END: "20009",
      YIBO_EMAIL_FROM: "test@example.test",
    };
    const writeConfig = () => writeFileSync(config, readFileSync(blank, "utf8")
      .replace(/^([A-Z_]+)=(.*)$/gm, (_, key, value) => key + "=" + (fields[key] ?? (value || "synthetic"))), { mode: 0o600 });
    writeConfig();
    const run = (...args: string[]) => node(["--env-file=" + config, ...args]);
    expect(run(preflight)).toContain("Release preflight passed");
    const cli = ["--import", "tsx", "src/cli/database-backup.ts"];
    run(...cli, "create", "--regions", "US", "--directory", snapshot, "--release", "a".repeat(40));
    run(...cli, "verify", "--directory", snapshot);
    run(...cli, "restore", "--snapshot", snapshot, "--directory", restored);
    fields.YIBO_DATABASE_US = join(restored, "us.sqlite");
    writeConfig();
    expect(run(preflight)).toContain("Release preflight passed");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}, 20_000);
