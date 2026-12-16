-- Al-Riwaq Al-Abyad
-- Remove PostgreSQL's implicit PUBLIC EXECUTE grant from existing functions.
-- Future functions created by the migration role in public must be private by default.

BEGIN;

DO $migration$
DECLARE
  function_signature TEXT;
BEGIN
  FOR function_signature IN
    SELECT p.oid::regprocedure::TEXT
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.prokind = 'f'
      AND p.proowner = (SELECT oid FROM pg_roles WHERE rolname = current_user)
    ORDER BY p.oid
  LOOP
    EXECUTE format(
      'REVOKE ALL PRIVILEGES ON FUNCTION %s FROM PUBLIC',
      function_signature
    );
  END LOOP;
END;
$migration$;

-- Applies to functions subsequently created by the role executing this migration.
-- In Neon this is neondb_owner; in CI it is the postgres migration role.
ALTER DEFAULT PRIVILEGES
  REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;

-- The SECURITY DEFINER completion sweep runs triggers as riwaq_worker_fn_owner.
-- Those triggers call this read-only identity helper when recording status changes.
GRANT EXECUTE ON FUNCTION public.current_admin_user_id()
  TO riwaq_worker_fn_owner;

-- The completion worker keeps only its already-audited explicit API grants.
-- No application/backend role is created or granted access in this migration.

COMMIT;
