# Applicant Request Schema Review — Version 1

> Status: implementation-planning draft; not an approved final form catalogue.
> Scope: review the boundary and candidate field inventory for applicant submissions across the 18 listing sections.
> Baseline: `main` after PR #39 (commit `218a0eb05dfac780988d7624154c3108fea36c07`).
> Change boundary: this document and its tests do not alter SQL, Neon, API routes, applicant forms, public reads, credentials, storage, or production data.

## 1. Objective and three-part review

This review completes three related tasks in one controlled change:

1. Compare the versioned public listing snapshot validator with the existing approved product rules and identify fields that are confirmed, proposed, or unresolved.
2. Define the separate applicant-request payload boundary that fits the existing `request_details.details` storage contract.
3. Add regression tests proving that applicant request envelopes cannot be accepted as public listing snapshots.

The goal is not to invent the final 18 forms. The repository does not yet contain those completed forms, so candidate fields remain explicitly marked for product review.

## 2. Non-negotiable payload separation

There are three distinct data contracts:

| Payload | Storage / version | Purpose | Audience |
|---|---|---|---|
| Applicant request answers | `request_details.details` / `request_details.schema_version` | What the applicant submits for review | Applicant and authorized administration only |
| Approved listing snapshot | `listings.listing_data` / `listings.schema_version` | Curated data selected for publication | Server-side publication and public projection |
| Public projection | Server-built response; no raw JSONB | Approved summary, details, and mediated images | Anonymous visitors |

The request-details version and listing-snapshot version are independent version sequences. The fact that both may currently use the integer `1` does not make their schemas interchangeable.

The existing database shape for request answers is:

```ts
type StoredApplicantRequestDetails = {
  common: Record<string, unknown>;
  specific: Record<string, unknown>;
};

type RequestDetailsRecord = {
  schema_version: number; // request-form schema version, not listing schema version
  details: StoredApplicantRequestDetails;
};
```

This is the storage envelope only. It is not permission to accept arbitrary keys. Each request schema version must have its own strict validator and section-specific allowlist before submission is enabled.

### 2.1 What belongs outside `details`

The following are not fields to copy into `common` or `specific`:

- Applicant identity and the single phone number: maintained by protected request/applicant records. The phone remains private until explicit consent and publication approval.
- Applicant role declaration: maintained by the request record.
- Transfer receipt: a private `payment_proof` attachment linked to the payment workflow.
- Payment verification, bank/post-office references, and administrator notes: private payment/admin records.
- Property photographs: listing-image attachments, separately moderated.
- Legal-document scans: not requested or accepted by this product.
- Internal IDs, storage paths, access tokens, and system-derived publication state.

The applicant provides one phone number only. It remains private while the request is under review. The same number becomes the public WhatsApp contact only after explicit applicant consent and administrative approval; do not collect or store a second public-contact number.

## 3. Field status vocabulary

- **CONFIRMED PRODUCT RULE** — explicitly established in prior product decisions and safe to encode.
- **CONFIRMED STORAGE RULE** — established by the current database schema.
- **PROPOSED** — appears in the current public listing schema/validator but has not been verified against a completed applicant form.
- **UNRESOLVED** — a product decision or exact validation rule remains open; do not expose or enforce a guessed interpretation.
- **PRIVATE / NEVER PUBLIC** — excluded from anonymous responses.

A field being accepted by the current snapshot validator does not, by itself, make it an approved applicant form field.

## 4. Audit of the current listing snapshot validator

The current `PUBLIC_LISTING_SNAPSHOT_SCHEMAS` registry contains 18 section entries and remains a **candidate publication-snapshot contract**. Its fields are inventoried below so the next form-design pass can review them deliberately.

| Section | Current candidate snapshot fields | Review status |
|---|---|---|
| LU `urban-land` | `area_m2`, `frontage_m`, document/survey/permit statuses, four utility connection descriptions, `price_amount_centimes`, `is_negotiable` | Area, frontage, and total sale price semantics are confirmed. Remaining fields and exact values are proposed. No separate detailed-location field. |
| LA `agricultural-land` | `area_m2`, `land_use_description`, `water_source`, ownership/survey status, sale price, negotiability | Sale price semantics are confirmed. Other fields are proposed; confirm which declarations belong in the form. |
| LI `industrial-land` | `area_m2`, `frontage_m`, `industrial_zone_name`, permitted-use description, utility description, ownership status, sale price, negotiability | Sale price semantics are confirmed. Remaining fields are proposed. |
| LT `tourist-land` | `area_m2`, `frontage_m`, tourism-zone description, permitted-use description, utility description, ownership status, sale price, negotiability | Sale price semantics are confirmed. Remaining fields are proposed. |
| AP `apartments-for-sale` | `area_m2`, floor, bedroom/room/bathroom counts, elevator, finishing status, sale price, negotiability | Sale price semantics are confirmed. Physical feature fields are proposed. |
| HS `independent-houses-for-sale` | land/built areas, floor/bedroom/bathroom counts, parking, garden, finishing status, sale price, negotiability | Sale price semantics are confirmed. Physical feature fields are proposed. |
| CS `commercial-shops-for-sale` | area, frontage, floor/level, commercial-use description, utilities, sale price, negotiability | Sale price semantics are confirmed. Remaining fields are proposed. |
| SO `service-offices-for-sale` | area, floor, room count, service-use description, utilities, sale price, negotiability | Sale price semantics are confirmed. Remaining fields are proposed. |
| IP `investment-projects` | activity, components, land/built areas, capacity description, sale price, negotiability | Sale price semantics are confirmed. Project field definitions remain proposed. |
| FP `agricultural-projects` | activity, components, land area, water source, sale price, negotiability | Existing/integrated project only; free-text activity and components; no business-name or operational-status field are confirmed. Other details remain proposed. |
| ME `medical-equipment` | equipment category/description, quantity, condition, manufacturer/model, price | No area field is permitted. Price, quantity, and condition are the candidate public semantics. Price basis (per unit or listed quantity) remains unresolved; manufacturer/model and category are proposed. |
| BA `commercial-assets` | activity, components, asset-scope description, sale price, negotiability | Sale price semantics are confirmed. Remaining fields are proposed; confidential commercial records remain private. |
| RC `commercial-shops-for-rent` | area, frontage, floor/level, use, rent amount, monthly period, deposit, negotiability | Monthly rent only is confirmed. Remaining fields are proposed. |
| AR `apartments-for-rent` | area, floor, bedroom/room/bathroom counts, furnished status, rent amount, monthly period, deposit | Monthly rent only is confirmed. Remaining fields are proposed. |
| RH `independent-houses-for-rent` | land/built areas, floor/bedroom/bathroom counts, parking, garden, rent amount, monthly period, deposit | Monthly rent only is confirmed. Remaining fields are proposed. |
| WH `wedding-halls-for-rent` | area, capacity, facilities, rent amount, booking unit, booking conditions | Per-event or per-day only is confirmed; hourly booking is excluded. Other fields are proposed. |
| CR `reservation-contracts` | project label, unit type/reference/area, advance, optional total, payment terms, expected delivery date | Advance is the card price and optional total remains separate. Other descriptive fields are proposed. |
| VE `plan-sales` | project label, unit type/reference/area, total price, payment method, payment stages, expected delivery date | Total price, payment method, and payment stages are confirmed product requirements. Exact stage fields and other descriptive fields remain proposed. |

### 4.1 Explicit product-rule checks

The implementation and future form schemas must preserve these decisions:

- Urban land requires area and frontage; do not add a separate detailed-location field.
- Agricultural projects represent existing/integrated projects; retain free-text activity and components; do not add a business name or operational-status field.
- CR card amount is the advance; total price is optional and separately labelled.
- VE card amount is the total price; payment method and ordered stages are shown in details.
- Ordinary rent is monthly only.
- Wedding-hall booking is per event or per day only.
- Medical equipment has no area field and no invented per-unit/whole-quantity price basis.
- Legal-document status text, if later approved, is the advertiser's declaration and must not imply platform authentication.
- All monetary values are integer centimes.
- Public availability is derived by the server, never supplied by the applicant.

### 4.2 Decisions deliberately not made in this change

This review does not decide:
- the medical-equipment price basis;
- exact enum values for document, survey, permit, furnishing, finishing, or utility states;
- whether optional descriptive fields should be required in any particular form;
- final common applicant fields for location, listing title/description, or contact consent;
- whether any section needs extra fields not currently represented;
- final UI labels, conditional visibility, and field ordering.

These need explicit form review rather than inference from candidate public fields.

## 5. Applicant request schema design baseline

The existing database requires `details` to be an object containing exactly the conceptual areas `common` and `specific` (the database currently enforces presence and object types; application validation must enforce exact keys).

The planned request-form registry should be keyed by:

```ts
type RequestFormSchemaKey = {
  category_slug: string;
  request_schema_version: number;
};
```

The registry entry should contain:

1. A strict validator for the request envelope.
2. A common-field allowlist shared by approved sections.
3. A section-specific allowlist for the selected category.
4. Conditional rules for fields that depend on another answer.
5. Length, numeric, enum, date, and collection limits.
6. A privacy classification for every field.
7. A mapping specification used by an authorized publication workflow to create a separate listing snapshot.

### 5.1 Common and specific payload boundary

The shape is intentionally defined without guessing the final field names:

```ts
type ApplicantRequestPayloadV1 = {
  common: Record<string, unknown>;   // exact allowlist to be approved
  specific: Record<string, unknown>; // allowlist keyed by category_slug
};
```

The common schema must be reviewed once and then shared consistently across the 18 sections. The specific schema must be independently reviewed for each section. Unknown fields fail closed in both objects.

Do not put applicant identity, applicant phone, applicant role, payment proof, bank transfer information, admin notes, internal state, or storage paths in either object. Those already have separate database/workflow responsibilities.

### 5.2 Section registry coverage

The request-form registry must eventually have one separately versioned entry for each of these exact slugs:

1. `urban-land`
2. `agricultural-land`
3. `industrial-land`
4. `tourist-land`
5. `apartments-for-sale`
6. `independent-houses-for-sale`
7. `commercial-shops-for-sale`
8. `service-offices-for-sale`
9. `investment-projects`
10. `agricultural-projects`
11. `medical-equipment`
12. `commercial-assets`
13. `commercial-shops-for-rent`
14. `apartments-for-rent`
15. `independent-houses-for-rent`
16. `wedding-halls-for-rent`
17. `reservation-contracts`
18. `plan-sales`

No generic fallback form is allowed. If a section has no reviewed schema for the submitted version, reject the request with a controlled validation response.

### 5.3 Publication mapping is a separate operation

An approved request must not be copied wholesale into `listings.listing_data`.

The future publication workflow must explicitly map:
- approved common location/title/description fields to the listing's dedicated columns or approved snapshot fields;
- only approved section-specific values to the versioned listing snapshot;
- the same applicant phone number to the curated public contact projection only when explicit consent and administrative approval are recorded; do not duplicate it into a second phone field;
- listing photographs through the moderated attachment workflow.

It must never map applicant identity, payment receipt, payment verification, admin notes, request/revision IDs, or private storage metadata into public listing data. The one phone number is exposed only through the dedicated curated contact projection after consent and approval.

## 6. Validation and regression test plan

Before any applicant form is enabled:

- Every one of the 18 request schemas has a positive fixture and invalid fixtures.
- Missing required fields, unknown fields, wrong primitive types, unsafe numbers, invalid enum values, and overlong text are rejected.
- Conditional fields are validated only under their declared conditions.
- Common and section-specific objects are both strictly allowlisted.
- Request schema version is checked independently from listing snapshot schema version.
- A request envelope cannot be passed to the public listing snapshot validator.
- A listing snapshot cannot be treated as a complete applicant request.
- Payment proofs and listing photographs use their separate attachment purposes and privacy rules.
- Revision snapshots preserve the request schema version and validated payload.
- Publication mapping emits only a new curated listing snapshot; it never reuses raw request JSON.

The current PR adds a narrow regression test for the payload boundary. It does not claim that the final applicant validators or forms exist.

## 7. Next implementation order

After this review is merged and the remaining product-field decisions are approved:

1. Define the shared common form fields and their exact validation rules.
2. Finalize the 18 section-specific applicant field sets against the product requirements.
3. Implement the independent request-schema registry and validator with positive/negative tests.
4. Implement an explicit, tested request-to-listing publication mapper.
5. Only then wire the applicant submission route and admin review flow.

No database migration, Neon operation, secret configuration, public API change, UI form, or production-data change is part of this review.
