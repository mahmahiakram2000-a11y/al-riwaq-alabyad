-- Al-Riwaq Al-Abyad: durable scheduled jobs, notification outbox, and attempt history.
-- Apply after 0001-0007. An external trusted scheduler/worker is still required.

CREATE TABLE scheduled_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_type VARCHAR(40) NOT NULL CHECK (job_type IN ('complete_period','send_notification')),
  listing_id UUID NOT NULL REFERENCES listings(id) ON DELETE RESTRICT,
  listing_period_id UUID NOT NULL REFERENCES listing_periods(id) ON DELETE RESTRICT,
  scheduled_for TIMESTAMPTZ NOT NULL,
  available_at TIMESTAMPTZ NOT NULL,
  job_status VARCHAR(20) NOT NULL DEFAULT 'pending'
    CHECK (job_status IN ('pending','processing','completed','failed','cancelled')),
  attempt_count INTEGER NOT NULL DEFAULT 0 CHECK (attempt_count >= 0),
  max_attempts INTEGER NOT NULL DEFAULT 5 CHECK (max_attempts BETWEEN 1 AND 20),
  locked_at TIMESTAMPTZ NULL,
  locked_by VARCHAR(120) NULL,
  last_error TEXT NULL,
  completed_at TIMESTAMPTZ NULL,
  idempotency_key VARCHAR(240) NOT NULL UNIQUE,
  payload JSONB NOT NULL DEFAULT '{}'::JSONB CHECK (jsonb_typeof(payload) = 'object'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (
    (job_status = 'processing' AND locked_at IS NOT NULL AND locked_by IS NOT NULL)
    OR (job_status <> 'processing' AND locked_at IS NULL AND locked_by IS NULL)
  ),
  CHECK (
    (job_status = 'completed' AND completed_at IS NOT NULL)
    OR (job_status <> 'completed' AND completed_at IS NULL)
  ),
  UNIQUE (id, listing_id, listing_period_id)
);
CREATE INDEX scheduled_jobs_due_idx ON scheduled_jobs(available_at,scheduled_for,created_at)
  WHERE job_status IN ('pending','failed');
CREATE INDEX scheduled_jobs_lease_idx ON scheduled_jobs(locked_at) WHERE job_status='processing';
CREATE INDEX scheduled_jobs_period_idx ON scheduled_jobs(listing_period_id,job_type);

CREATE TABLE notification_outbox (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  scheduled_job_id UUID NOT NULL UNIQUE,
  listing_id UUID NOT NULL,
  listing_period_id UUID NOT NULL,
  notification_type VARCHAR(40) NOT NULL
    CHECK (notification_type IN ('expiry_reminder_30_days','expiry_reminder_7_days')),
  days_before INTEGER NOT NULL CHECK (days_before IN (7,30)),
  channel VARCHAR(20) NOT NULL DEFAULT 'whatsapp' CHECK (channel='whatsapp'),
  scheduled_for TIMESTAMPTZ NOT NULL,
  template_key VARCHAR(100) NOT NULL,
  payload_snapshot JSONB NOT NULL DEFAULT '{}'::JSONB CHECK (jsonb_typeof(payload_snapshot)='object'),
  delivery_status VARCHAR(20) NOT NULL DEFAULT 'pending'
    CHECK (delivery_status IN ('pending','processing','sent','failed','cancelled','skipped','unknown')),
  provider_message_id VARCHAR(240) NULL,
  sent_at TIMESTAMPTZ NULL,
  attempt_count INTEGER NOT NULL DEFAULT 0 CHECK (attempt_count >= 0),
  last_error TEXT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  FOREIGN KEY (scheduled_job_id,listing_id,listing_period_id)
    REFERENCES scheduled_jobs(id,listing_id,listing_period_id) ON DELETE RESTRICT,
  UNIQUE (listing_period_id,notification_type),
  CHECK ((delivery_status='sent' AND sent_at IS NOT NULL)
    OR (delivery_status<>'sent' AND sent_at IS NULL))
);
CREATE UNIQUE INDEX notification_outbox_provider_message_idx
  ON notification_outbox(provider_message_id) WHERE provider_message_id IS NOT NULL;
CREATE INDEX notification_outbox_due_idx ON notification_outbox(scheduled_for,created_at)
  WHERE delivery_status IN ('pending','failed');
CREATE INDEX notification_outbox_listing_idx ON notification_outbox(listing_id,created_at DESC);

CREATE TABLE scheduled_job_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id UUID NOT NULL REFERENCES scheduled_jobs(id) ON DELETE RESTRICT,
  attempt_number INTEGER NOT NULL CHECK (attempt_number > 0),
  worker_id VARCHAR(120) NOT NULL,
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  finished_at TIMESTAMPTZ NULL,
  attempt_status VARCHAR(20) NOT NULL DEFAULT 'started'
    CHECK (attempt_status IN ('started','succeeded','failed','abandoned','unknown','cancelled')),
  error_code VARCHAR(100) NULL,
  error_message TEXT NULL,
  result_data JSONB NOT NULL DEFAULT '{}'::JSONB CHECK (jsonb_typeof(result_data)='object'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (job_id,attempt_number),
  CHECK ((attempt_status='started' AND finished_at IS NULL)
    OR (attempt_status<>'started' AND finished_at IS NOT NULL))
);
CREATE INDEX scheduled_job_attempts_history_idx ON scheduled_job_attempts(job_id,attempt_number DESC);

CREATE TRIGGER scheduled_jobs_set_updated_at BEFORE UPDATE ON scheduled_jobs
FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER notification_outbox_set_updated_at BEFORE UPDATE ON notification_outbox
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE FUNCTION protect_scheduled_job_identity()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP='DELETE' THEN RAISE EXCEPTION 'Scheduled jobs cannot be deleted.'; END IF;
  IF NEW.id IS DISTINCT FROM OLD.id OR NEW.job_type IS DISTINCT FROM OLD.job_type
     OR NEW.listing_id IS DISTINCT FROM OLD.listing_id
     OR NEW.listing_period_id IS DISTINCT FROM OLD.listing_period_id
     OR NEW.idempotency_key IS DISTINCT FROM OLD.idempotency_key THEN
    RAISE EXCEPTION 'Scheduled job identity and idempotency key are permanent.';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER scheduled_jobs_protect_identity BEFORE UPDATE OR DELETE ON scheduled_jobs
FOR EACH ROW EXECUTE FUNCTION protect_scheduled_job_identity();

CREATE FUNCTION protect_notification_outbox_identity()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP='DELETE' THEN RAISE EXCEPTION 'Notification outbox records cannot be deleted.'; END IF;
  IF NEW.id IS DISTINCT FROM OLD.id OR NEW.scheduled_job_id IS DISTINCT FROM OLD.scheduled_job_id
     OR NEW.listing_id IS DISTINCT FROM OLD.listing_id
     OR NEW.listing_period_id IS DISTINCT FROM OLD.listing_period_id
     OR NEW.notification_type IS DISTINCT FROM OLD.notification_type
     OR NEW.days_before IS DISTINCT FROM OLD.days_before OR NEW.channel IS DISTINCT FROM OLD.channel THEN
    RAISE EXCEPTION 'Notification identity, channel, and linked job are permanent.';
  END IF;
  IF OLD.delivery_status='sent' AND
    (NEW.delivery_status IS DISTINCT FROM OLD.delivery_status
     OR NEW.sent_at IS DISTINCT FROM OLD.sent_at
     OR NEW.provider_message_id IS DISTINCT FROM OLD.provider_message_id) THEN
    RAISE EXCEPTION 'A sent notification record is permanent.';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER notification_outbox_protect_identity BEFORE UPDATE OR DELETE ON notification_outbox
FOR EACH ROW EXECUTE FUNCTION protect_notification_outbox_identity();

CREATE FUNCTION protect_scheduled_job_attempt_history()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP='DELETE' THEN RAISE EXCEPTION 'Scheduled job attempts cannot be deleted.'; END IF;
  IF OLD.finished_at IS NOT NULL THEN RAISE EXCEPTION 'Finished job attempts are immutable.'; END IF;
  IF NEW.id IS DISTINCT FROM OLD.id OR NEW.job_id IS DISTINCT FROM OLD.job_id
     OR NEW.attempt_number IS DISTINCT FROM OLD.attempt_number
     OR NEW.worker_id IS DISTINCT FROM OLD.worker_id OR NEW.started_at IS DISTINCT FROM OLD.started_at THEN
    RAISE EXCEPTION 'Scheduled job attempt identity is permanent.';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER scheduled_job_attempts_protect_history BEFORE UPDATE OR DELETE ON scheduled_job_attempts
FOR EACH ROW EXECUTE FUNCTION protect_scheduled_job_attempt_history();

-- Automatically create completion and reminder work for active periods.
-- Reminder offsets are read from the versioned site setting (currently [30,7]).
CREATE FUNCTION sync_listing_period_scheduled_work()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
DECLARE
  days_before INTEGER;
  reminder_at TIMESTAMPTZ;
  reminder_type VARCHAR(40);
  task_status VARCHAR(20);
  job_id_value UUID;
  listing_number_value VARCHAR(20);
BEGIN
  SELECT listing_number INTO listing_number_value FROM listings WHERE id=NEW.listing_id;
  IF NEW.period_status='active' THEN
    INSERT INTO scheduled_jobs(job_type,listing_id,listing_period_id,scheduled_for,available_at,
      job_status,idempotency_key,payload)
    VALUES('complete_period',NEW.listing_id,NEW.id,NEW.ends_at,NEW.ends_at,'pending',
      'listing-period:'||NEW.id::TEXT||':complete',
      jsonb_build_object('action','complete_expired_listing_periods'))
    ON CONFLICT(idempotency_key) DO UPDATE SET
      scheduled_for=EXCLUDED.scheduled_for,available_at=EXCLUDED.available_at,
      job_status='pending',locked_at=NULL,locked_by=NULL,completed_at=NULL,last_error=NULL,updated_at=NOW()
    WHERE scheduled_jobs.job_status IN ('pending','failed','cancelled');

    FOR days_before IN
      SELECT value::INTEGER FROM site_settings s,LATERAL jsonb_array_elements_text(
        CASE WHEN jsonb_typeof(s.setting_value)='array' THEN s.setting_value ELSE '[]'::JSONB END
      )
      WHERE s.setting_key='publication.reminder_days'
    LOOP
      IF days_before NOT IN (7,30) THEN
        RAISE EXCEPTION 'Only the approved 30-day and 7-day reminder offsets are supported.';
      END IF;
      reminder_at:=NEW.ends_at-make_interval(days=>days_before);
      reminder_type:=CASE days_before WHEN 30 THEN 'expiry_reminder_30_days'
        ELSE 'expiry_reminder_7_days' END;
      task_status:=CASE WHEN reminder_at>NOW() THEN 'pending' ELSE 'cancelled' END;

      INSERT INTO scheduled_jobs(job_type,listing_id,listing_period_id,scheduled_for,available_at,
        job_status,idempotency_key,payload)
      VALUES('send_notification',NEW.listing_id,NEW.id,reminder_at,GREATEST(reminder_at,NOW()),
        task_status,'listing-period:'||NEW.id::TEXT||':reminder:'||days_before::TEXT,
        jsonb_build_object('notification_type',reminder_type,'days_before',days_before))
      ON CONFLICT(idempotency_key) DO UPDATE SET
        scheduled_for=EXCLUDED.scheduled_for,available_at=EXCLUDED.available_at,
        job_status=EXCLUDED.job_status,locked_at=NULL,locked_by=NULL,completed_at=NULL,
        last_error=NULL,updated_at=NOW()
      WHERE scheduled_jobs.job_status IN ('pending','failed','cancelled')
      RETURNING id INTO job_id_value;

      IF job_id_value IS NULL THEN
        SELECT id INTO job_id_value FROM scheduled_jobs
        WHERE idempotency_key='listing-period:'||NEW.id::TEXT||':reminder:'||days_before::TEXT;
      END IF;

      INSERT INTO notification_outbox(scheduled_job_id,listing_id,listing_period_id,notification_type,
        days_before,channel,scheduled_for,template_key,payload_snapshot,delivery_status)
      VALUES(job_id_value,NEW.listing_id,NEW.id,reminder_type,days_before,'whatsapp',reminder_at,
        reminder_type,jsonb_build_object('listing_number',listing_number_value,
          'period_ends_at',NEW.ends_at,'days_before',days_before),
        CASE WHEN reminder_at>NOW() THEN 'pending' ELSE 'skipped' END)
      ON CONFLICT(listing_period_id,notification_type) DO UPDATE SET
        scheduled_for=EXCLUDED.scheduled_for,template_key=EXCLUDED.template_key,
        payload_snapshot=EXCLUDED.payload_snapshot,delivery_status=EXCLUDED.delivery_status,
        last_error=NULL,updated_at=NOW()
      WHERE notification_outbox.delivery_status IN ('pending','failed','cancelled','skipped')
        AND EXISTS(SELECT 1 FROM scheduled_jobs j
          WHERE j.id=notification_outbox.scheduled_job_id AND j.job_status<>'processing');
    END LOOP;
  ELSE
    UPDATE scheduled_jobs SET job_status='cancelled',locked_at=NULL,locked_by=NULL,
      completed_at=NULL,updated_at=NOW()
    WHERE listing_period_id=NEW.id AND job_status IN ('pending','failed');
    UPDATE notification_outbox n SET delivery_status='cancelled',last_error=NULL,updated_at=NOW()
    WHERE n.listing_period_id=NEW.id AND n.delivery_status IN ('pending','failed')
      AND EXISTS(SELECT 1 FROM scheduled_jobs j
        WHERE j.id=n.scheduled_job_id AND j.job_status='cancelled');
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER listing_periods_sync_scheduled_work
AFTER INSERT OR UPDATE OF period_status,starts_at,ends_at ON listing_periods
FOR EACH ROW EXECUTE FUNCTION sync_listing_period_scheduled_work();

-- Atomic queue claiming with SKIP LOCKED and bounded worker leases.
CREATE FUNCTION claim_scheduled_jobs(p_worker_id VARCHAR(120),p_limit INTEGER DEFAULT 10,
  p_lease_seconds INTEGER DEFAULT 300)
RETURNS TABLE(claimed_job_id UUID,attempt_id UUID,claimed_job_type VARCHAR(40),
  claimed_listing_id UUID,claimed_period_id UUID,claimed_scheduled_for TIMESTAMPTZ,
  claimed_payload JSONB,claimed_attempt_number INTEGER)
LANGUAGE plpgsql AS $$
DECLARE
  candidate RECORD;
  next_attempt INTEGER;
  new_attempt_id UUID;
BEGIN
  IF p_worker_id IS NULL OR btrim(p_worker_id)='' THEN RAISE EXCEPTION 'Worker identifier is required.'; END IF;
  IF p_limit<1 OR p_limit>100 THEN RAISE EXCEPTION 'Claim limit must be between 1 and 100.'; END IF;
  IF p_lease_seconds<30 OR p_lease_seconds>3600 THEN RAISE EXCEPTION 'Lease must be between 30 and 3600 seconds.'; END IF;

  UPDATE scheduled_jobs SET job_status='failed',locked_at=NULL,locked_by=NULL,
    last_error=COALESCE(last_error,'Worker lease expired after maximum attempts.'),updated_at=NOW()
  WHERE job_status='processing' AND locked_at<=NOW()-make_interval(secs=>p_lease_seconds)
    AND attempt_count>=max_attempts;

  FOR candidate IN
    SELECT j.* FROM scheduled_jobs j
    WHERE ((j.job_status IN ('pending','failed') AND j.available_at<=NOW()
              AND j.attempt_count<j.max_attempts)
       OR (j.job_status='processing' AND j.locked_at<=NOW()-make_interval(secs=>p_lease_seconds)
              AND j.attempt_count<j.max_attempts))
    ORDER BY j.available_at,j.scheduled_for,j.created_at,j.id
    LIMIT p_limit FOR UPDATE SKIP LOCKED
  LOOP
    IF candidate.job_status='processing' THEN
      UPDATE scheduled_job_attempts SET attempt_status='abandoned',finished_at=NOW(),
        error_code='lease_expired',error_message='Previous worker lease expired.'
      WHERE job_id=candidate.id AND attempt_number=candidate.attempt_count AND attempt_status='started';
    END IF;
    next_attempt:=candidate.attempt_count+1;
    UPDATE scheduled_jobs SET job_status='processing',attempt_count=next_attempt,
      locked_at=NOW(),locked_by=p_worker_id,updated_at=NOW() WHERE id=candidate.id;
    INSERT INTO scheduled_job_attempts(job_id,attempt_number,worker_id)
      VALUES(candidate.id,next_attempt,p_worker_id) RETURNING id INTO new_attempt_id;
    claimed_job_id:=candidate.id; attempt_id:=new_attempt_id; claimed_job_type:=candidate.job_type;
    claimed_listing_id:=candidate.listing_id; claimed_period_id:=candidate.listing_period_id;
    claimed_scheduled_for:=candidate.scheduled_for; claimed_payload:=candidate.payload;
    claimed_attempt_number:=next_attempt;
    RETURN NEXT;
  END LOOP;
END;
$$;

-- Complete the current lease. If a period end moved while a completion worker
-- was running, put the task back at the authoritative new end timestamp.
CREATE FUNCTION finish_scheduled_job(p_job_id UUID,p_attempt_id UUID,p_success BOOLEAN,
  p_error_code VARCHAR(100) DEFAULT NULL,p_error_message TEXT DEFAULT NULL,
  p_result_data JSONB DEFAULT '{}'::JSONB,p_retry_delay_seconds INTEGER DEFAULT 300,
  p_delivery_outcome VARCHAR(20) DEFAULT NULL,p_provider_message_id VARCHAR(240) DEFAULT NULL)
RETURNS VOID LANGUAGE plpgsql AS $$
DECLARE
  job_row scheduled_jobs%ROWTYPE;
  attempt_row scheduled_job_attempts%ROWTYPE;
  outcome VARCHAR(20);
  period_state VARCHAR(20);
  period_end TIMESTAMPTZ;
  complete_result BOOLEAN;
BEGIN
  IF p_result_data IS NULL OR jsonb_typeof(p_result_data)<>'object' THEN RAISE EXCEPTION 'Result data must be a JSON object.'; END IF;
  IF p_retry_delay_seconds<1 OR p_retry_delay_seconds>86400 THEN RAISE EXCEPTION 'Retry delay must be 1..86400 seconds.'; END IF;
  SELECT * INTO job_row FROM scheduled_jobs WHERE id=p_job_id FOR UPDATE;
  IF NOT FOUND OR job_row.job_status<>'processing' THEN RAISE EXCEPTION 'Job is not processing.'; END IF;
  SELECT * INTO attempt_row FROM scheduled_job_attempts
    WHERE id=p_attempt_id AND job_id=p_job_id FOR UPDATE;
  IF NOT FOUND OR attempt_row.attempt_status<>'started'
     OR attempt_row.attempt_number<>job_row.attempt_count THEN
    RAISE EXCEPTION 'Attempt does not match the current job lease.';
  END IF;

  outcome:=COALESCE(p_delivery_outcome,CASE WHEN p_success THEN 'sent' ELSE 'failed' END);
  IF job_row.job_type='send_notification' AND outcome NOT IN ('sent','failed','unknown','cancelled') THEN
    RAISE EXCEPTION 'Notification outcome must be sent, failed, unknown, or cancelled.';
  END IF;
  IF job_row.job_type<>'send_notification' AND p_delivery_outcome IS NOT NULL THEN
    RAISE EXCEPTION 'Delivery outcome applies only to notification jobs.';
  END IF;

  complete_result:=p_success;
  IF job_row.job_type='send_notification' THEN
    complete_result:=outcome IN ('sent','unknown','cancelled');
    UPDATE notification_outbox SET delivery_status=outcome,
      sent_at=CASE WHEN outcome='sent' THEN NOW() ELSE NULL END,
      provider_message_id=CASE WHEN outcome='sent' THEN p_provider_message_id ELSE NULL END,
      attempt_count=attempt_count+1,
      last_error=CASE WHEN outcome='failed' THEN COALESCE(p_error_message,'Delivery failed.') ELSE NULL END,
      updated_at=NOW()
    WHERE scheduled_job_id=p_job_id AND delivery_status IN ('pending','processing','failed','cancelled');
    IF NOT FOUND THEN RAISE EXCEPTION 'Outbox record missing or already terminal.'; END IF;
  END IF;

  UPDATE scheduled_job_attempts SET
    attempt_status=CASE WHEN outcome='unknown' THEN 'unknown'
      WHEN outcome='cancelled' THEN 'cancelled'
      WHEN complete_result THEN 'succeeded' ELSE 'failed' END,
    finished_at=NOW(),error_code=p_error_code,error_message=p_error_message,result_data=p_result_data
  WHERE id=p_attempt_id;

  IF job_row.job_type='complete_period' AND complete_result THEN
    SELECT period_status,ends_at INTO period_state,period_end
      FROM listing_periods WHERE id=job_row.listing_period_id;
    IF period_state='active' AND period_end>NOW() THEN
      UPDATE scheduled_jobs SET job_status='pending',scheduled_for=period_end,available_at=period_end,
        locked_at=NULL,locked_by=NULL,completed_at=NULL,last_error=NULL,updated_at=NOW()
      WHERE id=p_job_id;
      RETURN;
    ELSIF period_state IN ('paused','scheduled','terminated') THEN
      UPDATE scheduled_jobs SET job_status='cancelled',locked_at=NULL,locked_by=NULL,
        completed_at=NULL,last_error=NULL,updated_at=NOW() WHERE id=p_job_id;
      RETURN;
    END IF;
  END IF;

  IF complete_result THEN
    UPDATE scheduled_jobs SET job_status='completed',completed_at=NOW(),locked_at=NULL,
      locked_by=NULL,last_error=NULL,updated_at=NOW() WHERE id=p_job_id;
  ELSE
    UPDATE scheduled_jobs SET job_status='failed',
      available_at=NOW()+make_interval(secs=>p_retry_delay_seconds),
      locked_at=NULL,locked_by=NULL,
      last_error=COALESCE(p_error_message,'Scheduled job failed.'),updated_at=NOW()
    WHERE id=p_job_id;
  END IF;
END;
$$;

COMMENT ON TABLE scheduled_jobs IS
  'Durable idempotent work queue for period completion and notification dispatch. Requires an external trusted scheduler/worker.';
COMMENT ON TABLE notification_outbox IS
  'Private notification outbox. Recipient phone is resolved through the listing source request at dispatch time and is not duplicated here.';
COMMENT ON TABLE scheduled_job_attempts IS
  'Worker attempt history, including retries and expired leases.';
COMMENT ON FUNCTION claim_scheduled_jobs(VARCHAR,INTEGER,INTEGER) IS
  'Claims due jobs atomically using SKIP LOCKED and records each attempt.';
COMMENT ON FUNCTION finish_scheduled_job(UUID,UUID,BOOLEAN,VARCHAR,TEXT,JSONB,INTEGER,VARCHAR,VARCHAR) IS
  'Finishes a current job lease, records delivery outcomes, and requeues completion work when a period end was rescheduled.';
