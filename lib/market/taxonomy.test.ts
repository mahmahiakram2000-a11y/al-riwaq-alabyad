import test from "node:test";
import assert from "node:assert/strict";
import { BASIC_MATERIAL_TYPES, getMarketItem, getMarketTypes } from "@/data/market/taxonomy";

test("basic construction materials expose the six approved types", () => {
  assert.equal(BASIC_MATERIAL_TYPES.length, 6);
  assert.deepEqual(getMarketTypes("basic-materials").map((type) => type.id), [
    "binders-foundations",
    "aggregates-fill",
    "reinforcement-steel",
    "masonry-wall-materials",
    "concrete-precast",
    "roof-covering",
  ]);
});

test("all type and item identifiers are unique within the taxonomy", () => {
  const typeIds = BASIC_MATERIAL_TYPES.map((type) => type.id);
  const itemIds = BASIC_MATERIAL_TYPES.flatMap((type) => type.items.map((item) => item.id));
  assert.equal(new Set(typeIds).size, typeIds.length);
  assert.equal(new Set(itemIds).size, itemIds.length);
  assert.ok(BASIC_MATERIAL_TYPES.every((type) => type.items.length > 0));
});

test("taxonomy item lookup resolves only items under their owning type", () => {
  assert.equal(getMarketItem("basic-materials", "binders-foundations", "cement-sulfate-resistant")?.title, "الإسمنت المقاوم للكبريتات");
  assert.equal(getMarketItem("basic-materials", "aggregates-fill", "cement-sulfate-resistant"), undefined);
});

test("rental taxonomy is not enabled for basic construction materials", () => {
  assert.deepEqual(getMarketTypes("basic-materials").flatMap((type) => type.items).map((item) => item.id).includes("rental-scaffolding"), false);
  assert.deepEqual(getMarketTypes("tools"), []);
});
