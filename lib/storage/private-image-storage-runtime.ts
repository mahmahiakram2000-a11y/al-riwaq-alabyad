import "server-only";

import { S3Client } from "@aws-sdk/client-s3";
import type { PrivateImageStorage } from "./private-image-storage.js";
import { createCloudflareR2PrivateImageStorage } from "./cloudflare-r2-private-image-storage.js";
import { createCloudflareR2GetObjectSender } from "./cloudflare-r2-client.js";
import { readCloudflareR2RuntimeConfig } from "./cloudflare-r2-runtime-config.js";
import { unconfiguredPrivateImageStorage } from "./private-image-storage.js";

let cachedStorage: PrivateImageStorage | undefined;

/**
 * Lazily composes the private R2 reader. With no R2 environment variables,
 * storage remains deliberately unavailable. Partial configuration fails closed.
 */
export function getPrivateImageStorage(): PrivateImageStorage {
  if (cachedStorage) return cachedStorage;

  const config = readCloudflareR2RuntimeConfig({
    R2_ACCOUNT_ID: process.env.R2_ACCOUNT_ID,
    R2_PRIVATE_BUCKET: process.env.R2_PRIVATE_BUCKET,
    R2_ACCESS_KEY_ID: process.env.R2_ACCESS_KEY_ID,
    R2_SECRET_ACCESS_KEY: process.env.R2_SECRET_ACCESS_KEY,
  });
  if (!config) {
    cachedStorage = unconfiguredPrivateImageStorage;
    return cachedStorage;
  }

  const endpoint = `https://${config.accountId}.r2.cloudflarestorage.com`;
  const client = new S3Client({
    region: "auto",
    endpoint,
    forcePathStyle: true,
    maxAttempts: 2,
    credentials: {
      accessKeyId: config.accessKeyId,
      secretAccessKey: config.secretAccessKey,
    },
  });
  const sender = createCloudflareR2GetObjectSender(
    (command, options) => client.send(command, options),
    endpoint,
    config.bucket,
  );
  cachedStorage = createCloudflareR2PrivateImageStorage(
    { accountId: config.accountId, bucket: config.bucket },
    sender,
  );
  return cachedStorage;
}
