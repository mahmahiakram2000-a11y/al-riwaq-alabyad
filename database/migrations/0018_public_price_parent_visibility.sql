-- Al-Riwaq Al-Abyad
-- 0018: ensure public prices respect parent-group visibility.
-- This corrective migration preserves group-level prices while hiding prices
-- for a section whenever its parent group is inactive or hidden.

BEGIN;

-- The routine is owned by the dedicated NOLOGIN public API owner. Temporarily
-- allow that owner to replace its routine, then restore the locked schema.
GRANT CREATE ON SCHEMA app_api TO riwaq_public_api_owner;
SET LOCAL ROLE riwaq_public_api_owner;

CREATE OR REPLACE FUNCTION app_api.public_current_prices()
RETURNS TABLE (
  category_slug VARCHAR(180), duration_months INTEGER,
  base_amount_dzd BIGINT, effective_from TIMESTAMPTZ
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, app_api, pg_temp
AS $function$
  SELECT DISTINCT ON (c.slug, ps.duration_months)
         c.slug, ps.duration_months, ps.base_amount_dzd, ps.effective_from
  FROM public.price_settings ps
  JOIN public.categories c ON c.id = ps.category_id
  LEFT JOIN public.categories parent ON parent.id = c.parent_id
  WHERE ps.effective_from <= statement_timestamp()
    AND c.is_active = TRUE
    AND c.is_visible = TRUE
    AND (
      c.type = 'group'
      OR (
        c.type = 'section'
        AND parent.type = 'group'
        AND parent.is_active = TRUE
        AND parent.is_visible = TRUE
      )
    )
  ORDER BY c.slug, ps.duration_months, ps.effective_from DESC;
$function$;

RESET ROLE;
REVOKE CREATE ON SCHEMA app_api FROM riwaq_public_api_owner;

COMMENT ON FUNCTION app_api.public_current_prices() IS
  'Returns current prices only for active visible categories; section prices are hidden whenever their parent group is inactive or hidden, while group-level prices remain supported.';

COMMIT;
