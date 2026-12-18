/**
 * Section-aware public card-price projection.
 *
 * This pure helper is deliberately not wired to the database or public API.
 * It implements only the product-approved price semantics; full section
 * snapshot validation and the medical-equipment price basis remain separate.
 */

export type PublicCardPrice =
  | {
      card_price_amount_centimes: number;
      card_price_kind: "sale_total";
      card_price_unit: null;
    }
  | {
      card_price_amount_centimes: number;
      card_price_kind: "monthly_rent";
      card_price_unit: "monthly";
    }
  | {
      card_price_amount_centimes: number;
      card_price_kind: "wedding_booking";
      card_price_unit: "per_event" | "per_day";
    }
  | {
      card_price_amount_centimes: number;
      card_price_kind: "cr_advance";
      card_price_unit: null;
      total_price_amount_centimes?: number;
    }
  | {
      card_price_amount_centimes: number;
      card_price_kind: "ve_total";
      card_price_unit: null;
    }
  | {
      card_price_amount_centimes: number;
      card_price_kind: "equipment_price";
      card_price_unit: null;
      quantity: number;
      condition_description: string;
    };

const SALE_SECTIONS = new Set([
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
]);

const RENT_SECTIONS = new Set([
  "commercial-shops-for-rent",
  "apartments-for-rent",
  "independent-houses-for-rent",
]);

const KNOWN_SECTIONS = new Set([
  ...SALE_SECTIONS,
  ...RENT_SECTIONS,
  "wedding-halls-for-rent",
  "reservation-contracts",
  "plan-sales",
  "medical-equipment",
]);

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    return false;
  }
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function requiredObject(value: unknown): Record<string, unknown> {
  if (!isPlainObject(value)) {
    throw new TypeError("Listing snapshot must be a plain object.");
  }
  return value;
}

function positiveCentimes(value: unknown, field: string): number {
  if (!Number.isSafeInteger(value) || (value as number) <= 0) {
    throw new TypeError(`${field} must be a positive safe integer in centimes.`);
  }
  return value as number;
}

function positiveInteger(value: unknown, field: string): number {
  if (!Number.isSafeInteger(value) || (value as number) <= 0) {
    throw new TypeError(`${field} must be a positive safe integer.`);
  }
  return value as number;
}

function requiredText(value: unknown, field: string): string {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new TypeError(`${field} must be a non-empty string.`);
  }
  return value.trim();
}

export function projectPublicCardPrice(
  categorySlug: string,
  snapshot: unknown,
): PublicCardPrice {
  if (!KNOWN_SECTIONS.has(categorySlug)) {
    throw new Error("No public price contract is registered for this section.");
  }

  const data = requiredObject(snapshot);

  if (SALE_SECTIONS.has(categorySlug)) {
    return {
      card_price_amount_centimes: positiveCentimes(
        data.price_amount_centimes,
        "price_amount_centimes",
      ),
      card_price_kind: "sale_total",
      card_price_unit: null,
    };
  }

  if (RENT_SECTIONS.has(categorySlug)) {
    if (data.rent_period !== "monthly") {
      throw new TypeError("Ordinary rent must use the monthly period only.");
    }
    return {
      card_price_amount_centimes: positiveCentimes(
        data.rent_amount_centimes,
        "rent_amount_centimes",
      ),
      card_price_kind: "monthly_rent",
      card_price_unit: "monthly",
    };
  }

  if (categorySlug === "wedding-halls-for-rent") {
    if (data.booking_unit !== "per_event" && data.booking_unit !== "per_day") {
      throw new TypeError("Wedding-hall booking unit must be per_event or per_day.");
    }
    return {
      card_price_amount_centimes: positiveCentimes(
        data.rent_amount_centimes,
        "rent_amount_centimes",
      ),
      card_price_kind: "wedding_booking",
      card_price_unit: data.booking_unit,
    };
  }

  if (categorySlug === "reservation-contracts") {
    const result: Extract<PublicCardPrice, { card_price_kind: "cr_advance" }> = {
      card_price_amount_centimes: positiveCentimes(
        data.advance_amount_centimes,
        "advance_amount_centimes",
      ),
      card_price_kind: "cr_advance",
      card_price_unit: null,
    };
    if (data.total_price_centimes !== undefined && data.total_price_centimes !== null) {
      result.total_price_amount_centimes = positiveCentimes(
        data.total_price_centimes,
        "total_price_centimes",
      );
    }
    return result;
  }

  if (categorySlug === "plan-sales") {
    positiveCentimes(data.total_price_centimes, "total_price_centimes");
    requiredText(data.payment_method_description, "payment_method_description");
    if (!Array.isArray(data.payment_stages) || data.payment_stages.length === 0) {
      throw new TypeError("payment_stages must be a non-empty array.");
    }
    return {
      card_price_amount_centimes: data.total_price_centimes as number,
      card_price_kind: "ve_total",
      card_price_unit: null,
    };
  }

  // Equipment price basis is intentionally unspecified: do not label it
  // per-item or whole-lot until the product decision is made.
  return {
    card_price_amount_centimes: positiveCentimes(
      data.price_amount_centimes,
      "price_amount_centimes",
    ),
    card_price_kind: "equipment_price",
    card_price_unit: null,
    quantity: positiveInteger(data.quantity, "quantity"),
    condition_description: requiredText(
      data.condition_description,
      "condition_description",
    ),
  };
}
