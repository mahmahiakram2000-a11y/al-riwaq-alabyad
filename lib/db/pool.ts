import "server-only";

import { Pool } from "pg";

const globalForRiwaqDb = globalThis as typeof globalThis & {
  riwaqPublicPool?: Pool;
};

/**
 * Server-only, read-only application connection.
 *
 * The URL authenticates as riwaq_public_login, a NOINHERIT LOGIN role.
 * Each new pooled connection must switch to riwaq_app_public before it is
 * handed to application code. Never use an owner, admin, migration, or worker URL.
 */
export function getPublicDatabasePool(): Pool {
  const connectionString = process.env.RIWAQ_PUBLIC_DATABASE_URL?.trim();

  if (!connectionString) {
    throw new Error(
      "RIWAQ_PUBLIC_DATABASE_URL is required to read the public catalogue.",
    );
  }

  if (!globalForRiwaqDb.riwaqPublicPool) {
    globalForRiwaqDb.riwaqPublicPool = new Pool({
      connectionString,
      max: 3,
      connectionTimeoutMillis: 5_000,
      idleTimeoutMillis: 10_000,
      statement_timeout: 10_000,
      application_name: "al-riwaq-public-web",
      onConnect: async (client) => {
        const identity = await client.query<{ session_user: string }>(
          "SELECT session_user",
        );

        if (identity.rows[0]?.session_user !== "riwaq_public_login") {
          throw new Error(
            "Public database pool must authenticate as riwaq_public_login.",
          );
        }

        await client.query("SET ROLE riwaq_app_public");
      },
    });
  }

  return globalForRiwaqDb.riwaqPublicPool;
}
