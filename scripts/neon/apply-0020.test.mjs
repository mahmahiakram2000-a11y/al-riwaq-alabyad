import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { assertNeonTarget, buildNeon0020Sql } from "./apply-0020.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const migrationPath = path.resolve(here, "../../database/migrations/0020_public_image_resolution_api.sql");
const canonicalSql = await readFile(migrationPath, "utf8");

test("0020 adapter preserves resolver security while adapting Neon role alteration", () => {
  const sql = buildNeon0020Sql(canonicalSql);
  assert.ok(!sql.trimStart().startsWith("BEGIN;"));
  assert.ok(!sql.trimEnd().endsWith("COMMIT;"));
  assert.match(sql, /ALTER ROLE riwaq_public_image_api_owner NOLOGIN NOCREATEDB NOCREATEROLE NOINHERIT NOREPLICATION NOBYPASSRLS;/);
  const alter = sql.match(/ALTER ROLE riwaq_public_image_api_owner[^;]+;/)?.[0];
  assert.ok(alter);
  assert.doesNotMatch(alter, /NOSUPERUSER/);
  assert.match(sql, /WITH INHERIT FALSE, SET TRUE, ADMIN FALSE;/);
  assert.match(sql, /CREATE FUNCTION app_api\\.resolve_public_listing_image\\(/);
  assert.match(sql, /a\\.file_size_bytes <= 15728640/);
  assert.match(sql, /SET search_path = pg_catalog, public, app_api, pg_temp/);
});

test("0020 retains only non-inheriting, non-admin SET membership for Neon", () => {
  const sql = buildNeon0020Sql(canonicalSql);
  assert.doesNotMatch(sql, /REVOKE riwaq_public_image_api_owner FROM CURRENT_USER/);
  assert.match(sql, /Retain Neon-managed SET-only membership/);
  assert.match(sql, /WITH INHERIT FALSE, SET TRUE, ADMIN FALSE/);
});

test("0020 adapter fails closed if canonical role hardening, resolver body, or grants drift", () => {
  assert.throws(() => buildNeon0020Sql(canonicalSql.replace("NOINHERIT NOREPLICATION", "INHERIT NOREPLICATION")), /role hardening changed/);
  assert.throws(() => buildNeon0020Sql(canonicalSql.replace("a.file_size_bytes <= 15728640", "a.file_size_bytes <= 99999999")), /security contract changed/);
  assert.throws(() => buildNeon0020Sql(canonicalSql.replace("GRANT EXECUTE ON FUNCTION", "GRANT ALL ON FUNCTION")), /missing expected SQL fragment/);
  assert.throws(() => buildNeon0020Sql(canonicalSql.replace("RESET ROLE;", "-- reset removed")), /missing expected SQL fragment/);
});

test("Neon target verification is pinned to the development branch and direct endpoint", () => {
  const endpoints = [{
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
  }), /pinned exclusively/);
  assert.throws(() => assertNeonTarget({
    connectionString: "postgresql://user:secret@ep-example-pooler.us-east-2.aws.neon.tech/neondb",
    projectId: "young-base-49737872",
    branchId: "br-muddy-unit-bgf5fbtp",
    endpoints
  }), /direct/);
});

test("adapter postflight verifies exact role membership options and application authorization", async () => {
  const source = await readFile(path.resolve(here, "apply-0020.mjs"), "utf8");
  for (const fragment of [
    "m.set_option = TRUE", "m.inherit_option = FALSE", "m.admin_option = FALSE",
    "resolver_owner_is_least_privilege", "private_attachment_columns_denied",
    "public_cannot_execute", "admin_app_cannot_execute", "public_app_has_no_direct_table_access"
  ]) assert.ok(source.includes(fragment), `Missing postflight assertion: ${fragment}`);
});

test("adapter keeps postflight inside the transaction and rolls back on failure", async () => {
  const source = await readFile(path.resolve(here, "apply-0020.mjs"), "utf8");
  const begin = source.indexOf('await client.query("BEGIN")');
  const migration = source.indexOf("await client.query(migrationSql)", begin);
  const postflight = source.indexOf("assertPostflight(postflight)", migration);
  const commit = source.indexOf('await client.query("COMMIT")', postflight);
  const rollback = source.indexOf('await client.query("ROLLBACK")', postflight);
  assert.ok(begin >= 0 && migration > begin && postflight > migration && commit > postflight);
  assert.ok(rollback > postflight);
});

test("adapter is explicitly opt-in and cannot target production", async () => {
  const source = await readFile(path.resolve(here, "apply-0020.mjs"), "utf8");
  assert.match(source, /const EXPECTED_BRANCH_ID = "br-muddy-unit-bgf5fbtp"/);
  assert.match(source, /APPLY_NEON_0020 !== "true"/);
  assert.match(source, /EXPECTED_NEON_BRANCH_ID/);
});
