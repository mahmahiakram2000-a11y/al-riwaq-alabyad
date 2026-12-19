import "server-only";

import { getPublicDatabasePool } from "./pool.js";
import {
  resolvePublicImage,
  type PublicImageResolutionQuery,
  type ResolvedPublicImage,
} from "./public-image-resolution.js";

/**
 * Creates the narrow resolver used by the public image delivery route.
 * The database implementation is injectable for isolated tests; production
 * always supplies the server-only, least-privilege public database pool.
 */
export function createPublicImageResolver(database: PublicImageResolutionQuery) {
  return (listingNumber: string, imageId: string): Promise<ResolvedPublicImage | null> =>
    resolvePublicImage(database, listingNumber, imageId);
}

/** Production resolver. No pool or internal storage path is exported. */
export async function resolvePublicListingImage(
  listingNumber: string,
  imageId: string,
): Promise<ResolvedPublicImage | null> {
  return createPublicImageResolver(getPublicDatabasePool())(listingNumber, imageId);
}
