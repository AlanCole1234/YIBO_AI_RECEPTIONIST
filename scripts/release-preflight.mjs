import { existsSync, statSync } from "node:fs";

import { isAbsolute } from "node:path";
import { DatabaseSync } from "node:sqlite";

const env = process.env;
const errors = [];
const required = [
  "YIBO_TENANT_ID",
  "YIBO_REGION",
  "OPENAI_API_KEY",
  "GOOGLE_CLIENT_ID",
  "GOOGLE_CLIENT_SECRET",
  "GOOGLE_REDIRECT_URI",
  "YIBO_TOKEN_ENCRYPTION_KEY",
  "YIBO_ADMIN_SESSION_KEY",
  "YIBO_DASHBOARD_ORIGIN",
  "RESEND_API_KEY",
  "YIBO_EMAIL_FROM",
  "ASTERISK_ARI_URL",
  "ASTERISK_ARI_APPLICATION",
  "ASTERISK_ARI_USERNAME",
  "ASTERISK_ARI_PASSWORD",
  "YIBO_ASTERISK_MEDIA_HOST",
  "YIBO_ASTERISK_MEDIA_PORT_START",
  "YIBO_ASTERISK_MEDIA_PORT_END",
];

for (const name of required) {
  if (!env[name]?.trim()) errors.push(`${name} is required for a production release`);
}

const region = env.YIBO_REGION?.trim();
if (region && !["MX", "US"].includes(region)) {
  errors.push("YIBO_REGION must be MX or US");
}

if (env.YIBO_RUNTIME !== "openai-realtime") {
  errors.push("YIBO_RUNTIME must be openai-realtime for production acceptance");
}

const tokenKey = env.YIBO_TOKEN_ENCRYPTION_KEY?.trim();
const sessionKey = env.YIBO_ADMIN_SESSION_KEY?.trim();
if (tokenKey && !/^[a-f0-9]{64}$/i.test(tokenKey)) {
  errors.push("YIBO_TOKEN_ENCRYPTION_KEY must be 64 hexadecimal characters");
}
if (sessionKey && Buffer.byteLength(sessionKey, "utf8") < 32) {
  errors.push("YIBO_ADMIN_SESSION_KEY must contain at least 32 bytes after trimming");
}
if (tokenKey && tokenKey === sessionKey) errors.push("Use distinct token encryption and admin session keys");

try {
  const origin = new URL(env.YIBO_DASHBOARD_ORIGIN ?? "");
  if (origin.protocol !== "https:" || origin.username || origin.password
    || origin.pathname !== "/" || origin.search || origin.hash) {
    errors.push("YIBO_DASHBOARD_ORIGIN must be an HTTPS origin without credentials, path, query or fragment");
  }
} catch {
  errors.push("YIBO_DASHBOARD_ORIGIN must be a valid HTTPS origin");
}

try {
  const redirect = new URL(env.GOOGLE_REDIRECT_URI ?? "");
  if (redirect.protocol !== "https:" || redirect.username || redirect.password
    || redirect.pathname !== "/api/integrations/google/callback" || redirect.search || redirect.hash) {
    errors.push("GOOGLE_REDIRECT_URI must use HTTPS and the /api/integrations/google/callback path without credentials, query or fragment");
  }
} catch {
  errors.push("GOOGLE_REDIRECT_URI must be a valid HTTPS URL");
}

for (const name of ["YIBO_ASTERISK_MEDIA_PORT_START", "YIBO_ASTERISK_MEDIA_PORT_END"]) {
  const value = Number(env[name]);
  if (!Number.isInteger(value) || value < 1024 || value > 65535) {
    errors.push(`${name} must be an integer between 1024 and 65535`);
  }
}
const start = Number(env.YIBO_ASTERISK_MEDIA_PORT_START);
const end = Number(env.YIBO_ASTERISK_MEDIA_PORT_END);
if (Number.isInteger(start) && Number.isInteger(end) && start > end) {
  errors.push("YIBO_ASTERISK_MEDIA_PORT_START must be <= YIBO_ASTERISK_MEDIA_PORT_END");
}

if (region && ["MX", "US"].includes(region)) {
  const databaseName = `YIBO_DATABASE_${region}`;
  const databasePath = env[databaseName]?.trim();
  if (!databasePath) errors.push(`${databaseName} is required for a production release`);
  else if (!isAbsolute(databasePath)) errors.push(`${databaseName} must be an absolute path`);
  else if (!existsSync(databasePath)) errors.push(`${databaseName} does not exist`);
  else {
    let db;
    try {
      if (!statSync(databasePath).isFile()) errors.push(`${databaseName} must be a regular file`);
      else {
        db = new DatabaseSync(databasePath, { readOnly: true });
        if (!db.prepare("SELECT 1 FROM businesses WHERE region_id = ? AND tenant_id = ?").get(region, env.YIBO_TENANT_ID?.trim() ?? "")) {
          errors.push(`${databaseName} has no matching YIBO_TENANT_ID and YIBO_REGION`);
        }
      }
    } catch { errors.push(`${databaseName} must be a readable, initialized YIBO database`); }
    finally { db?.close(); }
  }
}

try {
  const ari = new URL(env.ASTERISK_ARI_URL ?? "");
  if (!["http:", "https:"].includes(ari.protocol) || ari.username || ari.password || ari.search || ari.hash) {
    errors.push("ASTERISK_ARI_URL must use HTTP or HTTPS without embedded credentials, query or fragment");
  }
} catch {
  errors.push("ASTERISK_ARI_URL must be a valid HTTP(S) URL");
}

if (env.PORT) {
  const port = Number(env.PORT);
  if (!Number.isInteger(port) || port < 1 || port > 65535) errors.push("PORT must be an integer between 1 and 65535");
}

// Match the runtime's inbound-only, no-recording safety contract.
const disabledValues = new Set(["", "0", "false", "off", "disabled", "no"]);
for (const name of ["YIBO_CALL_RECORDING", "YIBO_OUTBOUND_DIALING", "YIBO_EXTERNAL_TRANSFER"]) {
  if (!disabledValues.has(env[name]?.trim().toLowerCase() ?? "")) errors.push(`${name} must remain disabled`);
}

if (errors.length) {
  console.error("Release preflight FAILED:");
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}
console.log("Release preflight passed: required production configuration is present.");
console.log("Live PBX, OpenAI, Google Calendar, email delivery, backup/restore and end-to-end acceptance still require operator execution.");
