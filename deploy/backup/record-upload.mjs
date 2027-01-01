// Called only after snapshot verification and a zero restic exit.
import { readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { randomUUID } from "node:crypto";

try {
  const root = process.env.YIBO_BACKUP_ROOT;
  const manifest = JSON.parse(readFileSync(join(process.argv[2], "manifest.json"), "utf8"));
  const sources = manifest.databases.map(({region}) => process.env["YIBO_DATABASE_" + region]);
  const temp = join(root, ".uploaded-" + randomUUID());
  writeFileSync(temp, JSON.stringify({ createdAt: manifest.createdAt, release: manifest.release, sources }),
    { mode: 0o600, flag: "wx", flush: true });
  renameSync(temp, join(root, "last-upload.json"));
} catch {
  console.error('{"event":"backup.failed","code":"UPLOAD_STATUS_UNAVAILABLE"}');
  process.exitCode = 1;
}
