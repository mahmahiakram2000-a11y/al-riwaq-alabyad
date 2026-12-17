import "server-only";

import { Pool } from "pg";

const globalForRiwaqDb = globalThis as typeof globalThis & {
  riwaqPublicPool?: Pool;
};

/**
 * Server-only, read-only application connection.
 * The connection role must be riwaq_app_public; never use an owner or admin URL.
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
    });
  }

  return globalForRiwaqDb.riwaqPublicPool;
}
