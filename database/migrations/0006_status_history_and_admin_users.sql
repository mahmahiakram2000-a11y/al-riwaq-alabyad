-- Al-Riwaq Al-Abyad
-- Administrative identities, owner role, permissions, and immutable status history.
-- Apply after migrations 0001 through 0005.
-- No real administrator account, password, or live authentication provider is created here.
--
-- The trusted application backend must set app.admin_user_id transaction-locally
-- after authenticating the administrator. Database grants/RLS and the backend
-- authentication boundary must be configured before exposing write operations.

-- ---------------------------------------------------------------------------
-- 1. Administrative identities
-- ---------------------------------------------------------------------------

CREATE TABLE admin_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(254) NOT NULL,
  display_name VARCHAR(180) NOT NULL,
  auth_provider VARCHAR(40) NOT NULL DEFAULT 'pending',
  auth_subject VARCHAR(255) NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  last_login_at TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT admin_users_email_nonblank_check
    CHECK (length(btrim(email)) > 3),
  CONSTRAINT admin_users_display_name_nonblank_check
    CHECK (length(btrim(display_name)) > 0),
  CONSTRAINT admin_users_auth_provider_check
    CHECK (auth_provider IN ('pending', 'supabase', 'oidc', 'other')),
  CONSTRAINT admin_users_provider_subject_pair_check
    CHECK (
      (auth_provider = 'pending' AND auth_subject IS NULL)
      OR
      (auth_provider <> 'pending' AND auth_subject IS NOT NULL
       AND length(btrim(auth_subject)) > 0)
    )
);

CREATE UNIQUE INDEX admin_users_email_lower_unique
  ON admin_users (lower(email));

CREATE UNIQUE INDEX admin_users_auth_identity_unique
  ON admin_users (auth_provider, auth_subject)
  WHERE auth_subject IS NOT NULL;

CREATE INDEX admin_users_active_idx
  ON admin_users (is_active, created_at);

-- ---------------------------------------------------------------------------
-- 2. Roles and permissions
-- ---------------------------------------------------------------------------

CREATE TABLE admin_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  role_key VARCHAR(60) NOT NULL UNIQUE,
  role_name VARCHAR(120) NOT NULL,
  description TEXT NULL,
  is_system_role BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT admin_roles_key_format_check
    CHECK (role_key ~ '^[a-z][a-z0-9_]*$')
);

CREATE TABLE admin_permissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  permission_key VARCHAR(100) NOT NULL UNIQUE,
  permission_name VARCHAR(160) NOT NULL,
  description TEXT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT admin_permissions_key_format_check
    CHECK (permission_key ~ '^[a-z][a-z0-9_.]*$')
);

CREATE TABLE admin_user_roles (
  admin_user_id UUID NOT NULL
    REFERENCES admin_users(id) ON DELETE RESTRICT,
  admin_role_id UUID NOT NULL
    REFERENCES admin_roles(id) ON DELETE RESTRICT,
  assigned_by UUID NULL
    REFERENCES admin_users(id) ON DELETE RESTRICT,
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (admin_user_id, admin_role_id)
);

CREATE INDEX admin_user_roles_role_idx
  ON admin_user_roles (admin_role_id, admin_user_id);

CREATE TABLE admin_role_permissions (
  admin_role_id UUID NOT NULL
    REFERENCES admin_roles(id) ON DELETE RESTRICT,
  admin_permission_id UUID NOT NULL
    REFERENCES admin_permissions(id) ON DELETE RESTRICT,
  granted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (admin_role_id, admin_permission_id)
);

CREATE INDEX admin_role_permissions_permission_idx
  ON admin_role_permissions (admin_permission_id, admin_role_id);

-- One initial role is seeded. It is a role definition, not a login account.
INSERT INTO admin_roles (role_key, role_name, description, is_system_role)
VALUES (
  'owner',
  'مالك الموقع',
  'الدور الإداري الكامل المخصص لمالك الموقع في المرحلة الأولى.',
  TRUE
);

INSERT INTO admin_permissions (permission_key, permission_name, description)
VALUES
  ('dashboard.view', 'عرض لوحة الإدارة', 'الدخول إلى لوحة الإدارة وعرض ملخصها.'),
  ('requests.view', 'عرض طلبات النشر', 'الاطلاع على طلبات النشر وبياناتها الإدارية.'),
  ('requests.review', 'مراجعة الطلبات', 'مراجعة الطلبات وتسجيل الملاحظات وطلب الاستكمال.'),
  ('requests.decide', 'اتخاذ قرار الطلب', 'قبول طلب النشر أو رفضه.'),
  ('payments.view', 'عرض التحويلات', 'الاطلاع على عمليات التحويل وإثباتاتها الخاصة.'),
  ('payments.verify', 'التحقق من التحويلات', 'تأكيد المبالغ المستلمة أو رفض إثبات التحويل.'),
  ('payment_orders.manage', 'إدارة الاستحقاقات', 'إدارة الاستحقاقات المالية وحالاتها.'),
  ('listings.view', 'عرض العروض', 'الاطلاع على العروض المنشورة وسجلاتها.'),
  ('listings.manage', 'إدارة العروض', 'نشر العروض وتغيير حالاتها وإدارتها.'),
  ('categories.manage', 'إدارة التصنيفات', 'إدارة المجموعات والأقسام وإعدادات ظهورها.'),
  ('pricing.manage', 'إدارة الأسعار', 'إدارة أسعار النشر ومدده وتواريخ سريانها.'),
  ('admins.manage', 'إدارة حسابات الإدارة', 'إنشاء حسابات الإدارة وتعديل تفعيلها وأدوارها.'),
  ('audit.view', 'عرض السجل التاريخي', 'الاطلاع على سجل تغيّر الحالات والعمليات الإدارية.');

INSERT INTO admin_role_permissions (admin_role_id, admin_permission_id)
SELECT r.id, p.id
FROM admin_roles r
CROSS JOIN admin_permissions p
WHERE r.role_key = 'owner';

-- ---------------------------------------------------------------------------
-- 3. Administrative identity and permission helpers
-- ---------------------------------------------------------------------------

CREATE FUNCTION current_admin_user_id()
RETURNS UUID
LANGUAGE plpgsql
STABLE
AS $$
DECLARE
  configured_id TEXT;
BEGIN
  configured_id := NULLIF(current_setting('app.admin_user_id', TRUE), '');
  IF configured_id IS NULL THEN
    RETURN NULL;
  END IF;

  RETURN configured_id::UUID;
EXCEPTION
  WHEN invalid_text_representation THEN
    RAISE EXCEPTION 'The current administrative identity is invalid.';
END;
$$;

CREATE FUNCTION admin_has_permission(
  p_admin_user_id UUID,
  p_permission_key VARCHAR
)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM admin_users u
    JOIN admin_user_roles ur ON ur.admin_user_id = u.id
    JOIN admin_roles r ON r.id = ur.admin_role_id
    JOIN admin_role_permissions rp ON rp.admin_role_id = r.id
    JOIN admin_permissions p ON p.id = rp.admin_permission_id
    WHERE u.id = p_admin_user_id
      AND u.is_active = TRUE
      AND p.permission_key = p_permission_key
  );
$$;

CREATE FUNCTION require_admin_permission(p_permission_key VARCHAR)
RETURNS UUID
LANGUAGE plpgsql
STABLE
AS $$
DECLARE
  actor_id UUID;
BEGIN
  actor_id := current_admin_user_id();

  IF actor_id IS NULL THEN
    RAISE EXCEPTION 'An authenticated administrative identity is required.';
  END IF;

  IF NOT admin_has_permission(actor_id, p_permission_key) THEN
    RAISE EXCEPTION 'The administrative account lacks permission: %.', p_permission_key;
  END IF;

  RETURN actor_id;
END;
$$;

-- ---------------------------------------------------------------------------
-- 4. Protect the owner role and administrative account integrity
-- ---------------------------------------------------------------------------

CREATE FUNCTION protect_owner_role()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    IF OLD.role_key = 'owner' THEN
      RAISE EXCEPTION 'The system owner role cannot be deleted.';
    END IF;
    RETURN OLD;
  END IF;

  IF OLD.role_key = 'owner'
     AND (
       NEW.role_key IS DISTINCT FROM OLD.role_key
       OR NEW.is_system_role IS DISTINCT FROM TRUE
     ) THEN
    RAISE EXCEPTION 'The system owner role identity and system flag are permanent.';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER admin_roles_protect_owner
BEFORE UPDATE OR DELETE ON admin_roles
FOR EACH ROW
EXECUTE FUNCTION protect_owner_role();

CREATE FUNCTION protect_owner_assignments()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  owner_role_id UUID;
  target_user_id UUID;
  owner_count BIGINT;
BEGIN
  SELECT id INTO owner_role_id
  FROM admin_roles
  WHERE role_key = 'owner';

  IF TG_OP = 'DELETE' THEN
    IF OLD.admin_role_id = owner_role_id THEN
      target_user_id := OLD.admin_user_id;
      SELECT COUNT(*) INTO owner_count
      FROM admin_user_roles ur
      JOIN admin_users u ON u.id = ur.admin_user_id
      WHERE ur.admin_role_id = owner_role_id
        AND u.is_active = TRUE
        AND ur.admin_user_id <> target_user_id;

      IF EXISTS (
        SELECT 1 FROM admin_users
        WHERE id = target_user_id AND is_active = TRUE
      ) AND owner_count = 0 THEN
        RAISE EXCEPTION 'The last active owner assignment cannot be removed.';
      END IF;
    END IF;
    RETURN OLD;
  END IF;

  IF TG_OP = 'UPDATE'
     AND OLD.admin_role_id = owner_role_id
     AND (
       NEW.admin_role_id IS DISTINCT FROM OLD.admin_role_id
       OR NEW.admin_user_id IS DISTINCT FROM OLD.admin_user_id
     ) THEN
    target_user_id := OLD.admin_user_id;
    SELECT COUNT(*) INTO owner_count
    FROM admin_user_roles ur
    JOIN admin_users u ON u.id = ur.admin_user_id
    WHERE ur.admin_role_id = owner_role_id
      AND u.is_active = TRUE
      AND ur.admin_user_id <> target_user_id;

    IF EXISTS (
      SELECT 1 FROM admin_users
      WHERE id = target_user_id AND is_active = TRUE
    ) AND owner_count = 0 THEN
      RAISE EXCEPTION 'The last active owner assignment cannot be reassigned.';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER admin_user_roles_protect_owner
BEFORE UPDATE OR DELETE ON admin_user_roles
FOR EACH ROW
EXECUTE FUNCTION protect_owner_assignments();

CREATE FUNCTION protect_last_active_owner()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  owner_role_id UUID;
  active_owner_count BIGINT;
BEGIN
  IF OLD.is_active = TRUE AND NEW.is_active = FALSE THEN
    SELECT id INTO owner_role_id
    FROM admin_roles
    WHERE role_key = 'owner';

    SELECT COUNT(*) INTO active_owner_count
    FROM admin_user_roles ur
    JOIN admin_users u ON u.id = ur.admin_user_id
    WHERE ur.admin_role_id = owner_role_id
      AND u.is_active = TRUE
      AND u.id <> OLD.id;

    IF EXISTS (
      SELECT 1 FROM admin_user_roles
      WHERE admin_user_id = OLD.id
        AND admin_role_id = owner_role_id
    ) AND active_owner_count = 0 THEN
      RAISE EXCEPTION 'The last active owner account cannot be deactivated.';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER admin_users_protect_last_owner
BEFORE UPDATE OF is_active ON admin_users
FOR EACH ROW
EXECUTE FUNCTION protect_last_active_owner();

CREATE TRIGGER admin_users_set_updated_at
BEFORE UPDATE ON admin_users
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER admin_roles_set_updated_at
BEFORE UPDATE ON admin_roles
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

-- ---------------------------------------------------------------------------
-- 5. Link existing administrative actor columns to real admin accounts
-- ---------------------------------------------------------------------------

ALTER TABLE requests
  ADD COLUMN reviewed_by UUID NULL
  REFERENCES admin_users(id) ON DELETE RESTRICT;

ALTER TABLE payments
  ADD CONSTRAINT payments_verified_by_fkey
  FOREIGN KEY (verified_by) REFERENCES admin_users(id) ON DELETE RESTRICT;

CREATE INDEX requests_reviewed_by_idx
  ON requests (reviewed_by)
  WHERE reviewed_by IS NOT NULL;

CREATE INDEX payments_verified_by_idx
  ON payments (verified_by)
  WHERE verified_by IS NOT NULL;

-- ---------------------------------------------------------------------------
-- 6. Unified immutable status history
-- ---------------------------------------------------------------------------

CREATE TABLE status_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  request_id UUID NULL
    REFERENCES requests(id) ON DELETE RESTRICT,
  listing_id UUID NULL
    REFERENCES listings(id) ON DELETE RESTRICT,
  payment_order_id UUID NULL
    REFERENCES payment_orders(id) ON DELETE RESTRICT,
  payment_id UUID NULL
    REFERENCES payments(id) ON DELETE RESTRICT,

  previous_status VARCHAR(40) NULL,
  new_status VARCHAR(40) NOT NULL,

  actor_type VARCHAR(20) NOT NULL
    CHECK (actor_type IN ('admin', 'system')),
  admin_user_id UUID NULL
    REFERENCES admin_users(id) ON DELETE RESTRICT,

  reason TEXT NULL,
  change_data JSONB NOT NULL DEFAULT '{}'::JSONB
    CHECK (jsonb_typeof(change_data) = 'object'),
  changed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT status_history_exactly_one_entity_check CHECK (
    num_nonnulls(request_id, listing_id, payment_order_id, payment_id) = 1
  ),
  CONSTRAINT status_history_actor_check CHECK (
    (actor_type = 'admin' AND admin_user_id IS NOT NULL)
    OR
    (actor_type = 'system' AND admin_user_id IS NULL)
  )
);

CREATE INDEX status_history_request_idx
  ON status_history (request_id, changed_at DESC)
  WHERE request_id IS NOT NULL;

CREATE INDEX status_history_listing_idx
  ON status_history (listing_id, changed_at DESC)
  WHERE listing_id IS NOT NULL;

CREATE INDEX status_history_payment_order_idx
  ON status_history (payment_order_id, changed_at DESC)
  WHERE payment_order_id IS NOT NULL;

CREATE INDEX status_history_payment_idx
  ON status_history (payment_id, changed_at DESC)
  WHERE payment_id IS NOT NULL;

CREATE INDEX status_history_admin_idx
  ON status_history (admin_user_id, changed_at DESC)
  WHERE admin_user_id IS NOT NULL;

CREATE FUNCTION prevent_status_history_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION 'Status history is immutable and cannot be updated or deleted.';
END;
$$;

CREATE TRIGGER status_history_immutable
BEFORE UPDATE OR DELETE ON status_history
FOR EACH ROW
EXECUTE FUNCTION prevent_status_history_mutation();

-- Shared trigger function. TG_ARGV[0] = entity type,
-- TG_ARGV[1] = status column name, TG_ARGV[2] = permission key.
CREATE FUNCTION record_entity_status_change()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  old_row JSONB;
  new_row JSONB;
  old_status TEXT;
  new_status TEXT;
  entity_id UUID;
  actor_id UUID;
  permission_key TEXT := TG_ARGV[2];
  actor_reason TEXT;
  actor_type_value VARCHAR(20);
  entity_request_id UUID;
  entity_listing_id UUID;
  entity_payment_order_id UUID;
  entity_payment_id UUID;
BEGIN
  IF TG_OP = 'INSERT' THEN
    old_row := NULL;
    new_row := to_jsonb(NEW);
  ELSE
    old_row := to_jsonb(OLD);
    new_row := to_jsonb(NEW);
  END IF;

  IF TG_OP = 'UPDATE' THEN
    old_status := old_row ->> TG_ARGV[1];
  END IF;
  new_status := new_row ->> TG_ARGV[1];

  IF TG_OP = 'UPDATE' AND old_status IS NOT DISTINCT FROM new_status THEN
    RETURN NEW;
  END IF;

  entity_id := (new_row ->> 'id')::UUID;
  actor_id := current_admin_user_id();

  IF actor_id IS NOT NULL THEN
    IF TG_ARGV[0] = 'request' AND new_status IN ('approved', 'rejected') THEN
      PERFORM require_admin_permission('requests.decide');
    ELSE
      PERFORM require_admin_permission(permission_key);
    END IF;
    actor_type_value := 'admin';
  ELSE
    actor_type_value := 'system';
  END IF;

  actor_reason := NULLIF(current_setting('app.status_change_reason', TRUE), '');

  CASE TG_ARGV[0]
    WHEN 'request' THEN entity_request_id := entity_id;
    WHEN 'listing' THEN entity_listing_id := entity_id;
    WHEN 'payment_order' THEN entity_payment_order_id := entity_id;
    WHEN 'payment' THEN entity_payment_id := entity_id;
    ELSE
      RAISE EXCEPTION 'Unsupported status-history entity type: %.', TG_ARGV[0];
  END CASE;

  INSERT INTO status_history (
    request_id, listing_id, payment_order_id, payment_id,
    previous_status, new_status,
    actor_type, admin_user_id, reason, change_data
  )
  VALUES (
    entity_request_id, entity_listing_id,
    entity_payment_order_id, entity_payment_id,
    old_status, new_status,
    actor_type_value, actor_id, actor_reason,
    jsonb_build_object(
      'entity_type', TG_ARGV[0],
      'source_table', TG_TABLE_NAME
    )
  );

  RETURN NEW;
END;
$$;

CREATE TRIGGER requests_record_status_history
AFTER INSERT OR UPDATE OF request_status ON requests
FOR EACH ROW
EXECUTE FUNCTION record_entity_status_change('request', 'request_status', 'requests.review');

CREATE TRIGGER listings_record_status_history
AFTER INSERT OR UPDATE OF listing_status ON listings
FOR EACH ROW
EXECUTE FUNCTION record_entity_status_change('listing', 'listing_status', 'listings.manage');

CREATE TRIGGER payment_orders_record_status_history
AFTER INSERT OR UPDATE OF payment_status ON payment_orders
FOR EACH ROW
EXECUTE FUNCTION record_entity_status_change('payment_order', 'payment_status', 'payments.verify');

CREATE TRIGGER payments_record_status_history
AFTER INSERT OR UPDATE OF payment_status ON payments
FOR EACH ROW
EXECUTE FUNCTION record_entity_status_change('payment', 'payment_status', 'payments.verify');


-- The owner role always retains every permission, including permissions added
-- by later migrations. Other roles remain explicitly configurable.
CREATE FUNCTION protect_owner_role_permissions()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  owner_role_id UUID;
BEGIN
  SELECT id INTO owner_role_id
  FROM admin_roles
  WHERE role_key = 'owner';

  IF OLD.admin_role_id = owner_role_id THEN
    RAISE EXCEPTION 'Permissions cannot be removed or changed for the system owner role.';
  END IF;

  RETURN CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END;
END;
$$;

CREATE TRIGGER admin_role_permissions_protect_owner
BEFORE UPDATE OR DELETE ON admin_role_permissions
FOR EACH ROW
EXECUTE FUNCTION protect_owner_role_permissions();

CREATE FUNCTION grant_new_permission_to_owner()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  INSERT INTO admin_role_permissions (admin_role_id, admin_permission_id)
  SELECT r.id, NEW.id
  FROM admin_roles r
  WHERE r.role_key = 'owner'
  ON CONFLICT (admin_role_id, admin_permission_id) DO NOTHING;

  RETURN NEW;
END;
$$;

CREATE TRIGGER admin_permissions_grant_to_owner
AFTER INSERT ON admin_permissions
FOR EACH ROW
EXECUTE FUNCTION grant_new_permission_to_owner();

CREATE FUNCTION prevent_admin_user_deletion()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION 'Administrative accounts cannot be deleted; deactivate the account instead.';
END;
$$;

CREATE TRIGGER admin_users_no_delete
BEFORE DELETE ON admin_users
FOR EACH ROW
EXECUTE FUNCTION prevent_admin_user_deletion();

-- ---------------------------------------------------------------------------
-- 7. Administrative operation notes and future integration boundaries
-- ---------------------------------------------------------------------------

COMMENT ON TABLE admin_users IS
  'Administrative identities only. Passwords are never stored here; authentication is delegated to a trusted identity provider.';

COMMENT ON COLUMN admin_users.auth_subject IS
  'Stable subject identifier returned by the configured authentication provider; remains NULL until an identity is linked.';

COMMENT ON TABLE admin_roles IS
  'Extensible administrative roles. The owner role is seeded initially; other roles can be added when operationally needed.';

COMMENT ON TABLE admin_permissions IS
  'Fine-grained administrative capabilities used by backend authorization checks and status-transition triggers.';

COMMENT ON TABLE status_history IS
  'Append-only history of request, listing, payment-obligation, and transfer status changes. Listing-period lifecycle remains in listing_period_events.';

COMMENT ON COLUMN requests.reviewed_by IS
  'Administrative account responsible for the latest review action, when applicable.';

COMMENT ON COLUMN payments.verified_by IS
  'Administrative account that verified the transfer; now linked to admin_users.';

COMMENT ON FUNCTION current_admin_user_id() IS
  'Reads the transaction-local app.admin_user_id set by a trusted authenticated backend. This setting alone is not an authentication boundary; database privileges must prevent untrusted clients from issuing writes.';

COMMENT ON FUNCTION record_entity_status_change() IS
  'Automatically records initial and subsequent status values. An authenticated admin context is permission-checked; changes without an admin context are attributed to the system.';
