import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { buildNeon0017Sql } from "./apply-0017.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const migrationPath = path.resolve(here, "../../database/migrations/0017_application_api_permissions.sql");
const canonicalSql = await readFile(migrationPath, "utf8");

test("Neon adapter replaces unsupported role attribute changes", () => {
  const sql = buildNeon0017Sql(canonicalSql);
  assert.match(sql, /ALTER ROLE riwaq_public_api_owner NOINHERIT;/);
  assert.match(sql, /ALTER ROLE riwaq_admin_api_owner NOINHERIT;/);
  assert.doesNotMatch(sql, /NOSUPERUSER|NOCREATEDB|NOCREATEROLE|NOREPLICATION|NOBYPASSRLS/);
});

test("Neon adapter grants owner-role membership to the migration executor without exposing it to app roles", () => {
  const sql = buildNeon0017Sql(canonicalSql);
  assert.match(sql, /GRANT riwaq_public_api_owner, riwaq_admin_api_owner TO CURRENT_USER;/);
  assert.match(sql, /REVOKE riwaq_public_api_owner, riwaq_admin_api_owner FROM CURRENT_USER;/);
  assert.ok(sql.indexOf("GRANT riwaq_public_api_owner") < sql.indexOf("ALTER FUNCTION app_api.public_categories() OWNER TO"));
  assert.ok(sql.lastIndexOf("COMMENT ON FUNCTION") < sql.indexOf("REVOKE riwaq_public_api_owner"));
  assert.ok(sql.indexOf("REVOKE riwaq_public_api_owner") < sql.lastIndexOf("COMMIT;"));
});

test("Neon adapter preserves canonical API definitions and grants", () => {
  const sql = buildNeon0017Sql(canonicalSql);
  for (const fragment of [
    "CREATE FUNCTION app_api.public_categories()",
    "CREATE FUNCTION app_api.public_listings(",
    "CREATE FUNCTION app_api.admin_payment_records(",
    "CREATE FUNCTION app_api.admin_set_request_status(",
    "REVOKE ALL ON ALL FUNCTIONS IN SCHEMA app_api FROM PUBLIC",
    "GRANT EXECUTE ON FUNCTION"
  ]) {
    assert.ok(sql.includes(fragment), `Missing canonical SQL fragment: ${fragment}`);
  }
});

test("Neon adapter fails closed if canonical migration structure drifts", () => {
  assert.throws(() => buildNeon0017Sql(canonicalSql.replace("ALTER FUNCTION app_api.admin_set_request_status(UUID, VARCHAR, TEXT, TEXT) OWNER TO riwaq_admin_api_owner;", "ALTER FUNCTION app_api.admin_set_request_status(UUID, VARCHAR, TEXT, TEXT) OWNER TO another_role;")));
});
