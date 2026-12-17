-- Al-Riwaq Al-Abyad
-- 0018 tests: public prices must inherit parent-group visibility.

BEGIN;

DO $test$
DECLARE
  function_definition TEXT;
  function_owner TEXT;
  function_is_security_definer BOOLEAN;
  function_search_path TEXT[];
BEGIN
  SELECT
    pg_get_functiondef(p.oid),
    pg_get_userbyid(p.proowner),
    p.prosecdef,
    p.proconfig
  INTO
    function_definition,
    function_owner,
    function_is_security_definer,
    function_search_path
  FROM pg_proc p
  JOIN pg_namespace n ON n.oid = p.pronamespace
  WHERE n.nspname = 'app_api'
    AND p.proname = 'public_current_prices'
    AND pg_get_function_identity_arguments(p.oid) = '';

  IF function_definition IS NULL THEN
    RAISE EXCEPTION 'The public current-prices API function is missing.';
  END IF;

  IF function_owner <> 'riwaq_public_api_owner' THEN
    RAISE EXCEPTION 'The public prices API has unexpected owner: %.', function_owner;
  END IF;

  IF NOT function_is_security_definer THEN
    RAISE EXCEPTION 'The public prices API must remain SECURITY DEFINER.';
  END IF;

  IF NOT ('search_path=pg_catalog, public, app_api, pg_temp' = ANY(function_search_path)) THEN
    RAISE EXCEPTION 'The public prices API lost its fixed search_path.';
  END IF;

  IF position('LEFT JOIN public.categories parent ON parent.id = c.parent_id' IN function_definition) = 0
     OR position('parent.type = ''group''' IN function_definition) = 0
     OR position('parent.is_active = TRUE' IN function_definition) = 0
     OR position('parent.is_visible = TRUE' IN function_definition) = 0 THEN
    RAISE EXCEPTION 'Public section prices do not enforce parent-group visibility.';
  END IF;

  IF position('c.type = ''group''' IN function_definition) = 0 THEN
    RAISE EXCEPTION 'Group-level prices must remain supported.';
  END IF;

  IF has_function_privilege(
       'riwaq_app_public',
       'app_api.public_current_prices()',
       'EXECUTE'
     ) IS NOT TRUE
     OR has_function_privilege(
       'riwaq_app_admin',
       'app_api.public_current_prices()',
       'EXECUTE'
     ) IS NOT TRUE THEN
    RAISE EXCEPTION 'Expected application roles lost public price API execution.';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM pg_proc p
    CROSS JOIN LATERAL aclexplode(COALESCE(
      p.proacl,
      acldefault('f', p.proowner)
    )) acl
    WHERE p.oid = 'app_api.public_current_prices()'::regprocedure
      AND acl.grantee = 0
      AND acl.privilege_type = 'EXECUTE'
  ) THEN
    RAISE EXCEPTION 'PUBLIC must not execute the public prices API directly.';
  END IF;

  IF has_schema_privilege('riwaq_public_api_owner', 'app_api', 'CREATE') THEN
    RAISE EXCEPTION 'The public API owner retained temporary schema CREATE privilege.';
  END IF;
END;
$test$;

ROLLBACK;
