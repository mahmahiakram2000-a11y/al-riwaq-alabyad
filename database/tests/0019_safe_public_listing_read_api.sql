-- 0019 safe public listing read API tests.
-- Run after migrations 0001-0019. Fixtures are isolated and rolled back.

BEGIN;

-- Bypass application lifecycle triggers only while creating deliberately
-- synthetic test fixtures. CHECK constraints remain enforced.
SET LOCAL session_replication_role = replica;

DO $fixture$
DECLARE
  applicant_id UUID := gen_random_uuid();
  request_id UUID := gen_random_uuid();
  payment_order_id UUID := gen_random_uuid();
  payment_id UUID := gen_random_uuid();
  listing_id UUID := gen_random_uuid();
  expired_applicant_id UUID := gen_random_uuid();
  expired_request_id UUID := gen_random_uuid();
  expired_order_id UUID := gen_random_uuid();
  expired_listing_id UUID := gen_random_uuid();
  urban_category_id UUID;
  urban_group_id UUID;
  category_name TEXT;
  group_name TEXT;
BEGIN
  SELECT c.id, c.name, p.id, p.name
    INTO urban_category_id, category_name, urban_group_id, group_name
  FROM public.categories c
  JOIN public.categories p ON p.id = c.parent_id
  WHERE c.slug = 'urban-land';

  IF urban_category_id IS NULL THEN
    RAISE EXCEPTION 'Urban-land seed category is missing.';
  END IF;

  INSERT INTO public.applicants (id, full_name, phone_number)
  VALUES (applicant_id, 'Private Fixture Applicant', '+213000000000');

  INSERT INTO public.requests (
    id, applicant_id, category_id,
    applicant_name_snapshot, applicant_phone_snapshot, applicant_role,
    group_name_snapshot, category_name_snapshot, category_code_snapshot,
    request_status
  )
  VALUES (
    request_id, applicant_id, urban_category_id,
    'Private Fixture Applicant', '+213000000000', 'owner',
    group_name, category_name, 'LU', 'approved'
  );

  INSERT INTO public.payment_orders (
    id, request_id, duration_months, base_amount_dzd,
    discount_amount_dzd, total_amount_dzd, payment_status
  )
  VALUES (payment_order_id, request_id, 6, 10000, 0, 10000, 'paid');

  INSERT INTO public.listings (
    id, request_id, category_id, listing_number,
    group_name_snapshot, category_name_snapshot, category_code_snapshot,
    title, description, listing_data, schema_version, listing_status,
    first_published_at, last_published_at, expires_at,
    wilaya_code, commune_code, locality
  )
  VALUES (
    listing_id, request_id, urban_category_id, 'LU-99001',
    group_name, category_name, 'LU',
    'Public fixture listing', 'Public description only.',
    jsonb_build_object(
      'area_m2', 500,
      'price_amount_centimes', 250000000,
      'applicant_phone', '+213000000000',
      'admin_notes', 'must never escape',
      'storage_path', 'private/secret/object',
      'payment_proof', 'private proof',
      'unexpected_secret', 'must be omitted'
    ),
    1, 'published',
    statement_timestamp() - interval '1 day',
    statement_timestamp() - interval '1 day',
    statement_timestamp() + interval '30 days',
    '06', '0101', 'حي الاختبار'
  );

  INSERT INTO public.listing_periods (
    id, listing_id, period_number, payment_order_id,
    starts_at, ends_at, duration_months, period_status
  )
  VALUES (
    gen_random_uuid(), listing_id, 1, payment_order_id,
    statement_timestamp() - interval '1 day',
    statement_timestamp() + interval '30 days',
    6, 'active'
  );

  INSERT INTO public.payments (
    id, payment_order_id, amount_claimed_dzd, payment_method
  )
  VALUES (payment_id, payment_order_id, 10000, 'bank_transfer');

  INSERT INTO public.attachments (
    id, listing_id, payment_id, attachment_type, visibility, file_name,
    storage_path, mime_type, file_size_bytes, is_primary, sort_order
  )
  VALUES
    (gen_random_uuid(), listing_id, NULL, 'listing_image', 'public',
     'public-image.webp', 'private/provider/path/image.webp',
     'image/webp', 12345, TRUE, 0),
    (gen_random_uuid(), listing_id, NULL, 'listing_image', 'private',
     'private-image.webp', 'private/provider/path/private.webp',
     'image/webp', 12345, FALSE, 1),
    (gen_random_uuid(), NULL, payment_id, 'payment_proof', 'private',
     'transfer-proof.pdf', 'private/provider/path/proof.pdf',
     'application/pdf', 4567, FALSE, 0);

  -- A published row with an ended period must not appear publicly.
  INSERT INTO public.applicants (id, full_name, phone_number)
  VALUES (expired_applicant_id, 'Expired Fixture Applicant', '+213000000001');

  INSERT INTO public.requests (
    id, applicant_id, category_id,
    applicant_name_snapshot, applicant_phone_snapshot, applicant_role,
    group_name_snapshot, category_name_snapshot, category_code_snapshot,
    request_status
  )
  VALUES (
    expired_request_id, expired_applicant_id, urban_category_id,
    'Expired Fixture Applicant', '+213000000001', 'owner',
    group_name, category_name, 'LU', 'approved'
  );

  INSERT INTO public.payment_orders (
    id, request_id, duration_months, base_amount_dzd,
    discount_amount_dzd, total_amount_dzd, payment_status
  )
  VALUES (expired_order_id, expired_request_id, 6, 10000, 0, 10000, 'paid');

  INSERT INTO public.listings (
    id, request_id, category_id, listing_number,
    group_name_snapshot, category_name_snapshot, category_code_snapshot,
    title, description, listing_data, schema_version, listing_status,
    first_published_at, last_published_at, expires_at,
    wilaya_code, commune_code
  )
  VALUES (
    expired_listing_id, expired_request_id, urban_category_id, 'LU-99002',
    group_name, category_name, 'LU',
    'Expired fixture listing', NULL,
    jsonb_build_object('applicant_phone', '+213000000001'),
    1, 'published',
    statement_timestamp() - interval '60 days',
    statement_timestamp() - interval '60 days',
    statement_timestamp() - interval '1 day',
    '06', '0101'
  );

  INSERT INTO public.listing_periods (
    id, listing_id, period_number, payment_order_id,
    starts_at, ends_at, duration_months, period_status
  )
  VALUES (
    gen_random_uuid(), expired_listing_id, 1, expired_order_id,
    statement_timestamp() - interval '60 days',
    statement_timestamp() - interval '1 day',
    6, 'active'
  );
END;
$fixture$;

SET LOCAL session_replication_role = origin;

DO $schema$
DECLARE
  fn RECORD;
BEGIN
  IF to_regprocedure('app_api.public_listings(character varying,integer,integer)') IS NOT NULL
     OR to_regprocedure('app_api.public_listing_images(uuid)') IS NOT NULL THEN
    RAISE EXCEPTION 'Unsafe legacy public listing functions still exist.';
  END IF;

  IF to_regprocedure('app_api.public_listing_page(character varying,character varying,character varying,integer,integer)') IS NULL
     OR to_regprocedure('app_api.public_listings_count(character varying,character varying,character varying)') IS NULL
     OR to_regprocedure('app_api.public_listing_detail(character varying)') IS NULL
     OR to_regprocedure('app_api.public_listing_images(character varying)') IS NULL THEN
    RAISE EXCEPTION 'One or more 0019 public listing functions are missing.';
  END IF;

  IF NOT has_column_privilege('riwaq_public_api_owner', 'public.attachments', 'id', 'SELECT')
     OR has_column_privilege('riwaq_public_api_owner', 'public.attachments', 'file_name', 'SELECT')
     OR has_column_privilege('riwaq_public_api_owner', 'public.attachments', 'storage_path', 'SELECT') THEN
    RAISE EXCEPTION 'Public API owner attachment-column privileges are not least-privilege.';
  END IF;

  IF has_schema_privilege('riwaq_public_api_owner', 'app_api', 'CREATE') THEN
    RAISE EXCEPTION 'Public API owner retained CREATE on app_api.';
  END IF;

  FOR fn IN
    SELECT p.oid::regprocedure AS signature,
           p.proowner, p.prosecdef, p.proconfig
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'app_api'
      AND p.proname IN (
        'public_listing_page', 'public_listings_count',
        'public_listing_detail', 'public_listing_images'
      )
  LOOP
    IF NOT fn.prosecdef
       OR pg_get_userbyid(fn.proowner) <> 'riwaq_public_api_owner'
       OR NOT EXISTS (
         SELECT 1 FROM unnest(fn.proconfig) AS setting(config)
         WHERE setting.config = 'search_path=pg_catalog, public, app_api, pg_temp'
       ) THEN
      RAISE EXCEPTION 'Public API function % has unsafe owner/SECURITY DEFINER/search_path settings.', fn.signature;
    END IF;

    IF position('listing_status = ''published''' IN pg_get_functiondef(fn.signature)) = 0
       OR position('period_status = ''active''' IN pg_get_functiondef(fn.signature)) = 0
       OR position('starts_at <= statement_timestamp()' IN pg_get_functiondef(fn.signature)) = 0
       OR position('ends_at > statement_timestamp()' IN pg_get_functiondef(fn.signature)) = 0 THEN
      RAISE EXCEPTION 'Public API function % is missing the complete publication eligibility predicate.', fn.signature;
    END IF;
  END LOOP;

  IF position(
       'storage_path' IN pg_get_functiondef(
         'app_api.public_listing_images(character varying)'::regprocedure
       )
     ) > 0 THEN
    RAISE EXCEPTION 'The public image metadata function references storage_path.';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    CROSS JOIN LATERAL aclexplode(COALESCE(
      p.proacl, acldefault('f', p.proowner)
    )) acl
    WHERE n.nspname = 'app_api'
      AND p.proname IN (
        'public_listing_page', 'public_listings_count',
        'public_listing_detail', 'public_listing_images'
      )
      AND acl.grantee = 0
      AND acl.privilege_type = 'EXECUTE'
  ) THEN
    RAISE EXCEPTION 'PUBLIC must not execute the 0019 public API functions.';
  END IF;

  IF NOT has_function_privilege('riwaq_app_public',
       'app_api.public_listing_page(character varying,character varying,character varying,integer,integer)', 'EXECUTE')
     OR NOT has_function_privilege('riwaq_app_public',
       'app_api.public_listings_count(character varying,character varying,character varying)', 'EXECUTE')
     OR NOT has_function_privilege('riwaq_app_public',
       'app_api.public_listing_detail(character varying)', 'EXECUTE')
     OR NOT has_function_privilege('riwaq_app_public',
       'app_api.public_listing_images(character varying)', 'EXECUTE') THEN
    RAISE EXCEPTION 'The public application role is missing an explicit 0019 API grant.';
  END IF;

  IF has_function_privilege('riwaq_app_public',
       'app_api.admin_list_requests(character varying,integer,integer)', 'EXECUTE')
     OR has_table_privilege('riwaq_app_public', 'public.listings', 'SELECT')
     OR has_table_privilege('riwaq_app_public', 'public.attachments', 'SELECT') THEN
    RAISE EXCEPTION 'Public application role crossed its API boundary.';
  END IF;
END;
$schema$;

SET LOCAL ROLE riwaq_app_public;

DO $public$
DECLARE
  row_json JSONB;
  image_count INTEGER;
  total_count BIGINT;
  invalid_filter_rejected BOOLEAN := FALSE;
BEGIN
  SELECT to_jsonb(p)
    INTO row_json
  FROM app_api.public_listing_page('urban-land', '06', '0101', 10000, -1) p;

  IF row_json IS NULL THEN
    RAISE EXCEPTION 'Eligible public listing was not returned.';
  END IF;

  IF row_json ->> 'listing_number' <> 'LU-99001'
     OR row_json ->> 'wilaya_code' <> '06'
     OR row_json ->> 'commune_code' <> '0101'
     OR row_json ->> 'locality' <> 'حي الاختبار' THEN
    RAISE EXCEPTION 'Public listing shared fields or location filters are incorrect: %.', row_json;
  END IF;

  IF row_json ? 'id'
     OR row_json ? 'listing_data'
     OR row_json ? 'storage_path'
     OR row_json ? 'applicant_phone'
     OR row_json ? 'admin_notes'
     OR row_json ? 'payment_proof'
     OR row_json -> 'public_features' <> '{}'::JSONB THEN
    RAISE EXCEPTION 'Public listing response contains private data or unapproved features: %.', row_json;
  END IF;

  IF (SELECT count(*) FROM app_api.public_listing_page('urban-land', '06', '0101', 10000, -1)) <> 1 THEN
    RAISE EXCEPTION 'Limit/offset clamping or active-period filtering failed.';
  END IF;

  total_count := app_api.public_listings_count('urban-land', '06', '0101');
  IF total_count <> 1 THEN
    RAISE EXCEPTION 'Filtered count differs from page results: %.', total_count;
  END IF;

  IF app_api.public_listings_count('urban-land', '07', '0101') <> 0 THEN
    RAISE EXCEPTION 'Mismatched location filters should return no listings.';
  END IF;

  SELECT to_jsonb(d)
    INTO row_json
  FROM app_api.public_listing_detail('LU-99001') d;

  IF row_json IS NULL OR row_json ->> 'listing_number' <> 'LU-99001'
     OR row_json ? 'id' OR row_json ? 'listing_data'
     OR row_json ? 'storage_path' THEN
    RAISE EXCEPTION 'Public detail lookup leaked data or failed: %.', row_json;
  END IF;

  IF EXISTS (SELECT 1 FROM app_api.public_listing_detail('LU-99002')) THEN
    RAISE EXCEPTION 'Detail endpoint returned a listing whose publication period ended.';
  END IF;

  SELECT count(*) INTO image_count
  FROM app_api.public_listing_images('LU-99001');

  IF image_count <> 1 THEN
    RAISE EXCEPTION 'Image API must return only the one public listing image; got %.', image_count;
  END IF;

  SELECT to_jsonb(i)
    INTO row_json
  FROM app_api.public_listing_images('LU-99001') i;

  IF row_json IS NULL OR NOT (row_json ? 'image_id')
     OR row_json ? 'storage_path'
     OR row_json ? 'file_name'
     OR row_json ? 'object_key'
     OR row_json ? 'payment_id' THEN
    RAISE EXCEPTION 'Image API returned unsafe attachment metadata: %.', row_json;
  END IF;

  BEGIN
    PERFORM * FROM app_api.public_listing_page(NULL, NULL, '0101', 20, 0);
  EXCEPTION WHEN invalid_parameter_value THEN
    invalid_filter_rejected := TRUE;
  END;

  IF NOT invalid_filter_rejected THEN
    RAISE EXCEPTION 'Commune filter without a wilaya was not rejected.';
  END IF;

  invalid_filter_rejected := FALSE;
  BEGIN
    PERFORM * FROM app_api.public_listing_page(NULL, '6X', NULL, 20, 0);
  EXCEPTION WHEN invalid_parameter_value THEN
    invalid_filter_rejected := TRUE;
  END;

  IF NOT invalid_filter_rejected THEN
    RAISE EXCEPTION 'Malformed wilaya code was not rejected.';
  END IF;

  BEGIN
    PERFORM 1 FROM public.listings;
    RAISE EXCEPTION 'Public app role unexpectedly selected listings directly.';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;
END;
$public$;

RESET ROLE;

-- Visibility changes must affect page, count, detail, and image reads together.
UPDATE public.categories
SET is_visible = FALSE
WHERE slug = 'urban-land';

SET LOCAL ROLE riwaq_app_public;
DO $hidden_section$
BEGIN
  IF app_api.public_listings_count('urban-land', '06', '0101') <> 0
     OR EXISTS (SELECT 1 FROM app_api.public_listing_detail('LU-99001'))
     OR EXISTS (SELECT 1 FROM app_api.public_listing_images('LU-99001')) THEN
    RAISE EXCEPTION 'Hidden section remained visible through one of the public APIs.';
  END IF;
END;
$hidden_section$;
RESET ROLE;

UPDATE public.categories
SET is_visible = TRUE
WHERE slug = 'urban-land';

UPDATE public.categories
SET is_active = FALSE
WHERE slug = 'lands-for-sale';

SET LOCAL ROLE riwaq_app_public;
DO $hidden_group$
BEGIN
  IF app_api.public_listings_count('urban-land', '06', '0101') <> 0
     OR EXISTS (SELECT 1 FROM app_api.public_listing_detail('LU-99001'))
     OR EXISTS (SELECT 1 FROM app_api.public_listing_images('LU-99001')) THEN
    RAISE EXCEPTION 'Inactive parent group remained visible through a public API.';
  END IF;
END;
$hidden_group$;
RESET ROLE;

ROLLBACK;
