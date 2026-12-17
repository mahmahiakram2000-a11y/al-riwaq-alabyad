import assert from "node:assert/strict";
import test from "node:test";

import {
  fetchPublicCategories,
  CURRENT_ROLE_SQL,
  EXPECTED_DATABASE_ROLE,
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

test("verifies the dedicated public role before reading the curated catalogue", async () => {
  const receivedSql: string[] = [];
  const database: CatalogueQuery = {
    async query<T>(sql: string) {
      receivedSql.push(sql);
      if (sql === CURRENT_ROLE_SQL) {
        return { rows: [{ role: EXPECTED_DATABASE_ROLE }] as T[] };
      }
      return { rows: sampleCategories as T[] };
    },
  };

  const categories = await fetchPublicCategories(database);

  assert.deepEqual(receivedSql, [CURRENT_ROLE_SQL, PUBLIC_CATEGORIES_SQL]);
  assert.match(PUBLIC_CATEGORIES_SQL, /FROM app_api\.public_categories\(\)/);
  assert.doesNotMatch(PUBLIC_CATEGORIES_SQL, /FROM\s+public\.categories/i);
  assert.deepEqual(categories, sampleCategories);
});

test("refuses to read data when the connection uses any other database role", async () => {
  const receivedSql: string[] = [];
  const database: CatalogueQuery = {
    async query<T>(sql: string) {
      receivedSql.push(sql);
      return { rows: [{ role: "neondb_owner" }] as T[] };
    },
  };

  await assert.rejects(
    () => fetchPublicCategories(database),
    /must use riwaq_app_public/,
  );
  assert.deepEqual(receivedSql, [CURRENT_ROLE_SQL]);
});

test("returns an empty catalogue when the public API has no visible categories", async () => {
  const database: CatalogueQuery = {
    async query<T>(sql: string) {
      if (sql === CURRENT_ROLE_SQL) {
        return { rows: [{ role: EXPECTED_DATABASE_ROLE }] as T[] };
      }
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
