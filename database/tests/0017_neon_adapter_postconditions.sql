-- Postconditions for the Neon-compatible application API migration 0017.
-- Neon may retain a database-owner membership under its platform-managed grantor.
-- Such membership must allow SET ROLE only, never inherited or admin privileges.
-- Application and worker roles must remain completely separate from API-owner roles.

DO $postconditions$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_auth_members m
    JOIN pg_roles granted_role ON granted_role.oid = m.roleid
    JOIN pg_roles member_role ON member_role.oid = m.member
    WHERE granted_role.rolname IN ('riwaq_public_api_owner', 'riwaq_admin_api_owner')
      AND (m.inherit_option OR NOT m.set_option OR m.admin_option)
  ) THEN
    RAISE EXCEPTION 'API-owner memberships must use INHERIT FALSE, SET TRUE, and ADMIN FALSE.';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM pg_auth_members m
    JOIN pg_roles granted_role ON granted_role.oid = m.roleid
    JOIN pg_roles member_role ON member_role.oid = m.member
    WHERE (
      granted_role.rolname IN ('riwaq_public_api_owner', 'riwaq_admin_api_owner',
                               'riwaq_period_worker', 'riwaq_worker_fn_owner')
      AND member_role.rolname IN ('riwaq_app_public', 'riwaq_app_admin')
    ) OR (
      granted_role.rolname IN ('riwaq_app_public', 'riwaq_app_admin')
      AND member_role.rolname IN ('riwaq_public_api_owner', 'riwaq_admin_api_owner',
                                  'riwaq_period_worker', 'riwaq_worker_fn_owner')
    )
  ) THEN
    RAISE EXCEPTION 'Application roles must not be members of API-owner or worker roles, and vice versa.';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_roles
    WHERE rolname = 'riwaq_public_api_owner'
      AND NOT rolcanlogin AND NOT rolsuper AND NOT rolcreatedb
      AND NOT rolcreaterole AND NOT rolreplication
      AND NOT rolbypassrls AND NOT rolinherit
  ) OR NOT EXISTS (
    SELECT 1 FROM pg_roles
    WHERE rolname = 'riwaq_admin_api_owner'
      AND NOT rolcanlogin AND NOT rolsuper AND NOT rolcreatedb
      AND NOT rolcreaterole AND NOT rolreplication
      AND NOT rolbypassrls AND NOT rolinherit
  ) THEN
    RAISE EXCEPTION 'Neon API-owner roles are not safely restricted.';
  END IF;
END;
$postconditions$;
