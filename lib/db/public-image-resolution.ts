import "server-only";

import type { QueryResultRow } from "pg";

import type { QueryResultRow } from "pg";

export interface PublicImageResolutionQuery {
  query<T extends QueryResultRow = QueryResultRow>(
    text: string,
    values?: readonly unknown[],
  ): Promise<{ rows: T[] }>;
}

export interface ResolvedPublicImage extends QueryResultRow {
  /** Internal only. Never serialize, log, or return this value to a browser. */
  storage_path: string;
  mime_type: "image/jpeg" | "image/png" | "image/webp";
  file_size_bytes: string | number;
}

const ROLE_SQL = "SELECT current_user AS role";
const RESOLVE_SQL = `
  SELECT storage_path, mime_type, file_size_bytes
  FROM app_api.resolve_public_listing_image($1::varchar, $2::uuid)
`;

export function validatePublicImageRouteParameters(
  listingNumber: string,
  imageId: string,
): { listingNumber: string; imageId: string } {
  if (!/^[A-Z]{2}-[0-9]{5}$/.test(listingNumber)) {
    throw new TypeError("Invalid listing number.");
  }
  const normalizedImageId = imageId.toLowerCase();
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(normalizedImageId)) {
    throw new TypeError("Invalid image identifier.");
  }
  return { listingNumber, imageId: normalizedImageId };
}

/**
 * Resolves a currently eligible image using the dedicated SQL authorization
 * function. The returned storage path is strictly server-internal.
 */
export async function resolvePublicImage(
  database: PublicImageResolutionQuery,
  listingNumber: string,
  imageId: string,
): Promise<ResolvedPublicImage | null> {
  const params = validatePublicImageRouteParameters(listingNumber, imageId);
  const identity = await database.query<{ role: string }>(ROLE_SQL);
  if (identity.rows[0]?.role !== "riwaq_app_public") {
    throw new Error("Public image resolution requires the riwaq_app_public role.");
  }
  const result = await database.query<ResolvedPublicImage>(RESOLVE_SQL, [
    params.listingNumber,
    params.imageId,
  ]);
  const row = result.rows[0];
  if (!row) return null;

  const size = typeof row.file_size_bytes === "string"
    ? Number(row.file_size_bytes)
    : row.file_size_bytes;
  if (
    typeof row.storage_path !== "string" || row.storage_path.length === 0 ||
    !["image/jpeg", "image/png", "image/webp"].includes(row.mime_type) ||
    !Number.isSafeInteger(size) || size <= 0 || size > 15 * 1024 * 1024
  ) {
    throw new Error("Database returned invalid public image metadata.");
  }
  return { storage_path: row.storage_path, mime_type: row.mime_type, file_size_bytes: size };
}

export const PUBLIC_IMAGE_RESOLUTION_SQL = RESOLVE_SQL;
