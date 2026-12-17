import assert from "node:assert/strict";
import test from "node:test";

import { filterVisibleGroups } from "./category-visibility.js";

const groups = [
  {
    slug: "lands-for-sale",
    title: "الأراضي المعروضة للبيع",
    categories: [
      { slug: "urban-land", title: "أراضٍ في منطقة حضرية" },
      { slug: "agricultural-land", title: "أراضٍ في منطقة فلاحية" },
    ],
  },
  {
    slug: "properties-for-rent",
    title: "العقارات المعروضة للكراء",
    categories: [
      { slug: "wedding-halls-for-rent", title: "قاعات الأفراح" },
    ],
  },
];

test("keeps the complete local catalogue when no database catalogue is configured", () => {
  assert.deepEqual(filterVisibleGroups(groups), groups);
});

test("shows only database-visible groups and sections while preserving local UI metadata", () => {
  const visible = filterVisibleGroups(
    groups,
    new Set(["lands-for-sale", "urban-land"]),
  );

  assert.deepEqual(visible, [
    {
      slug: "lands-for-sale",
      title: "الأراضي المعروضة للبيع",
      categories: [{ slug: "urban-land", title: "أراضٍ في منطقة حضرية" }],
    },
  ]);
});

test("returns no groups when the configured database catalogue is unavailable or empty", () => {
  assert.deepEqual(filterVisibleGroups(groups, new Set()), []);
});
