import assert from "node:assert/strict";
import test from "node:test";
import {
  createPublicImageResolver,
} from "./public-image-resolver.js";
import type { PublicImageResolutionQuery } from "./public-image-resolution.js";

const listingNumber = "LU-00001";
const imageId = "00000000-0000-4000-8000-000000000001";
const resolved = {
  storage_path: "private/listings/one/image.webp",
  mime_type: "image/webp" as const,
  file_size_bytes: 128,
};

function fakeDatabase(role = "riwaq_app_public"): {
  database: PublicImageResolutionQuery;
  calls: Array<{ sql: string; values?: readonly unknown[] }>;
} {
  const calls: Array<{ sql: string; values?: readonly unknown[] }> = [];
  const database: PublicImageResolutionQuery = {
    async query<T extends import("pg").QueryResultRow = import("pg").QueryResultRow>(
      sql: string,
      values?: readonly unknown[],
    ) {
      calls.push({ sql, values });
      if (sql.includes("current_user")) {
        return { rows: [{ role } as unknown as T] };
      }
      return { rows: [resolved as unknown as T] };
    },
  };
  return { database, calls };
}

test("production resolver factory delegates validated listing and image identity", async () => {
  const { database, calls } = fakeDatabase();
  const resolve = createPublicImageResolver(database);
  assert.deepEqual(await resolve(listingNumber, imageId), resolved);
  assert.equal(calls.length, 2);
  assert.match(calls[0].sql, /current_user/);
  assert.deepEqual(calls[1].values, [listingNumber, imageId]);
});

test("resolver refuses a database session outside the public application role", async () => {
  const { database } = fakeDatabase("riwaq_app_admin");
  const resolve = createPublicImageResolver(database);
  await assert.rejects(
    resolve(listingNumber, imageId),
    /riwaq_app_public/,
  );
});

test("resolver rejects malformed identifiers before issuing SQL", async () => {
  const { database, calls } = fakeDatabase();
  const resolve = createPublicImageResolver(database);
  await assert.rejects(resolve("lu-00001", imageId), /Invalid listing number/);
  assert.equal(calls.length, 0);
});
