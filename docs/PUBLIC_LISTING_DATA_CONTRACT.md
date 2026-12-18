# Public Listing Data Contract

> Status: review draft. Documentation only; not a database migration or runtime implementation.
> Scope: public read model for the 18 property sections, including listing details and listing images.
> Baseline: current `main` after PR #20. No live database or production changes are part of this document.

## 1. Purpose and non-negotiable rules

This contract defines the exact data that may leave the server for an anonymous visitor. It deliberately separates:

1. the private request submitted by an applicant;
2. the stored listing record and its flexible `listing_data` JSONB;
3. the curated public representation returned to the website.

The public website MUST NOT receive the raw `listing_data` JSONB, request details, request revisions, applicant records, payment records, administrative notes, proof-file metadata, legal-document files, or private storage object paths. The site does not request or accept uploads of property ownership deeds, survey certificates, permits, contracts, identity documents, or other sensitive property/legal documents.

The contract is an allowlist, not a denylist: a field is public only when it is explicitly named in the relevant versioned section schema and mapped by the server/database API. Unknown JSON keys are never copied through.

## 2. Evidence and current implementation boundary

Inspected source files:

- `database/migrations/0001_core_tables.sql`
- `database/migrations/0002_request_details_and_revisions.sql`
- `database/migrations/0004_attachments.sql`
- `database/migrations/0005_listings_and_periods.sql`
- `database/migrations/0017_application_api_permissions.sql`
- `database/migrations/0018_public_price_parent_visibility.sql`
- `database/seeds/0001_initial_categories.sql`
- `app/properties/urban-land/page.tsx`
- `app/properties/urban-land/[id]/page.tsx`
- `app/publish-property/page.tsx`

### Confirmed from database schema

- A listing has database columns for `id`, `listing_number`, `title`, `description`, `listing_data`, `schema_version`, `listing_status`, publication timestamps and expiry.
- `listing_data` is a JSON object, but the database does not currently validate its internal keys or per-section shape.
- Request form answers are stored separately in `request_details.details`, with required `common` and `specific` JSON objects and a schema version. Revisions are immutable snapshots.
- The only applicant-upload purposes are `listing_image` (property photographs) and `payment_proof` (publication-fee transfer receipt). Payment proofs are private. The site does not request uploads of property/legal documents.
- `attachments.storage_path` is explicitly documented as a private storage object path, not a public URL.
- The public API owner has narrow read access. It does not have direct access to applicant/request/payment tables.
- Current `public_listings()` returns raw `listing_data`; current `public_listing_images()` returns `storage_path`. Both are unsuitable as browser-facing contracts and must be replaced or wrapped before live listing data is exposed.
- The existing urban-land list and detail pages still contain demonstration data, not a complete live listing flow.
- The repository does not yet contain implemented, section-specific applicant submission forms from which all 18 field sets can be verified.

### Previously agreed product rules reflected here

- Listing code is permanent and not reused.
- Public contact is WhatsApp only; no email contact field.
- Land forms include area and frontage; do not add a separate detailed-location field to the urban-land form.
- Agricultural projects describe an existing/integrated project; include a free-text activity and components field, and do not add an operational-status field.
- For CR, show the advance amount. For VE, show payment method and payment stages.
- Legal-document images are not public listing images. Public pages may show carefully worded text descriptions of document status, without implying that the website has certified them.

## 2.1 Source audit after the public listings client adapter

The repository source audit confirms the following implementation facts:

- `public.listings.listing_data` is a JSONB object. The database checks only that it is an object; it does not validate section-specific keys or their types.
- `public.listings.schema_version` is a positive integer for the stored listing payload. It is distinct from `public.request_details.schema_version`, which versions the applicant form answers.
- `public.request_details.details` has required `common` and `specific` JSON objects. It is not interchangeable with `listings.listing_data`.
- The current publication form page contains fee selection and category information; it is not an implemented set of 18 section-specific applicant forms.
- Migration `0019_safe_public_listing_read_api.sql` returns the shared listing columns and an empty `public_features` JSON object. It intentionally does not read `listing_data`.
- The migration test fixture inserts `area_m2` and `price_amount_centimes` into `listing_data`, alongside private fields, but its assertions require that neither raw `listing_data` nor unapproved values be returned. The fixture is a privacy test, not proof of an approved section schema or a public field mapping.
- The public client adapter added in PR #35 currently validates and projects only the shared summary fields. It does not yet accept area, price, availability, or section features.

### Consequence

There is currently no verified, end-to-end source mapping for area or price from an approved section form to a published listing field. We must not expose a guessed JSON key merely because a test fixture contains it.

### Required projection design

1. Keep applicant answers (`request_details.details`) and the published listing snapshot (`listings.listing_data`) as separate versioned payloads.
2. At approval/publication time, construct or validate the listing snapshot against an explicit registry keyed by both `category_slug` and `listings.schema_version`. Do not copy all applicant answers into the listing snapshot.
3. The public SQL API must select only fields in that registry. Unknown keys, unsupported versions, malformed types, and private fields fail closed; they must never trigger a raw JSON fallback.
4. Use a section-specific `public_features` object for details. Its nested objects and arrays require their own explicit allowlists; scalar allowlisting alone is insufficient.
5. Keep the card summary separately constrained to fields that are meaningful for that section. A nullable shared area field is acceptable only where the section actually measures area; it must not be fabricated for equipment or other non-area listings.
6. Define price semantics by section rather than assuming one universal amount: sale total; ordinary rent monthly only; wedding-hall price per event or per day only (never hourly); CR advance plus optional total price; VE total price with payment method/stages; and medical-equipment price, quantity, and condition without an area field. Store money as integer centimes; never use floating-point values. The price basis for medical equipment (whole listed quantity versus per unit) remains unresolved and must not be guessed.
7. Derive the card's «متاح» indicator from the same public eligibility predicate used by list/count/detail (published listing, visible active category and parent, and a currently active period). Do not trust an applicant-supplied availability flag.
8. Continue to exclude applicant contact data, payment proof, internal notes, legal-document files, storage paths, and all unknown fields. WhatsApp contact remains a separately consented and reviewed public value, not the applicant's private phone.

### Safe implementation order

- First, approve the section form fields and their public meanings for each category.
- Next, register and test the per-section versioned projection in application code, including positive and negative privacy fixtures.
- Then, add a database migration that returns only the approved projection, with list and detail predicates kept identical.
- Finally, extend the server route and browser adapter with strict validation and allowlisted projection. UI integration follows only after those contracts pass CI.

No database migration, Neon operation, secret configuration, page integration, or public data exposure is authorized by this source-audit document.

## 3. Contract status vocabulary

Every field in this document is assigned one of these statuses:

- **CONFIRMED** — explicitly established by an existing database column or an already agreed product rule.
- **PROPOSED** — a safe candidate public field that still needs approval against the final section form.
- **UNRESOLVED** — a product or implementation decision is still needed; do not expose it yet.
- **PRIVATE / NEVER PUBLIC** — excluded from every anonymous response.

A field being present in applicant request data does not make it public. Public exposure requires an explicit review and mapping.

## 4. Public response envelope

The website-facing read model should use a typed envelope equivalent to:

```ts
type PublicListingPage = {
  items: PublicListingSummary[];
  page: {
    limit: number;
    offset: number;
    total: number;
    has_more: boolean;
  };
  filters: {
    category_slug: string | null;
    wilaya_code: string | null;
    commune_code: string | null;
  };
};
```

The detail read model should return one `PublicListingDetail` with the same identity/category/publication fields as the summary plus only the approved fields from that section's public schema and an array of mediated image references.

### 4.1 Shared summary fields

| Field | Type | Status | Rule |
|---|---|---|---|
| `listing_number` | string | CONFIRMED | Existing permanent public listing code, e.g. `LU-00001`. |
| `title` | string | CONFIRMED | Existing listing title; validate length and non-empty value. |
| `description` | string or null | CONFIRMED | Existing listing description; public only after moderation/approval. |
| `category_slug` | string | CONFIRMED | Active, visible section slug only. |
| `category_name` | string | CONFIRMED | Current public section label. |
| `group_name` | string | CONFIRMED | Current public group label. |
| `first_published_at` | ISO timestamp | CONFIRMED | Existing publication timestamp. |
| `last_published_at` | ISO timestamp | CONFIRMED | Existing latest publication timestamp. |
| `expires_at` | ISO timestamp | CONFIRMED | Existing expiry timestamp; only return for a currently eligible listing. |
| `wilaya_code` | string | CONFIRMED DESIGN | Stored as a string code from the canonical `data/algeria-locations.json` catalog. |
| `wilaya_name` | string | DERIVED | Resolved server-side from the canonical catalog; do not accept a client-supplied display name as authority. |
| `commune_code` | string | CONFIRMED DESIGN | Stored as a string code and validated as a child of the selected wilaya in the canonical catalog. |
| `commune_name` | string | DERIVED | Resolved server-side from the canonical catalog. |
| `locality` | string or null | PROPOSED | Neighborhood/area label; not a substitute for the structured wilaya/commune fields. |
| `area_m2` | number or null | PROPOSED | Shared summary area when meaningful for the section. |
| `price_amount_centimes` | integer or null | PROPOSED | Total sale price or rent amount; semantics must be specified per section. Never use floating-point money. |
| `price_period` | enum or null | PROPOSED | For ordinary rent, the only allowed value is `monthly`. Wedding-hall booking units use their own `booking_unit` field (`per_event` or `per_day`), never hourly. Sale/CR/VE/equipment semantics are section-specific and must not be represented by an invented rent period. |

No public response may contain database UUIDs unless a specific route design requires them. Prefer the permanent listing code as the public route identifier; internal UUIDs remain server-side.

### 4.2 Detail-only shared fields

| Field | Type | Status | Rule |
|---|---|---|---|
| `public_features` | section-specific object | PROPOSED | Constructed from that section's allowlist only. |
| `public_disclaimer` | fixed server-authored text or null | PROPOSED | Used for legal-document declaration caveats; never applicant-authored policy text. |
| `whatsapp_url` | URL string or null | CONFIRMED DESIGN | Optional public contact, independent from the applicant phone. A dedicated listing-level number is stored only after explicit consent; administration reviews it before publication. The public API returns a server-generated `wa.me` URL only when consent and listing eligibility are valid; never return or copy the applicant's private phone. |
| `images` | array of `PublicListingImage` | PROPOSED | Contains opaque image IDs or mediated URLs, never storage paths. |

## 5. Section-specific allowlist registry

The names below are proposed API keys in snake_case, not a claim that all applicant forms or JSON payloads already exist. A section may expose only the keys listed in its approved schema version. Keys marked **PROPOSED** remain disabled until their source, type, validation, and public meaning are approved.

### 5.1 Lands for sale

| Code / slug | Proposed public fields | Status and notes |
|---|---|---|
| LU — `urban-land` | `area_m2`, `frontage_m`, `ownership_document_status`, `survey_status`, `permit_status`, `water_connection`, `electricity_connection`, `gas_connection`, `sewer_connection`, `price_amount_centimes`, `is_negotiable` | Area and frontage are CONFIRMED product requirements. Other fields are PROPOSED and require final enum/value definitions. No separate detailed-location field. |
| LA — `agricultural-land` | `area_m2`, `land_use_description`, `water_source`, `ownership_document_status`, `survey_status`, `price_amount_centimes`, `is_negotiable` | PROPOSED; confirm which infrastructure/legal fields belong in the final form. |
| LI — `industrial-land` | `area_m2`, `frontage_m`, `industrial_zone_name`, `permitted_use_description`, `utility_connections`, `ownership_document_status`, `price_amount_centimes`, `is_negotiable` | PROPOSED; zoning and utility vocabulary need approval. |
| LT — `tourist-land` | `area_m2`, `frontage_m`, `tourism_zone_description`, `permitted_use_description`, `utility_connections`, `ownership_document_status`, `price_amount_centimes`, `is_negotiable` | PROPOSED; confirm tourism classification and public wording. |

Legal-document statuses are owner declarations only. Use clear Arabic wording such as «صرّح صاحب الإعلان بتوفر دفتر عقاري» or «صرّح صاحب الإعلان بتوفر CC6». The platform does not inspect, collect, or authenticate these documents. Do not upload document scans or expose registration numbers, owner names, or legal file paths. These declarations must not be presented as verification by the platform.

### 5.2 Buildings for sale

| Code / slug | Proposed public fields | Status and notes |
|---|---|---|
| AP — `apartments-for-sale` | `area_m2`, `floor_number`, `bedroom_count`, `room_count`, `bathroom_count`, `has_elevator`, `finishing_status`, `price_amount_centimes`, `is_negotiable` | PROPOSED; confirm whether room counts and finishing status are part of the final form. |
| HS — `independent-houses-for-sale` | `land_area_m2`, `built_area_m2`, `floor_count`, `bedroom_count`, `bathroom_count`, `parking_available`, `garden_available`, `finishing_status`, `price_amount_centimes`, `is_negotiable` | PROPOSED; confirm areas and facilities. |
| CS — `commercial-shops-for-sale` | `area_m2`, `frontage_m`, `floor_or_level`, `commercial_use_description`, `utilities`, `price_amount_centimes`, `is_negotiable` | PROPOSED; confirm shop-specific features. |
| SO — `service-offices-for-sale` | `area_m2`, `floor_number`, `room_count`, `service_use_description`, `utilities`, `price_amount_centimes`, `is_negotiable` | PROPOSED; confirm office-specific features. |

### 5.3 Projects and commercial assets for sale

| Code / slug | Proposed public fields | Status and notes |
|---|---|---|
| IP — `investment-projects` | `activity_description`, `components_description`, `land_area_m2`, `built_area_m2`, `project_capacity_description`, `price_amount_centimes`, `is_negotiable` | PROPOSED; distinguish verified facts from seller declarations. |
| FP — `agricultural-projects` | `activity_description`, `components_description`, `land_area_m2`, `water_source`, `price_amount_centimes`, `is_negotiable` | Existing/integrated project requirement, free-text activity and components, and omission of operational-status field are CONFIRMED product rules. Other keys PROPOSED. |
| ME — `medical-equipment` | `equipment_category`, `equipment_description`, `quantity`, `condition_description`, `manufacturer_or_model`, `price_amount_centimes` | PROPOSED; confirm whether make/model and quantity are required and publicly useful. |
| BA — `commercial-assets` | `activity_description`, `components_description`, `asset_scope_description`, `price_amount_centimes`, `is_negotiable` | PROPOSED; do not expose confidential accounting, customer, employee, or contract records. |

No project schema should require or expose a business name unless separately approved. Free-text descriptions need length limits and moderation.

### 5.4 Properties for rent

| Code / slug | Proposed public fields | Status and notes |
|---|---|---|
| RC — `commercial-shops-for-rent` | `area_m2`, `frontage_m`, `floor_or_level`, `commercial_use_description`, `rent_amount_centimes`, `rent_period: "monthly"`, `deposit_amount_centimes`, `is_negotiable` | Monthly rent only; no annual rent period. |
| AR — `apartments-for-rent` | `area_m2`, `floor_number`, `bedroom_count`, `room_count`, `bathroom_count`, `furnished_status`, `rent_amount_centimes`, `rent_period: "monthly"`, `deposit_amount_centimes` | Monthly rent only; no annual rent period. |
| RH — `independent-houses-for-rent` | `land_area_m2`, `built_area_m2`, `floor_count`, `bedroom_count`, `bathroom_count`, `parking_available`, `garden_available`, `rent_amount_centimes`, `rent_period: "monthly"`, `deposit_amount_centimes` | Monthly rent only; no annual rent period. |
| WH — `wedding-halls-for-rent` | `area_m2`, `capacity_persons`, `hall_facilities`, `rent_amount_centimes`, `booking_unit: "per_event" | "per_day"`, `booking_conditions` | Price is per event or per day only; hourly pricing is excluded. |

### 5.5 Under construction and reservation

| Code / slug | Proposed public fields | Status and notes |
|---|---|---|
| CR — `reservation-contracts` | `project_name_or_label`, `unit_type`, `unit_reference`, `unit_area_m2`, `advance_amount_centimes`, `total_price_centimes`, `payment_terms_description`, `expected_delivery_date` | Display of the advance amount is CONFIRMED. Remaining fields PROPOSED; avoid exposing buyer identity or signed contract scans. |
| VE — `plan-sales` | `project_name_or_label`, `unit_type`, `unit_reference`, `unit_area_m2`, `total_price_centimes`, `payment_method_description`, `payment_stages`, `expected_delivery_date` | Display of payment method and stages is CONFIRMED. Shape of `payment_stages` and other fields PROPOSED; never expose buyer/payment account data. |

Proposed `payment_stages` shape, pending approval:

```ts
type PublicPaymentStage = {
  label: string;
  amount_centimes?: number;
  percentage?: number;
  due_description?: string;
};
```

Do not return both amount and percentage unless the source form clearly defines their relationship. No bank account numbers, transfer references, receipts, or private payment status belong here.

## 6. Location and filter contract

The existing public listing function does not support wilaya/commune filtering. The future API should accept:

- `category_slug` (optional; must resolve to an active, visible section);
- `wilaya_code` (optional);
- `commune_code` (optional; must belong to the selected wilaya);
- `limit` (clamped server-side, proposed maximum 100);
- `offset` (non-negative and bounded).

Rules:

1. If a commune is supplied without a wilaya, reject the filter or resolve it only through a trusted server-side mapping; do not trust client-provided names.
2. If the commune does not belong to the selected wilaya, return a validation error or an empty result consistently.
3. Filtering, count, and page items must use the same visibility/publication predicates.
4. The `total` count must not include hidden, inactive, expired, paused, withdrawn, sold, or rented listings.
5. Use stable ordering with a unique tiebreaker so pagination does not duplicate/skip rows when timestamps match.

**Decision adopted:** `data/algeria-locations.json` is the single canonical application catalog for wilaya/commune identity and parent membership. Do not duplicate the catalog in database lookup tables at this stage. Store wilaya and commune codes as strings on the listing (the exact column names are to be settled in the migration design); resolve display names server-side from the JSON catalog. Validate that the selected commune is a child of the selected wilaya using the actual parent relationship in the JSON. Never infer the wilaya from a commune-code prefix: commune codes are not reliably prefixed by the current wilaya code. Add catalog provenance/version metadata and automated integrity tests for 69 wilayas, 1,541 communes, uniqueness, and parent membership. If the canonical catalog changes, review its provenance and tests in the same change.

## 7. Publication eligibility predicate

A listing may enter any public list/detail response only if all of the following hold at query time:

- `listing_status = 'published'`;
- its section category is active and visible;
- its parent group is active and visible;
- a related publication period has `period_status = 'active'`;
- `starts_at <= statement_timestamp()`;
- `ends_at > statement_timestamp()`.

The public query must not trust `expires_at` alone; the active period row is authoritative. The same predicate must protect detail reads and image access. A listing code that is syntactically valid is not proof that the listing is public.

## 8. Upload and public image contract

The applicant upload boundary is intentionally narrow:

- `listing_image`: property photographs only. These may be shown publicly after moderation, explicit approval, and publication eligibility checks.
- `payment_proof`: transfer receipt for the publication fee only. It is private and available only to authorized administration for manual verification.
- No other upload purpose is accepted in this phase. In particular, no property ownership deed, land registry document, survey certificate, permit, contract, identity document, or other sensitive property/legal file is requested or accepted.
- Legal/document status is collected as a text declaration by the advertiser, not as a file.


The browser may receive only:

```ts
type PublicListingImage = {
  image_id: string;        // opaque attachment identifier
  display_order: number;
  is_primary: boolean;
  mime_type: "image/jpeg" | "image/png" | "image/webp";
  alt_text?: string;
  image_url: string;       // application-mediated URL, never storage_path
};
```

Rules:

- Only `attachment_type = 'listing_image'`, `visibility = 'public'`, and an attachment linked to the requested listing may be returned.
- The listing must pass the complete publication eligibility predicate.
- `payment_proof` is never returned, even if corrupt legacy data violates an expected invariant. It remains private for administrative fee verification only.
- Do not return `storage_path`, storage bucket names, provider credentials, signed storage URLs, original private object keys, or internal attachment metadata not listed above.
- The application image route must re-check listing eligibility and image/listing association on every request before reading the object. It must fail closed.
- Use an opaque attachment ID or another non-secret public identifier in the route. Guess-resistant IDs do not replace authorization checks.
- Cache policy must not allow a private or withdrawn image to remain publicly retrievable after a status change. Until a storage provider and invalidation strategy are selected, use conservative private/no-store responses at the mediated route.
- Provider, bucket, signed URL lifetime, image transformation service, and cache invalidation strategy are UNRESOLVED. No provider is assumed by this contract.

## 9. Explicitly private fields

The following data is PRIVATE / NEVER PUBLIC, even if it appears in a JSON object or is returned by an administrative function:

- applicant full name, phone number, applicant ID, applicant role, and request number;
- request ID, request status, review timestamps, reviewer identity, admin notes, internal change notes;
- raw `request_details.details`, `request_revisions.details_snapshot`, and all revision metadata;
- raw `listing_data` and unknown/unrecognized JSON keys;
- payment orders, claimed/verified payment amounts, transfer method/reference/date, payment status, admin notes;
- payment proof file name, mime type, storage path, object key, or file bytes;
- every private attachment and every attachment not explicitly approved as a public listing image;
- any property/legal document file: the product does not request or accept such uploads in this phase;
- database connection strings, role names/secrets, storage credentials, internal UUIDs unless explicitly required server-side;
- legal-document scans, personal identity documents, title deed scans, contracts, and other supporting evidence.

A public declaration must use attribution wording such as «صرّح صاحب الإعلان بتوفر دفتر عقاري». The platform does not collect or inspect the document and does not certify its authenticity, ownership, or legal validity. Do not imply that an administrator verified the document merely because the listing was reviewed.

## 10. Versioning and validation

- Each section schema has an explicit positive integer version.
- `listings.schema_version` identifies the version of the stored public listing payload; it must not be confused with `request_details.schema_version`.
- The application validates the complete section payload at approval/publication time and validates again when constructing the public read model.
- Unknown keys are ignored for output and should cause a validation warning or rejection during publication, depending on the final migration policy.
- Missing optional fields are omitted or returned as null consistently; they must not be fabricated.
- Numeric values must be finite and within configured bounds. Money is stored as integer centimes; display formatting is handled separately by the server. Area and frontage use positive numeric units with documented precision.
- Strings are trimmed, length-limited, and escaped by normal UI rendering. URLs supplied by applicants are not accepted as image URLs.
- A schema version without a registered validator is not publicly readable; fail closed rather than returning raw data.

## 11. Testable acceptance matrix

The tests for the future API and migration must assert:

| Test | Expected result |
|---|---|
| Public list for an eligible published listing | Returns only the shared allowlist and section-specific allowlist. |
| Insert an unknown key into `listing_data` | Unknown key is absent from every public response. |
| Insert private applicant/contact/admin fields into JSONB | Those fields are absent. |
| Listing is paused, expired, sold, rented, or withdrawn | Absent from list, count, detail, and image route. |
| Current period has not started or has ended | Absent from list, count, detail, and image route. |
| Section hidden/inactive | Listing absent. |
| Parent group hidden/inactive | Listing absent. |
| Public listing image | Only mediated image reference is returned. |
| Payment proof attachment | Never returned by public image API or image route. |
| Private listing image | Never returned or served. |
| Image belongs to a different listing | Request is denied/not found. |
| Image route receives an unknown or malformed ID | Safe not-found response; no storage lookup leak. |
| Public response contains `storage_path` | Test fails. |
| Public response contains raw `listing_data` | Test fails. |
| Commune belongs to another wilaya | Validation error or empty result, consistently. |
| Filtered list and total count | Both use identical category/location/visibility/period predicates. |
| Pagination with identical timestamps | Stable order, no duplicate/omitted rows across pages. |
| Every seeded section slug | Has a registered schema and a test fixture/validator. |
| Unknown schema version | Fail closed; no raw JSON fallback. |
| Public application role | Can execute only the intended public API functions; no direct table access. |
| Admin-only API | Cannot be executed by `riwaq_app_public`. |

The test suite must contain at least one positive fixture and negative privacy/visibility fixtures for each of the 18 sections.

## 12. Decisions required before migration 0019

These items are intentionally not guessed:

1. **Canonical location catalog — DECIDED:** use `data/algeria-locations.json`; store wilaya/commune codes as strings on listings, resolve names from the catalog, and validate parent membership without code-prefix inference. Do not create duplicate location tables now.
2. **WhatsApp contact — DECIDED:** do not reuse `applicants.phone_number`. Add listing-level `public_whatsapp_number`, `public_whatsapp_consent_at`, and `public_whatsapp_consent_version` fields in the future schema. The applicant may optionally provide a separate public contact number and explicit consent; an administrator reviews and copies/approves it onto the listing. No consent means no public contact link. The public read API returns only a server-generated `whatsapp_url`, never the raw applicant phone. This does not enable automated WhatsApp messaging.
3. **Section field sets — APPROVED IN PRINCIPLE:** the proposed 18-section fields in section 5 are accepted as the public-data baseline. Each field still requires a matching input source, validation, and deterministic schema test when the section forms are implemented; fields that do not exist in the approved form must not be fabricated.
4. **Money semantics — DECIDED:** store money as integer centimes (no floating-point money). Sale prices are total property prices; ordinary rent is monthly only; wedding-hall booking price is per event or per day only (never hourly). Deposits and advances are separate amounts and never merged into the advertised price. CR displays the advance separately from the total price. VE payment stages expose only their public label, amount or percentage (as defined by the source), and due description; no bank/payment references.
5. **Legal-status vocabulary — DECIDED:** document status is a seller declaration, not platform verification. Public wording must attribute it to the advertiser, e.g. «صرّح صاحب الإعلان بتوفر دفتر عقاري» or «صرّح صاحب الإعلان بتوفر CC6». No legal/property document files are requested or accepted.
6. **Upload and image storage — DECIDED PRODUCT BOUNDARY / PROVIDER UNRESOLVED:** only property photographs (`listing_image`) and publication-fee transfer receipts (`payment_proof`) may be uploaded. Property/legal documents are not accepted. Payment receipts remain private. Public listing images use an application-mediated route that rechecks listing eligibility and image association. The storage provider, private bucket/object policy, server credential handling, and cache invalidation implementation remain provider-neutral and unresolved; do not provision a provider in this phase.
7. **Public detail identifier — DECIDED:** public detail URLs use the permanent listing code (e.g. `LU-00001`). Resolve the internal UUID server-side; do not expose the UUID in public URLs or responses.

These decisions are sufficient to continue contract tests. They do not authorize migration 0019, a storage-provider choice, a live database connection, or any Neon change.

## 13. Out of scope for this contract

- Applicant submission and editing workflows.
- Admin review UI or permissions changes.
- Upload implementation and storage-provider provisioning.
- WhatsApp sending/notifications.
- Payment collection or verification.
- Creating a database LOGIN role, connection secret, or live website-to-Neon connection.
- Applying any SQL to Neon development or production.

## 14. Adopted decisions and remaining review

The canonical location catalog, separate consent-based WhatsApp contact, proposed section field baseline, money semantics, seller-declared legal-status wording, restricted upload purposes, provider-neutral mediated image route, and permanent listing-code detail URL have been approved. The contract remains a specification only: no section allowlist is wired into a live API, and no migration or live database change is authorized.
