/**
 * Versioned applicant-request contract for the urban-land (LU) section.
 *
 * Validates request_details.details only. It does not construct listing_data
 * and is not wired to a submission route. Private applicant/contact/consent
 * metadata remains outside this JSON envelope.
 */

export const URBAN_LAND_REQUEST_SCHEMA_VERSION = 2;

export type UrbanLandApplicantRequestCommon = Readonly<{
  wilaya_code: string;
  municipality_code: string;
  neighborhood?: string;
  public_description?: string;
}>;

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
  common: UrbanLandApplicantRequestCommon;
  specific: UrbanLandApplicantRequestSpecific;
}>;

const COMMON_FIELDS = new Set([
  "wilaya_code", "municipality_code", "neighborhood", "public_description",
]);
const SPECIFIC_FIELDS = new Set([
  "area_m2", "frontage_m", "ownership_document_status", "survey_status",
  "permit_status", "water_connection", "electricity_connection",
  "gas_connection", "sewer_connection", "price_amount_centimes", "is_negotiable",
]);
const TEXT_FIELDS = new Set([
  "ownership_document_status", "survey_status", "permit_status",
  "water_connection", "electricity_connection", "gas_connection", "sewer_connection",
]);
const PRIVATE_FIELDS = new Set([
  "applicant_name", "applicant_phone", "applicant_role", "applicant_id",
  "request_id", "request_number", "request_status", "admin_notes",
  "payment_proof", "payment_status", "bank_reference", "storage_path",
  "bucket_name", "object_key", "public_whatsapp_number", "title_deed_scan",
  "ownership_document_scan", "survey_certificate_scan", "permit_scan",
  "legal_document_scan", "public_whatsapp_consent_at",
  "public_whatsapp_consent_version",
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
function boundedText(value: unknown, path: string, maxLength: number): string {
  if (typeof value !== "string" || !value.trim()) return fail(path, "must be non-empty text");
  const normalized = value.trim();
  if (normalized.length > maxLength) return fail(path, "exceeds " + maxLength + " characters");
  return normalized;
}
function validateCommon(input: unknown): UrbanLandApplicantRequestCommon {
  if (!isPlainObject(input)) throw new TypeError("common must be a plain object.");
  for (const key of Object.keys(input)) {
    if (!COMMON_FIELDS.has(key)) {
      if (PRIVATE_FIELDS.has(key)) throw new TypeError("Private applicant field is not allowed: " + key + ".");
      throw new TypeError("Unknown common request field: " + key + ".");
    }
  }
  if (typeof input.wilaya_code !== "string" || !/^\\d{2}$/.test(input.wilaya_code)) {
    fail("wilaya_code", "is required and must be a two-digit catalog code");
  }
  if (typeof input.municipality_code !== "string" || !/^\\d{4}$/.test(input.municipality_code)) {
    fail("municipality_code", "is required and must be a four-digit catalog code");
  }
  const output: Record<string, unknown> = {
    wilaya_code: input.wilaya_code,
    municipality_code: input.municipality_code,
  };
  if (Object.prototype.hasOwnProperty.call(input, "neighborhood")) {
    output.neighborhood = boundedText(input.neighborhood, "neighborhood", 120);
  }
  if (Object.prototype.hasOwnProperty.call(input, "public_description")) {
    output.public_description = boundedText(input.public_description, "public_description", 3000);
  }
  return output as unknown as UrbanLandApplicantRequestCommon;
}
function validateSpecific(input: unknown): UrbanLandApplicantRequestSpecific {
  if (!isPlainObject(input)) throw new TypeError("specific must be a plain object.");
  for (const key of Object.keys(input)) {
    if (PRIVATE_FIELDS.has(key)) throw new TypeError("Private applicant field is not allowed: " + key + ".");
    if (!SPECIFIC_FIELDS.has(key)) throw new TypeError("Unknown urban-land request field: " + key + ".");
  }
  for (const field of ["area_m2", "frontage_m", "price_amount_centimes"]) {
    if (!Object.prototype.hasOwnProperty.call(input, field)) fail(field, "is required");
  }
  const output: Record<string, unknown> = {
    area_m2: positiveFiniteNumber(input.area_m2, "area_m2"),
    frontage_m: positiveFiniteNumber(input.frontage_m, "frontage_m"),
    price_amount_centimes: positiveSafeInteger(input.price_amount_centimes, "price_amount_centimes"),
  };
  for (const field of TEXT_FIELDS) {
    if (Object.prototype.hasOwnProperty.call(input, field)) {
      output[field] = boundedText(input[field], field, 160);
    }
  }
  if (Object.prototype.hasOwnProperty.call(input, "is_negotiable")) {
    if (typeof input.is_negotiable !== "boolean") fail("is_negotiable", "must be a boolean");
    output.is_negotiable = input.is_negotiable;
  }
  return output as unknown as UrbanLandApplicantRequestSpecific;
}

/**
 * Strictly validates v2. The caller must additionally verify that the
 * municipality belongs to the selected wilaya using data/algeria-locations.json.
 */
export function validateUrbanLandApplicantRequestDetails(
  schemaVersion: number,
  input: unknown,
): UrbanLandApplicantRequestDetails {
  if (schemaVersion !== URBAN_LAND_REQUEST_SCHEMA_VERSION) {
    throw new Error("Unsupported urban-land applicant request schema version.");
  }
  if (!isPlainObject(input)) throw new TypeError("Applicant request details must be a plain object.");
  const keys = Object.keys(input);
  if (keys.length !== 2 || !Object.prototype.hasOwnProperty.call(input, "common") ||
      !Object.prototype.hasOwnProperty.call(input, "specific")) {
    throw new TypeError("Applicant request details must contain exactly common and specific.");
  }
  return {
    common: validateCommon(input.common),
    specific: validateSpecific(input.specific),
  };
}
