import assert from "node:assert/strict";
import test from "node:test";

import { resolvePublicListingLocation, type PublicLocationWilaya } from "./public-listing-location-core.js";

const catalog: PublicLocationWilaya[] = [
  { code: "05", name: "باتنة", communes: [{ code: "0501", name: "باتنة" }] },
  { code: "60", name: "بريكة", communes: [{ code: "0542", name: "بريكة" }] },
];

test("resolves the wilaya Arabic name and its actual nested commune", () => {
  assert.deepEqual(resolvePublicListingLocation("05", "0501", catalog), {
    wilayaName: "باتنة",
    communeName: "باتنة",
  });
});

test("resolves commune membership from the selected wilaya, not code prefix", () => {
  assert.deepEqual(resolvePublicListingLocation("60", "0542", catalog), {
    wilayaName: "بريكة",
    communeName: "بريكة",
  });
  assert.deepEqual(resolvePublicListingLocation("05", "0542", catalog), {
    wilayaName: "باتنة",
    communeName: null,
  });
});

test("keeps a known wilaya when commune is absent or not found", () => {
  assert.deepEqual(resolvePublicListingLocation("05", null, catalog), {
    wilayaName: "باتنة",
    communeName: null,
  });
  assert.deepEqual(resolvePublicListingLocation("05", "9999", catalog), {
    wilayaName: "باتنة",
    communeName: null,
  });
});

test("uses a safe fallback when wilaya is absent or unknown", () => {
  assert.deepEqual(resolvePublicListingLocation(null, "0501", catalog), {
    wilayaName: "ولاية غير محددة",
    communeName: null,
  });
  assert.deepEqual(resolvePublicListingLocation("99", "9999", catalog), {
    wilayaName: "ولاية غير محددة",
    communeName: null,
  });
});
