import assert from "node:assert/strict";
import test from "node:test";

import {
  fetchPublicCategories,
  PUBLIC_CATEGORIES_SQL,
  type CatalogueQuery,
  type PublicCategory,
} from "./public-categories-core.js";

const sampleCategories: PublicCategory[] = [
  {
    id: "00000000-0000-4000-8000-000000000001",
    name: "الأراضي المعروضة للبيع",
    slug: "land-for-sale",
    type: "group",
    parent_id: null,
    code: null,
    description: "الأراضي بمختلف أنواعها",
    sort_order: 1,
  },
  {
    id: "00000000-0000-4000-8000-000000000002",
    name: "أراضٍ في منطقة حضرية",
    slug: "urban-land",
    type: "section",
    parent_id: "00000000-0000-4000-8000-000000000001",
    code: "LU",
    description: null,
    sort_order: 1,
  },
];

test("reads categories only through the curated public API function", async () => {
  let receivedSql = "";
  const database: CatalogueQuery = {
    async query<T>(sql: string) {
      receivedSql = sql;
      return { rows: sampleCategories as T[] };
    },
  };

  const categories = await fetchPublicCategories(database);

  assert.equal(receivedSql, PUBLIC_CATEGORIES_SQL);
  assert.match(receivedSql, /FROM app_api\.public_categories\(\)/);
  assert.doesNotMatch(receivedSql, /FROM\s+public\.categories/i);
  assert.deepEqual(categories, sampleCategories);
});

test("returns an empty catalogue when the public API has no visible categories", async () => {
  const database: CatalogueQuery = {
    async query<T>(_sql: string) {
      return { rows: [] as T[] };
    },
  };

  assert.deepEqual(await fetchPublicCategories(database), []);
});

test("propagates database errors without masking them", async () => {
  const expectedError = new Error("permission denied for function public_categories");
  const database: CatalogueQuery = {
    async query<T>(_sql: string) {
      throw expectedError;
    },
  };

  await assert.rejects(
    () => fetchPublicCategories(database),
    (error: unknown) => error === expectedError,
  );
});
