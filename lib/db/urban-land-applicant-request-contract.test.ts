import assert from "node:assert/strict";
import test from "node:test";

import {
  URBAN_LAND_REQUEST_SCHEMA_VERSION,
  validateUrbanLandApplicantRequestDetails,
} from "./urban-land-applicant-request-contract-core.js";

const validCommon = {
  wilaya_code: "05",
  municipality_code: "0501",
  neighborhood: "وسط المدينة",
  public_description: "قطعة أرض في موقع مناسب.",
};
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
const validInput = { common: validCommon, specific: validSpecific };

test("validates the v2 LU request payload and preserves shared and specific data", () => {
  const result = validateUrbanLandApplicantRequestDetails(2, validInput);
  assert.deepEqual(result, validInput);
  assert.notEqual(result.common, validCommon);
  assert.notEqual(result.specific, validSpecific);
});

test("requires canonical two-digit wilaya and four-digit municipality codes", () => {
  for (const [field, values] of [
    ["wilaya_code", [undefined, "5", "ABC", 5]],
    ["municipality_code", [undefined, "501", "05A1", 501]],
  ] as const) {
    for (const value of values) {
      const common = { ...validCommon, [field]: value };
      assert.throws(() => validateUrbanLandApplicantRequestDetails(2, {
        common, specific: validSpecific,
      }), new RegExp(field));
    }
  }
});

test("normalizes optional shared text and enforces length limits", () => {
  const result = validateUrbanLandApplicantRequestDetails(2, {
    common: { wilaya_code: "05", municipality_code: "0501", neighborhood: "  باتنة  " },
    specific: {
      area_m2: 500, frontage_m: 20, price_amount_centimes: 500_000_000,
    },
  });
  assert.deepEqual(result.common, {
    wilaya_code: "05", municipality_code: "0501", neighborhood: "باتنة",
  });
  assert.equal("public_description" in result.common, false);
  for (const [field, value] of [
    ["neighborhood", "x".repeat(121)],
    ["public_description", "x".repeat(3001)],
    ["neighborhood", "   "],
    ["public_description", ""],
  ]) {
    assert.throws(() => validateUrbanLandApplicantRequestDetails(2, {
      common: { wilaya_code: "05", municipality_code: "0501", [field]: value },
      specific: { area_m2: 500, frontage_m: 20, price_amount_centimes: 500_000_000 },
    }), new RegExp(field));
  }
});

test("rejects unknown or private shared fields and never accepts contact/consent in common", () => {
  for (const field of [
    "applicant_name", "applicant_phone", "applicant_role", "public_whatsapp_number",
    "public_whatsapp_consent_at", "admin_notes", "unknown_field",
  ]) {
    assert.throws(() => validateUrbanLandApplicantRequestDetails(2, {
      common: { ...validCommon, [field]: "must not pass" },
      specific: validSpecific,
    }), /not allowed|Unknown common request field/, field);
  }
});

test("rejects malformed envelope and unknown specific fields", () => {
  for (const value of [null, [], "raw", 5]) {
    assert.throws(() => validateUrbanLandApplicantRequestDetails(2, value), /plain object/);
  }
  assert.throws(() => validateUrbanLandApplicantRequestDetails(2, {
    common: validCommon, specific: [validSpecific],
  }), /specific must be a plain object/);
  assert.throws(() => validateUrbanLandApplicantRequestDetails(2, {
    common: validCommon, specific: { ...validSpecific, detailed_location: "وسط المدينة" },
  }), /Unknown urban-land request field/);
  assert.throws(() => validateUrbanLandApplicantRequestDetails(2, {
    common: validCommon, specific: validSpecific, applicant_phone: "private",
  }), /exactly common and specific/);
});

test("requires positive finite area and frontage and a positive safe integer price", () => {
  for (const field of ["area_m2", "frontage_m"] as const) {
    for (const value of [0, -1, Number.NaN, Number.POSITIVE_INFINITY, "500"]) {
      assert.throws(() => validateUrbanLandApplicantRequestDetails(2, {
        common: validCommon, specific: { ...validSpecific, [field]: value },
      }), new RegExp(field));
    }
  }
  for (const value of [0, -1, 1.5, Number.MAX_SAFE_INTEGER + 1, "500000000"]) {
    assert.throws(() => validateUrbanLandApplicantRequestDetails(2, {
      common: validCommon, specific: { ...validSpecific, price_amount_centimes: value },
    }), /price_amount_centimes/);
  }
});

test("normalizes LU declaration text and rejects empty, non-text, and overlong values", () => {
  const normalized = validateUrbanLandApplicantRequestDetails(2, {
    common: { wilaya_code: "05", municipality_code: "0501" },
    specific: {
      area_m2: 500, frontage_m: 20, price_amount_centimes: 500_000_000,
      ownership_document_status: "  دفتر عقاري  ",
    },
  });
  assert.equal(normalized.specific.ownership_document_status, "دفتر عقاري");
  assert.equal("survey_status" in normalized.specific, false);
  assert.equal("is_negotiable" in normalized.specific, false);
  for (const value of ["", "   ", 42, "x".repeat(161)]) {
    assert.throws(() => validateUrbanLandApplicantRequestDetails(2, {
      common: { wilaya_code: "05", municipality_code: "0501" },
      specific: {
        area_m2: 500, frontage_m: 20, price_amount_centimes: 500_000_000,
        ownership_document_status: value,
      },
    }), /ownership_document_status/);
  }
});

test("requires a boolean negotiability value when supplied", () => {
  for (const value of ["true", 1, null]) {
    assert.throws(() => validateUrbanLandApplicantRequestDetails(2, {
      common: { wilaya_code: "05", municipality_code: "0501" },
      specific: {
        area_m2: 500, frontage_m: 20, price_amount_centimes: 500_000_000,
        is_negotiable: value,
      },
    }), /is_negotiable/);
  }
});

test("rejects unsupported request schema versions", () => {
  assert.equal(URBAN_LAND_REQUEST_SCHEMA_VERSION, 2);
  assert.throws(() => validateUrbanLandApplicantRequestDetails(1, validInput),
    /Unsupported urban-land applicant request schema version/);
});
