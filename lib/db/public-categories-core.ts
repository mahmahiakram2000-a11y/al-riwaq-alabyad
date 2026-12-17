import type { QueryResultRow } from "pg";

export interface PublicCategory extends QueryResultRow {
  id: string;
  name: string;
  slug: string;
  type: "group" | "section";
  parent_id: string | null;
  code: string | null;
  description: string | null;
  sort_order: number;
}

export interface CatalogueQuery {
  query<T extends QueryResultRow = QueryResultRow>(
    text: string,
  ): Promise<{ rows: T[] }>;
}

const EXPECTED_DATABASE_ROLE = "riwaq_app_public";
const CURRENT_ROLE_SQL = "SELECT current_user AS role";

const PUBLIC_CATEGORIES_SQL = `
  SELECT
    id,
    name,
    slug,
    type,
    parent_id,
    code,
    description,
    sort_order
  FROM app_api.public_categories()
`;

/** Fetches only the curated public category fields exposed by app_api. */
export async function fetchPublicCategories(
  database: CatalogueQuery,
): Promise<PublicCategory[]> {
  const identity = await database.query<{ role: string }>(CURRENT_ROLE_SQL);
  if (identity.rows[0]?.role !== EXPECTED_DATABASE_ROLE) {
    throw new Error(
      `Public catalogue connection must use ${EXPECTED_DATABASE_ROLE}; refusing database access.`,
    );
  }

  const result = await database.query<PublicCategory>(PUBLIC_CATEGORIES_SQL);
  return result.rows;
}

export { CURRENT_ROLE_SQL, EXPECTED_DATABASE_ROLE, PUBLIC_CATEGORIES_SQL };
