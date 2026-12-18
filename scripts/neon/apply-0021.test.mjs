import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { assertNeon0021Target, buildNeon0021Sql } from "./apply-0021.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const migrationPath = path.resolve(here, "../../database/migrations/0021_public_image_size_parity.sql");
const canonicalSql = await readFile(migrationPath, "utf8");

test("0021 adapter preserves the existing owner and tightens only public image size eligibility", () => {
  const sql = buildNeon0021Sql(canonicalSql);
  assert.ok(!sql.trimStart().startsWith("BEGIN;"));
  assert.ok(!sql.trimEnd().endsWith("COMMIT;"));
  assert.match(sql, /SET LOCAL ROLE riwaq_public_api_owner;/);
  assert.match(sql, /CREATE OR REPLACE FUNCTION app_api\.public_listing_images\(/);
  assert.match(sql, /a\.file_size_bytes > 0/);
  assert.match(sql, /a\.file_size_bytes <= 15728640/);
  assert.match(sql, /SET search_path = pg_catalog, public, app_api, pg_temp/);
  assert.match(sql, /REVOKE CREATE ON SCHEMA app_api FROM riwaq_public_api_owner/);
});

test("0021 adapter rejects drift in size, privacy, or statement ordering", () => {
  assert.throws(() => buildNeon0021Sql(canonicalSql.replace("a.file_size_bytes > 0", "a.file_size_bytes >= 0")), /missing expected SQL fragment/);
  assert.throws(() => buildNeon0021Sql(canonicalSql.replace("a.file_size_bytes <= 15728640", "a.file_size_bytes <= 99999999")), /missing expected SQL fragment/);
  assert.throws(() => buildNeon0021Sql(canonicalSql.replace("SET search_path = pg_catalog, public, app_api, pg_temp", "SET search_path = public")), /missing expected SQL fragment/);
  assert.throws(() => buildNeon0021Sql(canonicalSql.replace("RESET ROLE;", "-- role reset omitted")), /missing expected SQL fragment/);
});

test("0021 target verification is pinned to development and requires a direct endpoint", () => {
  const endpoints = [{ branch_id: "br-muddy-unit-bgf5fbtp", host: "ep-example.eu-central-1.aws.neon.tech" }];
  assert.equal(assertNeon0021Target({
    connectionString: "postgresql://user:secret@ep-example.eu-central-1.aws.neon.tech/neondb",
    projectId: "young-base-49737872",
    branchId: "br-muddy-unit-bgf5fbtp",
    endpoints
  }), "ep-example.eu-central-1.aws.neon.tech");
  assert.throws(() => assertNeon0021Target({
    connectionString: "postgresql://user:secret@ep-example.eu-central-1.aws.neon.tech/neondb",
    projectId: "young-base-49737872",
    branchId: "br-mute-night-bgv6mik7",
    endpoints
  }), /pinned exclusively/);
  assert.throws(() => assertNeon0021Target({
    connectionString: "postgresql://user:secret@ep-example-pooler.eu-central-1.aws.neon.tech/neondb",
    projectId: "young-base-49737872",
    branchId: "br-muddy-unit-bgf5fbtp",
    endpoints
  }), /direct/);
});

test("0021 adapter keeps postflight in the transaction and rolls back on failure", async () => {
  const source = await readFile(path.resolve(here, "apply-0021.mjs"), "utf8");
  const begin = source.indexOf('await client.query("BEGIN")');
  const migration = source.indexOf("await client.query(migrationSql)", begin);
  const postflight = source.indexOf("assertPostflight(postflight)", migration);
  const commit = source.indexOf('await client.query("COMMIT")', postflight);
  const rollback = source.indexOf('await client.query("ROLLBACK")', postflight);
  assert.ok(begin >= 0 && migration > begin && postflight > migration && commit > postflight);
  assert.ok(rollback > postflight);
});

test("0021 adapter is opt-in and cannot target production", async () => {
  const source = await readFile(path.resolve(here, "apply-0021.mjs"), "utf8");
  assert.match(source, /const EXPECTED_BRANCH_ID = "br-muddy-unit-bgf5fbtp"/);
  assert.match(source, /APPLY_NEON_0021 !== "true"/);
  assert.match(source, /EXPECTED_NEON_BRANCH_ID/);
});
