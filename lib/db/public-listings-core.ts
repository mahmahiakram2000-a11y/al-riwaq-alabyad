import type { QueryResultRow } from "pg";

export interface PublicListingSummary extends QueryResultRow {
  listing_number: string;
  title: string;
  description: string | null;
  category_slug: string;
  category_name: string;
  group_name: string;
  first_published_at: Date | string;
  last_published_at: Date | string;
  expires_at: Date | string;
  wilaya_code: string | null;
  commune_code: string | null;
  locality: string | null;
  public_features: Record<string, never>;
}

export interface PublicListingImage extends QueryResultRow {
  image_id: string;
  mime_type: "image/jpeg" | "image/png" | "image/webp";
  file_size_bytes: string | number;
  is_primary: boolean;
  display_order: number;
}

export interface PublicListingFilters {
  categorySlug?: string | null;
  wilayaCode?: string | null;
  communeCode?: string | null;
  limit?: number;
  offset?: number;
}

export interface PublicListingQuery {
  query<T extends QueryResultRow = QueryResultRow>(
    text: string,
    values?: readonly unknown[],
  ): Promise<{ rows: T[] }>;
}

export interface PublicListingPage {
  items: PublicListingSummary[];
  page: { limit: number; offset: number; total: number; has_more: boolean };
}

export const EXPECTED_DATABASE_ROLE = "riwaq_app_public";
export const CURRENT_ROLE_SQL = "SELECT current_user AS role";

export const PUBLIC_LISTING_PAGE_SQL = `
  SELECT listing_number, title, description, category_slug, category_name,
         group_name, first_published_at, last_published_at, expires_at,
         wilaya_code, commune_code, locality, public_features
  FROM app_api.public_listing_page($1, $2, $3, $4, $5)
`;

export const PUBLIC_LISTINGS_COUNT_SQL = `
  SELECT app_api.public_listings_count($1, $2, $3)::text AS total
`;

export const PUBLIC_LISTING_DETAIL_SQL = `
  SELECT listing_number, title, description, category_slug, category_name,
         group_name, first_published_at, last_published_at, expires_at,
         wilaya_code, commune_code, locality, public_features
  FROM app_api.public_listing_detail($1)
`;

export const PUBLIC_LISTING_IMAGES_SQL = `
  SELECT image_id, mime_type, file_size_bytes, is_primary, display_order
  FROM app_api.public_listing_images($1)
`;

async function assertPublicRole(database: PublicListingQuery): Promise<void> {
  const identity = await database.query<{ role: string }>(CURRENT_ROLE_SQL);
  if (identity.rows[0]?.role !== EXPECTED_DATABASE_ROLE) {
    throw new Error(
      `Public listing connection must use ${EXPECTED_DATABASE_ROLE}; refusing database access.`,
    );
  }
}

function normalizeFilters(filters: PublicListingFilters = {}) {
  const wilayaCode = filters.wilayaCode ?? null;
  const communeCode = filters.communeCode ?? null;
  const categorySlug = filters.categorySlug ?? null;

  if (wilayaCode !== null && !/^\\d{2}$/.test(wilayaCode)) {
    throw new TypeError("Invalid wilaya code.");
  }
  if (communeCode !== null && !/^\\d{4}$/.test(communeCode)) {
    throw new TypeError("Invalid commune code.");
  }
  if (communeCode !== null && wilayaCode === null) {
    throw new TypeError("A commune filter requires a wilaya code.");
  }
  if (categorySlug !== null && (categorySlug.length < 1 || categorySlug.length > 180)) {
    throw new TypeError("Invalid category slug.");
  }

  const limit = Number.isInteger(filters.limit) ? Math.min(Math.max(filters.limit as number, 1), 100) : 20;
  const offset = Number.isInteger(filters.offset) ? Math.max(filters.offset as number, 0) : 0;
  return { categorySlug, wilayaCode, communeCode, limit, offset };
}

export async function fetchPublicListingPage(
  database: PublicListingQuery,
  filters: PublicListingFilters = {},
): Promise<PublicListingPage> {
  const normalized = normalizeFilters(filters);
  await assertPublicRole(database);

  const values = [
    normalized.categorySlug,
    normalized.wilayaCode,
    normalized.communeCode,
  ] as const;

  const [itemsResult, countResult] = await Promise.all([
    database.query<PublicListingSummary>(PUBLIC_LISTING_PAGE_SQL, [
      ...values, normalized.limit, normalized.offset,
    ]),
    database.query<{ total: string | number }>(PUBLIC_LISTINGS_COUNT_SQL, values),
  ]);

  const total = Number(countResult.rows[0]?.total ?? 0);
  if (!Number.isSafeInteger(total) || total < 0) {
    throw new Error("Public listing count is outside the supported safe integer range.");
  }

  return {
    items: itemsResult.rows,
    page: {
      limit: normalized.limit,
      offset: normalized.offset,
      total,
      has_more: normalized.offset + itemsResult.rows.length < total,
    },
  };
}

export async function fetchPublicListingDetail(
  database: PublicListingQuery,
  listingNumber: string,
): Promise<PublicListingSummary | null> {
  if (!/^[A-Z]{2}-\\d{5}$/.test(listingNumber)) {
    throw new TypeError("Invalid public listing number.");
  }
  await assertPublicRole(database);
  const result = await database.query<PublicListingSummary>(
    PUBLIC_LISTING_DETAIL_SQL,
    [listingNumber],
  );
  return result.rows[0] ?? null;
}

export async function fetchPublicListingImages(
  database: PublicListingQuery,
  listingNumber: string,
): Promise<PublicListingImage[]> {
  if (!/^[A-Z]{2}-\\d{5}$/.test(listingNumber)) {
    throw new TypeError("Invalid public listing number.");
  }
  await assertPublicRole(database);
  const result = await database.query<PublicListingImage>(
    PUBLIC_LISTING_IMAGES_SQL,
    [listingNumber],
  );
  return result.rows;
}

export { normalizeFilters };
