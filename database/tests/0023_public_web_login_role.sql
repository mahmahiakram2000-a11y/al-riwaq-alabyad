-- Verify the public web LOGIN can assume only the curated public API role.
-- Run after migration 0023.

BEGIN;

DO $test$
DECLARE
  login_role RECORD;
BEGIN
  SELECT * INTO login_role
  FROM pg_roles
  WHERE rolname = 'riwaq_public_login';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'The riwaq_public_login role is missing.';
  END IF;

  IF NOT login_role.rolcanlogin
     OR login_role.rolsuper
     OR login_role.rolcreatedb
     OR login_role.rolcreaterole
     OR login_role.rolreplication
     OR login_role.rolbypassrls
     OR login_role.rolinherit
     OR login_role.rolconnlimit <> 5 THEN
    RAISE EXCEPTION 'The public LOGIN role has unsafe role attributes.';
  END IF;

  IF NOT pg_has_role('riwaq_public_login', 'riwaq_app_public', 'MEMBER')
     OR NOT pg_has_role('riwaq_public_login', 'riwaq_app_public', 'SET')
     OR pg_has_role('riwaq_public_login', 'riwaq_app_public', 'USAGE')
     OR EXISTS (
       SELECT 1
       FROM pg_auth_members m
       JOIN pg_roles granted ON granted.oid = m.roleid
       JOIN pg_roles member ON member.oid = m.member
       WHERE granted.rolname = 'riwaq_app_public'
         AND member.rolname = 'riwaq_public_login'
         AND m.admin_option
     ) THEN
    RAISE EXCEPTION 'The public LOGIN role membership options are incorrect.';
  END IF;

  IF has_schema_privilege('riwaq_public_login', 'app_api', 'USAGE')
     OR has_schema_privilege('riwaq_public_login', 'public', 'CREATE')
     OR has_table_privilege('riwaq_public_login', 'public.categories', 'SELECT')
     OR has_table_privilege('riwaq_public_login', 'public.listings', 'SELECT')
     OR has_table_privilege('riwaq_public_login', 'public.requests', 'SELECT')
     OR has_table_privilege('riwaq_public_login', 'public.payments', 'SELECT')
     OR has_function_privilege(
       'riwaq_public_login',
       'app_api.public_categories()',
       'EXECUTE'
     ) THEN
    RAISE EXCEPTION 'The public LOGIN role has direct or inherited object access.';
  END IF;
END;
$test$;

-- Simulate the application pool's per-connection role switch.
SET LOCAL ROLE riwaq_public_login;
DO $login$
BEGIN
  IF current_user <> 'riwaq_public_login' THEN
    RAISE EXCEPTION 'The connection did not begin as riwaq_public_login.';
  END IF;
END;
$login$;

SET LOCAL ROLE riwaq_app_public;
DO $public$
BEGIN
  IF current_user <> 'riwaq_app_public' THEN
    RAISE EXCEPTION 'The public LOGIN could not assume riwaq_app_public.';
  END IF;

  PERFORM * FROM app_api.public_categories();
  PERFORM * FROM app_api.public_current_prices();
  PERFORM * FROM app_api.public_duration_options();

  BEGIN
    PERFORM 1 FROM public.requests;
    RAISE EXCEPTION 'The public application role unexpectedly read requests.';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;
END;
$public$;

RESET ROLE;
ROLLBACK;
