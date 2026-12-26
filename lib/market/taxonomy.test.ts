import test from "node:test";
import assert from "node:assert/strict";
import { BASIC_MATERIAL_TYPES, CARPENTRY_TYPES, FINISHING_TYPES, TECHNICAL_EQUIPMENT_TYPES, TOOLS_TYPES, SPARE_PARTS_TYPES, getMarketItem, getMarketTypes } from "../../data/market/taxonomy";
import { getMarketSpecificationFields } from "../../data/market/specification-fields";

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

test("finishing materials expose four types with their own item lists", () => {
  assert.equal(FINISHING_TYPES.length, 4);
  assert.deepEqual(getMarketTypes("finishing").map((type) => type.id), [
    "interior-floor-wall",
    "paints-gypsum-coatings",
    "thermal-waterproof-acoustic-insulation",
    "facade-cladding-decor",
  ]);
  assert.ok(FINISHING_TYPES.every((type) => type.items.length > 0));
});

test("all known taxonomy type and item identifiers are unique", () => {
  const allTypes = [...BASIC_MATERIAL_TYPES, ...FINISHING_TYPES];
  const typeIds = allTypes.map((type) => type.id);
  const itemIds = allTypes.flatMap((type) => type.items.map((item) => item.id));
  assert.equal(new Set(typeIds).size, typeIds.length);
  assert.equal(new Set(itemIds).size, itemIds.length);
});

test("taxonomy item lookup resolves only items under their owning type", () => {
  assert.equal(getMarketItem("basic-materials", "binders-foundations", "cement-sulfate-resistant")?.title, "الإسمنت المقاوم للكبريتات");
  assert.equal(getMarketItem("basic-materials", "aggregates-fill", "cement-sulfate-resistant"), undefined);
  assert.equal(getMarketItem("finishing", "interior-floor-wall", "floor-ceramic-tiles")?.title, "بلاط السيراميك");
  assert.equal(getMarketItem("finishing", "paints-gypsum-coatings", "floor-ceramic-tiles"), undefined);
});

test("rental taxonomy stays disabled outside the tools category", () => {
  assert.equal(getMarketTypes("basic-materials").flatMap((type) => type.items).some((item) => item.id === "rental-scaffolding"), false);
  assert.equal(getMarketTypes("finishing").flatMap((type) => type.items).some((item) => item.id === "rental-scaffolding"), false);
  assert.ok(getMarketTypes("tools").length > 0);
});

test("technical equipment exposes five complete types", () => {
  assert.equal(TECHNICAL_EQUIPMENT_TYPES.length, 5);
  assert.deepEqual(getMarketTypes("technical-equipment").map((type) => type.id), [
    "plumbing-water-networks",
    "heating-gas-systems",
    "cooling-air-conditioning-ventilation",
    "electrical-installations",
    "solar-energy-systems",
  ]);
  assert.ok(TECHNICAL_EQUIPMENT_TYPES.every((type) => type.items.length > 0));
});

test("type and item identifiers remain unique across the first three sections", () => {
  const allTypes = [...BASIC_MATERIAL_TYPES, ...FINISHING_TYPES, ...TECHNICAL_EQUIPMENT_TYPES];
  const typeIds = allTypes.map((type) => type.id);
  const itemIds = allTypes.flatMap((type) => type.items.map((item) => item.id));
  assert.equal(new Set(typeIds).size, typeIds.length);
  assert.equal(new Set(itemIds).size, itemIds.length);
});

test("technical item lookup stays within its selected type", () => {
  assert.equal(getMarketItem("technical-equipment", "plumbing-water-networks", "pipe-ppr")?.title, "أنابيب PPR");
  assert.equal(getMarketItem("technical-equipment", "electrical-installations", "pipe-ppr"), undefined);
});

test("architectural carpentry exposes five complete types", () => {
  assert.equal(CARPENTRY_TYPES.length, 5);
  assert.deepEqual(getMarketTypes("carpentry").map((type) => type.id), [
    "doors-interior-exterior",
    "windows-frames",
    "architectural-glass",
    "garage-doors-metal-closures",
    "architectural-railings-stairs",
  ]);
  assert.ok(CARPENTRY_TYPES.every((type) => type.items.length > 0));
});

test("all taxonomy identifiers remain unique across the first four sections", () => {
  const allTypes = [...BASIC_MATERIAL_TYPES, ...FINISHING_TYPES, ...TECHNICAL_EQUIPMENT_TYPES, ...CARPENTRY_TYPES];
  const typeIds = allTypes.map((type) => type.id);
  const itemIds = allTypes.flatMap((type) => type.items.map((item) => item.id));
  assert.equal(new Set(typeIds).size, typeIds.length);
  assert.equal(new Set(itemIds).size, itemIds.length);
});

test("carpentry item lookup stays within its selected type", () => {
  assert.equal(getMarketItem("carpentry", "doors-interior-exterior", "door-security")?.title, "أبواب الأمان والمدرعة");
  assert.equal(getMarketItem("carpentry", "architectural-glass", "door-security"), undefined);
});

test("tools and small site equipment expose six complete types", () => {
  assert.equal(TOOLS_TYPES.length, 6);
  assert.deepEqual(getMarketTypes("tools").map((type) => type.id), [
    "manual-tools",
    "electric-power-tools",
    "measuring-layout-tools",
    "small-site-equipment",
    "scaffolding-supports",
    "personal-protective-equipment",
  ]);
  assert.ok(TOOLS_TYPES.every((type) => type.items.length > 0));
});

test("all taxonomy identifiers remain unique across the first five sections", () => {
  const allTypes = [...BASIC_MATERIAL_TYPES, ...FINISHING_TYPES, ...TECHNICAL_EQUIPMENT_TYPES, ...CARPENTRY_TYPES, ...TOOLS_TYPES];
  const typeIds = allTypes.map((type) => type.id);
  const itemIds = allTypes.flatMap((type) => type.items.map((item) => item.id));
  assert.equal(new Set(typeIds).size, typeIds.length);
  assert.equal(new Set(itemIds).size, itemIds.length);
});

test("tools item lookup stays within its selected type", () => {
  assert.equal(getMarketItem("tools", "small-site-equipment", "small-concrete-mixers")?.title, "خلاطات الخرسانة الصغيرة");
  assert.equal(getMarketItem("tools", "personal-protective-equipment", "small-concrete-mixers"), undefined);
});

test("tools taxonomy contains no complete heavy machinery listings", () => {
  const ids = TOOLS_TYPES.flatMap((type) => type.items.map((item) => item.id));
  assert.equal(ids.some((id) => /excavator|bulldozer|loader|mobile-crane|dump-truck/i.test(id)), false);
});

test("spare parts and consumables expose seven complete types", () => {
  assert.equal(SPARE_PARTS_TYPES.length, 7);
  assert.deepEqual(getMarketTypes("heavy-spare-parts").map((type) => type.id), [
    "mechanical-spare-parts",
    "hydraulic-pneumatic-parts",
    "electrical-electronic-spares",
    "filters-belts-bearings",
    "machinery-attachments",
    "cutting-drilling-abrasives",
    "fasteners-adhesives-sealants",
  ]);
  assert.ok(SPARE_PARTS_TYPES.every((type) => type.items.length > 0));
});

test("all taxonomy identifiers remain unique across all six sections", () => {
  const allTypes = [...BASIC_MATERIAL_TYPES, ...FINISHING_TYPES, ...TECHNICAL_EQUIPMENT_TYPES, ...CARPENTRY_TYPES, ...TOOLS_TYPES, ...SPARE_PARTS_TYPES];
  const typeIds = allTypes.map((type) => type.id);
  const itemIds = allTypes.flatMap((type) => type.items.map((item) => item.id));
  assert.equal(new Set(typeIds).size, typeIds.length);
  assert.equal(new Set(itemIds).size, itemIds.length);
});

test("spare parts lookup stays within its selected type", () => {
  assert.equal(getMarketItem("heavy-spare-parts", "hydraulic-pneumatic-parts", "hydraulic-pumps")?.title, "المضخات الهيدروليكية");
  assert.equal(getMarketItem("heavy-spare-parts", "electrical-electronic-spares", "hydraulic-pumps"), undefined);
});

test("spare parts category lists components and consumables, not complete machines", () => {
  const ids = SPARE_PARTS_TYPES.flatMap((type) => type.items.map((item) => item.id));
  assert.equal(ids.some((id) => /excavator$|bulldozer$|loader$|crane$|truck$/i.test(id)), false);
});

test("every marketplace taxonomy type has a tailored specification set", () => {
  const allTypes = [...BASIC_MATERIAL_TYPES, ...FINISHING_TYPES, ...TECHNICAL_EQUIPMENT_TYPES, ...CARPENTRY_TYPES, ...TOOLS_TYPES, ...SPARE_PARTS_TYPES];
  assert.equal(allTypes.length, 33);
  for (const type of allTypes) {
    const fields = getMarketSpecificationFields(type.id);
    assert.ok(fields.length >= 3, `Missing specification fields for ${type.id}`);
    assert.equal(new Set(fields.map((field) => field.id)).size, fields.length);
  }
});

test("only selected tool equipment types are marked rentable", () => {
  const rentableTypes = TOOLS_TYPES.filter((type) => type.rentable).map((type) => type.id);
  assert.deepEqual(rentableTypes, [
    "manual-tools",
    "electric-power-tools",
    "measuring-layout-tools",
    "small-site-equipment",
    "scaffolding-supports",
  ]);
  assert.equal(TOOLS_TYPES.find((type) => type.id === "personal-protective-equipment")?.rentable, undefined);
});

test("sample marketplace listings reference valid taxonomy items", async () => {
  const { marketItems } = await import("../../data/mock/market-items");
  for (const listing of marketItems) {
    assert.ok(listing.taxonomyTypeId, `Missing taxonomy type on ${listing.id}`);
    assert.ok(listing.taxonomyItemId, `Missing taxonomy item on ${listing.id}`);
    assert.ok(getMarketItem(listing.category, listing.taxonomyTypeId, listing.taxonomyItemId), `Invalid taxonomy path on ${listing.id}`);
  }
});
