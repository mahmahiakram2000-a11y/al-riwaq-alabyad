import "server-only";

import { getPublicDatabasePool } from "./pool";
import { fetchPublicPricing } from "./public-pricing-core";

/** Server-side entry point for public prices and publication duration choices. */
export async function getPublicPricing() {
  return fetchPublicPricing(getPublicDatabasePool());
}
