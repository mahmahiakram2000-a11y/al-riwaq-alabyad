-- Al-Riwaq Al-Abyad
-- Verify the application connection roles start with a deny-by-default boundary.

DO $test$
DECLARE
  role_name TEXT;
  role_oid OID;
  table_count INTEGER;
  sequence_count INTEGER;
  function_count INTEGER;
BEGIN
  FOREACH role_name IN ARRAY ARRAY[
    'riwaq_app_public',
    'riwaq_app_admin'
  ]
  LOOP
    SELECT oid INTO role_oid
    FROM pg_roles
    WHERE rolname = role_name;

    IF role_oid IS NULL THEN
      RAISE EXCEPTION 'Required role % does not exist.', role_name;
    END IF;

    IF EXISTS (
      SELECT 1 FROM pg_roles
      WHERE oid = role_oid
        AND (
          rolcanlogin OR rolsuper OR rolcreatedb OR rolcreaterole
          OR rolreplication OR rolbypassrls OR rolinherit
        )
    ) THEN
      RAISE EXCEPTION 'Role % has an unsafe role attribute.', role_name;
    END IF;

    IF NOT has_schema_privilege(role_name, 'public', 'USAGE')
       OR has_schema_privilege(role_name, 'public', 'CREATE') THEN
      RAISE EXCEPTION 'Role % has an unexpected public schema privilege.', role_name;
    END IF;

    SELECT count(*) INTO table_count
    FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public'
      AND c.relkind IN ('r', 'p', 'v', 'm', 'f')
      AND has_table_privilege(role_name, c.oid, 'SELECT')
       OR false;

    -- Check each table privilege explicitly; no relation may be readable or writable.
    IF EXISTS (
      SELECT 1
      FROM pg_class c
      JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname = 'public'
        AND c.relkind IN ('r', 'p', 'v', 'm', 'f')
        AND (
          has_table_privilege(role_name, c.oid, 'SELECT')
          OR has_table_privilege(role_name, c.oid, 'INSERT')
          OR has_table_privilege(role_name, c.oid, 'UPDATE')
          OR has_table_privilege(role_name, c.oid, 'DELETE')
          OR has_table_privilege(role_name, c.oid, 'TRUNCATE')
          OR has_table_privilege(role_name, c.oid, 'REFERENCES')
          OR has_table_privilege(role_name, c.oid, 'TRIGGER')
        )
    ) THEN
      RAISE EXCEPTION 'Role % has direct table privileges.', role_name;
    END IF;

    IF EXISTS (
      SELECT 1
      FROM pg_class c
      JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname = 'public'
        AND c.relkind = 'S'
        AND (
          has_sequence_privilege(role_name, c.oid, 'USAGE')
          OR has_sequence_privilege(role_name, c.oid, 'SELECT')
          OR has_sequence_privilege(role_name, c.oid, 'UPDATE')
        )
    ) THEN
      RAISE EXCEPTION 'Role % has direct sequence privileges.', role_name;
    END IF;

    IF EXISTS (
      SELECT 1
      FROM pg_proc p
      JOIN pg_namespace n ON n.oid = p.pronamespace
      WHERE n.nspname = 'public'
        AND has_function_privilege(role_name, p.oid, 'EXECUTE')
    ) THEN
      RAISE EXCEPTION 'Role % can execute a public-schema function.', role_name;
    END IF;

    IF pg_has_role(role_name, 'riwaq_period_worker', 'MEMBER')
       OR pg_has_role(role_name, 'riwaq_worker_fn_owner', 'MEMBER')
       OR pg_has_role('riwaq_period_worker', role_name, 'MEMBER')
       OR pg_has_role('riwaq_worker_fn_owner', role_name, 'MEMBER') THEN
      RAISE EXCEPTION 'Role % has an unexpected worker-role membership.', role_name;
    END IF;
  END LOOP;

  -- Existing worker API remains intact and is not transferred to app roles.
  IF NOT has_function_privilege(
    'riwaq_period_worker',
    'public.worker_claim_completion_jobs(integer,integer,character varying)'::regprocedure,
    'EXECUTE'
  ) OR NOT has_function_privilege(
    'riwaq_period_worker',
    'public.worker_run_completion_sweep(uuid,uuid)'::regprocedure,
    'EXECUTE'
  ) OR NOT has_function_privilege(
    'riwaq_period_worker',
    'public.worker_finish_completion_job(uuid,uuid,boolean,text,jsonb,integer,character varying,character varying)'::regprocedure,
    'EXECUTE'
  ) THEN
    RAISE EXCEPTION 'The existing completion worker API grants changed unexpectedly.';
  END IF;

  IF has_function_privilege(
    'riwaq_period_worker',
    'public.claim_scheduled_jobs(character varying,integer,integer,character varying)'::regprocedure,
    'EXECUTE'
  ) OR has_function_privilege(
    'riwaq_period_worker',
    'public.prepare_notification_dispatch(uuid,uuid,character varying)'::regprocedure,
    'EXECUTE'
  ) THEN
    RAISE EXCEPTION 'The completion worker gained an unrelated function privilege.';
  END IF;
END;
$test$;
