import assert from "node:assert/strict";
import test from "node:test";
import { projectPublicCardPrice } from "./public-listing-pricing-contract-core.js";
import {
  PUBLIC_LISTING_SCHEMA_VERSION,
  PUBLIC_LISTING_SNAPSHOT_SCHEMAS,
  validateAndProjectPublicListingSnapshot,
} from "./public-listing-snapshot-validator-core.js";

const validRequiredFixtures: Record<string, Record<string, unknown>> = {
  "urban-land": { area_m2: 500, frontage_m: 20, price_amount_centimes: 500_000_000 },
  "agricultural-land": { price_amount_centimes: 500_000_000 },
  "industrial-land": { price_amount_centimes: 500_000_000 },
  "tourist-land": { price_amount_centimes: 500_000_000 },
  "apartments-for-sale": { price_amount_centimes: 500_000_000 },
  "independent-houses-for-sale": { price_amount_centimes: 500_000_000 },
  "commercial-shops-for-sale": { price_amount_centimes: 500_000_000 },
  "service-offices-for-sale": { price_amount_centimes: 500_000_000 },
  "investment-projects": { price_amount_centimes: 500_000_000 },
  "agricultural-projects": { price_amount_centimes: 500_000_000 },
  "medical-equipment": {
    price_amount_centimes: 75_000_000, quantity: 2, condition_description: "مستعمل بحالة جيدة",
  },
  "commercial-assets": { price_amount_centimes: 500_000_000 },
  "commercial-shops-for-rent": { rent_amount_centimes: 12_500_000, rent_period: "monthly" },
  "apartments-for-rent": { rent_amount_centimes: 12_500_000, rent_period: "monthly" },
  "independent-houses-for-rent": { rent_amount_centimes: 12_500_000, rent_period: "monthly" },
  "wedding-halls-for-rent": { rent_amount_centimes: 25_000_000, booking_unit: "per_event" },
  "reservation-contracts": {
    project_name_or_label: "مشروع تجريبي", unit_type: "شقة", unit_reference: "A-12",
    advance_amount_centimes: 100_000_000,
  },
  "plan-sales": {
    project_name_or_label: "مشروع تجريبي", unit_type: "شقة", unit_reference: "A-12",
    total_price_centimes: 600_000_000,
    payment_method_description: "دفعات حسب تقدم الأشغال",
    payment_stages: [{ label: "الدفعة الأولى", percentage: 20, due_description: "عند التوقيع" }],
  },
};

test("registers exactly 18 sections and validates a minimal fixture for each", () => {
  assert.equal(Object.keys(PUBLIC_LISTING_SNAPSHOT_SCHEMAS).length, 18);
  assert.deepEqual(Object.keys(PUBLIC_LISTING_SNAPSHOT_SCHEMAS).sort(), Object.keys(validRequiredFixtures).sort());
  for (const [slug, fixture] of Object.entries(validRequiredFixtures)) {
    const result = validateAndProjectPublicListingSnapshot(slug, PUBLIC_LISTING_SCHEMA_VERSION, fixture);
    assert.deepEqual({ ...result }, fixture, "fixture for " + slug);
  }
});

test("rejects unknown top-level and private injected fields", () => {
  for (const injected of [
    { applicant_phone: "0550000000" },
    { payment_proof: { storage_path: "private/receipt.png" } },
    { admin_notes: "internal" },
    { storage_path: "private/listing.jpg" },
    { arbitrary_future_field: "not approved" },
  ]) {
    assert.throws(() => validateAndProjectPublicListingSnapshot("urban-land", 1, {
      area_m2: 500, frontage_m: 20, price_amount_centimes: 500_000_000, ...injected,
    }), /Unknown or private/);
  }
});

test("rejects request-details envelopes for every section snapshot schema", () => {
  for (const [slug, fixture] of Object.entries(validRequiredFixtures)) {
    const requestEnvelope = { common: {}, specific: fixture };
    assert.throws(
      () => validateAndProjectPublicListingSnapshot(slug, PUBLIC_LISTING_SCHEMA_VERSION, requestEnvelope),
      /Unknown or private listing snapshot field/,
      "request envelope must not be accepted as a public listing snapshot for " + slug,
    );
  }
});

test("rejects request and private metadata nested inside a VE payment stage", () => {
  const base = validRequiredFixtures["plan-sales"];
  for (const injected of [
    { applicant_phone: "0550000000" },
    { request_id: "internal-request-id" },
    { payment_proof: "private-file" },
    { storage_path: "private/object" },
    { admin_notes: "internal review" },
  ]) {
    assert.throws(() => validateAndProjectPublicListingSnapshot("plan-sales", 1, {
      ...base,
      payment_stages: [{
        label: "الدفعة الأولى",
        percentage: 20,
        due_description: "عند التوقيع",
        ...injected,
      }],
    }), /is not allowed/);
  }
});

test("rejects wrong primitive types, invalid numbers and string coercion", () => {
  const base = { area_m2: 500, frontage_m: 20, price_amount_centimes: 500_000_000 };
  for (const value of [0, -1, Number.NaN, Number.POSITIVE_INFINITY, "500"]) {
    assert.throws(() => validateAndProjectPublicListingSnapshot("urban-land", 1, {
      ...base, area_m2: value,
    }), /area_m2/);
  }
  for (const value of [0, -1, 1.5, Number.MAX_SAFE_INTEGER + 1, "500000000"]) {
    assert.throws(() => validateAndProjectPublicListingSnapshot("urban-land", 1, {
      ...base, price_amount_centimes: value,
    }), /price_amount_centimes/);
  }
});

test("enforces exact monthly and wedding booking units", () => {
  assert.throws(() => validateAndProjectPublicListingSnapshot("apartments-for-rent", 1, {
    rent_amount_centimes: 12_500_000, rent_period: "yearly",
  }), /rent_period/);
  assert.throws(() => validateAndProjectPublicListingSnapshot("wedding-halls-for-rent", 1, {
    rent_amount_centimes: 25_000_000, booking_unit: "per_hour",
  }), /booking_unit/);
  const perDay = validateAndProjectPublicListingSnapshot("wedding-halls-for-rent", 1, {
    rent_amount_centimes: 25_000_000, booking_unit: "per_day",
  });
  assert.equal(perDay.booking_unit, "per_day");
});

test("medical equipment has no area and no invented price basis", () => {
  const valid = { price_amount_centimes: 75_000_000, quantity: 2, condition_description: "جديد" };
  assert.doesNotThrow(() => validateAndProjectPublicListingSnapshot("medical-equipment", 1, valid));
  assert.throws(() => validateAndProjectPublicListingSnapshot("medical-equipment", 1, {
    ...valid, area_m2: 900,
  }), /Unknown or private/);
});

test("validates VE nested payment stages with their own allowlist", () => {
  const base = validRequiredFixtures["plan-sales"];
  const valid = validateAndProjectPublicListingSnapshot("plan-sales", 1, base);
  assert.equal((valid.payment_stages as unknown[]).length, 1);
  for (const stage of [
    { label: "دفعة", percentage: 20 },
    { label: "دفعة", due_description: "عند التوقيع" },
    { label: "دفعة", percentage: 20, amount_centimes: 100_000, due_description: "موعد" },
    { label: "دفعة", percentage: 20, due_description: "موعد", bank_reference: "private" },
  ]) {
    assert.throws(() => validateAndProjectPublicListingSnapshot("plan-sales", 1, {
      ...base, payment_stages: [stage],
    }));
  }
});

test("validates dates as real ISO calendar dates", () => {
  const base = validRequiredFixtures["reservation-contracts"];
  assert.doesNotThrow(() => validateAndProjectPublicListingSnapshot("reservation-contracts", 1, {
    ...base, expected_delivery_date: "2027-06-30",
  }));
  for (const value of ["2027-02-30", "30-06-2027", "2027-6-3", "not-a-date"]) {
    assert.throws(() => validateAndProjectPublicListingSnapshot("reservation-contracts", 1, {
      ...base, expected_delivery_date: value,
    }));
  }
});

test("rejects unsupported versions and unknown sections", () => {
  assert.throws(() => validateAndProjectPublicListingSnapshot(
    "urban-land", 2, validRequiredFixtures["urban-land"],
  ), /Unsupported public listing schema version/);
  assert.throws(() => validateAndProjectPublicListingSnapshot("not-a-section", 1, {}), /No public listing snapshot schema/);
});

test("trims bounded text and omits absent optional fields", () => {
  const result = validateAndProjectPublicListingSnapshot("agricultural-projects", 1, {
    price_amount_centimes: 500_000_000, activity_description: "  نشاط فلاحي قائم  ",
  });
  assert.equal(result.activity_description, "نشاط فلاحي قائم");
  assert.equal("components_description" in result, false);
});

test("validated section snapshots remain compatible with the approved card-price contract", () => {
  const expectedKinds: Record<string, string> = {
    "urban-land": "sale_total",
    "agricultural-land": "sale_total",
    "industrial-land": "sale_total",
    "tourist-land": "sale_total",
    "apartments-for-sale": "sale_total",
    "independent-houses-for-sale": "sale_total",
    "commercial-shops-for-sale": "sale_total",
    "service-offices-for-sale": "sale_total",
    "investment-projects": "sale_total",
    "agricultural-projects": "sale_total",
    "medical-equipment": "equipment_price",
    "commercial-assets": "sale_total",
    "commercial-shops-for-rent": "monthly_rent",
    "apartments-for-rent": "monthly_rent",
    "independent-houses-for-rent": "monthly_rent",
    "wedding-halls-for-rent": "wedding_booking",
    "reservation-contracts": "cr_advance",
    "plan-sales": "ve_total",
  };
  for (const [slug, fixture] of Object.entries(validRequiredFixtures)) {
    const validated = validateAndProjectPublicListingSnapshot(slug, 1, fixture);
    const price = projectPublicCardPrice(slug, validated);
    assert.equal(price.card_price_kind, expectedKinds[slug], "price kind for " + slug);
    assert.ok(Number.isSafeInteger(price.card_price_amount_centimes));
    assert.ok(price.card_price_amount_centimes > 0);
  }
});

test("CR card price is the advance, while total remains separately optional", () => {
  const fixture = {
    ...validRequiredFixtures["reservation-contracts"],
    total_price_centimes: 600_000_000,
  };
  const validated = validateAndProjectPublicListingSnapshot("reservation-contracts", 1, fixture);
  const price = projectPublicCardPrice("reservation-contracts", validated);
  assert.equal(price.card_price_amount_centimes, 100_000_000);
  assert.equal(price.card_price_kind, "cr_advance");
  assert.equal(price.total_price_amount_centimes, 600_000_000);
});

test("VE card price remains total price and payment schedule survives validation", () => {
  const fixture = validRequiredFixtures["plan-sales"];
  const validated = validateAndProjectPublicListingSnapshot("plan-sales", 1, fixture);
  const price = projectPublicCardPrice("plan-sales", validated);
  assert.equal(price.card_price_amount_centimes, 600_000_000);
  assert.equal(price.card_price_kind, "ve_total");
  assert.equal((validated.payment_stages as unknown[]).length, 1);
});
