-- Additional postconditions for the Neon-compatible 0017 adapter.
-- Run after the adapted 0017 migration.

DO $postconditions$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_auth_members m
    JOIN pg_roles granted_role ON granted_role.oid = m.roleid
    JOIN pg_roles member_role ON member_role.oid = m.member
    WHERE member_role.rolname = current_user
      AND granted_role.rolname IN ('riwaq_public_api_owner', 'riwaq_admin_api_owner')
  ) THEN
    RAISE EXCEPTION 'Migration executor retained temporary API-owner membership.';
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
