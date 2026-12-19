import assert from "node:assert/strict";
import test from "node:test";
import { createPublicImageGetHandler } from "./public-image-route-core.js";

const listing = "LU-00001";
const image = "00000000-0000-4000-8000-000000000001";
const authorized = {
  storage_path: "private/internal/object.webp",
  mime_type: "image/webp" as const,
  file_size_bytes: 12,
};
const webp = new Uint8Array([82, 73, 70, 70, 0, 0, 0, 0, 87, 69, 66, 80]);

test("does not access storage when database authorization denies the image", async () => {
  let reads = 0;
  const handler = createPublicImageGetHandler(async () => null, {
    async readPrivateObject() { reads++; return webp; },
  });
  const response = await handler(listing, image);
  assert.equal(response.status, 404);
  assert.equal(reads, 0);
});

test("serves verified image bytes with restrictive headers after authorization", async () => {
  let requestedPath = "";
  const handler = createPublicImageGetHandler(async () => authorized, {
    async readPrivateObject(path, maximumBytes) {
      requestedPath = path;
      assert.equal(maximumBytes, 15 * 1024 * 1024);
      return webp;
    },
  });
  const response = await handler(listing, image);
  assert.equal(response.status, 200);
  assert.equal(requestedPath, authorized.storage_path);
  assert.equal(response.headers.get("Content-Type"), "image/webp");
  assert.equal(response.headers.get("X-Content-Type-Options"), "nosniff");
  assert.equal(response.headers.get("Cache-Control"), "private, no-store");
  assert.equal(response.headers.get("Content-Disposition"), "inline");
  assert.equal(response.headers.get("Location"), null);
  assert.equal(await response.text(), String.fromCharCode(...webp));
});

test("rejects malformed parameters before authorization or storage", async () => {
  let resolutions = 0;
  const handler = createPublicImageGetHandler(async () => { resolutions++; return authorized; }, {
    async readPrivateObject() { throw new Error("must not run"); },
  });
  const response = await handler("lu-00001", image);
  assert.equal(response.status, 400);
  assert.equal(resolutions, 0);
});

test("rejects invalid image bytes and mismatched lengths", async () => {
  const badSignature = createPublicImageGetHandler(async () => authorized, {
    async readPrivateObject() { return new Uint8Array(12); },
  });
  assert.equal((await badSignature(listing, image)).status, 502);

  const wrongLength = createPublicImageGetHandler(async () => authorized, {
    async readPrivateObject() { return new Uint8Array([1, 2]); },
  });
  assert.equal((await wrongLength(listing, image)).status, 502);
});

test("does not leak internal storage paths or provider errors", async () => {
  const denied = createPublicImageGetHandler(async () => authorized, {
    async readPrivateObject() { throw new Error("private/internal/object.webp provider-secret"); },
  });
  const response = await denied(listing, image);
  const body = await response.text();
  assert.equal(response.status, 502);
  assert.equal(body.includes("private/internal/object.webp"), false);
  assert.equal(body.includes("provider-secret"), false);
});

test("returns generic service failure when authorization backend is unavailable", async () => {
  const handler = createPublicImageGetHandler(async () => { throw new Error("database details"); }, {
    async readPrivateObject() { throw new Error("must not run"); },
  });
  const response = await handler(listing, image);
  assert.equal(response.status, 503);
  assert.equal((await response.text()).includes("database details"), false);
});

test("returns not found when the resolver denies an image, without storage access", async () => {
  let reads = 0;
  const handler = createPublicImageGetHandler(async () => null, {
    async readPrivateObject() { reads++; return webp; },
  });
  const response = await handler(listing, image);
  assert.equal(response.status, 404);
  assert.equal(reads, 0);
});

test("rejects declared image sizes above the route limit before reading storage", async () => {
  let reads = 0;
  const oversized = createPublicImageGetHandler(async () => ({
    ...authorized,
    file_size_bytes: 15 * 1024 * 1024 + 1,
  }), {
    async readPrivateObject() { reads++; return webp; },
  });
  const response = await oversized(listing, image);
  assert.equal(response.status, 502);
  assert.equal(reads, 0);
});

test("rejects empty image bodies and unsupported MIME types", async () => {
  const empty = createPublicImageGetHandler(async () => ({
    ...authorized,
    file_size_bytes: 0,
  }), {
    async readPrivateObject() { throw new Error("must not run"); },
  });
  assert.equal((await empty(listing, image)).status, 502);

  const unsupported = createPublicImageGetHandler(async () => ({
    ...authorized,
    mime_type: "image/gif" as never,
  }), {
    async readPrivateObject() { return webp; },
  });
  assert.equal((await unsupported(listing, image)).status, 502);
});

test("fails closed when private storage is unconfigured", async () => {
  const handler = createPublicImageGetHandler(async () => authorized, {
    async readPrivateObject() {
      throw new Error("Private image storage is not configured.");
    },
  });
  const response = await handler(listing, image);
  assert.equal(response.status, 502);
  const body = await response.text();
  assert.equal(body.includes("not configured"), false);
  assert.equal(body.includes(authorized.storage_path), false);
});

test("bounds concurrent private object reads per server process", async () => {
  let reads = 0;
  let release!: () => void;
  const gate = new Promise<void>((resolve) => { release = resolve; });
  const handler = createPublicImageGetHandler(async () => authorized, {
    async readPrivateObject() {
      reads += 1;
      await gate;
      return webp;
    },
  });

  const firstWave = Array.from({ length: 8 }, () => handler(listing, image));
  for (let attempt = 0; attempt < 10 && reads < 8; attempt += 1) {
    await new Promise((resolve) => setImmediate(resolve));
  }
  assert.equal(reads, 8);

  const overflow = await handler(listing, image);
  assert.equal(overflow.status, 503);
  assert.equal(overflow.headers.get("Retry-After"), "2");
  assert.equal(reads, 8);

  release();
  const responses = await Promise.all(firstWave);
  assert.ok(responses.every((response) => response.status === 200));

  const afterRelease = await handler(listing, image);
  assert.equal(afterRelease.status, 200);
  assert.equal(reads, 9);
});

test("releases a concurrency slot after a storage failure", async () => {
  let reads = 0;
  const handler = createPublicImageGetHandler(async () => authorized, {
    async readPrivateObject() {
      reads += 1;
      if (reads === 1) throw new Error("provider unavailable");
      return webp;
    },
  });
  assert.equal((await handler(listing, image)).status, 502);
  assert.equal((await handler(listing, image)).status, 200);
  assert.equal(reads, 2);
});

test("does not begin resolution when the request is already aborted", async () => {
  const controller = new AbortController();
  controller.abort();
  let resolutions = 0;
  const handler = createPublicImageGetHandler(async () => {
    resolutions += 1;
    return authorized;
  }, { async readPrivateObject() { throw new Error("must not run"); } });

  const response = await handler(listing, image, controller.signal);
  assert.equal(response.status, 499);
  assert.equal(resolutions, 0);
});

test("does not start object storage if the request aborts while database resolution is pending", async () => {
  const controller = new AbortController();
  let finishResolution!: (value: typeof authorized) => void;
  const resolution = new Promise<typeof authorized>((resolve) => { finishResolution = resolve; });
  let reads = 0;
  const handler = createPublicImageGetHandler(async () => resolution, {
    async readPrivateObject() { reads += 1; return webp; },
  });

  const pending = handler(listing, image, controller.signal);
  controller.abort();
  finishResolution(authorized);
  const response = await pending;
  assert.equal(response.status, 499);
  assert.equal(reads, 0);
});

test("passes the request abort signal to storage and releases the same handler's semaphore slot", async () => {
  const controller = new AbortController();
  let receivedSignal: AbortSignal | undefined;
  let started!: () => void;
  const hasStarted = new Promise<void>((resolve) => { started = resolve; });
  let reads = 0;
  const handler = createPublicImageGetHandler(async () => authorized, {
    async readPrivateObject(_path, _maximumBytes, signal) {
      reads += 1;
      if (reads === 1) {
        receivedSignal = signal;
        started();
        await new Promise<void>((_resolve, reject) => {
          signal?.addEventListener("abort", () => reject(new Error("aborted")), { once: true });
        });
      }
      return webp;
    },
  });

  const pending = handler(listing, image, controller.signal);
  await hasStarted;
  assert.equal(receivedSignal, controller.signal);
  controller.abort();
  assert.equal((await pending).status, 499);

  // Reuse the original handler: success proves its aborted read released the slot.
  assert.equal((await handler(listing, image)).status, 200);
  assert.equal(reads, 2);
});
