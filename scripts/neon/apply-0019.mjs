import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import pg from "pg";

const { Client } = pg;
const EXPECTED_EXECUTOR = "neondb_owner";
const EXPECTED_DATABASE = "neondb";

export function buildNeon0019Sql(canonicalSql) {
  const required = [
    "BEGIN;",
    "GRANT SELECT (id) ON public.attachments TO riwaq_public_api_owner;",
    "REVOKE SELECT (file_name, storage_path)",
    "GRANT CREATE ON SCHEMA app_api TO riwaq_public_api_owner;",
    "SET LOCAL ROLE riwaq_public_api_owner;",
    "DROP FUNCTION app_api.public_listings(VARCHAR, INTEGER, INTEGER);",
    "DROP FUNCTION app_api.public_listing_images(UUID);",
    "CREATE FUNCTION app_api.public_listing_page(",
    "CREATE FUNCTION app_api.public_listings_count(",
    "CREATE FUNCTION app_api.public_listing_detail(",
    "CREATE FUNCTION app_api.public_listing_images(",
    "REVOKE ALL ON FUNCTION",
    "GRANT EXECUTE ON FUNCTION",
    "RESET ROLE;",
    "REVOKE CREATE ON SCHEMA app_api FROM riwaq_public_api_owner;",
    "COMMIT;"
  ];
  for (const fragment of required) {
    if (!canonicalSql.includes(fragment)) {
      throw new Error(`0019 canonical migration changed; missing expected SQL fragment: ${fragment}`);
    }
  }

  const ordered = [
    "BEGIN;",
    "GRANT SELECT (id)",
    "GRANT CREATE ON SCHEMA app_api",
    "SET LOCAL ROLE riwaq_public_api_owner;",
    "DROP FUNCTION app_api.public_listings",
    "CREATE FUNCTION app_api.public_listing_page",
    "REVOKE ALL ON FUNCTION",
    "RESET ROLE;",
    "REVOKE CREATE ON SCHEMA app_api",
    "COMMIT;"
  ].map((fragment) => canonicalSql.indexOf(fragment));
  if (ordered.some((position) => position < 0) ||
      ordered.some((position, index) => index > 0 && position <= ordered[index - 1])) {
    throw new Error("0019 statement ordering changed; review Neon compatibility before applying.");
  }

  const imageStart = canonicalSql.indexOf("CREATE FUNCTION app_api.public_listing_images(");
  const imageEnd = canonicalSql.indexOf("$function$;", imageStart);
  if (imageStart < 0 || imageEnd < 0) {
    throw new Error("0019 public image function body could not be isolated safely.");
  }
  const imageFunction = canonicalSql.slice(imageStart, imageEnd);
  if (imageFunction.includes("storage_path") || imageFunction.includes("file_name")) {
    throw new Error("0019 public image function must not reference private storage paths or original file names.");
  }

  // Keep the canonical migration file immutable, but let the caller own the
  // transaction so postflight checks can run before COMMIT.
  const beginIndex = canonicalSql.indexOf("BEGIN;");
  const commitIndex = canonicalSql.lastIndexOf("COMMIT;");
  if (beginIndex < 0 || commitIndex <= beginIndex) {
    throw new Error("0019 outer transaction markers are missing or out of order.");
  }
  return canonicalSql.slice(beginIndex + "BEGIN;".length, commitIndex).trim();
}

export function assertNeonTarget({ connectionString, projectId, branchId, endpoints }) {
  if (!connectionString || !projectId || !branchId || !Array.isArray(endpoints)) {
    throw new Error("A direct connection, Neon project ID, expected branch ID, and branch endpoint metadata are required.");
  }
  const parsed = new URL(connectionString);
  if (parsed.hostname.includes("-pooler")) {
    throw new Error("Use Neon's direct (non-pooled) connection string for migrations.");
  }
  if (!/^br-[a-z0-9-]+$/.test(branchId)) {
    throw new Error("EXPECTED_NEON_BRANCH_ID must be a valid Neon branch ID.");
  }
  const match = endpoints.find((endpoint) =>
    endpoint.branch_id === branchId &&
    endpoint.project_id === projectId &&
    endpoint.host?.toLowerCase() === parsed.hostname.toLowerCase()
  );
  if (!match) {
    throw new Error("The connection hostname does not belong to EXPECTED_NEON_BRANCH_ID in EXPECTED_NEON_PROJECT_ID.");
  }
  return parsed.hostname;
}

const PREFLIGHT_SQL = `
SELECT
  current_database() AS database_name,
  current_user AS executor,
  (SELECT pg_get_userbyid(nspowner) FROM pg_namespace WHERE nspname = 'app_api') AS app_api_owner,
  (SELECT pg_get_userbyid(relowner) FROM pg_class WHERE oid = 'public.attachments'::regclass) AS attachments_owner,
  EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'riwaq_app_public') AS has_public_app_role,
  EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'riwaq_app_admin') AS has_admin_app_role,
  EXISTS (
    SELECT 1 FROM pg_auth_members m
    JOIN pg_roles target ON target.oid = m.roleid
    WHERE target.rolname = 'riwaq_public_api_owner'
      AND m.member = (SELECT oid FROM pg_roles WHERE rolname = current_user)
      AND m.set_option = TRUE AND m.inherit_option = FALSE
  ) AS executor_has_set_only_public_owner_membership,
  to_regprocedure('app_api.public_listings(character varying,integer,integer)') IS NOT NULL AS has_legacy_listings,
  to_regprocedure('app_api.public_listing_images(uuid)') IS NOT NULL AS has_legacy_images,
  (
    to_regprocedure('app_api.public_listing_page(character varying,character varying,character varying,integer,integer)') IS NOT NULL
    OR to_regprocedure('app_api.public_listings_count(character varying,character varying,character varying)') IS NOT NULL
    OR to_regprocedure('app_api.public_listing_detail(character varying)') IS NOT NULL
    OR to_regprocedure('app_api.public_listing_images(character varying)') IS NOT NULL
  ) AS has_any_new_api,
  EXISTS (
    SELECT 1 FROM pg_attribute
    WHERE attrelid = 'public.listings'::regclass
      AND attname IN ('wilaya_code', 'commune_code', 'locality')
      AND attnum > 0 AND NOT attisdropped
  ) AS has_any_location_column,
  pg_get_userbyid((SELECT proowner FROM pg_proc
    WHERE oid = to_regprocedure('app_api.public_listings(character varying,integer,integer)')))
    = 'riwaq_public_api_owner' AS legacy_listings_owned_by_public_owner,
  pg_get_userbyid((SELECT proowner FROM pg_proc
    WHERE oid = to_regprocedure('app_api.public_listing_images(uuid)')))
    = 'riwaq_public_api_owner' AS legacy_images_owned_by_public_owner,
  has_column_privilege('riwaq_public_api_owner', 'public.attachments', 'id', 'SELECT') AS owner_can_select_attachment_id,
  has_column_privilege('riwaq_public_api_owner', 'public.attachments', 'file_name', 'SELECT') AS owner_can_select_file_name,
  has_column_privilege('riwaq_public_api_owner', 'public.attachments', 'storage_path', 'SELECT') AS owner_can_select_storage_path;
`;

function assertPreflight(state) {
  const checks = [
    [state.database_name === EXPECTED_DATABASE, "Connected database is not neondb."],
    [state.executor === EXPECTED_EXECUTOR, "Migration executor must be neondb_owner."],
    [state.app_api_owner === EXPECTED_EXECUTOR, "app_api schema owner is not neondb_owner."],
    [state.attachments_owner === EXPECTED_EXECUTOR, "attachments table owner is not neondb_owner."],
    [state.has_public_app_role && state.has_admin_app_role, "Application roles from migration 0016 are missing."],
    [state.executor_has_set_only_public_owner_membership, "Executor lacks SET-only membership in riwaq_public_api_owner."],
    [state.has_legacy_listings && state.has_legacy_images, "Expected legacy public listing functions are missing."],
    [!state.has_any_new_api && !state.has_any_location_column, "Some 0019 objects already exist; refusing to reapply."],
    [state.legacy_listings_owned_by_public_owner && state.legacy_images_owned_by_public_owner, "Legacy public functions are not owned by riwaq_public_api_owner."],
    [!state.owner_can_select_attachment_id, "Unexpected SELECT privilege on attachments.id; inspect ACLs first."],
    [state.owner_can_select_file_name && state.owner_can_select_storage_path, "Expected legacy attachment-column grants differ; inspect ACLs first."]
  ];
  const failed = checks.filter(([ok]) => !ok).map(([, message]) => message);
  if (failed.length) throw new Error(`0019 preflight failed: ${failed.join(" ")}`);
}

const POSTFLIGHT_SQL = `
SELECT
  current_database() = 'neondb' AS correct_database,
  current_user = 'neondb_owner' AS executor_restored,
  to_regprocedure('app_api.public_listings(character varying,integer,integer)') IS NULL AS legacy_listings_removed,
  to_regprocedure('app_api.public_listing_images(uuid)') IS NULL AS legacy_images_removed,
  to_regprocedure('app_api.public_listing_page(character varying,character varying,character varying,integer,integer)') IS NOT NULL AS has_listing_page,
  to_regprocedure('app_api.public_listings_count(character varying,character varying,character varying)') IS NOT NULL AS has_listing_count,
  to_regprocedure('app_api.public_listing_detail(character varying)') IS NOT NULL AS has_listing_detail,
  to_regprocedure('app_api.public_listing_images(character varying)') IS NOT NULL AS has_listing_images,
  NOT has_schema_privilege('riwaq_public_api_owner', 'app_api', 'CREATE') AS temporary_create_revoked,
  has_column_privilege('riwaq_public_api_owner', 'public.attachments', 'id', 'SELECT') AS owner_can_select_attachment_id,
  NOT has_column_privilege('riwaq_public_api_owner', 'public.attachments', 'file_name', 'SELECT') AS owner_cannot_select_file_name,
  NOT has_column_privilege('riwaq_public_api_owner', 'public.attachments', 'storage_path', 'SELECT') AS owner_cannot_select_storage_path,
  NOT has_table_privilege('riwaq_app_public', 'public.listings', 'SELECT') AS app_role_cannot_read_listings_directly,
  NOT has_table_privilege('riwaq_app_public', 'public.attachments', 'SELECT') AS app_role_cannot_read_attachments_directly,
  has_function_privilege('riwaq_app_public', 'app_api.public_listing_page(character varying,character varying,character varying,integer,integer)', 'EXECUTE') AS public_can_execute_listing_page,
  has_function_privilege('riwaq_app_public', 'app_api.public_listings_count(character varying,character varying,character varying)', 'EXECUTE') AS public_can_execute_listing_count,
  has_function_privilege('riwaq_app_public', 'app_api.public_listing_detail(character varying)', 'EXECUTE') AS public_can_execute_listing_detail,
  has_function_privilege('riwaq_app_public', 'app_api.public_listing_images(character varying)', 'EXECUTE') AS public_can_execute_listing_images,
  has_function_privilege('riwaq_app_admin', 'app_api.public_listing_page(character varying,character varying,character varying,integer,integer)', 'EXECUTE') AS admin_can_execute_listing_page,
  has_function_privilege('riwaq_app_admin', 'app_api.public_listings_count(character varying,character varying,character varying)', 'EXECUTE') AS admin_can_execute_listing_count,
  has_function_privilege('riwaq_app_admin', 'app_api.public_listing_detail(character varying)', 'EXECUTE') AS admin_can_execute_listing_detail,
  has_function_privilege('riwaq_app_admin', 'app_api.public_listing_images(character varying)', 'EXECUTE') AS admin_can_execute_listing_images,
  NOT EXISTS (
    SELECT 1 FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'app_api'
      AND p.proname IN ('public_listing_page','public_listings_count','public_listing_detail','public_listing_images')
      AND (NOT p.prosecdef
        OR pg_get_userbyid(p.proowner) <> 'riwaq_public_api_owner'
        OR NOT EXISTS (SELECT 1 FROM unnest(p.proconfig) AS cfg(setting)
          WHERE cfg.setting = 'search_path=pg_catalog, public, app_api, pg_temp'))
  ) AS functions_have_safe_owner_and_search_path,
  NOT EXISTS (
    SELECT 1 FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    CROSS JOIN LATERAL aclexplode(COALESCE(p.proacl, acldefault('f', p.proowner))) acl
    WHERE n.nspname = 'app_api'
      AND p.proname IN ('public_listing_page','public_listings_count','public_listing_detail','public_listing_images')
      AND acl.grantee = 0 AND acl.privilege_type = 'EXECUTE'
  ) AS no_public_execute_grants;
`;

function assertPostflight(state) {
  const required = [
    "correct_database", "executor_restored", "legacy_listings_removed", "legacy_images_removed",
    "has_listing_page", "has_listing_count", "has_listing_detail", "has_listing_images",
    "temporary_create_revoked", "owner_can_select_attachment_id",
    "owner_cannot_select_file_name", "owner_cannot_select_storage_path",
    "app_role_cannot_read_listings_directly", "app_role_cannot_read_attachments_directly",
    "public_can_execute_listing_page", "public_can_execute_listing_count",
    "public_can_execute_listing_detail", "public_can_execute_listing_images",
    "admin_can_execute_listing_page", "admin_can_execute_listing_count",
    "admin_can_execute_listing_detail", "admin_can_execute_listing_images",
    "functions_have_safe_owner_and_search_path", "no_public_execute_grants"
  ];
  const failed = required.filter((key) => state[key] !== true);
  if (failed.length) {
    throw new Error(`0019 postflight verification failed: ${failed.join(", ")}. The transaction was rolled back; inspect the reported failure before retrying.`);
  }
}

async function main() {
  if (process.env.APPLY_NEON_0019 !== "true") {
    throw new Error("Set APPLY_NEON_0019=true explicitly to apply this migration.");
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
  assertNeonTarget({ connectionString, projectId, branchId, endpoints: endpointData.endpoints });

  const here = path.dirname(fileURLToPath(import.meta.url));
  const canonicalPath = path.resolve(here, "../../database/migrations/0019_safe_public_listing_read_api.sql");
  const canonicalSql = await readFile(canonicalPath, "utf8");
  const migrationSql = buildNeon0019Sql(canonicalSql);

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
      try {
        await client.query("ROLLBACK");
      } catch {
        // Preserve the original migration or postflight error.
      }
      throw error;
    }
    console.log("Neon-compatible migration 0019 applied and postflight-verified successfully.");
    console.log(`Verified Neon project ${projectId}, development branch ${branchId}, database ${EXPECTED_DATABASE}, executor ${EXPECTED_EXECUTOR}. No credentials were printed.`);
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
