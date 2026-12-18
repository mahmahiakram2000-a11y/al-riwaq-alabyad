-- Al-Riwaq Al-Abyad
-- 0022: expose only validated urban-land snapshot fields in public reads.
-- No applicant/request/payment data, raw listing_data, or storage paths leave
-- the SECURITY DEFINER boundary. This migration is code-only until separately
-- approved for application to any Neon branch.

BEGIN;

GRANT CREATE ON SCHEMA app_api TO riwaq_public_api_owner;
SET LOCAL ROLE riwaq_public_api_owner;

CREATE OR REPLACE FUNCTION app_api.project_public_urban_land_features(
  p_schema_version INTEGER,
  p_listing_data JSONB
)
RETURNS JSONB
LANGUAGE plpgsql
IMMUTABLE
SET search_path = pg_catalog, public, app_api, pg_temp
AS $function$
DECLARE
  optional_text_field TEXT;
  price_amount NUMERIC;
BEGIN
  -- Fail closed for unsupported versions, malformed snapshots, and unknown
  -- keys. The public projection is intentionally narrower than listing_data.
  IF p_schema_version IS DISTINCT FROM 1
     OR jsonb_typeof(p_listing_data) IS DISTINCT FROM 'object' THEN
    RETURN '{}'::JSONB;
  END IF;

  IF EXISTS (
    SELECT 1
    FROM jsonb_object_keys(p_listing_data) AS supplied(key)
    WHERE supplied.key <> ALL (ARRAY[
      'area_m2', 'frontage_m', 'price_amount_centimes', 'is_negotiable',
      'ownership_document_status', 'survey_status', 'permit_status',
      'water_connection', 'electricity_connection',
      'gas_connection', 'sewer_connection'
    ]::TEXT[])
  ) THEN
    RETURN '{}'::JSONB;
  END IF;

  -- Check JSON types before casting. Separate branches ensure malformed
  -- strings/objects fail closed without relying on SQL boolean short-circuiting.
  IF jsonb_typeof(p_listing_data -> 'area_m2') IS DISTINCT FROM 'number' THEN
    RETURN '{}'::JSONB;
  END IF;
  IF (p_listing_data ->> 'area_m2')::NUMERIC <= 0 THEN
    RETURN '{}'::JSONB;
  END IF;
  IF jsonb_typeof(p_listing_data -> 'frontage_m') IS DISTINCT FROM 'number' THEN
    RETURN '{}'::JSONB;
  END IF;
  IF (p_listing_data ->> 'frontage_m')::NUMERIC <= 0 THEN
    RETURN '{}'::JSONB;
  END IF;
  IF jsonb_typeof(p_listing_data -> 'price_amount_centimes') IS DISTINCT FROM 'number' THEN
    RETURN '{}'::JSONB;
  END IF;
  price_amount := (p_listing_data ->> 'price_amount_centimes')::NUMERIC;
  IF price_amount <= 0
     OR price_amount <> trunc(price_amount)
     OR price_amount > 9007199254740991 THEN
    RETURN '{}'::JSONB;
  END IF;

  IF p_listing_data ? 'is_negotiable'
     AND p_listing_data -> 'is_negotiable' <> 'null'::JSONB
     AND jsonb_typeof(p_listing_data -> 'is_negotiable') IS DISTINCT FROM 'boolean' THEN
    RETURN '{}'::JSONB;
  END IF;

  FOREACH optional_text_field IN ARRAY ARRAY[
    'ownership_document_status', 'survey_status', 'permit_status',
    'water_connection', 'electricity_connection', 'gas_connection', 'sewer_connection'
  ] LOOP
    IF p_listing_data ? optional_text_field
       AND p_listing_data -> optional_text_field <> 'null'::JSONB
       AND (
         jsonb_typeof(p_listing_data -> optional_text_field) IS DISTINCT FROM 'string'
         OR length(btrim(p_listing_data ->> optional_text_field)) NOT BETWEEN 1 AND 500
       ) THEN
      RETURN '{}'::JSONB;
    END IF;
  END LOOP;

  RETURN jsonb_strip_nulls(jsonb_build_object(
    'area_m2', p_listing_data -> 'area_m2',
    'frontage_m', p_listing_data -> 'frontage_m',
    'price_amount_centimes', p_listing_data -> 'price_amount_centimes',
    'card_price_amount_centimes', p_listing_data -> 'price_amount_centimes',
    'card_price_kind', 'sale_total',
    'card_price_unit', NULL,
    'is_negotiable', CASE
      WHEN jsonb_typeof(p_listing_data -> 'is_negotiable') = 'boolean'
        THEN p_listing_data -> 'is_negotiable'
      ELSE NULL
    END,
    'ownership_document_status', CASE
      WHEN p_listing_data ? 'ownership_document_status' THEN to_jsonb(btrim(p_listing_data ->> 'ownership_document_status'))
      ELSE NULL
    END,
    'survey_status', CASE
      WHEN p_listing_data ? 'survey_status' THEN to_jsonb(btrim(p_listing_data ->> 'survey_status'))
      ELSE NULL
    END,
    'permit_status', CASE
      WHEN p_listing_data ? 'permit_status' THEN to_jsonb(btrim(p_listing_data ->> 'permit_status'))
      ELSE NULL
    END,
    'water_connection', CASE
      WHEN p_listing_data ? 'water_connection' THEN to_jsonb(btrim(p_listing_data ->> 'water_connection'))
      ELSE NULL
    END,
    'electricity_connection', CASE
      WHEN p_listing_data ? 'electricity_connection' THEN to_jsonb(btrim(p_listing_data ->> 'electricity_connection'))
      ELSE NULL
    END,
    'gas_connection', CASE
      WHEN p_listing_data ? 'gas_connection' THEN to_jsonb(btrim(p_listing_data ->> 'gas_connection'))
      ELSE NULL
    END,
    'sewer_connection', CASE
      WHEN p_listing_data ? 'sewer_connection' THEN to_jsonb(btrim(p_listing_data ->> 'sewer_connection'))
      ELSE NULL
    END
  ));
END;
$function$;

REVOKE ALL ON FUNCTION app_api.project_public_urban_land_features(INTEGER, JSONB)
FROM PUBLIC, riwaq_app_public, riwaq_app_admin;

CREATE OR REPLACE FUNCTION app_api.public_listing_page(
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
    l.first_published_at, l.last_published_at, l.expires_at,
    l.wilaya_code, l.commune_code, l.locality,
    CASE WHEN c.slug = 'urban-land'
      THEN app_api.project_public_urban_land_features(l.schema_version, l.listing_data)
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
  ORDER BY l.last_published_at DESC NULLS LAST, l.created_at DESC, l.listing_number DESC
  LIMIT LEAST(GREATEST(COALESCE(p_limit, 20), 1), 100)
  OFFSET GREATEST(COALESCE(p_offset, 0), 0);
END;
$function$;

CREATE OR REPLACE FUNCTION app_api.public_listing_detail(p_listing_number VARCHAR(20))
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
    l.listing_number, l.title, l.description, c.slug, c.name, parent.name,
    l.first_published_at, l.last_published_at, l.expires_at,
    l.wilaya_code, l.commune_code, l.locality,
    CASE WHEN c.slug = 'urban-land'
      THEN app_api.project_public_urban_land_features(l.schema_version, l.listing_data)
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

COMMENT ON FUNCTION app_api.project_public_urban_land_features(INTEGER, JSONB) IS
  'Fail-closed allowlist projection for schema-version-1 urban-land listing snapshots. Rejects unknown keys and malformed required fields; never returns raw listing_data.';
COMMENT ON FUNCTION app_api.public_listing_page(VARCHAR, VARCHAR, VARCHAR, INTEGER, INTEGER) IS
  'Public listing summaries with section-aware, fail-closed public_features. Only urban-land schema version 1 receives approved feature fields; all other sections remain empty until separately approved.';
COMMENT ON FUNCTION app_api.public_listing_detail(VARCHAR) IS
  'Public listing detail lookup with the same section-aware, fail-closed public_features projection as the public listing page.';

RESET ROLE;
REVOKE CREATE ON SCHEMA app_api FROM riwaq_public_api_owner;

COMMIT;
