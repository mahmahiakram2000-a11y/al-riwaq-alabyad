import "server-only";

import { getPublicDatabasePool } from "./pool";
import {
  fetchPublicListingDetail,
  fetchPublicListingImages,
  fetchPublicListingPage,
  type PublicListingFilters,
} from "./public-listings-core";

/** Server-side read entry points; never import from a Client Component. */
export async function getPublicListingPage(filters: PublicListingFilters = {}) {
  return fetchPublicListingPage(getPublicDatabasePool(), filters);
}

export async function getPublicListingDetail(listingNumber: string) {
  return fetchPublicListingDetail(getPublicDatabasePool(), listingNumber);
}

export async function getPublicListingImages(listingNumber: string) {
  return fetchPublicListingImages(getPublicDatabasePool(), listingNumber);
}
