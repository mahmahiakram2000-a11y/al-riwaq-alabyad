-- Preserve the notification dispatch safeguards introduced in 0009,
-- while requiring a live lease for completion-job acknowledgements.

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
     OR attempt_row.attempt_number <> job_row.attempt_count
     OR attempt_row.worker_id IS DISTINCT FROM job_row.locked_by THEN
    RAISE EXCEPTION 'Attempt does not match the current job lease.';
  END IF;

  -- Completion jobs are database-only work: a result from an expired
  -- lease must never be accepted, even if no replacement worker has claimed it.
  -- Notification jobs retain their provider-outcome rules: a late provider
  -- response may still report a real send, while the queue reaper handles
  -- an unresolved authorized dispatch as unknown.
  IF job_row.job_type = 'complete_period'
     AND (
       job_row.lease_expires_at IS NULL
       OR job_row.lease_expires_at <= clock_timestamp()
     ) THEN
    RAISE EXCEPTION 'Completion job lease has expired.';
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
          lease_expires_at = NULL,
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
          lease_expires_at = NULL,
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
        lease_expires_at = NULL,
        last_error = NULL,
        updated_at = NOW()
    WHERE id = p_job_id;
  ELSE
    UPDATE scheduled_jobs
    SET job_status = 'failed',
        available_at = NOW() + make_interval(secs => p_retry_delay_seconds),
        locked_at = NULL,
        locked_by = NULL,
        lease_expires_at = NULL,
        last_error = COALESCE(p_error_message, 'Scheduled job failed.'),
        updated_at = NOW()
    WHERE id = p_job_id;
  END IF;
END;
$$;

COMMENT ON FUNCTION finish_scheduled_job(UUID, UUID, BOOLEAN, VARCHAR, TEXT, JSONB, INTEGER, VARCHAR, VARCHAR) IS
  'Acknowledges the current attempt; completion jobs require a live lease, and notification results require authorization by the exact dispatch attempt.';
