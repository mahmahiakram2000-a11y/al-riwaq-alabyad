-- 0020 public image resolution authorization tests.
-- Run after migrations 0001-0020. All fixtures are rolled back.

BEGIN;

SET LOCAL session_replication_role = replica;

DO $fixture$
DECLARE
  applicant_one UUID := '00000000-0000-4000-8000-000000000101';
  applicant_two UUID := '00000000-0000-4000-8000-000000000102';
  request_one UUID := '00000000-0000-4000-8000-000000000201';
  request_two UUID := '00000000-0000-4000-8000-000000000202';
  order_one UUID := '00000000-0000-4000-8000-000000000301';
  order_two UUID := '00000000-0000-4000-8000-000000000302';
  payment_one UUID := '00000000-0000-4000-8000-000000000401';
  listing_one UUID := '00000000-0000-4000-8000-000000000501';
  listing_two UUID := '00000000-0000-4000-8000-000000000502';
  image_public UUID := '00000000-0000-4000-8000-000000000601';
  image_private UUID := '00000000-0000-4000-8000-000000000602';
  image_payment UUID := '00000000-0000-4000-8000-000000000603';
  image_other_listing UUID := '00000000-0000-4000-8000-000000000604';
  image_expired UUID := '00000000-0000-4000-8000-000000000605';
  image_oversize UUID := '00000000-0000-4000-8000-000000000606';
  image_zero UUID := '00000000-0000-4000-8000-000000000607';
  image_bad_mime UUID := '00000000-0000-4000-8000-000000000608';
  category_id UUID;
  group_name TEXT;
  category_name TEXT;
BEGIN
  SELECT c.id, p.name, c.name
    INTO category_id, group_name, category_name
  FROM public.categories c
  JOIN public.categories p ON p.id = c.parent_id
  WHERE c.slug = 'urban-land';

  IF category_id IS NULL THEN
    RAISE EXCEPTION 'Required urban-land test category is missing.';
  END IF;

  INSERT INTO public.applicants (id, full_name, phone_number)
  VALUES
    (applicant_one, 'Private Image Fixture One', '+213000000010'),
    (applicant_two, 'Private Image Fixture Two', '+213000000011');

  INSERT INTO public.requests (
    id, applicant_id, category_id,
    applicant_name_snapshot, applicant_phone_snapshot, applicant_role,
    group_name_snapshot, category_name_snapshot, category_code_snapshot,
    request_status
  )
  VALUES
    (request_one, applicant_one, category_id,
     'Private Image Fixture One', '+213000000010', 'owner',
     group_name, category_name, 'LU', 'approved'),
    (request_two, applicant_two, category_id,
     'Private Image Fixture Two', '+213000000011', 'owner',
     group_name, category_name, 'LU', 'approved');

  INSERT INTO public.payment_orders (
    id, request_id, duration_months, base_amount_dzd,
    discount_amount_dzd, total_amount_dzd, payment_status
  )
  VALUES
    (order_one, request_one, 6, 10000, 0, 10000, 'paid'),
    (order_two, request_two, 6, 10000, 0, 10000, 'paid');

  INSERT INTO public.listings (
    id, request_id, category_id, listing_number,
    group_name_snapshot, category_name_snapshot, category_code_snapshot,
    title, description, listing_data, schema_version, listing_status,
    first_published_at, last_published_at, expires_at
  )
  VALUES
    (listing_one, request_one, category_id, 'LU-99201',
     group_name, category_name, 'LU',
     'Eligible image resolver fixture', 'Synthetic public fixture.',
     '{}'::jsonb, 1, 'published',
     statement_timestamp() - interval '1 day',
     statement_timestamp() - interval '1 day',
     statement_timestamp() + interval '30 days'),
    (listing_two, request_two, category_id, 'LU-99202',
     group_name, category_name, 'LU',
     'Expired image resolver fixture', 'Synthetic expired fixture.',
     '{}'::jsonb, 1, 'published',
     statement_timestamp() - interval '60 days',
     statement_timestamp() - interval '60 days',
     statement_timestamp() - interval '1 day');

  INSERT INTO public.listing_periods (
    id, listing_id, period_number, payment_order_id,
    starts_at, ends_at, duration_months, period_status
  )
  VALUES
    (gen_random_uuid(), listing_one, 1, order_one,
     statement_timestamp() - interval '1 day',
     statement_timestamp() + interval '30 days', 6, 'active'),
    (gen_random_uuid(), listing_two, 1, order_two,
     statement_timestamp() - interval '60 days',
     statement_timestamp() - interval '1 day', 6, 'active');

  INSERT INTO public.payments (
    id, payment_order_id, amount_claimed_dzd, payment_method
  )
  VALUES (payment_one, order_one, 10000, 'bank_transfer');

  INSERT INTO public.attachments (
    id, listing_id, payment_id, attachment_type, visibility, file_name,
    storage_path, mime_type, file_size_bytes, is_primary, sort_order
  )
  VALUES
    (image_public, listing_one, NULL, 'listing_image', 'public',
     'public.webp', 'private/test/public-image.webp',
     'image/webp', 15728640, TRUE, 0),
    (image_private, listing_one, NULL, 'listing_image', 'private',
     'private.webp', 'private/test/private-image.webp',
     'image/webp', 1000, FALSE, 1),
    (image_payment, NULL, payment_one, 'payment_proof', 'private',
     'proof.pdf', 'private/test/payment-proof.pdf',
     'application/pdf', 1000, FALSE, 0),
    (image_other_listing, listing_two, NULL, 'listing_image', 'public',
     'other.webp', 'private/test/other-listing.webp',
     'image/webp', 1000, TRUE, 0),
    (image_expired, listing_two, NULL, 'listing_image', 'public',
     'expired.webp', 'private/test/expired-image.webp',
     'image/webp', 1000, FALSE, 1),
    (image_oversize, listing_one, NULL, 'listing_image', 'public',
     'oversize.webp', 'private/test/oversize-image.webp',
     'image/webp', 15728641, FALSE, 2);
END;
$fixture$;

SET LOCAL session_replication_role = origin;

-- The table constraint must reject zero-byte files before they can be resolved.
DO $zero_byte_rejected$
BEGIN
  BEGIN
    INSERT INTO public.attachments (
      id, listing_id, attachment_type, visibility, file_name,
      storage_path, mime_type, file_size_bytes, is_primary, sort_order
    ) VALUES (
      '00000000-0000-4000-8000-000000000607',
      '00000000-0000-4000-8000-000000000501',
      'listing_image', 'public', 'empty.webp',
      'private/test/empty-image.webp', 'image/webp', 0, FALSE, 3
    );
    RAISE EXCEPTION 'The attachments size constraint accepted a zero-byte file.';
  EXCEPTION
    WHEN check_violation THEN
      NULL;
  END;
END;
$zero_byte_rejected$;

-- The MIME allow-list must reject non-image content types at insert time.
DO $unsupported_mime_rejected$
BEGIN
  BEGIN
    INSERT INTO public.attachments (
      id, listing_id, attachment_type, visibility, file_name,
      storage_path, mime_type, file_size_bytes, is_primary, sort_order
    ) VALUES (
      '00000000-0000-4000-8000-000000000608',
      '00000000-0000-4000-8000-000000000501',
      'listing_image', 'public', 'document.pdf',
      'private/test/document.pdf', 'application/pdf', 1000, FALSE, 3
    );
    RAISE EXCEPTION 'The attachments MIME constraint accepted application/pdf as a listing image.';
  EXCEPTION
    WHEN check_violation THEN
      NULL;
  END;
END;
$unsupported_mime_rejected$;

DO $schema$
DECLARE
  function_oid OID;
  function_owner TEXT;
  function_config TEXT[];
  function_definition TEXT;
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_roles
    WHERE rolname = 'riwaq_public_image_api_owner'
      AND rolcanlogin = FALSE
      AND rolsuper = FALSE
      AND rolcreatedb = FALSE
      AND rolcreaterole = FALSE
      AND rolreplication = FALSE
      AND rolbypassrls = FALSE
      AND rolinherit = FALSE
  ) THEN
    RAISE EXCEPTION 'The public image API owner role is missing or over-privileged.';
  END IF;

  function_oid := to_regprocedure(
    'app_api.resolve_public_listing_image(character varying,uuid)'
  );
  IF function_oid IS NULL THEN
    RAISE EXCEPTION 'The 0020 image resolver function is missing.';
  END IF;

  SELECT pg_get_userbyid(p.proowner), p.proconfig, pg_get_functiondef(p.oid)
    INTO function_owner, function_config, function_definition
  FROM pg_proc p
  WHERE p.oid = function_oid;

  IF function_owner <> 'riwaq_public_image_api_owner'
     OR NOT (SELECT prosecdef FROM pg_proc WHERE oid = function_oid)
     OR NOT ('search_path=pg_catalog, public, app_api, pg_temp' = ANY(function_config)) THEN
    RAISE EXCEPTION 'Resolver owner, SECURITY DEFINER, or fixed search_path is unsafe.';
  END IF;

  IF position('15728640' IN function_definition) = 0
     OR position('storage_path' IN function_definition) = 0
     OR position('payment_proof' IN function_definition) > 0 THEN
    RAISE EXCEPTION 'Resolver is missing its fixed size ceiling or contains an unexpected private-purpose reference.';
  END IF;

  IF has_table_privilege('riwaq_public_image_api_owner', 'public.attachments', 'SELECT')
     OR has_table_privilege('riwaq_public_image_api_owner', 'public.listings', 'SELECT')
     OR has_table_privilege('riwaq_public_image_api_owner', 'public.categories', 'SELECT')
     OR has_table_privilege('riwaq_public_image_api_owner', 'public.listing_periods', 'SELECT') THEN
    RAISE EXCEPTION 'Resolver owner has broad table-level SELECT instead of column-level grants.';
  END IF;

  IF NOT has_column_privilege('riwaq_public_image_api_owner', 'public.attachments', 'storage_path', 'SELECT')
     OR NOT has_column_privilege('riwaq_public_image_api_owner', 'public.attachments', 'file_size_bytes', 'SELECT')
     OR has_column_privilege('riwaq_public_image_api_owner', 'public.attachments', 'file_name', 'SELECT')
     OR has_column_privilege('riwaq_public_image_api_owner', 'public.attachments', 'payment_id', 'SELECT') THEN
    RAISE EXCEPTION 'Resolver owner attachment-column grants are not least-privilege.';
  END IF;

  IF has_schema_privilege('riwaq_public_image_api_owner', 'app_api', 'CREATE') THEN
    RAISE EXCEPTION 'Resolver owner retained CREATE on app_api.';
  END IF;

  -- Superusers report SET capability for every role, even without a
  -- membership row. Inspect the actual membership catalog instead.
  IF EXISTS (
    SELECT 1
    FROM pg_auth_members m
    JOIN pg_roles member_role ON member_role.oid = m.member
    JOIN pg_roles granted_role ON granted_role.oid = m.roleid
    WHERE member_role.rolname = current_user
      AND granted_role.rolname = 'riwaq_public_image_api_owner'
  ) THEN
    RAISE EXCEPTION 'Migration executor retained a membership row for the resolver owner role.';
  END IF;

  IF NOT has_function_privilege(
       'riwaq_app_public',
       'app_api.resolve_public_listing_image(character varying,uuid)',
       'EXECUTE'
     )
     OR has_function_privilege(
       'riwaq_app_admin',
       'app_api.resolve_public_listing_image(character varying,uuid)',
       'EXECUTE'
     ) THEN
    RAISE EXCEPTION 'Resolver execution grants are not limited to the public application role.';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM pg_proc p
    CROSS JOIN LATERAL aclexplode(COALESCE(
      p.proacl, acldefault('f', p.proowner)
    )) acl
    WHERE p.oid = function_oid
      AND acl.grantee = 0
      AND acl.privilege_type = 'EXECUTE'
  ) THEN
    RAISE EXCEPTION 'PUBLIC must not execute the image resolver.';
  END IF;

  IF has_table_privilege('riwaq_app_public', 'public.attachments', 'SELECT')
     OR has_table_privilege('riwaq_app_public', 'public.listings', 'SELECT')
     OR has_column_privilege('riwaq_app_public', 'public.attachments', 'storage_path', 'SELECT')
     OR has_column_privilege('riwaq_app_public', 'public.attachments', 'file_name', 'SELECT')
     OR has_column_privilege('riwaq_app_public', 'public.attachments', 'payment_id', 'SELECT') THEN
    RAISE EXCEPTION 'Public application role unexpectedly has direct access to private attachment metadata.';
  END IF;
END;
$schema$;

SET LOCAL ROLE riwaq_app_public;

DO $authorization$
DECLARE
  result_row RECORD;
BEGIN
  SELECT * INTO result_row
  FROM app_api.resolve_public_listing_image(
    'LU-99201',
    '00000000-0000-4000-8000-000000000601'::uuid
  );

  IF result_row.storage_path IS DISTINCT FROM 'private/test/public-image.webp'
     OR result_row.mime_type IS DISTINCT FROM 'image/webp'
     OR result_row.file_size_bytes IS DISTINCT FROM 15728640 THEN
    RAISE EXCEPTION 'Eligible image at the exact 15 MiB ceiling was not resolved correctly.';
  END IF;

  IF EXISTS (
    SELECT 1 FROM app_api.resolve_public_listing_image(
      'LU-99201',
      '00000000-0000-4000-8000-000000000602'::uuid
    )
  ) THEN
    RAISE EXCEPTION 'Private image was resolved.';
  END IF;

  IF EXISTS (
    SELECT 1 FROM app_api.resolve_public_listing_image(
      'LU-99201',
      '00000000-0000-4000-8000-000000000603'::uuid
    )
  ) THEN
    RAISE EXCEPTION 'Payment proof was resolved.';
  END IF;

  IF EXISTS (
    SELECT 1 FROM app_api.resolve_public_listing_image(
      'LU-99202',
      '00000000-0000-4000-8000-000000000605'::uuid
    )
  ) THEN
    RAISE EXCEPTION 'An image from an expired publication period was resolved.';
  END IF;

  IF EXISTS (
    SELECT 1 FROM app_api.resolve_public_listing_image(
      'LU-99201',
      '00000000-0000-4000-8000-000000000606'::uuid
    )
  ) THEN
    RAISE EXCEPTION 'An image one byte above the 15 MiB ceiling was resolved.';
  END IF;


  IF EXISTS (
    SELECT 1 FROM app_api.resolve_public_listing_image(
      'LU-99999',
      gen_random_uuid()
    )
  ) THEN
    RAISE EXCEPTION 'An unknown listing/image pair unexpectedly resolved.';
  END IF;

  BEGIN
    PERFORM 1 FROM public.attachments;
    RAISE EXCEPTION 'Public application role unexpectedly selected attachments directly.';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;
END;
$authorization$;

RESET ROLE;

-- Isolate the cross-listing check by making the other listing eligible.
-- This test-only fixture transition bypasses the production period guard,
-- matching the not-yet-started-period case below.
SET LOCAL session_replication_role = replica;
UPDATE public.listing_periods
SET starts_at = statement_timestamp() - interval '1 day',
    ends_at = statement_timestamp() + interval '30 days'
WHERE listing_id = '00000000-0000-4000-8000-000000000502';
SET LOCAL session_replication_role = origin;

SET LOCAL ROLE riwaq_app_public;
DO $cross_listing$
BEGIN
  IF EXISTS (
    SELECT 1 FROM app_api.resolve_public_listing_image(
      'LU-99201',
      '00000000-0000-4000-8000-000000000604'::uuid
    )
  ) THEN
    RAISE EXCEPTION 'An image belonging to another eligible listing was resolved.';
  END IF;
END;
$cross_listing$;
RESET ROLE;

SET LOCAL session_replication_role = replica;
UPDATE public.listing_periods
SET starts_at = statement_timestamp() - interval '60 days',
    ends_at = statement_timestamp() - interval '1 day'
WHERE listing_id = '00000000-0000-4000-8000-000000000502';
SET LOCAL session_replication_role = origin;

-- A paused listing with a paused period must not resolve images.
SET LOCAL session_replication_role = replica;
UPDATE public.listing_periods
SET period_status = 'paused',
    paused_at = statement_timestamp(),
    remaining_seconds = 2592000
WHERE listing_id = '00000000-0000-4000-8000-000000000501';
SET LOCAL session_replication_role = origin;

UPDATE public.listings
SET listing_status = 'paused'
WHERE id = '00000000-0000-4000-8000-000000000501';

SET LOCAL ROLE riwaq_app_public;
DO $unpublished_listing$
BEGIN
  IF EXISTS (
    SELECT 1 FROM app_api.resolve_public_listing_image(
      'LU-99201',
      '00000000-0000-4000-8000-000000000601'::uuid
    )
  ) THEN
    RAISE EXCEPTION 'An unpublished listing image was resolved.';
  END IF;
END;
$unpublished_listing$;
RESET ROLE;

SET LOCAL session_replication_role = replica;
UPDATE public.listing_periods
SET period_status = 'active',
    paused_at = NULL,
    remaining_seconds = NULL
WHERE listing_id = '00000000-0000-4000-8000-000000000501';
SET LOCAL session_replication_role = origin;

UPDATE public.listings
SET listing_status = 'published'
WHERE id = '00000000-0000-4000-8000-000000000501';

-- The resolver must reject a publication period that has not started and
-- must remain aligned with section/group visibility changes.
SET LOCAL session_replication_role = replica;
UPDATE public.listing_periods
SET starts_at = statement_timestamp() + interval '1 day',
    ends_at = statement_timestamp() + interval '2 days'
WHERE listing_id = '00000000-0000-4000-8000-000000000501';

SET LOCAL ROLE riwaq_app_public;
DO $visibility$
BEGIN
  IF EXISTS (
    SELECT 1 FROM app_api.resolve_public_listing_image(
      'LU-99201',
      '00000000-0000-4000-8000-000000000601'::uuid
    )
  ) THEN
    RAISE EXCEPTION 'An image for a not-yet-started publication was resolved.';
  END IF;
END;
$visibility$;
RESET ROLE;

UPDATE public.listing_periods
SET starts_at = statement_timestamp() - interval '1 day',
    ends_at = statement_timestamp() + interval '30 days'
WHERE listing_id = '00000000-0000-4000-8000-000000000501';

UPDATE public.categories
SET is_visible = FALSE
WHERE slug = 'urban-land';

SET LOCAL ROLE riwaq_app_public;
DO $hidden_section$
BEGIN
  IF EXISTS (
    SELECT 1 FROM app_api.resolve_public_listing_image(
      'LU-99201',
      '00000000-0000-4000-8000-000000000601'::uuid
    )
  ) THEN
    RAISE EXCEPTION 'An image in a hidden section was resolved.';
  END IF;
END;
$hidden_section$;
RESET ROLE;

UPDATE public.categories
SET is_visible = TRUE
WHERE slug = 'urban-land';

UPDATE public.categories
SET is_active = FALSE
WHERE slug = 'urban-land';

SET LOCAL ROLE riwaq_app_public;
DO $inactive_section$
BEGIN
  IF EXISTS (
    SELECT 1 FROM app_api.resolve_public_listing_image(
      'LU-99201',
      '00000000-0000-4000-8000-000000000601'::uuid
    )
  ) THEN
    RAISE EXCEPTION 'An image in an inactive section was resolved.';
  END IF;
END;
$inactive_section$;
RESET ROLE;

UPDATE public.categories
SET is_active = TRUE
WHERE slug = 'urban-land';

UPDATE public.categories
SET is_active = FALSE
WHERE slug = 'lands-for-sale';

SET LOCAL ROLE riwaq_app_public;
DO $hidden_group$
BEGIN
  IF EXISTS (
    SELECT 1 FROM app_api.resolve_public_listing_image(
      'LU-99201',
      '00000000-0000-4000-8000-000000000601'::uuid
    )
  ) THEN
    RAISE EXCEPTION 'An image in an inactive parent group was resolved.';
  END IF;
END;
$hidden_group$;
RESET ROLE;

UPDATE public.categories
SET is_active = TRUE
WHERE slug = 'lands-for-sale';

UPDATE public.categories
SET is_visible = FALSE
WHERE slug = 'lands-for-sale';

SET LOCAL ROLE riwaq_app_public;
DO $hidden_parent_group$
BEGIN
  IF EXISTS (
    SELECT 1 FROM app_api.resolve_public_listing_image(
      'LU-99201',
      '00000000-0000-4000-8000-000000000601'::uuid
    )
  ) THEN
    RAISE EXCEPTION 'An image in a hidden parent group was resolved.';
  END IF;
END;
$hidden_parent_group$;
RESET ROLE;

ROLLBACK;
