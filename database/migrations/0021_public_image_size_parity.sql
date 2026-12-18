-- Al-Riwaq Al-Abyad
-- 0021: align public image listing with the private image resolver size ceiling.
-- Keeps zero-byte and oversized attachments out of the public image catalogue.

BEGIN;

GRANT CREATE ON SCHEMA app_api TO riwaq_public_api_owner;
SET LOCAL ROLE riwaq_public_api_owner;

CREATE OR REPLACE FUNCTION app_api.public_listing_images(
  p_listing_number VARCHAR(20)
)
RETURNS TABLE (
  image_id UUID,
  mime_type VARCHAR(100),
  file_size_bytes BIGINT,
  is_primary BOOLEAN,
  display_order INTEGER
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, app_api, pg_temp
AS $function$
  SELECT
    a.id,
    a.mime_type,
    a.file_size_bytes,
    a.is_primary,
    a.sort_order
  FROM public.attachments a
  JOIN public.listings l ON l.id = a.listing_id
  JOIN public.categories c ON c.id = l.category_id
  JOIN public.categories parent ON parent.id = c.parent_id
  WHERE l.listing_number = p_listing_number
    AND l.listing_status = 'published'
    AND c.type = 'section'
    AND c.is_active = TRUE AND c.is_visible = TRUE
    AND parent.type = 'group'
    AND parent.is_active = TRUE AND parent.is_visible = TRUE
    AND a.attachment_type = 'listing_image'
    AND a.visibility = 'public'
    AND a.mime_type IN ('image/jpeg', 'image/png', 'image/webp')
    AND a.file_size_bytes > 0
    AND a.file_size_bytes <= 15728640
    AND EXISTS (
      SELECT 1
      FROM public.listing_periods lp
      WHERE lp.listing_id = l.id
        AND lp.period_status = 'active'
        AND lp.starts_at <= statement_timestamp()
        AND lp.ends_at > statement_timestamp()
    )
  ORDER BY a.is_primary DESC, a.sort_order, a.uploaded_at, a.id;
$function$;

COMMENT ON FUNCTION app_api.public_listing_images(VARCHAR) IS
  'Returns opaque image IDs and safe display metadata for eligible public listing_image attachments only. Enforces the same positive 15 MiB size ceiling as resolve_public_listing_image; never returns storage paths, object keys, or payment proofs.';

RESET ROLE;
REVOKE CREATE ON SCHEMA app_api FROM riwaq_public_api_owner;

COMMIT;
