import assert from "node:assert/strict";
import test from "node:test";
import { formatAlgerianCentimes } from "./format-algerian-centimes.js";

test("formats Algerian centime amounts in millions and billions", () => {
  assert.match(formatAlgerianCentimes(500_000_000), /٥٠٠.*مليون سنتيم/);
  assert.match(formatAlgerianCentimes(3_000_000_000), /٣.*مليار سنتيم/);
});

test("formats smaller values as centimes and rejects invalid amounts", () => {
  assert.match(formatAlgerianCentimes(250_000), /٢٥٠.*سنتيم/);
  for (const value of [0, -1, 1.5, Number.MAX_SAFE_INTEGER + 1]) {
    assert.throws(() => formatAlgerianCentimes(value), RangeError);
  }
});
