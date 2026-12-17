import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { assertNeonTarget, buildNeon0019Sql } from "./apply-0019.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const migrationPath = path.resolve(here, "../../database/migrations/0019_safe_public_listing_read_api.sql");
const canonicalSql = await readFile(migrationPath, "utf8");

test("0019 adapter removes only outer transaction markers so postflight can precede commit", () => {
  const sql = buildNeon0019Sql(canonicalSql);
  assert.ok(!sql.trimStart().startsWith("BEGIN;"));
  assert.ok(!sql.trimEnd().endsWith("COMMIT;"));
  assert.match(sql, /SET LOCAL ROLE riwaq_public_api_owner;/);
  assert.match(sql, /REVOKE CREATE ON SCHEMA app_api FROM riwaq_public_api_owner;/);
});

test("0019 requires owner-scoped function replacement and temporary CREATE revocation", () => {
  const sql = buildNeon0019Sql(canonicalSql);
  assert.ok(sql.indexOf("SET LOCAL ROLE riwaq_public_api_owner;") < sql.indexOf("DROP FUNCTION app_api.public_listings"));
  assert.ok(sql.indexOf("DROP FUNCTION app_api.public_listings") < sql.indexOf("CREATE FUNCTION app_api.public_listing_page"));
  assert.ok(sql.indexOf("CREATE FUNCTION app_api.public_listing_images") < sql.indexOf("REVOKE ALL ON FUNCTION"));
  assert.ok(sql.indexOf("RESET ROLE;") < sql.indexOf("REVOKE CREATE ON SCHEMA app_api"));
  assert.match(sql, /GRANT SELECT \(id\) ON public\.attachments TO riwaq_public_api_owner;/);
  assert.match(sql, /REVOKE SELECT \(file_name, storage_path\)[\s\S]*?ON public\.attachments FROM riwaq_public_api_owner;/);
});

test("0019 adapter fails closed if canonical SQL drifts", () => {
  assert.throws(() => buildNeon0019Sql(canonicalSql.replace(
    "REVOKE CREATE ON SCHEMA app_api FROM riwaq_public_api_owner;",
    "-- temporary CREATE revocation removed"
  )), /missing expected SQL fragment/);
  assert.throws(() => buildNeon0019Sql(canonicalSql.replace(
    "SET LOCAL ROLE riwaq_public_api_owner;",
    "SET ROLE riwaq_public_api_owner;"
  )), /missing expected SQL fragment/);
});

test("public image function never references private paths or original filenames", () => {
  const unsafe = canonicalSql.replace("a.id,", "a.storage_path,");
  assert.throws(() => buildNeon0019Sql(unsafe), /must not reference private storage paths/);
});

test("Neon target verification requires exact project, branch, and direct endpoint host", () => {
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

test("postflight requires both application roles to execute all four public APIs", async () => {
  const source = await readFile(path.resolve(here, "apply-0019.mjs"), "utf8");
  for (const role of ["public", "admin"]) {
    for (const fn of ["listing_page", "listing_count", "listing_detail", "listing_images"]) {
      assert.match(source, new RegExp(`${role}_can_execute_${fn}`));
    }
  }
});

test("adapter keeps postflight inside the transaction and rolls back on failure", async () => {
  const source = await readFile(path.resolve(here, "apply-0019.mjs"), "utf8");
  const begin = source.indexOf('await client.query("BEGIN")');
  const migration = source.indexOf("await client.query(migrationSql)", begin);
  const postflight = source.indexOf("assertPostflight(postflight)", migration);
  const commit = source.indexOf('await client.query("COMMIT")', postflight);
  const rollback = source.indexOf('await client.query("ROLLBACK")', postflight);
  assert.ok(begin >= 0 && migration > begin && postflight > migration && commit > postflight);
  assert.ok(rollback > postflight);
  assert.ok(source.indexOf("throw error", rollback) > rollback);
});

test("adapter preflight is pinned to the expected Neon development role and database", async () => {
  const source = await readFile(path.resolve(here, "apply-0019.mjs"), "utf8");
  assert.match(source, /const EXPECTED_EXECUTOR = "neondb_owner"/);
  assert.match(source, /const EXPECTED_DATABASE = "neondb"/);
  assert.match(source, /executor_has_set_only_public_owner_membership/);
  assert.match(source, /legacy_listings_owned_by_public_owner/);
  assert.match(source, /owner_can_select_storage_path/);
  assert.match(source, /APPLY_NEON_0019 !== "true"/);
});
