import { lstatSync, realpathSync, statfsSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { DatabaseSync } from "node:sqlite";
import { enoughSpace } from "./monitor.mjs";

// Do not fill the writer's disk or silently archive another workspace.
export function checkBackup(env, data = "/var/lib/yibo", root = "/var/lib/yibo-backups", disk = statfsSync) {
  const region = env.YIBO_BACKUP_REGIONS;
  if (!["US","MX"].includes(region) || !env.YIBO_TENANT_ID || !/^[a-f0-9]{40}$/.test(env.YIBO_RELEASE_SHA ?? ""))
    throw Error("BAD_CONFIGURATION");
  const path = join(data, region.toLowerCase() + ".sqlite");
  if (env.YIBO_BACKUP_ROOT !== root || env["YIBO_DATABASE_"+region] !== path ||
      realpathSync(root) !== root || realpathSync(path) !== path || !lstatSync(root).isDirectory() ||
      (lstatSync(root).mode & 0o077) || !lstatSync(path).isFile()) throw Error("BAD_STORAGE");
  const db = new DatabaseSync(path, {readOnly:true});
  try {
    const rows = db.prepare("SELECT tenant_id, region_id FROM businesses").all();
    if (rows.length !== 1 || rows[0].tenant_id !== env.YIBO_TENANT_ID || rows[0].region_id !== region)
      throw Error("WRONG_WORKSPACE");
    const bytes = db.prepare("PRAGMA page_count").get().page_count * db.prepare("PRAGMA page_size").get().page_size;
    const free = disk(root);
    // Keep both the alarm reserve and room for a temporary copy during verification.
    if (!enoughSpace({...free, bavail: free.bavail - Math.ceil(2 * bytes / free.bsize)})) throw Error("LOW_SPACE");
  } finally { db.close(); }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try { checkBackup(process.env); }
  catch (error) {
    const code = /^[A-Z_]+$/.test(error.message) ? error.message : "BACKUP_PREFLIGHT_FAILED";
    console.error(JSON.stringify({event:"backup.failed",code}));
    process.exitCode = 1;
  }
}
