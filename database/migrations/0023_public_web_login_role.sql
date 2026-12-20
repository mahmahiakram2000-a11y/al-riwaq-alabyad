-- Al-Riwaq Al-Abyad
-- Dedicated LOGIN identity for the public web connection.
-- It has no inherited object privileges; each pooled connection must SET ROLE
-- to riwaq_app_public before any application query is allowed.

BEGIN;

DO $migration$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_roles WHERE rolname = 'riwaq_app_public'
  ) THEN
    RAISE EXCEPTION
      'Required non-login role riwaq_app_public is missing; apply migrations 0016 and 0017 first.';
  END IF;

  IF EXISTS (
    SELECT 1 FROM pg_roles WHERE rolname = 'riwaq_public_login'
  ) THEN
    RAISE EXCEPTION
      'Role riwaq_public_login already exists; inspect it before applying migration 0023.';
  END IF;
END;
$migration$;

CREATE ROLE riwaq_public_login
  LOGIN
  NOINHERIT
  NOSUPERUSER
  NOCREATEDB
  NOCREATEROLE
  NOREPLICATION
  NOBYPASSRLS
  CONNECTION LIMIT 5;

-- No password is embedded in a migration or repository file. Provision the
-- credential separately through the Neon role controls after this migration
-- has been reviewed and explicitly approved for the intended branch.
GRANT riwaq_app_public TO riwaq_public_login
  WITH INHERIT FALSE, SET TRUE, ADMIN FALSE;

COMMENT ON ROLE riwaq_public_login IS
  'LOGIN identity for the public web pool only. It must SET ROLE riwaq_app_public on every connection; no password is stored in migrations.';

COMMIT;
