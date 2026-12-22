-- 0024 agricultural-land public feature projection tests.
-- Run after migrations 0001-0024. Synthetic fixtures are rolled back.

BEGIN;

SET LOCAL ROLE riwaq_public_api_owner;

DO $projection$
DECLARE
  valid JSONB := jsonb_build_object(
    'area_m2', 12500.5,
    'land_use_description', 'أرض صالحة للزراعة',
    'water_source', 'بئر مرخص',
    'ownership_document_status', ' دفتر عقاري ',
    'survey_status', 'ممسوح',
    'price_amount_centimes', 750000000,
    'is_negotiable', TRUE
  );
  projected JSONB;
BEGIN
  projected := app_api.project_public_agricultural_land_features(1, valid);

  IF projected ->> 'area_m2' <> '12500.5'
     OR projected ->> 'land_use_description' <> 'أرض صالحة للزراعة'
     OR projected ->> 'water_source' <> 'بئر مرخص'
     OR projected ->> 'ownership_document_status' <> 'دفتر عقاري'
     OR projected ->> 'survey_status' <> 'ممسوح'
     OR projected ->> 'price_amount_centimes' <> '750000000'
     OR projected ->> 'card_price_amount_centimes' <> '750000000'
     OR projected ->> 'card_price_kind' <> 'sale_total'
     OR projected ? 'card_price_unit'
     OR projected ->> 'is_negotiable' <> 'true' THEN
    RAISE EXCEPTION 'Valid agricultural-land snapshot was not projected correctly: %', projected;
  END IF;

  -- Area and descriptive fields are optional; the total price is not.
  projected := app_api.project_public_agricultural_land_features(
    1, jsonb_build_object('price_amount_centimes', 1)
  );
  IF projected ->> 'price_amount_centimes' <> '1'
     OR projected ? 'area_m2'
     OR projected ? 'water_source' THEN
    RAISE EXCEPTION 'Minimal valid agricultural-land snapshot was not projected correctly: %', projected;
  END IF;

  IF app_api.project_public_agricultural_land_features(2, valid) <> '{}'::JSONB
     OR app_api.project_public_agricultural_land_features(1, '[]'::JSONB) <> '{}'::JSONB
     OR app_api.project_public_agricultural_land_features(1, 'null'::JSONB) <> '{}'::JSONB THEN
    RAISE EXCEPTION 'Unsupported schema version or non-object snapshot did not fail closed.';
  END IF;

  IF app_api.project_public_agricultural_land_features(1, valid || jsonb_build_object('unexpected_secret', 'x')) <> '{}'::JSONB
     OR app_api.project_public_agricultural_land_features(1, valid || jsonb_build_object('storage_path', 'private/object')) <> '{}'::JSONB
     OR app_api.project_public_agricultural_land_features(1, valid || jsonb_build_object('applicant_phone', '0550000000')) <> '{}'::JSONB
     OR app_api.project_public_agricultural_land_features(1, valid || jsonb_build_object('payment_proof', 'private/proof')) <> '{}'::JSONB
     OR app_api.project_public_agricultural_land_features(1, valid || jsonb_build_object('admin_notes', 'private note')) <> '{}'::JSONB THEN
    RAISE EXCEPTION 'Unknown or private agricultural-land fields did not fail closed.';
  END IF;

  IF app_api.project_public_agricultural_land_features(1, valid - 'price_amount_centimes') <> '{}'::JSONB
     OR app_api.project_public_agricultural_land_features(1, valid || jsonb_build_object('price_amount_centimes', 0)) <> '{}'::JSONB
     OR app_api.project_public_agricultural_land_features(1, valid || jsonb_build_object('price_amount_centimes', 1.5)) <> '{}'::JSONB
     OR app_api.project_public_agricultural_land_features(1, valid || jsonb_build_object('price_amount_centimes', 9007199254740992)) <> '{}'::JSONB
     OR app_api.project_public_agricultural_land_features(1, valid || jsonb_build_object('area_m2', 0)) <> '{}'::JSONB
     OR app_api.project_public_agricultural_land_features(1, valid || jsonb_build_object('area_m2', 'large')) <> '{}'::JSONB
     OR app_api.project_public_agricultural_land_features(1, valid || jsonb_build_object('is_negotiable', 'yes')) <> '{}'::JSONB
     OR app_api.project_public_agricultural_land_features(1, valid || jsonb_build_object('water_source', 7)) <> '{}'::JSONB
     OR app_api.project_public_agricultural_land_features(1, valid || jsonb_build_object('land_use_description', repeat('x', 2001))) <> '{}'::JSONB
     OR app_api.project_public_agricultural_land_features(1, valid || jsonb_build_object('survey_status', repeat('x', 501))) <> '{}'::JSONB THEN
    RAISE EXCEPTION 'Malformed agricultural-land fields did not fail closed.';
  END IF;
END;
$projection$;

DO $privileges$
BEGIN
  IF has_function_privilege('riwaq_app_public',
       'app_api.project_public_agricultural_land_features(integer,jsonb)', 'EXECUTE')
     OR has_function_privilege('riwaq_app_admin',
       'app_api.project_public_agricultural_land_features(integer,jsonb)', 'EXECUTE') THEN
    RAISE EXCEPTION 'Application roles must not call the internal agricultural-land projector directly.';
  END IF;

  IF NOT has_function_privilege('riwaq_app_public',
       'app_api.public_listing_page(character varying,character varying,character varying,integer,integer)', 'EXECUTE')
     OR NOT has_function_privilege('riwaq_app_public',
       'app_api.public_listing_detail(character varying)', 'EXECUTE') THEN
    RAISE EXCEPTION 'The public application role lost access to the curated listing API.';
  END IF;

  IF has_schema_privilege('riwaq_public_api_owner', 'app_api', 'CREATE') THEN
    RAISE EXCEPTION 'Public API owner retained temporary CREATE privilege.';
  END IF;

  IF pg_get_userbyid((SELECT proowner FROM pg_proc
       WHERE oid = to_regprocedure('app_api.project_public_agricultural_land_features(integer,jsonb)')))
       <> 'riwaq_public_api_owner'
     OR NOT (SELECT prosecdef FROM pg_proc
       WHERE oid = to_regprocedure('app_api.public_listing_page(character varying,character varying,character varying,integer,integer)'))
     OR NOT (SELECT prosecdef FROM pg_proc
       WHERE oid = to_regprocedure('app_api.public_listing_detail(character varying)')) THEN
    RAISE EXCEPTION 'Agricultural projector owner or public SECURITY DEFINER settings are incorrect.';
  END IF;
END;
$privileges$;

RESET ROLE;

-- Synthetic public, malformed, and unpublished rows. All changes are rolled back.
SET LOCAL session_replication_role = replica;

DO $fixture$
DECLARE
  applicant_id UUID := gen_random_uuid();
  valid_request_id UUID := gen_random_uuid();
  malformed_request_id UUID := gen_random_uuid();
  paused_request_id UUID := gen_random_uuid();
  valid_order_id UUID := gen_random_uuid();
  malformed_order_id UUID := gen_random_uuid();
  paused_order_id UUID := gen_random_uuid();
  valid_listing_id UUID := gen_random_uuid();
  malformed_listing_id UUID := gen_random_uuid();
  draft_listing_id UUID := gen_random_uuid();
  agricultural_category_id UUID;
  category_name TEXT;
  group_name TEXT;
BEGIN
  SELECT c.id, c.name, parent.name
    INTO agricultural_category_id, category_name, group_name
  FROM public.categories c
  JOIN public.categories parent ON parent.id = c.parent_id
  WHERE c.slug = 'agricultural-land';

  IF agricultural_category_id IS NULL THEN
    RAISE EXCEPTION 'Agricultural-land seed category is missing.';
  END IF;

  INSERT INTO public.applicants (id, full_name, phone_number)
  VALUES (applicant_id, 'Private Agricultural Fixture', '+213000000099');

  INSERT INTO public.requests (
    id, applicant_id, category_id,
    applicant_name_snapshot, applicant_phone_snapshot, applicant_role,
    group_name_snapshot, category_name_snapshot, category_code_snapshot,
    request_status
  )
  VALUES
    (valid_request_id, applicant_id, agricultural_category_id,
     'Private Agricultural Fixture', '+213000000099', 'owner',
     group_name, category_name, 'LA', 'approved'),
    (malformed_request_id, applicant_id, agricultural_category_id,
     'Private Agricultural Fixture', '+213000000099', 'owner',
     group_name, category_name, 'LA', 'approved'),
    (paused_request_id, applicant_id, agricultural_category_id,
     'Private Agricultural Fixture', '+213000000099', 'owner',
     group_name, category_name, 'LA', 'approved');

  INSERT INTO public.payment_orders (
    id, request_id, duration_months, base_amount_dzd,
    discount_amount_dzd, total_amount_dzd, payment_status
  )
  VALUES
    (valid_order_id, valid_request_id, 6, 10000, 0, 10000, 'paid'),
    (malformed_order_id, malformed_request_id, 6, 10000, 0, 10000, 'paid'),
    (paused_order_id, paused_request_id, 6, 10000, 0, 10000, 'paid');

  INSERT INTO public.listings (
    id, request_id, category_id, listing_number,
    group_name_snapshot, category_name_snapshot, category_code_snapshot,
    title, description, listing_data, schema_version, listing_status,
    first_published_at, last_published_at, expires_at,
    wilaya_code, commune_code, locality
  )
  VALUES
    (
      valid_listing_id, valid_request_id, agricultural_category_id, 'LA-99001',
      group_name, category_name, 'LA',
      'Agricultural public fixture', 'Public agricultural description.',
      jsonb_build_object(
        'area_m2', 12500.5,
        'land_use_description', 'أرض صالحة للزراعة',
        'water_source', 'بئر مرخص',
        'ownership_document_status', 'دفتر عقاري',
        'survey_status', 'ممسوح',
        'price_amount_centimes', 750000000,
        'is_negotiable', TRUE,
        'applicant_phone', '+213000000099',
        'admin_notes', 'must remain private',
        'storage_path', 'private/agricultural/document',
        'payment_proof', 'private/proof'
      ),
      1, 'published',
      statement_timestamp() - interval '1 day',
      statement_timestamp() - interval '1 day',
      statement_timestamp() + interval '30 days',
      '06', '0101', 'منطقة فلاحية - اختبار'
    ),
    (
      malformed_listing_id, malformed_request_id, agricultural_category_id, 'LA-99002',
      group_name, category_name, 'LA',
      'Malformed agricultural fixture', NULL,
      jsonb_build_object(
        'area_m2', 2000,
        'price_amount_centimes', 100000000,
        'storage_path', 'private/should-fail-closed'
      ),
      1, 'published',
      statement_timestamp() - interval '1 day',
      statement_timestamp() - interval '1 day',
      statement_timestamp() + interval '30 days',
      '06', '0101', 'منطقة فلاحية - اختبار'
    ),
    (
      draft_listing_id, paused_request_id, agricultural_category_id, 'LA-99003',
      group_name, category_name, 'LA',
      'Unpublished agricultural fixture', NULL,
      jsonb_build_object('price_amount_centimes', 100000000),
      1, 'paused',
      NULL, NULL, NULL,
      '06', '0101', 'منطقة فلاحية - اختبار'
    );

  INSERT INTO public.listing_periods (
    id, listing_id, period_number, payment_order_id,
    starts_at, ends_at, duration_months, period_status
  )
  VALUES
    (gen_random_uuid(), valid_listing_id, 1, valid_order_id,
     statement_timestamp() - interval '1 day', statement_timestamp() + interval '30 days', 6, 'active'),
    (gen_random_uuid(), malformed_listing_id, 1, malformed_order_id,
     statement_timestamp() - interval '1 day', statement_timestamp() + interval '30 days', 6, 'active'),
    (gen_random_uuid(), draft_listing_id, 1, paused_order_id,
     statement_timestamp() - interval '1 day', statement_timestamp() + interval '30 days', 6, 'active');
END;
$fixture$;

SET LOCAL session_replication_role = origin;
SET LOCAL ROLE riwaq_app_public;

DO $public_api$
DECLARE
  valid_row JSONB;
  malformed_row JSONB;
  detail_row JSONB;
BEGIN
  SELECT to_jsonb(p) INTO valid_row
  FROM app_api.public_listing_page('agricultural-land', '06', '0101', 20, 0) p
  WHERE p.listing_number = 'LA-99001';

  IF valid_row IS NULL
     OR valid_row ->> 'category_slug' <> 'agricultural-land'
     OR valid_row -> 'public_features' ->> 'area_m2' <> '12500.5'
     OR valid_row -> 'public_features' ->> 'water_source' <> 'بئر مرخص'
     OR valid_row -> 'public_features' ->> 'card_price_amount_centimes' <> '750000000' THEN
    RAISE EXCEPTION 'Agricultural listing page did not return the approved public projection: %.', valid_row;
  END IF;

  IF valid_row ? 'id' OR valid_row ? 'listing_data'
     OR valid_row -> 'public_features' ? 'applicant_phone'
     OR valid_row -> 'public_features' ? 'admin_notes'
     OR valid_row -> 'public_features' ? 'storage_path'
     OR valid_row -> 'public_features' ? 'payment_proof' THEN
    RAISE EXCEPTION 'Agricultural listing page exposed private listing or applicant data.';
  END IF;

  SELECT to_jsonb(p) INTO malformed_row
  FROM app_api.public_listing_page('agricultural-land', '06', '0101', 20, 0) p
  WHERE p.listing_number = 'LA-99002';

  IF malformed_row IS NULL
     OR malformed_row -> 'public_features' <> '{}'::JSONB THEN
    RAISE EXCEPTION 'Malformed agricultural snapshot did not fail closed: %.', malformed_row;
  END IF;

  SELECT to_jsonb(d) INTO detail_row
  FROM app_api.public_listing_detail('LA-99001') d;

  IF detail_row IS NULL
     OR detail_row -> 'public_features' ->> 'price_amount_centimes' <> '750000000'
     OR detail_row ? 'listing_data'
     OR detail_row ? 'id' THEN
    RAISE EXCEPTION 'Agricultural listing detail did not return the safe projection: %.', detail_row;
  END IF;

  IF EXISTS (SELECT 1 FROM app_api.public_listing_detail('LA-99003')) THEN
    RAISE EXCEPTION 'Public detail returned an unpublished agricultural listing.';
  END IF;

  IF app_api.public_listings_count('agricultural-land', '06', '0101') <> 2 THEN
    RAISE EXCEPTION 'Agricultural count did not match the two published active fixture rows.';
  END IF;

  BEGIN
    PERFORM 1 FROM public.listings;
    RAISE EXCEPTION 'Public app role unexpectedly selected listings directly.';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;
END;
$public_api$;

RESET ROLE;
ROLLBACK;
