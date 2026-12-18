import assert from "node:assert/strict";
import test from "node:test";

import {
  URBAN_LAND_REQUEST_SCHEMA_VERSION,
  validateUrbanLandApplicantRequestDetails,
} from "./urban-land-applicant-request-contract-core.js";

const validSpecific = {
  area_m2: 500,
  frontage_m: 20,
  ownership_document_status: "دفتر عقاري",
  survey_status: "CC6",
  permit_status: "غير ممسوح",
  water_connection: "متوفر",
  electricity_connection: "متوفر",
  gas_connection: "غير متوفر",
  sewer_connection: "متوفر",
  price_amount_centimes: 500_000_000,
  is_negotiable: true,
};

test("validates the LU request payload independently from the public snapshot", () => {
  const result = validateUrbanLandApplicantRequestDetails(1, {
    common: {},
    specific: validSpecific,
  });
  assert.deepEqual(result, { common: {}, specific: validSpecific });
  assert.notEqual(result.specific, validSpecific);
});

test("requires positive area, frontage, and total price in integer centimes", () => {
  const base = { common: {}, specific: validSpecific };
  for (const value of [0, -1, Number.NaN, Number.POSITIVE_INFINITY, "500"]) {
    assert.throws(
      () => validateUrbanLandApplicantRequestDetails(1, {
        ...base, specific: { ...validSpecific, area_m2: value },
      }),
      /area_m2/,
    );
  }
  for (const value of [0, -1, Number.NaN, Number.POSITIVE_INFINITY, "20"]) {
    assert.throws(
      () => validateUrbanLandApplicantRequestDetails(1, {
        ...base, specific: { ...validSpecific, frontage_m: value },
      }),
      /frontage_m/,
    );
  }
  for (const value of [0, -1, 1.5, Number.MAX_SAFE_INTEGER + 1, "500000000"]) {
    assert.throws(
      () => validateUrbanLandApplicantRequestDetails(1, {
        ...base, specific: { ...validSpecific, price_amount_centimes: value },
      }),
      /price_amount_centimes/,
    );
  }
});

test("rejects missing required fields and unsupported schema versions", () => {
  for (const field of ["area_m2", "frontage_m", "price_amount_centimes"]) {
    const specific = { ...validSpecific } as Record<string, unknown>;
    delete specific[field];
    assert.throws(
      () => validateUrbanLandApplicantRequestDetails(1, { common: {}, specific }),
      new RegExp(field),
    );
  }
  assert.throws(
    () => validateUrbanLandApplicantRequestDetails(2, { common: {}, specific: validSpecific }),
    /Unsupported urban-land applicant request schema version/,
  );
});

test("rejects unknown fields and private applicant/payment/admin metadata", () => {
  const forbidden = [
    "applicant_name", "applicant_phone", "applicant_role", "request_id",
    "payment_proof", "payment_status", "bank_reference", "admin_notes",
    "storage_path", "title_deed_scan", "ownership_document_scan",
    "survey_certificate_scan", "permit_scan", "public_whatsapp_number",
    "unknown_future_field",
  ];
  for (const field of forbidden) {
    assert.throws(
      () => validateUrbanLandApplicantRequestDetails(1, {
        common: {},
        specific: { ...validSpecific, [field]: "must not pass" },
      }),
      /not allowed|Unknown urban-land request field/,
      field,
    );
  }
});

test("keeps common fields closed until the shared form contract is approved", () => {
  assert.throws(
    () => validateUrbanLandApplicantRequestDetails(1, {
      common: { wilaya: "Batna" },
      specific: validSpecific,
    }),
    /common must be an empty object/,
  );
});

test("rejects a separate detailed-location field and preserves the agreed area/frontage model", () => {
  assert.throws(
    () => validateUrbanLandApplicantRequestDetails(1, {
      common: {},
      specific: { ...validSpecific, detailed_location: "وسط المدينة" },
    }),
    /Unknown urban-land request field/,
  );
});

test("normalizes optional text and does not invent defaults for absent optional fields", () => {
  const result = validateUrbanLandApplicantRequestDetails(1, {
    common: {},
    specific: {
      area_m2: 500,
      frontage_m: 20,
      price_amount_centimes: 500_000_000,
      ownership_document_status: "  دفتر عقاري  ",
    },
  });
  assert.equal(result.specific.ownership_document_status, "دفتر عقاري");
  assert.equal("survey_status" in result.specific, false);
  assert.equal("is_negotiable" in result.specific, false);
});

test("rejects empty, non-text, and overlong optional declaration fields", () => {
  for (const value of ["", "   ", 42, "x".repeat(161)]) {
    assert.throws(
      () => validateUrbanLandApplicantRequestDetails(1, {
        common: {},
        specific: {
          area_m2: 500, frontage_m: 20, price_amount_centimes: 500_000_000,
          ownership_document_status: value,
        },
      }),
      /ownership_document_status/,
    );
  }
});

test("rejects non-object envelopes and nested payloads", () => {
  for (const value of [null, [], "raw", 5]) {
    assert.throws(
      () => validateUrbanLandApplicantRequestDetails(1, value),
      /plain object/,
    );
  }
  assert.throws(
    () => validateUrbanLandApplicantRequestDetails(1, {
      common: {}, specific: [validSpecific],
    }),
    /specific must be a plain object/,
  );
});

test("uses a request schema version independent of public listing schema version", () => {
  assert.equal(URBAN_LAND_REQUEST_SCHEMA_VERSION, 1);
  // The validator's public API requires its own version argument; it does not
  // import or consult PUBLIC_LISTING_SCHEMA_VERSION.
  assert.doesNotThrow(
    () => validateUrbanLandApplicantRequestDetails(URBAN_LAND_REQUEST_SCHEMA_VERSION, {
      common: {}, specific: validSpecific,
    }),
  );
});
