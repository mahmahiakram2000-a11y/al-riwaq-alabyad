import assert from "node:assert/strict";
import test from "node:test";
import type { QueryResultRow } from "pg";

import {
  createPublicListingsRepository,
  PUBLIC_LISTING_IMAGES_SQL,
  PUBLIC_LISTING_PAGE_SQL,
  PUBLIC_LISTING_DETAIL_SQL,
  PUBLIC_LISTINGS_COUNT_SQL,
  type PublicListingsQuery,
} from "./public-listings-core.js";

class FakeDatabase implements PublicListingsQuery {
  readonly calls: Array<{ text: string; values?: readonly unknown[] }> = [];
  private readonly responses: unknown[][];

  constructor(responses: unknown[][]) {
    this.responses = [...responses];
  }

  async query<T extends QueryResultRow = QueryResultRow>(
    text: string,
    values?: readonly unknown[],
  ): Promise<{ rows: T[] }> {
    this.calls.push({ text, values });
    const next = this.responses.shift();
    if (!next) throw new Error("Unexpected database query.");
    return { rows: next as T[] };
  }
}

const role = [{ role: "riwaq_app_public" }];

const summary = {
  listing_number: "LU-00001",
  title: "أرض للبيع",
  description: "وصف عام",
  category_slug: "urban-land",
  category_name: "أراضٍ في منطقة حضرية",
  group_name: "الأراضي المعروضة للبيع",
  first_published_at: "2026-12-01T10:00:00Z",
  last_published_at: "2026-12-02T10:00:00Z",
  expires_at: "2027-06-01T10:00:00Z",
  wilaya_code: "05",
  commune_code: "0501",
  locality: "وسط المدينة",
  public_features: {},
};


test("selects public_features from both curated database read functions", () => {
  assert.match(PUBLIC_LISTING_PAGE_SQL, /locality,\s*public_features/);
  assert.match(PUBLIC_LISTING_DETAIL_SQL, /locality,\s*public_features/);
});

test("lists public summaries using parameterized filters and bounded pagination", async () => {
  const database = new FakeDatabase([role, [{ ...summary, public_features: {
    area_m2: 500, frontage_m: 20, price_amount_centimes: 250000000,
    card_price_amount_centimes: 250000000, card_price_kind: "sale_total", card_price_unit: null,
    applicant_phone: "0550000000",
  }, applicant_phone: "0550000000", storage_path: "private/key" }]]);
  const repository = createPublicListingsRepository(database);

  const result = await repository.list({
    categorySlug: "urban-land",
    wilayaCode: "05",
    communeCode: "0501",
    limit: 40,
    offset: 20,
  });

  assert.equal(database.calls[1].text, PUBLIC_LISTING_PAGE_SQL);
  assert.deepEqual(database.calls[1].values, ["urban-land", "05", "0501", 40, 20]);
  assert.equal(result.items.length, 1);
  assert.deepEqual({ ...result.items[0] }, summary);
  assert.equal("applicant_phone" in result.items[0], false);
  assert.equal("storage_path" in result.items[0], false);
  assert.deepEqual(result.items[0].public_features, {});
  assert.equal(result.limit, 40);
  assert.equal(result.offset, 20);
});

test("projects only validated urban-land public features", async () => {
  const validFeatures = {
    area_m2: 500, frontage_m: 20, price_amount_centimes: 250000000,
    card_price_amount_centimes: 250000000, card_price_kind: "sale_total", card_price_unit: null,
    is_negotiable: true, ownership_document_status: "دفتر عقاري",
  };
  const database = new FakeDatabase([role, [{ ...summary, public_features: validFeatures }]]);
  const repository = createPublicListingsRepository(database);
  const result = await repository.list({ categorySlug: "urban-land" });
  assert.deepEqual({ ...result.items[0].public_features }, validFeatures);

  const polluted = new FakeDatabase([role, [{ ...summary, public_features: {
    ...validFeatures, applicant_phone: "0550000000", storage_path: "private/object",
  } }]]);
  const pollutedResult = await createPublicListingsRepository(polluted).list({ categorySlug: "urban-land" });
  assert.deepEqual({ ...pollutedResult.items[0].public_features }, {});
});

test("projects only allowlisted agricultural-land public features", async () => {
  const agriculturalSummary = {
    ...summary,
    listing_number: "LA-00001",
    category_slug: "agricultural-land",
    category_name: "أراضٍ في منطقة فلاحية",
    public_features: {
      area_m2: 2500,
      land_use_description: "أرض صالحة للزراعة",
      water_source: "بئر مرخص",
      ownership_document_status: "دفتر عقاري",
      survey_status: "ممسوح",
      price_amount_centimes: 750000000,
      card_price_amount_centimes: 750000000,
      card_price_kind: "sale_total",
      card_price_unit: null,
      is_negotiable: true,
    },
  };
  const database = new FakeDatabase([role, [agriculturalSummary]]);
  const result = await createPublicListingsRepository(database).list({ categorySlug: "agricultural-land" });
  assert.deepEqual({ ...result.items[0].public_features }, agriculturalSummary.public_features);

  const polluted = new FakeDatabase([role, [{
    ...agriculturalSummary,
    public_features: { ...agriculturalSummary.public_features, applicant_phone: "0550000000" },
  }]]);
  const pollutedResult = await createPublicListingsRepository(polluted).list({ categorySlug: "agricultural-land" });
  assert.deepEqual({ ...pollutedResult.items[0].public_features }, {});
});

test("agricultural-land projection accepts optional land details but requires a valid sale price", async () => {
  const minimalFeatures = {
    price_amount_centimes: 750000000,
    card_price_amount_centimes: 750000000,
    card_price_kind: "sale_total",
    card_price_unit: null,
  };
  const agriculturalSummary = {
    ...summary,
    listing_number: "LA-00002",
    category_slug: "agricultural-land",
    public_features: minimalFeatures,
  };
  const valid = new FakeDatabase([role, [agriculturalSummary]]);
  const validResult = await createPublicListingsRepository(valid).list({ categorySlug: "agricultural-land" });
  assert.deepEqual({ ...validResult.items[0].public_features }, minimalFeatures);

  for (const invalidFeatures of [
    { ...minimalFeatures, area_m2: 0 },
    { ...minimalFeatures, price_amount_centimes: -1 },
    { ...minimalFeatures, card_price_amount_centimes: 1 },
    { ...minimalFeatures, water_source: " ".repeat(3) },
    { ...minimalFeatures, ownership_document_status: "x".repeat(501) },
    { ...minimalFeatures, private_document: "private" },
  ]) {
    const invalid = new FakeDatabase([role, [{
      ...agriculturalSummary,
      public_features: invalidFeatures,
    }]]);
    const invalidResult = await createPublicListingsRepository(invalid).list({ categorySlug: "agricultural-land" });
    assert.deepEqual({ ...invalidResult.items[0].public_features }, {});
  }
});

test("uses the public count function with the same location and category filters", async () => {
  const database = new FakeDatabase([role, [{ total: "17" }]]);
  const repository = createPublicListingsRepository(database);

  assert.equal(await repository.count({
    categorySlug: "urban-land",
    wilayaCode: "05",
    communeCode: "0501",
  }), "17");
  assert.equal(database.calls[1].text, PUBLIC_LISTINGS_COUNT_SQL);
  assert.deepEqual(database.calls[1].values, ["urban-land", "05", "0501"]);
});

test("looks up a detail by permanent listing number and returns null when absent", async () => {
  const database = new FakeDatabase([role, [summary], role, []]);
  const repository = createPublicListingsRepository(database);

  assert.deepEqual({ ...(await repository.detail("LU-00001"))! }, summary);
  assert.equal(await repository.detail("LU-00002"), null);
  assert.equal(database.calls[1].text, PUBLIC_LISTING_DETAIL_SQL);
  assert.deepEqual(database.calls[1].values, ["LU-00001"]);
  assert.deepEqual(database.calls[3].values, ["LU-00002"]);
});

test("returns only opaque image metadata and never forwards private storage fields", async () => {
  const database = new FakeDatabase([
    role,
    [{
      image_id: "00000000-0000-4000-8000-000000000001",
      mime_type: "image/webp",
      file_size_bytes: "2048",
      is_primary: true,
      display_order: 1,
      storage_path: "private/bucket/object",
      payment_id: "private-payment",
    }],
  ]);
  const repository = createPublicListingsRepository(database);

  const images = await repository.images("LU-00001");
  assert.equal(database.calls[1].text, PUBLIC_LISTING_IMAGES_SQL);
  assert.deepEqual(database.calls[1].values, ["LU-00001"]);
  assert.deepEqual(images, [{
    image_id: "00000000-0000-4000-8000-000000000001",
    mime_type: "image/webp",
    file_size_bytes: "2048",
    is_primary: true,
    display_order: 1,
  }]);
  assert.equal("storage_path" in images[0], false);
  assert.equal("payment_id" in images[0], false);
});

test("refuses a database connection that is not riwaq_app_public", async () => {
  const database = new FakeDatabase([[{ role: "neondb_owner" }]]);
  const repository = createPublicListingsRepository(database);

  await assert.rejects(repository.list(), /must use riwaq_app_public/);
  assert.equal(database.calls.length, 1);
});

test("validates filters before issuing any database query", async () => {
  const database = new FakeDatabase([]);
  const repository = createPublicListingsRepository(database);

  await assert.rejects(repository.list({ communeCode: "0501" }), /requires a wilaya/);
  await assert.rejects(repository.list({ wilayaCode: "5" }), /Invalid wilaya/);
  await assert.rejects(repository.list({ wilayaCode: "05", communeCode: "501" }), /Invalid commune/);
  await assert.rejects(repository.list({ categorySlug: "Urban Land" }), /Invalid public category/);
  await assert.rejects(repository.list({ limit: 101 }), /Limit must be/);
  await assert.rejects(repository.list({ limit: 0 }), /Limit must be/);
  await assert.rejects(repository.list({ offset: -1 }), /Offset must be/);
  await assert.rejects(repository.list({ offset: 1.5 }), /Offset must be/);
  assert.equal(database.calls.length, 0);
});

test("validates permanent listing numbers before database access", async () => {
  const database = new FakeDatabase([]);
  const repository = createPublicListingsRepository(database);

  await assert.rejects(repository.detail("lu-00001"), /Invalid listing number/);
  await assert.rejects(repository.images("LU-123456"), /Invalid listing number/);
  assert.equal(database.calls.length, 0);
});

test("projects only validated apartment public features and rejects private or malformed keys", async () => {
  const apartmentSummary = {
    ...summary,
    listing_number: "AP-00001",
    category_slug: "apartments-for-sale",
    category_name: "شقق داخل العمارات",
    public_features: {
      area_m2: 110,
      room_count: 4,
      floor_number: 2,
      building_floors: 6,
      bathroom_count: 2,
      has_elevator: true,
      has_balcony: true,
      has_parking: false,
      heating_cooling: "تدفئة مركزية",
      condition_status: "جيدة",
      ownership_document_status: "دفتر عقاري",
      survey_status: "ممسوح",
      building_permit_status: "متوفرة",
      price_amount_centimes: 18000000000,
      card_price_amount_centimes: 18000000000,
      card_price_kind: "sale_total",
      card_price_unit: null,
      is_negotiable: true,
    },
  };
  const valid = new FakeDatabase([role, [apartmentSummary]]);
  const validResult = await createPublicListingsRepository(valid).list({ categorySlug: "apartments-for-sale" });
  assert.deepEqual({ ...validResult.items[0].public_features }, apartmentSummary.public_features);

  for (const invalidFeatures of [
    { ...apartmentSummary.public_features, applicant_phone: "0550000000" },
    { ...apartmentSummary.public_features, floor_number: 7 },
    { ...apartmentSummary.public_features, room_count: 0 },
    { ...apartmentSummary.public_features, bathroom_count: 51 },
    { ...apartmentSummary.public_features, price_amount_centimes: -1 },
    { ...apartmentSummary.public_features, building_permit_status: "x".repeat(501) },
  ]) {
    const invalid = new FakeDatabase([role, [{ ...apartmentSummary, public_features: invalidFeatures }]]);
    const invalidResult = await createPublicListingsRepository(invalid).list({ categorySlug: "apartments-for-sale" });
    assert.deepEqual({ ...invalidResult.items[0].public_features }, {});
  }
});
