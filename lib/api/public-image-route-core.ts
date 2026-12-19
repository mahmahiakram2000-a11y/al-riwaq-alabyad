import {
  validatePublicImageRouteParameters,
  type ResolvedPublicImage,
} from "../db/public-image-resolution";
import type { PrivateImageStorage } from "../storage/private-image-storage";

const MAX_IMAGE_BYTES = 15 * 1024 * 1024;
const MAX_CONCURRENT_STORAGE_READS = 8;

export interface PublicImageResolver {
  (listingNumber: string, imageId: string): Promise<ResolvedPublicImage | null>;
}

function responseError(
  status: number,
  code: string,
  extraHeaders: HeadersInit = {},
): Response {
  return Response.json({ error: code }, {
    status,
    headers: {
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      ...extraHeaders,
    },
  });
}

function hasExpectedSignature(bytes: Uint8Array, mime: string): boolean {
  if (mime === "image/jpeg") {
    return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  }
  if (mime === "image/png") {
    const signature = [137, 80, 78, 71, 13, 10, 26, 10];
    return bytes.length >= 8 && signature.every((value, index) => bytes[index] === value);
  }
  if (mime === "image/webp") {
    return bytes.length >= 12 &&
      String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" &&
      String.fromCharCode(...bytes.slice(8, 12)) === "WEBP";
  }
  return false;
}

/**
 * Testable delivery handler. The resolver must authorize the exact listing /
 * image pair before storage is touched. Storage paths remain inside this
 * closure and are never copied into a response, header, or diagnostic.
 *
 * The per-handler semaphore bounds concurrent object reads in each server
 * process. An edge-level rate limit is still required for global protection.
 */
export function createPublicImageGetHandler(
  resolve: PublicImageResolver,
  storage: PrivateImageStorage,
): (listingNumber: string, imageId: string, signal?: AbortSignal) => Promise<Response> {
  let activeStorageReads = 0;

  return async (listingNumber, imageId, signal) => {
    if (signal?.aborted) return responseError(499, "image_request_cancelled");

    let params: { listingNumber: string; imageId: string };
    try {
      params = validatePublicImageRouteParameters(listingNumber, imageId);
    } catch {
      return responseError(400, "invalid_image_request");
    }

    let authorized: ResolvedPublicImage | null;
    try {
      // pg's current query path is bounded by the pool's 10s statement_timeout.
      // The driver query is not actively cancelled; check again immediately
      // after it settles so an abandoned request never proceeds to object storage.
      authorized = await resolve(params.listingNumber, params.imageId);
    } catch {
      return responseError(503, "image_service_unavailable");
    }
    if (signal?.aborted) return responseError(499, "image_request_cancelled");
    if (!authorized) return responseError(404, "image_not_found");

    const declaredSize = Number(authorized.file_size_bytes);
    if (!Number.isSafeInteger(declaredSize) || declaredSize <= 0 || declaredSize > MAX_IMAGE_BYTES) {
      return responseError(502, "image_unavailable");
    }

    if (activeStorageReads >= MAX_CONCURRENT_STORAGE_READS) {
      return responseError(503, "image_service_busy", { "Retry-After": "2" });
    }

    activeStorageReads += 1;
    try {
      const bytes = await storage.readPrivateObject(
        authorized.storage_path,
        MAX_IMAGE_BYTES,
        signal,
      );
      if (signal?.aborted) return responseError(499, "image_request_cancelled");
      if (
        !(bytes instanceof Uint8Array) ||
        bytes.byteLength !== declaredSize ||
        bytes.byteLength > MAX_IMAGE_BYTES ||
        !hasExpectedSignature(bytes, authorized.mime_type)
      ) {
        return responseError(502, "image_unavailable");
      }

      // Copy into an exact ArrayBuffer so the response cannot expose a larger
      // backing buffer or unrelated bytes from a pooled Uint8Array.
      const body = new ArrayBuffer(bytes.byteLength);
      new Uint8Array(body).set(bytes);
      return new Response(body, {
        status: 200,
        headers: {
          "Content-Type": authorized.mime_type,
          "Content-Length": String(bytes.byteLength),
          "Content-Disposition": "inline",
          "Cache-Control": "private, no-store",
          "X-Content-Type-Options": "nosniff",
        },
      });
    } catch {
      return signal?.aborted
        ? responseError(499, "image_request_cancelled")
        : responseError(502, "image_unavailable");
    } finally {
      activeStorageReads -= 1;
    }
  };
}
