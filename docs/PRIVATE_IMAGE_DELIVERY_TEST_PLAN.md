# Private Image Delivery — Integration Test Plan

Status: implementation plan for the current server-side image route. No provider activation or live storage/database operation is authorized by this document.

## Current implementation boundary

The current route is:

`GET /api/public/listings/{listingNumber}/images/{imageId}`

It validates the public listing code and UUID, resolves eligibility through `app_api.resolve_public_listing_image` using the `riwaq_app_public` database role, and only then reads the private object. The route validates the declared size, exact returned byte length, and JPEG/PNG/WebP signature before returning the image. Responses use `private, no-store` and `nosniff`.

The route now also limits each handler instance to eight simultaneous storage reads. Requests above that limit receive a generic 503 response and `Retry-After: 2`. This is a per-process guard, not a global rate limiter; production edge-level rate limiting remains a separate operational requirement.

## Automated test layers

### 1. Route-core integration tests (no external services)

Run:

```sh
npm run typecheck:public-db
npm run test:public-db
```

Required scenarios:

- Invalid listing code or image UUID: 400, no database resolver or storage call.
- Resolver returns no eligible row: generic 404, no storage call.
- Resolver throws: generic 503, no storage call.
- Eligible image: exact database-resolved object key passed to storage; verified bytes and restrictive headers returned.
- Declared size is zero, unsafe, or greater than 15 MiB: reject before storage.
- Actual byte length differs from the database declaration: reject.
- MIME/signature mismatch, empty bytes, or unsupported MIME: reject.
- Provider errors and internal object keys never appear in the response.
- Missing storage configuration fails closed.
- Eight reads may be active concurrently; the ninth is rejected with 503 and Retry-After.
- A failed read releases its concurrency slot.

### 2. Storage-adapter tests (in-memory sender)

Run:

```sh
npm run typecheck:r2-adapter
npm run test:r2-adapter
```

These tests inject an in-memory GetObject sender. They must cover fixed endpoint/bucket/key use, unsafe key rejection, byte ceiling, truncated/oversized streams, abort/timeout cleanup, and sanitized provider failures. They do not contact R2.

### 3. Database integration matrix (separate disposable PostgreSQL environment)

This layer must run against disposable PostgreSQL 16 and 18 databases built from the repository migrations. It must not use the production Neon branch or any production connection string.

For each database version, provision fixtures for:

| Fixture | Expected resolver result |
|---|---|
| Published listing, active period, visible group and section, public listing image | One row |
| Expired period or future start | Zero rows |
| Hidden/inactive section | Zero rows |
| Hidden/inactive parent group | Zero rows |
| Private attachment | Zero rows |
| `payment_proof` attachment | Zero rows |
| Attachment belongs to another listing | Zero rows |
| Unknown listing code or image UUID | Zero rows |

Privilege assertions:

- `riwaq_app_public` can execute the resolver.
- `riwaq_app_public` cannot directly select private attachment columns.
- PUBLIC and unrelated application roles cannot execute the resolver.
- Resolver ownership, SECURITY DEFINER setting, fixed search_path, and column-level grants match migration 0020.

The repository's current resolver unit tests use a fake query port. They do not constitute this live PostgreSQL fixture matrix. The disposable-database suite is therefore a remaining pre-activation verification item and must be implemented/run separately before real image delivery is enabled.

## Operational end-to-end test (future approval gate)

Only after a separate approval to provision and configure a private storage provider:

1. Use a non-production private bucket and a dedicated read-only credential.
2. Upload one harmless test image through a controlled administrative process.
3. Verify successful image delivery through the application route.
4. Hide or expire the fixture listing and verify subsequent requests return 404 without object reads.
5. Verify private/payment-proof objects remain inaccessible.
6. Verify no provider URL, object key, credential, or redirect is exposed.
7. Remove test objects and credentials through an audited cleanup procedure.

This future stage is not part of the current PR. No account, bucket, credential, Neon migration, or production activation is created or changed here.
