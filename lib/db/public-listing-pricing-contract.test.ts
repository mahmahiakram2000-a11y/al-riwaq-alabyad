import assert from "node:assert/strict";
import test from "node:test";

import { projectPublicCardPrice } from "./public-listing-pricing-contract-core.js";

const saleSections = [
  "urban-land",
  "agricultural-land",
  "industrial-land",
  "tourist-land",
  "apartments-for-sale",
  "independent-houses-for-sale",
  "commercial-shops-for-sale",
  "service-offices-for-sale",
  "investment-projects",
  "agricultural-projects",
  "commercial-assets",
];

const rentSections = [
  "commercial-shops-for-rent",
  "apartments-for-rent",
  "independent-houses-for-rent",
];

test("maps all ordinary sale sections to total sale price", () => {
  for (const slug of saleSections) {
    assert.deepEqual(projectPublicCardPrice(slug, { price_amount_centimes: 500_000_000 }), {
      card_price_amount_centimes: 500_000_000,
      card_price_kind: "sale_total",
      card_price_unit: null,
    });
  }
});

test("maps ordinary rental sections to monthly rent only", () => {
  for (const slug of rentSections) {
    assert.deepEqual(projectPublicCardPrice(slug, {
      rent_amount_centimes: 12_500_000,
      rent_period: "monthly",
    }), {
      card_price_amount_centimes: 12_500_000,
      card_price_kind: "monthly_rent",
      card_price_unit: "monthly",
    });
  }
});

test("rejects annual and all non-monthly ordinary rent periods", () => {
  for (const period of ["yearly", "annual", "weekly", "daily", "hourly", null, undefined]) {
    assert.throws(
      () => projectPublicCardPrice("apartments-for-rent", {
        rent_amount_centimes: 12_500_000,
        rent_period: period,
      }),
      /monthly period only/,
    );
  }
});

test("accepts wedding-hall pricing per event or per day", () => {
  for (const unit of ["per_event", "per_day"] as const) {
    assert.deepEqual(projectPublicCardPrice("wedding-halls-for-rent", {
      rent_amount_centimes: 25_000_000,
      booking_unit: unit,
    }), {
      card_price_amount_centimes: 25_000_000,
      card_price_kind: "wedding_booking",
      card_price_unit: unit,
    });
  }
});

test("rejects hourly wedding-hall pricing", () => {
  assert.throws(
    () => projectPublicCardPrice("wedding-halls-for-rent", {
      rent_amount_centimes: 25_000_000,
      booking_unit: "per_hour",
    }),
    /per_event or per_day/,
  );
});

test("CR card price is the required advance, with an optional separate total", () => {
  assert.deepEqual(projectPublicCardPrice("reservation-contracts", {
    advance_amount_centimes: 100_000_000,
  }), {
    card_price_amount_centimes: 100_000_000,
    card_price_kind: "cr_advance",
    card_price_unit: null,
  });

  assert.deepEqual(projectPublicCardPrice("reservation-contracts", {
    advance_amount_centimes: 100_000_000,
    total_price_centimes: 500_000_000,
  }), {
    card_price_amount_centimes: 100_000_000,
    card_price_kind: "cr_advance",
    card_price_unit: null,
    total_price_amount_centimes: 500_000_000,
  });
});

test("VE card price is the total and payment method/stages are required", () => {
  assert.deepEqual(projectPublicCardPrice("plan-sales", {
    total_price_centimes: 600_000_000,
    payment_method_description: "دفعات حسب تقدم الأشغال",
    payment_stages: [{ label: "الدفعة الأولى" }],
  }), {
    card_price_amount_centimes: 600_000_000,
    card_price_kind: "ve_total",
    card_price_unit: null,
  });

  assert.throws(() => projectPublicCardPrice("plan-sales", {
    total_price_centimes: 600_000_000,
    payment_stages: [{ label: "الدفعة الأولى" }],
  }), /payment_method_description/);
  assert.throws(() => projectPublicCardPrice("plan-sales", {
    total_price_centimes: 600_000_000,
    payment_method_description: "دفعات",
    payment_stages: [],
  }), /payment_stages/);
});

test("medical equipment requires price, quantity and condition, without inventing area or price unit", () => {
  const projected = projectPublicCardPrice("medical-equipment", {
    price_amount_centimes: 75_000_000,
    quantity: 3,
    condition_description: "مستعمل بحالة جيدة",
    area_m2: 900,
  });

  assert.deepEqual(projected, {
    card_price_amount_centimes: 75_000_000,
    card_price_kind: "equipment_price",
    card_price_unit: null,
    quantity: 3,
    condition_description: "مستعمل بحالة جيدة",
  });
  assert.equal("area_m2" in projected, false);
});

test("rejects zero, negative, fractional, unsafe, and non-finite monetary values", () => {
  for (const amount of [0, -1, 1.5, Number.MAX_SAFE_INTEGER + 1, Number.NaN, Number.POSITIVE_INFINITY, "100"]) {
    assert.throws(
      () => projectPublicCardPrice("urban-land", { price_amount_centimes: amount }),
      /positive safe integer in centimes/,
    );
  }
});

test("rejects unknown sections and incomplete section pricing data", () => {
  assert.throws(
    () => projectPublicCardPrice("not-a-section", { price_amount_centimes: 100 }),
    /No public price contract/,
  );
  assert.throws(
    () => projectPublicCardPrice("reservation-contracts", {}),
    /advance_amount_centimes/,
  );
  assert.throws(
    () => projectPublicCardPrice("medical-equipment", {
      price_amount_centimes: 100,
      quantity: 0,
      condition_description: "new",
    }),
    /quantity/,
  );
});
