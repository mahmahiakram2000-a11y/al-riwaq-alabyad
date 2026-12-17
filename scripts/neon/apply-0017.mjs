import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import pg from "pg";

const { Client } = pg;

export function buildNeon0017Sql(canonicalSql) {
  const roleBlock = `$roles$;

ALTER ROLE riwaq_public_api_owner
  NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOREPLICATION NOBYPASSRLS;
ALTER ROLE riwaq_admin_api_owner
  NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOREPLICATION NOBYPASSRLS;`;

  const neonRoleBlock = `$roles$;

-- Neon does not permit a database owner to change SUPERUSER attributes.
-- Grant SET ROLE only; do not allow the migration executor to inherit owner privileges.
-- Application roles are never made members of these owner roles.
GRANT riwaq_public_api_owner, riwaq_admin_api_owner TO CURRENT_USER
  WITH INHERIT FALSE, SET TRUE, ADMIN FALSE;

ALTER ROLE riwaq_public_api_owner NOINHERIT;
ALTER ROLE riwaq_admin_api_owner NOINHERIT;`;

  if (canonicalSql.split(roleBlock).length !== 2) {
    throw new Error("0017 role-attribute block changed; review the Neon adapter before applying.");
  }

  const finalOwnerTransfer = "ALTER FUNCTION app_api.admin_set_request_status(UUID, VARCHAR, TEXT, TEXT) OWNER TO riwaq_admin_api_owner;";
  if (canonicalSql.split(finalOwnerTransfer).length !== 2) {
    throw new Error("0017 final ownership transfer changed; review the Neon adapter before applying.");
  }

  const canonicalAclBlock = "-- Revoke all ambient function execution, then grant only the exact API surface.\nREVOKE ALL ON ALL FUNCTIONS IN SCHEMA app_api FROM PUBLIC;\nGRANT EXECUTE ON FUNCTION\n  app_api.public_categories(),\n  app_api.public_listings(VARCHAR, INTEGER, INTEGER),\n  app_api.public_listing_images(UUID),\n  app_api.public_current_prices(),\n  app_api.public_duration_options()\nTO riwaq_app_public, riwaq_app_admin;\n\nGRANT EXECUTE ON FUNCTION\n  app_api.admin_list_requests(VARCHAR, INTEGER, INTEGER),\n  app_api.admin_request_details(UUID),\n  app_api.admin_payment_records(UUID),\n  app_api.admin_set_request_status(UUID, VARCHAR, TEXT, TEXT)\nTO riwaq_app_admin;";
  const neonOwnerAclBlock = "-- Each API owner changes ACLs only on functions it owns. The migration executor\n-- has SET-only membership in both owner roles, so it must switch explicitly.\nSET LOCAL ROLE riwaq_public_api_owner;\nREVOKE ALL ON FUNCTION\n  app_api.public_categories(),\n  app_api.public_listings(VARCHAR, INTEGER, INTEGER),\n  app_api.public_listing_images(UUID),\n  app_api.public_current_prices(),\n  app_api.public_duration_options()\nFROM PUBLIC;\nGRANT EXECUTE ON FUNCTION\n  app_api.public_categories(),\n  app_api.public_listings(VARCHAR, INTEGER, INTEGER),\n  app_api.public_listing_images(UUID),\n  app_api.public_current_prices(),\n  app_api.public_duration_options()\nTO riwaq_app_public, riwaq_app_admin;\nRESET ROLE;\n\nSET LOCAL ROLE riwaq_admin_api_owner;\nREVOKE ALL ON FUNCTION\n  app_api.admin_list_requests(VARCHAR, INTEGER, INTEGER),\n  app_api.admin_request_details(UUID),\n  app_api.admin_payment_records(UUID),\n  app_api.admin_set_request_status(UUID, VARCHAR, TEXT, TEXT)\nFROM PUBLIC;\nGRANT EXECUTE ON FUNCTION\n  app_api.admin_list_requests(VARCHAR, INTEGER, INTEGER),\n  app_api.admin_request_details(UUID),\n  app_api.admin_payment_records(UUID),\n  app_api.admin_set_request_status(UUID, VARCHAR, TEXT, TEXT)\nTO riwaq_app_admin;\nRESET ROLE;";
  if (canonicalSql.split(canonicalAclBlock).length !== 2) {
    throw new Error("0017 function ACL block changed; review the Neon adapter before applying.");
  }
  const adaptedSql = canonicalSql.replace(roleBlock, neonRoleBlock);
  const aclAdaptedSql = adaptedSql.replace(canonicalAclBlock, neonOwnerAclBlock);
  const canonicalFunctionComments = "COMMENT ON FUNCTION app_api.admin_payment_records(UUID) IS\n  'Administrative-only payment review endpoint. Returns private proof storage paths; never grant to public role.';\nCOMMENT ON FUNCTION app_api.admin_set_request_status(UUID, VARCHAR, TEXT, TEXT) IS\n  'Permission-checked request state transition; audit identity and reason are transaction-local.';";
  const neonFunctionComments = `SET LOCAL ROLE riwaq_admin_api_owner;\n${canonicalFunctionComments}\nRESET ROLE;`;
  if (aclAdaptedSql.split(canonicalFunctionComments).length !== 2) {
    throw new Error("0017 function comment block changed; review the Neon adapter before applying.");
  }
  return aclAdaptedSql.replace(canonicalFunctionComments, neonFunctionComments);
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
  const matchingEndpoint = endpoints.find((endpoint) =>
    endpoint.branch_id === branchId && endpoint.project_id === projectId &&
    endpoint.host?.toLowerCase() === parsed.hostname.toLowerCase()
  );
  if (!matchingEndpoint) {
    throw new Error("The connection hostname does not belong to EXPECTED_NEON_BRANCH_ID in EXPECTED_NEON_PROJECT_ID.");
  }
  return parsed.hostname;
}

async function main() {
  if (process.env.APPLY_NEON_0017 !== "true") {
    throw new Error("Set APPLY_NEON_0017=true explicitly to apply this migration.");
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
  const canonicalPath = path.resolve(here, "../../database/migrations/0017_application_api_permissions.sql");
  const canonicalSql = await readFile(canonicalPath, "utf8");
  const adaptedSql = buildNeon0017Sql(canonicalSql);

  const client = new Client({ connectionString });
  try {
    await client.connect();
    const preflight = await client.query(`
      SELECT
        current_user AS executor,
        EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'riwaq_app_public') AS has_public_app_role,
        EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'riwaq_app_admin') AS has_admin_app_role,
        EXISTS (SELECT 1 FROM pg_namespace WHERE nspname = 'app_api') AS api_schema_exists
    `);

    const state = preflight.rows[0];
    if (!state.has_public_app_role || !state.has_admin_app_role) {
      throw new Error("Migration 0016 application roles are missing; apply and verify 0016 first.");
    }
    if (state.api_schema_exists) {
      throw new Error("Schema app_api already exists; inspect the database instead of reapplying 0017.");
    }

    await client.query(adaptedSql);
    console.log("Neon-compatible application API migration 0017 applied successfully.");
    console.log(`Verified Neon project ${projectId}, branch ${branchId}, and executor ${state.executor}. No credentials were printed.`);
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
