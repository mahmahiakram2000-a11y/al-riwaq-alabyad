-- Al-Riwaq Al-Abyad
-- 0027: keep publication expiry timestamps private to administration.
-- Public list/detail projections must not expose the end date or period metadata.

BEGIN;

GRANT CREATE ON SCHEMA app_api TO riwaq_public_api_owner;
SET LOCAL ROLE riwaq_public_api_owner;

-- PostgreSQL cannot change a table-returning function's row type with
-- CREATE OR REPLACE, so recreate these two curated read functions.
DROP FUNCTION app_api.public_listing_page(VARCHAR, VARCHAR, VARCHAR, INTEGER, INTEGER);
DROP FUNCTION app_api.public_listing_detail(VARCHAR);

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
     AND (length(p_wilaya_code) <> 2 OR p_wilaya_code !~ '^[0-9]{2}$') THEN
    RAISE EXCEPTION 'Invalid wilaya code format.' USING ERRCODE = '22023';
  END IF;
  IF p_commune_code IS NOT NULL
     AND (length(p_commune_code) <> 4 OR p_commune_code !~ '^[0-9]{4}$') THEN
    RAISE EXCEPTION 'Invalid commune code format.' USING ERRCODE = '22023';
  END IF;
  IF p_commune_code IS NOT NULL AND p_wilaya_code IS NULL THEN
    RAISE EXCEPTION 'A commune filter requires a wilaya code.' USING ERRCODE = '22023';
  END IF;

  RETURN QUERY
  SELECT
    l.listing_number, l.title, l.description, c.slug, c.name, parent.name,
    l.first_published_at, l.last_published_at,
    l.wilaya_code, l.commune_code, l.locality,
    CASE
      WHEN c.slug = 'urban-land'
        THEN app_api.project_public_urban_land_features(l.schema_version, l.listing_data)
      WHEN c.slug = 'agricultural-land'
        THEN app_api.project_public_agricultural_land_features(l.schema_version, l.listing_data)
      WHEN c.slug = 'apartments-for-sale'
        THEN app_api.project_public_apartment_features(l.schema_version, l.listing_data)
      ELSE '{}'::JSONB
    END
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
      SELECT 1 FROM public.listing_periods lp
      WHERE lp.listing_id = l.id
        AND lp.period_status = 'active'
        AND lp.starts_at <= statement_timestamp()
        AND lp.ends_at > statement_timestamp()
    )
  ORDER BY
    l.first_published_at ASC NULLS LAST,
    l.listing_number ASC
  LIMIT LEAST(GREATEST(COALESCE(p_limit, 20), 1), 100)
  OFFSET GREATEST(COALESCE(p_offset, 0), 0);
END;
$function$;

CREATE FUNCTION app_api.public_listing_detail(p_listing_number VARCHAR(20))
RETURNS TABLE (
  listing_number VARCHAR(20),
  title VARCHAR(240),
  description TEXT,
  category_slug VARCHAR(180),
  category_name VARCHAR(180),
  group_name VARCHAR(180),
  first_published_at TIMESTAMPTZ,
  last_published_at TIMESTAMPTZ,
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
    l.listing_number, l.title, l.description, c.slug, c.name, parent.name,
    l.first_published_at, l.last_published_at,
    l.wilaya_code, l.commune_code, l.locality,
    CASE
      WHEN c.slug = 'urban-land'
        THEN app_api.project_public_urban_land_features(l.schema_version, l.listing_data)
      WHEN c.slug = 'agricultural-land'
        THEN app_api.project_public_agricultural_land_features(l.schema_version, l.listing_data)
      WHEN c.slug = 'apartments-for-sale'
        THEN app_api.project_public_apartment_features(l.schema_version, l.listing_data)
      ELSE '{}'::JSONB
    END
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
      SELECT 1 FROM public.listing_periods lp
      WHERE lp.listing_id = l.id
        AND lp.period_status = 'active'
        AND lp.starts_at <= statement_timestamp()
        AND lp.ends_at > statement_timestamp()
    );
$function$;

REVOKE ALL ON FUNCTION
  app_api.public_listing_page(VARCHAR, VARCHAR, VARCHAR, INTEGER, INTEGER),
  app_api.public_listing_detail(VARCHAR)
FROM PUBLIC;

GRANT EXECUTE ON FUNCTION
  app_api.public_listing_page(VARCHAR, VARCHAR, VARCHAR, INTEGER, INTEGER),
  app_api.public_listing_detail(VARCHAR)
TO riwaq_app_public, riwaq_app_admin;

COMMENT ON FUNCTION app_api.public_listing_page(VARCHAR, VARCHAR, VARCHAR, INTEGER, INTEGER) IS
  'Public listing summaries with permanent oldest-first ordering and curated fields; expiry timestamps and period-end metadata are not public.';
COMMENT ON FUNCTION app_api.public_listing_detail(VARCHAR) IS
  'Public listing detail lookup with curated section projections; expiry timestamps and period-end metadata are not public.';

RESET ROLE;
REVOKE CREATE ON SCHEMA app_api FROM riwaq_public_api_owner;

COMMIT;
