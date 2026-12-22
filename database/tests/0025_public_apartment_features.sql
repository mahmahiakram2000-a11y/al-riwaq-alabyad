-- 0025 apartment-for-sale public feature projection tests.
-- Run after migrations 0001-0025. No persistent fixture data is created.

BEGIN;

SET LOCAL ROLE riwaq_public_api_owner;

DO $projection$
DECLARE
  valid JSONB := jsonb_build_object(
    'area_m2', 120.5,
    'room_count', 4,
    'floor_number', 3,
    'building_floors', 5,
    'bathroom_count', 2,
    'has_elevator', TRUE,
    'has_balcony', TRUE,
    'has_parking', FALSE,
    'heating_cooling', 'تدفئة مركزية',
    'condition_status', 'حالة جيدة',
    'ownership_document_status', ' دفتر عقاري ',
    'survey_status', 'ممسوح',
    'building_permit_status', 'رخصة بناء متوفرة',
    'price_amount_centimes', 1200000000,
    'is_negotiable', TRUE
  );
  projected JSONB;
BEGIN
  projected := app_api.project_public_apartment_features(1, valid);

  IF projected ->> 'area_m2' <> '120.5'
     OR projected ->> 'room_count' <> '4'
     OR projected ->> 'floor_number' <> '3'
     OR projected ->> 'building_floors' <> '5'
     OR projected ->> 'bathroom_count' <> '2'
     OR projected ->> 'has_elevator' <> 'true'
     OR projected ->> 'has_balcony' <> 'true'
     OR projected ->> 'has_parking' <> 'false'
     OR projected ->> 'heating_cooling' <> 'تدفئة مركزية'
     OR projected ->> 'condition_status' <> 'حالة جيدة'
     OR projected ->> 'ownership_document_status' <> 'دفتر عقاري'
     OR projected ->> 'survey_status' <> 'ممسوح'
     OR projected ->> 'building_permit_status' <> 'رخصة بناء متوفرة'
     OR projected ->> 'price_amount_centimes' <> '1200000000'
     OR projected ->> 'card_price_amount_centimes' <> '1200000000'
     OR projected ->> 'card_price_kind' <> 'sale_total'
     OR projected ? 'card_price_unit'
     OR projected ->> 'is_negotiable' <> 'true' THEN
    RAISE EXCEPTION 'Valid apartment snapshot was not projected correctly: %', projected;
  END IF;

  -- Unsupported versions, non-object values, and unknown/private keys fail closed.
  IF app_api.project_public_apartment_features(2, valid) <> '{}'::JSONB
     OR app_api.project_public_apartment_features(1, '[]'::JSONB) <> '{}'::JSONB
     OR app_api.project_public_apartment_features(1, 'null'::JSONB) <> '{}'::JSONB
     OR app_api.project_public_apartment_features(1, valid || jsonb_build_object('applicant_phone', '0550000000')) <> '{}'::JSONB
     OR app_api.project_public_apartment_features(1, valid || jsonb_build_object('storage_path', 'private/object')) <> '{}'::JSONB
     OR app_api.project_public_apartment_features(1, valid || jsonb_build_object('payment_proof', 'private/proof')) <> '{}'::JSONB
     OR app_api.project_public_apartment_features(1, valid || jsonb_build_object('admin_notes', 'private note')) <> '{}'::JSONB
     OR app_api.project_public_apartment_features(1, valid || jsonb_build_object('unknown_field', 'x')) <> '{}'::JSONB THEN
    RAISE EXCEPTION 'Unsupported or private apartment fields did not fail closed.';
  END IF;

  -- Required values and numeric ranges.
  IF app_api.project_public_apartment_features(1, valid - 'price_amount_centimes') <> '{}'::JSONB
     OR app_api.project_public_apartment_features(1, valid - 'area_m2') <> '{}'::JSONB
     OR app_api.project_public_apartment_features(1, valid - 'room_count') <> '{}'::JSONB
     OR app_api.project_public_apartment_features(1, valid - 'floor_number') <> '{}'::JSONB
     OR app_api.project_public_apartment_features(1, valid - 'building_floors') <> '{}'::JSONB
     OR app_api.project_public_apartment_features(1, valid || jsonb_build_object('price_amount_centimes', 0)) <> '{}'::JSONB
     OR app_api.project_public_apartment_features(1, valid || jsonb_build_object('price_amount_centimes', 1.5)) <> '{}'::JSONB
     OR app_api.project_public_apartment_features(1, valid || jsonb_build_object('price_amount_centimes', 9007199254740992)) <> '{}'::JSONB
     OR app_api.project_public_apartment_features(1, valid || jsonb_build_object('area_m2', 0)) <> '{}'::JSONB
     OR app_api.project_public_apartment_features(1, valid || jsonb_build_object('room_count', 0)) <> '{}'::JSONB
     OR app_api.project_public_apartment_features(1, valid || jsonb_build_object('room_count', 2.5)) <> '{}'::JSONB
     OR app_api.project_public_apartment_features(1, valid || jsonb_build_object('room_count', 31)) <> '{}'::JSONB
     OR app_api.project_public_apartment_features(1, valid || jsonb_build_object('floor_number', -1)) <> '{}'::JSONB
     OR app_api.project_public_apartment_features(1, valid || jsonb_build_object('floor_number', 6)) <> '{}'::JSONB
     OR app_api.project_public_apartment_features(1, valid || jsonb_build_object('building_floors', 0)) <> '{}'::JSONB
     OR app_api.project_public_apartment_features(1, valid || jsonb_build_object('building_floors', 2.5)) <> '{}'::JSONB
     OR app_api.project_public_apartment_features(1, valid || jsonb_build_object('bathroom_count', -1)) <> '{}'::JSONB
     OR app_api.project_public_apartment_features(1, valid || jsonb_build_object('has_elevator', 'yes')) <> '{}'::JSONB THEN
    RAISE EXCEPTION 'Malformed apartment values did not fail closed.';
  END IF;

  IF app_api.project_public_apartment_features(1, valid || jsonb_build_object('condition_status', repeat('x', 501))) <> '{}'::JSONB
     OR app_api.project_public_apartment_features(1, valid || jsonb_build_object('building_permit_status', 7)) <> '{}'::JSONB THEN
    RAISE EXCEPTION 'Malformed apartment text fields did not fail closed.';
  END IF;
END;
$projection$;

DO $privileges$
BEGIN
  IF has_function_privilege('riwaq_app_public',
       'app_api.project_public_apartment_features(integer,jsonb)', 'EXECUTE')
     OR has_function_privilege('riwaq_app_admin',
       'app_api.project_public_apartment_features(integer,jsonb)', 'EXECUTE') THEN
    RAISE EXCEPTION 'Application roles must not call the internal apartment projector directly.';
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
       WHERE oid = to_regprocedure('app_api.project_public_apartment_features(integer,jsonb)')))
       <> 'riwaq_public_api_owner'
     OR NOT (SELECT prosecdef FROM pg_proc
       WHERE oid = to_regprocedure('app_api.public_listing_page(character varying,character varying,character varying,integer,integer)'))
     OR NOT (SELECT prosecdef FROM pg_proc
       WHERE oid = to_regprocedure('app_api.public_listing_detail(character varying)')) THEN
    RAISE EXCEPTION 'Apartment projector owner or public SECURITY DEFINER settings are incorrect.';
  END IF;
END;
$privileges$;

RESET ROLE;

-- Application roles must not read private source tables directly.
SET LOCAL ROLE riwaq_app_public;
DO $table_access$
BEGIN
  BEGIN
    PERFORM 1 FROM public.listings;
    RAISE EXCEPTION 'Public app role unexpectedly selected listings directly.';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;
END;
$table_access$;

RESET ROLE;
ROLLBACK;
