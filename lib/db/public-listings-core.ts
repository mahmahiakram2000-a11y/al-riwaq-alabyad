import type { QueryResultRow } from "pg";

export interface PublicListingsQuery {
  query<T extends QueryResultRow = QueryResultRow>(
    text: string,
    values?: readonly unknown[],
  ): Promise<{ rows: T[] }>;
}

export interface PublicListingFilters {
  categorySlug?: string | null;
  wilayaCode?: string | null;
  communeCode?: string | null;
  limit?: number;
  offset?: number;
}

export interface PublicListingSummary extends QueryResultRow {
  listing_number: string;
  title: string;
  description: string | null;
  category_slug: string;
  category_name: string;
  group_name: string;
  first_published_at: Date | string | null;
  last_published_at: Date | string | null;
  expires_at: Date | string | null;
  wilaya_code: string | null;
  commune_code: string | null;
  locality: string | null;
  public_features?: Record<string, unknown>;
}

export interface PublicListingImage extends QueryResultRow {
  image_id: string;
  mime_type: "image/jpeg" | "image/png" | "image/webp";
  file_size_bytes: string | number;
  is_primary: boolean;
  display_order: number;
}

export interface PublicListingPage {
  items: PublicListingSummary[];
  limit: number;
  offset: number;
}

export interface PublicListingsRepository {
  list(filters?: PublicListingFilters): Promise<PublicListingPage>;
  count(filters?: Pick<PublicListingFilters, "categorySlug" | "wilayaCode" | "communeCode">): Promise<string | number>;
  detail(listingNumber: string): Promise<PublicListingSummary | null>;
  images(listingNumber: string): Promise<PublicListingImage[]>;
}

export const PUBLIC_LISTING_PAGE_SQL = `
  SELECT
    listing_number, title, description, category_slug, category_name,
    group_name, first_published_at, last_published_at, expires_at,
    wilaya_code, commune_code, locality, public_features
  FROM app_api.public_listing_page($1::varchar, $2::varchar, $3::varchar, $4::integer, $5::integer)
`;

export const PUBLIC_LISTINGS_COUNT_SQL = `
  SELECT app_api.public_listings_count($1::varchar, $2::varchar, $3::varchar) AS total
`;

export const PUBLIC_LISTING_DETAIL_SQL = `
  SELECT
    listing_number, title, description, category_slug, category_name,
    group_name, first_published_at, last_published_at, expires_at,
    wilaya_code, commune_code, locality, public_features
  FROM app_api.public_listing_detail($1::varchar)
`;

export const PUBLIC_LISTING_IMAGES_SQL = `
  SELECT image_id, mime_type, file_size_bytes, is_primary, display_order
  FROM app_api.public_listing_images($1::varchar)
`;

const CURRENT_ROLE_SQL = "SELECT current_user AS role";
const EXPECTED_DATABASE_ROLE = "riwaq_app_public";
const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;
const MAX_OFFSET = 1_000_000;

function validateFilters(filters: PublicListingFilters): {
  categorySlug: string | null;
  wilayaCode: string | null;
  communeCode: string | null;
  limit: number;
  offset: number;
} {
  const categorySlug = filters.categorySlug?.trim() || null;
  const wilayaCode = filters.wilayaCode ?? null;
  const communeCode = filters.communeCode ?? null;
  const limit = filters.limit ?? DEFAULT_LIMIT;
  const offset = filters.offset ?? 0;

  if (categorySlug !== null && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(categorySlug)) {
    throw new TypeError("Invalid public category slug.");
  }
  if (wilayaCode !== null && !/^[0-9]{2}$/.test(wilayaCode)) {
    throw new TypeError("Invalid wilaya code.");
  }
  if (communeCode !== null && !/^[0-9]{4}$/.test(communeCode)) {
    throw new TypeError("Invalid commune code.");
  }
  if (communeCode !== null && wilayaCode === null) {
    throw new TypeError("A commune filter requires a wilaya code.");
  }
  if (!Number.isInteger(limit) || limit < 1 || limit > MAX_LIMIT) {
    throw new RangeError(`Limit must be an integer between 1 and ${MAX_LIMIT}.`);
  }
  if (!Number.isInteger(offset) || offset < 0 || offset > MAX_OFFSET) {
    throw new RangeError(`Offset must be an integer between 0 and ${MAX_OFFSET}.`);
  }

  return { categorySlug, wilayaCode, communeCode, limit, offset };
}

function validateListingNumber(listingNumber: string): string {
  if (!/^[A-Z]{2}-[0-9]{5}$/.test(listingNumber)) {
    throw new TypeError("Invalid listing number.");
  }
  return listingNumber;
}

async function assertPublicDatabaseRole(database: PublicListingsQuery): Promise<void> {
  const identity = await database.query<{ role: string }>(CURRENT_ROLE_SQL);
  if (identity.rows[0]?.role !== EXPECTED_DATABASE_ROLE) {
    throw new Error(
      `Public listings connection must use ${EXPECTED_DATABASE_ROLE}; refusing database access.`,
    );
  }
}

const URBAN_LAND_PUBLIC_FEATURE_KEYS = new Set([
  "area_m2", "frontage_m", "price_amount_centimes",
  "card_price_amount_centimes", "card_price_kind", "card_price_unit",
  "is_negotiable", "ownership_document_status", "survey_status", "permit_status",
  "water_connection", "electricity_connection", "gas_connection", "sewer_connection",
]);

function safeUrbanLandPublicFeatures(value: unknown): Record<string, unknown> {
  if (value === null || typeof value !== "object" || Array.isArray(value)) return {};
  const input = value as Record<string, unknown>;
  const keys = Object.keys(input);
  if (keys.length === 0) return {};
  if (keys.some((key) => !URBAN_LAND_PUBLIC_FEATURE_KEYS.has(key))) return {};
  const positive = (item: unknown): item is number =>
    typeof item === "number" && Number.isFinite(item) && item > 0;
  if (!positive(input.area_m2) || !positive(input.frontage_m)
      || !Number.isSafeInteger(input.price_amount_centimes)
      || (input.price_amount_centimes as number) <= 0
      || input.card_price_amount_centimes !== input.price_amount_centimes
      || input.card_price_kind !== "sale_total"
      || (input.card_price_unit !== undefined && input.card_price_unit !== null)) return {};
  if (input.is_negotiable !== undefined && typeof input.is_negotiable !== "boolean") return {};
  const output: Record<string, unknown> = {
    area_m2: input.area_m2,
    frontage_m: input.frontage_m,
    price_amount_centimes: input.price_amount_centimes,
    card_price_amount_centimes: input.card_price_amount_centimes,
    card_price_kind: input.card_price_kind,
    card_price_unit: null,
  };
  if (input.is_negotiable !== undefined) output.is_negotiable = input.is_negotiable;
  for (const key of [
    "ownership_document_status", "survey_status", "permit_status",
    "water_connection", "electricity_connection", "gas_connection", "sewer_connection",
  ]) {
    const item = input[key];
    if (item === undefined || item === null) continue;
    if (typeof item !== "string" || item.trim().length === 0 || item.trim().length > 500) return {};
    output[key] = item.trim();
  }
  return output;
}

function safeAgriculturalLandPublicFeatures(value: unknown): Record<string, unknown> {
  if (value === null || typeof value !== "object" || Array.isArray(value)) return {};
  const input = value as Record<string, unknown>;
  const allowed = new Set([
    "area_m2", "land_use_description", "water_source", "ownership_document_status",
    "survey_status", "price_amount_centimes", "card_price_amount_centimes",
    "card_price_kind", "card_price_unit", "is_negotiable",
  ]);
  const keys = Object.keys(input);
  if (keys.length === 0 || keys.some((key) => !allowed.has(key))) return {};
  if (!Number.isSafeInteger(input.price_amount_centimes)
      || (input.price_amount_centimes as number) <= 0
      || input.card_price_amount_centimes !== input.price_amount_centimes
      || input.card_price_kind !== "sale_total"
      || (input.card_price_unit !== undefined && input.card_price_unit !== null)) return {};
  if (input.area_m2 !== undefined &&
      (typeof input.area_m2 !== "number" || !Number.isFinite(input.area_m2) || input.area_m2 <= 0)) return {};
  if (input.is_negotiable !== undefined && typeof input.is_negotiable !== "boolean") return {};
  const output: Record<string, unknown> = {
    price_amount_centimes: input.price_amount_centimes,
    card_price_amount_centimes: input.card_price_amount_centimes,
    card_price_kind: input.card_price_kind,
    card_price_unit: null,
  };
  if (input.area_m2 !== undefined) output.area_m2 = input.area_m2;
  if (input.is_negotiable !== undefined) output.is_negotiable = input.is_negotiable;
  for (const key of ["land_use_description", "water_source"]) {
    const item = input[key];
    if (item === undefined || item === null) continue;
    if (typeof item !== "string" || !item.trim() || item.trim().length > 2000) return {};
    output[key] = item.trim();
  }
  for (const key of ["ownership_document_status", "survey_status"]) {
    const item = input[key];
    if (item === undefined || item === null) continue;
    if (typeof item !== "string" || !item.trim() || item.trim().length > 500) return {};
    output[key] = item.trim();
  }
  return output;
}

function safeApartmentPublicFeatures(value: unknown): Record<string, unknown> {
  if (value === null || typeof value !== "object" || Array.isArray(value)) return {};
  const input = value as Record<string, unknown>;
  const allowed = new Set([
    "area_m2", "room_count", "floor_number", "building_floors", "bathroom_count",
    "has_elevator", "has_balcony", "has_parking", "heating_cooling", "condition_status",
    "ownership_document_status", "survey_status", "building_permit_status",
    "price_amount_centimes", "card_price_amount_centimes", "card_price_kind",
    "card_price_unit", "is_negotiable",
  ]);
  const keys = Object.keys(input);
  if (keys.length === 0 || keys.some((key) => !allowed.has(key))) return {};
  const positive = (item: unknown): item is number =>
    typeof item === "number" && Number.isFinite(item) && item > 0;
  if (!positive(input.area_m2)
      || !Number.isSafeInteger(input.room_count) || (input.room_count as number) < 1 || (input.room_count as number) > 30
      || !Number.isSafeInteger(input.floor_number) || (input.floor_number as number) < 0 || (input.floor_number as number) > 200
      || !Number.isSafeInteger(input.building_floors) || (input.building_floors as number) < 1
      || (input.building_floors as number) > 200 || (input.floor_number as number) > (input.building_floors as number)
      || !Number.isSafeInteger(input.price_amount_centimes) || (input.price_amount_centimes as number) <= 0
      || input.card_price_amount_centimes !== input.price_amount_centimes
      || input.card_price_kind !== "sale_total"
      || (input.card_price_unit !== undefined && input.card_price_unit !== null)) return {};
  if (input.bathroom_count !== undefined &&
      (!Number.isSafeInteger(input.bathroom_count) || (input.bathroom_count as number) < 0 || (input.bathroom_count as number) > 50)) return {};
  for (const key of ["has_elevator", "has_balcony", "has_parking", "is_negotiable"]) {
    if (input[key] !== undefined && typeof input[key] !== "boolean") return {};
  }
  const output: Record<string, unknown> = {
    area_m2: input.area_m2,
    room_count: input.room_count,
    floor_number: input.floor_number,
    building_floors: input.building_floors,
    price_amount_centimes: input.price_amount_centimes,
    card_price_amount_centimes: input.card_price_amount_centimes,
    card_price_kind: input.card_price_kind,
    card_price_unit: null,
  };
  if (input.bathroom_count !== undefined) output.bathroom_count = input.bathroom_count;
  for (const key of ["has_elevator", "has_balcony", "has_parking", "is_negotiable"]) {
    if (input[key] !== undefined) output[key] = input[key];
  }
  for (const key of [
    "heating_cooling", "condition_status", "ownership_document_status",
    "survey_status", "building_permit_status",
  ]) {
    const item = input[key];
    if (item === undefined || item === null) continue;
    if (typeof item !== "string" || !item.trim() || item.trim().length > 500) return {};
    output[key] = item.trim();
  }
  return output;
}

function safePublicFeatures(categorySlug: string, value: unknown): Record<string, unknown> {
  if (categorySlug === "urban-land") return safeUrbanLandPublicFeatures(value);
  if (categorySlug === "agricultural-land") return safeAgriculturalLandPublicFeatures(value);
  if (categorySlug === "apartments-for-sale") return safeApartmentPublicFeatures(value);
  return {};
}

function safeSummary(row: PublicListingSummary): PublicListingSummary {
  // Explicit projection: never forward unexpected columns from a query result.
  return {
    listing_number: row.listing_number,
    title: row.title,
    description: row.description,
    category_slug: row.category_slug,
    category_name: row.category_name,
    group_name: row.group_name,
    first_published_at: row.first_published_at,
    last_published_at: row.last_published_at,
    expires_at: row.expires_at,
    wilaya_code: row.wilaya_code,
    commune_code: row.commune_code,
    locality: row.locality,
    public_features: safePublicFeatures(row.category_slug, row.public_features),
  };
}

/**
 * Creates the public read repository around an injected query port.
 * Tests inject a fake query port; production wiring is intentionally separate.
 */
export function createPublicListingsRepository(
  database: PublicListingsQuery,
): PublicListingsRepository {
  return {
    async list(filters = {}) {
      const validated = validateFilters(filters);
      await assertPublicDatabaseRole(database);
      const result = await database.query<PublicListingSummary>(
        PUBLIC_LISTING_PAGE_SQL,
        [
          validated.categorySlug,
          validated.wilayaCode,
          validated.communeCode,
          validated.limit,
          validated.offset,
        ],
      );
      return { items: result.rows.map(safeSummary), limit: validated.limit, offset: validated.offset };
    },

    async count(filters = {}) {
      const validated = validateFilters({ ...filters, limit: DEFAULT_LIMIT, offset: 0 });
      await assertPublicDatabaseRole(database);
      const result = await database.query<{ total: string | number }>(
        PUBLIC_LISTINGS_COUNT_SQL,
        [validated.categorySlug, validated.wilayaCode, validated.communeCode],
      );
      return result.rows[0]?.total ?? 0;
    },

    async detail(listingNumber) {
      const safeListingNumber = validateListingNumber(listingNumber);
      await assertPublicDatabaseRole(database);
      const result = await database.query<PublicListingSummary>(
        PUBLIC_LISTING_DETAIL_SQL,
        [safeListingNumber],
      );
      return result.rows[0] ? safeSummary(result.rows[0]) : null;
    },

    async images(listingNumber) {
      const safeListingNumber = validateListingNumber(listingNumber);
      await assertPublicDatabaseRole(database);
      const result = await database.query<PublicListingImage>(
        PUBLIC_LISTING_IMAGES_SQL,
        [safeListingNumber],
      );
      return result.rows.map((row) => ({
        image_id: row.image_id,
        mime_type: row.mime_type,
        file_size_bytes: row.file_size_bytes,
        is_primary: row.is_primary,
        display_order: row.display_order,
      }));
    },
  };
}

export const PUBLIC_LISTING_LIMITS = {
  defaultLimit: DEFAULT_LIMIT,
  maxLimit: MAX_LIMIT,
  maxOffset: MAX_OFFSET,
} as const;
