import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { assertNeonTarget, buildNeon0017Sql } from "./apply-0017.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const migrationPath = path.resolve(here, "../../database/migrations/0017_application_api_permissions.sql");
const canonicalSql = await readFile(migrationPath, "utf8");

test("Neon adapter replaces unsupported role attribute changes", () => {
  const sql = buildNeon0017Sql(canonicalSql);
  assert.match(sql, /ALTER ROLE riwaq_public_api_owner NOINHERIT;/);
  assert.match(sql, /ALTER ROLE riwaq_admin_api_owner NOINHERIT;/);
  assert.doesNotMatch(sql, /NOSUPERUSER|NOCREATEDB|NOCREATEROLE|NOREPLICATION|NOBYPASSRLS/);
});

test("Neon adapter grants SET ROLE without inherited or admin privileges", () => {
  const sql = buildNeon0017Sql(canonicalSql);
  assert.match(sql, /WITH INHERIT FALSE, SET TRUE, ADMIN FALSE;/);
  assert.doesNotMatch(sql, /WITH SET TRUE;/);
  assert.ok(sql.indexOf("GRANT riwaq_public_api_owner") < sql.indexOf("ALTER FUNCTION app_api.public_categories() OWNER TO"));
});

test("Neon target verification requires the exact project, branch, and direct endpoint host", () => {
  const endpoints = [{
    project_id: "young-base-49737872",
    branch_id: "br-muddy-unit-bgf5fbtp",
    host: "ep-example.us-east-2.aws.neon.tech"
  }];
  assert.equal(assertNeonTarget({
    connectionString: "postgresql://user:secret@ep-example.us-east-2.aws.neon.tech/neondb",
    projectId: "young-base-49737872",
    branchId: "br-muddy-unit-bgf5fbtp",
    endpoints
  }), "ep-example.us-east-2.aws.neon.tech");
  assert.throws(() => assertNeonTarget({
    connectionString: "postgresql://user:secret@ep-example.us-east-2.aws.neon.tech/neondb",
    projectId: "young-base-49737872",
    branchId: "br-mute-night-bgv6mik7",
    endpoints
  }), /does not belong/);
  assert.throws(() => assertNeonTarget({
    connectionString: "postgresql://user:secret@ep-example-pooler.us-east-2.aws.neon.tech/neondb",
    projectId: "young-base-49737872",
    branchId: "br-muddy-unit-bgf5fbtp",
    endpoints
  }), /direct/);
});

test("Neon adapter preserves canonical API definitions and grants", () => {
  const sql = buildNeon0017Sql(canonicalSql);
  for (const fragment of [
    "CREATE FUNCTION app_api.public_categories()",
    "CREATE FUNCTION app_api.public_listings(",
    "CREATE FUNCTION app_api.admin_payment_records(",
    "CREATE FUNCTION app_api.admin_set_request_status(",
    "SET LOCAL ROLE riwaq_public_api_owner;",
    "SET LOCAL ROLE riwaq_admin_api_owner;",
    "REVOKE ALL ON FUNCTION",
    "GRANT EXECUTE ON FUNCTION"
  ]) {
    assert.ok(sql.includes(fragment), `Missing canonical SQL fragment: ${fragment}`);
  }
});

test("Neon adapter fails closed if canonical migration structure drifts", () => {
  assert.throws(() => buildNeon0017Sql(canonicalSql.replace("ALTER FUNCTION app_api.admin_set_request_status(UUID, VARCHAR, TEXT, TEXT) OWNER TO riwaq_admin_api_owner;", "ALTER FUNCTION app_api.admin_set_request_status(UUID, VARCHAR, TEXT, TEXT) OWNER TO another_role;")));
});

test("Neon adapter performs function ACL changes under each owning role", () => {
  const sql = buildNeon0017Sql(canonicalSql);
  assert.match(sql, /SET LOCAL ROLE riwaq_public_api_owner;[\\s\\S]*?REVOKE ALL ON FUNCTION[\\s\\S]*?GRANT EXECUTE ON FUNCTION[\\s\\S]*?RESET ROLE;/);
  assert.match(sql, /SET LOCAL ROLE riwaq_admin_api_owner;[\\s\\S]*?REVOKE ALL ON FUNCTION[\\s\\S]*?GRANT EXECUTE ON FUNCTION[\\s\\S]*?RESET ROLE;/);
  assert.doesNotMatch(sql, /REVOKE ALL ON ALL FUNCTIONS IN SCHEMA app_api/);
});

test("Neon adapter comments on transferred admin functions as their owner", () => {
  const sql = buildNeon0017Sql(canonicalSql);
  assert.match(sql, /SET LOCAL ROLE riwaq_admin_api_owner;[\\s\\S]*?COMMENT ON FUNCTION app_api\\.admin_payment_records[\\s\\S]*?COMMENT ON FUNCTION app_api\\.admin_set_request_status[\\s\\S]*?RESET ROLE;/);
});
