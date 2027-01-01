import { execFileSync } from "node:child_process";
import { readFileSync, statfsSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { DatabaseSync } from "node:sqlite";

function healthy(check) {
  try { return check() ? 1 : 0; } catch { return 0; }
}

export function enoughSpace({ bavail, bsize, blocks }) {
  return bavail * bsize >= 1024 ** 3 && bavail >= blocks * 0.15;
}

export function fresh(receipt, source, release, now) {
  const age = now - Date.parse(receipt.createdAt);
  return age >= 0 && age <= 90 * 60_000 && /^[a-f0-9]{40}$/.test(release) &&
    receipt.release === release && receipt.sources.length === 1 && receipt.sources[0] === source;
}

async function probe(fetcher, path) {
  try {
    const response = await fetcher("http://127.0.0.1:3000" + path, {
      redirect: "error", signal: AbortSignal.timeout(4000),
    });
    if (path === "/internal/phone") return Number(response.status === 204);
    return Number(response.status === 200 && (await response.json()).status === "ok");
  } catch { return 0; }
}

export async function collect(env, fetcher = fetch, disk = statfsSync, execute = execFileSync) {
  const dbPath = env["YIBO_DATABASE_" + env.YIBO_REGION];
  const root = env.YIBO_BACKUP_ROOT;
  const [ApiHealthy, PhoneConnected] = await Promise.all([
    probe(fetcher, "/api/health"), probe(fetcher, "/internal/phone"),
  ]);
  const DatabaseHealthy = healthy(() => {
    const db = new DatabaseSync(dbPath, { readOnly: true });
    try {
      return db.prepare("SELECT 1 FROM businesses WHERE region_id=? AND tenant_id=?")
        .get(env.YIBO_REGION, env.YIBO_TENANT_ID);
    } finally { db.close(); }
  });
  const DiskHealthy = healthy(() => enoughSpace(disk(dbPath)) && enoughSpace(disk(root)));
  const BackupFresh = healthy(() => fresh(JSON.parse(readFileSync(join(root, "last-upload.json"), "utf8")),
    dbPath, env.YIBO_RELEASE_SHA, Date.now()));
  const BackupJobHealthy = healthy(() => execute("/usr/bin/systemctl",
    ["show", "yibo-backup.service", "--property=Result", "--value"],
    { timeout: 3000, encoding: "utf8", stdio: ["ignore","pipe","ignore"] }).trim() === "success");
  return { ApiHealthy, PhoneConnected, DatabaseHealthy, DiskHealthy, BackupFresh, BackupJobHealthy };
}

export function publish(metrics, host, region, execute = execFileSync) {
  if (!/^[a-z0-9-]{1,48}$/.test(host ?? "") || !/^[a-z]{2}-[a-z-]+-\d+$/.test(region ?? "")) throw Error("monitor settings");
  const data = Object.entries(metrics).map(([MetricName, Value]) => ({
    MetricName, Value, Unit: "Count", Dimensions: [{ Name: "Host", Value: host }],
  }));
  execute("/usr/local/bin/aws", ["cloudwatch", "put-metric-data", "--region", region,
    "--namespace", "YIBO/PrivateBeta", "--metric-data", JSON.stringify(data), "--no-cli-pager"],
    { timeout: 15000, stdio: "ignore" });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const metrics = await collect(process.env);
    console.log(JSON.stringify(metrics));
    if (process.argv[2] === "--publish") publish(metrics, process.env.YIBO_MONITOR_HOST, process.env.AWS_REGION);
    if (Object.values(metrics).includes(0)) process.exitCode = 1;
  } catch {
    console.error("YIBO monitoring failed");
    process.exitCode = 1;
  }
}
