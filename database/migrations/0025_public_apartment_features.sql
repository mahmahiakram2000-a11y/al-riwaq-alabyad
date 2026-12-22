-- Al-Riwaq Al-Abyad
-- 0025: expose only validated apartment-for-sale snapshot fields in public reads.
-- Fail closed on unknown/private fields; never return raw listing_data or contact data.

BEGIN;

GRANT CREATE ON SCHEMA app_api TO riwaq_public_api_owner;
SET LOCAL ROLE riwaq_public_api_owner;

CREATE OR REPLACE FUNCTION app_api.project_public_apartment_features(
  p_schema_version INTEGER,
  p_listing_data JSONB
)
RETURNS JSONB
LANGUAGE plpgsql
IMMUTABLE
SET search_path = pg_catalog, public, app_api, pg_temp
AS $function$
DECLARE
  field_name TEXT;
  numeric_value NUMERIC;
  price_amount NUMERIC;
  area_amount NUMERIC;
  room_count_value NUMERIC;
  floor_value NUMERIC;
  building_floors_value NUMERIC;
  optional_integer_field TEXT;
BEGIN
  IF p_schema_version IS DISTINCT FROM 1
     OR jsonb_typeof(p_listing_data) IS DISTINCT FROM 'object' THEN
    RETURN '{}'::JSONB;
  END IF;

  IF EXISTS (
    SELECT 1
    FROM jsonb_object_keys(p_listing_data) AS supplied(key)
    WHERE supplied.key <> ALL (ARRAY[
      'area_m2', 'room_count', 'floor_number', 'building_floors',
      'bathroom_count', 'has_elevator', 'has_balcony', 'has_parking',
      'heating_cooling', 'condition_status',
      'ownership_document_status', 'survey_status', 'building_permit_status',
      'price_amount_centimes', 'is_negotiable'
    ]::TEXT[])
  ) THEN
    RETURN '{}'::JSONB;
  END IF;

  -- Required positive total sale price in integer centimes.
  IF jsonb_typeof(p_listing_data -> 'price_amount_centimes') IS DISTINCT FROM 'number' THEN
    RETURN '{}'::JSONB;
  END IF;
  price_amount := (p_listing_data ->> 'price_amount_centimes')::NUMERIC;
  IF price_amount <= 0
     OR price_amount <> trunc(price_amount)
     OR price_amount > 9007199254740991 THEN
    RETURN '{}'::JSONB;
  END IF;

  -- Required positive area.
  IF jsonb_typeof(p_listing_data -> 'area_m2') IS DISTINCT FROM 'number' THEN
    RETURN '{}'::JSONB;
  END IF;
  area_amount := (p_listing_data ->> 'area_m2')::NUMERIC;
  IF area_amount <= 0 OR area_amount > 9007199254740991 THEN
    RETURN '{}'::JSONB;
  END IF;

  -- Required room count, apartment floor, and total building floors.
  IF jsonb_typeof(p_listing_data -> 'room_count') IS DISTINCT FROM 'number'
     OR jsonb_typeof(p_listing_data -> 'floor_number') IS DISTINCT FROM 'number'
     OR jsonb_typeof(p_listing_data -> 'building_floors') IS DISTINCT FROM 'number' THEN
    RETURN '{}'::JSONB;
  END IF;
  room_count_value := (p_listing_data ->> 'room_count')::NUMERIC;
  floor_value := (p_listing_data ->> 'floor_number')::NUMERIC;
  building_floors_value := (p_listing_data ->> 'building_floors')::NUMERIC;
  IF room_count_value < 1 OR room_count_value <> trunc(room_count_value) OR room_count_value > 30
     OR floor_value < 0 OR floor_value <> trunc(floor_value) OR floor_value > 200
     OR building_floors_value < 1 OR building_floors_value <> trunc(building_floors_value)
     OR building_floors_value > 200 OR floor_value > building_floors_value THEN
    RETURN '{}'::JSONB;
  END IF;

  FOREACH optional_integer_field IN ARRAY ARRAY['bathroom_count'] LOOP
    IF p_listing_data ? optional_integer_field
       AND p_listing_data -> optional_integer_field <> 'null'::JSONB THEN
      IF jsonb_typeof(p_listing_data -> optional_integer_field) IS DISTINCT FROM 'number' THEN
        RETURN '{}'::JSONB;
      END IF;
      numeric_value := (p_listing_data ->> optional_integer_field)::NUMERIC;
      IF numeric_value < 0 OR numeric_value <> trunc(numeric_value) OR numeric_value > 50 THEN
        RETURN '{}'::JSONB;
      END IF;
    END IF;
  END LOOP;

  FOREACH field_name IN ARRAY ARRAY['has_elevator', 'has_balcony', 'has_parking', 'is_negotiable'] LOOP
    IF p_listing_data ? field_name
       AND p_listing_data -> field_name <> 'null'::JSONB
       AND jsonb_typeof(p_listing_data -> field_name) IS DISTINCT FROM 'boolean' THEN
      RETURN '{}'::JSONB;
    END IF;
  END LOOP;

  FOREACH field_name IN ARRAY ARRAY[
    'heating_cooling', 'condition_status',
    'ownership_document_status', 'survey_status', 'building_permit_status'
  ] LOOP
    IF p_listing_data ? field_name
       AND p_listing_data -> field_name <> 'null'::JSONB
       AND (
         jsonb_typeof(p_listing_data -> field_name) IS DISTINCT FROM 'string'
         OR length(btrim(p_listing_data ->> field_name)) NOT BETWEEN 1 AND 500
       ) THEN
      RETURN '{}'::JSONB;
    END IF;
  END LOOP;

  RETURN jsonb_strip_nulls(jsonb_build_object(
    'area_m2', to_jsonb(area_amount),
    'room_count', to_jsonb(room_count_value),
    'floor_number', to_jsonb(floor_value),
    'building_floors', to_jsonb(building_floors_value),
    'bathroom_count', CASE
      WHEN p_listing_data ? 'bathroom_count' AND p_listing_data -> 'bathroom_count' <> 'null'::JSONB
        THEN p_listing_data -> 'bathroom_count' ELSE NULL END,
    'has_elevator', CASE WHEN jsonb_typeof(p_listing_data -> 'has_elevator') = 'boolean' THEN p_listing_data -> 'has_elevator' ELSE NULL END,
    'has_balcony', CASE WHEN jsonb_typeof(p_listing_data -> 'has_balcony') = 'boolean' THEN p_listing_data -> 'has_balcony' ELSE NULL END,
    'has_parking', CASE WHEN jsonb_typeof(p_listing_data -> 'has_parking') = 'boolean' THEN p_listing_data -> 'has_parking' ELSE NULL END,
    'heating_cooling', CASE WHEN p_listing_data ? 'heating_cooling' AND p_listing_data -> 'heating_cooling' <> 'null'::JSONB THEN to_jsonb(btrim(p_listing_data ->> 'heating_cooling')) ELSE NULL END,
    'condition_status', CASE WHEN p_listing_data ? 'condition_status' AND p_listing_data -> 'condition_status' <> 'null'::JSONB THEN to_jsonb(btrim(p_listing_data ->> 'condition_status')) ELSE NULL END,
    'ownership_document_status', CASE WHEN p_listing_data ? 'ownership_document_status' AND p_listing_data -> 'ownership_document_status' <> 'null'::JSONB THEN to_jsonb(btrim(p_listing_data ->> 'ownership_document_status')) ELSE NULL END,
    'survey_status', CASE WHEN p_listing_data ? 'survey_status' AND p_listing_data -> 'survey_status' <> 'null'::JSONB THEN to_jsonb(btrim(p_listing_data ->> 'survey_status')) ELSE NULL END,
    'building_permit_status', CASE WHEN p_listing_data ? 'building_permit_status' AND p_listing_data -> 'building_permit_status' <> 'null'::JSONB THEN to_jsonb(btrim(p_listing_data ->> 'building_permit_status')) ELSE NULL END,
    'price_amount_centimes', to_jsonb(price_amount),
    'card_price_amount_centimes', to_jsonb(price_amount),
    'card_price_kind', 'sale_total',
    'card_price_unit', NULL,
    'is_negotiable', CASE WHEN jsonb_typeof(p_listing_data -> 'is_negotiable') = 'boolean' THEN p_listing_data -> 'is_negotiable' ELSE NULL END
  ));
END;
$function$;

REVOKE ALL ON FUNCTION app_api.project_public_apartment_features(INTEGER, JSONB)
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

COMMENT ON FUNCTION app_api.project_public_apartment_features(INTEGER, JSONB) IS
  'Fail-closed allowlist projection for schema-version-1 apartments-for-sale. Requires positive area, room count, valid floor/building floors, and a positive integer total price in centimes; rejects unknown/private keys.';
COMMENT ON FUNCTION app_api.public_listing_page(VARCHAR, VARCHAR, VARCHAR, INTEGER, INTEGER) IS
  'Public listing summaries with fail-closed category projections for urban-land, agricultural-land, and apartments-for-sale.';
COMMENT ON FUNCTION app_api.public_listing_detail(VARCHAR) IS
  'Public listing detail lookup with the same category-specific projections as the public listing page.';

RESET ROLE;
REVOKE CREATE ON SCHEMA app_api FROM riwaq_public_api_owner;

COMMIT;
