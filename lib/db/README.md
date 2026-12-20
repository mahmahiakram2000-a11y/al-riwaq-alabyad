# Public database access

The Next.js application accesses PostgreSQL only from server-side modules under
`lib/db`. Browser components must never import these modules or receive a
database connection string.

## Environment variable and database identity

Configure `RIWAQ_PUBLIC_DATABASE_URL` in the server runtime environment (for
local development, use an ignored `.env.local` file). It must authenticate
as the dedicated `riwaq_public_login` LOGIN role.

- Do not prefix it with `NEXT_PUBLIC_`.
- Do not use a database owner, admin, migration, or worker connection.
- Do not commit the URL or place it in client-side code.
- The login role has `NOINHERIT` and no direct table or API privileges.
- On each new pooled connection, the server verifies `session_user` is
  `riwaq_public_login`, then executes `SET ROLE riwaq_app_public`.
- The non-login `riwaq_app_public` role supplies the exact public API grants.
  Application queries verify `current_user` is `riwaq_app_public`.
- Migration `0023_public_web_login_role.sql` creates this restricted LOGIN
  identity without embedding a password. A credential must be provisioned
  separately through the Neon role controls after the migration is reviewed
  and explicitly approved for the intended branch.

The pool is created lazily, uses a small connection limit, and applies a
statement timeout. It is reused across Next.js server module reloads. If the
connection authenticates with any other login role, pool connection setup
fails before the client is handed to application code.

## Public category catalogue

Use `getPublicCategories()` from a Server Component or another server-only
module. It calls only `app_api.public_categories()`; it does not query tables
directly. The database function remains responsible for filtering inactive or
hidden categories and hidden parent groups.

## Property category UI integration

The property landing page uses the database catalogue as the source of truth
for group/section visibility and ordering. Arabic labels, explanatory copy,
icons, card styling, and route links remain local UI metadata and are matched
to database records by their stable slugs.

- If `RIWAQ_PUBLIC_DATABASE_URL` is absent, the page uses the complete local
  catalogue. This keeps development and preview builds working without a
  database credential.
- If the variable is configured and the API call succeeds, only returned
  groups and sections are displayed, in the database's `sort_order`.
- If a configured connection fails, the page fails closed and displays an
  explanatory notice instead of showing potentially hidden categories.
- The page is request-rendered so runtime database visibility changes are not
  frozen into a build-time static page.

## Public pricing and duration integration

Use `getPublicPricing()` only from a Server Component or another server-only
module. It first verifies that `current_user` is exactly
`riwaq_app_public`, then reads only:

- `app_api.public_current_prices()`
- `app_api.public_duration_options()`

It does not query pricing tables directly. PostgreSQL `BIGINT` amounts are
preserved as strings or numbers because node-postgres commonly returns int8 as
a string.

The publication request page displays the current tariff schedule:

- Without `RIWAQ_PUBLIC_DATABASE_URL`, it uses the local values matching the
  approved initial tariff seed.
- With the variable configured, the database API is authoritative.
- If the configured connection or either API read fails, the page does not
  fall back to possibly stale local prices; it displays a clear warning.
- Section-specific prices (currently wedding halls) are shown separately from
  their parent group's general tariff.
- An empty database result remains empty; the UI does not invent missing
  prices or duration options.

This integration displays tariff information only. It does not create payment
orders, accept payments, submit publication requests, or publish listings.

## Local verification

```bash
npm run typecheck:public-db
npm run test:public-db
```

Both commands use fake query implementations and do not require a database URL
or a live database connection.
