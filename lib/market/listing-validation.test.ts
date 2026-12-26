import test from "node:test";
import assert from "node:assert/strict";
import { validateMarketDraft } from "./listing-validation";

const validDraft = {
  category: "basic-materials" as const,
  transaction: "sale" as const,
  price: "1500",
  quantity: "20",
  minimumOrder: "5",
  delivery: true,
  deliveryCost: "0",
};

test("accepts a valid sale listing", () => {
  assert.equal(validateMarketDraft(validDraft), null);
});

test("rejects rental outside the tools category", () => {
  assert.match(validateMarketDraft({ ...validDraft, transaction: "rent" }) ?? "", /الكراء متاح/);
});

test("allows rental in the tools category", () => {
  assert.equal(validateMarketDraft({ ...validDraft, category: "tools", transaction: "rent" }), null);
});

test("rejects empty, zero, negative, and non-numeric prices", () => {
  for (const price of ["", "0", "-1", "abc"]) {
    assert.match(validateMarketDraft({ ...validDraft, price }) ?? "", /سعر صحيح/);
  }
});

test("rejects a minimum order greater than available quantity", () => {
  assert.match(validateMarketDraft({ ...validDraft, minimumOrder: "21" }) ?? "", /يتجاوز الكمية/);
});

test("rejects zero or negative quantities and minimum orders", () => {
  assert.match(validateMarketDraft({ ...validDraft, quantity: "0" }) ?? "", /الكمية المتاحة/);
  assert.match(validateMarketDraft({ ...validDraft, minimumOrder: "0" }) ?? "", /الحد الأدنى/);
});

test("rejects invalid delivery cost only when delivery is enabled", () => {
  assert.match(validateMarketDraft({ ...validDraft, deliveryCost: "-5" }) ?? "", /تكلفة النقل/);
  assert.equal(validateMarketDraft({ ...validDraft, delivery: false, deliveryCost: "-5" }), null);
});
