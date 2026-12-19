import "server-only";

import { createPublicImageGetHandler } from "../../../../../../../lib/api/public-image-route-core";
import { resolvePublicListingImage } from "../../../../../../../lib/db/public-image-resolver";
import { getPrivateImageStorage } from "../../../../../../../lib/storage/private-image-storage-runtime";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const handlePublicImageGet = createPublicImageGetHandler(
  resolvePublicListingImage,
  {
    readPrivateObject(storagePath, maximumBytes, signal) {
      // R2 configuration and client creation remain lazy until an authorized
      // image is actually requested. Missing configuration fails closed.
      return getPrivateImageStorage().readPrivateObject(storagePath, maximumBytes, signal);
    },
  },
);

interface PublicImageRouteContext {
  params: Promise<{
    listingNumber: string;
    imageId: string;
  }>;
}

export async function GET(
  request: Request,
  context: PublicImageRouteContext,
): Promise<Response> {
  const { listingNumber, imageId } = await context.params;
  return handlePublicImageGet(listingNumber, imageId, request.signal);
}
