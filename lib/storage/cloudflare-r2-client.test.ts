import assert from "node:assert/strict";
import test from "node:test";
import { GetObjectCommand } from "@aws-sdk/client-s3";
import { createCloudflareR2GetObjectSender } from "./cloudflare-r2-client.js";

const endpoint = "https://0123456789abcdef0123456789abcdef.r2.cloudflarestorage.com";
const bucket = "riwaq-private-images";
const signal = new AbortController().signal;

test("sends only GetObject to the fixed private bucket and forwards abort signal", async () => {
  let command: GetObjectCommand | undefined;
  let options: { abortSignal?: AbortSignal } | undefined;
  const sender = createCloudflareR2GetObjectSender(async (nextCommand, nextOptions) => {
    command = nextCommand;
    options = nextOptions;
    return {
      Body: {
        async *[Symbol.asyncIterator]() { yield new Uint8Array([1, 2, 3]); },
      } as never,
      ContentLength: 3,
      $metadata: {},
    };
  }, endpoint, bucket);

  const result = await sender({ endpoint, Bucket: bucket, Key: "listing/image.webp", signal });
  assert.ok(command instanceof GetObjectCommand);
  assert.deepEqual(command.input, { Bucket: bucket, Key: "listing/image.webp" });
  assert.equal(options?.abortSignal, signal);
  assert.equal(result.ContentLength, 3);
});

test("refuses a different endpoint or bucket before sending", async () => {
  let calls = 0;
  const sender = createCloudflareR2GetObjectSender(async () => {
    calls++;
    return { $metadata: {} };
  }, endpoint, bucket);
  await assert.rejects(sender({ endpoint: "https://attacker.invalid", Bucket: bucket, Key: "a/b", signal }));
  await assert.rejects(sender({ endpoint, Bucket: "other-bucket", Key: "a/b", signal }));
  assert.equal(calls, 0);
});

test("rejects a response body that is not an async byte stream", async () => {
  const sender = createCloudflareR2GetObjectSender(async () => ({ Body: "not-a-stream" as never, $metadata: {} }), endpoint, bucket);
  await assert.rejects(sender({ endpoint, Bucket: bucket, Key: "a/b", signal }), /response is invalid/);
});
