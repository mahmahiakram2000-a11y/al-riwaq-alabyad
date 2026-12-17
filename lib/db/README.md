# Public database access

The Next.js application accesses PostgreSQL only from server-side modules under
`lib/db`. Browser components must never import these modules or receive a
database connection string.

## Environment variable

Configure `RIWAQ_PUBLIC_DATABASE_URL` in the server runtime environment (for
local development, use an ignored `.env.local` file). It must contain a
connection URL for the dedicated `riwaq_app_public` role only.

- Do not prefix it with `NEXT_PUBLIC_`.
- Do not use a database owner, admin, migration, or worker connection.
- Do not commit the URL or place it in client-side code.
- This phase does not create the role, issue credentials, or connect to Neon.

The pool is created lazily, uses a small connection limit, and applies a
statement timeout. It is reused across Next.js server module reloads.

## Public category catalogue

Use `getPublicCategories()` from a Server Component or another server-only
module. It calls only `app_api.public_categories()`; it does not query tables
directly. The database function remains responsible for filtering inactive or
hidden categories and hidden parent groups.

This initial integration deliberately does not connect listings, prices,
attachments, or admin functions.

## Local verification

```bash
npm run typecheck:public-db
npm run test:public-db
```

Both commands use a fake query implementation and do not require a database URL
or a live database connection.
