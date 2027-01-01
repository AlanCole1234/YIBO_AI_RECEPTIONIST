import { randomUUID } from "node:crypto";
import type { DatabaseSync } from "node:sqlite";
import { starterBusiness } from "../app/starter-business.js";
import { DEVELOPMENT_BUSINESS, DEVELOPMENT_US_BUSINESS } from "../app/development-fixtures.js";
import { AdminCredentialService, ScryptPasswordHasher } from "../modules/auth/index.js";
import { normalizePhoneNumber } from "../modules/business/domain/validate-business-profile.js";
import { upgradeBusinessProfile } from "../modules/business/index.js";
import { SqliteAdminIdentityRepository } from "../infrastructure/database/sqlite-admin-identity-repository.js";
import { numberConflict, withWriteTransaction } from "../infrastructure/database/regional-database.js";
import type { RegionId } from "../shared/types/identifiers.js";

export async function provisionBusiness(database: DatabaseSync, input: {
  tenantId: string; region: RegionId; name: string; phone: string; email: string; password: string;
}) {
  const { tenantId, region } = input;
  const name = input.name.trim();
  const phone = normalizePhoneNumber(input.phone);
  const reserved = [DEVELOPMENT_BUSINESS, DEVELOPMENT_US_BUSINESS];
  if (!/^[a-z0-9][a-z0-9_-]{0,63}$/.test(tenantId) || reserved.some(item => item.tenantId === tenantId))
    throw Error("Choose a new business ID using lowercase letters, numbers, underscores or hyphens.");
  if (!name || name.length > 120 || !phone || !input.phone.trim().startsWith("+"))
    throw Error("Provide a business name and an international number starting with +.");
  if (reserved.some(item => item.locations.some(location => location.calledNumbers.includes(phone))))
    throw Error("This number is reserved.");
  const profile = upgradeBusinessProfile(starterBusiness({ tenantId, region, name, businessId: randomUUID() }, phone));
  const identities = new SqliteAdminIdentityRepository(database, region);
  // Hash before acquiring the writer lock. Insert all three records atomically, without awaiting inside SQLite.
  const credentials = new AdminCredentialService({
    findByEmail: (id, email) => identities.findByEmail(id, email),
    async save(identity) {
      withWriteTransaction(database, () => {
        if (database.prepare("SELECT 1 FROM businesses WHERE region_id=? AND tenant_id=?").get(region, tenantId))
          throw Error("Business already exists. No changes made.");
        if (numberConflict(database, region, tenantId, [phone])) throw Error("Number already assigned. No changes made.");
        database.prepare("INSERT INTO businesses(region_id, tenant_id, business_id, profile_json) VALUES (?, ?, ?, ?)")
          .run(region, tenantId, profile.businessId, JSON.stringify(profile));
        database.prepare("INSERT INTO called_numbers(region_id, tenant_id, location_id, phone) VALUES (?, ?, ?, ?)")
          .run(region, tenantId, "default", phone);
        identities.saveSync(identity);
      });
    },
  }, new ScryptPasswordHasher(), () => `admin-${randomUUID()}`);
  return credentials.create({ tenantId, email: input.email, password: input.password, roles: ["owner"] });
}
