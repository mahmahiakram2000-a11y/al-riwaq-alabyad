# Public Listing Schema and Validation Specification

> Status: approved product baseline; technical specification for review.
> Scope: typed public summary/detail projection for the 18 listing sections.
> This document is documentation only. It does not implement runtime validators, alter SQL, connect Neon, or expose live listing data.

## 1. Authority and separation of data

This specification implements the public-data boundary in `PUBLIC_LISTING_DATA_CONTRACT.md`.

Three payloads remain distinct:

1. Applicant submission answers, stored under `request_details.details`.
2. The approved publication snapshot, stored under `listings.listing_data` and identified by `listings.schema_version`.
3. The anonymous public projection, constructed from a registered section schema and an explicit allowlist.

The request-details schema version and listing snapshot schema version are independent. Approval/publication must build a curated snapshot; it must not copy the applicant JSON wholesale. The public API must never return raw JSONB, unknown keys, or a fallback representation.

## 2. Shared public card model

The public card projection has the following logical fields:

| Field | Type | Rule |
|---|---|---|
| `listing_number` | string | Permanent public code; never reused. |
| `title` | string | Non-empty, trimmed, length-limited. |
| `location` | object | Wilaya, commune, and optional locality resolved/validated against the canonical location catalog. |
| `area_m2` | positive decimal or null | Present only for sections with a meaningful physical area. Never present for medical equipment. |
| `card_price_amount_centimes` | positive safe integer or null | Explicit card-summary amount mapped from the section-specific amount below; no floating-point money. |
| `card_price_kind` | section enum | Declares whether the card amount is sale total, monthly rent, wedding booking price, CR advance, VE total, or equipment price. |
| `card_price_unit` | exact enum or null | `monthly`, `per_event`, or `per_day` only where applicable; null for total-price/advance semantics. |
| `availability` | derived boolean/status | Server-derived from publication, visibility, and active-period eligibility; never applicant-supplied. |
| `expires_at` | excluded from public payload | Retained for administrative expiry management and reminders only; never returned by anonymous list or detail APIs. |

The card summary is a deterministic projection, not a second independently stored price. Map sale `price_amount_centimes` to the card amount as `sale_total`; map `rent_amount_centimes` to `monthly_rent` with unit `monthly`; map wedding-hall `rent_amount_centimes` to `wedding_booking` with unit `per_event` or `per_day`; map CR `advance_amount_centimes` to `cr_advance` (and optionally expose `total_price_centimes` separately in details); map VE `total_price_centimes` to `ve_total`; and map ME `price_amount_centimes` to `equipment_price` while its price basis remains unresolved. Do not return an ambiguous generic `price_amount_centimes` without its discriminator and, where relevant, unit. Internal UUIDs are not public identifiers.

## 3. Money and booking rules

All monetary values are integer Algerian centimes. Reject non-integers, unsafe integers, zero/negative values where an amount is required, NaN, infinity, and floating-point representations. Currency formatting into Algerian wording is a presentation concern and does not change stored values.

| Listing type | Required public meaning | Allowed discriminator / fields |
|---|---|---|
| Sale listings | Total sale price | `price_kind: "sale_total"`; `price_amount_centimes` is the total. |
| Ordinary rental listings (RC, AR, RH) | Monthly rent only | `price_kind: "monthly_rent"`; `rent_period: "monthly"` only. Reject `yearly`, annual, weekly, daily, and hourly rent periods. |
| Wedding halls (WH) | Price per event or per day | `price_kind: "wedding_booking"`; `booking_unit: "per_event" | "per_day"`. Hourly booking is not supported. |
| CR reservation contracts | Advance amount, with optional total price | `advance_amount_centimes` required; `total_price_centimes` optional. Keep the advance distinct from the total. |
| VE sale on plans | Total price and payment terms | `total_price_centimes` required; payment method and ordered payment stages are public only through their explicit allowlist. |
| Medical equipment (ME) | Price, quantity, condition; no area | `price_amount_centimes`, positive `quantity`, and `condition_description`. Price basis (whole listed quantity or per unit) is unresolved; do not label it per-unit or total-lot until that product decision is made. |

No ordinary rental section may use annual pricing. Wedding-hall pricing may be per event or per day, never per hour. The booking unit is not a rental-period enum and must not be conflated with monthly rent.

For CR, an absent total price is valid; an absent advance is not. The card displays the advance amount, clearly labelled as a down payment, not as the full sale price. For VE, the card displays the total price. Payment method and payment stages are required public details according to the approved section schema. A payment stage may expose only its public label, a defined amount or percentage, and a due description. Do not expose account numbers, transfer references, receipts, buyer identity, or private payment state.

## 4. Section schema registry

The implementation must use a registry keyed by both `category_slug` and positive integer `schema_version`. Each entry contains:
- a runtime validator for the complete stored snapshot;
- a public projection function that copies only explicitly named fields;
- nested validators/allowlists for objects and arrays;
- a stable test fixture and negative privacy fixtures.

No registry entry means the listing is not publicly readable. Do not silently upgrade, downgrade, or reinterpret an old snapshot. Unknown keys must be excluded from public output and should cause publication validation to reject the snapshot or flag it for administrative correction.

### 4.1 Lands for sale

| Slug | Public field set |
|---|---|
| `urban-land` (LU) | `area_m2`, `frontage_m`, seller-declared document/survey/permit statuses, declared utility connections, `price_amount_centimes`, optional `is_negotiable`. Area and frontage are required product fields. No separate detailed-location field. |
| `agricultural-land` (LA) | `area_m2`, `land_use_description`, `water_source`, approved document/survey declarations, `price_amount_centimes`, optional `is_negotiable`. |
| `industrial-land` (LI) | `area_m2`, `frontage_m`, `industrial_zone_name`, `permitted_use_description`, approved utility details, document declaration, `price_amount_centimes`, optional `is_negotiable`. |
| `tourist-land` (LT) | `area_m2`, `frontage_m`, `tourism_zone_description`, `permitted_use_description`, approved utility details, document declaration, `price_amount_centimes`, optional `is_negotiable`. |

### 4.2 Buildings for sale

| Slug | Public field set |
|---|---|
| `apartments-for-sale` (AP) | `area_m2`, `floor_number`, `bedroom_count`, `room_count`, `bathroom_count`, `has_elevator`, `finishing_status`, `price_amount_centimes`, optional `is_negotiable`. |
| `independent-houses-for-sale` (HS) | `land_area_m2`, `built_area_m2`, `floor_count`, `bedroom_count`, `bathroom_count`, `parking_available`, `garden_available`, `finishing_status`, `price_amount_centimes`, optional `is_negotiable`. |
| `commercial-shops-for-sale` (CS) | `area_m2`, `frontage_m`, `floor_or_level`, `commercial_use_description`, approved utilities, `price_amount_centimes`, optional `is_negotiable`. |
| `service-offices-for-sale` (SO) | `area_m2`, `floor_number`, `room_count`, `service_use_description`, approved utilities, `price_amount_centimes`, optional `is_negotiable`. |

### 4.3 Projects and commercial assets for sale

| Slug | Public field set |
|---|---|
| `investment-projects` (IP) | `activity_description`, `components_description`, optional `land_area_m2`, optional `built_area_m2`, `project_capacity_description`, `price_amount_centimes`, optional `is_negotiable`. |
| `agricultural-projects` (FP) | `activity_description`, `components_description`, `land_area_m2`, `water_source`, `price_amount_centimes`, optional `is_negotiable`. Existing/integrated projects only; free-text activity and components; no business-name field and no operational-status field. |
| `medical-equipment` (ME) | `equipment_category`, `equipment_description`, positive `quantity`, `condition_description`, optional `manufacturer_or_model`, `price_amount_centimes`. No area field. Price basis remains unresolved as stated in section 3. |
| `commercial-assets` (BA) | `activity_description`, `components_description`, `asset_scope_description`, `price_amount_centimes`, optional `is_negotiable`. No confidential accounting, customer, employee, or contract records. |

### 4.4 Properties for rent

| Slug | Public field set |
|---|---|
| `commercial-shops-for-rent` (RC) | `area_m2`, `frontage_m`, `floor_or_level`, `commercial_use_description`, `rent_amount_centimes`, `rent_period: "monthly"`, optional `deposit_amount_centimes`, optional `is_negotiable`. |
| `apartments-for-rent` (AR) | `area_m2`, `floor_number`, `bedroom_count`, `room_count`, `bathroom_count`, `furnished_status`, `rent_amount_centimes`, `rent_period: "monthly"`, optional `deposit_amount_centimes`. |
| `independent-houses-for-rent` (RH) | `land_area_m2`, `built_area_m2`, `floor_count`, `bedroom_count`, `bathroom_count`, `parking_available`, `garden_available`, `rent_amount_centimes`, `rent_period: "monthly"`, optional `deposit_amount_centimes`. |
| `wedding-halls-for-rent` (WH) | `area_m2`, `capacity_persons`, `hall_facilities`, `rent_amount_centimes`, `booking_unit: "per_event" | "per_day"`, `booking_conditions`. No hourly unit. |

### 4.5 Reservation and under-construction

| Slug | Public field set |
|---|---|
| `reservation-contracts` (CR) | `project_name_or_label`, `unit_type`, `unit_reference`, optional `unit_area_m2`, required `advance_amount_centimes`, optional `total_price_centimes`, optional `payment_terms_description`, optional `expected_delivery_date`. |
| `plan-sales` (VE) | `project_name_or_label`, `unit_type`, `unit_reference`, optional `unit_area_m2`, required `total_price_centimes`, required `payment_method_description`, required ordered `payment_stages`, optional `expected_delivery_date`. |

The above lists are the public projection allowlists, not a claim that the 18 applicant forms are implemented. Section-specific source fields map to the shared card summary only through the explicit mapping in section 2; do not duplicate or independently store card price values. A field is emitted only when its corresponding approved source exists and passes validation.

## 5. Validation rules

- Strings: trim whitespace; enforce per-field maximum lengths; reject empty required strings; render as text, never as trusted HTML.
- Areas/frontage: finite positive decimal values with documented precision and configured upper bounds.
- Counts/quantity: positive safe integers unless the field explicitly permits zero (for example, a count of bedrooms may be zero only if the form design explicitly allows it).
- Booleans: accept booleans only; do not coerce strings such as `"true"`.
- Enums: exact allowlisted values only; no free-form values for rent period or wedding booking unit.
- Dates: valid ISO calendar dates/timestamps and no impossible dates.
- Arrays: enforce item count limits, item shape, ordering, and nested allowlists.
- Optional absent fields: omit or return null consistently; never fabricate values.
- Public contact: use the applicant's single phone number. It remains private during review and is exposed as the WhatsApp contact only after explicit consent and administrative approval. Do not collect or store a second public-contact number.
- Legal statuses: advertiser declarations only, with attribution wording; no claim of platform verification.
- Images: only moderated public listing photographs via mediated URLs; payment proofs and legal documents remain private/excluded.

## 6. Availability and privacy invariants

The public availability indicator must be derived from one shared server-side eligibility predicate: listing is published; section and parent group are active and visible; a valid publication period is currently active; listing is not paused, expired, withdrawn, sold, or rented. List, count, detail, and image delivery must use equivalent eligibility rules.

Never project applicant contact details, request/revision JSON, payment proof metadata or bytes, admin notes, legal document files, storage paths, credentials, internal UUIDs, or unrecognized keys. A malformed payload, unsupported version, unknown category, failed nested validation, or absent schema registry entry fails closed.

## 7. Required automated tests

For every one of the 18 section slugs:

1. A valid positive fixture passes the registered validator.
2. A valid fixture projects only the approved section fields.
3. Unknown top-level and nested keys do not appear in public output.
4. A private-field injection fixture never leaks applicant, payment, admin, legal-file, or storage metadata.
5. Wrong types, invalid enums, out-of-range values, and malformed arrays are rejected.
6. Unsupported schema versions fail closed.
7. Area fields are absent for medical equipment; no card displays an invented area.
8. Price semantics match the section:
   - ordinary rent accepts only monthly;
   - wedding halls accept per-event or per-day and reject hourly;
   - CR requires an advance and permits an optional separate total;
   - VE requires total price and payment method/stages;
   - medical equipment requires price, quantity, and condition, without assuming whether price is per unit or for the full quantity.
9. Availability is not read from applicant JSON and matches the shared publication eligibility predicate.

Cross-section integration tests must also prove list/count/detail predicate consistency, stable pagination, location parent-child validation, and absence of raw JSONB/storage paths from every anonymous response.

## 8. Explicitly unresolved before runtime implementation

- The price basis for medical equipment: total advertised price for the listed quantity or price per unit.
- Final input-form source and validation constraints for every proposed field that has not yet been confirmed.
- The exact UI wording and formatting for the two wedding-hall booking units (per event / per day), without introducing hourly pricing.

These unresolved points must be settled before implementing the corresponding runtime behavior. They do not block the rest of the schema registry and validation architecture from being reviewed.

## 9. Change boundary

This PR is documentation-only. It does not change migrations, Neon, API routes, client adapters, applicant forms, UI pages, credentials, storage, or production data. Runtime implementation requires a separate reviewed change after the relevant unresolved product decisions are settled.
