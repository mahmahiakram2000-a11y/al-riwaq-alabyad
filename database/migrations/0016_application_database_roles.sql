-- Al-Riwaq Al-Abyad
-- Create non-login role identities for the public and administrative application
-- backends. This migration intentionally grants no table, sequence, or function
-- access; application APIs will be granted explicitly in later migrations.

BEGIN;

DO $migration$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_roles
    WHERE rolname IN ('riwaq_app_public', 'riwaq_app_admin')
  ) THEN
    RAISE EXCEPTION
      'An application database role already exists; inspect it before applying migration 0016.';
  END IF;
END;
$migration$;

CREATE ROLE riwaq_app_public
  NOLOGIN
  NOSUPERUSER
  NOCREATEDB
  NOCREATEROLE
  NOREPLICATION
  NOBYPASSRLS
  NOINHERIT;

CREATE ROLE riwaq_app_admin
  NOLOGIN
  NOSUPERUSER
  NOCREATEDB
  NOCREATEROLE
  NOREPLICATION
  NOBYPASSRLS
  NOINHERIT;

-- Schema visibility is not object access. No CREATE privilege is granted.
GRANT USAGE ON SCHEMA public TO riwaq_app_public, riwaq_app_admin;
REVOKE CREATE ON SCHEMA public FROM riwaq_app_public, riwaq_app_admin;

-- These roles are created above and therefore start without object ACLs.
-- Keep the boundary explicit for tables and sequences. Function privileges are
-- not revoked wholesale here because Neon may deny revoking functions owned by
-- restricted roles (such as the completion worker); the new roles have no
-- function grants, which is verified by migration tests.
REVOKE ALL PRIVILEGES ON ALL TABLES IN SCHEMA public
  FROM riwaq_app_public, riwaq_app_admin;
REVOKE ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public
  FROM riwaq_app_public, riwaq_app_admin;

-- These identities must never inherit worker or SECURITY DEFINER owner access.
DO $migration$
DECLARE
  app_role_name TEXT;
  privileged_role_name TEXT;
BEGIN
  FOREACH app_role_name IN ARRAY ARRAY[
    'riwaq_app_public',
    'riwaq_app_admin'
  ]
  LOOP
    FOREACH privileged_role_name IN ARRAY ARRAY[
      'riwaq_period_worker',
      'riwaq_worker_fn_owner'
    ]
    LOOP
      IF EXISTS (
        SELECT 1
        FROM pg_auth_members m
        JOIN pg_roles granted_role ON granted_role.oid = m.roleid
        JOIN pg_roles member_role ON member_role.oid = m.member
        WHERE (granted_role.rolname = privileged_role_name
               AND member_role.rolname = app_role_name)
           OR (granted_role.rolname = app_role_name
               AND member_role.rolname = privileged_role_name)
      ) THEN
        RAISE EXCEPTION
          'Unexpected membership relationship between % and %.',
          app_role_name, privileged_role_name;
      END IF;
    END LOOP;
  END LOOP;
END;
$migration$;

COMMENT ON ROLE riwaq_app_public IS
  'NOLOGIN identity for the trusted public application backend; receives only explicitly granted public API access.';
COMMENT ON ROLE riwaq_app_admin IS
  'NOLOGIN identity for the trusted administrative application backend; receives only explicitly granted admin API access.';

COMMIT;
