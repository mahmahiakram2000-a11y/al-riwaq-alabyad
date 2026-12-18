export interface PublicListingFilters {
  category?: string | null;
  wilaya?: string | null;
  commune?: string | null;
  limit?: number;
  offset?: number;
}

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
    nullableString(item.locality)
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
