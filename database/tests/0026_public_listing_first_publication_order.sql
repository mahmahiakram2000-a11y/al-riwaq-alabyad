-- Verify permanent oldest-first ordering in the public listing page function.
DO $$
DECLARE
  definition TEXT;
BEGIN
  definition := lower(pg_get_functiondef(
    'app_api.public_listing_page(character varying,character varying,character varying,integer,integer)'::regprocedure
  ));

  IF position('order by' IN definition) = 0
     OR position('l.first_published_at asc nulls last' IN definition) = 0
     OR position('l.listing_number asc' IN definition) = 0 THEN
    RAISE EXCEPTION 'Public listing page does not use permanent oldest-first ordering.';
  END IF;

  IF position('l.last_published_at desc' IN definition) > 0 THEN
    RAISE EXCEPTION 'Public listing page still sorts by renewal timestamp.';
  END IF;

  IF position('p_category_slug' IN definition) = 0
     OR position('p_wilaya_code' IN definition) = 0
     OR position('p_commune_code' IN definition) = 0
     OR position('p_limit' IN definition) = 0
     OR position('p_offset' IN definition) = 0 THEN
    RAISE EXCEPTION 'Ordering migration unexpectedly removed filtering or pagination parameters.';
  END IF;
END;
$$;
