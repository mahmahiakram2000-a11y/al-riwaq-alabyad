-- Al-Riwaq Al-Abyad
-- Notification dispatch preparation and at-most-once authorization.
-- Apply after 0001-0008. The backend must commit this function call before
-- contacting the WhatsApp provider. Never keep a database transaction open
-- while waiting for the provider.

ALTER TABLE notification_outbox
  ADD COLUMN dispatch_attempt_id UUID NULL
    REFERENCES scheduled_job_attempts(id) ON DELETE RESTRICT,
  ADD COLUMN dispatch_started_at TIMESTAMPTZ NULL;

-- Persist the exact lease deadline chosen by claim_scheduled_jobs. Preparation
-- must not rely on the backend repeating the same lease duration correctly.
ALTER TABLE scheduled_jobs
  ADD COLUMN lease_expires_at TIMESTAMPTZ NULL;

UPDATE scheduled_jobs
SET lease_expires_at = locked_at + INTERVAL '300 seconds'
WHERE job_status = 'processing';

CREATE FUNCTION maintain_scheduled_job_lease_expiry()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $lease$
BEGIN
  IF NEW.job_status = 'processing' THEN
    IF NEW.locked_at IS NULL OR NEW.locked_by IS NULL THEN
      RAISE EXCEPTION 'A processing job requires an active worker lock.';
    END IF;
    IF NEW.lease_expires_at IS NULL THEN
      NEW.lease_expires_at := NEW.locked_at + INTERVAL '300 seconds';
    END IF;
  ELSE
    NEW.lease_expires_at := NULL;
  END IF;
  RETURN NEW;
END;
$lease$;

CREATE TRIGGER scheduled_jobs_maintain_lease_expiry
BEFORE INSERT OR UPDATE ON scheduled_jobs
FOR EACH ROW
EXECUTE FUNCTION maintain_scheduled_job_lease_expiry();

ALTER TABLE scheduled_jobs
  ADD CONSTRAINT scheduled_jobs_lease_expiry_state_check
  CHECK (
    (job_status = 'processing' AND lease_expires_at IS NOT NULL)
    OR (job_status <> 'processing' AND lease_expires_at IS NULL)
  );

CREATE INDEX scheduled_jobs_lease_expiry_idx
  ON scheduled_jobs (lease_expires_at)
  WHERE job_status = 'processing';

ALTER TABLE notification_outbox
  ADD CONSTRAINT notification_outbox_dispatch_state_check
  CHECK (
    delivery_status <> 'processing'
    OR (dispatch_attempt_id IS NOT NULL AND dispatch_started_at IS NOT NULL)
  );

-- Preserve the authorization metadata and terminal outcome. A prepared
-- dispatch may finish as sent, failed, or unknown, but its attempt identity
-- and schedule cannot be rewritten while the provider call is in flight.
CREATE OR REPLACE FUNCTION protect_notification_outbox_identity()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $protect$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'Notification outbox records cannot be deleted.';
  END IF;

  IF NEW.id IS DISTINCT FROM OLD.id
     OR NEW.scheduled_job_id IS DISTINCT FROM OLD.scheduled_job_id
     OR NEW.listing_id IS DISTINCT FROM OLD.listing_id
     OR NEW.listing_period_id IS DISTINCT FROM OLD.listing_period_id
     OR NEW.notification_type IS DISTINCT FROM OLD.notification_type
     OR NEW.days_before IS DISTINCT FROM OLD.days_before
     OR NEW.channel IS DISTINCT FROM OLD.channel THEN
    RAISE EXCEPTION 'Notification identity, channel, and linked job are permanent.';
  END IF;

  IF OLD.delivery_status IN ('sent', 'unknown')
     AND (
       NEW.delivery_status IS DISTINCT FROM OLD.delivery_status
       OR NEW.scheduled_for IS DISTINCT FROM OLD.scheduled_for
       OR NEW.template_key IS DISTINCT FROM OLD.template_key
       OR NEW.payload_snapshot IS DISTINCT FROM OLD.payload_snapshot
       OR NEW.provider_message_id IS DISTINCT FROM OLD.provider_message_id
       OR NEW.sent_at IS DISTINCT FROM OLD.sent_at
       OR NEW.attempt_count IS DISTINCT FROM OLD.attempt_count
       OR NEW.dispatch_attempt_id IS DISTINCT FROM OLD.dispatch_attempt_id
       OR NEW.dispatch_started_at IS DISTINCT FROM OLD.dispatch_started_at
       OR NEW.last_error IS DISTINCT FROM OLD.last_error
     ) THEN
    RAISE EXCEPTION 'A sent or unknown notification outcome is immutable.';
  END IF;

  IF OLD.delivery_status = 'processing'
     AND (
       NEW.delivery_status NOT IN ('processing', 'sent', 'failed', 'unknown')
       OR NEW.scheduled_for IS DISTINCT FROM OLD.scheduled_for
       OR NEW.template_key IS DISTINCT FROM OLD.template_key
       OR NEW.payload_snapshot IS DISTINCT FROM OLD.payload_snapshot
       OR NEW.dispatch_attempt_id IS DISTINCT FROM OLD.dispatch_attempt_id
       OR NEW.dispatch_started_at IS DISTINCT FROM OLD.dispatch_started_at
     ) THEN
    RAISE EXCEPTION 'An authorized dispatch cannot be cancelled or have its authorization metadata changed.';
  END IF;

  RETURN NEW;
END;
$protect$;

COMMENT ON COLUMN notification_outbox.dispatch_attempt_id IS
  'The worker attempt that crossed the dispatch authorization boundary. A later expired lease is treated as unknown, never resent.';
COMMENT ON COLUMN notification_outbox.dispatch_started_at IS
  'Timestamp at which the database authorized the external dispatch. It does not prove provider delivery.';

-- Once a notification has crossed the dispatch boundary, an expired worker
-- lease must not cause another worker to send it again. Resolve it as unknown.
CREATE OR REPLACE FUNCTION claim_scheduled_jobs(
  p_worker_id VARCHAR(120),
  p_limit INTEGER DEFAULT 10,
  p_lease_seconds INTEGER DEFAULT 300
)
RETURNS TABLE(
  claimed_job_id UUID,
  attempt_id UUID,
  claimed_job_type VARCHAR(40),
  claimed_listing_id UUID,
  claimed_period_id UUID,
  claimed_scheduled_for TIMESTAMPTZ,
  claimed_payload JSONB,
  claimed_attempt_number INTEGER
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
  -- Reap expired leases in the same lock order used by preparation/finish:
  -- job -> outbox -> attempt. This avoids a job/outbox lock inversion.
  FOR expired_job IN
    SELECT j.id, j.job_type, j.attempt_count, j.max_attempts
    FROM scheduled_jobs j
    WHERE j.job_status = 'processing'
      AND j.lease_expires_at <= NOW()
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
    RETURN NEXT;
  END LOOP;
END;
$$;

-- This is the single authorization boundary for an external notification.
-- Lock order is deliberately:
-- listing -> period -> job -> outbox -> attempt.
-- The backend must commit the returned ready=true result before sending.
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

-- Sending is accepted only for the exact attempt that obtained the dispatch
-- authorization. This prevents callers from bypassing prepare_notification_dispatch.
CREATE OR REPLACE FUNCTION finish_scheduled_job(
  p_job_id UUID,
  p_attempt_id UUID,
  p_success BOOLEAN,
  p_error_code VARCHAR(100) DEFAULT NULL,
  p_error_message TEXT DEFAULT NULL,
  p_result_data JSONB DEFAULT '{}'::JSONB,
  p_retry_delay_seconds INTEGER DEFAULT 300,
  p_delivery_outcome VARCHAR(20) DEFAULT NULL,
  p_provider_message_id VARCHAR(240) DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
AS $$
DECLARE
  job_row scheduled_jobs%ROWTYPE;
  attempt_row scheduled_job_attempts%ROWTYPE;
  outbox_row notification_outbox%ROWTYPE;
  outcome VARCHAR(20);
  period_state VARCHAR(20);
  period_end TIMESTAMPTZ;
  complete_result BOOLEAN;
BEGIN
  IF p_result_data IS NULL OR jsonb_typeof(p_result_data) <> 'object' THEN
    RAISE EXCEPTION 'Result data must be a JSON object.';
  END IF;
  IF p_retry_delay_seconds < 1 OR p_retry_delay_seconds > 86400 THEN
    RAISE EXCEPTION 'Retry delay must be 1..86400 seconds.';
  END IF;

  SELECT * INTO job_row
  FROM scheduled_jobs
  WHERE id = p_job_id
  FOR UPDATE;

  IF NOT FOUND OR job_row.job_status <> 'processing' THEN
    RAISE EXCEPTION 'Job is not processing.';
  END IF;

  -- Keep lock order job -> outbox -> attempt, matching dispatch preparation.
  IF job_row.job_type = 'send_notification' THEN
    SELECT * INTO outbox_row
    FROM notification_outbox
    WHERE scheduled_job_id = p_job_id
    FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Notification outbox record is missing.';
    END IF;
  END IF;

  SELECT * INTO attempt_row
  FROM scheduled_job_attempts
  WHERE id = p_attempt_id
    AND job_id = p_job_id
  FOR UPDATE;

  IF NOT FOUND
     OR attempt_row.attempt_status <> 'started'
     OR attempt_row.attempt_number <> job_row.attempt_count THEN
    RAISE EXCEPTION 'Attempt does not match the current job lease.';
  END IF;

  outcome := COALESCE(p_delivery_outcome, CASE WHEN p_success THEN 'sent' ELSE 'failed' END);

  IF job_row.job_type = 'send_notification' THEN
    IF outcome NOT IN ('sent', 'failed', 'unknown', 'cancelled') THEN
      RAISE EXCEPTION 'Notification outcome must be sent, failed, unknown, or cancelled.';
    END IF;

    IF outcome IN ('sent', 'unknown')
       AND (
         outbox_row.delivery_status <> 'processing'
         OR outbox_row.dispatch_attempt_id IS DISTINCT FROM p_attempt_id
       ) THEN
      RAISE EXCEPTION 'A sent or unknown result requires dispatch authorization by this exact attempt.';
    END IF;

    IF outcome = 'failed'
       AND outbox_row.delivery_status = 'processing'
       AND outbox_row.dispatch_attempt_id IS DISTINCT FROM p_attempt_id THEN
      RAISE EXCEPTION 'A failed dispatch result must belong to the attempt that obtained authorization.';
    END IF;

    IF outcome = 'cancelled' AND outbox_row.delivery_status = 'processing' THEN
      RAISE EXCEPTION 'A dispatch already authorized cannot be cancelled; report sent, failed, or unknown.';
    END IF;

    IF outcome <> 'failed'
       AND outbox_row.delivery_status NOT IN ('pending', 'processing', 'failed', 'cancelled') THEN
      RAISE EXCEPTION 'Outbox record is already in a terminal state.';
    END IF;

    complete_result := outcome IN ('sent', 'unknown', 'cancelled');

    UPDATE notification_outbox
    SET delivery_status = outcome,
        sent_at = CASE WHEN outcome = 'sent' THEN NOW() ELSE NULL END,
        provider_message_id = CASE WHEN outcome = 'sent' THEN p_provider_message_id ELSE NULL END,
        attempt_count = attempt_count + 1,
        last_error = CASE
          WHEN outcome = 'failed' THEN COALESCE(p_error_message, 'Delivery failed.')
          ELSE NULL
        END,
        updated_at = NOW()
    WHERE id = outbox_row.id;
  ELSE
    IF p_delivery_outcome IS NOT NULL THEN
      RAISE EXCEPTION 'Delivery outcome applies only to notification jobs.';
    END IF;
    complete_result := p_success;
  END IF;

  UPDATE scheduled_job_attempts
  SET attempt_status = CASE
        WHEN job_row.job_type = 'send_notification' AND outcome = 'unknown' THEN 'unknown'
        WHEN job_row.job_type = 'send_notification' AND outcome = 'cancelled' THEN 'cancelled'
        WHEN complete_result THEN 'succeeded'
        ELSE 'failed'
      END,
      finished_at = NOW(),
      error_code = p_error_code,
      error_message = p_error_message,
      result_data = p_result_data
  WHERE id = p_attempt_id;

  IF job_row.job_type = 'complete_period' AND complete_result THEN
    SELECT period_status, ends_at
    INTO period_state, period_end
    FROM listing_periods
    WHERE id = job_row.listing_period_id;

    IF period_state = 'active' AND period_end > NOW() THEN
      UPDATE scheduled_jobs
      SET job_status = 'pending',
          scheduled_for = period_end,
          available_at = period_end,
          locked_at = NULL,
          locked_by = NULL,
          completed_at = NULL,
          last_error = NULL,
          updated_at = NOW()
      WHERE id = p_job_id;
      RETURN;
    ELSIF period_state IN ('paused', 'scheduled', 'terminated') THEN
      UPDATE scheduled_jobs
      SET job_status = 'cancelled',
          locked_at = NULL,
          locked_by = NULL,
          completed_at = NULL,
          last_error = NULL,
          updated_at = NOW()
      WHERE id = p_job_id;
      RETURN;
    END IF;
  END IF;

  IF complete_result THEN
    UPDATE scheduled_jobs
    SET job_status = 'completed',
        completed_at = NOW(),
        locked_at = NULL,
        locked_by = NULL,
        last_error = NULL,
        updated_at = NOW()
    WHERE id = p_job_id;
  ELSE
    UPDATE scheduled_jobs
    SET job_status = 'failed',
        available_at = NOW() + make_interval(secs => p_retry_delay_seconds),
        locked_at = NULL,
        locked_by = NULL,
        last_error = COALESCE(p_error_message, 'Scheduled job failed.'),
        updated_at = NOW()
    WHERE id = p_job_id;
  END IF;
END;
$$;

COMMENT ON FUNCTION prepare_notification_dispatch(UUID, UUID, VARCHAR) IS
  'Atomically validates a claimed reminder and marks its outbox row processing. A ready result is the dispatch boundary; commit before contacting the provider.';
COMMENT ON FUNCTION claim_scheduled_jobs(VARCHAR, INTEGER, INTEGER) IS
  'Claims due jobs atomically. Expired leases after notification dispatch authorization become unknown and are never automatically resent.';
COMMENT ON FUNCTION finish_scheduled_job(UUID, UUID, BOOLEAN, VARCHAR, TEXT, JSONB, INTEGER, VARCHAR, VARCHAR) IS
  'Finishes the current lease. Notification sent/unknown outcomes require the exact attempt to have crossed prepare_notification_dispatch.';
