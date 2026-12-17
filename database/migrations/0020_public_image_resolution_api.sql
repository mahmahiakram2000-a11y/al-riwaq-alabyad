-- Al-Riwaq Al-Abyad
-- 0020: narrowly scoped public-image authorization resolver.
-- The resolver returns a private storage path only to the trusted server-side
-- public application role, after rechecking current listing/image eligibility.
-- No storage provider, bucket, credential, route, or public URL is configured.

BEGIN;

DO $roles$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_roles WHERE rolname = 'riwaq_public_image_api_owner'
  ) THEN
    CREATE ROLE riwaq_public_image_api_owner;
  END IF;
END;
$roles$;

ALTER ROLE riwaq_public_image_api_owner
  NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE
  NOINHERIT NOREPLICATION NOBYPASSRLS;

GRANT USAGE ON SCHEMA public TO riwaq_public_image_api_owner;
GRANT USAGE ON SCHEMA app_api TO riwaq_public_image_api_owner;

-- Exact source columns only. In particular, no applicant/request/payment
-- tables, file names, or broad table-level SELECT are granted.
GRANT SELECT (id, listing_number, listing_status, category_id)
  ON public.listings TO riwaq_public_image_api_owner;

GRANT SELECT (id, parent_id, type, is_active, is_visible)
  ON public.categories TO riwaq_public_image_api_owner;

GRANT SELECT (listing_id, period_status, starts_at, ends_at)
  ON public.listing_periods TO riwaq_public_image_api_owner;

GRANT SELECT (
  id, listing_id, attachment_type, visibility,
  mime_type, file_size_bytes, storage_path
) ON public.attachments TO riwaq_public_image_api_owner;

-- Managed PostgreSQL providers may require the migration executor to SET
-- this narrowly scoped NOLOGIN owner role while creating its SECURITY DEFINER
-- routine. The membership is SET-only and does not grant inherited access.
GRANT riwaq_public_image_api_owner TO CURRENT_USER
  WITH INHERIT FALSE, SET TRUE;

GRANT CREATE ON SCHEMA app_api TO riwaq_public_image_api_owner;
SET LOCAL ROLE riwaq_public_image_api_owner;

CREATE FUNCTION app_api.resolve_public_listing_image(
  p_listing_number VARCHAR(20),
  p_image_id UUID
)
RETURNS TABLE (
  storage_path TEXT,
  mime_type VARCHAR(100),
  file_size_bytes BIGINT
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, app_api, pg_temp
AS $function$
  SELECT
    a.storage_path,
    a.mime_type,
    a.file_size_bytes
  FROM public.listings l
  JOIN public.categories c
    ON c.id = l.category_id
  JOIN public.categories parent
    ON parent.id = c.parent_id
  JOIN public.attachments a
    ON a.listing_id = l.id
  WHERE l.listing_number = p_listing_number
    AND l.listing_status = 'published'
    AND c.type = 'section'
    AND c.is_active = TRUE
    AND c.is_visible = TRUE
    AND parent.type = 'group'
    AND parent.is_active = TRUE
    AND parent.is_visible = TRUE
    AND EXISTS (
      SELECT 1
      FROM public.listing_periods lp
      WHERE lp.listing_id = l.id
        AND lp.period_status = 'active'
        AND lp.starts_at <= statement_timestamp()
        AND lp.ends_at > statement_timestamp()
    )
    AND a.id = p_image_id
    AND a.attachment_type = 'listing_image'
    AND a.visibility = 'public'
    AND a.mime_type IN ('image/jpeg', 'image/png', 'image/webp')
    AND a.file_size_bytes > 0
    AND a.file_size_bytes <= 15728640
  LIMIT 1;
$function$;

REVOKE ALL ON FUNCTION
  app_api.resolve_public_listing_image(VARCHAR, UUID)
FROM PUBLIC;

GRANT EXECUTE ON FUNCTION
  app_api.resolve_public_listing_image(VARCHAR, UUID)
TO riwaq_app_public;

COMMENT ON FUNCTION
  app_api.resolve_public_listing_image(VARCHAR, UUID) IS
  'Server-only resolver for an eligible public listing image. Returns storage_path only after rechecking publication, category visibility, attachment association, purpose, visibility, MIME, and the fixed 15 MiB size ceiling. Never expose its result to a browser or public DTO.';

RESET ROLE;

-- The executor needed SET-only membership solely to create this function.
-- Remove that temporary membership so the migration runner cannot later
-- assume the resolver owner role.
REVOKE riwaq_public_image_api_owner FROM CURRENT_USER;

-- Remove the temporary schema-creation capability. The owner retains only
-- USAGE plus ownership of this one routine.
REVOKE CREATE ON SCHEMA app_api FROM riwaq_public_image_api_owner;

COMMIT;
