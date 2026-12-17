-- 0017 application API permission boundary tests.
-- Run after migrations 0001-0017 and their preceding tests.

BEGIN;

DO $roles$
DECLARE
  role_name TEXT;
  role_row RECORD;
  fn RECORD;
BEGIN
  FOREACH role_name IN ARRAY ARRAY[
    'riwaq_public_api_owner', 'riwaq_admin_api_owner',
    'riwaq_app_public', 'riwaq_app_admin'
  ]
  LOOP
    SELECT * INTO role_row FROM pg_roles WHERE rolname = role_name;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Required role % does not exist.', role_name;
    END IF;
    IF role_row.rolcanlogin OR role_row.rolsuper
       OR role_row.rolcreatedb OR role_row.rolcreaterole
       OR role_row.rolreplication OR role_row.rolbypassrls
       OR role_row.rolinherit THEN
      RAISE EXCEPTION 'Role % is missing a required non-login restricted attribute.', role_name;
    END IF;
  END LOOP;

  IF has_schema_privilege('riwaq_app_public', 'public', 'CREATE')
     OR has_schema_privilege('riwaq_app_admin', 'public', 'CREATE')
     OR has_schema_privilege('riwaq_app_public', 'app_api', 'CREATE')
     OR has_schema_privilege('riwaq_app_admin', 'app_api', 'CREATE') THEN
    RAISE EXCEPTION 'Application roles must not create objects in API schemas.';
  END IF;

  IF position(
       'listing_periods' IN pg_get_functiondef(
         'app_api.public_listings(character varying,integer,integer)'::regprocedure
       )
     ) = 0
     OR position(
       'ends_at > statement_timestamp()' IN pg_get_functiondef(
         'app_api.public_listings(character varying,integer,integer)'::regprocedure
       )
     ) = 0
     OR position(
       'ends_at > statement_timestamp()' IN pg_get_functiondef(
         'app_api.public_listing_images(uuid)'::regprocedure
       )
     ) = 0 THEN
    RAISE EXCEPTION 'Public listing and image APIs must exclude expired publication periods.';
  END IF;

  IF has_table_privilege('riwaq_app_public', 'public.requests', 'SELECT')
     OR has_table_privilege('riwaq_app_public', 'public.payments', 'SELECT')
     OR has_table_privilege('riwaq_app_public', 'public.attachments', 'SELECT')
     OR has_table_privilege('riwaq_app_public', 'public.categories', 'SELECT')
     OR has_table_privilege('riwaq_app_public', 'public.listings', 'SELECT')
     OR has_table_privilege('riwaq_app_admin', 'public.requests', 'SELECT')
     OR has_table_privilege('riwaq_app_admin', 'public.payments', 'SELECT')
     OR has_table_privilege('riwaq_app_admin', 'public.attachments', 'SELECT')
     OR has_table_privilege('riwaq_app_admin', 'public.status_history', 'INSERT') THEN
    RAISE EXCEPTION 'Application roles must not access protected tables directly.';
  END IF;

  IF has_function_privilege('riwaq_app_public',
       'app_api.admin_list_requests(character varying,integer,integer)', 'EXECUTE')
     OR has_function_privilege('riwaq_app_public',
       'app_api.admin_payment_records(uuid)', 'EXECUTE')
     OR has_function_privilege('riwaq_app_public',
       'app_api.admin_set_request_status(uuid,character varying,text,text)', 'EXECUTE')
     OR has_function_privilege('riwaq_app_public',
       'public.worker_claim_completion_jobs(character varying,integer,integer)', 'EXECUTE')
     OR has_function_privilege('riwaq_app_admin',
       'public.worker_claim_completion_jobs(character varying,integer,integer)', 'EXECUTE') THEN
    RAISE EXCEPTION 'An application role can execute an administrative or worker-only routine.';
  END IF;

  IF NOT has_function_privilege('riwaq_app_public',
       'app_api.public_categories()', 'EXECUTE')
     OR NOT has_function_privilege('riwaq_app_public',
       'app_api.public_listings(character varying,integer,integer)', 'EXECUTE')
     OR NOT has_function_privilege('riwaq_app_admin',
       'app_api.admin_list_requests(character varying,integer,integer)', 'EXECUTE')
     OR NOT has_function_privilege('riwaq_app_admin',
       'app_api.admin_payment_records(uuid)', 'EXECUTE') THEN
    RAISE EXCEPTION 'An expected explicit API function grant is missing.';
  END IF;

  FOR fn IN
    SELECT p.oid::regprocedure AS signature, p.proowner,
           p.prosecdef, p.proconfig
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'app_api'
  LOOP
    IF NOT fn.prosecdef THEN
      RAISE EXCEPTION 'API routine % must be SECURITY DEFINER.', fn.signature;
    END IF;
    IF pg_get_userbyid(fn.proowner) NOT IN (
      'riwaq_public_api_owner', 'riwaq_admin_api_owner'
    ) THEN
      RAISE EXCEPTION 'API routine % has an unexpected owner.', fn.signature;
    END IF;
    IF NOT EXISTS (
      SELECT 1 FROM unnest(fn.proconfig) AS settings(config)
      WHERE settings.config = 'search_path=pg_catalog, public, app_api, pg_temp'
    ) THEN
      RAISE EXCEPTION 'API routine % lacks its fixed search_path.', fn.signature;
    END IF;
    IF EXISTS (
      SELECT 1 FROM aclexplode(COALESCE(
        (SELECT proacl FROM pg_proc WHERE oid = fn.signature::regprocedure),
        acldefault('f', fn.proowner)
      )) acl
      WHERE acl.grantee = 0 AND acl.privilege_type = 'EXECUTE'
    ) THEN
      RAISE EXCEPTION 'PUBLIC can execute API routine %.', fn.signature;
    END IF;
  END LOOP;
END;
$roles$;

-- The public role can invoke curated reads, but not see the underlying tables
-- or discover private payment proofs through the public image endpoint.
SET LOCAL ROLE riwaq_app_public;
DO $public$
BEGIN
  PERFORM * FROM app_api.public_categories();
  PERFORM * FROM app_api.public_listings(NULL, 10000, -5);
  PERFORM * FROM app_api.public_current_prices();
  PERFORM * FROM app_api.public_duration_options();

  BEGIN
    PERFORM 1 FROM public.requests;
    RAISE EXCEPTION 'Public role unexpectedly selected requests.';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;

  BEGIN
    PERFORM * FROM app_api.admin_list_requests(NULL, 10, 0);
    RAISE EXCEPTION 'Public role unexpectedly executed admin API.';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;
END;
$public$;
RESET ROLE;

-- The admin role can call admin endpoints, but an absent authenticated
-- transaction identity is rejected before any administrative data is returned.
SET LOCAL ROLE riwaq_app_admin;
DO $admin$
BEGIN
  BEGIN
    PERFORM * FROM app_api.admin_list_requests(NULL, 10, 0);
    RAISE EXCEPTION 'Admin API accepted a missing administrative identity.';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM NOT LIKE 'An authenticated administrative identity is required.%' THEN
      RAISE;
    END IF;
  END;

  BEGIN
    PERFORM * FROM app_api.admin_payment_records(gen_random_uuid());
    RAISE EXCEPTION 'Admin payment API accepted a missing administrative identity.';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM NOT LIKE 'An authenticated administrative identity is required.%' THEN
      RAISE;
    END IF;
  END;

  BEGIN
    UPDATE public.requests SET admin_notes = 'forbidden';
    RAISE EXCEPTION 'Admin application role unexpectedly updated requests directly.';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;

  BEGIN
    UPDATE public.listings SET listing_status = 'published';
    RAISE EXCEPTION 'Admin application role unexpectedly changed listing lifecycle directly.';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;

  BEGIN
    PERFORM 1 FROM public.attachments;
    RAISE EXCEPTION 'Admin application role unexpectedly selected private attachment metadata directly.';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;
END;
$admin$;
RESET ROLE;

-- Function owners have separate, non-inheriting, non-login identities.
DO $owners$
BEGIN
  IF NOT pg_has_role('riwaq_public_api_owner', 'riwaq_admin_api_owner', 'MEMBER')
     AND NOT pg_has_role('riwaq_admin_api_owner', 'riwaq_public_api_owner', 'MEMBER')
     AND NOT pg_has_role('riwaq_public_api_owner', 'riwaq_period_worker', 'MEMBER')
     AND NOT pg_has_role('riwaq_admin_api_owner', 'riwaq_period_worker', 'MEMBER') THEN
    NULL;
  ELSE
    RAISE EXCEPTION 'API owner roles must not inherit other API or worker identities.';
  END IF;

  IF NOT has_table_privilege('riwaq_public_api_owner', 'public.categories', 'SELECT')
     OR NOT has_table_privilege('riwaq_public_api_owner', 'public.listings', 'SELECT')
     OR NOT has_table_privilege('riwaq_public_api_owner', 'public.listing_periods', 'SELECT')
     OR has_table_privilege('riwaq_public_api_owner', 'public.requests', 'SELECT')
     OR has_table_privilege('riwaq_public_api_owner', 'public.payments', 'SELECT')
     OR NOT has_table_privilege('riwaq_admin_api_owner', 'public.requests', 'SELECT')
     OR NOT has_table_privilege('riwaq_admin_api_owner', 'public.payments', 'SELECT')
     OR NOT has_table_privilege('riwaq_admin_api_owner', 'public.status_history', 'INSERT')
     OR has_table_privilege('riwaq_admin_api_owner', 'public.listings', 'UPDATE') THEN
    RAISE EXCEPTION 'Function-owner table privileges do not match their scopes.';
  END IF;
END;
$owners$;

ROLLBACK;
