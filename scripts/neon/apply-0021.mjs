import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import pg from "pg";

const { Client } = pg;
const EXPECTED_EXECUTOR = "neondb_owner";
const EXPECTED_DATABASE = "neondb";
const EXPECTED_PROJECT_ID = "young-base-49737872";
const EXPECTED_BRANCH_ID = "br-muddy-unit-bgf5fbtp";

export function buildNeon0021Sql(canonicalSql) {
  const required = [
    "BEGIN;",
    "GRANT CREATE ON SCHEMA app_api TO riwaq_public_api_owner;",
    "SET LOCAL ROLE riwaq_public_api_owner;",
    "CREATE OR REPLACE FUNCTION app_api.public_listing_images(",
    "a.file_size_bytes > 0",
    "a.file_size_bytes <= 15728640",
    "SET search_path = pg_catalog, public, app_api, pg_temp",
    "RESET ROLE;",
    "REVOKE CREATE ON SCHEMA app_api FROM riwaq_public_api_owner;",
    "COMMIT;"
  ];
  for (const fragment of required) {
    if (!canonicalSql.includes(fragment)) {
      throw new Error(`0021 canonical migration changed; missing expected SQL fragment: ${fragment}`);
    }
  }

  const ordered = [
    "BEGIN;",
    "GRANT CREATE ON SCHEMA app_api",
    "SET LOCAL ROLE riwaq_public_api_owner;",
    "CREATE OR REPLACE FUNCTION app_api.public_listing_images(",
    "RESET ROLE;",
    "REVOKE CREATE ON SCHEMA app_api",
    "COMMIT;"
  ].map((fragment) => canonicalSql.indexOf(fragment));
  if (ordered.some((position) => position < 0) ||
      ordered.some((position, index) => index > 0 && position <= ordered[index - 1])) {
    throw new Error("0021 statement ordering changed; review Neon compatibility before applying.");
  }

  const functionStart = canonicalSql.indexOf("CREATE OR REPLACE FUNCTION app_api.public_listing_images(");
  const functionEnd = canonicalSql.indexOf("$function$;", functionStart);
  if (functionStart < 0 || functionEnd < 0) {
    throw new Error("0021 public image catalogue function body could not be isolated safely.");
  }
  const functionSql = canonicalSql.slice(functionStart, functionEnd);
  for (const fragment of [
    "SECURITY DEFINER",
    "SET search_path = pg_catalog, public, app_api, pg_temp",
    "a.attachment_type = 'listing_image'",
    "a.visibility = 'public'",
    "a.file_size_bytes > 0",
    "a.file_size_bytes <= 15728640",
    "lp.period_status = 'active'"
  ]) {
    if (!functionSql.includes(fragment)) {
      throw new Error(`0021 public image catalogue contract changed; missing: ${fragment}`);
    }
  }
  if (functionSql.includes("storage_path") || functionSql.includes("payment_id")) {
    throw new Error("0021 public image catalogue must not return storage paths or payment metadata.");
  }

  return canonicalSql
    .slice(canonicalSql.indexOf("BEGIN;") + "BEGIN;".length, canonicalSql.lastIndexOf("COMMIT;"))
    .trim();
}

export function assertNeon0021Target({ connectionString, projectId, branchId, endpoints }) {
  if (!connectionString || !projectId || !branchId || !Array.isArray(endpoints)) {
    throw new Error("A direct connection, expected Neon project/branch IDs, and endpoint metadata are required.");
  }
  if (projectId !== EXPECTED_PROJECT_ID || branchId !== EXPECTED_BRANCH_ID) {
    throw new Error("This adapter is pinned exclusively to the approved Neon development project and branch.");
  }
  const parsed = new URL(connectionString);
  if (parsed.hostname.includes("-pooler")) {
    throw new Error("Use Neon's direct (non-pooled) connection string for migrations.");
  }
  const match = endpoints.find((endpoint) =>
    endpoint.branch_id === branchId &&
    endpoint.host?.toLowerCase() === parsed.hostname.toLowerCase()
  );
  if (!match) {
    throw new Error("The connection hostname does not belong to the pinned Neon development branch.");
  }
  return parsed.hostname;
}

const PREFLIGHT_SQL = `
SELECT
  current_database() AS database_name,
  current_user AS executor,
  (SELECT pg_get_userbyid(nspowner) FROM pg_namespace WHERE nspname = 'app_api') AS app_api_owner,
  EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'riwaq_public_api_owner' AND rolcanlogin = FALSE) AS has_nonlogin_api_owner,
  to_regprocedure('app_api.public_listing_images(character varying)') IS NOT NULL AS has_image_catalogue,
  (SELECT pg_get_userbyid(proowner) FROM pg_proc
    WHERE oid = to_regprocedure('app_api.public_listing_images(character varying)')) AS function_owner,
  has_schema_privilege(current_user, 'app_api', 'CREATE') AS executor_can_create
`;

function assertPreflight(state) {
  const checks = [
    [state.database_name === EXPECTED_DATABASE, "Connected database is not neondb."],
    [state.executor === EXPECTED_EXECUTOR, "Migration executor must be neondb_owner."],
    [state.app_api_owner === EXPECTED_EXECUTOR, "app_api schema owner is not neondb_owner."],
    [state.has_nonlogin_api_owner === true, "Dedicated non-login public API owner is missing."],
    [state.has_image_catalogue === true && state.function_owner === "riwaq_public_api_owner",
      "Existing public image catalogue is missing or has an unexpected owner."],
    [state.executor_can_create === true, "Executor cannot grant temporary CREATE on app_api."]
  ];
  const failed = checks.filter(([ok]) => !ok).map(([, message]) => message);
  if (failed.length) throw new Error(`0021 preflight failed: ${failed.join(" ")}`);
}

const POSTFLIGHT_SQL = `
SELECT
  current_database() = 'neondb' AS correct_database,
  current_user = 'neondb_owner' AS executor_restored,
  pg_get_userbyid((SELECT proowner FROM pg_proc
    WHERE oid = to_regprocedure('app_api.public_listing_images(character varying)')))
    = 'riwaq_public_api_owner' AS owner_preserved,
  (SELECT prosecdef FROM pg_proc
    WHERE oid = to_regprocedure('app_api.public_listing_images(character varying)')) AS security_definer,
  EXISTS (SELECT 1 FROM pg_proc
    WHERE oid = to_regprocedure('app_api.public_listing_images(character varying)')
      AND 'search_path=pg_catalog, public, app_api, pg_temp' = ANY(proconfig)) AS fixed_search_path,
  position('a.file_size_bytes > 0' IN pg_get_functiondef(
    'app_api.public_listing_images(character varying)'::regprocedure)) > 0 AS rejects_empty_files,
  position('a.file_size_bytes <= 15728640' IN pg_get_functiondef(
    'app_api.public_listing_images(character varying)'::regprocedure)) > 0 AS rejects_oversized_files,
  NOT has_schema_privilege('riwaq_public_api_owner', 'app_api', 'CREATE') AS temporary_create_revoked,
  NOT EXISTS (
    SELECT 1 FROM pg_proc p
    CROSS JOIN LATERAL aclexplode(COALESCE(p.proacl, acldefault('f', p.proowner))) acl
    WHERE p.oid = to_regprocedure('app_api.public_listing_images(character varying)')
      AND acl.grantee = 0 AND acl.privilege_type = 'EXECUTE'
  ) AS public_cannot_execute,
  has_function_privilege('riwaq_app_public',
    'app_api.public_listing_images(character varying)', 'EXECUTE') AS public_app_can_execute,
  has_function_privilege('riwaq_app_admin',
    'app_api.public_listing_images(character varying)', 'EXECUTE') AS admin_app_can_execute
`;

function assertPostflight(state) {
  const required = [
    "correct_database", "executor_restored", "owner_preserved", "security_definer",
    "fixed_search_path", "rejects_empty_files", "rejects_oversized_files",
    "temporary_create_revoked", "public_cannot_execute", "public_app_can_execute",
    "admin_app_can_execute"
  ];
  const failed = required.filter((key) => state[key] !== true);
  if (failed.length) {
    throw new Error(`0021 postflight verification failed: ${failed.join(", ")}. The transaction was rolled back.`);
  }
}

async function main() {
  if (process.env.APPLY_NEON_0021 !== "true") {
    throw new Error("Set APPLY_NEON_0021=true explicitly to apply this migration.");
  }
  const connectionString = process.env.NEON_DATABASE_URL;
  const apiKey = process.env.NEON_API_KEY;
  const projectId = process.env.EXPECTED_NEON_PROJECT_ID;
  const branchId = process.env.EXPECTED_NEON_BRANCH_ID;
  if (!connectionString || !apiKey || !projectId || !branchId) {
    throw new Error("NEON_DATABASE_URL, NEON_API_KEY, EXPECTED_NEON_PROJECT_ID, and EXPECTED_NEON_BRANCH_ID are required.");
  }

  const endpointUrl = `https://console.neon.tech/api/v2/projects/${encodeURIComponent(projectId)}/branches/${encodeURIComponent(branchId)}/endpoints`;
  const endpointResponse = await fetch(endpointUrl, {
    headers: { Authorization: `Bearer ${apiKey}`, Accept: "application/json" }
  });
  if (!endpointResponse.ok) {
    throw new Error(`Neon branch verification failed (HTTP ${endpointResponse.status}); no migration was applied.`);
  }
  const endpointData = await endpointResponse.json();
  assertNeon0021Target({ connectionString, projectId, branchId, endpoints: endpointData.endpoints });

  const here = path.dirname(fileURLToPath(import.meta.url));
  const canonicalPath = path.resolve(here, "../../database/migrations/0021_public_image_size_parity.sql");
  const canonicalSql = await readFile(canonicalPath, "utf8");
  const migrationSql = buildNeon0021Sql(canonicalSql);

  const client = new Client({ connectionString, connectionTimeoutMillis: 5000, statement_timeout: 15000 });
  try {
    await client.connect();
    const preflight = (await client.query(PREFLIGHT_SQL)).rows[0];
    assertPreflight(preflight);
    await client.query("BEGIN");
    try {
      await client.query(migrationSql);
      const postflight = (await client.query(POSTFLIGHT_SQL)).rows[0];
      assertPostflight(postflight);
      await client.query("COMMIT");
    } catch (error) {
      try { await client.query("ROLLBACK"); } catch { /* preserve original failure */ }
      throw error;
    }
    console.log("Neon-compatible migration 0021 applied and postflight-verified successfully.");
    console.log(`Verified pinned development project ${EXPECTED_PROJECT_ID}, branch ${EXPECTED_BRANCH_ID}, database ${EXPECTED_DATABASE}, executor ${EXPECTED_EXECUTOR}. No credentials were printed.`);
  } finally {
    await client.end();
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
