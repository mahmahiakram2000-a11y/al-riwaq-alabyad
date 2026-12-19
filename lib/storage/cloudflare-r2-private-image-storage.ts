import type { PrivateImageStorage } from "./private-image-storage";

const HARD_MAXIMUM_BYTES = 15 * 1024 * 1024;
const DEFAULT_TIMEOUT_MS = 10_000;
const MAX_OBJECT_KEY_BYTES = 1_024;

export interface CloudflareR2PrivateImageStorageConfig {
  accountId: string;
  bucket: string;
}

export interface R2GetObjectInput {
  endpoint: string;
  Bucket: string;
  Key: string;
  signal: AbortSignal;
}

export interface R2GetObjectBody extends AsyncIterable<Uint8Array> {
  destroy?: (error?: Error) => unknown;
}

export interface R2GetObjectOutput {
  Body?: R2GetObjectBody;
  ContentLength?: number;
}

/**
 * A narrow seam around S3 GetObject. The production composition layer will
 * bind this to AWS SDK v3; tests inject an in-memory implementation.
 */
export type R2GetObjectSender = (
  input: R2GetObjectInput,
) => Promise<R2GetObjectOutput>;

function validateConfig(config: CloudflareR2PrivateImageStorageConfig): void {
  if (!/^[a-f0-9]{32}$/i.test(config.accountId)) {
    throw new Error("Invalid private image storage configuration.");
  }
  if (
    config.bucket.length < 3 ||
    config.bucket.length > 63 ||
    !/^[a-z0-9](?:[a-z0-9.-]*[a-z0-9])$/.test(config.bucket) ||
    config.bucket.includes("..") ||
    /^\d{1,3}(?:\.\d{1,3}){3}$/.test(config.bucket)
  ) {
    throw new Error("Invalid private image storage configuration.");
  }
}

function validateObjectKey(storagePath: string): void {
  const segments = storagePath.split("/");
  const byteLength = new TextEncoder().encode(storagePath).byteLength;
  if (
    storagePath.length === 0 ||
    storagePath.startsWith("/") ||
    storagePath.includes("\\") ||
    /[\u0000-\u001f\u007f]/.test(storagePath) ||
    byteLength > MAX_OBJECT_KEY_BYTES ||
    segments.some((segment) => segment.length === 0 || segment === "." || segment === "..")
  ) {
    throw new Error("Invalid private image object key.");
  }
}

function destroyBody(body: R2GetObjectBody): void {
  try {
    body.destroy?.();
  } catch {
    // Cleanup must not replace the original bounded-read failure.
  }
}

async function collectBoundedBody(
  body: R2GetObjectBody,
  maximumBytes: number,
  declaredLength: number | undefined,
  signal: AbortSignal,
): Promise<Uint8Array> {
  const chunks: Uint8Array[] = [];
  let total = 0;
  const abortBody = () => destroyBody(body);
  signal.addEventListener("abort", abortBody, { once: true });
  try {
    if (signal.aborted) throw new Error("Object read aborted.");
    for await (const chunk of body) {
      if (signal.aborted || !(chunk instanceof Uint8Array)) {
        throw new Error("Invalid object stream.");
      }
      total += chunk.byteLength;
      if (total > maximumBytes) {
        throw new Error("Object exceeds the permitted size.");
      }
      chunks.push(chunk);
    }
    if (signal.aborted || total === 0 ||
      (declaredLength !== undefined && total !== declaredLength)) {
      throw new Error("Incomplete object stream.");
    }
    const result = new Uint8Array(total);
    let offset = 0;
    for (const chunk of chunks) {
      result.set(chunk, offset);
      offset += chunk.byteLength;
    }
    return result;
  } catch {
    destroyBody(body);
    throw new Error("Private image object read failed.");
  } finally {
    signal.removeEventListener("abort", abortBody);
  }
}

/**
 * Private, bounded R2 object reader. The sender must use the supplied fixed
 * endpoint and a client configured with server-only credentials.
 */
export function createCloudflareR2PrivateImageStorage(
  config: CloudflareR2PrivateImageStorageConfig,
  sendGetObject: R2GetObjectSender,
  timeoutMs = DEFAULT_TIMEOUT_MS,
): PrivateImageStorage {
  validateConfig(config);
  if (!Number.isSafeInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 60_000) {
    throw new Error("Invalid private image storage configuration.");
  }

  const bucket = config.bucket;
  const endpoint = `https://${config.accountId}.r2.cloudflarestorage.com`;

  return {
    async readPrivateObject(storagePath, maximumBytes, requestSignal): Promise<Uint8Array> {
      if (
        !Number.isSafeInteger(maximumBytes) ||
        maximumBytes < 1 ||
        maximumBytes > HARD_MAXIMUM_BYTES
      ) {
        throw new Error("Invalid private image read limit.");
      }
      validateObjectKey(storagePath);
      if (requestSignal?.aborted) {
        throw new Error("Private image object read failed.");
      }

      const timeoutSignal = AbortSignal.timeout(timeoutMs);
      const signal = requestSignal
        ? AbortSignal.any([timeoutSignal, requestSignal])
        : timeoutSignal;
      let object: R2GetObjectOutput;
      try {
        object = await sendGetObject({
          endpoint,
          Bucket: bucket,
          Key: storagePath,
          signal,
        });
      } catch {
        throw new Error("Private image object read failed.");
      }

      if (
        object.ContentLength !== undefined &&
        (!Number.isSafeInteger(object.ContentLength) ||
          object.ContentLength < 0 ||
          object.ContentLength > maximumBytes)
      ) {
        if (object.Body) destroyBody(object.Body);
        throw new Error("Private image object read failed.");
      }
      if (!object.Body) {
        throw new Error("Private image object read failed.");
      }

      return collectBoundedBody(object.Body, maximumBytes, object.ContentLength, signal);
    },
  };
}
