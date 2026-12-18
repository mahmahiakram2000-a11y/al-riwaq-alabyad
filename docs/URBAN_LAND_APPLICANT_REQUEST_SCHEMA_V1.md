# Urban Land Applicant Request Contract — Version 1

> Status: first section-specific validation contract; not a live form and not enabled for submission.
> Scope: LU (`urban-land`) request answers stored in `request_details.details`.
> No SQL, Neon, public API, storage, applicant identity, or production changes.

## Separation

The request schema version is independent of the public listing snapshot schema version.
This contract validates only the request-details envelope:

```ts
{
  common: {},
  specific: { /* approved LU-specific answers */ }
}
```

The shared `common` object is deliberately empty. Its exact fields (location, title/description, and any contact-consent details) were not approved in the earlier schema review. This is a fail-closed placeholder, not a decision to omit shared fields from the eventual form. Do not enable submissions until the common contract is reviewed and implemented.

Applicant name, phone, applicant role, payment receipt, payment verification, bank reference, admin notes, request state, IDs, storage paths, and property/legal document uploads are outside this JSON payload. No legal-document images are accepted.

## LU-specific fields

| Field | Requirement | Validation |
|---|---|---|
| `area_m2` | Required | Finite positive number |
| `frontage_m` | Required | Finite positive number |
| `ownership_document_status` | Optional | Applicant-declared text, max 160 characters |
| `survey_status` | Optional | Applicant-declared text, max 160 characters |
| `permit_status` | Optional | Applicant-declared text, max 160 characters |
| `water_connection` | Optional | Applicant-declared text, max 160 characters |
| `electricity_connection` | Optional | Applicant-declared text, max 160 characters |
| `gas_connection` | Optional | Applicant-declared text, max 160 characters |
| `sewer_connection` | Optional | Applicant-declared text, max 160 characters |
| `price_amount_centimes` | Required | Positive safe integer, in centimes |
| `is_negotiable` | Optional | Boolean |

Declaration text is not verification by the platform. No separate detailed-location field is included; location belongs in the future shared contract and must follow the existing wilaya/commune/neighborhood design.

## Explicit non-goals

- No form UI or applicant submission route.
- No mapping into `listings.listing_data`.
- No public listing changes.
- No attachment or storage workflow.
- No migration or Neon operation.
- No enabling applicant submissions.

## Tests

The unit tests cover required fields, numeric bounds, centimes integer rules, unknown/private keys, empty shared contract, no separate detailed-location field, bounded declarations, malformed objects, and independent schema versioning.
