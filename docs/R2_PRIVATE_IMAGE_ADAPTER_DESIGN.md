# Cloudflare R2 Private Image Adapter — Technical Design

> Status: implementation design for review; not an activation or provider-provisioning approval.
> Base decision: `docs/PRIVATE_IMAGE_STORAGE_PROVIDER_DECISION.md`.
> Existing contracts: `lib/storage/private-image-storage.ts` and `docs/PUBLIC_IMAGE_DELIVERY_CONTRACT.md`.
> Scope: design the server-side read adapter only. No runtime code, dependency, credentials, bucket, route, migration, or deployment change is made by this document.

## 1. Decision boundary

Cloudflare R2 is the provisional first provider, not yet an activated provider. This design describes how its adapter should fit the current interface while preserving the option to replace R2 later.

The existing interface remains the boundary:

```ts
export interface PrivateImageStorage {
  readPrivateObject(storagePath: string, maximumBytes: number): Promise<Uint8Array>;
}
```

The adapter must implement only this read operation in its first iteration. Do not add upload, delete, listing, or public URL methods to this interface. Those operations need separate authorization contracts and tests.

## 2. Proposed module layout

After a separate implementation approval, add:

- `lib/storage/cloudflare-r2-private-image-storage.ts`: server-only adapter and strict configuration loader.
- `lib/storage/cloudflare-r2-private-image-storage.test.ts`: unit tests using an injected/mock S3 client; no network or real R2 account.
- `lib/storage/private-image-storage-factory.ts`: explicit server-side selection. Until configured, return the existing unconfigured adapter.
- Update `package.json` and `package-lock.json` with the AWS SDK v3 S3 client dependency only in that implementation change.

Do not place provider SDK imports in a client component, browser utility, shared DTO, or route client.

## 3. SDK and endpoint

Use the maintained AWS SDK for JavaScript v3 package `@aws-sdk/client-s3`, because R2 exposes an S3-compatible API. Configure the client with:

- Endpoint: `https://<ACCOUNT_ID>.r2.cloudflarestorage.com`.
- Region: `auto`.
- Fixed bucket name from server environment.
- Access key ID and secret access key from server environment only.
- Path-style addressing only if required by the selected SDK/endpoint configuration; test the exact R2 endpoint behavior before deployment.

The adapter must not accept an endpoint, region, or bucket from a request or from the database row. The database value is only an object key within the one configured bucket.

## 4. Server-only configuration

Proposed environment variable names:

| Variable | Purpose |
|---|---|
| `R2_ACCOUNT_ID` | Cloudflare account identifier used to construct the fixed endpoint |
| `R2_PRIVATE_BUCKET` | One private bucket dedicated to approved listing photographs |
| `R2_ACCESS_KEY_ID` | Narrowly scoped server-side access key |
| `R2_SECRET_ACCESS_KEY` | Corresponding server-side secret |

Rules:

- Never use a `NEXT_PUBLIC_` prefix.
- Never add real values to source control, example files, issue comments, build logs, or test fixtures.
- Validate required values when constructing the adapter; fail closed if any are missing or malformed.
- Do not silently fall back to a public bucket, another provider, or an arbitrary endpoint.
- Keep the current unconfigured adapter as the default until the provider is explicitly activated.
- Credentials must be scoped to the one private bucket and the minimum object-read permission required by the delivery runtime. Do not reuse future upload credentials.
- Store production credentials only in the hosting platform's server-side secret store after a separate approval.

## 5. Read operation behavior

For `readPrivateObject(storagePath, maximumBytes)`:

1. Validate that `maximumBytes` is a positive safe integer and no greater than the application's hard limit of 15 MiB.
2. Treat `storagePath` as a database-resolved internal object key, never as a URL or filesystem path.
3. Reject empty keys, keys beginning with a slash, backslashes, control characters, dot path segments, and keys longer than the S3 object-key limit. The exact permitted prefix/key convention must be aligned with the future upload design before real objects are created.
4. Send `GetObjectCommand` to the fixed bucket and exact key. Never call `HeadObject` first; the extra request is unnecessary for this bounded read path.
5. Apply a bounded request timeout and abort signal. Do not retry indefinitely; use at most a small bounded retry policy for transient provider errors.
6. If `ContentLength` is present and exceeds `maximumBytes`, abort/destroy the body and fail before buffering it.
7. Read the response body incrementally, stop and destroy it as soon as accumulated bytes exceed `maximumBytes`, and return a `Uint8Array` only after the stream completes successfully.
8. If the stream is truncated, aborted, or fails, reject with a sanitized internal error. Do not include credentials, provider response bodies, bucket names, or object keys in the error message.
9. Do not trust provider `Content-Type` or ETag as proof of image integrity. The existing route core validates declared database MIME, exact byte length, maximum size, and image signature before responding.

The adapter should not log object keys. If operational correlation is needed, log a generated request ID and a safe error category at the route/observability boundary.

## 6. Delivery authorization remains unchanged

The route's required order remains:

1. Validate listing code and attachment UUID.
2. Resolve current publication eligibility in Neon.
3. Return a generic 404 if the resolver denies access.
4. Only then call the R2 adapter with the resolver's internal `storage_path`.
5. Return verified image bytes with the existing restrictive headers.

A denied request must never cause an R2 request. No browser redirect, presigned URL, public R2 URL, or provider metadata may be returned.

The current 15 MiB limit in `lib/api/public-image-route-core.ts` remains authoritative. The adapter may enforce the same or a stricter maximum, but must never accept a larger caller-provided limit.

## 7. Tests required before merge

All tests must use a mocked S3 client or injected command sender. They must not require a Cloudflare account, bucket, credentials, or network access.

### Configuration tests

- Missing each required variable fails closed.
- Malformed account ID and bucket configuration are rejected.
- No environment variable is read from a client-exposed name.
- The default application configuration remains unconfigured until an explicit server-only selection change.

### Key and bound tests

- Valid database object key maps to the fixed bucket and exact key.
- Empty key, leading slash, backslash, control characters, dot segments, and overlong key are rejected.
- Invalid, zero, negative, unsafe, or greater-than-15-MiB maximum is rejected.
- Request input cannot alter bucket, endpoint, or provider.

### Object read tests

- A valid object below the limit returns the exact bytes.
- Declared content length above the limit is rejected before buffering.
- A streamed body that exceeds the limit is stopped and rejected.
- Truncated stream, missing object, timeout, abort, and provider outage reject safely.
- No unbounded retry occurs.
- Errors do not expose access key, secret, endpoint, bucket, object key, or raw provider response.

### Route integration tests

- Resolver denial means the mocked R2 client is never called.
- Eligible image reads use only the resolver-returned object key.
- Invalid signature, MIME mismatch, or size mismatch remains rejected by the route core.
- Response headers remain `private, no-store` and `nosniff`; no redirect or presigned URL is returned.

## 8. Operational constraints and future activation checklist

Before any real R2 resource is created, separately approve and then:

- Re-check Cloudflare's current pricing, account eligibility, region/latency, and terms.
- Create one private bucket dedicated to public-approved property photographs; public access and `r2.dev` must remain disabled.
- Create a read-only application credential scoped to that bucket.
- Add secrets only to the chosen server runtime, never to GitHub source files or browser variables.
- Test read latency and timeout behavior from the actual application hosting region and a representative connection in Algeria.
- Set storage and request-volume alerts/budgets where available.
- Document object export, checksum verification, backup/restore, and credential rotation.
- Keep payment receipts and all other private documents outside this bucket and route.

No bucket, account, API token, key, secret, environment variable, or production setting is authorized by this design document.

## 9. Explicitly out of scope

- Installing the AWS SDK or changing dependency lockfiles.
- Implementing or selecting the runtime adapter.
- Upload, delete, lifecycle, or moderation functionality.
- A real R2 account, bucket, token, or credential.
- Route Handler wiring or public image activation.
- Database schema/migration changes.
- CDN caching, public access, or presigned URLs.
- Production deployment or real-image transfer.

## 10. Official technical references

Review these again during implementation because SDK and provider behavior can change:

- Cloudflare R2 S3-compatible API: https://developers.cloudflare.com/r2/get-started/s3/
- Cloudflare R2 authentication/signing: https://developers.cloudflare.com/r2/api/s3/tokens/
- Cloudflare R2 bucket public access: https://developers.cloudflare.com/r2/buckets/public-buckets/
- AWS SDK for JavaScript v3 S3 client: https://docs.aws.amazon.com/AWSJavaScriptSDK/v3/latest/client/s3/
- AWS SDK v3 S3 GetObject examples: https://docs.aws.amazon.com/sdk-for-javascript/v3/developer-guide/javascript_s3_code_examples.html
