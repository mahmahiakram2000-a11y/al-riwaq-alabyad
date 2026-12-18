-- 0022 public urban-land feature projection tests.
-- Run after migrations 0001-0022. No fixture data persists.

BEGIN;

SET LOCAL ROLE riwaq_public_api_owner;

DO $projection$
DECLARE
  valid JSONB := jsonb_build_object(
    'area_m2', 500,
    'frontage_m', 20,
    'price_amount_centimes', 500000000,
    'is_negotiable', TRUE,
    'ownership_document_status', ' دفتر عقاري ',
    'survey_status', 'غير ممسوح',
    'water_connection', 'متوفر',
    'electricity_connection', 'متوفر'
  );
  projected JSONB;
BEGIN
  projected := app_api.project_public_urban_land_features(1, valid);

  IF projected ->> 'area_m2' <> '500'
     OR projected ->> 'frontage_m' <> '20'
     OR projected ->> 'price_amount_centimes' <> '500000000'
     OR projected ->> 'card_price_amount_centimes' <> '500000000'
     OR projected ->> 'card_price_kind' <> 'sale_total'
     OR projected ->> 'is_negotiable' <> 'true'
     OR projected ->> 'ownership_document_status' <> 'دفتر عقاري'
     OR projected ->> 'survey_status' <> 'غير ممسوح'
     OR projected ->> 'water_connection' <> 'متوفر' THEN
    RAISE EXCEPTION 'Valid urban-land snapshot was not projected correctly: %', projected;
  END IF;

  IF projected ? 'storage_path'
     OR projected ? 'applicant_phone'
     OR projected ? 'admin_notes'
     OR projected ? 'payment_proof' THEN
    RAISE EXCEPTION 'Private fields appeared in the urban-land projection.';
  END IF;

  IF app_api.project_public_urban_land_features(2, valid) <> '{}'::JSONB
     OR app_api.project_public_urban_land_features(1, '[]'::JSONB) <> '{}'::JSONB THEN
    RAISE EXCEPTION 'Unsupported schema version or non-object snapshot did not fail closed.';
  END IF;

  IF app_api.project_public_urban_land_features(1, valid || jsonb_build_object('unexpected_secret', 'x')) <> '{}'::JSONB
     OR app_api.project_public_urban_land_features(1, valid || jsonb_build_object('storage_path', 'private/object')) <> '{}'::JSONB
     OR app_api.project_public_urban_land_features(1, valid || jsonb_build_object('applicant_phone', '0550000000')) <> '{}'::JSONB THEN
    RAISE EXCEPTION 'Unknown/private snapshot fields did not fail closed.';
  END IF;

  IF app_api.project_public_urban_land_features(1, valid - 'frontage_m') <> '{}'::JSONB
     OR app_api.project_public_urban_land_features(1, valid || jsonb_build_object('area_m2', 0)) <> '{}'::JSONB
     OR app_api.project_public_urban_land_features(1, valid || jsonb_build_object('price_amount_centimes', 1.5)) <> '{}'::JSONB
     OR app_api.project_public_urban_land_features(1, valid || jsonb_build_object('is_negotiable', 'yes')) <> '{}'::JSONB
     OR app_api.project_public_urban_land_features(1, valid || jsonb_build_object('water_connection', 7)) <> '{}'::JSONB THEN
    RAISE EXCEPTION 'Malformed urban-land snapshot did not fail closed.';
  END IF;
END;
$projection$;

DO $privileges$
BEGIN
  IF has_function_privilege('riwaq_app_public',
       'app_api.project_public_urban_land_features(integer,jsonb)', 'EXECUTE')
     OR has_function_privilege('riwaq_app_admin',
       'app_api.project_public_urban_land_features(integer,jsonb)', 'EXECUTE') THEN
    RAISE EXCEPTION 'Application roles must not call the internal feature projector directly.';
  END IF;

  IF NOT has_function_privilege('riwaq_app_public',
       'app_api.public_listing_page(character varying,character varying,character varying,integer,integer)', 'EXECUTE')
     OR NOT has_function_privilege('riwaq_app_public',
       'app_api.public_listing_detail(character varying)', 'EXECUTE') THEN
    RAISE EXCEPTION 'The public application role lost access to the curated listing API.';
  END IF;

  IF has_schema_privilege('riwaq_public_api_owner', 'app_api', 'CREATE') THEN
    RAISE EXCEPTION 'Public API owner retained temporary schema CREATE privilege.';
  END IF;
END;
$privileges$;

ROLLBACK;
