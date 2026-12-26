import test from "node:test";
import assert from "node:assert/strict";
import { matchesEncyclopediaSearch, normalizeEncyclopediaSearch } from "./search";

test("normalizes Arabic hamza forms, diacritics, and alef maqsura", () => {
  assert.equal(normalizeEncyclopediaSearch("إِجَارَة العقارى"), "اجارة العقاري");
});

test("normalizes French accents and case", () => {
  assert.equal(normalizeEncyclopediaSearch("Vente en l’État Futur"), "vente en letat futur");
});

test("matches article and glossary content with normalized Arabic and French queries", () => {
  assert.equal(matchesEncyclopediaSearch("الدفتر العقارى", "الدفتر العقاري — Livret Foncier"), true);
  assert.equal(matchesEncyclopediaSearch("etat futur", "Vente en l’État Futur d’Achèvement"), true);
  assert.equal(matchesEncyclopediaSearch("permis", "رخصة البناء"), false);
});

test("an empty query matches all content and whitespace is normalized", () => {
  assert.equal(matchesEncyclopediaSearch("   ", "أي موضوع"), true);
  assert.equal(matchesEncyclopediaSearch("رخصة   البناء", "رخصة البناء"), true);
});
