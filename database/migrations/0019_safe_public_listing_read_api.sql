-- Al-Riwaq Al-Abyad
-- 0019: safe public listing reads and canonical location codes.
-- Replaces the unsafe raw-JSONB and storage-path public functions from 0017.
-- This migration does not configure storage, connect the website, or expose
-- any applicant/request/payment data.

BEGIN;

-- Canonical location identity is stored as string codes. The application
-- validates commune-to-wilaya parent membership against data/algeria-locations.json.
ALTER TABLE public.listings
  ADD COLUMN wilaya_code VARCHAR(2),
  ADD COLUMN commune_code VARCHAR(4),
  ADD COLUMN locality VARCHAR(160);

ALTER TABLE public.listings
  ADD CONSTRAINT listings_wilaya_code_format_check
    CHECK (wilaya_code IS NULL OR wilaya_code ~ '^[0-9]{2}$'),
  ADD CONSTRAINT listings_commune_code_format_check
    CHECK (commune_code IS NULL OR commune_code ~ '^[0-9]{4}$'),
  ADD CONSTRAINT listings_commune_requires_wilaya_check
    CHECK (commune_code IS NULL OR wilaya_code IS NOT NULL),
  ADD CONSTRAINT listings_locality_trimmed_check
    CHECK (locality IS NULL OR (
      length(btrim(locality)) BETWEEN 1 AND 160
    ));

CREATE INDEX listings_public_location_idx
  ON public.listings (wilaya_code, commune_code, listing_status);

-- The public API owner needs only the opaque attachment ID in addition to
-- the already granted public-image metadata columns. storage_path is never
-- selected by a public API function.
GRANT SELECT (id) ON public.attachments TO riwaq_public_api_owner;
-- The new public API does not need original file names or private object paths.
REVOKE SELECT (file_name, storage_path)
  ON public.attachments FROM riwaq_public_api_owner;

-- Recreate the public read surface as the function owner. This owner-scoped
-- DDL also works with restricted managed-Postgres ownership boundaries.
GRANT CREATE ON SCHEMA app_api TO riwaq_public_api_owner;
SET LOCAL ROLE riwaq_public_api_owner;

DROP FUNCTION app_api.public_listings(VARCHAR, INTEGER, INTEGER);
DROP FUNCTION app_api.public_listing_images(UUID);

CREATE FUNCTION app_api.public_listing_page(
  p_category_slug VARCHAR(180) DEFAULT NULL,
  p_wilaya_code VARCHAR(2) DEFAULT NULL,
  p_commune_code VARCHAR(4) DEFAULT NULL,
  p_limit INTEGER DEFAULT 20,
  p_offset INTEGER DEFAULT 0
)
RETURNS TABLE (
  listing_number VARCHAR(20),
  title VARCHAR(240),
  description TEXT,
  category_slug VARCHAR(180),
  category_name VARCHAR(180),
  group_name VARCHAR(180),
  first_published_at TIMESTAMPTZ,
  last_published_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,
  wilaya_code VARCHAR(2),
  commune_code VARCHAR(4),
  locality VARCHAR(160),
  public_features JSONB
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, app_api, pg_temp
AS $function$
BEGIN
  IF p_wilaya_code IS NOT NULL
     AND (length(p_wilaya_code) <> 2 OR p_wilaya_code !~ '^[0-9]{2}') THEN
    RAISE EXCEPTION 'Invalid wilaya code format.'
      USING ERRCODE = '22023';
  END IF;

  IF p_commune_code IS NOT NULL
     AND (length(p_commune_code) <> 4 OR p_commune_code !~ '^[0-9]{4}') THEN
    RAISE EXCEPTION 'Invalid commune code format.'
      USING ERRCODE = '22023';
  END IF;

  IF p_commune_code IS NOT NULL AND p_wilaya_code IS NULL THEN
    RAISE EXCEPTION 'A commune filter requires a wilaya code.'
      USING ERRCODE = '22023';
  END IF;

  RETURN QUERY
  SELECT
    l.listing_number,
    l.title,
    l.description,
    c.slug,
    c.name,
    parent.name,
    l.first_published_at,
    l.last_published_at,
    l.expires_at,
    l.wilaya_code,
    l.commune_code,
    l.locality,
    '{}'::JSONB
  FROM public.listings l
  JOIN public.categories c ON c.id = l.category_id
  JOIN public.categories parent ON parent.id = c.parent_id
  WHERE l.listing_status = 'published'
    AND c.type = 'section'
    AND c.is_active = TRUE AND c.is_visible = TRUE
    AND parent.type = 'group'
    AND parent.is_active = TRUE AND parent.is_visible = TRUE
    AND (p_category_slug IS NULL OR c.slug = p_category_slug)
    AND (p_wilaya_code IS NULL OR l.wilaya_code = p_wilaya_code)
    AND (p_commune_code IS NULL OR l.commune_code = p_commune_code)
    AND EXISTS (
      SELECT 1
      FROM public.listing_periods lp
      WHERE lp.listing_id = l.id
        AND lp.period_status = 'active'
        AND lp.starts_at <= statement_timestamp()
        AND lp.ends_at > statement_timestamp()
    )
  ORDER BY
    l.last_published_at DESC NULLS LAST,
    l.created_at DESC,
    l.listing_number DESC
  LIMIT LEAST(GREATEST(COALESCE(p_limit, 20), 1), 100)
  OFFSET GREATEST(COALESCE(p_offset, 0), 0);
END;
$function$;

CREATE FUNCTION app_api.public_listings_count(
  p_category_slug VARCHAR(180) DEFAULT NULL,
  p_wilaya_code VARCHAR(2) DEFAULT NULL,
  p_commune_code VARCHAR(4) DEFAULT NULL
)
RETURNS BIGINT
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, app_api, pg_temp
AS $function$
DECLARE
  result_count BIGINT;
BEGIN
  IF p_wilaya_code IS NOT NULL
     AND (length(p_wilaya_code) <> 2 OR p_wilaya_code !~ '^[0-9]{2}') THEN
    RAISE EXCEPTION 'Invalid wilaya code format.'
      USING ERRCODE = '22023';
  END IF;

  IF p_commune_code IS NOT NULL
     AND (length(p_commune_code) <> 4 OR p_commune_code !~ '^[0-9]{4}') THEN
    RAISE EXCEPTION 'Invalid commune code format.'
      USING ERRCODE = '22023';
  END IF;

  IF p_commune_code IS NOT NULL AND p_wilaya_code IS NULL THEN
    RAISE EXCEPTION 'A commune filter requires a wilaya code.'
      USING ERRCODE = '22023';
  END IF;

  SELECT count(*)
    INTO result_count
  FROM public.listings l
  JOIN public.categories c ON c.id = l.category_id
  JOIN public.categories parent ON parent.id = c.parent_id
  WHERE l.listing_status = 'published'
    AND c.type = 'section'
    AND c.is_active = TRUE AND c.is_visible = TRUE
    AND parent.type = 'group'
    AND parent.is_active = TRUE AND parent.is_visible = TRUE
    AND (p_category_slug IS NULL OR c.slug = p_category_slug)
    AND (p_wilaya_code IS NULL OR l.wilaya_code = p_wilaya_code)
    AND (p_commune_code IS NULL OR l.commune_code = p_commune_code)
    AND EXISTS (
      SELECT 1
      FROM public.listing_periods lp
      WHERE lp.listing_id = l.id
        AND lp.period_status = 'active'
        AND lp.starts_at <= statement_timestamp()
        AND lp.ends_at > statement_timestamp()
    );

  RETURN result_count;
END;
$function$;

CREATE FUNCTION app_api.public_listing_detail(
  p_listing_number VARCHAR(20)
)
RETURNS TABLE (
  listing_number VARCHAR(20),
  title VARCHAR(240),
  description TEXT,
  category_slug VARCHAR(180),
  category_name VARCHAR(180),
  group_name VARCHAR(180),
  first_published_at TIMESTAMPTZ,
  last_published_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,
  wilaya_code VARCHAR(2),
  commune_code VARCHAR(4),
  locality VARCHAR(160),
  public_features JSONB
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, app_api, pg_temp
AS $function$
  SELECT
    l.listing_number,
    l.title,
    l.description,
    c.slug,
    c.name,
    parent.name,
    l.first_published_at,
    l.last_published_at,
    l.expires_at,
    l.wilaya_code,
    l.commune_code,
    l.locality,
    '{}'::JSONB
  FROM public.listings l
  JOIN public.categories c ON c.id = l.category_id
  JOIN public.categories parent ON parent.id = c.parent_id
  WHERE l.listing_number = p_listing_number
    AND l.listing_status = 'published'
    AND c.type = 'section'
    AND c.is_active = TRUE AND c.is_visible = TRUE
    AND parent.type = 'group'
    AND parent.is_active = TRUE AND parent.is_visible = TRUE
    AND EXISTS (
      SELECT 1
      FROM public.listing_periods lp
      WHERE lp.listing_id = l.id
        AND lp.period_status = 'active'
        AND lp.starts_at <= statement_timestamp()
        AND lp.ends_at > statement_timestamp()
    );
$function$;

CREATE FUNCTION app_api.public_listing_images(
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

REVOKE ALL ON FUNCTION
  app_api.public_listing_page(VARCHAR, VARCHAR, VARCHAR, INTEGER, INTEGER),
  app_api.public_listings_count(VARCHAR, VARCHAR, VARCHAR),
  app_api.public_listing_detail(VARCHAR),
  app_api.public_listing_images(VARCHAR)
FROM PUBLIC;

GRANT EXECUTE ON FUNCTION
  app_api.public_listing_page(VARCHAR, VARCHAR, VARCHAR, INTEGER, INTEGER),
  app_api.public_listings_count(VARCHAR, VARCHAR, VARCHAR),
  app_api.public_listing_detail(VARCHAR),
  app_api.public_listing_images(VARCHAR)
TO riwaq_app_public, riwaq_app_admin;

COMMENT ON FUNCTION app_api.public_listing_page(VARCHAR, VARCHAR, VARCHAR, INTEGER, INTEGER) IS
  'Public listing summaries. Returns explicit shared columns only; public_features remains empty until each section form schema is verified and registered. Never returns listing_data or internal UUIDs.';
COMMENT ON FUNCTION app_api.public_listings_count(VARCHAR, VARCHAR, VARCHAR) IS
  'Counts only listings satisfying the exact same public visibility, active-period, category, and location predicates as public_listing_page.';
COMMENT ON FUNCTION app_api.public_listing_detail(VARCHAR) IS
  'Public listing detail lookup by permanent listing number. Returns shared fields only and an empty public_features object until section schemas are approved; never returns raw listing_data or internal UUIDs.';
COMMENT ON FUNCTION app_api.public_listing_images(VARCHAR) IS
  'Returns opaque image IDs and safe display metadata for eligible public listing_image attachments only. Never returns storage paths, object keys, or payment proofs.';

RESET ROLE;

-- Revoke the temporary schema-creation grant as the grantor.
REVOKE CREATE ON SCHEMA app_api FROM riwaq_public_api_owner;

COMMIT;
 THEN
    RAISE EXCEPTION 'Invalid wilaya code format.'
      USING ERRCODE = '22023';
  END IF;

  IF p_commune_code IS NOT NULL AND p_commune_code !~ '^[0-9]{4}

  RETURN QUERY
  SELECT
    l.listing_number,
    l.title,
    l.description,
    c.slug,
    c.name,
    parent.name,
    l.first_published_at,
    l.last_published_at,
    l.expires_at,
    l.wilaya_code,
    l.commune_code,
    l.locality,
    '{}'::JSONB
  FROM public.listings l
  JOIN public.categories c ON c.id = l.category_id
  JOIN public.categories parent ON parent.id = c.parent_id
  WHERE l.listing_status = 'published'
    AND c.type = 'section'
    AND c.is_active = TRUE AND c.is_visible = TRUE
    AND parent.type = 'group'
    AND parent.is_active = TRUE AND parent.is_visible = TRUE
    AND (p_category_slug IS NULL OR c.slug = p_category_slug)
    AND (p_wilaya_code IS NULL OR l.wilaya_code = p_wilaya_code)
    AND (p_commune_code IS NULL OR l.commune_code = p_commune_code)
    AND EXISTS (
      SELECT 1
      FROM public.listing_periods lp
      WHERE lp.listing_id = l.id
        AND lp.period_status = 'active'
        AND lp.starts_at <= statement_timestamp()
        AND lp.ends_at > statement_timestamp()
    )
  ORDER BY
    l.last_published_at DESC NULLS LAST,
    l.created_at DESC,
    l.listing_number DESC
  LIMIT LEAST(GREATEST(COALESCE(p_limit, 20), 1), 100)
  OFFSET GREATEST(COALESCE(p_offset, 0), 0);
END;
$function$;

CREATE FUNCTION app_api.public_listings_count(
  p_category_slug VARCHAR(180) DEFAULT NULL,
  p_wilaya_code VARCHAR(2) DEFAULT NULL,
  p_commune_code VARCHAR(4) DEFAULT NULL
)
RETURNS BIGINT
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, app_api, pg_temp
AS $function$
DECLARE
  result_count BIGINT;
BEGIN
  IF p_commune_code IS NOT NULL AND p_wilaya_code IS NULL THEN
    RAISE EXCEPTION 'A commune filter requires a wilaya code.'
      USING ERRCODE = '22023';
  END IF;

  SELECT count(*)
    INTO result_count
  FROM public.listings l
  JOIN public.categories c ON c.id = l.category_id
  JOIN public.categories parent ON parent.id = c.parent_id
  WHERE l.listing_status = 'published'
    AND c.type = 'section'
    AND c.is_active = TRUE AND c.is_visible = TRUE
    AND parent.type = 'group'
    AND parent.is_active = TRUE AND parent.is_visible = TRUE
    AND (p_category_slug IS NULL OR c.slug = p_category_slug)
    AND (p_wilaya_code IS NULL OR l.wilaya_code = p_wilaya_code)
    AND (p_commune_code IS NULL OR l.commune_code = p_commune_code)
    AND EXISTS (
      SELECT 1
      FROM public.listing_periods lp
      WHERE lp.listing_id = l.id
        AND lp.period_status = 'active'
        AND lp.starts_at <= statement_timestamp()
        AND lp.ends_at > statement_timestamp()
    );

  RETURN result_count;
END;
$function$;

CREATE FUNCTION app_api.public_listing_detail(
  p_listing_number VARCHAR(20)
)
RETURNS TABLE (
  listing_number VARCHAR(20),
  title VARCHAR(240),
  description TEXT,
  category_slug VARCHAR(180),
  category_name VARCHAR(180),
  group_name VARCHAR(180),
  first_published_at TIMESTAMPTZ,
  last_published_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,
  wilaya_code VARCHAR(2),
  commune_code VARCHAR(4),
  locality VARCHAR(160),
  public_features JSONB
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, app_api, pg_temp
AS $function$
  SELECT
    l.listing_number,
    l.title,
    l.description,
    c.slug,
    c.name,
    parent.name,
    l.first_published_at,
    l.last_published_at,
    l.expires_at,
    l.wilaya_code,
    l.commune_code,
    l.locality,
    '{}'::JSONB
  FROM public.listings l
  JOIN public.categories c ON c.id = l.category_id
  JOIN public.categories parent ON parent.id = c.parent_id
  WHERE l.listing_number = p_listing_number
    AND l.listing_status = 'published'
    AND c.type = 'section'
    AND c.is_active = TRUE AND c.is_visible = TRUE
    AND parent.type = 'group'
    AND parent.is_active = TRUE AND parent.is_visible = TRUE
    AND EXISTS (
      SELECT 1
      FROM public.listing_periods lp
      WHERE lp.listing_id = l.id
        AND lp.period_status = 'active'
        AND lp.starts_at <= statement_timestamp()
        AND lp.ends_at > statement_timestamp()
    );
$function$;

CREATE FUNCTION app_api.public_listing_images(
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

REVOKE ALL ON FUNCTION
  app_api.public_listing_page(VARCHAR, VARCHAR, VARCHAR, INTEGER, INTEGER),
  app_api.public_listings_count(VARCHAR, VARCHAR, VARCHAR),
  app_api.public_listing_detail(VARCHAR),
  app_api.public_listing_images(VARCHAR)
FROM PUBLIC;

GRANT EXECUTE ON FUNCTION
  app_api.public_listing_page(VARCHAR, VARCHAR, VARCHAR, INTEGER, INTEGER),
  app_api.public_listings_count(VARCHAR, VARCHAR, VARCHAR),
  app_api.public_listing_detail(VARCHAR),
  app_api.public_listing_images(VARCHAR)
TO riwaq_app_public, riwaq_app_admin;

COMMENT ON FUNCTION app_api.public_listing_page(VARCHAR, VARCHAR, VARCHAR, INTEGER, INTEGER) IS
  'Public listing summaries. Returns explicit shared columns only; public_features remains empty until each section form schema is verified and registered. Never returns listing_data or internal UUIDs.';
COMMENT ON FUNCTION app_api.public_listings_count(VARCHAR, VARCHAR, VARCHAR) IS
  'Counts only listings satisfying the exact same public visibility, active-period, category, and location predicates as public_listing_page.';
COMMENT ON FUNCTION app_api.public_listing_detail(VARCHAR) IS
  'Public listing detail lookup by permanent listing number. Returns shared fields only and an empty public_features object until section schemas are approved; never returns raw listing_data or internal UUIDs.';
COMMENT ON FUNCTION app_api.public_listing_images(VARCHAR) IS
  'Returns opaque image IDs and safe display metadata for eligible public listing_image attachments only. Never returns storage paths, object keys, or payment proofs.';

RESET ROLE;

-- Revoke the temporary schema-creation grant as the grantor.
REVOKE CREATE ON SCHEMA app_api FROM riwaq_public_api_owner;

COMMIT;
 THEN
    RAISE EXCEPTION 'Invalid commune code format.'
      USING ERRCODE = '22023';
  END IF;

  IF p_commune_code IS NOT NULL AND p_wilaya_code IS NULL THEN
    RAISE EXCEPTION 'A commune filter requires a wilaya code.'
      USING ERRCODE = '22023';
  END IF;

  RETURN QUERY
  SELECT
    l.listing_number,
    l.title,
    l.description,
    c.slug,
    c.name,
    parent.name,
    l.first_published_at,
    l.last_published_at,
    l.expires_at,
    l.wilaya_code,
    l.commune_code,
    l.locality,
    '{}'::JSONB
  FROM public.listings l
  JOIN public.categories c ON c.id = l.category_id
  JOIN public.categories parent ON parent.id = c.parent_id
  WHERE l.listing_status = 'published'
    AND c.type = 'section'
    AND c.is_active = TRUE AND c.is_visible = TRUE
    AND parent.type = 'group'
    AND parent.is_active = TRUE AND parent.is_visible = TRUE
    AND (p_category_slug IS NULL OR c.slug = p_category_slug)
    AND (p_wilaya_code IS NULL OR l.wilaya_code = p_wilaya_code)
    AND (p_commune_code IS NULL OR l.commune_code = p_commune_code)
    AND EXISTS (
      SELECT 1
      FROM public.listing_periods lp
      WHERE lp.listing_id = l.id
        AND lp.period_status = 'active'
        AND lp.starts_at <= statement_timestamp()
        AND lp.ends_at > statement_timestamp()
    )
  ORDER BY
    l.last_published_at DESC NULLS LAST,
    l.created_at DESC,
    l.listing_number DESC
  LIMIT LEAST(GREATEST(COALESCE(p_limit, 20), 1), 100)
  OFFSET GREATEST(COALESCE(p_offset, 0), 0);
END;
$function$;

CREATE FUNCTION app_api.public_listings_count(
  p_category_slug VARCHAR(180) DEFAULT NULL,
  p_wilaya_code VARCHAR(2) DEFAULT NULL,
  p_commune_code VARCHAR(4) DEFAULT NULL
)
RETURNS BIGINT
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, app_api, pg_temp
AS $function$
DECLARE
  result_count BIGINT;
BEGIN
  IF p_commune_code IS NOT NULL AND p_wilaya_code IS NULL THEN
    RAISE EXCEPTION 'A commune filter requires a wilaya code.'
      USING ERRCODE = '22023';
  END IF;

  SELECT count(*)
    INTO result_count
  FROM public.listings l
  JOIN public.categories c ON c.id = l.category_id
  JOIN public.categories parent ON parent.id = c.parent_id
  WHERE l.listing_status = 'published'
    AND c.type = 'section'
    AND c.is_active = TRUE AND c.is_visible = TRUE
    AND parent.type = 'group'
    AND parent.is_active = TRUE AND parent.is_visible = TRUE
    AND (p_category_slug IS NULL OR c.slug = p_category_slug)
    AND (p_wilaya_code IS NULL OR l.wilaya_code = p_wilaya_code)
    AND (p_commune_code IS NULL OR l.commune_code = p_commune_code)
    AND EXISTS (
      SELECT 1
      FROM public.listing_periods lp
      WHERE lp.listing_id = l.id
        AND lp.period_status = 'active'
        AND lp.starts_at <= statement_timestamp()
        AND lp.ends_at > statement_timestamp()
    );

  RETURN result_count;
END;
$function$;

CREATE FUNCTION app_api.public_listing_detail(
  p_listing_number VARCHAR(20)
)
RETURNS TABLE (
  listing_number VARCHAR(20),
  title VARCHAR(240),
  description TEXT,
  category_slug VARCHAR(180),
  category_name VARCHAR(180),
  group_name VARCHAR(180),
  first_published_at TIMESTAMPTZ,
  last_published_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,
  wilaya_code VARCHAR(2),
  commune_code VARCHAR(4),
  locality VARCHAR(160),
  public_features JSONB
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, app_api, pg_temp
AS $function$
  SELECT
    l.listing_number,
    l.title,
    l.description,
    c.slug,
    c.name,
    parent.name,
    l.first_published_at,
    l.last_published_at,
    l.expires_at,
    l.wilaya_code,
    l.commune_code,
    l.locality,
    '{}'::JSONB
  FROM public.listings l
  JOIN public.categories c ON c.id = l.category_id
  JOIN public.categories parent ON parent.id = c.parent_id
  WHERE l.listing_number = p_listing_number
    AND l.listing_status = 'published'
    AND c.type = 'section'
    AND c.is_active = TRUE AND c.is_visible = TRUE
    AND parent.type = 'group'
    AND parent.is_active = TRUE AND parent.is_visible = TRUE
    AND EXISTS (
      SELECT 1
      FROM public.listing_periods lp
      WHERE lp.listing_id = l.id
        AND lp.period_status = 'active'
        AND lp.starts_at <= statement_timestamp()
        AND lp.ends_at > statement_timestamp()
    );
$function$;

CREATE FUNCTION app_api.public_listing_images(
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

REVOKE ALL ON FUNCTION
  app_api.public_listing_page(VARCHAR, VARCHAR, VARCHAR, INTEGER, INTEGER),
  app_api.public_listings_count(VARCHAR, VARCHAR, VARCHAR),
  app_api.public_listing_detail(VARCHAR),
  app_api.public_listing_images(VARCHAR)
FROM PUBLIC;

GRANT EXECUTE ON FUNCTION
  app_api.public_listing_page(VARCHAR, VARCHAR, VARCHAR, INTEGER, INTEGER),
  app_api.public_listings_count(VARCHAR, VARCHAR, VARCHAR),
  app_api.public_listing_detail(VARCHAR),
  app_api.public_listing_images(VARCHAR)
TO riwaq_app_public, riwaq_app_admin;

COMMENT ON FUNCTION app_api.public_listing_page(VARCHAR, VARCHAR, VARCHAR, INTEGER, INTEGER) IS
  'Public listing summaries. Returns explicit shared columns only; public_features remains empty until each section form schema is verified and registered. Never returns listing_data or internal UUIDs.';
COMMENT ON FUNCTION app_api.public_listings_count(VARCHAR, VARCHAR, VARCHAR) IS
  'Counts only listings satisfying the exact same public visibility, active-period, category, and location predicates as public_listing_page.';
COMMENT ON FUNCTION app_api.public_listing_detail(VARCHAR) IS
  'Public listing detail lookup by permanent listing number. Returns shared fields only and an empty public_features object until section schemas are approved; never returns raw listing_data or internal UUIDs.';
COMMENT ON FUNCTION app_api.public_listing_images(VARCHAR) IS
  'Returns opaque image IDs and safe display metadata for eligible public listing_image attachments only. Never returns storage paths, object keys, or payment proofs.';

RESET ROLE;

-- Revoke the temporary schema-creation grant as the grantor.
REVOKE CREATE ON SCHEMA app_api FROM riwaq_public_api_owner;

COMMIT;
