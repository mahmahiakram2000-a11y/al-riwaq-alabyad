-- Al-Riwaq Al-Abyad
-- 0017: application API boundaries and least-privilege function execution.
-- This migration exposes curated public reads and narrowly scoped admin reads
-- and status transitions. It creates no LOGIN users and does not connect the app.

BEGIN;

DO $roles$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'riwaq_public_api_owner') THEN
    CREATE ROLE riwaq_public_api_owner;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'riwaq_admin_api_owner') THEN
    CREATE ROLE riwaq_admin_api_owner;
  END IF;
END;
$roles$;

ALTER ROLE riwaq_public_api_owner
  NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOREPLICATION NOBYPASSRLS;
ALTER ROLE riwaq_admin_api_owner
  NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOREPLICATION NOBYPASSRLS;

CREATE SCHEMA IF NOT EXISTS app_api;
REVOKE ALL ON SCHEMA app_api FROM PUBLIC;
GRANT USAGE ON SCHEMA app_api TO riwaq_app_public, riwaq_app_admin;
GRANT USAGE ON SCHEMA public TO riwaq_public_api_owner, riwaq_admin_api_owner;
GRANT USAGE, CREATE ON SCHEMA app_api TO riwaq_public_api_owner, riwaq_admin_api_owner;

-- The public API owner can read only the source columns needed to construct
-- the public catalogue. Payment proofs and applicant/request tables are absent.
GRANT SELECT ON public.categories, public.listings,
  public.price_settings, public.price_promotions,
  public.publication_duration_options
TO riwaq_public_api_owner;

GRANT SELECT (
  listing_id, attachment_type, visibility, file_name, storage_path,
  mime_type, file_size_bytes, is_primary, sort_order, uploaded_at
) ON public.attachments TO riwaq_public_api_owner;

-- The administrative API owner can read the review, financial, listing,
-- configuration, and audit records. It receives no direct access through the
-- application role: only the SECURITY DEFINER routines below are executable.
GRANT SELECT ON
  public.categories, public.applicants, public.requests,
  public.request_details, public.request_revisions,
  public.payment_orders, public.payments, public.attachments,
  public.listings, public.listing_periods, public.listing_period_events,
  public.admin_users, public.admin_roles, public.admin_permissions,
  public.admin_user_roles, public.admin_role_permissions,
  public.status_history, public.site_settings, public.price_settings,
  public.price_promotions, public.publication_duration_options,
  public.configuration_history
TO riwaq_admin_api_owner;

GRANT INSERT ON public.status_history TO riwaq_admin_api_owner;
GRANT UPDATE (
  request_status, reviewed_at, reviewed_by, admin_notes, updated_at
) ON public.requests TO riwaq_admin_api_owner;
GRANT UPDATE (listing_status, updated_at)
  ON public.listings TO riwaq_admin_api_owner;

-- Existing administrative authorization helpers are deliberately called
-- from the administrative SECURITY DEFINER routines, never by public callers.
GRANT EXECUTE ON FUNCTION public.current_admin_user_id(),
  public.admin_has_permission(UUID, VARCHAR),
  public.require_admin_permission(VARCHAR)
TO riwaq_admin_api_owner;

-- PUBLIC has no default execute rights on functions created by either owner.
ALTER DEFAULT PRIVILEGES FOR ROLE riwaq_public_api_owner
  IN SCHEMA app_api REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;
ALTER DEFAULT PRIVILEGES FOR ROLE riwaq_admin_api_owner
  IN SCHEMA app_api REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;

-- ---------------------------------------------------------------------------
-- Public read API
-- ---------------------------------------------------------------------------

CREATE FUNCTION app_api.public_categories()
RETURNS TABLE (
  id UUID, name VARCHAR(180), slug VARCHAR(180), type VARCHAR(20),
  parent_id UUID, code VARCHAR(2), description TEXT, sort_order INTEGER
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, app_api, pg_temp
AS $function$
  SELECT c.id, c.name, c.slug, c.type, c.parent_id, c.code,
         c.description, c.sort_order
  FROM public.categories c
  LEFT JOIN public.categories parent ON parent.id = c.parent_id
  WHERE c.is_active = TRUE
    AND c.is_visible = TRUE
    AND (c.type = 'group' OR (
      parent.type = 'group'
      AND parent.is_active = TRUE
      AND parent.is_visible = TRUE
    ))
  ORDER BY
    CASE WHEN c.type = 'group' THEN c.sort_order ELSE 0 END,
    c.parent_id NULLS FIRST,
    c.sort_order,
    c.name;
$function$;

CREATE FUNCTION app_api.public_listings(
  p_category_slug VARCHAR(180) DEFAULT NULL,
  p_limit INTEGER DEFAULT 20,
  p_offset INTEGER DEFAULT 0
)
RETURNS TABLE (
  id UUID, listing_number VARCHAR(20), title VARCHAR(240),
  description TEXT, listing_data JSONB, category_slug VARCHAR(180),
  category_name VARCHAR(180), group_name VARCHAR(180),
  first_published_at TIMESTAMPTZ, last_published_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, app_api, pg_temp
AS $function$
  SELECT l.id, l.listing_number, l.title, l.description, l.listing_data,
         c.slug, c.name, parent.name,
         l.first_published_at, l.last_published_at, l.expires_at
  FROM public.listings l
  JOIN public.categories c ON c.id = l.category_id
  JOIN public.categories parent ON parent.id = c.parent_id
  WHERE l.listing_status = 'published'
    AND c.type = 'section'
    AND c.is_active = TRUE AND c.is_visible = TRUE
    AND parent.is_active = TRUE AND parent.is_visible = TRUE
    AND (p_category_slug IS NULL OR c.slug = p_category_slug)
  ORDER BY l.last_published_at DESC NULLS LAST, l.created_at DESC
  LIMIT LEAST(GREATEST(COALESCE(p_limit, 20), 1), 100)
  OFFSET GREATEST(COALESCE(p_offset, 0), 0);
$function$;

CREATE FUNCTION app_api.public_listing_images(p_listing_id UUID)
RETURNS TABLE (
  file_name VARCHAR(255), storage_path TEXT, mime_type VARCHAR(100),
  file_size_bytes BIGINT, is_primary BOOLEAN, sort_order INTEGER
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, app_api, pg_temp
AS $function$
  SELECT a.file_name, a.storage_path, a.mime_type,
         a.file_size_bytes, a.is_primary, a.sort_order
  FROM public.attachments a
  JOIN public.listings l ON l.id = a.listing_id
  WHERE l.id = p_listing_id
    AND l.listing_status = 'published'
    AND a.attachment_type = 'listing_image'
    AND a.visibility = 'public'
  ORDER BY a.is_primary DESC, a.sort_order, a.uploaded_at;
$function$;

CREATE FUNCTION app_api.public_current_prices()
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
  WHERE ps.effective_from <= statement_timestamp()
    AND c.is_active = TRUE AND c.is_visible = TRUE
  ORDER BY c.slug, ps.duration_months, ps.effective_from DESC;
$function$;

CREATE FUNCTION app_api.public_duration_options()
RETURNS TABLE (duration_months INTEGER, display_label VARCHAR(80), sort_order INTEGER)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, app_api, pg_temp
AS $function$
  SELECT d.duration_months, d.display_label, d.sort_order
  FROM public.publication_duration_options d
  WHERE d.is_enabled = TRUE
  ORDER BY d.sort_order, d.duration_months;
$function$;

-- ---------------------------------------------------------------------------
-- Administrative read API
-- ---------------------------------------------------------------------------

CREATE FUNCTION app_api.admin_list_requests(
  p_request_status VARCHAR(40) DEFAULT NULL,
  p_limit INTEGER DEFAULT 50,
  p_offset INTEGER DEFAULT 0
)
RETURNS TABLE (
  id UUID, request_number VARCHAR(20), applicant_name VARCHAR(180),
  applicant_phone VARCHAR(40), applicant_role VARCHAR(30),
  group_name VARCHAR(180), category_name VARCHAR(180),
  request_status VARCHAR(40), submitted_at TIMESTAMPTZ,
  reviewed_at TIMESTAMPTZ, admin_notes TEXT
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, app_api, pg_temp
AS $function$
BEGIN
  PERFORM public.require_admin_permission('requests.view');
  RETURN QUERY
  SELECT r.id, r.request_number, r.applicant_name_snapshot,
         r.applicant_phone_snapshot, r.applicant_role,
         r.group_name_snapshot, r.category_name_snapshot,
         r.request_status, r.submitted_at, r.reviewed_at, r.admin_notes
  FROM public.requests r
  WHERE p_request_status IS NULL OR r.request_status = p_request_status
  ORDER BY r.submitted_at DESC
  LIMIT LEAST(GREATEST(COALESCE(p_limit, 50), 1), 200)
  OFFSET GREATEST(COALESCE(p_offset, 0), 0);
END;
$function$;

CREATE FUNCTION app_api.admin_request_details(p_request_id UUID)
RETURNS TABLE (
  request_id UUID, request_number VARCHAR(20), details JSONB,
  schema_version INTEGER, revisions JSONB
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, app_api, pg_temp
AS $function$
BEGIN
  PERFORM public.require_admin_permission('requests.view');
  RETURN QUERY
  SELECT r.id, r.request_number, d.details, d.schema_version,
         COALESCE((
           SELECT jsonb_agg(jsonb_build_object(
             'revision_number', rv.revision_number,
             'schema_version', rv.schema_version,
             'details_snapshot', rv.details_snapshot,
             'actor_type', rv.actor_type,
             'change_note', rv.change_note,
             'created_at', rv.created_at
           ) ORDER BY rv.revision_number DESC)
           FROM public.request_revisions rv
           WHERE rv.request_id = r.id
         ), '[]'::JSONB)
  FROM public.requests r
  LEFT JOIN public.request_details d ON d.request_id = r.id
  WHERE r.id = p_request_id;
END;
$function$;

CREATE FUNCTION app_api.admin_payment_records(p_request_id UUID)
RETURNS TABLE (
  payment_order_id UUID, payment_id UUID, duration_months INTEGER,
  total_amount_dzd BIGINT, amount_claimed_dzd BIGINT,
  verified_amount_dzd BIGINT, payment_method VARCHAR(30),
  transfer_reference VARCHAR(180), transfer_date TIMESTAMPTZ,
  payment_status VARCHAR(30), admin_notes TEXT,
  proof_storage_path TEXT, proof_file_name VARCHAR(255)
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, app_api, pg_temp
AS $function$
BEGIN
  PERFORM public.require_admin_permission('payments.view');
  RETURN QUERY
  SELECT po.id, p.id, po.duration_months, po.total_amount_dzd,
         p.amount_claimed_dzd, p.verified_amount_dzd, p.payment_method,
         p.transfer_reference, p.transfer_date, p.payment_status, p.admin_notes,
         a.storage_path, a.file_name
  FROM public.payment_orders po
  LEFT JOIN public.payments p ON p.payment_order_id = po.id
  LEFT JOIN public.attachments a
    ON a.payment_id = p.id AND a.attachment_type = 'payment_proof'
  WHERE po.request_id = p_request_id
  ORDER BY p.created_at NULLS FIRST;
END;
$function$;

-- ---------------------------------------------------------------------------
-- Narrow administrative state transitions
-- ---------------------------------------------------------------------------

CREATE FUNCTION app_api.admin_set_request_status(
  p_request_id UUID,
  p_new_status VARCHAR(40),
  p_admin_notes TEXT DEFAULT NULL,
  p_reason TEXT DEFAULT NULL
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, app_api, pg_temp
AS $function$
DECLARE
  actor_id UUID;
BEGIN
  IF p_new_status NOT IN ('new', 'under_review', 'requires_changes', 'approved', 'rejected') THEN
    RAISE EXCEPTION 'Unsupported request status.';
  END IF;

  IF p_new_status IN ('approved', 'rejected') THEN
    actor_id := public.require_admin_permission('requests.decide');
  ELSE
    actor_id := public.require_admin_permission('requests.review');
  END IF;

  PERFORM set_config('app.admin_user_id', actor_id::TEXT, TRUE);
  PERFORM set_config('app.status_change_reason', COALESCE(p_reason, ''), TRUE);

  UPDATE public.requests
  SET request_status = p_new_status,
      reviewed_at = CASE
        WHEN p_new_status IN ('approved', 'rejected') THEN clock_timestamp()
        ELSE reviewed_at
      END,
      reviewed_by = actor_id,
      admin_notes = p_admin_notes
  WHERE id = p_request_id;

  RETURN FOUND;
END;
$function$;

CREATE FUNCTION app_api.admin_set_listing_status(
  p_listing_id UUID,
  p_new_status VARCHAR(30),
  p_reason TEXT DEFAULT NULL
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, app_api, pg_temp
AS $function$
DECLARE
  actor_id UUID;
BEGIN
  IF p_new_status NOT IN ('published', 'paused', 'expired', 'sold', 'rented', 'withdrawn') THEN
    RAISE EXCEPTION 'Unsupported listing status.';
  END IF;

  actor_id := public.require_admin_permission('listings.manage');
  PERFORM set_config('app.admin_user_id', actor_id::TEXT, TRUE);
  PERFORM set_config('app.status_change_reason', COALESCE(p_reason, ''), TRUE);

  UPDATE public.listings
  SET listing_status = p_new_status
  WHERE id = p_listing_id;

  RETURN FOUND;
END;
$function$;

-- Transfer each routine to its own non-login owner. The public owner cannot
-- read applicant/payment tables; the admin owner cannot be invoked by visitors.
ALTER FUNCTION app_api.public_categories() OWNER TO riwaq_public_api_owner;
ALTER FUNCTION app_api.public_listings(VARCHAR, INTEGER, INTEGER) OWNER TO riwaq_public_api_owner;
ALTER FUNCTION app_api.public_listing_images(UUID) OWNER TO riwaq_public_api_owner;
ALTER FUNCTION app_api.public_current_prices() OWNER TO riwaq_public_api_owner;
ALTER FUNCTION app_api.public_duration_options() OWNER TO riwaq_public_api_owner;

ALTER FUNCTION app_api.admin_list_requests(VARCHAR, INTEGER, INTEGER) OWNER TO riwaq_admin_api_owner;
ALTER FUNCTION app_api.admin_request_details(UUID) OWNER TO riwaq_admin_api_owner;
ALTER FUNCTION app_api.admin_payment_records(UUID) OWNER TO riwaq_admin_api_owner;
ALTER FUNCTION app_api.admin_set_request_status(UUID, VARCHAR, TEXT, TEXT) OWNER TO riwaq_admin_api_owner;
ALTER FUNCTION app_api.admin_set_listing_status(UUID, VARCHAR, TEXT) OWNER TO riwaq_admin_api_owner;

-- Revoke all ambient function execution, then grant only the exact API surface.
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA app_api FROM PUBLIC;
GRANT EXECUTE ON FUNCTION
  app_api.public_categories(),
  app_api.public_listings(VARCHAR, INTEGER, INTEGER),
  app_api.public_listing_images(UUID),
  app_api.public_current_prices(),
  app_api.public_duration_options()
TO riwaq_app_public, riwaq_app_admin;

GRANT EXECUTE ON FUNCTION
  app_api.admin_list_requests(VARCHAR, INTEGER, INTEGER),
  app_api.admin_request_details(UUID),
  app_api.admin_payment_records(UUID),
  app_api.admin_set_request_status(UUID, VARCHAR, TEXT, TEXT),
  app_api.admin_set_listing_status(UUID, VARCHAR, TEXT)
TO riwaq_app_admin;

-- Neither API owner may become an application or worker member.
DO $membership$
DECLARE
  api_owner TEXT;
  other_role TEXT;
BEGIN
  FOREACH api_owner IN ARRAY ARRAY['riwaq_public_api_owner', 'riwaq_admin_api_owner']
  LOOP
    FOREACH other_role IN ARRAY ARRAY[
      'riwaq_app_public', 'riwaq_app_admin',
      'riwaq_period_worker', 'riwaq_worker_fn_owner'
    ]
    LOOP
      IF EXISTS (
        SELECT 1 FROM pg_auth_members m
        JOIN pg_roles granted_role ON granted_role.oid = m.roleid
        JOIN pg_roles member_role ON member_role.oid = m.member
        WHERE (granted_role.rolname = api_owner AND member_role.rolname = other_role)
           OR (granted_role.rolname = other_role AND member_role.rolname = api_owner)
      ) THEN
        RAISE EXCEPTION 'Unexpected membership between % and %.', api_owner, other_role;
      END IF;
    END LOOP;
  END LOOP;
END;
$membership$;

REVOKE CREATE ON SCHEMA app_api FROM riwaq_public_api_owner, riwaq_admin_api_owner;

COMMENT ON SCHEMA app_api IS
  'Curated SECURITY DEFINER application API. Application roles receive exact function grants only; no direct table access.';
COMMENT ON ROLE riwaq_public_api_owner IS
  'NOLOGIN owner of public read API routines; can read only public catalogue, listing, image, and price data.';
COMMENT ON ROLE riwaq_admin_api_owner IS
  'NOLOGIN owner of administrative API routines; scoped read access plus narrowly granted request/listing status updates.';
COMMENT ON FUNCTION app_api.admin_payment_records(UUID) IS
  'Administrative-only payment review endpoint. Returns private proof storage paths; never grant to public role.';
COMMENT ON FUNCTION app_api.admin_set_request_status(UUID, VARCHAR, TEXT, TEXT) IS
  'Permission-checked request state transition; audit identity and reason are transaction-local.';
COMMENT ON FUNCTION app_api.admin_set_listing_status(UUID, VARCHAR, TEXT) IS
  'Permission-checked listing state transition; audit identity and reason are transaction-local.';

COMMIT;
