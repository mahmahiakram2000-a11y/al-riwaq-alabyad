import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { Pool, type PoolClient } from "pg";
import {
  runCompletionWorker,
} from "./publication-period-worker.js";

interface Fixture {
  listingId: string;
  periodId: string;
  requestId: string;
}

async function createFixture(
  client: PoolClient,
  category: { id: string; groupName: string; categoryName: string; code: string },
  adminId: string,
  label: string,
  periodStatus: "active" | "paused",
  secondsUntilEnd: number,
): Promise<Fixture> {
  const applicant = await client.query(
    `INSERT INTO applicants (full_name, phone_number)
     VALUES ($1, $2) RETURNING id`,
    [`Worker E2E ${label}`, `+21300000${Math.floor(Math.random() * 900 + 100)}`],
  );
  const applicantId = String(applicant.rows[0].id);

  const request = await client.query(
    `INSERT INTO requests (
       applicant_id, category_id, applicant_name_snapshot,
       applicant_phone_snapshot, applicant_role, group_name_snapshot,
       category_name_snapshot, category_code_snapshot, request_status
     )
     VALUES ($1, $2, $3, '+213000000000', 'owner', $4, $5, $6, 'approved')
     RETURNING id`,
    [
      applicantId,
      category.id,
      `Worker E2E ${label}`,
      category.groupName,
      category.categoryName,
      category.code,
    ],
  );
  const requestId = String(request.rows[0].id);

  const order = await client.query(
    `INSERT INTO payment_orders (
       request_id, duration_months, base_amount_dzd,
       discount_amount_dzd, total_amount_dzd
     )
     VALUES ($1, 6, 1000, 0, 1000) RETURNING id`,
    [requestId],
  );
  const orderId = String(order.rows[0].id);

  const payment = await client.query(
    `INSERT INTO payments (
       payment_order_id, amount_claimed_dzd, payment_method,
       payment_status, proof_submitted_at
     )
     VALUES ($1, 1000, 'bank_transfer', 'awaiting_verification', NOW())
     RETURNING id`,
    [orderId],
  );
  await client.query(
    `UPDATE payments
     SET payment_status = 'verified',
         verified_amount_dzd = 1000,
         verified_at = NOW(),
         verified_by = $2
     WHERE id = $1`,
    [payment.rows[0].id, adminId],
  );

  const listing = await client.query(
    `INSERT INTO listings (
       request_id, category_id, group_name_snapshot,
       category_name_snapshot, category_code_snapshot,
       title, description
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING id`,
    [
      requestId,
      category.id,
      category.groupName,
      category.categoryName,
      category.code,
      `Worker E2E listing ${label}`,
      "Disposable PostgreSQL integration fixture.",
    ],
  );
  const listingId = String(listing.rows[0].id);

  // The database correctly requires the first period to be inserted as
  // active and derives its dates from the paid duration. Insert it through
  // the real trigger path, then shape the disposable fixture's clock state.
  const period = await client.query(
    `INSERT INTO listing_periods (
       listing_id, period_number, payment_order_id, duration_months,
       period_status, last_actor_type, last_change_note
     )
     VALUES ($1, 1, $2, 6, 'active', 'system',
             'Worker end-to-end integration fixture')
     RETURNING id`,
    [listingId, orderId],
  );
  const periodId = String(period.rows[0].id);

  if (periodStatus === "paused") {
    await client.query(
      `SELECT pause_listing_period(
         $1, 'system', NULL, 'Paused period integration fixture'
       )`,
      [periodId],
    );
  } else if (secondsUntilEnd < 0) {
    // Simulate elapsed time only in this isolated CI database. Disable the
    // period date-integrity trigger for this one fixture update, then keep
    // the listing's denormalized expiry synchronized with the period.
    await client.query(
      "ALTER TABLE listing_periods DISABLE TRIGGER listing_periods_protect_integrity",
    );
    try {
      await client.query(
        `UPDATE listing_periods
         SET starts_at = NOW() - INTERVAL '2 days',
             ends_at = NOW() + ($2::integer * INTERVAL '1 second')
         WHERE id = $1`,
        [periodId, secondsUntilEnd],
      );
    } finally {
      await client.query(
        "ALTER TABLE listing_periods ENABLE TRIGGER listing_periods_protect_integrity",
      );
    }
    await client.query(
      `UPDATE listings
       SET expires_at = (
         SELECT ends_at FROM listing_periods WHERE id = $1
       )
       WHERE id = $2`,
      [periodId, listingId],
    );
  }

  return { listingId, periodId, requestId };
}

async function expectPermissionDenied(
  client: PoolClient,
  sql: string,
  description: string,
): Promise<void> {
  try {
    await client.query(sql);
  } catch (error) {
    if (
      error !== null &&
      typeof error === "object" &&
      "code" in error &&
      error.code === "42501"
    ) {
      return;
    }
    throw error;
  }
  throw new Error(`The worker login unexpectedly succeeded: ${description}`);
}

async function main(): Promise<void> {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is required for the PostgreSQL worker integration test.");
  }

  const pool = new Pool({
    connectionString,
    max: 2,
    application_name: "al-riwaq-worker-e2e-test",
  });

  let workerClient: PoolClient | undefined;
  let workerPool: Pool | undefined;
  let temporaryLoginRole: string | undefined;
  try {
    const setupClient = await pool.connect();
    let fixtures: { due: Fixture; future: Fixture; paused: Fixture };
    try {
      await setupClient.query("BEGIN");
      const admin = await setupClient.query(
        `INSERT INTO admin_users (email, display_name, auth_provider, auth_subject)
         VALUES ($1, 'Worker E2E Test Owner', 'other', $2)
         RETURNING id`,
        [`worker-e2e-${randomUUID()}@example.invalid`, `worker-e2e-${randomUUID()}`],
      );
      const adminId = String(admin.rows[0].id);
      const ownerRole = await setupClient.query(
        "SELECT id FROM admin_roles WHERE role_key = 'owner'",
      );
      assert.equal(ownerRole.rows.length, 1, "Seeded owner role must exist.");
      await setupClient.query(
        "INSERT INTO admin_user_roles (admin_user_id, admin_role_id) VALUES ($1, $2)",
        [adminId, ownerRole.rows[0].id],
      );
      await setupClient.query(
        "SELECT set_config('app.admin_user_id', $1, TRUE)",
        [adminId],
      );
      await setupClient.query(
        "SELECT set_config('app.status_change_reason', 'Worker end-to-end integration fixture', TRUE)",
      );

      const categoryResult = await setupClient.query(
        `SELECT section.id, parent.name AS group_name,
                section.name AS category_name, section.code
         FROM categories section
         JOIN categories parent ON parent.id = section.parent_id
         WHERE section.type = 'section' AND section.code = 'LU'
           AND parent.type = 'group'`,
      );
      assert.equal(categoryResult.rows.length, 1, "Seeded LU category must exist.");
      const category = {
        id: String(categoryResult.rows[0].id),
        groupName: String(categoryResult.rows[0].group_name),
        categoryName: String(categoryResult.rows[0].category_name),
        code: String(categoryResult.rows[0].code),
      };

      fixtures = {
        due: await createFixture(
          setupClient, category, adminId, "expired-active", "active", -120,
        ),
        future: await createFixture(
          setupClient, category, adminId, "future-active", "active", 31 * 86400,
        ),
        paused: await createFixture(
          setupClient, category, adminId, "expired-paused", "paused", -120,
        ),
      };

      await setupClient.query(
        `INSERT INTO attachments (
           request_id, listing_id, attachment_type, visibility,
           file_name, storage_path, mime_type, file_size_bytes, is_primary
         )
         VALUES ($1, $2, 'listing_image', 'public',
                 'worker-e2e.jpg', $3, 'image/jpeg', 1024, TRUE)`,
        [
          fixtures.due.requestId,
          fixtures.due.listingId,
          `worker-e2e/${fixtures.due.listingId}/image.jpg`,
        ],
      );

      // Make future reminder rows immediately claimable by a generic notification
      // worker. The completion worker must still leave them untouched.
      await setupClient.query(
        `UPDATE scheduled_jobs
         SET available_at = NOW()
         WHERE listing_period_id = $1
           AND job_type = 'send_notification'
           AND job_status = 'pending'`,
        [fixtures.future.periodId],
      );

      await setupClient.query("COMMIT");
    } catch (error) {
      await setupClient.query("ROLLBACK");
      throw error;
    } finally {
      setupClient.release();
    }

    const dueJobBefore = await pool.query(
      `SELECT id, job_status
       FROM scheduled_jobs
       WHERE listing_period_id = $1 AND job_type = 'complete_period'`,
      [fixtures.due.periodId],
    );
    assert.equal(dueJobBefore.rows.length, 1, "Period trigger must enqueue exactly one completion job.");
    assert.equal(dueJobBefore.rows[0].job_status, "pending");

    const futureNotificationsBefore = await pool.query(
      `SELECT count(*)::integer AS count
       FROM scheduled_jobs j
       JOIN notification_outbox n ON n.scheduled_job_id = j.id
       WHERE j.listing_period_id = $1
         AND j.job_type = 'send_notification'
         AND j.job_status = 'pending'
         AND n.delivery_status = 'pending'
         AND j.available_at <= NOW()`,
      [fixtures.future.periodId],
    );
    assert.equal(
      Number(futureNotificationsBefore.rows[0].count),
      2,
      "Fixture must contain two due-to-claim notification jobs.",
    );

    // Provision a disposable LOGIN role exactly as a future production
    // connection account would be provisioned. The random identifier and
    // password contain only SQL-safe characters and never leave this process.
    temporaryLoginRole = `riwaq_period_worker_test_${randomUUID().replaceAll("-", "")}`;
    const temporaryPassword = randomUUID().replaceAll("-", "");
    const databaseNameResult = await pool.query("SELECT current_database() AS name");
    const databaseName = String(databaseNameResult.rows[0].name).replaceAll('"', '""');

    await pool.query(
      `CREATE ROLE ${temporaryLoginRole}
       LOGIN INHERIT NOSUPERUSER NOCREATEDB NOCREATEROLE
       NOREPLICATION NOBYPASSRLS CONNECTION LIMIT 2
       PASSWORD '${temporaryPassword}'`,
    );
    await pool.query(
      `GRANT CONNECT ON DATABASE "${databaseName}" TO ${temporaryLoginRole}`,
    );
    await pool.query(
      `GRANT riwaq_period_worker TO ${temporaryLoginRole}
       WITH INHERIT TRUE, SET FALSE, ADMIN FALSE`,
    );

    const loginContract = await pool.query(
      `SELECT r.rolcanlogin, r.rolinherit, r.rolsuper, r.rolcreatedb,
              r.rolcreaterole, r.rolreplication, r.rolbypassrls,
              r.rolconnlimit,
              count(m.roleid)::integer AS membership_count,
              bool_and(parent.rolname = 'riwaq_period_worker') AS only_worker_membership,
              bool_and(m.inherit_option) AS inherits_worker_role,
              bool_and(NOT m.set_option) AS cannot_set_worker_role,
              bool_and(NOT m.admin_option) AS cannot_administer_membership
       FROM pg_roles r
       LEFT JOIN pg_auth_members m ON m.member = r.oid
       LEFT JOIN pg_roles parent ON parent.oid = m.roleid
       WHERE r.rolname = $1
       GROUP BY r.oid, r.rolcanlogin, r.rolinherit, r.rolsuper,
                r.rolcreatedb, r.rolcreaterole, r.rolreplication,
                r.rolbypassrls, r.rolconnlimit`,
      [temporaryLoginRole],
    );
    const login = loginContract.rows[0];
    assert.equal(login?.rolcanlogin, true);
    assert.equal(login?.rolinherit, true);
    assert.equal(login?.rolsuper, false);
    assert.equal(login?.rolcreatedb, false);
    assert.equal(login?.rolcreaterole, false);
    assert.equal(login?.rolreplication, false);
    assert.equal(login?.rolbypassrls, false);
    assert.equal(login?.rolconnlimit, 2);
    assert.equal(Number(login?.membership_count), 1);
    assert.equal(login?.only_worker_membership, true);
    assert.equal(login?.inherits_worker_role, true);
    assert.equal(login?.cannot_set_worker_role, true);
    assert.equal(login?.cannot_administer_membership, true);

    const loginUrl = new URL(connectionString);
    loginUrl.username = temporaryLoginRole;
    loginUrl.password = temporaryPassword;
    workerPool = new Pool({
      connectionString: loginUrl.toString(),
      max: 1,
      application_name: "al-riwaq-period-worker-login-e2e",
    });
    workerClient = await workerPool.connect();

    const identity = await workerClient.query(
      "SELECT current_user AS current_user, session_user AS session_user",
    );
    assert.equal(identity.rows[0]?.current_user, temporaryLoginRole);
    assert.equal(identity.rows[0]?.session_user, temporaryLoginRole);
    const inheritedRole = await workerClient.query(
      "SELECT pg_has_role(current_user, 'riwaq_period_worker', 'USAGE') AS inherited",
    );
    assert.equal(inheritedRole.rows[0]?.inherited, true);

    // The login inherits only the approved wrapper EXECUTE grants. It must
    // not be able to inspect application data or alter database security.
    for (const [sql, description] of [
      ["SELECT * FROM public.applicants LIMIT 1", "read applicants"],
      ["SELECT * FROM public.requests LIMIT 1", "read requests"],
      ["SELECT * FROM public.payments LIMIT 1", "read payments"],
      ["SELECT * FROM public.payment_orders LIMIT 1", "read payment orders"],
      ["SELECT * FROM public.admin_users LIMIT 1", "read admin users"],
      ["SELECT * FROM public.status_history LIMIT 1", "read status history"],
      ["SELECT * FROM public.listings LIMIT 1", "read listings directly"],
      ["SELECT public.claim_scheduled_jobs('login-test', 1, 300, 'complete_period')", "call generic claim"],
      ["SELECT public.complete_expired_listing_periods()", "call raw completion sweep"],
      ["SELECT public.finish_scheduled_job(NULL, NULL, TRUE)", "call generic finish"],
      ["SELECT public.prepare_notification_dispatch(NULL, NULL, 'login-test')", "authorize notification dispatch"],
      ["CREATE TABLE public.worker_login_must_not_create(id integer)", "create a table"],
      ["CREATE ROLE worker_login_must_not_create", "create a role"],
      ["CREATE DATABASE worker_login_must_not_create", "create a database"],
      ["SET ROLE riwaq_period_worker", "switch into the worker group role"],
    ] as const) {
      await expectPermissionDenied(workerClient, sql, description);
    }

    const workerDatabase = {
      query: async <T extends Record<string, unknown> = Record<string, unknown>>(
        sql: string,
        values?: unknown[],
      ): Promise<{ rows: T[] }> => {
        const result = await workerClient!.query(sql, values as never[] | undefined);
        return { rows: result.rows as T[] };
      },
    };

    const firstRun = await runCompletionWorker(workerDatabase, {
      workerId: `e2e-completion-${randomUUID()}`,
      batchSize: 10,
      leaseSeconds: 300,
      maxBatches: 2,
      retryDelaySeconds: 60,
    });

    assert.equal(firstRun.jobsClaimed, 1, "Only the expired active completion job should be claimed.");
    assert.equal(firstRun.jobsFinished, 1);
    assert.equal(firstRun.jobsFailed, 0);
    assert.equal(firstRun.completedPeriods, 1);

    const dueState = await pool.query(
      `SELECT lp.period_status, l.listing_status
       FROM listing_periods lp
       JOIN listings l ON l.id = lp.listing_id
       WHERE lp.id = $1`,
      [fixtures.due.periodId],
    );
    assert.equal(dueState.rows[0]?.period_status, "completed");
    assert.equal(dueState.rows[0]?.listing_status, "expired");

    const completedEventCount = await pool.query(
      `SELECT count(*)::integer AS count
       FROM listing_period_events
       WHERE listing_period_id = $1 AND event_type = 'completed'`,
      [fixtures.due.periodId],
    );
    assert.equal(Number(completedEventCount.rows[0].count), 1);

    const imageState = await pool.query(
      `SELECT visibility FROM attachments WHERE listing_id = $1`,
      [fixtures.due.listingId],
    );
    assert.equal(imageState.rows[0]?.visibility, "private");

    const completionState = await pool.query(
      `SELECT j.job_status, a.attempt_status
       FROM scheduled_jobs j
       JOIN scheduled_job_attempts a ON a.job_id = j.id
       WHERE j.listing_period_id = $1 AND j.job_type = 'complete_period'`,
      [fixtures.due.periodId],
    );
    assert.equal(completionState.rows[0]?.job_status, "completed");
    assert.equal(completionState.rows[0]?.attempt_status, "succeeded");

    const futureState = await pool.query(
      `SELECT lp.period_status, l.listing_status
       FROM listing_periods lp
       JOIN listings l ON l.id = lp.listing_id
       WHERE lp.id = $1`,
      [fixtures.future.periodId],
    );
    assert.equal(futureState.rows[0]?.period_status, "active");
    assert.equal(futureState.rows[0]?.listing_status, "published");

    const pausedState = await pool.query(
      `SELECT lp.period_status, l.listing_status
       FROM listing_periods lp
       JOIN listings l ON l.id = lp.listing_id
       WHERE lp.id = $1`,
      [fixtures.paused.periodId],
    );
    assert.equal(pausedState.rows[0]?.period_status, "paused");
    assert.equal(pausedState.rows[0]?.listing_status, "paused");

    const untouchedNotifications = await pool.query(
      `SELECT count(*)::integer AS count
       FROM scheduled_jobs j
       JOIN notification_outbox n ON n.scheduled_job_id = j.id
       WHERE j.listing_period_id = $1
         AND j.job_type = 'send_notification'
         AND j.job_status = 'pending'
         AND j.attempt_count = 0
         AND j.locked_by IS NULL
         AND n.delivery_status = 'pending'`,
      [fixtures.future.periodId],
    );
    assert.equal(
      Number(untouchedNotifications.rows[0].count),
      2,
      "Completion worker must not claim or alter notification jobs.",
    );

    const secondRun = await runCompletionWorker(workerDatabase, {
      workerId: `e2e-repeat-${randomUUID()}`,
      batchSize: 10,
      leaseSeconds: 300,
      maxBatches: 2,
      retryDelaySeconds: 60,
    });
    assert.equal(secondRun.jobsClaimed, 0, "A repeated run must not reclaim completed work.");

    const completedEventCountAfterRepeat = await pool.query(
      `SELECT count(*)::integer AS count
       FROM listing_period_events
       WHERE listing_period_id = $1 AND event_type = 'completed'`,
      [fixtures.due.periodId],
    );
    assert.equal(Number(completedEventCountAfterRepeat.rows[0].count), 1);

    console.log(JSON.stringify({
      ok: true,
      firstRun,
      secondRun,
      verified: [
        "period trigger enqueued the due completion job",
        "real TypeScript worker claimed and completed the period",
        "database triggers expired the listing and privatized its image",
        "completion event and job attempt were recorded exactly once",
        "future and paused periods were preserved",
        "notification jobs were not claimed by the completion worker",
        "repeated worker execution was idempotent",
        "worker ran through an independent PostgreSQL LOGIN connection",
        "login inherited only the worker group with INHERIT and without SET or ADMIN",
        "login was denied direct sensitive-data access and database/role creation",
        "login was denied generic queue and notification-dispatch functions",
      ],
    }, null, 2));
  } finally {
    if (workerClient) workerClient.release();
    if (workerPool) await workerPool.end();
    if (temporaryLoginRole) {
      await pool.query(
        "SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE usename = $1",
        [temporaryLoginRole],
      );
      const cleanupDatabase = await pool.query("SELECT current_database() AS name");
      const cleanupDatabaseName = String(cleanupDatabase.rows[0].name).replaceAll('"', '""');
      await pool.query(
        `REVOKE CONNECT ON DATABASE "${cleanupDatabaseName}" FROM ${temporaryLoginRole}`,
      );
      await pool.query(`REVOKE riwaq_period_worker FROM ${temporaryLoginRole}`);
      await pool.query(`DROP ROLE IF EXISTS ${temporaryLoginRole}`);
    }
    await pool.end();
  }
}

main().catch((error: unknown) => {
  console.error("Completion worker PostgreSQL integration test failed:", error);
  process.exitCode = 1;
});
