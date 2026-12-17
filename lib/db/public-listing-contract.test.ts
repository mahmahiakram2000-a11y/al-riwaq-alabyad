import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";

import {
  PUBLIC_LISTING_SECTIONS,
  assertSupportedSchemaVersion,
  isRegisteredPublicSection,
  isAllowedApplicantUploadType,
  ALLOWED_APPLICANT_UPLOAD_TYPES,
  isRegisteredPublicSectionCode,
  projectPublicObject,
  type PublicFieldSchema,
} from "./public-listing-contract-core.js";

test("registers exactly the 18 seeded public property sections", () => {
  assert.equal(PUBLIC_LISTING_SECTIONS.length, 18);
  assert.equal(new Set(PUBLIC_LISTING_SECTIONS.map((item) => item.slug)).size, 18);
  assert.equal(new Set(PUBLIC_LISTING_SECTIONS.map((item) => item.code)).size, 18);

  for (const section of PUBLIC_LISTING_SECTIONS) {
    assert.equal(isRegisteredPublicSection(section.slug), true);
    assert.equal(isRegisteredPublicSectionCode(section.code), true);
  }

  assert.equal(isRegisteredPublicSection("unknown-section"), false);
  assert.equal(isRegisteredPublicSectionCode("XX"), false);
});

test("allows only property photos and private publication-fee receipts as applicant uploads", () => {
  assert.deepEqual(ALLOWED_APPLICANT_UPLOAD_TYPES, ["listing_image", "payment_proof"]);
  assert.equal(isAllowedApplicantUploadType("listing_image"), true);
  assert.equal(isAllowedApplicantUploadType("payment_proof"), true);
  for (const forbidden of ["title_deed_scan", "ownership_document_scan", "survey_certificate_scan", "permit_scan", "property_contract_scan", "identity_document_scan", "legal_document_scan"]) {
    assert.equal(isAllowedApplicantUploadType(forbidden), false);
  }
});

test("rejects reserved private field names even if mistakenly added to a schema", () => {
  const invalidSchemas: PublicFieldSchema[] = [
    { applicant_phone: true },
    { contact: { admin_notes: true } },
    { images: { arrayOf: { storage_path: true } } },
    { listing_data: true },
    { title_deed_scan: true },
    { legal_document_scan: true },
  ];

  for (const schema of invalidSchemas) {
    assert.throws(
      () => projectPublicObject({}, schema),
      /Reserved private field cannot be public/,
    );
  }
});


test("section registry exactly matches the canonical SQL seed identities", () => {
  const seed = readFileSync("database/seeds/0001_initial_categories.sql", "utf8");
  const seeded: Array<{ slug: string; code: string }> = [];
  const pattern = /\('[^']*',\s*'([^']+)',\s*'[^']+',\s*'([A-Z]{2})',/g;
  for (const match of seed.matchAll(pattern)) {
    seeded.push({ slug: match[1], code: match[2] });
  }

  const actual = PUBLIC_LISTING_SECTIONS.map(({ slug, code }) => ({ slug, code }));
  const sortIdentity = (items: Array<{ slug: string; code: string }>) =>
    items.sort((a, b) => a.slug.localeCompare(b.slug));

  assert.deepEqual(sortIdentity(actual), sortIdentity(seeded));
});

test("projects only explicitly allowlisted scalar fields", () => {
  const schema: PublicFieldSchema = {
    title: true,
    area_m2: true,
    applicant_phone: true,
    admin_notes: true,
    listing_data: true,
    storage_path: true,
  };
  const source = {
    title: "أرض للبيع",
    area_m2: 500,
    applicant_phone: "0550000000",
    admin_notes: "ملاحظة داخلية",
    listing_data: { private_key: "secret" },
    storage_path: "private/bucket/object",
    unrecognized_future_key: "must not pass",
  };

  const projected = projectPublicObject(source, {
    title: schema.title,
    area_m2: schema.area_m2,
  });

  assert.deepEqual({ ...projected }, {
    title: "أرض للبيع",
    area_m2: 500,
  });
  assert.equal("applicant_phone" in projected, false);
  assert.equal("admin_notes" in projected, false);
  assert.equal("listing_data" in projected, false);
  assert.equal("storage_path" in projected, false);
});

test("requires nested allowlists and does not pass nested objects through", () => {
  const source = {
    location: {
      wilaya_name: "باتنة",
      commune_name: "بريكة",
      applicant_address: "private address",
      admin_review: { note: "internal" },
    },
    payment_stages: [
      { label: "الدفعة الأولى", amount_dzd: 100000, bank_reference: "private" },
      { label: "الدفعة الثانية", amount_dzd: 200000, bank_reference: "private-2" },
    ],
    private_metadata: { token: "secret" },
  };

  const projected = projectPublicObject(source, {
    location: {
      wilaya_name: true,
      commune_name: true,
    },
    payment_stages: {
      arrayOf: {
        label: true,
        amount_dzd: true,
      },
    },
  });

  assert.deepEqual(JSON.parse(JSON.stringify(projected)), {
    location: {
      wilaya_name: "باتنة",
      commune_name: "بريكة",
    },
    payment_stages: [
      { label: "الدفعة الأولى", amount_dzd: 100000 },
      { label: "الدفعة الثانية", amount_dzd: 200000 },
    ],
  });
});

test("does not copy objects, arrays, or non-finite numbers through scalar rules", () => {
  const projected = projectPublicObject(
    {
      scalar: "safe",
      nested: { leak: true },
      array: ["unexpected"],
      invalid_number: Number.POSITIVE_INFINITY,
    },
    {
      scalar: true,
      nested: true,
      array: true,
      invalid_number: true,
    },
  );

  assert.deepEqual({ ...projected }, { scalar: "safe" });
});

test("rejects non-object payloads instead of returning them unchanged", () => {
  for (const value of [null, [], "raw-json", 42]) {
    assert.throws(
      () => projectPublicObject(value, { title: true }),
      /plain object/,
    );
  }
});

test("fails closed for unknown, zero, negative, or fractional schema versions", () => {
  assert.doesNotThrow(() => assertSupportedSchemaVersion(1, [1]));
  assert.throws(
    () => assertSupportedSchemaVersion(2, [1]),
    /Unsupported public listing schema version/,
  );
  assert.throws(
    () => assertSupportedSchemaVersion(0, [1]),
    /Unsupported public listing schema version/,
  );
  assert.throws(
    () => assertSupportedSchemaVersion(-1, [1]),
    /Unsupported public listing schema version/,
  );
  assert.throws(
    () => assertSupportedSchemaVersion(1.5, [1]),
    /Unsupported public listing schema version/,
  );
});
