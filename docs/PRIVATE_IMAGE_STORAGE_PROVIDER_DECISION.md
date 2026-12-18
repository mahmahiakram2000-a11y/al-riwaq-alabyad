# Private Property Image Storage — Provider Decision

> Status: decision proposal for review; no provider has been selected or provisioned.
> Review date: 2026-12-18.
> Scope: private object storage for approved property photographs in the Al-Riwaq Al-Abyad application.
> This document is documentation only. It does not configure a provider, create a bucket, add credentials, change runtime code, or modify the database.

## 1. Decision summary

**Provisional recommendation: Cloudflare R2 Standard, subject to a small latency and operational validation before activation.**

R2 is the leading candidate because the site's public image delivery contract deliberately sends image bytes through the application server after a fresh database authorization check. In that design, outbound transfer from object storage to the application can become a material recurring cost. R2 currently advertises no egress bandwidth fees, provides an S3-compatible API, and keeps buckets private unless public access is explicitly enabled.

This is not approval to open an account, create a bucket, issue API tokens, or connect the site. The final provider decision remains pending until the activation phase, when current pricing, account requirements, service regions, and measured response times from Algeria can be checked again.

**Fallback: Neon Object Storage** if its current project/region support, service maturity, and shared egress allowance are confirmed to fit the image workload. **Backblaze B2** remains a cost-focused alternative, especially if egress stays within its included allowance or the delivery architecture changes.

## 2. Requirements that all providers must satisfy

The provider is subordinate to the application's security contract:

- A private bucket/container only; public access must remain disabled.
- Credentials exist only in server-side runtime secrets. Never expose them through `NEXT_PUBLIC_*`, browser bundles, HTML, logs, or API responses.
- The browser never receives a provider URL, bucket name, object key, or presigned URL.
- The application first authorizes the exact listing/image pair through the database resolver, and only then reads the object.
- The application streams or returns bounded image bytes through its own route. It must not redirect to the storage provider.
- No user-controlled URL, bucket, provider, or object path; no arbitrary URL fetch.
- Server-generated opaque object keys; no personal details or original filenames in keys.
- Upload validation, image decoding/re-encoding, EXIF removal, moderation, and cleanup are separate future work.
- Payment receipts and other private documents must never share the public-listing-image delivery path.

The current adapter in `lib/storage/private-image-storage.ts` is intentionally small:

```ts
export interface PrivateImageStorage {
  readPrivateObject(storagePath: string, maximumBytes: number): Promise<Uint8Array>;
}
```

The first provider implementation should implement only this read contract. Upload, delete, metadata, and lifecycle operations require separately designed interfaces and tests; do not expand the current interface casually.

## 3. Provider comparison

| Criterion | Cloudflare R2 Standard | Neon Object Storage | Backblaze B2 |
|---|---|---|---|
| API compatibility | S3-compatible | S3-compatible | S3-compatible API |
| Private storage | Buckets are private by default; public exposure requires explicit enablement | Supports private object storage; access uses S3-compatible credentials | Private buckets supported; objects inherit bucket privacy |
| Published storage price | $0.015/GB-month currently; $0.0185/GB-month for new pay-as-you-go subscriptions from 2027-01-01 | $0.023/GB-month on paid plans | Starts at $6.95/TB/month |
| Free allowance | 10 GB-month storage, 1M Class A and 10M Class B operations/month | 5 GB per project on Free plan | First 10 GB free, according to current B2 pricing materials |
| Read/egress costs | No egress bandwidth fee; Class B request charges apply beyond allowance | Outbound data consumes the project's shared public network transfer allowance; overage depends on plan | Egress free up to 3× average monthly stored data; additional egress currently $0.01/GB |
| Operations | Class A and B requests billed beyond monthly free tier | No per-operation charge in published Object Storage pricing | Pricing page currently advertises free transactions |
| Project/database integration | Separate Cloudflare storage service | Strong integration: storage branches with the Neon project/database | Separate storage service |
| Migration flexibility | S3-compatible SDKs reduce provider coupling | S3-compatible API reduces provider coupling | S3-compatible API reduces provider coupling |

### 3.1 Cloudflare R2

Advantages:
- No egress bandwidth fees, which aligns well with the current application-proxy delivery design.
- S3-compatible API means the standard AWS S3 SDK can be used with a provider endpoint.
- Cloudflare states that R2 buckets are not publicly accessible by default; public access requires explicit permission.
- Standard storage includes a monthly free allowance for storage and request classes.

Costs and cautions:
- Cloudflare announced that Standard storage changes from $0.015 to $0.0185 per GB-month for new pay-as-you-go subscriptions beginning 2027-01-01. Existing subscriptions have a transition schedule; do not create an account merely to try to lock a price.
- Class A and Class B request charges still apply beyond their respective monthly allowances.
- The application proxy still incurs application hosting bandwidth, compute, and request costs. “No R2 egress fee” does not mean the complete image-delivery path is free.
- A private bucket must stay private. Do not enable the `r2.dev` public URL or a public custom domain for this workload.

### 3.2 Neon Object Storage

Advantages:
- S3-compatible storage is integrated into the Neon project.
- Neon documents branch-aware object storage, which can be useful for isolated development/preview workflows.
- The Free plan currently includes 5 GB per project; paid storage is published at $0.023/GB-month with no per-operation charge.

Costs and cautions:
- Object Storage egress counts against the same public network transfer allowance shared by the project's other products. Image reads may therefore compete with database/API traffic.
- Confirm that Object Storage is enabled and supported for the existing project's region and account before treating it as an available option.
- Branching behavior is operationally attractive but does not remove the need for a private bucket and strict server-side authorization.
- Because the existing database is already on Neon, keeping image bytes out of PostgreSQL remains important; use Object Storage, not bytea columns or database blobs.

### 3.3 Backblaze B2

Advantages:
- Competitive published storage price, currently starting at $6.95/TB/month.
- S3-compatible API and private bucket support.
- Egress is included up to 3× average monthly stored data; the current pricing page lists $0.01/GB beyond that allowance.
- Current pricing materials advertise free transactions.

Costs and cautions:
- The 3× allowance is not unlimited direct-to-application egress. A photo-heavy site may exceed it depending on the ratio of monthly downloads to stored data.
- Confirm the exact region, endpoint, account terms, and current pricing at activation.
- B2's S3-compatible ACL model is bucket-level; do not design around per-object public/private ACL overrides. Keep the whole bucket private.

## 4. Why R2 is the provisional first choice

The site's current contract requires the application server to fetch each eligible image from private storage and return it to the browser. This protects listing visibility and image revocation, but means storage-to-application transfer is part of the normal read path.

R2's no-egress-fee model is therefore a useful fit for the architecture, even though its per-GB storage price is not the lowest of the candidates. The 2027 price change is explicitly included in this decision rather than hidden in a later billing surprise.

This recommendation is conditional. Before activation, run a small controlled test from the actual hosting environment and a representative connection in Algeria, measuring:
- time to first byte and full download time for representative image sizes;
- reliability and timeout behavior;
- storage read request counts;
- expected monthly storage volume and image views;
- application hosting bandwidth/compute costs, not only storage fees.

If R2 latency or account constraints are poor, compare Neon and B2 with the same test. Do not choose based on storage price alone.

## 5. Cost model to use at activation

Use a workload estimate rather than a guessed monthly bill:

- Stored GB-month = average total image bytes stored during the billing month.
- Read requests = successful image deliveries, plus retries.
- R2: storage + Class A writes/listing + Class B reads beyond free allowances; no R2 egress fee.
- Neon: storage + any public network transfer overage, considering the shared project allowance.
- B2: storage + egress above 3× average stored data + any applicable transaction charges under the then-current terms.

The actual application bill also includes hosting bandwidth, compute, logs, monitoring, and any image-processing service. Taxes, currency conversion, payment method restrictions, and regional availability must be checked for the account used by the project.

Re-check the official pricing pages immediately before creating an account or enabling billing. The figures in this document are a dated comparison, not a price guarantee or a forecast.

## 6. Provider-neutral implementation plan

When the provider is separately approved:

1. Keep the public route contract unchanged: `/api/public/listings/{listing_number}/images/{image_id}`.
2. Implement the existing `PrivateImageStorage.readPrivateObject(storagePath, maximumBytes)` interface using the selected provider's S3-compatible SDK or official API.
3. Keep endpoint, bucket name, and credentials in server-only environment variables/secrets. Do not place secrets in source control or client-exposed variables.
4. Give the application a narrowly scoped credential for the one private image bucket. Prefer read-only permissions for the delivery runtime; upload credentials, if later needed, should be separate and more narrowly scoped.
5. Ensure the adapter accepts only the database resolver's internal storage key and enforces the requested maximum byte count. It must not accept provider URLs or bucket names from a request.
6. Keep the existing 15 MiB route limit and signature/length checks unless a separately reviewed change adjusts them.
7. Test denial-before-storage, missing objects, oversized/truncated data, MIME/signature mismatch, provider outage, timeout, and no-leak behavior.
8. Add monitoring for read failures, latency, request volume, and storage usage without logging keys or credentials.
9. Document a tested export/restore procedure and periodically verify that objects can be listed/exported using the provider's supported API.

The provider adapter must remain replaceable. Store provider-neutral object keys in database metadata; do not encode provider names, endpoints, or bucket names into public URLs or permanent listing identifiers. If a migration to another provider is ever required, copy objects in the background, verify checksums and metadata, switch the server-side adapter/configuration, then retire the old copies only after a rollback window.

## 7. Decisions deliberately not made

This proposal does **not** authorize any of the following:

- Signing up for Cloudflare, Backblaze, or another provider.
- Creating or enabling a storage account, project, bucket, or container.
- Generating API tokens, access keys, or application secrets.
- Adding environment variables or GitHub/Vercel secrets.
- Uploading real property images or moving any existing data.
- Implementing an upload endpoint, upload UI, image moderation, or deletion workflow.
- Changing the database schema, applying a Neon migration, or enabling public delivery.
- Enabling public bucket access, presigned URLs, CDN caching, or direct browser-to-storage access.

These require separate review and explicit approval at the appropriate implementation stage.

## 8. Official references

All pricing and feature notes below were checked on 2026-12-18. Re-check before activation.

- Cloudflare R2 pricing: https://developers.cloudflare.com/r2/pricing/
- Cloudflare R2 2027 pricing change (announced 2026-12-08): https://developers.cloudflare.com/changelog/post/2026-12-08-r2-pricing-update/
- Cloudflare R2 S3-compatible API: https://developers.cloudflare.com/r2/get-started/s3/
- Cloudflare R2 public bucket behavior and default privacy: https://developers.cloudflare.com/r2/buckets/public-buckets/
- Neon Object Storage plan/pricing reference: https://github.com/neondatabase/website/blob/main/content/docs/introduction/plans.md
- Neon Object Storage overview and S3-compatible integration: https://neon.com/faqs
- Backblaze B2 pricing: https://www.backblaze.com/cloud-storage/pricing
- Backblaze B2 S3-compatible API and private bucket behavior: https://www.backblaze.com/docs/cloud-storage-s3-compatible-api
- Backblaze B2 API integration guide: https://www.backblaze.com/docs/cloud-storage-get-started-with-a-backblaze-integration
