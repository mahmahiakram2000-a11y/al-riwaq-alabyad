import type { Pool } from "pg";

export interface WorkerDatabase {
  query<T extends Record<string, unknown> = Record<string, unknown>>(
    sql: string,
    values?: unknown[],
  ): Promise<{ rows: T[] }>;
}

interface ClaimedJob extends Record<string, unknown> {
  claimed_job_id: string;
  attempt_id: string;
  claimed_job_type: string;
  claimed_lease_expires_at: string | Date;
}

export interface CompletionWorkerOptions {
  workerId: string;
  batchSize?: number;
  leaseSeconds?: number;
  maxBatches?: number;
  retryDelaySeconds?: number;
}

export interface CompletionWorkerResult {
  batchesClaimed: number;
  jobsClaimed: number;
  jobsFinished: number;
  jobsFailed: number;
  completedPeriods: number;
  reachedBatchLimit: boolean;
}

const CLAIM_SQL = `
  SELECT *
  FROM public.worker_claim_completion_jobs($1, $2, $3)
`;

const COMPLETE_EXPIRED_SQL = `
  SELECT public.worker_run_completion_sweep($1, $2) AS completed_count
`;

const FINISH_SQL = `
  SELECT public.worker_finish_completion_job($1, $2, $3, $4, $5, $6::jsonb, $7)
`;

function readPositiveInteger(
  value: number | undefined,
  fallback: number,
  name: string,
  minimum: number,
  maximum: number,
): number {
  const resolved = value ?? fallback;
  if (!Number.isInteger(resolved) || resolved < minimum || resolved > maximum) {
    throw new Error(`${name} must be an integer between ${minimum} and ${maximum}.`);
  }
  return resolved;
}

function errorMessage(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error);
  return message.slice(0, 2000);
}

/**
 * Runs only complete_period jobs.
 *
 * Each database call is its own short transaction/autocommit operation:
 * no transaction is held while the worker performs application-side work.
 * The expiration sweep is global, so it runs once per claimed batch, not once
 * for every queue row. The database functions remain authoritative for state
 * transitions and retry scheduling.
 */
export async function runCompletionWorker(
  database: WorkerDatabase,
  options: CompletionWorkerOptions,
): Promise<CompletionWorkerResult> {
  if (!options.workerId || !options.workerId.trim()) {
    throw new Error("workerId is required.");
  }
  if (options.workerId.length > 120) {
    throw new Error("workerId must not exceed 120 characters.");
  }

  const batchSize = readPositiveInteger(options.batchSize, 10, "batchSize", 1, 100);
  const leaseSeconds = readPositiveInteger(
    options.leaseSeconds,
    300,
    "leaseSeconds",
    30,
    3600,
  );
  const maxBatches = readPositiveInteger(options.maxBatches, 10, "maxBatches", 1, 100);
  const retryDelaySeconds = readPositiveInteger(
    options.retryDelaySeconds,
    300,
    "retryDelaySeconds",
    1,
    86400,
  );

  const result: CompletionWorkerResult = {
    batchesClaimed: 0,
    jobsClaimed: 0,
    jobsFinished: 0,
    jobsFailed: 0,
    completedPeriods: 0,
    reachedBatchLimit: false,
  };

  for (let batchNumber = 0; batchNumber < maxBatches; batchNumber += 1) {
    const claim = await database.query<ClaimedJob>(
      CLAIM_SQL,
      [options.workerId, batchSize, leaseSeconds],
    );
    const jobs = claim.rows as unknown as ClaimedJob[];

    if (jobs.length === 0) {
      return result;
    }

    // The SQL filter is the primary boundary; this check protects against a
    // future database-contract regression before any job is acknowledged.
    if (jobs.some((job) => job.claimed_job_type !== "complete_period")) {
      throw new Error("The queue returned a job outside the complete_period worker scope.");
    }

    result.batchesClaimed += 1;
    result.jobsClaimed += jobs.length;

    let completedCount = 0;
    let sweepError: unknown;
    let sweepErrorCode = "period_completion_failed";

    // Do not begin a potentially expensive global sweep when the lease is
    // already expired or has less than five seconds of safety margin.
    const leaseDeadlines = jobs.map((job) =>
      new Date(job.claimed_lease_expires_at).getTime(),
    );
    if (leaseDeadlines.some((deadline) => !Number.isFinite(deadline))) {
      throw new Error("The queue returned an invalid lease deadline.");
    }
    if (Math.min(...leaseDeadlines) <= Date.now() + 5_000) {
      sweepErrorCode = "worker_lease_too_close";
      sweepError = new Error(
        "The worker skipped this batch because its lease deadline was too close.",
      );
    } else {
      try {
        const sweep = await database.query(COMPLETE_EXPIRED_SQL, [
          jobs[0].claimed_job_id,
          jobs[0].attempt_id,
        ]);
        completedCount = Number(sweep.rows[0]?.completed_count ?? 0);
        if (!Number.isFinite(completedCount) || completedCount < 0) {
          throw new Error("The expiration sweep returned an invalid completed_count.");
        }
        result.completedPeriods += completedCount;
      } catch (error) {
        sweepError = error;
      }
    }

    // A successful sweep can complete several periods at once. Each claimed
    // queue row is still acknowledged individually against its own attempt.
    for (const job of jobs) {
      try {
        if (sweepError) {
          await database.query(FINISH_SQL, [
            job.claimed_job_id,
            job.attempt_id,
            false,
            sweepErrorCode,
            errorMessage(sweepError),
            JSON.stringify({ batch_job_count: jobs.length }),
            retryDelaySeconds,
          ]);
          result.jobsFailed += 1;
        } else {
          await database.query(FINISH_SQL, [
            job.claimed_job_id,
            job.attempt_id,
            true,
            null,
            null,
            JSON.stringify({
              batch_job_count: jobs.length,
              completed_periods: completedCount,
            }),
            retryDelaySeconds,
          ]);
        }
        result.jobsFinished += 1;
      } catch (error) {
        // Continue acknowledging the rest of the batch. A stale or expired
        // lease is rejected by the database; it must not be force-finished.
        result.jobsFailed += 1;
        console.error(
          `Could not finish scheduled job ${job.claimed_job_id}: ${errorMessage(error)}`,
        );
      }
    }
  }

  result.reachedBatchLimit = true;
  return result;
}

export function createWorkerDatabase(pool: Pool): WorkerDatabase {
  return {
    query: async <T extends Record<string, unknown>>(
      sql: string,
      values?: unknown[],
    ): Promise<{ rows: T[] }> => {
      const response = await pool.query(sql, values as never[] | undefined);
      return { rows: response.rows as T[] };
    },
  };
}
