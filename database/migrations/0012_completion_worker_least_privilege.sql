-- Al-Riwaq Al-Abyad
-- Least-privilege execution boundary for the completion-period worker.
-- Apply after migrations 0001-0011. No LOGIN credential is created here.

BEGIN;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'riwaq_worker_fn_owner') THEN
    CREATE ROLE riwaq_worker_fn_owner;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'riwaq_period_worker') THEN
    CREATE ROLE riwaq_period_worker;
  END IF;
END;
$$;

ALTER ROLE riwaq_worker_fn_owner
  NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOREPLICATION NOBYPASSRLS;
ALTER ROLE riwaq_period_worker
  NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOREPLICATION NOBYPASSRLS;

GRANT USAGE ON SCHEMA public TO riwaq_worker_fn_owner, riwaq_period_worker;

-- The non-login function owner receives only the data access needed by the
-- completion path and its existing database triggers.
GRANT SELECT ON TABLE
  public.listings,
  public.listing_periods,
  public.scheduled_jobs,
  public.scheduled_job_attempts,
  public.notification_outbox
TO riwaq_worker_fn_owner;

GRANT SELECT (setting_key, setting_value)
  ON TABLE public.site_settings TO riwaq_worker_fn_owner;

GRANT SELECT (listing_id, attachment_type, visibility)
  ON TABLE public.attachments TO riwaq_worker_fn_owner;

GRANT UPDATE (listing_status, first_published_at, last_published_at, expires_at, updated_at)
  ON TABLE public.listings TO riwaq_worker_fn_owner;

GRANT UPDATE (period_status, last_actor_type, last_actor_id, last_change_note)
  ON TABLE public.listing_periods TO riwaq_worker_fn_owner;

GRANT INSERT, UPDATE ON TABLE public.scheduled_jobs TO riwaq_worker_fn_owner;
GRANT INSERT, UPDATE ON TABLE public.scheduled_job_attempts TO riwaq_worker_fn_owner;
GRANT INSERT, UPDATE ON TABLE public.notification_outbox TO riwaq_worker_fn_owner;
GRANT INSERT ON TABLE public.listing_period_events TO riwaq_worker_fn_owner;
GRANT UPDATE (visibility) ON TABLE public.attachments TO riwaq_worker_fn_owner;

-- The function owner may invoke the existing, audited state-transition
-- functions. The worker login role itself will not receive these privileges.
GRANT EXECUTE ON FUNCTION
  public.claim_scheduled_jobs(VARCHAR, INTEGER, INTEGER, VARCHAR),
  public.complete_expired_listing_periods(),
  public.finish_scheduled_job(UUID, UUID, BOOLEAN, VARCHAR, TEXT, JSONB, INTEGER, VARCHAR, VARCHAR)
TO riwaq_worker_fn_owner;

-- These generic worker functions must not remain executable by PUBLIC.
REVOKE ALL ON FUNCTION
  public.claim_scheduled_jobs(VARCHAR, INTEGER, INTEGER, VARCHAR),
  public.complete_expired_listing_periods(),
  public.finish_scheduled_job(UUID, UUID, BOOLEAN, VARCHAR, TEXT, JSONB, INTEGER, VARCHAR, VARCHAR)
FROM PUBLIC;

-- Temporary CREATE is needed only to transfer ownership of the wrappers.
GRANT CREATE ON SCHEMA public TO riwaq_worker_fn_owner;

CREATE FUNCTION public.worker_claim_completion_jobs(
  p_worker_id VARCHAR(120),
  p_limit INTEGER,
  p_lease_seconds INTEGER
)
RETURNS TABLE (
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
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
BEGIN
  RETURN QUERY
  SELECT *
  FROM public.claim_scheduled_jobs(
    p_worker_id,
    p_limit,
    p_lease_seconds,
    'complete_period'
  );
END;
$$;

CREATE FUNCTION public.worker_run_completion_sweep(
  p_job_id UUID,
  p_attempt_id UUID
)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
DECLARE
  job_row public.scheduled_jobs%ROWTYPE;
  attempt_row public.scheduled_job_attempts%ROWTYPE;
BEGIN
  -- Validate without locking the queue row. The sweep locks listings before
  -- periods; taking a job lock here would invert the listing -> period -> job
  -- order used by administrative renewal/pause paths and could deadlock.
  -- The finish wrapper revalidates the live lease before acknowledging.
  SELECT *
    INTO job_row
  FROM public.scheduled_jobs
  WHERE id = p_job_id;

  IF NOT FOUND
     OR job_row.job_type <> 'complete_period'
     OR job_row.job_status <> 'processing' THEN
    RAISE EXCEPTION 'A currently processing completion job is required.';
  END IF;

  SELECT *
    INTO attempt_row
  FROM public.scheduled_job_attempts
  WHERE id = p_attempt_id
    AND job_id = p_job_id;

  IF NOT FOUND
     OR attempt_row.attempt_status <> 'started'
     OR attempt_row.attempt_number <> job_row.attempt_count
     OR attempt_row.worker_id IS DISTINCT FROM job_row.locked_by THEN
    RAISE EXCEPTION 'Attempt does not match the current completion-job lease.';
  END IF;

  IF job_row.lease_expires_at IS NULL
     OR job_row.lease_expires_at <= clock_timestamp() THEN
    RAISE EXCEPTION 'Completion job lease has expired.';
  END IF;

  RETURN public.complete_expired_listing_periods();
END;
$$;

CREATE FUNCTION public.worker_finish_completion_job(
  p_job_id UUID,
  p_attempt_id UUID,
  p_success BOOLEAN,
  p_error_code VARCHAR(100) DEFAULT NULL,
  p_error_message TEXT DEFAULT NULL,
  p_result_data JSONB DEFAULT '{}'::JSONB,
  p_retry_delay_seconds INTEGER DEFAULT 300
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
DECLARE
  job_type_value VARCHAR(40);
BEGIN
  IF p_success IS NULL THEN
    RAISE EXCEPTION 'Completion result must be explicitly successful or failed.';
  END IF;

  SELECT job_type
    INTO job_type_value
  FROM public.scheduled_jobs
  WHERE id = p_job_id;

  IF NOT FOUND OR job_type_value <> 'complete_period' THEN
    RAISE EXCEPTION 'Only completion-period jobs may be acknowledged by this worker.';
  END IF;

  PERFORM public.finish_scheduled_job(
    p_job_id,
    p_attempt_id,
    p_success,
    p_error_code,
    p_error_message,
    p_result_data,
    p_retry_delay_seconds,
    NULL,
    NULL
  );
END;
$$;

ALTER FUNCTION public.worker_claim_completion_jobs(VARCHAR, INTEGER, INTEGER)
  OWNER TO riwaq_worker_fn_owner;
ALTER FUNCTION public.worker_run_completion_sweep(UUID, UUID)
  OWNER TO riwaq_worker_fn_owner;
ALTER FUNCTION public.worker_finish_completion_job(UUID, UUID, BOOLEAN, VARCHAR, TEXT, JSONB, INTEGER)
  OWNER TO riwaq_worker_fn_owner;

REVOKE CREATE ON SCHEMA public FROM riwaq_worker_fn_owner;

REVOKE ALL ON FUNCTION
  public.worker_claim_completion_jobs(VARCHAR, INTEGER, INTEGER),
  public.worker_run_completion_sweep(UUID, UUID),
  public.worker_finish_completion_job(UUID, UUID, BOOLEAN, VARCHAR, TEXT, JSONB, INTEGER)
FROM PUBLIC;

GRANT EXECUTE ON FUNCTION
  public.worker_claim_completion_jobs(VARCHAR, INTEGER, INTEGER),
  public.worker_run_completion_sweep(UUID, UUID),
  public.worker_finish_completion_job(UUID, UUID, BOOLEAN, VARCHAR, TEXT, JSONB, INTEGER)
TO riwaq_period_worker;

COMMENT ON ROLE riwaq_worker_fn_owner IS
  'NOLOGIN SECURITY DEFINER owner for narrowly scoped publication completion worker functions.';
COMMENT ON ROLE riwaq_period_worker IS
  'NOLOGIN execution group for the completion-period worker; grant this role to a separately provisioned LOGIN role.';
COMMENT ON FUNCTION public.worker_claim_completion_jobs(VARCHAR, INTEGER, INTEGER) IS
  'Claims only complete_period jobs; the generic queue function is not executable by the worker role.';
COMMENT ON FUNCTION public.worker_run_completion_sweep(UUID, UUID) IS
  'Runs the global expired-period sweep only while the supplied completion job and attempt hold a live lease.';
COMMENT ON FUNCTION public.worker_finish_completion_job(UUID, UUID, BOOLEAN, VARCHAR, TEXT, JSONB, INTEGER) IS
  'Acknowledges completion_period jobs only; notification outcomes are not exposed to this worker.';

COMMIT;
