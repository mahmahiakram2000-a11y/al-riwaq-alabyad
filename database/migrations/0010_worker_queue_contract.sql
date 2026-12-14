-- Al-Riwaq Al-Abyad
-- Worker-facing queue contract: job-type filtering, lease deadline return,
-- and expiration-before-reminder precedence. Apply after 0001-0009.

DROP FUNCTION claim_scheduled_jobs(VARCHAR, INTEGER, INTEGER);

CREATE OR REPLACE FUNCTION claim_scheduled_jobs(
  p_worker_id VARCHAR(120),
  p_limit INTEGER DEFAULT 10,
  p_lease_seconds INTEGER DEFAULT 300,
  p_job_type VARCHAR(40) DEFAULT NULL
)
RETURNS TABLE(
  claimed_job_id UUID,
  attempt_id UUID,
  claimed_job_type VARCHAR(40),
  claimed_listing_id UUID,
  claimed_period_id UUID,
  claimed_scheduled_for TIMESTAMPTZ,
  claimed_payload JSONB,
  claimed_attempt_number INTEGER,
  claimed_lease_expires_at TIMESTAMPTZ
)
LANGUAGE plpgsql
AS $$
DECLARE
  expired_job RECORD;
  expired_outbox notification_outbox%ROWTYPE;
  candidate RECORD;
  next_attempt INTEGER;
  new_attempt_id UUID;
BEGIN
  IF p_worker_id IS NULL OR btrim(p_worker_id) = '' THEN
    RAISE EXCEPTION 'Worker identifier is required.';
  END IF;
  IF p_limit < 1 OR p_limit > 100 THEN
    RAISE EXCEPTION 'Claim limit must be between 1 and 100.';
  END IF;
  IF p_lease_seconds < 30 OR p_lease_seconds > 3600 THEN
    RAISE EXCEPTION 'Lease must be between 30 and 3600 seconds.';
  END IF;
  IF p_job_type IS NOT NULL AND p_job_type NOT IN ('complete_period', 'send_notification') THEN
    RAISE EXCEPTION 'Unsupported scheduled job type filter.';
  END IF;
  -- Reap expired leases in the same lock order used by preparation/finish:
  -- job -> outbox -> attempt. This avoids a job/outbox lock inversion.
  FOR expired_job IN
    SELECT j.id, j.job_type, j.attempt_count, j.max_attempts
    FROM scheduled_jobs j
    WHERE j.job_status = 'processing'
      AND j.lease_expires_at <= NOW()
      AND (p_job_type IS NULL OR j.job_type = p_job_type)
    ORDER BY j.id
    FOR UPDATE OF j SKIP LOCKED
  LOOP
    IF expired_job.job_type = 'send_notification' THEN
      SELECT n.* INTO expired_outbox
      FROM notification_outbox n
      WHERE n.scheduled_job_id = expired_job.id
      FOR UPDATE;

      IF FOUND AND expired_outbox.delivery_status = 'processing' THEN
        UPDATE notification_outbox
        SET delivery_status = 'unknown',
            last_error = 'Worker lease expired after dispatch authorization; provider outcome is unknown.',
            updated_at = NOW()
        WHERE id = expired_outbox.id;

        UPDATE scheduled_job_attempts
        SET attempt_status = 'unknown',
            finished_at = NOW(),
            error_code = 'dispatch_outcome_unknown',
            error_message = 'Dispatch had been authorized; automatic resend was prevented.'
        WHERE job_id = expired_job.id
          AND attempt_number = expired_job.attempt_count
          AND attempt_status = 'started';

        UPDATE scheduled_jobs
        SET job_status = 'completed',
            completed_at = NOW(),
            locked_at = NULL,
            locked_by = NULL,
            last_error = 'Notification dispatch outcome is unknown; automatic resend was prevented.',
            updated_at = NOW()
        WHERE id = expired_job.id;
        CONTINUE;
      ELSIF FOUND AND expired_outbox.delivery_status IN ('sent', 'unknown') THEN
        UPDATE scheduled_job_attempts
        SET attempt_status = CASE
              WHEN expired_outbox.delivery_status = 'sent' THEN 'succeeded'
              ELSE 'unknown'
            END,
            finished_at = NOW(),
            error_code = 'outbox_already_terminal',
            error_message = 'The outbox record was already terminal when the lease expired.'
        WHERE job_id = expired_job.id
          AND attempt_number = expired_job.attempt_count
          AND attempt_status = 'started';

        UPDATE scheduled_jobs
        SET job_status = 'completed',
            completed_at = NOW(),
            locked_at = NULL,
            locked_by = NULL,
            updated_at = NOW()
        WHERE id = expired_job.id;
        CONTINUE;
      ELSIF FOUND AND expired_outbox.delivery_status IN ('cancelled', 'skipped') THEN
        UPDATE scheduled_job_attempts
        SET attempt_status = 'cancelled',
            finished_at = NOW(),
            error_code = 'outbox_terminal',
            error_message = 'The notification was already cancelled or skipped.'
        WHERE job_id = expired_job.id
          AND attempt_number = expired_job.attempt_count
          AND attempt_status = 'started';

        UPDATE scheduled_jobs
        SET job_status = 'cancelled',
            completed_at = NULL,
            locked_at = NULL,
            locked_by = NULL,
            updated_at = NOW()
        WHERE id = expired_job.id;
        CONTINUE;
      END IF;
    END IF;

    IF expired_job.attempt_count >= expired_job.max_attempts THEN
      UPDATE scheduled_job_attempts
      SET attempt_status = 'abandoned',
          finished_at = NOW(),
          error_code = 'max_attempts_reached',
          error_message = 'Worker lease expired after the maximum number of attempts.'
      WHERE job_id = expired_job.id
        AND attempt_number = expired_job.attempt_count
        AND attempt_status = 'started';

      UPDATE scheduled_jobs
      SET job_status = 'failed',
          locked_at = NULL,
          locked_by = NULL,
          last_error = COALESCE(last_error, 'Worker lease expired after maximum attempts.'),
          updated_at = NOW()
      WHERE id = expired_job.id;
    ELSE
      UPDATE scheduled_job_attempts
      SET attempt_status = 'abandoned',
          finished_at = NOW(),
          error_code = 'lease_expired',
          error_message = 'Previous worker lease expired before dispatch authorization.'
      WHERE job_id = expired_job.id
        AND attempt_number = expired_job.attempt_count
        AND attempt_status = 'started';
    END IF;
  END LOOP;

  FOR candidate IN
    SELECT j.*
    FROM scheduled_jobs j
    WHERE (
      (j.job_status IN ('pending', 'failed')
        AND j.available_at <= NOW()
        AND j.attempt_count < j.max_attempts)
      OR
      (j.job_status = 'processing'
        AND j.lease_expires_at <= NOW()
        AND j.attempt_count < j.max_attempts)
    )
    AND (p_job_type IS NULL OR j.job_type = p_job_type)
    AND (
      j.job_type <> 'send_notification'
      OR EXISTS (
        SELECT 1 FROM notification_outbox n
        WHERE n.scheduled_job_id = j.id
          AND n.delivery_status IN ('pending', 'failed')
      )
    )
    ORDER BY j.available_at, j.scheduled_for, j.created_at, j.id
    LIMIT p_limit
    FOR UPDATE OF j SKIP LOCKED
  LOOP
    IF candidate.job_status = 'processing' THEN
      UPDATE scheduled_job_attempts
      SET attempt_status = 'abandoned',
          finished_at = NOW(),
          error_code = 'lease_expired',
          error_message = 'Previous worker lease expired before dispatch authorization.'
      WHERE job_id = candidate.id
        AND attempt_number = candidate.attempt_count
        AND attempt_status = 'started';
    END IF;

    next_attempt := candidate.attempt_count + 1;

    UPDATE scheduled_jobs
    SET job_status = 'processing',
        attempt_count = next_attempt,
        locked_at = NOW(),
        locked_by = p_worker_id,
        lease_expires_at = NOW() + make_interval(secs => p_lease_seconds),
        updated_at = NOW()
    WHERE id = candidate.id;

    INSERT INTO scheduled_job_attempts(job_id, attempt_number, worker_id)
    VALUES (candidate.id, next_attempt, p_worker_id)
    RETURNING id INTO new_attempt_id;

    claimed_job_id := candidate.id;
    attempt_id := new_attempt_id;
    claimed_job_type := candidate.job_type;
    claimed_listing_id := candidate.listing_id;
    claimed_period_id := candidate.listing_period_id;
    claimed_scheduled_for := candidate.scheduled_for;
    claimed_payload := candidate.payload;
    claimed_attempt_number := next_attempt;
    claimed_lease_expires_at := NOW() + make_interval(secs => p_lease_seconds);
    RETURN NEXT;
  END LOOP;
END;
$$;

COMMENT ON FUNCTION claim_scheduled_jobs(VARCHAR, INTEGER, INTEGER, VARCHAR) IS
  'Claims due jobs of an optional type using SKIP LOCKED, records attempts, and returns the exact lease deadline.';

CREATE OR REPLACE FUNCTION prepare_notification_dispatch(
  p_job_id UUID,
  p_attempt_id UUID,
  p_worker_id VARCHAR(120)
)
RETURNS TABLE(
  ready BOOLEAN,
  decision VARCHAR(40),
  notification_id UUID,
  listing_number VARCHAR(20),
  recipient_phone VARCHAR(40),
  template_key VARCHAR(100),
  days_before INTEGER,
  period_ends_at TIMESTAMPTZ
)
LANGUAGE plpgsql
AS $$
DECLARE
  v_listing_id UUID;
  v_period_id UUID;
  v_request_id UUID;
  v_listing_status VARCHAR(30);
  v_period_status VARCHAR(20);
  v_period_listing_id UUID;
  v_period_end TIMESTAMPTZ;
  v_expected_at TIMESTAMPTZ;
  v_phone VARCHAR(40);
  v_listing_number VARCHAR(20);
  v_job scheduled_jobs%ROWTYPE;
  v_outbox notification_outbox%ROWTYPE;
  v_attempt scheduled_job_attempts%ROWTYPE;
BEGIN
  ready := FALSE;
  decision := 'not_found';
  notification_id := NULL;
  listing_number := NULL;
  recipient_phone := NULL;
  template_key := NULL;
  days_before := NULL;
  period_ends_at := NULL;

  IF p_job_id IS NULL OR p_attempt_id IS NULL THEN
    RAISE EXCEPTION 'Job and attempt identifiers are required.';
  END IF;
  IF p_worker_id IS NULL OR btrim(p_worker_id) = '' THEN
    RAISE EXCEPTION 'Worker identifier is required.';
  END IF;
  -- Read immutable job links first, without taking a job lock.
  SELECT j.listing_id, j.listing_period_id
  INTO v_listing_id, v_period_id
  FROM scheduled_jobs j
  WHERE j.id = p_job_id
    AND j.job_type = 'send_notification';

  IF NOT FOUND THEN
    decision := 'not_notification_job';
    RETURN NEXT;
    RETURN;
  END IF;

  -- Global lock order: listing, then period, then queue job.
  SELECT l.request_id, l.listing_number, l.listing_status
  INTO v_request_id, v_listing_number, v_listing_status
  FROM listings l
  WHERE l.id = v_listing_id
  FOR UPDATE;

  IF NOT FOUND THEN
    decision := 'listing_missing';
    RETURN NEXT;
    RETURN;
  END IF;

  SELECT lp.listing_id, lp.period_status, lp.ends_at
  INTO v_period_listing_id, v_period_status, v_period_end
  FROM listing_periods lp
  WHERE lp.id = v_period_id
  FOR UPDATE;

  IF NOT FOUND OR v_period_listing_id IS DISTINCT FROM v_listing_id THEN
    decision := 'period_missing';
    RETURN NEXT;
    RETURN;
  END IF;

  SELECT j.* INTO v_job
  FROM scheduled_jobs j
  WHERE j.id = p_job_id
  FOR UPDATE;

  IF NOT FOUND THEN
    decision := 'job_missing';
    RETURN NEXT;
    RETURN;
  END IF;

  -- Outbox is locked before the attempt to keep a consistent lock order.
  SELECT n.* INTO v_outbox
  FROM notification_outbox n
  WHERE n.scheduled_job_id = p_job_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'The notification outbox record is missing for job %.', p_job_id;
  END IF;

  SELECT a.* INTO v_attempt
  FROM scheduled_job_attempts a
  WHERE a.id = p_attempt_id
    AND a.job_id = p_job_id
  FOR UPDATE;

  IF NOT FOUND THEN
    decision := 'attempt_missing';
    RETURN NEXT;
    RETURN;
  END IF;

  IF v_job.job_status <> 'processing'
     OR v_job.locked_by IS DISTINCT FROM p_worker_id
     OR v_job.attempt_count IS DISTINCT FROM v_attempt.attempt_number
     OR v_attempt.attempt_status <> 'started'
     OR v_attempt.worker_id IS DISTINCT FROM p_worker_id THEN
    decision := 'stale_attempt';
    RETURN NEXT;
    RETURN;
  END IF;

  IF v_job.lease_expires_at IS NULL
     OR v_job.lease_expires_at <= clock_timestamp() THEN
    UPDATE scheduled_job_attempts
    SET attempt_status = 'abandoned',
        finished_at = NOW(),
        error_code = 'lease_expired',
        error_message = 'The worker lease expired before dispatch authorization.'
    WHERE id = p_attempt_id
      AND attempt_status = 'started';

    UPDATE scheduled_jobs
    SET job_status = 'failed',
        locked_at = NULL,
        locked_by = NULL,
        available_at = NOW() + INTERVAL '30 seconds',
        last_error = 'Worker lease expired before notification dispatch authorization.',
        updated_at = NOW()
    WHERE id = p_job_id
      AND job_status = 'processing';

    decision := 'lease_expired';
    RETURN NEXT;
    RETURN;
  END IF;

  -- A second prepare call for the same attempt must not authorize a second
  -- provider call. A different attempt seeing processing means the previous
  -- provider result is uncertain and must be terminally marked unknown.
  IF v_outbox.delivery_status = 'processing' THEN
    IF v_outbox.dispatch_attempt_id = p_attempt_id THEN
      decision := 'already_prepared';
      RETURN NEXT;
      RETURN;
    END IF;

    UPDATE notification_outbox
    SET delivery_status = 'unknown',
        last_error = 'A previous dispatch attempt lost its lease; provider outcome is unknown.',
        updated_at = NOW()
    WHERE id = v_outbox.id;

    UPDATE scheduled_job_attempts
    SET attempt_status = 'unknown',
        finished_at = NOW(),
        error_code = 'previous_dispatch_unknown',
        error_message = 'A prior attempt crossed the dispatch boundary; resend was prevented.'
    WHERE id = p_attempt_id
      AND attempt_status = 'started';

    UPDATE scheduled_jobs
    SET job_status = 'completed',
        completed_at = NOW(),
        locked_at = NULL,
        locked_by = NULL,
        last_error = 'Previous notification dispatch outcome is unknown; resend prevented.',
        updated_at = NOW()
    WHERE id = p_job_id;

    decision := 'previous_dispatch_unknown';
    RETURN NEXT;
    RETURN;
  END IF;

  IF v_outbox.delivery_status IN ('sent', 'unknown', 'cancelled', 'skipped') THEN
    UPDATE scheduled_job_attempts
    SET attempt_status = 'cancelled',
        finished_at = NOW(),
        error_code = 'notification_terminal',
        error_message = 'The notification is already in a terminal delivery state.'
    WHERE id = p_attempt_id
      AND attempt_status = 'started';

    UPDATE scheduled_jobs
    SET job_status = CASE
          WHEN v_outbox.delivery_status IN ('sent', 'unknown') THEN 'completed'
          ELSE 'cancelled'
        END,
        completed_at = CASE
          WHEN v_outbox.delivery_status IN ('sent', 'unknown') THEN NOW()
          ELSE NULL
        END,
        locked_at = NULL,
        locked_by = NULL,
        updated_at = NOW()
    WHERE id = p_job_id;

    decision := 'notification_terminal';
    RETURN NEXT;
    RETURN;
  END IF;

  IF v_listing_status <> 'published' OR v_period_status <> 'active' THEN
    UPDATE notification_outbox
    SET delivery_status = 'cancelled',
        last_error = 'Listing or publication period is no longer active.',
        updated_at = NOW()
    WHERE id = v_outbox.id
      AND delivery_status IN ('pending', 'failed');

    UPDATE scheduled_job_attempts
    SET attempt_status = 'cancelled',
        finished_at = NOW(),
        error_code = 'publication_inactive',
        error_message = 'The listing or publication period was inactive before dispatch.'
    WHERE id = p_attempt_id
      AND attempt_status = 'started';

    UPDATE scheduled_jobs
    SET job_status = 'cancelled',
        completed_at = NULL,
        locked_at = NULL,
        locked_by = NULL,
        last_error = 'Notification cancelled because the publication is inactive.',
        updated_at = NOW()
    WHERE id = p_job_id;

    decision := 'publication_inactive';
    RETURN NEXT;
    RETURN;
  END IF;


  -- Expiration processing takes precedence over overdue reminders.
  IF v_period_end <= clock_timestamp() THEN
    UPDATE notification_outbox
    SET delivery_status = 'skipped',
        last_error = 'Publication period has already ended; completion processing takes precedence.',
        updated_at = NOW()
    WHERE id = v_outbox.id
      AND delivery_status IN ('pending', 'failed');

    UPDATE scheduled_job_attempts
    SET attempt_status = 'cancelled',
        finished_at = NOW(),
        error_code = 'period_expired',
        error_message = 'The publication period ended before reminder dispatch.'
    WHERE id = p_attempt_id
      AND attempt_status = 'started';

    UPDATE scheduled_jobs
    SET job_status = 'cancelled',
        completed_at = NULL,
        locked_at = NULL,
        locked_by = NULL,
        last_error = 'Reminder skipped because the publication period has ended.',
        updated_at = NOW()
    WHERE id = p_job_id;

    decision := 'period_expired';
    RETURN NEXT;
    RETURN;
  END IF;

  v_expected_at := v_period_end - make_interval(days => v_outbox.days_before);
  period_ends_at := v_period_end;
  notification_id := v_outbox.id;
  listing_number := v_listing_number;
  template_key := v_outbox.template_key;
  days_before := v_outbox.days_before;

  -- A pause/resume or renewal may have moved the authoritative reminder date
  -- after this job was claimed. Reconcile it and do not send a stale reminder.
  IF v_job.scheduled_for IS DISTINCT FROM v_expected_at
     OR v_outbox.scheduled_for IS DISTINCT FROM v_expected_at THEN
    IF v_expected_at <= clock_timestamp() THEN
      UPDATE notification_outbox
      SET scheduled_for = v_expected_at,
          delivery_status = 'skipped',
          last_error = 'The recalculated reminder time had already passed.',
          updated_at = NOW()
      WHERE id = v_outbox.id;

      UPDATE scheduled_jobs
      SET scheduled_for = v_expected_at,
          job_status = 'cancelled',
          completed_at = NULL,
          locked_at = NULL,
          locked_by = NULL,
          last_error = 'The recalculated reminder time had already passed.',
          updated_at = NOW()
      WHERE id = p_job_id;

      decision := 'reminder_expired';
    ELSE
      UPDATE notification_outbox
      SET scheduled_for = v_expected_at,
          delivery_status = 'pending',
          last_error = NULL,
          updated_at = NOW()
      WHERE id = v_outbox.id;

      UPDATE scheduled_jobs
      SET scheduled_for = v_expected_at,
          available_at = v_expected_at,
          job_status = 'pending',
          completed_at = NULL,
          locked_at = NULL,
          locked_by = NULL,
          last_error = NULL,
          updated_at = NOW()
      WHERE id = p_job_id;

      decision := 'rescheduled';
    END IF;

    UPDATE scheduled_job_attempts
    SET attempt_status = 'cancelled',
        finished_at = NOW(),
        error_code = 'reminder_schedule_changed',
        error_message = 'Reminder schedule changed before dispatch authorization.'
    WHERE id = p_attempt_id
      AND attempt_status = 'started';

    RETURN NEXT;
    RETURN;
  END IF;

  IF v_expected_at > clock_timestamp() THEN
    UPDATE scheduled_jobs
    SET job_status = 'pending',
        available_at = v_expected_at,
        locked_at = NULL,
        locked_by = NULL,
        completed_at = NULL,
        updated_at = NOW()
    WHERE id = p_job_id;

    UPDATE scheduled_job_attempts
    SET attempt_status = 'cancelled',
        finished_at = NOW(),
        error_code = 'not_due',
        error_message = 'The authoritative reminder time has not arrived.'
    WHERE id = p_attempt_id
      AND attempt_status = 'started';

    decision := 'not_due';
    RETURN NEXT;
    RETURN;
  END IF;

  SELECT r.applicant_phone_snapshot
  INTO v_phone
  FROM requests r
  WHERE r.id = v_request_id;

  IF v_phone IS NULL OR btrim(v_phone) = '' THEN
    UPDATE notification_outbox
    SET delivery_status = 'skipped',
        last_error = 'No usable applicant phone number is available.',
        updated_at = NOW()
    WHERE id = v_outbox.id;

    UPDATE scheduled_job_attempts
    SET attempt_status = 'cancelled',
        finished_at = NOW(),
        error_code = 'recipient_missing',
        error_message = 'No usable recipient phone number was available.'
    WHERE id = p_attempt_id
      AND attempt_status = 'started';

    UPDATE scheduled_jobs
    SET job_status = 'cancelled',
        locked_at = NULL,
        locked_by = NULL,
        last_error = 'Notification skipped because the recipient phone number is missing.',
        updated_at = NOW()
    WHERE id = p_job_id;

    decision := 'recipient_missing';
    RETURN NEXT;
    RETURN;
  END IF;

  UPDATE notification_outbox
  SET delivery_status = 'processing',
      dispatch_attempt_id = p_attempt_id,
      dispatch_started_at = clock_timestamp(),
      attempt_count = attempt_count + 1,
      last_error = NULL,
      updated_at = NOW()
  WHERE id = v_outbox.id
    AND delivery_status IN ('pending', 'failed');

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Notification state changed before dispatch authorization.';
  END IF;

  ready := TRUE;
  decision := 'ready';
  recipient_phone := v_phone;
  RETURN NEXT;
END;
$$;

COMMENT ON FUNCTION prepare_notification_dispatch(UUID, UUID, VARCHAR) IS
  'Authorizes one reminder dispatch only while the listing period is active and unexpired; commit before contacting an external provider.';
