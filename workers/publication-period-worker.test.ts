import assert from "node:assert/strict";
import test from "node:test";
import {
  runCompletionWorker,
  type WorkerDatabase,
} from "./publication-period-worker.js";

interface Call {
  sql: string;
  values?: unknown[];
}

class FakeDatabase implements WorkerDatabase {
  readonly calls: Call[] = [];
  private claimBatches: Record<string, unknown>[][];

  constructor(
    claimBatches: Record<string, unknown>[][],
    private readonly sweepResult: number | Error = 0,
  ) {
    this.claimBatches = [...claimBatches];
  }

  async query<T extends Record<string, unknown> = Record<string, unknown>>(
    sql: string,
    values?: unknown[],
  ): Promise<{ rows: T[] }> {
    this.calls.push({ sql, values });

    if (sql.includes("worker_claim_completion_jobs")) {
      return { rows: (this.claimBatches.shift() ?? []) as T[] };
    }

    if (sql.includes("worker_run_completion_sweep")) {
      if (this.sweepResult instanceof Error) throw this.sweepResult;
      return { rows: [{ completed_count: this.sweepResult }] as unknown as T[] };
    }

    if (sql.includes("worker_finish_completion_job")) {
      return { rows: [] as T[] };
    }

    throw new Error(`Unexpected SQL in test: ${sql}`);
  }
}

function job(
  id: string,
  leaseDeadline = new Date(Date.now() + 300_000),
): Record<string, unknown> {
  return {
    claimed_job_id: id,
    attempt_id: `attempt-${id}`,
    claimed_job_type: "complete_period",
    claimed_lease_expires_at: leaseDeadline.toISOString(),
  };
}

test("claims only completion jobs and runs one global sweep per batch", async () => {
  const database = new FakeDatabase([[job("job-1"), job("job-2")], []], 3);

  const result = await runCompletionWorker(database, { workerId: "test-worker" });

  assert.deepEqual(result, {
    batchesClaimed: 1,
    jobsClaimed: 2,
    jobsFinished: 2,
    jobsFailed: 0,
    completedPeriods: 3,
    reachedBatchLimit: false,
  });

  const claimCalls = database.calls.filter((call) =>
    call.sql.includes("worker_claim_completion_jobs"),
  );
  assert.equal(claimCalls.length, 2);
  assert.deepEqual(claimCalls[0].values, ["test-worker", 10, 300]);

  const sweepCalls = database.calls.filter((call) =>
    call.sql.includes("worker_run_completion_sweep"),
  );
  assert.equal(sweepCalls.length, 1);
  assert.deepEqual(sweepCalls[0].values, ["job-1", "attempt-job-1"]);

  const finishCalls = database.calls.filter((call) =>
    call.sql.includes("worker_finish_completion_job"),
  );
  assert.equal(finishCalls.length, 2);
  assert.equal(finishCalls[0].values?.[2], true);
  assert.deepEqual(JSON.parse(String(finishCalls[0].values?.[5])), {
    batch_job_count: 2,
    completed_periods: 3,
  });
});

test("records a retryable failure for every job when the sweep fails", async () => {
  const database = new FakeDatabase(
    [[job("job-1"), job("job-2")], []],
    new Error("database temporarily unavailable"),
  );

  const result = await runCompletionWorker(database, {
    workerId: "test-worker",
    retryDelaySeconds: 420,
  });

  assert.equal(result.jobsFinished, 2);
  assert.equal(result.jobsFailed, 2);

  const finishCalls = database.calls.filter((call) =>
    call.sql.includes("worker_finish_completion_job"),
  );
  assert.equal(finishCalls.length, 2);
  for (const call of finishCalls) {
    assert.equal(call.values?.[2], false);
    assert.equal(call.values?.[3], "period_completion_failed");
    assert.equal(call.values?.[6], 420);
  }
});

test("does not run the sweep when no due completion jobs are available", async () => {
  const database = new FakeDatabase([[]]);

  const result = await runCompletionWorker(database, { workerId: "test-worker" });

  assert.equal(result.jobsClaimed, 0);
  assert.equal(
    database.calls.some((call) => call.sql.includes("worker_run_completion_sweep")),
    false,
  );
});

test("stops after the configured maximum number of batches", async () => {
  const database = new FakeDatabase([[job("job-1")], [job("job-2")]], 1);

  const result = await runCompletionWorker(database, {
    workerId: "test-worker",
    maxBatches: 2,
  });

  assert.equal(result.batchesClaimed, 2);
  assert.equal(result.jobsFinished, 2);
  assert.equal(result.reachedBatchLimit, true);
});

test("rejects an invalid worker configuration before touching the database", async () => {
  const database = new FakeDatabase([[]]);

  await assert.rejects(
    () => runCompletionWorker(database, { workerId: "test-worker", leaseSeconds: 5 }),
    /leaseSeconds must be an integer/,
  );
  assert.equal(database.calls.length, 0);
});

test("defers a batch when its lease deadline is too close", async () => {
  const database = new FakeDatabase(
    [[job("job-expiring", new Date(Date.now() - 1_000))], []],
    9,
  );

  const result = await runCompletionWorker(database, { workerId: "test-worker" });

  assert.equal(result.jobsFinished, 1);
  assert.equal(result.jobsFailed, 1);
  assert.equal(result.completedPeriods, 0);
  assert.equal(
    database.calls.some((call) => call.sql.includes("worker_run_completion_sweep")),
    false,
  );

  const finishCall = database.calls.find((call) =>
    call.sql.includes("worker_finish_completion_job"),
  );
  assert.equal(finishCall?.values?.[2], false);
  assert.equal(finishCall?.values?.[3], "worker_lease_too_close");
});
