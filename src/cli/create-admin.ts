import { provisionBusiness } from "./provision-business.js";
import { SqliteBusinessRepository } from "../infrastructure/database/sqlite-business-repository.js";
import { randomUUID } from "node:crypto";
import { stdin, stdout } from "node:process";
import { DEVELOPMENT_BUSINESS, DEVELOPMENT_US_BUSINESS } from "../app/development-fixtures.js";
import { ADMIN_ROLES, AdminCredentialService, isAdminRole, ScryptPasswordHasher, type AdminRole } from "../modules/auth/index.js";
import { SqliteAdminIdentityRepository } from "../infrastructure/database/sqlite-admin-identity-repository.js";
import { migrateDatabase, openRegionalDatabase, seedBusiness } from "../infrastructure/database/regional-database.js";
import type { RegionId } from "../shared/types/identifiers.js";

const options = parseArguments(process.argv.slice(2));
const profile = [DEVELOPMENT_BUSINESS, DEVELOPMENT_US_BUSINESS]
  .find((candidate) => candidate.tenantId === options.tenantId && candidate.region === options.region);
if (process.env.YIBO_REGION?.trim() && process.env.YIBO_REGION.trim() !== options.region)
  throw Error("Configured region does not match the requested business.");
if (process.env.YIBO_TENANT_ID?.trim() && process.env.YIBO_TENANT_ID.trim() !== options.tenantId)
  throw Error("Configured business does not match the requested business.");

const password = await readSecret("Password (minimum 12 characters): ");
const database = openRegionalDatabase(options.region);
try {
  migrateDatabase(database);
  if (options.starter) {
    await provisionBusiness(database, { ...options.starter, tenantId: options.tenantId, region: options.region,
      email: options.email, password });
    stdout.write("Created business and owner. Sign in to complete setup.\n");
  } else {
    if (profile) seedBusiness(database, profile);
    const business = await new SqliteBusinessRepository(database, options.region).findByTenantId(options.tenantId);
    if (!business?.active || business.region !== options.region || business.tenantId !== options.tenantId)
      throw Error("Unknown or inactive business.");
    const service = new AdminCredentialService(
      new SqliteAdminIdentityRepository(database, options.region), new ScryptPasswordHasher(), () => `admin-${randomUUID()}`,
    );
    await service.create({ tenantId: options.tenantId, email: options.email, password, roles: [options.role] });
    stdout.write("Created account for the selected business.\n");
  }
} finally {
  database.close();
}

function parseArguments(values: string[]): { tenantId: string; email: string; region: RegionId; role: AdminRole; starter?: { name: string; phone: string } } {
  const valueFor = (name: string): string | undefined => {
    const index = values.indexOf(name);
    return index < 0 ? undefined : values[index + 1];
  };
  const tenantId = valueFor("--tenant")?.trim();
  const email = valueFor("--email")?.trim();
  const region = valueFor("--region")?.toUpperCase();
  const role = valueFor("--role") ?? "tenant_admin";
  if (!tenantId || !email || (region !== "MX" && region !== "US")
    || !isAdminRole(role)) {
    throw new Error(`Usage: pnpm admin:create --tenant <id> --region <MX|US> --email <email> [--role ${ADMIN_ROLES.join("|")}]`);
  }
  if (values.includes("--new-business") || values.includes("--phone")) {
    const name = valueFor("--new-business")?.trim();
    const phone = valueFor("--phone")?.trim();
    if (!name || name.startsWith("--") || !phone || values.includes("--role"))
      throw Error("For a new owner include --new-business <name> and --phone <international number>, without --role.");
    return { tenantId, email, region, role: "owner", starter: { name, phone } };
  }
  return { tenantId, email, region, role };
}

async function readSecret(prompt: string): Promise<string> {
  if (!stdin.isTTY || typeof stdin.setRawMode !== "function") throw new Error("admin:create requires an interactive terminal");
  stdout.write(prompt);
  stdin.setRawMode(true);
  stdin.resume();
  stdin.setEncoding("utf8");
  return new Promise((resolve, reject) => {
    let value = "";
    const cleanup = () => { stdin.setRawMode(false); stdin.pause(); stdin.removeListener("data", onData); };
    const onData = (chunk: string) => {
      for (const character of chunk) {
        if (character === "\u0003") { cleanup(); stdout.write("\n"); reject(new Error("Cancelled")); return; }
        if (character === "\r" || character === "\n") { cleanup(); stdout.write("\n"); resolve(value); return; }
        if (character === "\u007f" || character === "\b") {
          if (value) { value = value.slice(0, -1); stdout.write("\b \b"); }
        } else { value += character; stdout.write("*"); }
      }
    };
    stdin.on("data", onData);
  });
}
