import type {
  PublicListingFilters,
  PublicListingsRepository,
} from "../db/public-listings-core";

const ALLOWED_PARAMETERS = new Set([
  "category",
  "wilaya",
  "commune",
  "limit",
  "offset",
]);

function jsonResponse(body: unknown, status: number): Response {
  return Response.json(body, {
    status,
    headers: {
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

function singleParameter(
  params: URLSearchParams,
  name: string,
): string | null {
  const values = params.getAll(name);
  if (values.length > 1) {
    throw new TypeError(`Parameter "${name}" must appear only once.`);
  }
  const value = values[0]?.trim();
  return value ? value : null;
}

function positiveInteger(
  value: string | null,
  name: string,
  fallback: number,
  maximum: number,
): number {
  if (value === null) return fallback;
  if (!/^(0|[1-9][0-9]*)$/.test(value)) {
    throw new TypeError(`Parameter "${name}" must be a whole number.`);
  }
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < (name === "limit" ? 1 : 0) || parsed > maximum) {
    throw new RangeError(`Parameter "${name}" is outside the allowed range.`);
  }
  return parsed;
}

export function parsePublicListingFilters(url: URL): PublicListingFilters {
  for (const key of url.searchParams.keys()) {
    if (!ALLOWED_PARAMETERS.has(key)) {
      throw new TypeError(`Unknown query parameter "${key}".`);
    }
  }

  const categorySlug = singleParameter(url.searchParams, "category");
  const wilayaCode = singleParameter(url.searchParams, "wilaya");
  const communeCode = singleParameter(url.searchParams, "commune");
  if (communeCode !== null && wilayaCode === null) {
    throw new TypeError("The commune filter requires a wilaya filter.");
  }
  const limit = positiveInteger(
    singleParameter(url.searchParams, "limit"),
    "limit",
    20,
    100,
  );
  const offset = positiveInteger(
    singleParameter(url.searchParams, "offset"),
    "offset",
    0,
    1_000_000,
  );

  return { categorySlug, wilayaCode, communeCode, limit, offset };
}

/**
 * Log only allow-listed diagnostic metadata. Never log error messages,
 * stack traces, SQL, connection details, or arbitrary driver properties.
 */
function logPublicListingsFailure(error: unknown): void {
  const rawName = error instanceof Error ? error.name : "UnknownError";
  const errorName = /^[A-Za-z][A-Za-z0-9_]{0,39}$/.test(rawName)
    ? rawName
    : "Error";
  const rawCode =
    typeof error === "object" && error !== null && "code" in error
      ? (error as { code?: unknown }).code
      : undefined;
  const errorCode =
    typeof rawCode === "string" && /^[A-Z0-9]{5}$/.test(rawCode)
      ? rawCode
      : undefined;

  console.error("[public-listings] request failed", {
    errorName,
    ...(errorCode ? { errorCode } : {}),
  });
}

/**
 * Creates a testable GET handler. Production supplies the server-only
 * repository factory; tests inject a fake repository and never open a DB connection.
 */
export function createPublicListingsGetHandler(
  getRepository: () => PublicListingsRepository,
): (request: Request) => Promise<Response> {
  return async (request: Request): Promise<Response> => {
    let filters: PublicListingFilters;

    try {
      filters = parsePublicListingFilters(new URL(request.url));
    } catch (error) {
      if (error instanceof TypeError || error instanceof RangeError) {
        return jsonResponse(
          { error: "invalid_query", message: error.message },
          400,
        );
      }
      return jsonResponse({ error: "bad_request" }, 400);
    }

    try {
      const repository = getRepository();
      const [page, total] = await Promise.all([
        repository.list(filters),
        repository.count(filters),
      ]);

      return jsonResponse(
        {
          data: page.items,
          pagination: {
            limit: page.limit,
            offset: page.offset,
            total,
            hasMore: page.offset + page.items.length < Number(total),
          },
        },
        200,
      );
    } catch (error) {
      logPublicListingsFailure(error);
      // Keep the public response generic; diagnostic metadata stays server-side.
      return jsonResponse(
        { error: "catalogue_unavailable", message: "تعذر تحميل العروض حالياً." },
        503,
      );
    }
  };
}
