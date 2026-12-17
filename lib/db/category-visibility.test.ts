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

test("applies database visibility and order while preserving local UI metadata", () => {
  const visible = filterVisibleGroups(groups, [
    { slug: "properties-for-rent", sort_order: 1 },
    { slug: "wedding-halls-for-rent", sort_order: 1 },
    { slug: "lands-for-sale", sort_order: 2 },
    { slug: "urban-land", sort_order: 1 },
  ]);

  assert.deepEqual(visible, [
    {
      slug: "properties-for-rent",
      title: "العقارات المعروضة للكراء",
      categories: [{ slug: "wedding-halls-for-rent", title: "قاعات الأفراح" }],
    },
    {
      slug: "lands-for-sale",
      title: "الأراضي المعروضة للبيع",
      categories: [{ slug: "urban-land", title: "أراضٍ في منطقة حضرية" }],
    },
  ]);
});

test("returns no groups when the configured database catalogue is unavailable or empty", () => {
  assert.deepEqual(filterVisibleGroups(groups, []), []);
});
