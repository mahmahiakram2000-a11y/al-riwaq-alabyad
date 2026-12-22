# Urban Land Applicant Request Contract — Version 2

> Status: shared-field contract and LU-specific validator; not a live form and not enabled for submission.
> Scope: LU (`urban-land`) request answers stored in `request_details.details`.
> No SQL, Neon, public API, storage, or production changes.

## Envelope

```ts
{
  common: {
    wilaya_code: string,
    municipality_code: string,
    neighborhood?: string,
    public_description?: string
  },
  specific: { /* LU-specific answers from v1 */ }
}
```

The request schema is now version 2 because the shared envelope is no longer empty. Version 1 is not accepted by this validator. No submissions have been enabled, so there is no existing applicant payload to migrate.

## Shared property fields

| Field | Requirement | Validation / meaning |
|---|---|---|
| `wilaya_code` | Required | Two-digit string from `data/algeria-locations.json`. |
| `municipality_code` | Required | Four-digit string from the same catalog. |
| `neighborhood` | Optional | Applicant-entered area/neighborhood, trimmed, max 120 characters. |
| `public_description` | Optional | Intended public property description, trimmed, max 3,000 characters; moderation is still required. |

The municipality's parent relationship MUST be checked against the actual JSON catalog before accepting a request. Never infer the wilaya from a municipality-code prefix. The pure payload validator checks code shape; the future submission service must check catalog membership and parent-child consistency.

No separate detailed-location field is introduced. The shared location is represented by wilaya, municipality, and optional neighborhood.

## Applicant, contact, and consent separation

Applicant identity, the single applicant phone number, applicant role, phone-publication consent, payment evidence, request state, and admin metadata do not belong in `common` or `specific`. They are maintained in protected request/applicant records and handled by the request service. The same phone number is used for applicant communication and, only after explicit consent and administrative approval, public WhatsApp contact. Do not collect or store a second public-contact number.

## LU-specific fields

The v1 LU-specific field set is retained unchanged: required `area_m2`, `frontage_m`, and positive integer `price_amount_centimes`; optional seller-declared document/survey/permit and utility text fields; optional `is_negotiable`. Seller declarations are not platform verification. No property/legal document scans are accepted.

## Safety and non-goals

- Strictly reject unknown fields.
- Keep applicant identity, the single phone number, consent, payment, admin, and storage data outside this JSON.
- This change does not create a form, submission route, mapper to `listing_data`, public read API change, migration, or database operation.
- The listing-card wilaya label and browsing filters are a separate public-read/UI change. The shared codes make location available for that later work; display names must be resolved from the canonical catalog.

## Tests

Tests cover v2 versioning, required and correctly shaped location codes, optional text normalization and limits, private/unknown fields, LU numeric and money rules, and the absence of a separate detailed-location field.
