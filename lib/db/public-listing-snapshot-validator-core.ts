/**
 * Strict, versioned validation and projection for public listing snapshots.
 * This validates listings.listing_data only. Applicant answers in
 * request_details.details remain a separate payload and schema.
 * Pure helper: not wired to SQL, Neon, routes, or UI.
 */
type Rule =
  | { kind: "text"; required?: boolean; maxLength?: number }
  | { kind: "positive_number"; required?: boolean }
  | { kind: "nonnegative_integer"; required?: boolean }
  | { kind: "positive_integer"; required?: boolean }
  | { kind: "positive_centimes"; required?: boolean }
  | { kind: "boolean"; required?: boolean }
  | { kind: "literal"; value: string; required?: boolean }
  | { kind: "one_of"; values: readonly string[]; required?: boolean }
  | { kind: "date"; required?: boolean }
  | { kind: "payment_stages"; required?: boolean };
type SectionSchema = Readonly<Record<string, Rule>>;

const text = (required = false, maxLength = 500): Rule => ({ kind: "text", required, maxLength });
const description = (required = false): Rule => text(required, 2000);
const area = (required = false): Rule => ({ kind: "positive_number", required });
const count = (required = false): Rule => ({ kind: "nonnegative_integer", required });
const positiveCount = (required = false): Rule => ({ kind: "positive_integer", required });
const money = (required = false): Rule => ({ kind: "positive_centimes", required });
const bool = (required = false): Rule => ({ kind: "boolean", required });
const literal = (value: string, required = false): Rule => ({ kind: "literal", value, required });
const oneOf = (values: readonly string[], required = false): Rule => ({ kind: "one_of", values, required });
const date = (required = false): Rule => ({ kind: "date", required });

const commonSalePrice = { price_amount_centimes: money(true) };
const negotiable = { is_negotiable: bool() };

export const PUBLIC_LISTING_SCHEMA_VERSION = 1;

export const PUBLIC_LISTING_SNAPSHOT_SCHEMAS: Readonly<Record<string, SectionSchema>> = {
  "urban-land": {
    area_m2: area(true), frontage_m: area(true),
    ownership_document_status: text(), survey_status: text(), permit_status: text(),
    water_connection: text(), electricity_connection: text(),
    gas_connection: text(), sewer_connection: text(),
    ...commonSalePrice, ...negotiable,
  },
  "agricultural-land": {
    area_m2: area(), land_use_description: description(), water_source: description(),
    ownership_document_status: text(), survey_status: text(),
    ...commonSalePrice, ...negotiable,
  },
  "industrial-land": {
    area_m2: area(), frontage_m: area(), industrial_zone_name: text(),
    permitted_use_description: description(), utility_connections: description(),
    ownership_document_status: text(), ...commonSalePrice, ...negotiable,
  },
  "tourist-land": {
    area_m2: area(), frontage_m: area(), tourism_zone_description: description(),
    permitted_use_description: description(), utility_connections: description(),
    ownership_document_status: text(), ...commonSalePrice, ...negotiable,
  },
  "apartments-for-sale": {
    area_m2: area(), floor_number: count(), bedroom_count: count(),
    room_count: count(), bathroom_count: count(), has_elevator: bool(),
    finishing_status: text(), ...commonSalePrice, ...negotiable,
  },
  "independent-houses-for-sale": {
    land_area_m2: area(), built_area_m2: area(), floor_count: count(),
    bedroom_count: count(), bathroom_count: count(), parking_available: bool(),
    garden_available: bool(), finishing_status: text(),
    ...commonSalePrice, ...negotiable,
  },
  "commercial-shops-for-sale": {
    area_m2: area(), frontage_m: area(), floor_or_level: text(),
    commercial_use_description: description(), utilities: description(),
    ...commonSalePrice, ...negotiable,
  },
  "service-offices-for-sale": {
    area_m2: area(), floor_number: count(), room_count: count(),
    service_use_description: description(), utilities: description(),
    ...commonSalePrice, ...negotiable,
  },
  "investment-projects": {
    activity_description: description(), components_description: description(),
    land_area_m2: area(), built_area_m2: area(),
    project_capacity_description: description(),
    ...commonSalePrice, ...negotiable,
  },
  "agricultural-projects": {
    activity_description: description(), components_description: description(),
    land_area_m2: area(), water_source: description(),
    ...commonSalePrice, ...negotiable,
  },
  "medical-equipment": {
    equipment_category: text(), equipment_description: description(),
    quantity: positiveCount(true), condition_description: description(true),
    manufacturer_or_model: text(), ...commonSalePrice,
  },
  "commercial-assets": {
    activity_description: description(), components_description: description(),
    asset_scope_description: description(), ...commonSalePrice, ...negotiable,
  },
  "commercial-shops-for-rent": {
    area_m2: area(), frontage_m: area(), floor_or_level: text(),
    commercial_use_description: description(),
    rent_amount_centimes: money(true), rent_period: literal("monthly", true),
    deposit_amount_centimes: money(), ...negotiable,
  },
  "apartments-for-rent": {
    area_m2: area(), floor_number: count(), bedroom_count: count(),
    room_count: count(), bathroom_count: count(), furnished_status: text(),
    rent_amount_centimes: money(true), rent_period: literal("monthly", true),
    deposit_amount_centimes: money(),
  },
  "independent-houses-for-rent": {
    land_area_m2: area(), built_area_m2: area(), floor_count: count(),
    bedroom_count: count(), bathroom_count: count(), parking_available: bool(),
    garden_available: bool(), rent_amount_centimes: money(true),
    rent_period: literal("monthly", true), deposit_amount_centimes: money(),
  },
  "wedding-halls-for-rent": {
    area_m2: area(), capacity_persons: positiveCount(),
    hall_facilities: description(), rent_amount_centimes: money(true),
    booking_unit: oneOf(["per_event", "per_day"], true),
    booking_conditions: description(),
  },
  "reservation-contracts": {
    project_name_or_label: text(true), unit_type: text(true), unit_reference: text(true),
    unit_area_m2: area(), advance_amount_centimes: money(true),
    total_price_centimes: money(), payment_terms_description: description(),
    expected_delivery_date: date(),
  },
  "plan-sales": {
    project_name_or_label: text(true), unit_type: text(true), unit_reference: text(true),
    unit_area_m2: area(), total_price_centimes: money(true),
    payment_method_description: description(true),
    payment_stages: { kind: "payment_stages", required: true },
    expected_delivery_date: date(),
  },
};

const PRIVATE_KEYS = new Set([
  "applicant_phone", "applicant_name", "applicant_id", "request_id",
  "request_number", "request_status", "admin_notes", "reviewer_id",
  "payment_proof", "payment_status", "bank_reference", "storage_path",
  "bucket_name", "object_key", "request_details", "request_revisions",
  "private_metadata", "title_deed_scan", "ownership_document_scan",
  "land_registry_scan", "survey_certificate_scan", "permit_scan",
  "property_contract_scan", "identity_document_scan", "legal_document_scan",
  "applicant_contact", "internal_uuid", "listing_id",
]);

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (value === null || typeof value !== "object" || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}
function fail(field: string, expectation: string): never {
  throw new TypeError(field + " " + expectation + ".");
}
function validateDate(value: unknown, field: string): string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return fail(field, "must be an ISO calendar date (YYYY-MM-DD)");
  }
  const parts = value.split("-").map(Number);
  const parsed = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
  if (parsed.getUTCFullYear() !== parts[0] ||
      parsed.getUTCMonth() !== parts[1] - 1 ||
      parsed.getUTCDate() !== parts[2]) return fail(field, "must be a real calendar date");
  return value;
}
function validatePaymentStages(value: unknown, field: string): Record<string, unknown>[] {
  if (!Array.isArray(value) || value.length === 0 || value.length > 30) {
    return fail(field, "must be a non-empty array with at most 30 stages");
  }
  return value.map((stage, index) => {
    const path = field + "[" + index + "]";
    if (!isPlainObject(stage)) return fail(path, "must be an object");
    const allowed = new Set(["label", "amount_centimes", "percentage", "due_description"]);
    for (const key of Object.keys(stage)) {
      if (PRIVATE_KEYS.has(key) || !allowed.has(key)) return fail(path + "." + key, "is not allowed");
    }
    if (typeof stage.label !== "string" || !stage.label.trim() || stage.label.trim().length > 120) {
      return fail(path + ".label", "must be non-empty text up to 120 characters");
    }
    if (typeof stage.due_description !== "string" ||
        !stage.due_description.trim() || stage.due_description.trim().length > 300) {
      return fail(path + ".due_description", "must be non-empty text up to 300 characters");
    }
    const hasAmount = stage.amount_centimes !== undefined;
    const hasPercentage = stage.percentage !== undefined;
    if (hasAmount === hasPercentage) {
      return fail(path, "must contain exactly one of amount_centimes or percentage");
    }
    const output: Record<string, unknown> = {
      label: stage.label.trim(), due_description: stage.due_description.trim(),
    };
    if (hasAmount) {
      if (!Number.isSafeInteger(stage.amount_centimes) || (stage.amount_centimes as number) <= 0) {
        return fail(path + ".amount_centimes", "must be a positive safe integer in centimes");
      }
      output.amount_centimes = stage.amount_centimes;
    }
    if (hasPercentage) {
      if (typeof stage.percentage !== "number" || !Number.isFinite(stage.percentage) ||
          stage.percentage <= 0 || stage.percentage > 100) {
        return fail(path + ".percentage", "must be greater than 0 and at most 100");
      }
      output.percentage = stage.percentage;
    }
    return output;
  });
}
function validateValue(value: unknown, rule: Rule, field: string): unknown {
  if (value === null && !rule.required) return null;
  switch (rule.kind) {
    case "text":
      if (typeof value !== "string" || !value.trim()) return fail(field, "must be non-empty text");
      if (value.trim().length > (rule.maxLength ?? 500)) return fail(field, "exceeds its maximum length");
      return value.trim();
    case "positive_number":
      if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) {
        return fail(field, "must be a finite positive number");
      }
      return value;
    case "nonnegative_integer":
      if (!Number.isSafeInteger(value) || (value as number) < 0) {
        return fail(field, "must be a non-negative safe integer");
      }
      return value;
    case "positive_integer":
      if (!Number.isSafeInteger(value) || (value as number) <= 0) {
        return fail(field, "must be a positive safe integer");
      }
      return value;
    case "positive_centimes":
      if (!Number.isSafeInteger(value) || (value as number) <= 0) {
        return fail(field, "must be a positive safe integer in centimes");
      }
      return value;
    case "boolean":
      if (typeof value !== "boolean") return fail(field, "must be a boolean");
      return value;
    case "literal":
      if (value !== rule.value) return fail(field, "must equal " + rule.value);
      return value;
    case "one_of":
      if (typeof value !== "string" || !rule.values.includes(value)) {
        return fail(field, "must be one of " + rule.values.join(", "));
      }
      return value;
    case "date":
      return validateDate(value, field);
    case "payment_stages":
      return validatePaymentStages(value, field);
  }
}

/** Validates and returns a fresh allowlisted snapshot; unknown keys fail closed. */
export function validateAndProjectPublicListingSnapshot(
  categorySlug: string,
  schemaVersion: number,
  snapshot: unknown,
): Record<string, unknown> {
  if (schemaVersion !== PUBLIC_LISTING_SCHEMA_VERSION) {
    throw new Error("Unsupported public listing schema version.");
  }
  const schema = PUBLIC_LISTING_SNAPSHOT_SCHEMAS[categorySlug];
  if (!schema) throw new Error("No public listing snapshot schema is registered for this section.");
  if (!isPlainObject(snapshot)) throw new TypeError("Listing snapshot must be a plain object.");
  for (const key of Object.keys(snapshot)) {
    if (PRIVATE_KEYS.has(key) || !Object.prototype.hasOwnProperty.call(schema, key)) {
      throw new TypeError("Unknown or private listing snapshot field: " + key + ".");
    }
  }
  const output: Record<string, unknown> = Object.create(null);
  for (const [field, rule] of Object.entries(schema)) {
    const present = Object.prototype.hasOwnProperty.call(snapshot, field);
    if (!present) {
      if (rule.required) fail(field, "is required");
      continue;
    }
    output[field] = validateValue(snapshot[field], rule, field);
  }
  return output;
}
