-- Additional postconditions for the Neon-compatible 0017 adapter.
-- Run after the adapted 0017 migration.

DO $postconditions$
BEGIN
  IF pg_has_role(current_user, 'riwaq_public_api_owner', 'MEMBER')
     OR pg_has_role(current_user, 'riwaq_admin_api_owner', 'MEMBER') THEN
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
