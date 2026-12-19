# Private Image Storage Runtime Composition — Design

> Status: partially implemented; provider activation remains separately gated.
> Provider status: Cloudflare R2 remains a provisional candidate, not a final provider selection or activation.
> Scope: define how the application may compose the existing private-image resolver, storage adapter, and Next.js route.
> This document adds no runtime code, dependency, credential, bucket, migration, route, or deployment change.

## 1. Current repository findings

The current `main` branch contains:

- `lib/storage/private-image-storage.ts`: server-only provider-neutral interface and an unconfigured implementation.
- `lib/storage/cloudflare-r2-private-image-storage.ts`: dependency-free bounded R2 adapter core. It accepts an injected GetObject sender and has no credentials or SDK client.
- `lib/db/public-image-resolution.ts`: validates the listing code and attachment UUID, verifies the database session role is `riwaq_app_public`, and returns only the internal storage key, MIME type, and byte length.
- `lib/api/public-image-route-core.ts`: testable handler that authorizes through the resolver before touching storage, checks exact size and image signature, and emits restrictive response headers.
- `lib/db/pool.ts`: server-only public database pool sourced from `RIWAQ_PUBLIC_DATABASE_URL`.

Current implementation and remaining gaps:

- The server-only database resolver wrapper and Next.js image Route Handler are present on the current branch.
- The private storage runtime lazily composes the R2 adapter when all server-side configuration is present; without configuration it remains unconfigured and fails closed.
- The AWS SDK v3 dependency and GetObject-only sender are present.
- No R2 account, credentials, or bucket are provisioned/configured by this repository change.

The route core, resolver, and storage adapter are exercised through injected test doubles. The production route is wired, but real object delivery remains unavailable unless a separately approved private provider is configured.

## 2. Required architecture

Keep the data path strictly one-way:

1. Next.js Route Handler receives only the listing code and image UUID.
2. The route core validates both values.
3. A server-only resolver uses the existing public database pool and the narrowly scoped SQL function.
4. A denied or unavailable resolver result ends the request before storage is called.
5. Only after successful authorization does the route core pass the resolver-returned internal object key to `PrivateImageStorage`.
6. The route core verifies byte length and image signature before returning bytes.

The browser must never supply or receive an object key, bucket, provider endpoint, credentials, or signed URL. The database key is treated only as an internal object key; it must never be interpreted as a URL.

## 3. Server-only composition modules

Proposed modules for a later implementation PR:

- `lib/db/public-image-resolver.ts` (implemented)
  - Imports `server-only`.
  - Wraps `resolvePublicImage(getPublicDatabasePool(), listingNumber, imageId)`.
  - Does not expose the database pool or storage path to client code.

- `lib/storage/cloudflare-r2-client.ts`
  - Imports `server-only`.
  - Owns construction and lifecycle of one AWS SDK v3 `S3Client` per server process.
  - Reads only non-public server environment variables.
  - Uses a fixed endpoint derived from the validated account ID, region `auto`, and one configured private bucket.
  - Creates a `GetObjectCommand` sender and passes the adapter's abort signal to the SDK request.
  - Does not implement upload, delete, list, public URL, or presigning operations.

- `lib/storage/private-image-storage-runtime.ts` (implemented)
  - Imports `server-only`.
  - Is the single explicit composition point for the configured R2 reader.
  - Remains unconfigured when required environment values are absent; no fallback to a public URL, bucket, or provider.

- `app/api/public/listings/[listingNumber]/images/[imageId]/route.ts` (implemented)
  - Imports `server-only`.
  - Adapts Next.js route params to `createPublicImageGetHandler`.
  - Contains no provider SDK logic or authorization SQL.
  - Uses the existing public database role only.

The route must remain server-side. Provider modules must not be imported by client components, browser utilities, shared DTOs, or client-side data modules.

## 4. Environment configuration contract

Proposed server-only variables for a future R2 activation:

| Variable | Validation / purpose |
|---|---|
| `R2_ACCOUNT_ID` | Required 32-character hexadecimal account identifier; used only to construct the fixed R2 endpoint |
| `R2_PRIVATE_BUCKET` | Required validated bucket name; exactly one private bucket |
| `R2_ACCESS_KEY_ID` | Required non-empty read-only credential identifier |
| `R2_SECRET_ACCESS_KEY` | Required non-empty secret |

Rules:

- Never prefix these values with `NEXT_PUBLIC_`.
- Never put real values in Git, test fixtures, example files, PR text, build output, or logs.
- Validate all values before constructing the SDK client. Partial configuration must fail closed.
- The credential must be scoped to object-read access for the one private bucket; no write, delete, list, or bucket-administration permissions.
- Do not reuse a future upload credential.
- No environment variable is to be created or populated as part of this design.
- R2 remains provisional. Provider activation requires a separate explicit decision after pricing, region/latency, and operational review.

## 5. AWS SDK client requirements

The future client wrapper should:

- Use `@aws-sdk/client-s3` v3 only on the server.
- Set the endpoint to `https://<R2_ACCOUNT_ID>.r2.cloudflarestorage.com`.
- Set region to `auto`.
- Supply credentials explicitly from the server environment; do not rely on browser or developer-machine credential discovery.
- Configure a finite request timeout and a bounded retry policy (initial implementation should prefer one attempt unless a retry policy is separately tested).
- Send only `GetObjectCommand` for the fixed bucket and database-resolved key.
- Pass the adapter's abort signal to `client.send`.
- Require a Node.js streaming body that supports async iteration and destruction; reject unsupported body forms.
- Close/destroy the response body on timeout, abort, invalid stream, or size overflow.
- Expose only the minimal injected sender required by the existing adapter core.

Do not add `HeadObject` before `GetObject`; it adds another request and does not replace bounded stream validation. Do not trust provider Content-Type, ETag, or metadata as proof of image format.

The SDK integration PR must generate and commit `package-lock.json` using npm tooling. Never hand-author lockfile entries.

## 6. Resource and lifecycle constraints

- Reuse one configured S3 client per server process; do not create a new client per image request.
- Do not create a client or read credentials at module import time. Initialize lazily on the first authorized storage read.
- If the provider is not activated, the storage runtime remains unconfigured and returns a generic unavailable result.
- Do not keep database transactions open while reading from R2.
- Do not log object keys, secrets, raw provider errors, or provider URLs.
- The adapter's 15 MiB hard ceiling remains aligned with the route core's 15 MiB maximum.
- No caching, CDN, public bucket, presigned URL, upload, delete, lifecycle, or moderation workflow is included.

## 7. Required tests for implementation

### Resolver and route composition
- A malformed listing code or UUID performs no database or storage operation.
- Resolver denial returns generic 404 and causes zero storage calls.
- Resolver/database outage returns generic 503 and causes zero storage calls.
- The route passes only the resolver-returned key to storage.
- The route never returns a storage key, bucket, endpoint, credential, or provider error.
- The public database connection is verified as `riwaq_app_public`.

### SDK sender
- Client config uses the exact derived endpoint, region `auto`, fixed bucket, and explicit credentials.
- Request parameters cannot change endpoint, bucket, region, or credentials.
- Only `GetObjectCommand` is sent.
- Abort signal reaches the SDK request.
- Missing body, non-stream body, timeout, truncated body, and provider errors fail safely.
- Request attempts and timeouts are bounded.
- SDK client is reused and is not created at module import time.

### Security and regression
- No storage request occurs before current database eligibility is checked.
- The existing image signature, exact byte-length, and 15 MiB checks remain in force.
- Response headers remain `private, no-store`, `nosniff`, and `inline`; no redirect is returned.
- Public listing and image authorization tests remain passing.
- PostgreSQL 16 and 18 migration/authorization suites remain passing.

## 8. Implementation sequence and approval gates

1. Review this composition design and its current-repository findings.
2. Review the existing resolver wrapper, lazy SDK client factory, storage runtime, dependency/lockfile, and mocked tests.
3. Complete the route and disposable PostgreSQL integration test matrix before real delivery is enabled.
4. Review CI and security diffs in the current and any follow-up PRs.
5. Separately decide whether R2 is the final provider and review current official pricing and operational requirements.
6. Only after explicit approval, provision a private bucket and least-privilege read credential, configure server-side secrets, and perform controlled end-to-end tests.
7. Production activation and any real image migration require their own explicit approval.

No approval in this document authorizes account creation, bucket creation, API token creation, credential entry, Neon migration, deployment, or production activation.
