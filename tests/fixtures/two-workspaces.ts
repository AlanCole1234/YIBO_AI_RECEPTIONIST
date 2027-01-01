import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { buildConfiguredApplication } from "../../src/bootstrap/build-configured-application.js";
import { createApiServer } from "../../src/api/index.js";
import { provisionBusiness } from "../../src/cli/provision-business.js";
import { openRegionalDatabase, migrateDatabase, seedBusiness } from "../../src/infrastructure/database/regional-database.js";
import { SqliteCallRepository } from "../../src/infrastructure/database/sqlite-call-repository.js";
import { SignedAdminSession } from "../../src/modules/auth/index.js";
import { InMemoryCalendarAdapter, type GoogleOAuthService } from "../../src/modules/integrations/index.js";
import { completeStarter, starterForm } from "../../dashboard/src/services/first-business.js";
import { starterBusiness } from "../../src/app/starter-business.js";

const directory = mkdtempSync(join(tmpdir(), "yibo-two-businesses-"));
const path = join(directory, "test.sqlite");
const db = openRegionalDatabase("US", path);
const origin = "http://localhost:5173";
const environment = { YIBO_DATABASE_US: path, YIBO_REGION: "US", YIBO_DASHBOARD_ORIGIN: origin, YIBO_RUNTIME: "in-memory", GOOGLE_CALENDAR_ID: "legacy@example.test" };
// Shared session issuer ensures a valid session for the wrong business reaches the tenant guard.
const adminSession = new SignedAdminSession(randomUUID());
const accounts = [
  { tenantId: "sunrise", name: "Sunrise Studio", phone: "+19155550140" },
  { tenantId: "mesa", name: "Mesa Workshop", phone: "+19155550141" },
].map(item => ({ ...item, region: "US" as const, email: "owner@example.test", password: randomUUID() }));
const servers: Awaited<ReturnType<typeof createApiServer>>[] = [];
const configUrl = "/api/admin/business-configuration";
const visits = "/api/locations/default/appointments";
const time = "2027-01-06T16:00:00.000Z";

async function workspace(account: typeof accounts[number]) {
  const { tenantId, name, phone } = account;
  const calendarId = tenantId + "@example.test";
  const googleOAuth = {
    status: async () => ({ configured: true, connected: true }),
    verifyCalendarAccess: async (tenant: string, id: string) => tenant === tenantId && id === calendarId ? "accessible" : "forbidden",
  } as unknown as GoogleOAuthService;
  const app = await buildConfiguredApplication({ tenantId, environment, adminSession, googleOAuth,
    calendar: new InMemoryCalendarAdapter(), clock: { now: () => new Date("2027-01-01T17:00:00Z") } });
  const server = await createApiServer(app);
  servers.push(server);
  const login = (password: string) => server.inject({ method: "POST", url: "/api/auth/login",
    headers: { origin }, payload: { email: account.email, password } });
  const signedIn = await login(account.password);
  assert.equal(signedIn.statusCode, 200);
  assert.equal(signedIn.json().principal.tenantId, tenantId);
  const cookie = String(signedIn.headers["set-cookie"]).split(";")[0]!;
  const request = (url: string, method: "GET" | "PUT" | "POST" = "GET", payload?: object, session = cookie,
    key = "same-booking-key", version = 1) => server.inject({ method, url, payload,
      headers: { origin, cookie: session, "if-match": '"'+version+'"', "idempotency-key": key } });
  const get = async (url: string) => {
    const response = await request(url);
    assert.equal(response.statusCode, 200, url);
    return response.json();
  };
  const initial = (await get(configUrl)).configuration;
  assert.equal(initial.name, name);
  assert.equal(initial.locations[0].defaultCalendarId, undefined);
  const configuration = completeStarter(initial, { ...starterForm(initial)!, street: "1 Test Street",
    city: "El Paso", service: name + " visit", person: name + " staff" }, "staff");
  configuration.locations[0]!.defaultCalendarId = calendarId;
  assert.equal((await request(configUrl, "PUT", { configuration })).statusCode, 200);
  const customer = await request("/api/customers", "POST", { name: name + " example", phone: "+12025550135" });
  assert.equal(customer.statusCode, 200);
  const customerId = customer.json().id;
  const booking = { locationId: "default", customerId, serviceId: "visit", employeeId: "staff", startAt: time };
  const created = await request("/api/appointments", "POST", booking);
  assert.equal(created.statusCode, 201, created.statusCode === 201 ? "" : created.json().error?.code);
  const appointmentId = created.json().id;
  const state = tenantId === "sunrise" ? "COMPLETED" : "FAILED";
  await new SqliteCallRepository(db, "US").create({ callId: tenantId + "-test", tenantId, locationId: "default",
    createdAt: time, updatedAt: time, from: "+12025550135", to: phone, state });
  return { name, tenantId, calendarId, login, request, get, cookie, customerId, appointmentId, booking, state };
}
try {
  migrateDatabase(db);
  for (const account of accounts) await provisionBusiness(db, account);
  const first = accounts[0]!, second = accounts[1]!;
  await assert.rejects(provisionBusiness(db, { ...first, email: "other@example.test" }), /already exists/);
  await assert.rejects(provisionBusiness(db, { ...first, tenantId: "third", phone: "+1 (915) 555-0140" }), /already assigned/);
  db.exec("CREATE TRIGGER fail_owner BEFORE INSERT ON admin_users BEGIN SELECT RAISE(ABORT, 'test owner failure'); END");
  await assert.rejects(provisionBusiness(db, { ...first, tenantId: "third", phone: "+19155550142" }), /test owner failure/);
  db.exec("DROP TRIGGER fail_owner");
  for (const table of ["businesses", "called_numbers", "admin_users"])
    assert.equal(db.prepare("SELECT COUNT(*) AS total FROM " + table).get()?.total, 2);
  seedBusiness(db, starterBusiness({ tenantId: first.tenantId, region: "US", businessId: "old", name: "Outdated" }, "+19155550143"));
  assert.equal(db.prepare("SELECT COUNT(*) AS total FROM called_numbers").get()?.total, 2);
  await assert.rejects(buildConfiguredApplication({ environment, tenantId: "unknown" }), /Unknown bootstrap tenant/);
  const a = await workspace(first), b = await workspace(second);
  assert.notEqual(a.customerId, b.customerId);
  assert.notEqual(a.appointmentId, b.appointmentId);
  for (const [own, other, wrong] of [[a,b,second], [b,a,first]] as const) {
    assert.equal((await own.login(wrong.password)).statusCode, 401);
    assert.equal((await own.request("/api/auth/me", "GET", undefined, "yibo_admin_session=%")).statusCode, 401);
    assert.equal((await own.request("/api/auth/logout", "POST", {}, other.cookie)).statusCode, 403);
    assert.equal((await own.request("/api/auth/me", "GET", undefined, other.cookie)).statusCode, 401);
    for (const route of [configUrl, "/api/configuration", "/api/admin/recent-calls", "/api/office/directory",
      "/api/admin/locations/default/calendars", "/api/customers", "/api/business"]) {
      assert.equal((await own.request(route, "GET", undefined, other.cookie)).statusCode, 403, route);
      assert(!JSON.stringify(await own.get(route)).includes(other.name), route);
    }
    assert.equal((await own.request("/api/customers?tenantId=" + other.tenantId)).statusCode, 400);
    assert.equal((await own.request("/api/customers", "POST", { phone: "+12025550136", tenant_id: other.tenantId })).statusCode, 400);
    assert.equal((await own.request(configUrl, "PUT", { configuration: (await own.get(configUrl)).configuration }, other.cookie)).statusCode, 403);
    const duplicate = (await own.get(configUrl)).configuration;
    duplicate.locations[0].calledNumbers = [wrong.phone.replace("+1", "+1 ")];
    assert.equal((await own.request(configUrl, "PUT", { configuration: duplicate }, own.cookie, "number", 2)).statusCode, 409);
    assert.equal((await own.get("/api/customers")).customers.length, 1);
    const customer = "/api/customers/" + other.customerId;
    assert.equal((await own.request(customer)).statusCode, 404);
    assert.equal((await own.request(customer, "PUT", { name: "Changed" })).statusCode, 404);
    assert.deepEqual((await own.get(customer + "/appointments")).appointments, []);
    const item = visits + "/" + other.appointmentId;
    assert.equal((await own.request(item)).statusCode, 404);
    assert.equal((await own.request(item + "/cancel", "POST", {}, own.cookie, "cancel-example")).statusCode, 404);
    assert.equal((await own.request(item + "/reschedule", "POST", { startAt: "2027-01-06T17:00:00Z" }, own.cookie, "move-example")).statusCode, 404);
    assert.equal((await own.request("/api/appointments", "POST", { ...own.booking, customerId: other.customerId,
      startAt: "2027-01-06T17:00:00Z" }, own.cookie, "other-customer")).statusCode, 404);
    assert.equal((await own.request("/api/admin/locations/default/calendar", "PUT",
      { calendarId: other.calendarId }, own.cookie, "calendar", 2)).statusCode, 409);
    assert.deepEqual((await own.get("/api/admin/recent-calls")).calls, [{ state: own.state, createdAt: time }]);
  }
  for (const own of [a,b]) {
    const appointment = await own.get(visits + "/" + own.appointmentId);
    assert.equal(appointment.customerId, own.customerId);
    assert.equal(appointment.startAt, time);
    assert.equal(appointment.status, "CONFIRMED");
    assert.equal((await own.get("/api/customers/" + own.customerId)).name, own.name + " example");
    assert.equal((await own.get("/api/admin/locations/default/calendars")).defaultCalendarId, own.calendarId);
    assert.equal((await own.get(configUrl)).version, 2);
    const saved = accounts.find(item => item.tenantId === own.tenantId)!;
    assert.deepEqual((await own.get(configUrl)).configuration.locations[0].calledNumbers, [saved.phone]);
    assert.equal(db.prepare("SELECT tenant_id FROM called_numbers WHERE phone=?").get(saved.phone)?.tenant_id, own.tenantId);
  }
  console.log("Two independent owner workspaces verified");
} finally {
  for (const server of servers) await server.close();
  db.close();
  rmSync(directory, { recursive: true, force: true });
}
