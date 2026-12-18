import assert from "node:assert/strict";
import test from "node:test";

import {
  CURRENT_ROLE_SQL,
  EXPECTED_DATABASE_ROLE,
  PUBLIC_LISTING_DETAIL_SQL,
  PUBLIC_LISTING_IMAGES_SQL,
  PUBLIC_LISTING_PAGE_SQL,
  PUBLIC_LISTINGS_COUNT_SQL,
  fetchPublicListingDetail,
  fetchPublicListingImages,
  fetchPublicListingPage,
  type PublicListingQuery,
  type PublicListingSummary,
} from "./public-listings-core.js";

const sample: PublicListingSummary = {
  listing_number: "LU-00001",
  title: "أرض للبيع",
  description: null,
  category_slug: "urban-land",
  category_name: "أراضٍ في منطقة حضرية",
  group_name: "الأراضي المعروضة للبيع",
  first_published_at: "2026-12-01T10:00:00Z",
  last_published_at: "2026-12-01T10:00:00Z",
  expires_at: "2027-06-01T10:00:00Z",
  wilaya_code: "05",
  commune_code: "0501",
  locality: "وسط المدينة",
  public_features: {},
};

function fakeDatabase(
  handler: (sql: string, values?: readonly unknown[]) => unknown[],
  role = EXPECTED_DATABASE_ROLE,
): { database: PublicListingQuery; calls: Array<{ sql: string; values?: readonly unknown[] }> } {
  const calls: Array<{ sql: string; values?: readonly unknown[] }> = [];
  const database: PublicListingQuery = {
    async query<T>(sql: string, values?: readonly unknown[]) {
      calls.push({ sql, values });
      if (sql === CURRENT_ROLE_SQL) return { rows: [{ role }] as T[] };
      return { rows: handler(sql, values) as T[] };
    },
  };
  return { database, calls };
}

test("reads listing page and count only through curated app_api functions", async () => {
  const { database, calls } = fakeDatabase((sql) => {
    if (sql === PUBLIC_LISTING_PAGE_SQL) return [sample];
    if (sql === PUBLIC_LISTINGS_COUNT_SQL) return [{ total: "3" }];
    return [];
  });

  const result = await fetchPublicListingPage(database, {
    categorySlug: "urban-land",
    wilayaCode: "05",
    communeCode: "0501",
    limit: 10,
    offset: 1,
  });

  assert.deepEqual(result, {
    items: [sample],
    page: { limit: 10, offset: 1, total: 3, has_more: true },
  });
  assert.equal(calls[0].sql, CURRENT_ROLE_SQL);
  assert.deepEqual(calls.slice(1).map((call) => call.sql).sort(), [
    PUBLIC_LISTING_PAGE_SQL,
    PUBLIC_LISTINGS_COUNT_SQL,
  ].sort());
  assert.deepEqual(calls.find((call) => call.sql === PUBLIC_LISTING_PAGE_SQL)?.values,
    ["urban-land", "05", "0501", 10, 1]);
  assert.ok(PUBLIC_LISTING_PAGE_SQL.includes("app_api.public_listing_page"));
  assert.ok(PUBLIC_LISTINGS_COUNT_SQL.includes("app_api.public_listings_count"));
  assert.equal(PUBLIC_LISTING_PAGE_SQL.toLowerCase().includes("from public."), false);
});

test("clamps page size and offset and represents an empty page accurately", async () => {
  const { database } = fakeDatabase((sql) =>
    sql === PUBLIC_LISTINGS_COUNT_SQL ? [{ total: "0" }] : [],
  );
  const result = await fetchPublicListingPage(database, { limit: 500, offset: -9 });
  assert.deepEqual(result.page, { limit: 100, offset: 0, total: 0, has_more: false });
});

test("rejects invalid location filters before querying the database", async () => {
  const { database, calls } = fakeDatabase(() => []);
  await assert.rejects(() => fetchPublicListingPage(database, { wilayaCode: "5" }), /Invalid wilaya/);
  await assert.rejects(() => fetchPublicListingPage(database, { communeCode: "0501" }), /requires a wilaya/);
  assert.equal(calls.length, 0);
});

test("refuses every listing read when the connection is not the least-privilege public role", async () => {
  const { database, calls } = fakeDatabase(() => [], "neondb_owner");
  await assert.rejects(() => fetchPublicListingPage(database), /must use riwaq_app_public/);
  await assert.rejects(() => fetchPublicListingDetail(database, "LU-00001"), /must use riwaq_app_public/);
  assert.equal(calls.filter((call) => call.sql !== CURRENT_ROLE_SQL).length, 0);
});

test("fetches detail by permanent listing code and returns null for a non-public code", async () => {
  const { database, calls } = fakeDatabase((sql) =>
    sql === PUBLIC_LISTING_DETAIL_SQL ? [sample] : [],
  );
  assert.deepEqual(await fetchPublicListingDetail(database, "LU-00001"), sample);
  assert.equal(calls[1].sql, PUBLIC_LISTING_DETAIL_SQL);
  assert.deepEqual(calls[1].values, ["LU-00001"]);

  const empty = fakeDatabase(() => []);
  assert.equal(await fetchPublicListingDetail(empty.database, "LU-00002"), null);
  await assert.rejects(() => fetchPublicListingDetail(database, "lu-00001"), /Invalid public listing number/);
});

test("returns safe image metadata only; never asks for storage paths", async () => {
  const image = {
    image_id: "00000000-0000-4000-8000-000000000001",
    mime_type: "image/webp" as const,
    file_size_bytes: "12345",
    is_primary: true,
    display_order: 0,
  };
  const { database, calls } = fakeDatabase((sql) =>
    sql === PUBLIC_LISTING_IMAGES_SQL ? [image] : [],
  );
  assert.deepEqual(await fetchPublicListingImages(database, "LU-00001"), [image]);
  assert.equal(calls[1].sql, PUBLIC_LISTING_IMAGES_SQL);
  assert.doesNotMatch(PUBLIC_LISTING_IMAGES_SQL, /storage_path|object_key|file_name/i);
});

test("rejects unsafe counts rather than silently losing BIGINT precision", async () => {
  const { database } = fakeDatabase((sql) =>
    sql === PUBLIC_LISTINGS_COUNT_SQL ? [{ total: "9007199254740992" }] : [],
  );
  await assert.rejects(() => fetchPublicListingPage(database), /safe integer range/);
});
