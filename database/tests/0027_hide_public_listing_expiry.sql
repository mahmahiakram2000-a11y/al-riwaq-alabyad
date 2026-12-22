-- Verify expiry timestamps are absent from public listing list/detail APIs.
DO $$
DECLARE
  page_result TEXT;
  detail_result TEXT;
  page_definition TEXT;
BEGIN
  page_result := lower(pg_get_function_result(
    'app_api.public_listing_page(character varying,character varying,character varying,integer,integer)'::regprocedure
  ));
  detail_result := lower(pg_get_function_result(
    'app_api.public_listing_detail(character varying)'::regprocedure
  ));
  page_definition := lower(pg_get_functiondef(
    'app_api.public_listing_page(character varying,character varying,character varying,integer,integer)'::regprocedure
  ));

  IF position('expires_at' IN page_result) > 0
     OR position('expires_at' IN detail_result) > 0 THEN
    RAISE EXCEPTION 'A public listing function still exposes expires_at.';
  END IF;

  IF position('l.first_published_at asc nulls last' IN page_definition) = 0
     OR position('l.listing_number asc' IN page_definition) = 0
     OR position('l.last_published_at desc' IN page_definition) > 0 THEN
    RAISE EXCEPTION 'The public page function lost permanent oldest-first ordering.';
  END IF;

  IF NOT has_function_privilege(
      'riwaq_app_public',
      'app_api.public_listing_page(character varying,character varying,character varying,integer,integer)',
      'EXECUTE'
    )
    OR NOT has_function_privilege(
      'riwaq_app_public',
      'app_api.public_listing_detail(character varying)',
      'EXECUTE'
    ) THEN
    RAISE EXCEPTION 'Public application role lost listing read function access.';
  END IF;

  IF has_function_privilege(
      'PUBLIC',
      'app_api.public_listing_page(character varying,character varying,character varying,integer,integer)',
      'EXECUTE'
    ) OR has_function_privilege(
      'PUBLIC',
      'app_api.public_listing_detail(character varying)',
      'EXECUTE'
    ) THEN
    RAISE EXCEPTION 'PUBLIC must not execute public listing read functions directly.';
  END IF;
END;
$$;
