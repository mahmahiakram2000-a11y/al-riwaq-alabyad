export interface PublicListingFilters {
  category?: string | null;
  wilaya?: string | null;
  commune?: string | null;
  limit?: number;
  offset?: number;
}

export interface PublicUrbanLandFeatures {
  area_m2: number;
  frontage_m: number;
  price_amount_centimes: number;
  card_price_amount_centimes: number;
  card_price_kind: "sale_total";
  card_price_unit: null;
  is_negotiable?: boolean;
  ownership_document_status?: string;
  survey_status?: string;
  permit_status?: string;
  water_connection?: string;
  electricity_connection?: string;
  gas_connection?: string;
  sewer_connection?: string;
}

export interface PublicAgriculturalLandFeatures {
  area_m2?: number;
  land_use_description?: string;
  water_source?: string;
  ownership_document_status?: string;
  survey_status?: string;
  price_amount_centimes: number;
  card_price_amount_centimes: number;
  card_price_kind: "sale_total";
  card_price_unit: null;
  is_negotiable?: boolean;
}

export interface PublicApartmentFeatures {
  area_m2: number;
  room_count: number;
  floor_number: number;
  building_floors: number;
  bathroom_count?: number;
  has_elevator?: boolean;
  has_balcony?: boolean;
  has_parking?: boolean;
  heating_cooling?: string;
  condition_status?: string;
  ownership_document_status?: string;
  survey_status?: string;
  building_permit_status?: string;
  price_amount_centimes: number;
  card_price_amount_centimes: number;
  card_price_kind: "sale_total";
  card_price_unit: null;
  is_negotiable?: boolean;
}

export type PublicListingFeatures =
  | Partial<PublicUrbanLandFeatures>
  | Partial<PublicAgriculturalLandFeatures>
  | Partial<PublicApartmentFeatures>;

export interface PublicListing {
  listing_number: string;
  title: string;
  description: string | null;
  category_slug: string;
  category_name: string;
  group_name: string;
  first_published_at: string | null;
  last_published_at: string | null;
  expires_at: string | null;
  wilaya_code: string | null;
  commune_code: string | null;
  locality: string | null;
  public_features: PublicListingFeatures;
}

export interface PublicListingsPagination {
  limit: number;
  offset: number;
  total: number;
  hasMore: boolean;
}

export interface PublicListingsResult {
  data: PublicListing[];
  pagination: PublicListingsPagination;
}

export class PublicListingsApiError extends Error {
  constructor(message = "تعذر تحميل العروض العقارية حالياً.") {
    super(message);
    this.name = "PublicListingsApiError";
  }
}

function nullableString(value: unknown): value is string | null {
  return value === null || typeof value === "string";
}

function isPublicUrbanLandFeatures(value: unknown): value is PublicListing["public_features"] {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const item = value as Record<string, unknown>;
  const allowed = new Set([
    "area_m2", "frontage_m", "price_amount_centimes", "card_price_amount_centimes",
    "card_price_kind", "card_price_unit", "is_negotiable", "ownership_document_status",
    "survey_status", "permit_status", "water_connection", "electricity_connection",
    "gas_connection", "sewer_connection",
  ]);
  if (Object.keys(item).some((key) => !allowed.has(key))) return false;
  if (Object.keys(item).length === 0) return true;
  if (typeof item.area_m2 !== "number" || !Number.isFinite(item.area_m2) || item.area_m2 <= 0
      || typeof item.frontage_m !== "number" || !Number.isFinite(item.frontage_m) || item.frontage_m <= 0
      || !Number.isSafeInteger(item.price_amount_centimes) || (item.price_amount_centimes as number) <= 0
      || item.card_price_amount_centimes !== item.price_amount_centimes
      || item.card_price_kind !== "sale_total"
      || (item.card_price_unit !== undefined && item.card_price_unit !== null)) return false;
  if (item.is_negotiable !== undefined && typeof item.is_negotiable !== "boolean") return false;
  for (const key of [
    "ownership_document_status", "survey_status", "permit_status",
    "water_connection", "electricity_connection", "gas_connection", "sewer_connection",
  ]) {
    if (item[key] !== undefined && (typeof item[key] !== "string" || !(item[key] as string).trim() || (item[key] as string).length > 500)) return false;
  }
  return true;
}

function isPublicAgriculturalLandFeatures(value: unknown): value is PublicListingFeatures {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const item = value as Record<string, unknown>;
  const allowed = new Set([
    "area_m2", "land_use_description", "water_source", "ownership_document_status",
    "survey_status", "price_amount_centimes", "card_price_amount_centimes",
    "card_price_kind", "card_price_unit", "is_negotiable",
  ]);
  if (Object.keys(item).some((key) => !allowed.has(key))) return false;
  if (Object.keys(item).length === 0) return true;
  if (!Number.isSafeInteger(item.price_amount_centimes)
      || (item.price_amount_centimes as number) <= 0
      || item.card_price_amount_centimes !== item.price_amount_centimes
      || item.card_price_kind !== "sale_total"
      || (item.card_price_unit !== undefined && item.card_price_unit !== null)) return false;
  if (item.area_m2 !== undefined &&
      (typeof item.area_m2 !== "number" || !Number.isFinite(item.area_m2) || item.area_m2 <= 0)) return false;
  if (item.is_negotiable !== undefined && typeof item.is_negotiable !== "boolean") return false;
  for (const key of ["land_use_description", "water_source"]) {
    if (item[key] !== undefined &&
        (typeof item[key] !== "string" || !(item[key] as string).trim() || (item[key] as string).length > 2000)) return false;
  }
  for (const key of ["ownership_document_status", "survey_status"]) {
    if (item[key] !== undefined &&
        (typeof item[key] !== "string" || !(item[key] as string).trim() || (item[key] as string).length > 500)) return false;
  }
  return true;
}

function isPublicApartmentFeatures(value: unknown): value is PublicListingFeatures {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const item = value as Record<string, unknown>;
  const allowed = new Set([
    "area_m2", "room_count", "floor_number", "building_floors", "bathroom_count",
    "has_elevator", "has_balcony", "has_parking", "heating_cooling", "condition_status",
    "ownership_document_status", "survey_status", "building_permit_status",
    "price_amount_centimes", "card_price_amount_centimes", "card_price_kind",
    "card_price_unit", "is_negotiable",
  ]);
  if (Object.keys(item).some((key) => !allowed.has(key))) return false;
  if (!Number.isFinite(item.area_m2) || typeof item.area_m2 !== "number" || item.area_m2 <= 0
      || !Number.isSafeInteger(item.room_count) || (item.room_count as number) < 1 || (item.room_count as number) > 30
      || !Number.isSafeInteger(item.floor_number) || (item.floor_number as number) < 0 || (item.floor_number as number) > 200
      || !Number.isSafeInteger(item.building_floors) || (item.building_floors as number) < 1
      || (item.building_floors as number) > 200 || (item.floor_number as number) > (item.building_floors as number)
      || !Number.isSafeInteger(item.price_amount_centimes) || (item.price_amount_centimes as number) <= 0
      || item.card_price_amount_centimes !== item.price_amount_centimes
      || item.card_price_kind !== "sale_total"
      || (item.card_price_unit !== undefined && item.card_price_unit !== null)) return false;
  if (item.bathroom_count !== undefined &&
      (!Number.isSafeInteger(item.bathroom_count) || (item.bathroom_count as number) < 0 || (item.bathroom_count as number) > 50)) return false;
  for (const key of ["has_elevator", "has_balcony", "has_parking", "is_negotiable"]) {
    if (item[key] !== undefined && typeof item[key] !== "boolean") return false;
  }
  for (const key of [
    "heating_cooling", "condition_status", "ownership_document_status",
    "survey_status", "building_permit_status",
  ]) {
    if (item[key] !== undefined &&
        (typeof item[key] !== "string" || !(item[key] as string).trim() || (item[key] as string).length > 500)) return false;
  }
  return true;
}

function isEmptyPublicFeatures(value: unknown): value is PublicListingFeatures {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    && Object.keys(value).length === 0;
}

function isPublicListing(value: unknown): value is PublicListing {
  if (typeof value !== "object" || value === null) return false;
  const item = value as Record<string, unknown>;
  return (
    typeof item.listing_number === "string" &&
    /^[A-Z]{2}-[0-9]{5}$/.test(item.listing_number) &&
    typeof item.title === "string" &&
    nullableString(item.description) &&
    typeof item.category_slug === "string" &&
    typeof item.category_name === "string" &&
    typeof item.group_name === "string" &&
    nullableString(item.first_published_at) &&
    nullableString(item.last_published_at) &&
    nullableString(item.expires_at) &&
    nullableString(item.wilaya_code) &&
    nullableString(item.commune_code) &&
    nullableString(item.locality) &&
    (item.category_slug === "urban-land"
      ? isPublicUrbanLandFeatures(item.public_features)
      : item.category_slug === "agricultural-land"
        ? isPublicAgriculturalLandFeatures(item.public_features)
        : item.category_slug === "apartments-for-sale"
          ? isPublicApartmentFeatures(item.public_features)
          : isEmptyPublicFeatures(item.public_features))
  );
}

function projectListing(item: PublicListing): PublicListing {
  // Keep the client contract allowlisted even if the server adds private fields later.
  return {
    listing_number: item.listing_number,
    title: item.title,
    description: item.description,
    category_slug: item.category_slug,
    category_name: item.category_name,
    group_name: item.group_name,
    first_published_at: item.first_published_at,
    last_published_at: item.last_published_at,
    expires_at: item.expires_at,
    wilaya_code: item.wilaya_code,
    commune_code: item.commune_code,
    locality: item.locality,
    public_features: item.public_features,
  };
}

export function buildPublicListingsUrl(filters: PublicListingFilters = {}): string {
  const params = new URLSearchParams();
  if (filters.category) params.set("category", filters.category);
  if (filters.wilaya) params.set("wilaya", filters.wilaya);
  if (filters.commune) {
    if (!filters.wilaya) {
      throw new TypeError("A commune filter requires a wilaya filter.");
    }
    params.set("commune", filters.commune);
  }
  if (filters.limit !== undefined) params.set("limit", String(filters.limit));
  if (filters.offset !== undefined) params.set("offset", String(filters.offset));
  const query = params.toString();
  return query ? `/api/public/listings?${query}` : "/api/public/listings";
}

export function parsePublicListingsResult(payload: unknown): PublicListingsResult {
  if (typeof payload !== "object" || payload === null) {
    throw new PublicListingsApiError();
  }
  const body = payload as Record<string, unknown>;
  if (!Array.isArray(body.data) || !body.data.every(isPublicListing)) {
    throw new PublicListingsApiError();
  }
  if (typeof body.pagination !== "object" || body.pagination === null) {
    throw new PublicListingsApiError();
  }
  const pagination = body.pagination as Record<string, unknown>;
  const total = typeof pagination.total === "string"
    ? Number(pagination.total)
    : pagination.total;
  if (
    !Number.isSafeInteger(pagination.limit) ||
    !Number.isSafeInteger(pagination.offset) ||
    !Number.isSafeInteger(total) ||
    (total as number) < 0 ||
    typeof pagination.hasMore !== "boolean"
  ) {
    throw new PublicListingsApiError();
  }

  return {
    data: body.data.map((item) => projectListing(item)),
    pagination: {
      limit: pagination.limit as number,
      offset: pagination.offset as number,
      total: total as number,
      hasMore: pagination.hasMore,
    },
  };
}

export async function fetchPublicListings(
  filters: PublicListingFilters = {},
  fetcher: typeof fetch = fetch,
): Promise<PublicListingsResult> {
  let response: Response;
  try {
    response = await fetcher(buildPublicListingsUrl(filters), {
      method: "GET",
      cache: "no-store",
      headers: { Accept: "application/json" },
    });
  } catch {
    throw new PublicListingsApiError();
  }
  if (!response.ok) throw new PublicListingsApiError();
  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new PublicListingsApiError();
  }
  return parsePublicListingsResult(payload);
}
