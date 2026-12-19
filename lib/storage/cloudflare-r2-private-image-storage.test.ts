import assert from "node:assert/strict";
import test from "node:test";
import {
  createCloudflareR2PrivateImageStorage,
  type R2GetObjectInput,
} from "./cloudflare-r2-private-image-storage.js";

const config = {
  accountId: "0123456789abcdef0123456789abcdef",
  bucket: "riwaq-private-images",
};
const validBytes = new Uint8Array([1, 2, 3, 4]);

function streamOf(chunks: Uint8Array[], onDestroy?: () => void) {
  return {
    async *[Symbol.asyncIterator]() {
      for (const chunk of chunks) yield chunk;
    },
    destroy() { onDestroy?.(); },
  };
}

test("reads the exact key from the fixed R2 endpoint and private bucket", async () => {
  let request: R2GetObjectInput | undefined;
  const storage = createCloudflareR2PrivateImageStorage(config, async (input) => {
    request = input;
    return { Body: streamOf([validBytes]), ContentLength: 4 };
  });
  assert.deepEqual(await storage.readPrivateObject("listings/abc/image.webp", 100), validBytes);
  assert.equal(request?.endpoint, "https://0123456789abcdef0123456789abcdef.r2.cloudflarestorage.com");
  assert.equal(request?.Bucket, config.bucket);
  assert.equal(request?.Key, "listings/abc/image.webp");
  assert.ok(request?.signal instanceof AbortSignal);
});

test("rejects malformed account and bucket configuration", () => {
  assert.throws(
    () => createCloudflareR2PrivateImageStorage({ ...config, accountId: "not-an-account" }, async () => ({})),
    /configuration/,
  );
  assert.throws(
    () => createCloudflareR2PrivateImageStorage({ ...config, bucket: "Bad_Bucket" }, async () => ({})),
    /configuration/,
  );
});

test("rejects unsafe object keys before contacting the provider", async () => {
  let calls = 0;
  const storage = createCloudflareR2PrivateImageStorage(config, async () => {
    calls++;
    return { Body: streamOf([validBytes]) };
  });
  for (const key of ["", "/leading", "a//b", "a/../b", "a/./b", "a\\b", "a\u0000b"]) {
    await assert.rejects(storage.readPrivateObject(key, 100));
  }
  assert.equal(calls, 0);
});

test("rejects invalid or over-limit byte bounds before provider access", async () => {
  let calls = 0;
  const storage = createCloudflareR2PrivateImageStorage(config, async () => {
    calls++;
    return { Body: streamOf([validBytes]) };
  });
  for (const limit of [0, -1, 1.5, Number.MAX_SAFE_INTEGER, 15 * 1024 * 1024 + 1]) {
    await assert.rejects(storage.readPrivateObject("listing/image.webp", limit));
  }
  assert.equal(calls, 0);
});

test("rejects a declared object larger than the limit and destroys its body", async () => {
  let destroyed = false;
  const storage = createCloudflareR2PrivateImageStorage(config, async () => ({
    Body: streamOf([validBytes], () => { destroyed = true; }),
    ContentLength: 101,
  }));
  await assert.rejects(storage.readPrivateObject("listing/image.webp", 100));
  assert.equal(destroyed, true);
});

test("stops and destroys a streamed body as soon as it exceeds the limit", async () => {
  let destroyed = false;
  let yielded = 0;
  const body = {
    async *[Symbol.asyncIterator]() {
      yielded++;
      yield new Uint8Array(60);
      yielded++;
      yield new Uint8Array(50);
      yielded++;
      yield new Uint8Array(1);
    },
    destroy() { destroyed = true; },
  };
  const storage = createCloudflareR2PrivateImageStorage(config, async () => ({ Body: body }));
  await assert.rejects(storage.readPrivateObject("listing/image.webp", 100));
  assert.equal(destroyed, true);
  assert.equal(yielded, 2);
});

test("rejects truncated bodies and missing response bodies", async () => {
  const truncated = createCloudflareR2PrivateImageStorage(config, async () => ({
    Body: streamOf([new Uint8Array([1, 2])]),
    ContentLength: 4,
  }));
  await assert.rejects(truncated.readPrivateObject("listing/image.webp", 100));

  const missing = createCloudflareR2PrivateImageStorage(config, async () => ({}));
  await assert.rejects(missing.readPrivateObject("listing/image.webp", 100));
});

test("sanitizes provider failures without exposing key or provider details", async () => {
  const storage = createCloudflareR2PrivateImageStorage(config, async () => {
    throw new Error("secret-value bucket-name listing/private/image.webp");
  });
  await assert.rejects(
    storage.readPrivateObject("listing/private/image.webp", 100),
    (error: Error) => {
      assert.equal(error.message.includes("secret-value"), false);
      assert.equal(error.message.includes("bucket-name"), false);
      assert.equal(error.message.includes("listing/private"), false);
      return error.message === "Private image object read failed.";
    },
  );
});

test("passes a caller abort signal to the R2 request and aborts the SDK operation", async () => {
  const controller = new AbortController();
  let received: AbortSignal | undefined;
  const storage = createCloudflareR2PrivateImageStorage(config, async (input) => {
    received = input.signal;
    return await new Promise((resolve, reject) => {
      input.signal.addEventListener("abort", () => reject(new Error("cancelled")), { once: true });
    });
  }, 10_000);

  const pending = storage.readPrivateObject("listing/image.webp", 100, controller.signal);
  await new Promise((resolve) => setImmediate(resolve));
  assert.ok(received);
  controller.abort();
  await assert.rejects(pending, /Private image object read failed/);
});

test("destroys an active response body when the caller aborts during streaming", async () => {
  const controller = new AbortController();
  let destroyed = false;
  let started!: () => void;
  const streamStarted = new Promise<void>((resolve) => { started = resolve; });
  const body = {
    async *[Symbol.asyncIterator]() {
      started();
      await new Promise<never>((_resolve, reject) => {
        controller.signal.addEventListener("abort", () => reject(new Error("cancelled")), { once: true });
      });
      yield validBytes;
    },
    destroy() { destroyed = true; },
  };
  const storage = createCloudflareR2PrivateImageStorage(config, async () => ({ Body: body }), 10_000);

  const pending = storage.readPrivateObject("listing/image.webp", 100, controller.signal);
  await streamStarted;
  controller.abort();
  await assert.rejects(pending, /Private image object read failed/);
  assert.equal(destroyed, true);
});

test("rejects an already-aborted request before contacting R2", async () => {
  const controller = new AbortController();
  controller.abort();
  let calls = 0;
  const storage = createCloudflareR2PrivateImageStorage(config, async () => {
    calls++;
    return { Body: streamOf([validBytes]) };
  });
  await assert.rejects(storage.readPrivateObject("listing/image.webp", 100, controller.signal));
  assert.equal(calls, 0);
});
