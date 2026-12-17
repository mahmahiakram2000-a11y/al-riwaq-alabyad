# Neon-compatible application API migration (0017)

The canonical migration remains `database/migrations/0017_application_api_permissions.sql`.
Do not edit that historical migration. Neon requires a provider-specific execution
adapter because its managed database owner cannot change role SUPERUSER attributes,
and transferring function ownership requires membership in the target
owner roles.

## What the adapter changes

`apply-0017.mjs` reads the canonical migration and makes only these guarded changes:

1. Replaces the unsupported role-attribute ALTER statements with `NOINHERIT`.
   The API owner roles are created with PostgreSQL's safe defaults: NOLOGIN,
   NOSUPERUSER, NOCREATEDB, NOCREATEROLE, NOREPLICATION and NOBYPASSRLS.
2. Grants the active migration session membership with explicit SET ROLE capability in the two API-owner roles so
   PostgreSQL permits the SECURITY DEFINER function ownership transfers.
3. Leaves the database-owner membership in place. Neon records this grant under its platform-managed grantor, so the migration session cannot revoke it. The database owner is already privileged; application roles are never made members of API-owner or worker roles.

The application roles are never made members of API-owner or worker roles. The
public/admin API function definitions, table grants, fixed search paths, and
explicit application function grants come from the canonical migration unchanged.

The adapter fails closed if the canonical migration's expected role-attribute block or final API ownership-transfer statement changes. Its unit tests check the transformed
SQL without requiring a database.

## Apply (only after separate approval)

Use a direct, non-pooled Neon connection string. Never commit or print it.

```bash
APPLY_NEON_0017=true NEON_DATABASE_URL='postgresql://...' node scripts/neon/apply-0017.mjs
```

Preconditions:
- Migration 0016 has already been applied and verified.
- `app_api` does not already exist.
- The connection is to the intended Neon branch and database.
- The user has explicitly approved applying 0017 to that branch.

The script checks the first two conditions and requires the explicit
`APPLY_NEON_0017=true` switch. It does not create LOGIN roles, application
credentials, secrets, or connections. It does not apply migration 0018.

## Tests

```bash
node --test scripts/neon/apply-0017.test.mjs
```

The SQL adapter tests are not a substitute for applying it to a disposable Neon
branch and running `database/tests/0017_application_api_permissions.sql`.
