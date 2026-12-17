-- Al-Riwaq Al-Abyad
-- 0017: deny-by-default application API boundary.
-- Application roles receive EXECUTE on narrowly scoped SECURITY DEFINER read APIs;
-- they never receive direct table, sequence, or worker privileges.

BEGIN;

DO $migration$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_roles
    WHERE rolname IN ('riwaq_public_api_owner', 'riwaq_admin_api_owner')
  ) THEN
    RAISE EXCEPTION 'An application API function-owner role already exists; inspect it before applying migration 0017.';
  END IF;
END;
$migration$;

CREATE ROLE riwaq_public_api_owner
  NOLOGIN NOINHERIT NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;
CREATE ROLE riwaq_admin_api_owner
  NOLOGIN NOINHERIT NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;

CREATE SCHEMA app_api AUTHORIZATION CURRENT_USER;
REVOKE ALL ON SCHEMA app_api FROM PUBLIC;
GRANT USAGE ON SCHEMA app_api TO riwaq_app_public, riwaq_app_admin;
GRANT USAGE, CREATE ON SCHEMA app_api TO riwaq_public_api_owner, riwaq_admin_api_owner;
GRANT USAGE ON SCHEMA public TO riwaq_public_api_owner, riwaq_admin_api_owner;

-- Function owners are isolated from each other and from the completion worker.
GRANT SELECT ON TABLE
  public.categories,
  public.listings,
  public.listing_periods,
  public.attachments,
  public.price_settings,
  public.price_promotions,
  public.publication_duration_options
TO riwaq_public_api_owner;

GRANT SELECT ON TABLE
  public.admin_users,
  public.admin_roles,
  public.admin_permissions,
  public.admin_user_roles,
  public.admin_role_permissions,
  public.requests,
  public.request_details,
  public.payments,
  public.payment_orders,
  public.attachments,
  public.listings
TO riwaq_admin_api_owner;
GRANT EXECUTE ON FUNCTION public.current_admin_user_id() TO riwaq_admin_api_owner;
GRANT EXECUTE ON FUNCTION public.require_admin_permission(character varying) TO riwaq_admin_api_owner;
GRANT EXECUTE ON FUNCTION public.admin_has_permission(uuid, character varying) TO riwaq_admin_api_owner;

ALTER DEFAULT PRIVILEGES FOR ROLE riwaq_public_api_owner IN SCHEMA app_api
  REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;
ALTER DEFAULT PRIVILEGES FOR ROLE riwaq_admin_api_owner IN SCHEMA app_api
  REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;

-- ---------------------------------------------------------------------------
-- Public, read-only API
-- ---------------------------------------------------------------------------

CREATE FUNCTION app_api.public_get_categories()
RETURNS JSONB
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, app_api
AS $function$
  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'id', g.id,
        'name', g.name,
        'slug', g.slug,
        'description', g.description,
        'sort_order', g.sort_order,
        'sections', (
          SELECT COALESCE(
            jsonb_agg(
              jsonb_build_object(
                'id', s.id,
                'name', s.name,
                'slug', s.slug,
                'code', s.code,
                'description', s.description,
                'sort_order', s.sort_order
              )
              ORDER BY s.sort_order, s.name
            ),
            '[]'::jsonb
          )
          FROM public.categories s
          WHERE s.parent_id = g.id
            AND s.type = 'section'
            AND s.is_active = TRUE
            AND s.is_visible = TRUE
        )
      )
      ORDER BY g.sort_order, g.name
    ),
    '[]'::jsonb
  )
  FROM public.categories g
  WHERE g.type = 'group'
    AND g.is_active = TRUE
    AND g.is_visible = TRUE;
$function$;

CREATE FUNCTION app_api.public_get_listings(
  p_category_slug TEXT DEFAULT NULL,
  p_limit INTEGER DEFAULT 20,
  p_offset INTEGER DEFAULT 0
)
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, app_api
AS $function$
DECLARE
  result JSONB;
BEGIN
  IF p_limit IS NULL OR p_limit < 1 OR p_limit > 100
     OR p_offset IS NULL OR p_offset < 0 THEN
    RAISE EXCEPTION 'Invalid public listing pagination.';
  END IF;

  SELECT COALESCE(
    jsonb_agg(to_jsonb(page_row) ORDER BY page_row.last_published_at DESC, page_row.listing_number),
    '[]'::jsonb
  )
  INTO result
  FROM (
    SELECT
      l.id,
      l.listing_number,
      l.group_name_snapshot,
      l.category_name_snapshot,
      l.category_code_snapshot,
      l.title,
      l.description,
      l.first_published_at,
      l.last_published_at,
      l.expires_at,
      c.slug AS category_slug,
      c.name AS category_name
    FROM public.listings l
    JOIN public.categories c ON c.id = l.category_id
    JOIN public.categories g ON g.id = c.parent_id
    WHERE l.listing_status = 'published'
      AND c.is_active = TRUE AND c.is_visible = TRUE
      AND g.is_active = TRUE AND g.is_visible = TRUE
      AND (p_category_slug IS NULL OR c.slug = p_category_slug)
      AND EXISTS (
        SELECT 1
        FROM public.listing_periods lp
        WHERE lp.listing_id = l.id
          AND lp.period_status = 'active'
          AND lp.starts_at <= statement_timestamp()
          AND lp.ends_at > statement_timestamp()
      )
    ORDER BY l.last_published_at DESC NULLS LAST, l.listing_number
    LIMIT p_limit OFFSET p_offset
  ) AS page_row;

  RETURN result;
END;
$function$;

CREATE FUNCTION app_api.public_get_listing(p_listing_number VARCHAR)
RETURNS JSONB
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, app_api
AS $function$
  SELECT jsonb_build_object(
    'listing', to_jsonb(l) - 'request_id' - 'created_at' - 'updated_at' - 'listing_data',
    'category', jsonb_build_object(
      'slug', c.slug,
      'name', c.name,
      'group_name', g.name
    ),
    'images', COALESCE((
      SELECT jsonb_agg(
        jsonb_build_object(
          'id', a.id,
          'file_name', a.file_name,
          'storage_path', a.storage_path,
          'mime_type', a.mime_type,
          'is_primary', a.is_primary,
          'sort_order', a.sort_order
        )
        ORDER BY a.is_primary DESC, a.sort_order, a.uploaded_at
      )
      FROM public.attachments a
      WHERE a.listing_id = l.id
        AND a.attachment_type = 'listing_image'
        AND a.visibility = 'public'
    ), '[]'::jsonb)
  )
  FROM public.listings l
  JOIN public.categories c ON c.id = l.category_id
  JOIN public.categories g ON g.id = c.parent_id
  WHERE l.listing_number = p_listing_number
    AND l.listing_status = 'published'
    AND c.is_active = TRUE AND c.is_visible = TRUE
    AND g.is_active = TRUE AND g.is_visible = TRUE
    AND EXISTS (
      SELECT 1
      FROM public.listing_periods lp
      WHERE lp.listing_id = l.id
        AND lp.period_status = 'active'
        AND lp.starts_at <= statement_timestamp()
        AND lp.ends_at > statement_timestamp()
    );
$function$;

CREATE FUNCTION app_api.public_get_publication_options()
RETURNS JSONB
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, app_api
AS $function$
  SELECT jsonb_build_object(
    'durations', COALESCE((
      SELECT jsonb_agg(
        jsonb_build_object(
          'duration_months', duration_months,
          'display_label', display_label,
          'sort_order', sort_order
        ) ORDER BY sort_order
      )
      FROM public.publication_duration_options
      WHERE is_enabled = TRUE
    ), '[]'::jsonb),
    'prices', COALESCE((
      SELECT jsonb_agg(
        jsonb_build_object(
          'category_id', category_id,
          'duration_months', duration_months,
          'base_amount_dzd', base_amount_dzd,
          'effective_from', effective_from
        ) ORDER BY category_id, duration_months, effective_from DESC
      )
      FROM public.price_settings
      WHERE effective_from <= statement_timestamp()
    ), '[]'::jsonb)
  );
$function$;

ALTER FUNCTION app_api.public_get_categories() OWNER TO riwaq_public_api_owner;
ALTER FUNCTION app_api.public_get_listings(TEXT, INTEGER, INTEGER) OWNER TO riwaq_public_api_owner;
ALTER FUNCTION app_api.public_get_listing(VARCHAR) OWNER TO riwaq_public_api_owner;
ALTER FUNCTION app_api.public_get_publication_options() OWNER TO riwaq_public_api_owner;

GRANT EXECUTE ON FUNCTION app_api.public_get_categories() TO riwaq_app_public;
GRANT EXECUTE ON FUNCTION app_api.public_get_listings(TEXT, INTEGER, INTEGER) TO riwaq_app_public;
GRANT EXECUTE ON FUNCTION app_api.public_get_listing(VARCHAR) TO riwaq_app_public;
GRANT EXECUTE ON FUNCTION app_api.public_get_publication_options() TO riwaq_app_public;

-- ---------------------------------------------------------------------------
-- Administrative, read-only API. Mutating operations are deliberately
-- introduced as separately audited functions in a later migration.
-- ---------------------------------------------------------------------------

CREATE FUNCTION app_api.admin_get_dashboard_summary()
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, app_api
AS $function$
DECLARE
  actor_id UUID;
BEGIN
  actor_id := public.require_admin_permission('dashboard.view');

  RETURN jsonb_build_object(
    'requests_new', (SELECT count(*) FROM public.requests WHERE request_status = 'new'),
    'requests_under_review', (SELECT count(*) FROM public.requests WHERE request_status = 'under_review'),
    'payments_awaiting_verification', (SELECT count(*) FROM public.payments WHERE payment_status = 'awaiting_verification'),
    'published_listings', (SELECT count(*) FROM public.listings WHERE listing_status = 'published'),
    'active_admin_id', actor_id
  );
END;
$function$;

CREATE FUNCTION app_api.admin_list_requests(
  p_status VARCHAR DEFAULT NULL,
  p_limit INTEGER DEFAULT 50,
  p_offset INTEGER DEFAULT 0
)
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, app_api
AS $function$
DECLARE
  result JSONB;
BEGIN
  PERFORM public.require_admin_permission('requests.view');
  IF p_limit IS NULL OR p_limit < 1 OR p_limit > 200
     OR p_offset IS NULL OR p_offset < 0 THEN
    RAISE EXCEPTION 'Invalid administrative request pagination.';
  END IF;

  SELECT COALESCE(jsonb_agg(to_jsonb(row_data) ORDER BY row_data.submitted_at DESC), '[]'::jsonb)
  INTO result
  FROM (
    SELECT
      r.id, r.request_number, r.request_status, r.submitted_at,
      r.applicant_name_snapshot, r.applicant_phone_snapshot, r.applicant_role,
      r.group_name_snapshot, r.category_name_snapshot, r.category_code_snapshot,
      r.admin_notes, r.reviewed_at, r.reviewed_by,
      d.schema_version, d.details
    FROM public.requests r
    LEFT JOIN public.request_details d ON d.request_id = r.id
    WHERE p_status IS NULL OR r.request_status = p_status
    ORDER BY r.submitted_at DESC
    LIMIT p_limit OFFSET p_offset
  ) AS row_data;
  RETURN result;
END;
$function$;

CREATE FUNCTION app_api.admin_get_payment_review(p_payment_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, app_api
AS $function$
  SELECT CASE
    WHEN public.require_admin_permission('payments.view') IS NOT NULL THEN
      jsonb_build_object(
        'payment', to_jsonb(p),
        'payment_order', to_jsonb(po),
        'request', CASE WHEN r.id IS NULL THEN NULL ELSE jsonb_build_object(
          'id', r.id,
          'request_number', r.request_number,
          'applicant_name', r.applicant_name_snapshot,
          'applicant_phone', r.applicant_phone_snapshot
        ) END,
        'proofs', COALESCE((
          SELECT jsonb_agg(to_jsonb(a) ORDER BY a.uploaded_at)
          FROM public.attachments a
          WHERE a.payment_id = p.id
            AND a.attachment_type = 'payment_proof'
            AND a.visibility = 'private'
        ), '[]'::jsonb)
      )
    ELSE NULL
  END
  FROM public.payments p
  JOIN public.payment_orders po ON po.id = p.payment_order_id
  LEFT JOIN public.requests r ON r.id = po.request_id
  WHERE p.id = p_payment_id;
$function$;

ALTER FUNCTION app_api.admin_get_dashboard_summary() OWNER TO riwaq_admin_api_owner;
ALTER FUNCTION app_api.admin_list_requests(VARCHAR, INTEGER, INTEGER) OWNER TO riwaq_admin_api_owner;
ALTER FUNCTION app_api.admin_get_payment_review(UUID) OWNER TO riwaq_admin_api_owner;

GRANT EXECUTE ON FUNCTION app_api.admin_get_dashboard_summary() TO riwaq_app_admin;
GRANT EXECUTE ON FUNCTION app_api.admin_list_requests(VARCHAR, INTEGER, INTEGER) TO riwaq_app_admin;
GRANT EXECUTE ON FUNCTION app_api.admin_get_payment_review(UUID) TO riwaq_app_admin;

-- No implicit or future PUBLIC execution in the API schema.
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA app_api FROM PUBLIC;
GRANT USAGE ON SCHEMA app_api TO riwaq_app_public, riwaq_app_admin;

COMMENT ON SCHEMA app_api IS
  'Narrow SECURITY DEFINER application API. Application connection roles receive EXECUTE on explicitly approved functions only.';
COMMENT ON ROLE riwaq_public_api_owner IS
  'NOLOGIN owner of public read-only API functions; has SELECT only on public-display source tables.';
COMMENT ON ROLE riwaq_admin_api_owner IS
  'NOLOGIN owner of administrative read-only API functions; has SELECT only and requires application admin permissions.';
COMMENT ON FUNCTION app_api.public_get_listing(VARCHAR) IS
  'Returns public listing metadata and approved public images only; raw listing_data is withheld until its field-level public whitelist is defined.';
COMMENT ON FUNCTION app_api.admin_get_payment_review(UUID) IS
  'Returns private transfer proof metadata only after the authenticated admin context passes payments.view.';

COMMIT;
