import "server-only";

import {
  GetObjectCommand,
  type GetObjectCommandOutput,
} from "@aws-sdk/client-s3";
import type {
  R2GetObjectBody,
  R2GetObjectInput,
  R2GetObjectOutput,
  R2GetObjectSender,
} from "./cloudflare-r2-private-image-storage.js";

type SendGetObjectCommand = (
  command: GetObjectCommand,
  options: { abortSignal: AbortSignal },
) => Promise<GetObjectCommandOutput>;

/** Binds the adapter seam to exactly one bucket and endpoint, and GetObject only. */
export function createCloudflareR2GetObjectSender(
  send: SendGetObjectCommand,
  fixedEndpoint: string,
  fixedBucket: string,
): R2GetObjectSender {
  return async (input: R2GetObjectInput): Promise<R2GetObjectOutput> => {
    if (input.endpoint !== fixedEndpoint || input.Bucket !== fixedBucket) {
      throw new Error("Private image storage request is outside the configured target.");
    }

    const output = await send(
      new GetObjectCommand({ Bucket: fixedBucket, Key: input.Key }),
      { abortSignal: input.signal },
    );
    const body = output.Body;
    if (
      !body ||
      typeof body !== "object" ||
      !(Symbol.asyncIterator in body) ||
      typeof body[Symbol.asyncIterator] !== "function"
    ) {
      throw new Error("Private image object response is invalid.");
    }

    return {
      Body: body as unknown as R2GetObjectBody,
      ContentLength: output.ContentLength,
    };
  };
}
