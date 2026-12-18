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
