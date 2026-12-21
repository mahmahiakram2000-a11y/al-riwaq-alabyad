import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  PublicListingCard,
  PublicListingsFeedback,
  PublicListingsFilters,
  PublicListingsLoadMore,
  urbanLandCardAttributes,
} from "./public-listings-ui";
import type { PublicListing } from "../../lib/api/public-listings-client";

const listing: PublicListing = {
  listing_number: "UA-00001",
  title: "قطعة أرض حضرية",
  description: "وصف عام للعقار",
  category_slug: "urban-land",
  category_name: "أراضٍ في منطقة حضرية",
  group_name: "الأراضي المعروضة للبيع",
  first_published_at: null,
  last_published_at: null,
  expires_at: null,
  wilaya_code: "05",
  commune_code: "0501",
  locality: "وسط المدينة",
  public_features: {
    area_m2: 600,
    frontage_m: 20,
    price_amount_centimes: 50000000000,
    card_price_amount_centimes: 50000000000,
    card_price_kind: "sale_total",
    card_price_unit: null,
  },
};

test("filters render independent configurable controls and options", () => {
  const html = renderToStaticMarkup(createElement(PublicListingsFilters, {
    description: "حدّد الولاية ثم البلدية",
    filters: [
      { id: "wilaya", label: "الولاية", placeholder: "إختر الولاية", value: "05", options: [{ value: "05", label: "باتنة" }], onChange: () => {} },
      { id: "commune", label: "البلدية", placeholder: "إختر البلدية", value: "", options: [{ value: "all", label: "كل البلديات" }], onChange: () => {} },
      { id: "kind", label: "نوع النشاط", placeholder: "إختر النشاط", value: "", options: [{ value: "cafe", label: "مقهى" }], onChange: () => {} },
    ],
  }));
  assert.match(html, /حدّد الولاية ثم البلدية/);
  assert.match(html, /باتنة/);
  assert.match(html, /كل البلديات/);
  assert.match(html, /مقهى/);
  assert.equal((html.match(/<select/g) ?? []).length, 3);
});

test("filters preserve disabled state and helper text", () => {
  const html = renderToStaticMarkup(createElement(PublicListingsFilters, {
    filters: [{ id: "commune", label: "البلدية", placeholder: "إختر البلدية", value: "", options: [], disabled: true, helperText: "اختر الولاية أولاً", onChange: () => {} }],
  }));
  assert.match(html, /disabled=""/);
  assert.match(html, /اختر الولاية أولاً/);
});

test("listing card renders public details and location without private fields", () => {
  const listingWithPrivateFields = {
    ...listing,
    owner_email: "private@example.invalid",
    bank_account: "PRIVATE-BANK-ACCOUNT",
    private_document: "PRIVATE-DOCUMENT-REFERENCE",
  } as unknown as PublicListing;
  const html = renderToStaticMarkup(createElement(PublicListingCard, {
    listing: listingWithPrivateFields,
    href: "/properties/urban-land/UA-00001",
    wilayaName: "باتنة",
    communeName: "باتنة",
    attributes: urbanLandCardAttributes(listing),
  }));
  assert.match(html, /UA-00001/);
  assert.match(html, /قطعة أرض حضرية/);
  assert.match(html, /باتنة/);
  assert.match(html, /600 م²/);
  assert.match(html, /السعر/);
  assert.doesNotMatch(html, /owner_email|bank_account|private_document/);
});

test("urban land card attributes omit invalid optional values", () => {
  const invalid = { ...listing, public_features: { area_m2: Number.NaN, card_price_amount_centimes: -1 } };
  assert.deepEqual(urbanLandCardAttributes(invalid), []);
});

test("feedback component covers loading, error, empty and ready states", () => {
  const loading = renderToStaticMarkup(createElement(PublicListingsFeedback, { state: "loading" }));
  const error = renderToStaticMarkup(createElement(PublicListingsFeedback, { state: "error" }));
  const empty = renderToStaticMarkup(createElement(PublicListingsFeedback, { state: "empty" }));
  const ready = renderToStaticMarkup(createElement(PublicListingsFeedback, { state: "ready", children: createElement("p", null, "نتيجة") }));
  assert.match(loading, /role="status"/);
  assert.match(error, /role="alert"/);
  assert.match(error, /لم نعرض بيانات تجريبية/);
  assert.match(empty, /لا توجد عروض منشورة/);
  assert.match(ready, /نتيجة/);
});

test("load more button reflects pending and retryable error states", () => {
  const pending = renderToStaticMarkup(createElement(PublicListingsLoadMore, { onClick: () => {}, loading: true, error: false }));
  const failed = renderToStaticMarkup(createElement(PublicListingsLoadMore, { onClick: () => {}, loading: false, error: true }));
  assert.match(pending, /disabled=""/);
  assert.match(pending, /جارٍ تحميل المزيد/);
  assert.match(failed, /تعذر تحميل بقية العروض/);
});
