/**
 * Safe, schema-driven projection primitives for the future public listing API.
 *
 * This module is intentionally not wired to a database query or page yet.
 * Section field schemas must be approved before they are registered here.
 */

export type PublicFieldRule =
  | true
  | { readonly [key: string]: PublicFieldRule }
  | { readonly arrayOf: PublicFieldRule };

export type PublicFieldSchema = Readonly<Record<string, PublicFieldRule>>;

export type PublicSectionIdentity = Readonly<{
  code: string;
  slug: string;
}>;

/**
 * Seed-backed identity registry for the 18 approved property sections.
 * This registry does not approve any section-specific payload fields.
 */
export const PUBLIC_LISTING_SECTIONS: readonly PublicSectionIdentity[] = [
  { code: "LU", slug: "urban-land" },
  { code: "LA", slug: "agricultural-land" },
  { code: "LI", slug: "industrial-land" },
  { code: "LT", slug: "tourist-land" },
  { code: "AP", slug: "apartments-for-sale" },
  { code: "HS", slug: "independent-houses-for-sale" },
  { code: "CS", slug: "commercial-shops-for-sale" },
  { code: "SO", slug: "service-offices-for-sale" },
  { code: "IP", slug: "investment-projects" },
  { code: "FP", slug: "agricultural-projects" },
  { code: "ME", slug: "medical-equipment" },
  { code: "BA", slug: "commercial-assets" },
  { code: "RC", slug: "commercial-shops-for-rent" },
  { code: "AR", slug: "apartments-for-rent" },
  { code: "RH", slug: "independent-houses-for-rent" },
  { code: "WH", slug: "wedding-halls-for-rent" },
  { code: "CR", slug: "reservation-contracts" },
  { code: "VE", slug: "plan-sales" },
] as const;

const sectionSlugs = new Set(PUBLIC_LISTING_SECTIONS.map(({ slug }) => slug));
const sectionCodes = new Set(PUBLIC_LISTING_SECTIONS.map(({ code }) => code));

export function isRegisteredPublicSection(slug: string): boolean {
  return sectionSlugs.has(slug);
}

export function isRegisteredPublicSectionCode(code: string): boolean {
  return sectionCodes.has(code);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    return false;
  }
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function isArrayRule(
  rule: PublicFieldRule,
): rule is { readonly arrayOf: PublicFieldRule } {
  return isRecord(rule) && Object.keys(rule).length === 1 && "arrayOf" in rule;
}

/**
 * Copies only explicitly allowlisted keys. Nested objects and arrays require
 * their own nested schema; setting a field rule to true only permits scalar
 * JSON values. Unknown keys are silently omitted.
 */
export function projectPublicObject(
  input: unknown,
  schema: PublicFieldSchema,
): Record<string, unknown> {
  if (!isRecord(input)) {
    throw new TypeError("Public listing payload must be a plain object.");
  }

  const output: Record<string, unknown> = Object.create(null);

  for (const [key, rule] of Object.entries(schema)) {
    if (!Object.prototype.hasOwnProperty.call(input, key)) continue;

    const value = input[key];

    if (rule === true) {
      if (
        value === null ||
        typeof value === "string" ||
        typeof value === "boolean" ||
        (typeof value === "number" && Number.isFinite(value))
      ) {
        output[key] = value;
      }
      continue;
    }

    if (isArrayRule(rule)) {
      if (!Array.isArray(value)) continue;
      const itemRule = rule.arrayOf;
      if (itemRule === true) {
        output[key] = value.filter(
          (item) =>
            item === null ||
            typeof item === "string" ||
            typeof item === "boolean" ||
            (typeof item === "number" && Number.isFinite(item)),
        );
      } else if (isRecord(itemRule)) {
        output[key] = value
          .filter(isRecord)
          .map((item) => projectPublicObject(item, itemRule as PublicFieldSchema));
      }
      continue;
    }

    if (isRecord(rule) && isRecord(value)) {
      output[key] = projectPublicObject(value, rule as PublicFieldSchema);
    }
  }

  return output;
}

/**
 * Unknown or invalid stored schema versions must never fall back to raw JSON.
 */
export function assertSupportedSchemaVersion(
  schemaVersion: number,
  supportedVersions: readonly number[],
): void {
  if (
    !Number.isInteger(schemaVersion) ||
    schemaVersion < 1 ||
    !supportedVersions.includes(schemaVersion)
  ) {
    throw new Error("Unsupported public listing schema version.");
  }
}
