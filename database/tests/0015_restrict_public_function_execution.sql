-- Verify migration 0015: no public function execution and safe defaults.
\set ON_ERROR_STOP on

BEGIN;

DO $test$
DECLARE
  public_function_count INTEGER;
  wrapper_count INTEGER;
BEGIN
  SELECT count(*)
    INTO public_function_count
  FROM pg_proc p
  JOIN pg_namespace n ON n.oid = p.pronamespace
  WHERE n.nspname = 'public'
    AND p.prokind = 'f'
    AND has_function_privilege('public', p.oid, 'EXECUTE');

  IF public_function_count <> 0 THEN
    RAISE EXCEPTION 'Expected no public-schema functions executable by PUBLIC; found %.', public_function_count;
  END IF;

  SELECT count(*)
    INTO wrapper_count
  FROM pg_proc p
  WHERE p.oid IN (
    to_regprocedure('public.worker_claim_completion_jobs(character varying,integer,integer)'),
    to_regprocedure('public.worker_run_completion_sweep(uuid,uuid)'),
    to_regprocedure('public.worker_finish_completion_job(uuid,uuid,boolean,character varying,text,jsonb,integer)')
  )
    AND has_function_privilege('riwaq_period_worker', p.oid, 'EXECUTE');

  IF wrapper_count <> 3 THEN
    RAISE EXCEPTION 'Expected worker role to retain exactly the three completion wrappers; found %.', wrapper_count;
  END IF;

  IF NOT has_function_privilege(
    'riwaq_worker_fn_owner',
    'public.current_admin_user_id()',
    'EXECUTE'
  ) THEN
    RAISE EXCEPTION 'Completion function owner cannot execute the trigger identity helper.';
  END IF;

  IF has_function_privilege(
       'riwaq_period_worker',
       'public.claim_scheduled_jobs(character varying,integer,integer,character varying)',
       'EXECUTE'
     )
     OR has_function_privilege(
       'riwaq_period_worker',
       'public.complete_expired_listing_periods()',
       'EXECUTE'
     )
     OR has_function_privilege(
       'riwaq_period_worker',
       'public.finish_scheduled_job(uuid,uuid,boolean,character varying,text,jsonb,integer,character varying,character varying)',
       'EXECUTE'
     )
     OR has_function_privilege(
       'riwaq_period_worker',
       'public.prepare_notification_dispatch(uuid,uuid,character varying)',
       'EXECUTE'
     ) THEN
    RAISE EXCEPTION 'Completion worker can execute an internal or notification function directly.';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM pg_default_acl d
    CROSS JOIN LATERAL aclexplode(d.defaclacl) a
    WHERE d.defaclrole = (SELECT oid FROM pg_roles WHERE rolname = current_user)
      AND d.defaclnamespace = 0
      AND d.defaclobjtype = 'f'
      AND a.grantee = 0
      AND a.privilege_type = 'EXECUTE'
  ) THEN
    RAISE EXCEPTION 'PUBLIC still has default EXECUTE on future functions for migration role %.', current_user;
  END IF;
END;
$test$;

CREATE FUNCTION public.__riwaq_0015_default_acl_probe()
RETURNS INTEGER
LANGUAGE SQL
AS 'SELECT 1';

DO $probe$
BEGIN
  IF has_function_privilege(
    'public',
    'public.__riwaq_0015_default_acl_probe()',
    'EXECUTE'
  ) THEN
    RAISE EXCEPTION 'A newly created function is still executable by PUBLIC.';
  END IF;
END;
$probe$;

DROP FUNCTION public.__riwaq_0015_default_acl_probe();

ROLLBACK;
