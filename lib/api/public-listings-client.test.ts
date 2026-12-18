import assert from "node:assert/strict";
import test from "node:test";

import {
  buildPublicListingsUrl,
  fetchPublicListings,
  parsePublicListingsResult,
  PublicListingsApiError,
} from "./public-listings-client.js";

const sample = {
  listing_number: "LU-00001",
  title: "أرض للبيع",
  description: "وصف تجريبي",
  category_slug: "urban-land",
  category_name: "أراضٍ في منطقة حضرية",
  group_name: "الأراضي المعروضة للبيع",
  first_published_at: "2026-12-01T10:00:00Z",
  last_published_at: "2026-12-02T10:00:00Z",
  expires_at: "2027-06-01T10:00:00Z",
  wilaya_code: "05",
  commune_code: "0501",
  locality: "وسط المدينة",
  public_features: {
    area_m2: 500, frontage_m: 20, price_amount_centimes: 250000000,
    card_price_amount_centimes: 250000000, card_price_kind: "sale_total", card_price_unit: null,
  },
};

const payload = {
  data: [sample],
  pagination: { limit: 20, offset: 0, total: "1", hasMore: false },
};

test("builds a URL using only supported filters", () => {
  assert.equal(
    buildPublicListingsUrl({
      category: "urban-land",
      wilaya: "05",
      commune: "0501",
      limit: 20,
      offset: 40,
    }),
    "/api/public/listings?category=urban-land&wilaya=05&commune=0501&limit=20&offset=40",
  );
  assert.equal(buildPublicListingsUrl(), "/api/public/listings");
});

test("shows all wilayas when the wilaya filter is cleared", () => {
  assert.equal(
    buildPublicListingsUrl({ category: "urban-land", wilaya: null, commune: null }),
    "/api/public/listings?category=urban-land",
  );
});

test("filters by wilaya alone when no municipality is selected", () => {
  assert.equal(
    buildPublicListingsUrl({ category: "urban-land", wilaya: "05", commune: null }),
    "/api/public/listings?category=urban-land&wilaya=05",
  );
});

test("filters by municipality only together with its selected wilaya", () => {
  assert.equal(
    buildPublicListingsUrl({ category: "urban-land", wilaya: "05", commune: "0501" }),
    "/api/public/listings?category=urban-land&wilaya=05&commune=0501",
  );
});

test("refuses a commune filter without its wilaya", () => {
  assert.throws(() => buildPublicListingsUrl({ commune: "0501" }), TypeError);
});

test("parses a sample API response and normalizes the total count", () => {
  assert.deepEqual(parsePublicListingsResult(payload), {
    data: [sample],
    pagination: { limit: 20, offset: 0, total: 1, hasMore: false },
  });
});

test("projects only allowlisted public fields", () => {
  const result = parsePublicListingsResult({
    ...payload,
    data: [{ ...sample, storage_path: "private/path", applicant_phone: "0550000000" }],
  });
  assert.equal("storage_path" in result.data[0], false);
  assert.equal("applicant_phone" in result.data[0], false);
  assert.equal("applicant_phone" in result.data[0].public_features, false);
});

test("rejects unknown or malformed public feature fields", () => {
  assert.throws(() => parsePublicListingsResult({
    ...payload, data: [{ ...sample, public_features: { area_m2: 500, applicant_phone: "0550000000" } }],
  }), PublicListingsApiError);
  assert.throws(() => parsePublicListingsResult({
    ...payload, data: [{ ...sample, public_features: { ...sample.public_features, price_amount_centimes: -1 } }],
  }), PublicListingsApiError);
});

test("rejects malformed listing and pagination data", () => {
  assert.throws(
    () => parsePublicListingsResult({ ...payload, data: [{ ...sample, listing_number: "bad" }] }),
    PublicListingsApiError,
  );
  assert.throws(
    () => parsePublicListingsResult({ ...payload, pagination: { limit: "20", offset: 0, total: 1, hasMore: false } }),
    PublicListingsApiError,
  );
});

test("fetches through an injected mock and sends no-store", async () => {
  let requestedUrl = "";
  let requestedCache = "";
  const result = await fetchPublicListings({ category: "urban-land" }, async (input, init) => {
    requestedUrl = String(input);
    requestedCache = String(init?.cache);
    return new Response(JSON.stringify(payload), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  });
  assert.equal(requestedUrl, "/api/public/listings?category=urban-land");
  assert.equal(requestedCache, "no-store");
  assert.equal(result.data[0].listing_number, "LU-00001");
});

test("converts HTTP and network failures into a generic API error", async () => {
  await assert.rejects(
    fetchPublicListings({}, async () => new Response("unavailable", { status: 503 })),
    PublicListingsApiError,
  );
  await assert.rejects(
    fetchPublicListings({}, async () => { throw new Error("secret connection string"); }),
    PublicListingsApiError,
  );
});
