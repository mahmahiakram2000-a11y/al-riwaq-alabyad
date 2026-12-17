import type { QueryResultRow } from "pg";

export interface PublicPrice extends QueryResultRow {
  category_slug: string;
  duration_months: number;
  // PostgreSQL BIGINT is commonly returned by node-postgres as a string.
  base_amount_dzd: string | number;
  effective_from: Date | string;
}

export interface PublicDurationOption extends QueryResultRow {
  duration_months: number;
  display_label: string;
  sort_order: number;
}

export interface PublicPricingQuery {
  query<T extends QueryResultRow = QueryResultRow>(
    text: string,
  ): Promise<{ rows: T[] }>;
}

const EXPECTED_DATABASE_ROLE = "riwaq_app_public";
const CURRENT_ROLE_SQL = "SELECT current_user AS role";

const PUBLIC_PRICES_SQL = `
  SELECT category_slug, duration_months, base_amount_dzd, effective_from
  FROM app_api.public_current_prices()
`;

const PUBLIC_DURATION_OPTIONS_SQL = `
  SELECT duration_months, display_label, sort_order
  FROM app_api.public_duration_options()
`;

export interface PublicPricing {
  prices: PublicPrice[];
  durations: PublicDurationOption[];
}

/**
 * Reads the curated public pricing API only after verifying the least-privilege
 * application role. No direct table access is permitted here.
 */
export async function fetchPublicPricing(
  database: PublicPricingQuery,
): Promise<PublicPricing> {
  const identity = await database.query<{ role: string }>(CURRENT_ROLE_SQL);
  if (identity.rows[0]?.role !== EXPECTED_DATABASE_ROLE) {
    throw new Error(
      `Public pricing connection must use ${EXPECTED_DATABASE_ROLE}; refusing database access.`,
    );
  }

  const [prices, durations] = await Promise.all([
    database.query<PublicPrice>(PUBLIC_PRICES_SQL),
    database.query<PublicDurationOption>(PUBLIC_DURATION_OPTIONS_SQL),
  ]);

  return { prices: prices.rows, durations: durations.rows };
}

export {
  CURRENT_ROLE_SQL,
  EXPECTED_DATABASE_ROLE,
  PUBLIC_PRICES_SQL,
  PUBLIC_DURATION_OPTIONS_SQL,
};
