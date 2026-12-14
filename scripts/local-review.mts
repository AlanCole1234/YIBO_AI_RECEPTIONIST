// Isolated review server: in-memory data, no .env, no live providers.
import { readFile } from "node:fs/promises";
import { resolve, extname, sep } from "node:path";
import { buildApplication } from "../src/bootstrap/index.js";
import { createApiServer } from "../src/api/index.js";
import { DEVELOPMENT_US_BUSINESS } from "../src/app/development-fixtures.js";
const port = 5185;
const app = buildApplication({ tenantId: DEVELOPMENT_US_BUSINESS.tenantId, businesses: [DEVELOPMENT_US_BUSINESS],
  environment: { YIBO_RUNTIME: "in-memory", YIBO_DASHBOARD_ORIGIN: `http://127.0.0.1:${port}` } });
await app.adminAuth.credentials.create({ tenantId: app.tenantId, email: "review@yibo.test", password: "LocalReviewOnly!2026", roles: ["tenant_admin"] });
const server = await createApiServer(app);
const root = resolve("dashboard/dist");
server.get("/", async (_req, reply) => reply.type("text/html").send(await readFile(resolve(root, "index.html"))));
server.get<{ Params: { '*': string } }>("/assets/*", async (req, reply) => {
  const path = resolve(root, "assets", req.params['*']);
  if (!path.startsWith(root + sep)) return reply.code(404).send();
  const type = ({ '.js': 'application/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' } as Record<string,string>)[extname(path)] ?? 'application/octet-stream';
  try { return reply.type(type).send(await readFile(path)); } catch { return reply.code(404).send(); }
});
await server.listen({ host: "127.0.0.1", port });
console.log("Isolated YIBO review: http://127.0.0.1:5185 — synthetic data only");
for (const signal of ["SIGTERM", "SIGINT"] as const) process.once(signal, () => { void server.close(); });
