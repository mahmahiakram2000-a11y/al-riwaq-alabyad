import assert from "node:assert/strict";
import test from "node:test";

import {
  createPublicListingsGetHandler,
  parsePublicListingFilters,
} from "./public-listings-route-core.js";
import type {
  PublicListingSummary,
  PublicListingsRepository,
} from "../db/public-listings-core.js";

const listing: PublicListingSummary = {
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

function fakeRepository(
  overrides: Partial<PublicListingsRepository> = {},
): PublicListingsRepository {
  return {
    list: async () => ({ items: [listing], limit: 20, offset: 0 }),
    count: async () => 1,
    detail: async () => null,
    images: async () => [],
    ...overrides,
  };
}

test("parses supported filters and pagination defaults", () => {
  assert.deepEqual(
    parsePublicListingFilters(
      new URL("https://example.test/api/public/listings?category=urban-land&wilaya=05&commune=0501&limit=30&offset=10"),
    ),
    {
      categorySlug: "urban-land",
      wilayaCode: "05",
      communeCode: "0501",
      limit: 30,
      offset: 10,
    },
  );

  assert.deepEqual(
    parsePublicListingFilters(new URL("https://example.test/api/public/listings")),
    { categorySlug: null, wilayaCode: null, communeCode: null, limit: 20, offset: 0 },
  );
});

test("rejects unknown, repeated, malformed, and out-of-range query parameters", () => {
  const invalidUrls = [
    "https://example.test/api/public/listings?private=true",
    "https://example.test/api/public/listings?wilaya=05&wilaya=06",
    "https://example.test/api/public/listings?limit=1.5",
    "https://example.test/api/public/listings?limit=101",
    "https://example.test/api/public/listings?offset=1000001",
  ];

  for (const url of invalidUrls) {
    assert.throws(() => parsePublicListingFilters(new URL(url)));
  }
});

test("returns public listing data and pagination without opening a real database", async () => {
  let repositoryFactoryCalls = 0;
  const handler = createPublicListingsGetHandler(() => {
    repositoryFactoryCalls += 1;
    return fakeRepository();
  });

  const response = await handler(
    new Request("https://example.test/api/public/listings?limit=20"),
  );
  const body = await response.json();

  assert.equal(response.status, 200);
  assert.equal(response.headers.get("cache-control"), "private, no-store");
  assert.equal(response.headers.get("x-content-type-options"), "nosniff");
  assert.equal(repositoryFactoryCalls, 1);
  assert.deepEqual(body.data, [listing]);
  assert.deepEqual(body.pagination, {
    limit: 20,
    offset: 0,
    total: 1,
    hasMore: false,
  });
});

test("returns 400 and does not request a repository for invalid input", async () => {
  let repositoryFactoryCalls = 0;
  const handler = createPublicListingsGetHandler(() => {
    repositoryFactoryCalls += 1;
    return fakeRepository();
  });

  const response = await handler(
    new Request("https://example.test/api/public/listings?commune=0501"),
  );
  const body = await response.json();

  assert.equal(response.status, 400);
  assert.equal(body.error, "invalid_query");
  assert.equal(repositoryFactoryCalls, 0);
});

test("logs only a safe error name and SQLSTATE while keeping the response generic", async () => {
  const originalConsoleError = console.error;
  const logged: unknown[][] = [];
  console.error = (...args: unknown[]) => logged.push(args);

  try {
    const failure = Object.assign(
      new Error("secret host, password, SQL text, and private detail"),
      { code: "42501", detail: "sensitive database detail" },
    );
    const handler = createPublicListingsGetHandler(() =>
      fakeRepository({
        list: async () => {
          throw failure;
        },
      }),
    );

    const response = await handler(
      new Request("https://example.test/api/public/listings"),
    );
    const body = await response.json();
    const serializedLogs = JSON.stringify(logged);

    assert.equal(response.status, 503);
    assert.equal(body.error, "catalogue_unavailable");
    assert.equal(logged.length, 1);
    assert.deepEqual(logged[0], [
      "[public-listings] request failed",
      { errorName: "Error", errorCode: "42501" },
    ]);
    assert.equal(serializedLogs.includes("secret host"), false);
    assert.equal(serializedLogs.includes("sensitive database detail"), false);
    assert.equal(JSON.stringify(body).includes("secret host"), false);
  } finally {
    console.error = originalConsoleError;
  }
});
