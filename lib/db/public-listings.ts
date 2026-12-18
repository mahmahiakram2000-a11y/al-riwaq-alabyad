import "server-only";

import { getPublicDatabasePool } from "./pool";
import {
  createPublicListingsRepository,
  type PublicListingsRepository,
} from "./public-listings-core";

/**
 * Server-only production adapter for public listing reads.
 *
 * This module does not open a connection at import time. The existing
 * read-only pool is obtained only when a repository method is invoked.
 * Unit tests exercise the core repository with an injected fake query port.
 */
export function getPublicListingsRepository(): PublicListingsRepository {
  return createPublicListingsRepository(getPublicDatabasePool());
}
