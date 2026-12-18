/**
 * Versioned applicant-request contract for the urban-land (LU) section.
 *
 * This validates request_details.details only. It does not validate or
 * construct listings.listing_data, and it is not wired to a submission route.
 * The common payload is intentionally empty until shared form fields are
 * separately approved. This contract must not be used to enable submissions.
 */

export const URBAN_LAND_REQUEST_SCHEMA_VERSION = 1;

export type UrbanLandApplicantRequestSpecific = Readonly<{
  area_m2: number;
  frontage_m: number;
  ownership_document_status?: string;
  survey_status?: string;
  permit_status?: string;
  water_connection?: string;
  electricity_connection?: string;
  gas_connection?: string;
  sewer_connection?: string;
  price_amount_centimes: number;
  is_negotiable?: boolean;
}>;

export type UrbanLandApplicantRequestDetails = Readonly<{
  common: Record<string, never>;
  specific: UrbanLandApplicantRequestSpecific;
}>;

const SPECIFIC_FIELDS = new Set([
  "area_m2",
  "frontage_m",
  "ownership_document_status",
  "survey_status",
  "permit_status",
  "water_connection",
  "electricity_connection",
  "gas_connection",
  "sewer_connection",
  "price_amount_centimes",
  "is_negotiable",
]);

const TEXT_FIELDS = new Set([
  "ownership_document_status",
  "survey_status",
  "permit_status",
  "water_connection",
  "electricity_connection",
  "gas_connection",
  "sewer_connection",
]);

const PRIVATE_FIELDS = new Set([
  "applicant_name",
  "applicant_phone",
  "applicant_role",
  "applicant_id",
  "request_id",
  "request_number",
  "request_status",
  "admin_notes",
  "payment_proof",
  "payment_status",
  "bank_reference",
  "storage_path",
  "bucket_name",
  "object_key",
  "public_whatsapp_number",
  "title_deed_scan",
  "ownership_document_scan",
  "survey_certificate_scan",
  "permit_scan",
  "legal_document_scan",
]);

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (value === null || typeof value !== "object" || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function fail(path: string, reason: string): never {
  throw new TypeError(path + " " + reason + ".");
}

function positiveFiniteNumber(value: unknown, path: string): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) {
    return fail(path, "must be a finite positive number");
  }
  return value;
}

function positiveSafeInteger(value: unknown, path: string): number {
  if (!Number.isSafeInteger(value) || (value as number) <= 0) {
    return fail(path, "must be a positive safe integer in centimes");
  }
  return value as number;
}

function boundedText(value: unknown, path: string): string {
  if (typeof value !== "string" || !value.trim()) {
    return fail(path, "must be non-empty text");
  }
  const normalized = value.trim();
  if (normalized.length > 160) return fail(path, "exceeds 160 characters");
  return normalized;
}

/**
 * Strictly validates the independent LU applicant request payload.
 * Unknown keys fail closed. Optional values are omitted, not coerced.
 */
export function validateUrbanLandApplicantRequestDetails(
  schemaVersion: number,
  input: unknown,
): UrbanLandApplicantRequestDetails {
  if (schemaVersion !== URBAN_LAND_REQUEST_SCHEMA_VERSION) {
    throw new Error("Unsupported urban-land applicant request schema version.");
  }
  if (!isPlainObject(input)) {
    throw new TypeError("Applicant request details must be a plain object.");
  }

  const envelopeKeys = Object.keys(input);
  if (
    envelopeKeys.length !== 2 ||
    !Object.prototype.hasOwnProperty.call(input, "common") ||
    !Object.prototype.hasOwnProperty.call(input, "specific")
  ) {
    throw new TypeError("Applicant request details must contain exactly common and specific.");
  }

  const common = input.common;
  const specific = input.specific;
  if (!isPlainObject(common) || Object.keys(common).length !== 0) {
    throw new TypeError("common must be an empty object until shared fields are approved.");
  }
  if (!isPlainObject(specific)) {
    throw new TypeError("specific must be a plain object.");
  }

  for (const key of Object.keys(specific)) {
    if (PRIVATE_FIELDS.has(key)) {
      throw new TypeError("Private applicant field is not allowed: " + key + ".");
    }
    if (!SPECIFIC_FIELDS.has(key)) {
      throw new TypeError("Unknown urban-land request field: " + key + ".");
    }
  }

  if (!Object.prototype.hasOwnProperty.call(specific, "area_m2")) {
    fail("area_m2", "is required");
  }
  if (!Object.prototype.hasOwnProperty.call(specific, "frontage_m")) {
    fail("frontage_m", "is required");
  }
  if (!Object.prototype.hasOwnProperty.call(specific, "price_amount_centimes")) {
    fail("price_amount_centimes", "is required");
  }

  const output: Record<string, unknown> = {
    area_m2: positiveFiniteNumber(specific.area_m2, "area_m2"),
    frontage_m: positiveFiniteNumber(specific.frontage_m, "frontage_m"),
    price_amount_centimes: positiveSafeInteger(
      specific.price_amount_centimes,
      "price_amount_centimes",
    ),
  };

  for (const field of TEXT_FIELDS) {
    if (Object.prototype.hasOwnProperty.call(specific, field)) {
      output[field] = boundedText(specific[field], field);
    }
  }

  if (Object.prototype.hasOwnProperty.call(specific, "is_negotiable")) {
    if (typeof specific.is_negotiable !== "boolean") {
      fail("is_negotiable", "must be a boolean");
    }
    output.is_negotiable = specific.is_negotiable;
  }

  return {
    common: {},
    specific: output as unknown as UrbanLandApplicantRequestSpecific,
  };
}
