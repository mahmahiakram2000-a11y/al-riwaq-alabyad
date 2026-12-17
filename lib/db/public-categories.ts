import "server-only";

import { getPublicDatabasePool } from "./pool";
import { fetchPublicCategories } from "./public-categories-core";

/** Server-side entry point for the public category catalogue. */
export async function getPublicCategories() {
  return fetchPublicCategories(getPublicDatabasePool());
}
