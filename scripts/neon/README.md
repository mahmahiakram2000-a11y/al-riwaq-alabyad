# Neon-compatible application API migration (0017)

The canonical migration remains `database/migrations/0017_application_api_permissions.sql`.
Do not edit that historical migration. Neon requires a provider-specific execution
adapter because its managed database owner cannot change role SUPERUSER attributes,
and transferring function ownership requires membership in the target owner roles.

## What the adapter changes

`apply-0017.mjs` reads the canonical migration and makes only these guarded changes:

1. Replaces the unsupported role-attribute ALTER statements with `NOINHERIT`.
   The API owner roles are created with PostgreSQL's safe defaults: NOLOGIN,
   NOSUPERUSER, NOCREATEDB, NOCREATEROLE, NOREPLICATION and NOBYPASSRLS.
2. Grants the migration executor membership in the two API-owner roles with
   `INHERIT FALSE, SET TRUE, ADMIN FALSE`. This permits explicit `SET ROLE`
   for SECURITY DEFINER ownership transfers without inheriting owner privileges
   or being able to administer those memberships.
3. Leaves the database-owner membership in place. Neon records this grant under
   its platform-managed grantor, so the migration session cannot revoke it.
   The membership is constrained to SET ROLE only; application roles are never
   made members of API-owner or worker roles.

The public/admin API function definitions, table grants, fixed search paths,
and explicit application function grants come from the canonical migration.
Because Neon does not let the migration executor alter ACLs or comments on functions
after ownership has moved, the adapter replaces the broad function-ACL block with
owner-scoped `SET LOCAL ROLE` sections: the public owner revokes/grants only its
five public routines, and the admin owner does the same for its four admin routines.
Administrative function comments are also applied while explicitly set to the admin
owner. Each role switch is reset before continuing; no application role receives
membership in either owner role.

The adapter fails closed if the canonical migration's expected role-attribute block,
function ACL block, admin function-comment block, or final API ownership-transfer
statement changes.

## Target verification and apply (only after separate approval)

The adapter requires all of the following environment variables:

- `APPLY_NEON_0017=true` — explicit execution opt-in.
- `NEON_DATABASE_URL` — direct (non-pooled) connection string. Never commit or print it.
- `NEON_API_KEY` — Neon API key used only to verify endpoint metadata. Never commit or print it.
- `EXPECTED_NEON_PROJECT_ID` — expected Neon project ID.
- `EXPECTED_NEON_BRANCH_ID` — expected branch ID, such as `br-...`.

Before opening the database connection, the script asks the Neon API for the
endpoints belonging to the expected project and branch, then requires the
connection URL hostname to match one of those endpoint hosts exactly. A mismatch,
pooled hostname, missing variable, or failed API verification stops execution
before the migration is sent to PostgreSQL.

Example (use your secret manager or local environment; do not paste credentials
into source control or chat):

```bash
APPLY_NEON_0017=true \
NEON_DATABASE_URL="$NEON_DATABASE_URL" \
NEON_API_KEY="$NEON_API_KEY" \
EXPECTED_NEON_PROJECT_ID="$EXPECTED_NEON_PROJECT_ID" \
EXPECTED_NEON_BRANCH_ID="$EXPECTED_NEON_BRANCH_ID" \
node scripts/neon/apply-0017.mjs
```

Preconditions:
- Migration 0016 has already been applied and verified.
- `app_api` does not already exist.
- The user has explicitly approved applying 0017 to that exact branch.

The script does not create LOGIN roles, application credentials, or secrets.
It does not apply migration 0018.

## Tests

```bash
node --test scripts/neon/apply-0017.test.mjs
```

The SQL postcondition test verifies the membership option flags and separation
of application roles from API-owner and worker roles. The adapter unit tests
also verify exact branch/endpoint matching and rejection of pooled connections.

These tests are not a substitute for applying the adapter to a disposable Neon
branch and running `database/tests/0017_application_api_permissions.sql`.
