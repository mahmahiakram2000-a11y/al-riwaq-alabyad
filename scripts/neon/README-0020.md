# Neon compatibility adapter for migration 0020

The canonical migration remains `database/migrations/0020_public_image_resolution_api.sql`.
This adapter is provider-specific and does not edit the historical migration.

## Why the adapter differs

The Neon development endpoint currently connects as `neondb_owner` (not a
superuser), with `CREATEROLE` and the required schema creation privileges.
The adapter is pinned to project `young-base-49737872`, development branch
`br-muddy-unit-bgf5fbtp`, and database `neondb`. It refuses any other branch,
including production.

Neon's managed role-grant behavior requires the temporary SET-only membership
used to create the SECURITY DEFINER function to remain recorded. The adapter
therefore retains that membership, but explicitly sets and verifies:
- `INHERIT FALSE`
- `SET TRUE`
- `ADMIN FALSE`

It preserves the full canonical role hardening explicitly: NOLOGIN, NOSUPERUSER,
NOCREATEDB, NOCREATEROLE, NOINHERIT, NOREPLICATION, and NOBYPASSRLS. This is
important because PostgreSQL-created roles default to LOGIN unless NOLOGIN is
explicitly set. Postflight checks every attribute.

The canonical resolver body, exact column grants, fixed search path, function
owner, and application execution grant are preserved. The adapter does not
create a LOGIN role, credentials, storage bucket, or application connection.

## Target and safeguards

Required environment variables:
- `APPLY_NEON_0020=true` — explicit execution opt-in.
- `NEON_DATABASE_URL` — direct, non-pooled connection string.
- `NEON_API_KEY` — used only to verify endpoint metadata.
- `EXPECTED_NEON_PROJECT_ID=young-base-49737872`
- `EXPECTED_NEON_BRANCH_ID=br-muddy-unit-bgf5fbtp`

The script checks the Neon API endpoint host against the direct connection
hostname, then checks the database, executor, schema/table owners, required
prior roles, and absence of the new role/function before opening a transaction.
Postflight verifies owner attributes, exact column-level access, no broad table
SELECT, no private attachment columns, fixed SECURITY DEFINER search path,
application role grants, absence of PUBLIC/admin execution, and the retained
SET-only membership. Any postflight failure rolls back the transaction.

Never commit credentials or paste them into source control or chat. The script
never prints credential values. It does not apply anything unless the opt-in
variable is exactly `true`.

Example (only after separate explicit approval to apply to this development
branch; do not run now):

```bash
APPLY_NEON_0020=true \
NEON_DATABASE_URL="$NEON_DATABASE_URL" \
NEON_API_KEY="$NEON_API_KEY" \
EXPECTED_NEON_PROJECT_ID="young-base-49737872" \
EXPECTED_NEON_BRANCH_ID="br-muddy-unit-bgf5fbtp" \
node scripts/neon/apply-0020.mjs
```

## Tests

```bash
node --test scripts/neon/apply-0020.test.mjs
```

These unit tests validate the SQL transformation, fail-closed drift detection,
target pinning, and transaction/postflight ordering. They do not connect to
Neon or apply SQL.
