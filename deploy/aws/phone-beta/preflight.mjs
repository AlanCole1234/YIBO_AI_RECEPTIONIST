// Additional host checks for the single-business phone unit. No network or writes.
import { lstatSync, realpathSync } from "node:fs";
import { isIPv4 } from "node:net";
import { dirname, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { pathToFileURL } from "node:url";

function privateAddress(host) {
  if (!isIPv4(host)) return false;
  const [a,b] = host.split(".").map(Number);
  return a === 10 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168)
    || (a === 100 && b >= 64 && b <= 127);
}

export function checkHost(env, root = "/var/lib/yibo") {
  const check = (value, code) => { if (!value) throw Error(code); };
  check(env.NODE_ENV === "production" && env.HOST === "127.0.0.1" && env.PORT === "3000"
    && env.YIBO_PRIVATE_BETA === "1" && env.YIBO_HOSTED_VOICE_LAB === "0", "PRIVATE_API_REQUIRED");
  check(env.YIBO_INSTANCE_LOCK === "1" && env.YIBO_INSTANCE_LOCK_PATH === resolve(root, "phone.lock"), "LOCK_REQUIRED");
  check(new URL(env.GOOGLE_REDIRECT_URI).origin === env.YIBO_DASHBOARD_ORIGIN && !env.GOOGLE_CALENDAR_ID, "CHECK_CALENDAR_ORIGIN");
  check(privateAddress(new URL(env.ASTERISK_ARI_URL).hostname) && privateAddress(env.YIBO_ASTERISK_MEDIA_HOST), "PRIVATE_PBX_REQUIRED");
  check(/^yibo-beta-[a-z0-9-]+$/.test(env.ASTERISK_ARI_APPLICATION) && !env.ASTERISK_ARI_APPLICATION.includes("7001"), "DEDICATED_APP_REQUIRED");
  const region = env.YIBO_REGION, id = env.YIBO_TENANT_ID;
  check(["US","MX"].includes(region) && id && !["tenant-yibo-demo","tenant-yibo-demo-us"].includes(id), "PROVISIONED_BUSINESS_REQUIRED");
  const path = env["YIBO_DATABASE_" + region];
  check(path === resolve(root, region.toLowerCase() + ".sqlite") && realpathSync(path) === path
    && lstatSync(path).isFile() && (lstatSync(path).mode & 0o077) === 0
    && (lstatSync(dirname(path)).mode & 0o077) === 0, "PRIVATE_STORAGE_REQUIRED");
  const db = new DatabaseSync(path, {readOnly:true});
  try {
    const rows = db.prepare("SELECT tenant_id, region_id, profile_json FROM businesses").all();
    check(rows.length === 1 && rows[0].tenant_id === id && rows[0].region_id === region, "DEDICATED_DATABASE_REQUIRED");
    const profile = JSON.parse(rows[0].profile_json);
    check(profile.active && profile.tenantId === id && profile.region === region, "INACTIVE_BUSINESS");
    check(db.prepare("SELECT 1 FROM admin_users, json_each(admin_users.roles_json) WHERE region_id=? AND tenant_id=? AND active=1 AND json_each.value='owner'").get(region,id), "OWNER_REQUIRED");
    check(db.prepare("PRAGMA quick_check").get().quick_check === "ok" && !db.prepare("PRAGMA foreign_key_check").get(), "CHECK_DATABASE");
  } finally { db.close(); }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await import("../../../scripts/release-preflight.mjs");
  try {
    checkHost(process.env);
    console.log("Private beta host checks passed");
  } catch (error) {
    const code = /^[A-Z_]+$/.test(error.message) ? error.message : "CHECK_PRIVATE_CONFIGURATION";
    console.error("Private beta preflight failed: " + code);
    process.exitCode = 1;
  }
}
