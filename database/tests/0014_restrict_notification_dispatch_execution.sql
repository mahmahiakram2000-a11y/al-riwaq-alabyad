-- Verify that notification dispatch authorization is not inherited from PUBLIC.
DO $$
DECLARE
  function_acl aclitem[];
BEGIN
  SELECT COALESCE(p.proacl, acldefault('f', p.proowner))
    INTO function_acl
  FROM pg_proc p
  WHERE p.oid = 'public.prepare_notification_dispatch(uuid,uuid,character varying)'::regprocedure;

  IF function_acl IS NULL THEN
    RAISE EXCEPTION 'Notification dispatch function was not found.';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM aclexplode(function_acl) AS privilege
    WHERE privilege.grantee = 0
      AND privilege.privilege_type = 'EXECUTE'
  ) THEN
    RAISE EXCEPTION 'PUBLIC can execute notification dispatch authorization.';
  END IF;

  IF has_function_privilege(
    'riwaq_period_worker',
    'public.prepare_notification_dispatch(uuid,uuid,character varying)',
    'EXECUTE'
  ) THEN
    RAISE EXCEPTION 'Completion worker can execute notification dispatch authorization.';
  END IF;
END;
$$;
