import "server-only";

import { getPublicListingsRepository } from "../../../../lib/db/public-listings";
import { createPublicListingsGetHandler } from "../../../../lib/api/public-listings-route-core";

export const dynamic = "force-dynamic";

export const GET = createPublicListingsGetHandler(
  getPublicListingsRepository,
);
