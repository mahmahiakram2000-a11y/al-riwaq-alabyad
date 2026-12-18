import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import pg from "pg";

const { Client } = pg;
const EXPECTED_EXECUTOR = "neondb_owner";
const EXPECTED_DATABASE = "neondb";
const EXPECTED_PROJECT_ID = "young-base-49737872";
const EXPECTED_BRANCH_ID = "br-muddy-unit-bgf5fbtp";

export function buildNeon0020Sql(canonicalSql) {
  const required = [
    "BEGIN;",
    "CREATE ROLE riwaq_public_image_api_owner;",
    "ALTER ROLE riwaq_public_image_api_owner",
    "GRANT SELECT (id, listing_number, listing_status, category_id)",
    "GRANT SELECT (id, parent_id, type, is_active, is_visible)",
    "GRANT SELECT (listing_id, period_status, starts_at, ends_at)",
    "GRANT SELECT (\\n  id, listing_id, attachment_type, visibility,",
    "GRANT riwaq_public_image_api_owner TO CURRENT_USER",
    "WITH INHERIT FALSE, SET TRUE;",
    "GRANT CREATE ON SCHEMA app_api TO riwaq_public_image_api_owner;",
    "SET LOCAL ROLE riwaq_public_image_api_owner;",
    "CREATE FUNCTION app_api.resolve_public_listing_image(",
    "REVOKE ALL ON FUNCTION",
    "GRANT EXECUTE ON FUNCTION",
    "RESET ROLE;",
    "REVOKE riwaq_public_image_api_owner FROM CURRENT_USER;",
    "REVOKE CREATE ON SCHEMA app_api FROM riwaq_public_image_api_owner;",
    "COMMIT;"
  ];
  for (const fragment of required) {
    if (!canonicalSql.includes(fragment)) {
      throw new Error(`0020 canonical migration changed; missing expected SQL fragment: ${fragment}`);
    }
  }

  const ordered = [
    "BEGIN;",
    "CREATE ROLE riwaq_public_image_api_owner;",
    "ALTER ROLE riwaq_public_image_api_owner",
    "GRANT SELECT (id, listing_number, listing_status, category_id)",
    "GRANT riwaq_public_image_api_owner TO CURRENT_USER",
    "GRANT CREATE ON SCHEMA app_api",
    "SET LOCAL ROLE riwaq_public_image_api_owner;",
    "CREATE FUNCTION app_api.resolve_public_listing_image(",
    "REVOKE ALL ON FUNCTION",
    "RESET ROLE;",
    "REVOKE riwaq_public_image_api_owner FROM CURRENT_USER;",
    "REVOKE CREATE ON SCHEMA app_api",
    "COMMIT;"
  ].map((fragment) => canonicalSql.indexOf(fragment));
  if (ordered.some((position) => position < 0) ||
      ordered.some((position, index) => index > 0 && position <= ordered[index - 1])) {
    throw new Error("0020 statement ordering changed; review Neon compatibility before applying.");
  }

  const roleAlterStart = canonicalSql.indexOf("ALTER ROLE riwaq_public_image_api_owner");
  const roleAlterEnd = canonicalSql.indexOf(";", roleAlterStart);
  const roleAlter = canonicalSql.slice(roleAlterStart, roleAlterEnd + 1);
  if (!/NOLOGIN/.test(roleAlter) || !/NOINHERIT/.test(roleAlter) ||
      !/NOSUPERUSER/.test(roleAlter) || !/NOCREATEDB/.test(roleAlter) ||
      !/NOCREATEROLE/.test(roleAlter) || !/NOREPLICATION/.test(roleAlter) ||
      !/NOBYPASSRLS/.test(roleAlter)) {
    throw new Error("0020 resolver-owner role hardening changed; inspect before adapting for Neon.");
  }

  const functionStart = canonicalSql.indexOf("CREATE FUNCTION app_api.resolve_public_listing_image(");
  const functionEnd = canonicalSql.indexOf("$function$;", functionStart);
  if (functionStart < 0 || functionEnd < 0) {
    throw new Error("0020 resolver function body could not be isolated safely.");
  }
  const functionSql = canonicalSql.slice(functionStart, functionEnd);
  for (const fragment of [
    "SECURITY DEFINER",
    "SET search_path = pg_catalog, public, app_api, pg_temp",
    "a.storage_path",
    "a.file_size_bytes <= 15728640",
    "a.attachment_type = 'listing_image'",
    "a.visibility = 'public'"
  ]) {
    if (!functionSql.includes(fragment)) {
      throw new Error(`0020 resolver security contract changed; missing: ${fragment}`);
    }
  }
  if (functionSql.includes("payment_proof")) {
    throw new Error("0020 resolver must not include payment-proof handling.");
  }

  // Neon does not allow this non-superuser executor to ALTER ROLE ... NOSUPERUSER.
  // CREATE ROLE uses PostgreSQL's safe NOSUPERUSER default, which postflight verifies.
  // Neon also requires the executor's SET-only membership to remain recorded.
  const withoutOuterTransaction = canonicalSql
    .slice(canonicalSql.indexOf("BEGIN;") + "BEGIN;".length,
      canonicalSql.lastIndexOf("COMMIT;"))
    .trim();
  const neonRoleAlter = "ALTER ROLE riwaq_public_image_api_owner NOLOGIN NOCREATEDB NOCREATEROLE NOINHERIT NOREPLICATION NOBYPASSRLS;";
  const withoutRoleAlter = withoutOuterTransaction.replace(roleAlter, neonRoleAlter);
  if (withoutRoleAlter === withoutOuterTransaction) {
    throw new Error("0020 canonical role hardening could not be adapted for Neon.");
  }
  const withoutMembershipRevoke = withoutRoleAlter.replace(
    "REVOKE riwaq_public_image_api_owner FROM CURRENT_USER;",
    "-- Retain Neon-managed SET-only membership; postflight verifies INHERIT=FALSE and ADMIN=FALSE."
  );
  const explicitMembershipOptions = withoutMembershipRevoke.replace(
    "WITH INHERIT FALSE, SET TRUE;",
    "WITH INHERIT FALSE, SET TRUE, ADMIN FALSE;"
  );
  if (explicitMembershipOptions === withoutMembershipRevoke) {
    throw new Error("0020 SET-only membership grant could not be hardened with ADMIN FALSE.");
  }
  return explicitMembershipOptions;
}

export function assertNeonTarget({ connectionString, projectId, branchId, endpoints }) {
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
  (SELECT rolsuper FROM pg_roles WHERE rolname = current_user) AS executor_is_superuser,
  (SELECT rolcreaterole FROM pg_roles WHERE rolname = current_user) AS executor_can_create_roles,
  (SELECT pg_get_userbyid(nspowner) FROM pg_namespace WHERE nspname = 'app_api') AS app_api_owner,
  (SELECT pg_get_userbyid(relowner) FROM pg_class WHERE oid = 'public.attachments'::regclass) AS attachments_owner,
  (SELECT pg_get_userbyid(relowner) FROM pg_class WHERE oid = 'public.listings'::regclass) AS listings_owner,
  (SELECT pg_get_userbyid(relowner) FROM pg_class WHERE oid = 'public.categories'::regclass) AS categories_owner,
  (SELECT pg_get_userbyid(relowner) FROM pg_class WHERE oid = 'public.listing_periods'::regclass) AS periods_owner,
  EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'riwaq_app_public') AS has_public_app_role,
  EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'riwaq_app_admin') AS has_admin_app_role,
  EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'riwaq_public_api_owner') AS has_public_api_owner,
  EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'riwaq_public_image_api_owner') AS resolver_owner_already_exists,
  to_regprocedure('app_api.resolve_public_listing_image(character varying,uuid)') IS NOT NULL AS resolver_already_exists,
  has_schema_privilege(current_user, 'app_api', 'CREATE') AS executor_can_create_in_app_api,
  has_schema_privilege(current_user, 'public', 'CREATE') AS executor_can_use_public_schema
`;

function assertPreflight(state) {
  const checks = [
    [state.database_name === EXPECTED_DATABASE, "Connected database is not neondb."],
    [state.executor === EXPECTED_EXECUTOR, "Migration executor must be neondb_owner."],
    [state.executor_is_superuser === false, "Unexpected superuser executor; stop and review target privileges."],
    [state.executor_can_create_roles === true, "Executor cannot create the dedicated resolver-owner role."],
    [state.app_api_owner === EXPECTED_EXECUTOR, "app_api schema owner is not neondb_owner."],
    [state.attachments_owner === EXPECTED_EXECUTOR, "attachments table owner is not neondb_owner."],
    [state.listings_owner === EXPECTED_EXECUTOR && state.categories_owner === EXPECTED_EXECUTOR &&
      state.periods_owner === EXPECTED_EXECUTOR, "A resolver source table has an unexpected owner."],
    [state.has_public_app_role && state.has_admin_app_role && state.has_public_api_owner,
      "Required application/API-owner roles from prior migrations are missing."],
    [!state.resolver_owner_already_exists && !state.resolver_already_exists,
      "0020 resolver role or function already exists; refusing to reapply."],
    [state.executor_can_create_in_app_api && state.executor_can_use_public_schema,
      "Executor lacks the schema privileges required by the canonical migration."]
  ];
  const failed = checks.filter(([ok]) => !ok).map(([, message]) => message);
  if (failed.length) throw new Error(`0020 preflight failed: ${failed.join(" ")}`);
}

const POSTFLIGHT_SQL = `
SELECT
  current_database() = 'neondb' AS correct_database,
  current_user = 'neondb_owner' AS executor_restored,
  EXISTS (
    SELECT 1 FROM pg_roles
    WHERE rolname = 'riwaq_public_image_api_owner'
      AND rolcanlogin = FALSE AND rolsuper = FALSE
      AND rolcreatedb = FALSE AND rolcreaterole = FALSE
      AND rolreplication = FALSE AND rolbypassrls = FALSE
      AND rolinherit = FALSE
  ) AS resolver_owner_is_least_privilege,
  pg_get_userbyid((SELECT proowner FROM pg_proc
    WHERE oid = to_regprocedure('app_api.resolve_public_listing_image(character varying,uuid)')))
    = 'riwaq_public_image_api_owner' AS resolver_has_dedicated_owner,
  (SELECT prosecdef FROM pg_proc
    WHERE oid = to_regprocedure('app_api.resolve_public_listing_image(character varying,uuid)')) AS resolver_is_security_definer,
  EXISTS (
    SELECT 1 FROM pg_proc p
    WHERE p.oid = to_regprocedure('app_api.resolve_public_listing_image(character varying,uuid)')
      AND 'search_path=pg_catalog, public, app_api, pg_temp' = ANY(p.proconfig)
  ) AS resolver_has_fixed_search_path,
  NOT has_schema_privilege('riwaq_public_image_api_owner', 'app_api', 'CREATE') AS temporary_create_revoked,
  NOT has_table_privilege('riwaq_public_image_api_owner', 'public.listings', 'SELECT')
    AND NOT has_table_privilege('riwaq_public_image_api_owner', 'public.categories', 'SELECT')
    AND NOT has_table_privilege('riwaq_public_image_api_owner', 'public.listing_periods', 'SELECT')
    AND NOT has_table_privilege('riwaq_public_image_api_owner', 'public.attachments', 'SELECT')
    AS no_broad_table_select,
  has_column_privilege('riwaq_public_image_api_owner', 'public.listings', 'id', 'SELECT')
    AND has_column_privilege('riwaq_public_image_api_owner', 'public.listings', 'listing_number', 'SELECT')
    AND has_column_privilege('riwaq_public_image_api_owner', 'public.listings', 'listing_status', 'SELECT')
    AND has_column_privilege('riwaq_public_image_api_owner', 'public.listings', 'category_id', 'SELECT')
    AS listing_columns_granted,
  has_column_privilege('riwaq_public_image_api_owner', 'public.categories', 'id', 'SELECT')
    AND has_column_privilege('riwaq_public_image_api_owner', 'public.categories', 'parent_id', 'SELECT')
    AND has_column_privilege('riwaq_public_image_api_owner', 'public.categories', 'type', 'SELECT')
    AND has_column_privilege('riwaq_public_image_api_owner', 'public.categories', 'is_active', 'SELECT')
    AND has_column_privilege('riwaq_public_image_api_owner', 'public.categories', 'is_visible', 'SELECT')
    AS category_columns_granted,
  has_column_privilege('riwaq_public_image_api_owner', 'public.listing_periods', 'listing_id', 'SELECT')
    AND has_column_privilege('riwaq_public_image_api_owner', 'public.listing_periods', 'period_status', 'SELECT')
    AND has_column_privilege('riwaq_public_image_api_owner', 'public.listing_periods', 'starts_at', 'SELECT')
    AND has_column_privilege('riwaq_public_image_api_owner', 'public.listing_periods', 'ends_at', 'SELECT')
    AS period_columns_granted,
  has_column_privilege('riwaq_public_image_api_owner', 'public.attachments', 'id', 'SELECT')
    AND has_column_privilege('riwaq_public_image_api_owner', 'public.attachments', 'listing_id', 'SELECT')
    AND has_column_privilege('riwaq_public_image_api_owner', 'public.attachments', 'attachment_type', 'SELECT')
    AND has_column_privilege('riwaq_public_image_api_owner', 'public.attachments', 'visibility', 'SELECT')
    AND has_column_privilege('riwaq_public_image_api_owner', 'public.attachments', 'mime_type', 'SELECT')
    AND has_column_privilege('riwaq_public_image_api_owner', 'public.attachments', 'file_size_bytes', 'SELECT')
    AND has_column_privilege('riwaq_public_image_api_owner', 'public.attachments', 'storage_path', 'SELECT')
    AS attachment_columns_granted,
  NOT has_column_privilege('riwaq_public_image_api_owner', 'public.attachments', 'file_name', 'SELECT')
    AND NOT has_column_privilege('riwaq_public_image_api_owner', 'public.attachments', 'payment_id', 'SELECT')
    AS private_attachment_columns_denied,
  NOT EXISTS (
    SELECT 1 FROM pg_proc p
    CROSS JOIN LATERAL aclexplode(COALESCE(p.proacl, acldefault('f', p.proowner))) acl
    WHERE p.oid = to_regprocedure('app_api.resolve_public_listing_image(character varying,uuid)')
      AND acl.grantee = 0 AND acl.privilege_type = 'EXECUTE'
  ) AS public_cannot_execute,
  has_function_privilege('riwaq_app_public', 'app_api.resolve_public_listing_image(character varying,uuid)', 'EXECUTE')
    AS public_app_can_execute,
  NOT has_function_privilege('riwaq_app_admin', 'app_api.resolve_public_listing_image(character varying,uuid)', 'EXECUTE')
    AS admin_app_cannot_execute,
  NOT has_table_privilege('riwaq_app_public', 'public.attachments', 'SELECT')
    AND NOT has_table_privilege('riwaq_app_public', 'public.listings', 'SELECT')
    AS public_app_has_no_direct_table_access,
  EXISTS (
    SELECT 1 FROM pg_auth_members m
    JOIN pg_roles member_role ON member_role.oid = m.member
    JOIN pg_roles granted_role ON granted_role.oid = m.roleid
    WHERE member_role.rolname = current_user
      AND granted_role.rolname = 'riwaq_public_image_api_owner'
      AND m.set_option = TRUE AND m.inherit_option = FALSE AND m.admin_option = FALSE
  ) AS executor_retains_set_only_membership;
`;

function assertPostflight(state) {
  const required = [
    "correct_database", "executor_restored", "resolver_owner_is_least_privilege",
    "resolver_has_dedicated_owner", "resolver_is_security_definer",
    "resolver_has_fixed_search_path", "temporary_create_revoked",
    "no_broad_table_select", "listing_columns_granted", "category_columns_granted",
    "period_columns_granted", "attachment_columns_granted",
    "private_attachment_columns_denied", "public_cannot_execute",
    "public_app_can_execute", "admin_app_cannot_execute",
    "public_app_has_no_direct_table_access", "executor_retains_set_only_membership"
  ];
  const failed = required.filter((key) => state[key] !== true);
  if (failed.length) {
    throw new Error(`0020 postflight verification failed: ${failed.join(", ")}. The transaction was rolled back; inspect before retrying.`);
  }
}

async function main() {
  if (process.env.APPLY_NEON_0020 !== "true") {
    throw new Error("Set APPLY_NEON_0020=true explicitly to apply this migration.");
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
  const canonicalPath = path.resolve(here, "../../database/migrations/0020_public_image_resolution_api.sql");
  const canonicalSql = await readFile(canonicalPath, "utf8");
  const migrationSql = buildNeon0020Sql(canonicalSql);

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
    console.log("Neon-compatible migration 0020 applied and postflight-verified successfully.");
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
