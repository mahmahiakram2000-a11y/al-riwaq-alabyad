# Public Image Delivery Contract

> Status: implemented in part; this contract remains the security baseline for the current route.
> Scope: anonymous delivery of approved property photographs through the application server.
> The route and database resolver are implemented. This contract itself does not provision a provider, credential, bucket, or production storage configuration.

## 1. Security objectives

The browser must never receive a storage object path, storage credential, provider endpoint, bucket name, or permanent direct-storage URL. Storage remains private. Every image request is authorized against the current listing and attachment state before the application reads file bytes.

The public route is a delivery endpoint, not an authorization token. An opaque attachment UUID is not a secret and must never replace server-side eligibility checks.

## 2. Public URL contract

Use the permanent public listing code and attachment ID:

`GET /api/public/listings/{listing_number}/images/{image_id}`

Example (illustrative only):

`/api/public/listings/LU-00001/images/00000000-0000-4000-8000-000000000001`

The URL must not contain the listing's internal database UUID, storage path, provider, bucket, or applicant information. The route accepts only a syntactically valid listing code and UUID; malformed values are rejected before database or storage access.

## 3. Request processing order

The implemented Route Handler performs these steps in order:

1. Validate and normalize the route parameters. Reject malformed values.
2. Call a narrowly scoped server-only database resolver with the listing code and attachment UUID.
3. The resolver re-evaluates all current publication and visibility predicates and confirms that this exact attachment belongs to this exact listing.
4. If no eligible row is returned, respond with the same `404 Not Found` response. Do not disclose whether the listing, image, or publication period failed eligibility.
5. Only after successful resolution, ask the storage adapter to read the private object using the returned internal storage path.
6. Validate the returned object and stream its bytes to the response. Never redirect the browser to the storage provider.
7. If the object is missing or inconsistent, return a generic server-side failure, log a correlation ID and safe internal diagnostic, and never include the storage path or provider response in the public body.

No storage request may occur before database authorization succeeds.

## 4. Eligibility predicate

The database resolver must require all of the following in one database statement / consistent snapshot:

- Listing permanent code matches the route.
- Listing status is `published`.
- An active publication period exists with `starts_at <= statement_timestamp()` and `ends_at > statement_timestamp()`.
- The listing's section is active and visible.
- The parent group is active and visible.
- Attachment ID matches the route and `attachments.listing_id` matches the listing row.
- Attachment purpose is exactly `listing_image`.
- Attachment visibility is exactly `public`.
- MIME metadata is one of `image/jpeg`, `image/png`, or `image/webp`.
- Stored size is positive and no greater than the configured public-image maximum.

The resolver must not authorize by attachment ID alone, request ID alone, or a stale result previously returned by the list/detail API. It must not return payment proofs or private images.

The same publication predicates must remain aligned with `app_api.public_listing_page`, `public_listing_detail`, and `public_listing_images`. Prefer sharing a carefully reviewed SQL predicate/helper where feasible; otherwise add regression tests that assert parity.

## 5. Database boundary

The browser-facing role must receive only EXECUTE on the resolver; it must not receive direct SELECT on `attachments` or other private tables.

Proposed internal function:

`app_api.resolve_public_listing_image(p_listing_number text, p_image_id uuid)`

Proposed behavior:

- Return zero rows when the image is not currently public and eligible.
- Return at most one row for an eligible image.
- Return only the internal fields required by the server adapter: `storage_path`, `mime_type`, and `file_size_bytes`.
- Never return applicant IDs, request IDs, payment IDs, file names, or other attachment metadata.
- The `storage_path` is a server-only value. It must never be serialized into a public DTO, log message, exception, telemetry event, HTML, or response header.

Security-definer ownership and grants must be designed with least privilege. A dedicated NOLOGIN owner such as `riwaq_public_image_api_owner` is proposed, subject to catalog and privilege review. It must not inherit broad owner/admin roles. Grant only the exact column reads and routine permissions required; do not grant broad table access merely for convenience. Fix `search_path` to trusted schemas and revoke EXECUTE from PUBLIC. The application public role receives EXECUTE only.

No migration should be written or applied until the exact schema dependencies, owner membership model, ACLs, function body, and PostgreSQL 16/18 tests have been reviewed.

## 6. Application and storage adapter boundary

The Route Handler should depend on two server-only interfaces:

- A database resolver that returns a typed, short-lived internal resolution result or no result.
- A storage adapter that reads an object by an opaque provider-specific key and returns a byte stream plus verified metadata.

The route must not import provider SDKs directly. The adapter owns provider-specific access and can be implemented later without changing the public URL or authorization contract.

Storage requirements:

- Private bucket/container; public access disabled.
- Credentials available only in server runtime, never NEXT_PUBLIC variables or browser bundles.
- No presigned URL returned to the browser.
- No user-controlled storage path or bucket parameter.
- No arbitrary URL fetching; this prevents SSRF.
- No path traversal or provider-key concatenation from untrusted route input.
- Bound read time, response size, and concurrency.
- Treat provider metadata as untrusted; verify actual content format before serving.

The provider and exact object-key convention remain UNRESOLVED and must be chosen before implementing the adapter.

## 7. HTTP response contract

Successful response:

- Status: `200`.
- Body: image bytes streamed by the application.
- `Content-Type`: verified allowlisted MIME type.
- `X-Content-Type-Options: nosniff`.
- `Content-Disposition: inline`.
- `Cache-Control: private, no-store` initially.
- No `Location` header and no redirect to storage.
- No storage-specific headers, paths, identifiers, or credentials.

Failure behavior:

| Condition | Public response |
|---|---|
| Malformed listing code or image UUID | `400 Bad Request` (or framework-level route validation response) |
| Listing/image not eligible, private, mismatched, expired, hidden, or missing | Generic `404 Not Found` |
| Storage object missing or metadata mismatch after successful authorization | Generic `502 Bad Gateway` or `500 Internal Server Error`; do not expose provider details |
| Temporary database/storage unavailability | Generic `503 Service Unavailable` where appropriate |

Do not reveal the reason for a 404. Error bodies must be small, stable, and free of internal diagnostics.

Caching is deliberately disabled initially. A later cache policy requires an explicit invalidation design for listing expiry, hiding, withdrawal, image revocation, and object replacement. Do not enable a CDN or public immutable cache by default.

## 8. Upload and file-integrity prerequisites

This delivery contract does not implement uploads. Before real uploads are enabled, the upload pipeline must:

- Enforce a strict maximum byte size and image dimensions.
- Inspect actual file signatures/content; do not trust extension or client MIME.
- Decode and re-encode accepted images where feasible to remove malformed/polyglot content and metadata such as EXIF location.
- Generate server-controlled object keys.
- Keep newly uploaded objects private until administrative approval and publication.
- Ensure payment proofs remain private and are never accepted by this route.
- Clean up orphaned objects safely without deleting files still referenced by records.

The database MIME allowlist is necessary but not sufficient proof of file content.

## 9. Logging, rate limiting, and operational controls

- Do not log storage paths, credentials, raw provider URLs, image bytes, applicant data, or payment details.
- Log a request correlation ID, route outcome, safe listing code, and a non-sensitive failure category.
- Apply bounded request concurrency and rate limits at the application/edge layer.
- Avoid leaking whether a guessed attachment UUID exists.
- Use timeouts and bounded streaming; do not buffer arbitrarily large files in memory.
- Ensure the route is server-only and cannot be imported into client components.

## 10. Required tests

### Database authorization tests

- Eligible published listing + public listing image returns one resolution row.
- Private image returns zero rows.
- `payment_proof` returns zero rows even if malformed data attempts to mark it public.
- Image attached to another listing returns zero rows.
- Image linked only to a request returns zero rows.
- Expired/not-yet-started publication returns zero rows.
- Hidden/inactive section or parent group returns zero rows.
- Unknown listing code or image ID returns zero rows.
- Public app role can execute the resolver but cannot SELECT attachment tables/columns directly.
- PUBLIC and unrelated roles cannot execute the resolver.
- Function owner, SECURITY DEFINER setting, fixed search_path, and exact ACLs are asserted.

### Route and adapter tests

- Resolver denial causes 404 and the storage adapter is not called.
- Eligible image streams correct bytes and safe headers.
- Storage path never appears in response body, headers, logs, or serialized DTO.
- Provider failure returns a generic error without leaking provider details.
- MIME mismatch, oversized object, truncated stream, and invalid image bytes are rejected.
- No redirect or presigned URL is returned.
- Request parameters cannot influence bucket, provider URL, or arbitrary object path.
- Rate/concurrency and timeout behavior are bounded.

### Cross-version and regression tests

Run migration and database tests on PostgreSQL 16 and 18. Keep the existing public listing privacy tests passing. Add explicit parity tests so the resolver and the four public listing read APIs cannot drift in publication eligibility rules.

## 11. Explicitly out of scope

- Selecting or provisioning a storage provider.
- Creating buckets/containers or credentials.
- Upload UI, upload endpoint, or administrative image moderation UI.
- Applying a database migration to Neon.
- Connecting production or creating application LOGIN credentials.
- Public CDN caching.
- Changing existing migrations `0004` or `0019`.

## 12. Implementation sequence

1. Review and approve this contract.
2. Inspect the exact current schema and ACLs, then design a narrowly scoped resolver migration.
3. Add PostgreSQL 16/18 tests and migration validation.
4. Implement the server-only Route Handler and provider-neutral storage interface with a fake adapter first.
5. Add route, privacy, and no-leak tests.
6. Open a PR and review CI before merge.
7. Select a storage provider and configure private credentials only in a separately approved future step.
