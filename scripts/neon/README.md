

---

# Neon-compatible safe public listing read API (0019)

The canonical SQL remains `database/migrations/0019_safe_public_listing_read_api.sql`.
The Neon adapter does not rewrite it: the development branch already has the
required SET-only membership for `riwaq_public_api_owner`, and the migration
already scopes function replacement, ACL changes, and comments to that owner.

## Why the adapter exists

Before applying, `apply-0019.mjs` verifies all of the following:

- Neon API confirms the exact project, branch, and direct (non-pooled) endpoint host.
- The connection reaches database `neondb` as `neondb_owner`.
- `app_api` and `public.attachments` are owned by `neondb_owner`.
- The executor has SET-only, non-inheriting membership in `riwaq_public_api_owner`.
- Both legacy public listing functions exist and are owned by `riwaq_public_api_owner`.
- No 0019 location columns or replacement functions already exist.
- The attachment column grants match the expected pre-0019 state.

The adapter then runs the unchanged canonical migration in its own transaction.
It performs postflight checks for the four replacement functions, removal of
the unsafe legacy functions, least-privilege attachment column access, revocation
of temporary schema CREATE, application-role execution, and absence of PUBLIC
execution grants. If any precondition fails, it stops before sending the migration.

## Required environment variables

- `APPLY_NEON_0019=true` — explicit execution opt-in.
- `NEON_DATABASE_URL` — direct (non-pooled) connection string.
- `NEON_API_KEY` — used only to verify endpoint metadata.
- `EXPECTED_NEON_PROJECT_ID` — expected project ID.
- `EXPECTED_NEON_BRANCH_ID` — exact target branch ID.

Never commit or paste credentials into source control or chat. The adapter does
not print credentials, create LOGIN roles, or create application secrets.

Example (execution is intentionally disabled unless separately approved):

```bash
APPLY_NEON_0019=true \
NEON_DATABASE_URL="$NEON_DATABASE_URL" \
NEON_API_KEY="$NEON_API_KEY" \
EXPECTED_NEON_PROJECT_ID="young-base-49737872" \
EXPECTED_NEON_BRANCH_ID="br-muddy-unit-bgf5fbtp" \
node scripts/neon/apply-0019.mjs
```

This command must only be used after explicit approval to apply 0019 to the
development branch. It is not a production migration command.

## Tests

```bash
node --test scripts/neon/apply-0019.test.mjs
```

The adapter tests verify canonical SQL preservation, owner-scoped ordering,
private image-field exclusion, exact branch/endpoint matching, and fail-closed
behavior when migration structure changes. They do not apply SQL to Neon.
