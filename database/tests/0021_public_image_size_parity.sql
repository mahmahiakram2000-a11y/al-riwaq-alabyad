-- 0021 public image catalogue/resolver size-parity tests.
-- Run after migrations 0001-0021. Synthetic fixtures are rolled back.

BEGIN;
SET LOCAL session_replication_role = replica;

DO $fixture$
DECLARE
  applicant_id UUID := '00000000-0000-4000-8000-000000000701';
  request_id UUID := '00000000-0000-4000-8000-000000000702';
  order_id UUID := '00000000-0000-4000-8000-000000000703';
  listing_id UUID := '00000000-0000-4000-8000-000000000704';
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
    RAISE EXCEPTION 'Required urban-land fixture category is missing.';
  END IF;

  INSERT INTO public.applicants (id, full_name, phone_number)
  VALUES (applicant_id, 'Image Size Parity Fixture', '+213000000070');

  INSERT INTO public.requests (
    id, applicant_id, category_id,
    applicant_name_snapshot, applicant_phone_snapshot, applicant_role,
    group_name_snapshot, category_name_snapshot, category_code_snapshot,
    request_status
  )
  VALUES (
    request_id, applicant_id, category_id,
    'Image Size Parity Fixture', '+213000000070', 'owner',
    group_name, category_name, 'LU', 'approved'
  );

  INSERT INTO public.payment_orders (
    id, request_id, duration_months, base_amount_dzd,
    discount_amount_dzd, total_amount_dzd, payment_status
  )
  VALUES (order_id, request_id, 6, 10000, 0, 10000, 'paid');

  INSERT INTO public.listings (
    id, request_id, category_id, listing_number,
    group_name_snapshot, category_name_snapshot, category_code_snapshot,
    title, description, listing_data, schema_version, listing_status,
    first_published_at, last_published_at, expires_at
  )
  VALUES (
    listing_id, request_id, category_id, 'LU-99301',
    group_name, category_name, 'LU',
    'Image size parity fixture', 'Synthetic test listing.',
    '{}'::jsonb, 1, 'published',
    statement_timestamp() - interval '1 day',
    statement_timestamp() - interval '1 day',
    statement_timestamp() + interval '30 days'
  );

  INSERT INTO public.listing_periods (
    id, listing_id, period_number, payment_order_id,
    starts_at, ends_at, duration_months, period_status
  )
  VALUES (
    gen_random_uuid(), listing_id, 1, order_id,
    statement_timestamp() - interval '1 day',
    statement_timestamp() + interval '30 days',
    6, 'active'
  );

  INSERT INTO public.attachments (
    id, listing_id, payment_id, attachment_type, visibility, file_name,
    storage_path, mime_type, file_size_bytes, is_primary, sort_order
  )
  VALUES
    ('00000000-0000-4000-8000-000000000711', listing_id, NULL, 'listing_image', 'public',
     'small.webp', 'private/test/small.webp', 'image/webp', 1024, TRUE, 0),
    ('00000000-0000-4000-8000-000000000712', listing_id, NULL, 'listing_image', 'public',
     'ceiling.webp', 'private/test/ceiling.webp', 'image/webp', 15728640, FALSE, 1),
    ('00000000-0000-4000-8000-000000000713', listing_id, NULL, 'listing_image', 'public',
     'empty.webp', 'private/test/empty.webp', 'image/webp', 0, FALSE, 2),
    ('00000000-0000-4000-8000-000000000714', listing_id, NULL, 'listing_image', 'public',
     'oversize.webp', 'private/test/oversize.webp', 'image/webp', 15728641, FALSE, 3);
END;
$fixture$;

SET LOCAL session_replication_role = origin;

DO $schema$
DECLARE
  function_oid OID := to_regprocedure('app_api.public_listing_images(character varying)');
  function_definition TEXT;
BEGIN
  IF function_oid IS NULL THEN
    RAISE EXCEPTION 'Public image catalogue function is missing.';
  END IF;

  SELECT pg_get_functiondef(function_oid) INTO function_definition;

  IF pg_get_userbyid((SELECT proowner FROM pg_proc WHERE oid = function_oid))
       <> 'riwaq_public_api_owner'
     OR NOT (SELECT prosecdef FROM pg_proc WHERE oid = function_oid)
     OR NOT EXISTS (
       SELECT 1 FROM pg_proc
       WHERE oid = function_oid
         AND 'search_path=pg_catalog, public, app_api, pg_temp' = ANY(proconfig)
     ) THEN
    RAISE EXCEPTION 'Public image catalogue owner or SECURITY DEFINER configuration is unsafe.';
  END IF;

  IF position('a.file_size_bytes > 0' IN function_definition) = 0
     OR position('a.file_size_bytes <= 15728640' IN function_definition) = 0 THEN
    RAISE EXCEPTION 'Public image catalogue does not enforce the resolver size bounds.';
  END IF;

  IF has_schema_privilege('riwaq_public_api_owner', 'app_api', 'CREATE') THEN
    RAISE EXCEPTION 'Public API owner retained temporary CREATE on app_api.';
  END IF;

  IF EXISTS (
       SELECT 1
       FROM pg_proc p
       CROSS JOIN LATERAL aclexplode(COALESCE(p.proacl, acldefault('f', p.proowner))) acl
       WHERE p.oid = function_oid
         AND acl.grantee = 0
         AND acl.privilege_type = 'EXECUTE'
     )
     OR NOT has_function_privilege('riwaq_app_public', function_oid, 'EXECUTE')
     OR NOT has_function_privilege('riwaq_app_admin', function_oid, 'EXECUTE') THEN
    RAISE EXCEPTION 'Public image catalogue execution grants changed unexpectedly.';
  END IF;
END;
$schema$;

SET LOCAL ROLE riwaq_app_public;
DO $behavior$
DECLARE
  returned_count INTEGER;
  returned_sizes BIGINT[];
BEGIN
  SELECT count(*), array_agg(file_size_bytes ORDER BY file_size_bytes)
    INTO returned_count, returned_sizes
  FROM app_api.public_listing_images('LU-99301');

  IF returned_count <> 2
     OR returned_sizes IS DISTINCT FROM ARRAY[1024::BIGINT, 15728640::BIGINT] THEN
    RAISE EXCEPTION 'Image catalogue did not return exactly the positive, in-range images: count %, sizes %.',
      returned_count, returned_sizes;
  END IF;

  IF EXISTS (
    SELECT 1
    FROM app_api.public_listing_images('LU-99301')
    WHERE file_size_bytes <= 0 OR file_size_bytes > 15728640
  ) THEN
    RAISE EXCEPTION 'Image catalogue returned a file that the resolver would reject by size.';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM app_api.resolve_public_listing_image(
      'LU-99301', '00000000-0000-4000-8000-000000000711'::uuid
    )
  ) OR NOT EXISTS (
    SELECT 1 FROM app_api.resolve_public_listing_image(
      'LU-99301', '00000000-0000-4000-8000-000000000712'::uuid
    )
  ) THEN
    RAISE EXCEPTION 'The resolver rejected a valid image that the public catalogue accepts.';
  END IF;

  IF EXISTS (
    SELECT 1 FROM app_api.resolve_public_listing_image(
      'LU-99301', '00000000-0000-4000-8000-000000000713'::uuid
    )
  ) OR EXISTS (
    SELECT 1 FROM app_api.resolve_public_listing_image(
      'LU-99301', '00000000-0000-4000-8000-000000000714'::uuid
    )
  ) THEN
    RAISE EXCEPTION 'The resolver accepted an empty or oversized image excluded by the public catalogue.';
  END IF;
END;
$behavior$;
RESET ROLE;

ROLLBACK;
