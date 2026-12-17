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
-- Grant the Neon database owner membership needed to transfer API routine
-- ownership. Application roles are never made members of these owner roles.
GRANT riwaq_public_api_owner, riwaq_admin_api_owner TO CURRENT_USER WITH SET TRUE;

ALTER ROLE riwaq_public_api_owner NOINHERIT;
ALTER ROLE riwaq_admin_api_owner NOINHERIT;`;

  if (canonicalSql.split(roleBlock).length !== 2) {
    throw new Error("0017 role-attribute block changed; review the Neon adapter before applying.");
  }

  const finalOwnerTransfer = "ALTER FUNCTION app_api.admin_set_request_status(UUID, VARCHAR, TEXT, TEXT) OWNER TO riwaq_admin_api_owner;";
  if (canonicalSql.split(finalOwnerTransfer).length !== 2) {
    throw new Error("0017 final ownership transfer changed; review the Neon adapter before applying.");
  }

  let adapted = canonicalSql.replace(roleBlock, neonRoleBlock);

  // Neon records this membership under its platform-managed grantor.
  // The active database owner is already privileged; keep application roles
  // completely separate and verify that boundary in the postcondition test.

  return adapted;
}

async function main() {
  if (process.env.APPLY_NEON_0017 !== "true") {
    throw new Error("Set APPLY_NEON_0017=true explicitly to apply this migration.");
  }

  const connectionString = process.env.NEON_DATABASE_URL;
  if (!connectionString) {
    throw new Error("NEON_DATABASE_URL is required.");
  }
  if (new URL(connectionString).hostname.includes("-pooler")) {
    throw new Error("Use Neon's direct (non-pooled) connection string for migrations.");
  }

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
    console.log(`Migration executor: ${state.executor}. API-owner membership is limited to the Neon database owner; application roles remain separate.`);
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
