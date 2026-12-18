import assert from "node:assert/strict";
import test from "node:test";
import type { QueryResultRow } from "pg";
import {
  resolvePublicImage,
  PUBLIC_IMAGE_RESOLUTION_SQL,
  type PublicImageResolutionQuery,
} from "./public-image-resolution.js";

class FakeDatabase implements PublicImageResolutionQuery {
  calls: Array<{ text: string; values?: readonly unknown[] }> = [];
  constructor(private responses: unknown[][]) {}
  async query<T extends QueryResultRow = QueryResultRow>(text: string, values?: readonly unknown[]) {
    this.calls.push({ text, values });
    const rows = this.responses.shift();
    if (!rows) throw new Error("Unexpected query");
    return { rows: rows as T[] };
  }
}
const role = [{ role: "riwaq_app_public" }];
const id = "00000000-0000-4000-8000-000000000001";

test("resolves only through the narrow database function and keeps its path internal", async () => {
  const db = new FakeDatabase([role, [{
    storage_path: "private/key.webp", mime_type: "image/webp", file_size_bytes: "1024",
  }]]);
  const result = await resolvePublicImage(db, "LU-00001", id);
  assert.deepEqual(result, {
    storage_path: "private/key.webp", mime_type: "image/webp", file_size_bytes: 1024,
  });
  assert.equal(db.calls[1].text, PUBLIC_IMAGE_RESOLUTION_SQL);
  assert.deepEqual(db.calls[1].values, ["LU-00001", id]);
});

test("rejects invalid route parameters before any database call", async () => {
  const db = new FakeDatabase([]);
  await assert.rejects(resolvePublicImage(db, "lu-00001", id), /Invalid listing number/);
  await assert.rejects(resolvePublicImage(db, "LU-00001", "not-a-uuid"), /Invalid image identifier/);
  assert.equal(db.calls.length, 0);
});

test("refuses a database connection using a privileged role", async () => {
  const db = new FakeDatabase([[{ role: "neondb_owner" }]]);
  await assert.rejects(resolvePublicImage(db, "LU-00001", id), /riwaq_app_public/);
  assert.equal(db.calls.length, 1);
});

test("returns null when the database resolver denies the image", async () => {
  const db = new FakeDatabase([role, []]);
  assert.equal(await resolvePublicImage(db, "LU-00001", id), null);
});

test("rejects unsafe metadata from the database", async () => {
  const db = new FakeDatabase([role, [{
    storage_path: "private/key.webp", mime_type: "application/pdf", file_size_bytes: "1024",
  }]]);
  await assert.rejects(resolvePublicImage(db, "LU-00001", id), /invalid public image metadata/);
});
