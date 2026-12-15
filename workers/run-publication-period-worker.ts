import { randomUUID } from "node:crypto";
import { hostname } from "node:os";
import { Pool } from "pg";
import { createWorkerDatabase, runCompletionWorker } from "./publication-period-worker.js";

function envInteger(name: string, fallback: number): number {
  const raw = process.env[name];
  if (raw === undefined || raw.trim() === "") return fallback;
  const value = Number(raw);
  if (!Number.isInteger(value)) {
    throw new Error(`${name} must be an integer.`);
  }
  return value;
}

async function main(): Promise<void> {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is required; do not place database credentials in source files.");
  }

  const workerId =
    process.env.WORKER_ID?.trim() ||
    `complete-period-${hostname()}-${process.pid}-${randomUUID().slice(0, 8)}`;

  const pool = new Pool({
    connectionString,
    max: 1,
    connectionTimeoutMillis: 10_000,
    idleTimeoutMillis: 10_000,
    application_name: "al-riwaq-complete-period-worker",
  });

  try {
    const result = await runCompletionWorker(createWorkerDatabase(pool), {
      workerId,
      batchSize: envInteger("WORKER_BATCH_SIZE", 10),
      leaseSeconds: envInteger("WORKER_LEASE_SECONDS", 300),
      maxBatches: envInteger("WORKER_MAX_BATCHES", 10),
      retryDelaySeconds: envInteger("WORKER_RETRY_DELAY_SECONDS", 300),
    });

    console.log(JSON.stringify(result, null, 2));
    if (result.jobsFailed > 0) process.exitCode = 1;
    if (result.reachedBatchLimit) {
      console.warn("Worker reached WORKER_MAX_BATCHES; run it again to process remaining due work.");
    }
  } finally {
    await pool.end();
  }
}

main().catch((error: unknown) => {
  console.error("Publication-period worker failed:", error);
  process.exitCode = 1;
});
