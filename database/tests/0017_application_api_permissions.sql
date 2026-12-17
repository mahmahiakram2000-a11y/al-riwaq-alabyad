-- Verify the 0017 application API boundary on a disposable PostgreSQL database.
-- Run after migrations 0001 through 0017 and the 0016 role test.

DO $test$
DECLARE
  role_name TEXT;
  fn TEXT;
BEGIN
  IF pg_has_role('riwaq_app_public', 'riwaq_public_api_owner', 'MEMBER')
     OR pg_has_role('riwaq_app_public', 'riwaq_admin_api_owner', 'MEMBER')
     OR pg_has_role('riwaq_app_admin', 'riwaq_public_api_owner', 'MEMBER')
     OR pg_has_role('riwaq_app_admin', 'riwaq_admin_api_owner', 'MEMBER')
     OR pg_has_role('riwaq_app_public', 'riwaq_period_worker', 'MEMBER')
     OR pg_has_role('riwaq_app_public', 'riwaq_worker_fn_owner', 'MEMBER')
     OR pg_has_role('riwaq_app_admin', 'riwaq_period_worker', 'MEMBER')
     OR pg_has_role('riwaq_app_admin', 'riwaq_worker_fn_owner', 'MEMBER') THEN
    RAISE EXCEPTION 'An application role has an unsafe function-owner or worker membership.';
  END IF;

  IF has_table_privilege('riwaq_public_api_owner', 'public.applicants', 'SELECT')
     OR has_table_privilege('riwaq_public_api_owner', 'public.payments', 'SELECT')
     OR has_table_privilege('riwaq_admin_api_owner', 'public.scheduled_jobs', 'SELECT')
     OR has_table_privilege('riwaq_admin_api_owner', 'public.notification_outbox', 'SELECT') THEN
    RAISE EXCEPTION 'An API function owner has access outside its approved data boundary.';
  END IF;

  FOREACH role_name IN ARRAY ARRAY['riwaq_app_public', 'riwaq_app_admin'] LOOP
    IF NOT has_schema_privilege(role_name, 'app_api', 'USAGE') THEN
      RAISE EXCEPTION 'Role % cannot use the application API schema.', role_name;
    END IF;

    IF has_schema_privilege(role_name, 'app_api', 'CREATE') THEN
      RAISE EXCEPTION 'Role % can create objects in the application API schema.', role_name;
    END IF;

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
        )
    ) THEN
      RAISE EXCEPTION 'Role % gained direct table access.', role_name;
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
  END LOOP;

  IF has_function_privilege(
    'riwaq_app_public',
    'app_api.admin_get_dashboard_summary()',
    'EXECUTE'
  ) OR has_function_privilege(
    'riwaq_app_public',
    'app_api.admin_list_requests(character varying,integer,integer)',
    'EXECUTE'
  ) OR has_function_privilege(
    'riwaq_app_public',
    'app_api.admin_get_payment_review(uuid)',
    'EXECUTE'
  ) THEN
    RAISE EXCEPTION 'The public application role can execute an administrative API.';
  END IF;

  IF has_function_privilege(
    'riwaq_app_admin',
    'app_api.public_get_categories()',
    'EXECUTE'
  ) OR has_function_privilege(
    'riwaq_app_admin',
    'app_api.public_get_listings(text,integer,integer)',
    'EXECUTE'
  ) THEN
    RAISE EXCEPTION 'The administrative role unexpectedly received the public API grants.';
  END IF;

  IF has_function_privilege(
    'riwaq_public_api_owner',
    'public.admin_has_permission(uuid,character varying)',
    'EXECUTE'
  ) THEN
    RAISE EXCEPTION 'The public API owner can execute an administrative permission helper.';
  END IF;

  FOREACH fn IN ARRAY ARRAY[
    'app_api.public_get_categories()',
    'app_api.public_get_listings(text,integer,integer)',
    'app_api.public_get_listing(character varying)',
    'app_api.public_get_publication_options()'
  ] LOOP
    IF NOT has_function_privilege('riwaq_app_public', fn, 'EXECUTE') THEN
      RAISE EXCEPTION 'The public API grant is missing for %.', fn;
    END IF;
    IF has_function_privilege('riwaq_app_admin', fn, 'EXECUTE') THEN
      RAISE EXCEPTION 'The admin role unexpectedly has public API grant for %.', fn;
    END IF;
  END LOOP;

  FOREACH fn IN ARRAY ARRAY[
    'app_api.admin_get_dashboard_summary()',
    'app_api.admin_list_requests(character varying,integer,integer)',
    'app_api.admin_get_payment_review(uuid)'
  ] LOOP
    IF NOT has_function_privilege('riwaq_app_admin', fn, 'EXECUTE') THEN
      RAISE EXCEPTION 'The administrative API grant is missing for %.', fn;
    END IF;
  END LOOP;
END;
$test$;

-- The public role can call only the published-data APIs, not read source tables.
SET ROLE riwaq_app_public;
SELECT app_api.public_get_categories();
SELECT app_api.public_get_listings(NULL, 10, 0);
SELECT app_api.public_get_publication_options();

DO $test$
BEGIN
  BEGIN
    PERFORM count(*) FROM public.categories;
    RAISE EXCEPTION 'The public role unexpectedly read the categories table.';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;

  BEGIN
    PERFORM app_api.admin_get_dashboard_summary();
    RAISE EXCEPTION 'The public role unexpectedly executed an admin API.';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;
END;
$test$;
RESET ROLE;

-- Create a disposable owner identity using the privileged migration-test role.
INSERT INTO public.admin_users (
  email, display_name, auth_provider, auth_subject, is_active
)
VALUES (
  'migration-0017-owner@example.invalid',
  'Migration 0017 Test Owner',
  'oidc',
  'migration-0017-test-owner',
  TRUE
);

INSERT INTO public.admin_roles (role_key, role_name, description)
VALUES (
  'migration_0017_test_role',
  'Migration 0017 Test Role',
  'Disposable role used only by the migration integration test.'
);

INSERT INTO public.admin_role_permissions (admin_role_id, admin_permission_id)
SELECT r.id, p.id
FROM public.admin_roles r
JOIN public.admin_permissions p
  ON p.permission_key IN ('dashboard.view', 'requests.view')
WHERE r.role_key = 'migration_0017_test_role';

INSERT INTO public.admin_user_roles (admin_user_id, admin_role_id)
SELECT u.id, r.id
FROM public.admin_users u
CROSS JOIN public.admin_roles r
WHERE u.email = 'migration-0017-owner@example.invalid'
  AND r.role_key = 'migration_0017_test_role';

-- Capture the fixture identity before switching to the restricted application role.
SELECT id AS test_admin_id FROM public.admin_users
WHERE email = 'migration-0017-owner@example.invalid' \gset

-- The trusted backend establishes the verified identity in its transaction.
SET ROLE riwaq_app_admin;
SELECT set_config('app.admin_user_id', '', FALSE);
DO $test$
BEGIN
  BEGIN
    PERFORM app_api.admin_get_dashboard_summary();
    RAISE EXCEPTION 'An admin API call succeeded without an authenticated admin context.';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM = 'An admin API call succeeded without an authenticated admin context.' THEN
      RAISE;
    END IF;
  END;
END;
$test$;

SELECT set_config('app.admin_user_id', :'test_admin_id', FALSE);

SELECT app_api.admin_get_dashboard_summary();
SELECT app_api.admin_list_requests(NULL, 10, 0);
RESET ROLE;

-- Deactivate the fixture identity. Administrative identities are intentionally
-- non-deletable; the disposable database is discarded after this workflow.
UPDATE public.admin_users
SET is_active = FALSE
WHERE email = 'migration-0017-owner@example.invalid';
DELETE FROM public.admin_user_roles
WHERE admin_user_id = (
  SELECT id FROM public.admin_users
  WHERE email = 'migration-0017-owner@example.invalid'
);
DELETE FROM public.admin_role_permissions
WHERE admin_role_id = (
  SELECT id FROM public.admin_roles
  WHERE role_key = 'migration_0017_test_role'
);
DELETE FROM public.admin_roles
WHERE role_key = 'migration_0017_test_role';
