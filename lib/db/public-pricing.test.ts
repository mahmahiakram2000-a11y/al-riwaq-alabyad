import assert from "node:assert/strict";
import test from "node:test";

import {
  fetchPublicPricing,
  CURRENT_ROLE_SQL,
  EXPECTED_DATABASE_ROLE,
  PUBLIC_PRICES_SQL,
  PUBLIC_DURATION_OPTIONS_SQL,
  type PublicPricingQuery,
} from "./public-pricing-core.js";

const samplePrices = [
  {
    category_slug: "lands-for-sale",
    duration_months: 6,
    base_amount_dzd: "1000",
    effective_from: "2026-12-14T00:00:00+01:00",
  },
  {
    category_slug: "wedding-halls-for-rent",
    duration_months: 12,
    base_amount_dzd: "5000",
    effective_from: "2026-12-14T00:00:00+01:00",
  },
];

const sampleDurations = [
  { duration_months: 6, display_label: "6 أشهر", sort_order: 1 },
  { duration_months: 12, display_label: "سنة واحدة", sort_order: 2 },
];

test("verifies the dedicated public role before reading prices and durations", async () => {
  const receivedSql: string[] = [];
  const database: PublicPricingQuery = {
    async query<T>(sql: string) {
      receivedSql.push(sql);
      if (sql === CURRENT_ROLE_SQL) {
        return { rows: [{ role: EXPECTED_DATABASE_ROLE }] as T[] };
      }
      if (sql === PUBLIC_PRICES_SQL) {
        return { rows: samplePrices as T[] };
      }
      if (sql === PUBLIC_DURATION_OPTIONS_SQL) {
        return { rows: sampleDurations as T[] };
      }
      throw new Error("Unexpected SQL");
    },
  };

  const result = await fetchPublicPricing(database);

  assert.deepEqual(receivedSql[0], CURRENT_ROLE_SQL);
  assert.deepEqual(new Set(receivedSql.slice(1)), new Set([
    PUBLIC_PRICES_SQL,
    PUBLIC_DURATION_OPTIONS_SQL,
  ]));
  assert.match(PUBLIC_PRICES_SQL, /FROM app_api\.public_current_prices\(\)/);
  assert.match(PUBLIC_DURATION_OPTIONS_SQL, /FROM app_api\.public_duration_options\(\)/);
  assert.deepEqual(result.prices, samplePrices);
  assert.deepEqual(result.durations, sampleDurations);
});

test("refuses to read pricing when the connection uses any other database role", async () => {
  const receivedSql: string[] = [];
  const database: PublicPricingQuery = {
    async query<T>(sql: string) {
      receivedSql.push(sql);
      return { rows: [{ role: "neondb_owner" }] as T[] };
    },
  };

  await assert.rejects(
    () => fetchPublicPricing(database),
    /must use riwaq_app_public/,
  );
  assert.deepEqual(receivedSql, [CURRENT_ROLE_SQL]);
});

test("returns empty price and duration lists when the public API has no configured rows", async () => {
  const database: PublicPricingQuery = {
    async query<T>(sql: string) {
      if (sql === CURRENT_ROLE_SQL) {
        return { rows: [{ role: EXPECTED_DATABASE_ROLE }] as T[] };
      }
      return { rows: [] as T[] };
    },
  };

  assert.deepEqual(await fetchPublicPricing(database), { prices: [], durations: [] });
});

test("propagates database errors without masking them", async () => {
  const expectedError = new Error("permission denied for function public_current_prices");
  const database: PublicPricingQuery = {
    async query<T>() {
      throw expectedError;
    },
  };

  await assert.rejects(
    () => fetchPublicPricing(database),
    (error: unknown) => error === expectedError,
  );
});
