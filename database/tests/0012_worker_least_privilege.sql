-- Least-privilege worker permission contract; run after migration 0012.
DO $$
DECLARE
  owner_login BOOLEAN;
  worker_login BOOLEAN;
  owner_super BOOLEAN;
  worker_super BOOLEAN;
  owner_bypass_rls BOOLEAN;
  worker_bypass_rls BOOLEAN;
  target_table TEXT;
  function_is_definer BOOLEAN;
  function_settings TEXT[];
BEGIN
  SELECT rolcanlogin, rolsuper, rolbypassrls
    INTO owner_login, owner_super, owner_bypass_rls
  FROM pg_roles WHERE rolname='riwaq_worker_fn_owner';
  SELECT rolcanlogin, rolsuper, rolbypassrls
    INTO worker_login, worker_super, worker_bypass_rls
  FROM pg_roles WHERE rolname='riwaq_period_worker';
  IF owner_login OR worker_login OR owner_super OR worker_super
     OR owner_bypass_rls OR worker_bypass_rls THEN
    RAISE EXCEPTION 'Worker roles must be NOLOGIN and non-superuser.';
  END IF;

  IF NOT has_function_privilege('riwaq_period_worker',
       'public.worker_claim_completion_jobs(character varying,integer,integer)','EXECUTE')
     OR NOT has_function_privilege('riwaq_period_worker',
       'public.worker_run_completion_sweep(uuid,uuid)','EXECUTE')
     OR NOT has_function_privilege('riwaq_period_worker',
       'public.worker_finish_completion_job(uuid,uuid,boolean,character varying,text,jsonb,integer)','EXECUTE') THEN
    RAISE EXCEPTION 'Approved worker wrapper privileges are missing.';
  END IF;

  IF has_function_privilege('riwaq_period_worker',
       'public.claim_scheduled_jobs(character varying,integer,integer,character varying)','EXECUTE')
     OR has_function_privilege('riwaq_period_worker',
       'public.complete_expired_listing_periods()','EXECUTE')
     OR has_function_privilege('riwaq_period_worker',
       'public.finish_scheduled_job(uuid,uuid,boolean,character varying,text,jsonb,integer,character varying,character varying)','EXECUTE') THEN
    RAISE EXCEPTION 'Worker can execute a generic queue function.';
  END IF;

  FOREACH target_table IN ARRAY ARRAY[
    'applicants','requests','payments','payment_orders','admin_users',
    'admin_roles','status_history','listings','listing_periods',
    'scheduled_jobs','scheduled_job_attempts','notification_outbox',
    'attachments','site_settings'
  ] LOOP
    IF has_table_privilege('riwaq_period_worker',format('public.%I',target_table),'SELECT')
       OR has_table_privilege('riwaq_period_worker',format('public.%I',target_table),'INSERT')
       OR has_table_privilege('riwaq_period_worker',format('public.%I',target_table),'UPDATE')
       OR has_table_privilege('riwaq_period_worker',format('public.%I',target_table),'DELETE')
       OR has_any_column_privilege('riwaq_period_worker',format('public.%I',target_table),'SELECT') THEN
      RAISE EXCEPTION 'Worker has direct table access to public.%',target_table;
    END IF;
  END LOOP;

  IF has_schema_privilege('riwaq_period_worker','public','CREATE') THEN
    RAISE EXCEPTION 'Worker can create objects in public schema.';
  END IF;

  IF has_table_privilege('riwaq_worker_fn_owner','public.payments','SELECT')
     OR has_table_privilege('riwaq_worker_fn_owner','public.payment_orders','SELECT')
     OR has_table_privilege('riwaq_worker_fn_owner','public.applicants','SELECT')
     OR has_table_privilege('riwaq_worker_fn_owner','public.requests','SELECT')
     OR has_table_privilege('riwaq_worker_fn_owner','public.admin_users','SELECT') THEN
    RAISE EXCEPTION 'SECURITY DEFINER owner has access to financial, applicant, request, or admin data.';
  END IF;

  IF EXISTS (
    SELECT 1 FROM pg_auth_members
    WHERE member IN (
      'riwaq_worker_fn_owner'::regrole,
      'riwaq_period_worker'::regrole
    )
  ) THEN
    RAISE EXCEPTION 'Worker roles must not inherit or be able to SET ROLE into other roles.';
  END IF;

  SELECT prosecdef, proconfig
    INTO function_is_definer, function_settings
  FROM pg_proc
  WHERE oid = 'public.worker_run_completion_sweep(uuid,uuid)'::regprocedure;

  IF NOT function_is_definer
     OR NOT ('search_path=pg_catalog, public, pg_temp' = ANY(function_settings)) THEN
    RAISE EXCEPTION 'Sweep wrapper is missing its safe SECURITY DEFINER configuration.';
  END IF;
END;
$$;

BEGIN;
SET LOCAL ROLE riwaq_period_worker;
SELECT count(*) AS claim_api_smoke_test
FROM public.worker_claim_completion_jobs('least-privilege-ci-test',1,300);

DO $$
BEGIN
  BEGIN
    EXECUTE 'SELECT count(*) FROM public.payments';
    RAISE EXCEPTION 'Worker unexpectedly read payments.';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  BEGIN
    PERFORM public.claim_scheduled_jobs('least-privilege-ci-test',1,300,'complete_period');
    RAISE EXCEPTION 'Worker unexpectedly executed generic claim.';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  BEGIN
    PERFORM public.complete_expired_listing_periods();
    RAISE EXCEPTION 'Worker unexpectedly executed raw expiration sweep.';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
END;
$$;
ROLLBACK;
