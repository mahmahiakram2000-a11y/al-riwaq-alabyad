import "server-only";

import { Pool, type QueryResult, type QueryResultRow } from "pg";

const globalForRiwaqDb = globalThis as typeof globalThis & {
  riwaqPublicPool?: Pool;
  riwaqPublicDatabase?: PublicDatabaseQuery;
};

export interface PublicDatabaseQuery {
  query<T extends QueryResultRow = QueryResultRow>(
    text: string,
    values?: readonly unknown[],
  ): Promise<Pick<QueryResult<T>, "rows">>;
}

/**
 * Server-only, read-only application connection.
 *
 * The URL authenticates as riwaq_public_login, a NOINHERIT LOGIN role.
 * The connection may use Neon's transaction pooler, so SET ROLE must be
 * transaction-local and repeated for every query. A session-level SET ROLE
 * in an onConnect hook is not reliable with transaction pooling.
 * Never use an owner, admin, migration, or worker URL.
 */
export function getPublicDatabasePool(): PublicDatabaseQuery {
  if (!globalForRiwaqDb.riwaqPublicPool) {
    const connectionString = process.env.RIWAQ_PUBLIC_DATABASE_URL?.trim();

    if (!connectionString) {
      throw new Error(
        "RIWAQ_PUBLIC_DATABASE_URL is required to read the public catalogue.",
      );
    }

    globalForRiwaqDb.riwaqPublicPool = new Pool({
      connectionString,
      max: 3,
      connectionTimeoutMillis: 5_000,
      idleTimeoutMillis: 10_000,
      statement_timeout: 10_000,
      application_name: "al-riwaq-public-web",
    });
  }

  if (!globalForRiwaqDb.riwaqPublicDatabase) {
    const pool = globalForRiwaqDb.riwaqPublicPool;

    globalForRiwaqDb.riwaqPublicDatabase = {
      async query<T extends QueryResultRow = QueryResultRow>(
        text: string,
        values?: readonly unknown[],
      ): Promise<Pick<QueryResult<T>, "rows">> {
        const client = await pool.connect();

        try {
          await client.query("BEGIN");

          const identity = await client.query<{ session_user: string }>(
            "SELECT session_user",
          );

          if (identity.rows[0]?.session_user !== "riwaq_public_login") {
            throw new Error(
              "Public database pool must authenticate as riwaq_public_login.",
            );
          }

          await client.query("SET LOCAL ROLE riwaq_app_public");
          const result = await client.query<T>(text, values as unknown[] | undefined);
          await client.query("COMMIT");

          return { rows: result.rows };
        } catch (error) {
          try {
            await client.query("ROLLBACK");
          } catch {
            // Preserve the original query or authorization error.
          }
          throw error;
        } finally {
          client.release();
        }
      },
    };
  }

  return globalForRiwaqDb.riwaqPublicDatabase;
}
