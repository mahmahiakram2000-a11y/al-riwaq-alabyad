-- Al-Riwaq Al-Abyad
-- Site configuration, versioned publication pricing, promotions, and duration options.
-- Apply after migrations 0001 through 0006.
-- This migration defines database structures only. It does not connect the
-- application to a live database, process payments, or schedule background jobs.

-- ---------------------------------------------------------------------------
-- 1. General site settings
-- ---------------------------------------------------------------------------

CREATE TABLE site_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  setting_key VARCHAR(120) NOT NULL UNIQUE
    CHECK (setting_key ~ '^[a-z][a-z0-9_.]*$'),
  setting_value JSONB NOT NULL,
  description TEXT NULL,
  is_public BOOLEAN NOT NULL DEFAULT FALSE,
  updated_by UUID NULL
    REFERENCES admin_users(id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT site_settings_value_not_null_check
    CHECK (setting_value IS NOT NULL)
);

CREATE INDEX site_settings_public_idx
  ON site_settings (setting_key)
  WHERE is_public = TRUE;

-- ---------------------------------------------------------------------------
-- 2. Versioned prices
-- ---------------------------------------------------------------------------

CREATE TABLE price_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id UUID NOT NULL
    REFERENCES categories(id) ON DELETE RESTRICT,
  duration_months INTEGER NOT NULL
    CHECK (duration_months IN (6, 12)),
  base_amount_dzd BIGINT NOT NULL
    CHECK (base_amount_dzd > 0),
  effective_from TIMESTAMPTZ NOT NULL,
  created_by UUID NULL
    REFERENCES admin_users(id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT price_settings_category_duration_start_unique
    UNIQUE (category_id, duration_months, effective_from)
);

CREATE INDEX price_settings_lookup_idx
  ON price_settings (category_id, duration_months, effective_from DESC);

CREATE FUNCTION validate_price_setting()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  category_type_value VARCHAR(20);
BEGIN
  SELECT type INTO category_type_value
  FROM categories
  WHERE id = NEW.category_id;

  IF NOT FOUND OR category_type_value NOT IN ('group', 'section') THEN
    RAISE EXCEPTION 'A price must target an existing group or section.';
  END IF;

  IF NEW.effective_from IS NULL THEN
    RAISE EXCEPTION 'A price must have an effective start timestamp.';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER price_settings_validate
BEFORE INSERT ON price_settings
FOR EACH ROW
EXECUTE FUNCTION validate_price_setting();

CREATE FUNCTION protect_price_setting_history()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION 'Price versions are historical records; create a new version instead of updating or deleting one.';
END;
$$;

CREATE TRIGGER price_settings_immutable
BEFORE UPDATE OR DELETE ON price_settings
FOR EACH ROW
EXECUTE FUNCTION protect_price_setting_history();

-- ---------------------------------------------------------------------------
-- 3. Time-limited promotions
-- ---------------------------------------------------------------------------

CREATE TABLE price_promotions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  price_setting_id UUID NOT NULL
    REFERENCES price_settings(id) ON DELETE RESTRICT,
  discount_type VARCHAR(20) NOT NULL
    CHECK (discount_type IN ('fixed_amount', 'percentage')),
  discount_value NUMERIC(12, 2) NOT NULL
    CHECK (discount_value > 0),
  starts_at TIMESTAMPTZ NOT NULL,
  ends_at TIMESTAMPTZ NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_by UUID NULL
    REFERENCES admin_users(id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT price_promotions_valid_window_check
    CHECK (ends_at > starts_at),
  CONSTRAINT price_promotions_fixed_discount_integer_check
    CHECK (discount_type <> 'fixed_amount' OR discount_value = TRUNC(discount_value)),
  CONSTRAINT price_promotions_percentage_limit_check
    CHECK (discount_type <> 'percentage' OR discount_value < 100)
);

CREATE INDEX price_promotions_active_window_idx
  ON price_promotions (price_setting_id, starts_at, ends_at)
  WHERE is_active = TRUE;

CREATE FUNCTION validate_price_promotion()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  base_price BIGINT;
  conflicting_promotion UUID;
BEGIN
  -- Serialize promotion creation/activation for a given price version.
  SELECT base_amount_dzd
    INTO base_price
  FROM price_settings
  WHERE id = NEW.price_setting_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'The promotion price version does not exist.';
  END IF;

  IF NEW.discount_type = 'fixed_amount'
     AND NEW.discount_value >= base_price THEN
    RAISE EXCEPTION 'A fixed promotion discount must be lower than the base price.';
  END IF;

  IF NEW.discount_type = 'percentage'
     AND NEW.discount_value >= 100 THEN
    RAISE EXCEPTION 'A percentage promotion must be lower than 100 percent.';
  END IF;

  IF NEW.is_active THEN
    SELECT id INTO conflicting_promotion
    FROM price_promotions
    WHERE price_setting_id = NEW.price_setting_id
      AND is_active = TRUE
      AND id IS DISTINCT FROM NEW.id
      AND starts_at < NEW.ends_at
      AND ends_at > NEW.starts_at
    LIMIT 1;

    IF conflicting_promotion IS NOT NULL THEN
      RAISE EXCEPTION 'Active promotions for the same price version cannot overlap.';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER price_promotions_validate
BEFORE INSERT OR UPDATE ON price_promotions
FOR EACH ROW
EXECUTE FUNCTION validate_price_promotion();

CREATE FUNCTION protect_price_promotion_identity()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'Promotion records cannot be deleted; deactivate them instead.';
  END IF;

  IF NEW.id IS DISTINCT FROM OLD.id
     OR NEW.price_setting_id IS DISTINCT FROM OLD.price_setting_id
     OR NEW.discount_type IS DISTINCT FROM OLD.discount_type
     OR NEW.discount_value IS DISTINCT FROM OLD.discount_value
     OR NEW.starts_at IS DISTINCT FROM OLD.starts_at
     OR NEW.ends_at IS DISTINCT FROM OLD.ends_at
     OR NEW.created_by IS DISTINCT FROM OLD.created_by
     OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
    RAISE EXCEPTION 'Promotion terms are immutable; create a new promotion instead.';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER price_promotions_protect_identity
BEFORE UPDATE OR DELETE ON price_promotions
FOR EACH ROW
EXECUTE FUNCTION protect_price_promotion_identity();

-- ---------------------------------------------------------------------------
-- 4. Publication duration choices
-- ---------------------------------------------------------------------------

CREATE TABLE publication_duration_options (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  duration_months INTEGER NOT NULL UNIQUE
    CHECK (duration_months IN (6, 12)),
  display_label VARCHAR(80) NOT NULL,
  is_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  updated_by UUID NULL
    REFERENCES admin_users(id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------------------------------------------------------------------------
-- 5. Append-only configuration audit history
-- ---------------------------------------------------------------------------

CREATE TABLE configuration_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  configuration_type VARCHAR(40) NOT NULL
    CHECK (configuration_type IN (
      'site_setting',
      'price_setting',
      'price_promotion',
      'publication_duration'
    )),
  configuration_id UUID NOT NULL,
  previous_value JSONB NULL,
  new_value JSONB NOT NULL
    CHECK (jsonb_typeof(new_value) = 'object'),
  actor_type VARCHAR(20) NOT NULL
    CHECK (actor_type IN ('admin', 'system')),
  admin_user_id UUID NULL
    REFERENCES admin_users(id) ON DELETE RESTRICT,
  reason TEXT NULL,
  changed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT configuration_history_actor_check CHECK (
    (actor_type = 'admin' AND admin_user_id IS NOT NULL)
    OR
    (actor_type = 'system' AND admin_user_id IS NULL)
  )
);

CREATE INDEX configuration_history_entity_idx
  ON configuration_history (configuration_type, configuration_id, changed_at DESC);

CREATE INDEX configuration_history_admin_idx
  ON configuration_history (admin_user_id, changed_at DESC)
  WHERE admin_user_id IS NOT NULL;

CREATE FUNCTION prevent_configuration_history_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION 'Configuration history is append-only and cannot be updated or deleted.';
END;
$$;

CREATE TRIGGER configuration_history_immutable
BEFORE UPDATE OR DELETE ON configuration_history
FOR EACH ROW
EXECUTE FUNCTION prevent_configuration_history_mutation();

CREATE FUNCTION record_configuration_change()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  old_row JSONB;
  new_row JSONB;
  actor_id UUID;
  actor_type_value VARCHAR(20);
  reason_value TEXT;
  configuration_id_value UUID;
  configuration_type_value VARCHAR(40) := TG_ARGV[0];
  permission_key_value VARCHAR(100) := TG_ARGV[1];
BEGIN
  IF TG_OP = 'INSERT' THEN
    old_row := NULL;
    new_row := to_jsonb(NEW);
    configuration_id_value := (new_row ->> 'id')::UUID;
  ELSIF TG_OP = 'UPDATE' THEN
    old_row := to_jsonb(OLD);
    new_row := to_jsonb(NEW);
    configuration_id_value := (new_row ->> 'id')::UUID;

    IF old_row = new_row THEN
      RETURN NEW;
    END IF;
  ELSE
    RAISE EXCEPTION 'Configuration records cannot be deleted.';
  END IF;

  actor_id := current_admin_user_id();

  IF actor_id IS NOT NULL THEN
    PERFORM require_admin_permission(permission_key_value);
    actor_type_value := 'admin';
  ELSE
    actor_type_value := 'system';
  END IF;

  reason_value := NULLIF(current_setting('app.status_change_reason', TRUE), '');

  INSERT INTO configuration_history (
    configuration_type, configuration_id,
    previous_value, new_value,
    actor_type, admin_user_id, reason
  )
  VALUES (
    configuration_type_value, configuration_id_value,
    old_row, new_row,
    actor_type_value, actor_id, reason_value
  );

  RETURN NEW;
END;
$$;

CREATE TRIGGER site_settings_record_history
AFTER INSERT OR UPDATE ON site_settings
FOR EACH ROW
EXECUTE FUNCTION record_configuration_change('site_setting', 'settings.manage');

CREATE TRIGGER price_settings_record_history
AFTER INSERT ON price_settings
FOR EACH ROW
EXECUTE FUNCTION record_configuration_change('price_setting', 'pricing.manage');

CREATE TRIGGER price_promotions_record_history
AFTER INSERT OR UPDATE ON price_promotions
FOR EACH ROW
EXECUTE FUNCTION record_configuration_change('price_promotion', 'pricing.manage');

CREATE TRIGGER publication_duration_options_record_history
AFTER INSERT OR UPDATE ON publication_duration_options
FOR EACH ROW
EXECUTE FUNCTION record_configuration_change('publication_duration', 'settings.manage');

-- ---------------------------------------------------------------------------
-- 6. Timestamp and identity protections
-- ---------------------------------------------------------------------------

CREATE TRIGGER site_settings_set_updated_at
BEFORE UPDATE ON site_settings
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER publication_duration_options_set_updated_at
BEFORE UPDATE ON publication_duration_options
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

CREATE FUNCTION protect_site_setting_identity()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.id IS DISTINCT FROM OLD.id
     OR NEW.setting_key IS DISTINCT FROM OLD.setting_key
     OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
    RAISE EXCEPTION 'A site setting identity and key cannot be changed.';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER site_settings_protect_identity
BEFORE UPDATE ON site_settings
FOR EACH ROW
EXECUTE FUNCTION protect_site_setting_identity();

CREATE FUNCTION prevent_site_setting_delete()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION 'Site settings cannot be deleted; change or deactivate the setting instead.';
END;
$$;

CREATE TRIGGER site_settings_prevent_delete
BEFORE DELETE ON site_settings
FOR EACH ROW
EXECUTE FUNCTION prevent_site_setting_delete();

CREATE FUNCTION protect_publication_duration_identity()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'Publication duration options cannot be deleted; disable an option instead.';
  END IF;

  IF NEW.id IS DISTINCT FROM OLD.id
     OR NEW.duration_months IS DISTINCT FROM OLD.duration_months
     OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
    RAISE EXCEPTION 'A publication duration identity cannot be changed.';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER publication_duration_options_protect_identity
BEFORE UPDATE OR DELETE ON publication_duration_options
FOR EACH ROW
EXECUTE FUNCTION protect_publication_duration_identity();

-- ---------------------------------------------------------------------------
-- 7. Link price snapshots to payment obligations
-- ---------------------------------------------------------------------------

ALTER TABLE payment_orders
  ADD COLUMN price_setting_id UUID NULL
    REFERENCES price_settings(id) ON DELETE RESTRICT,
  ADD COLUMN promotion_id UUID NULL
    REFERENCES price_promotions(id) ON DELETE RESTRICT;

CREATE INDEX payment_orders_price_setting_idx
  ON payment_orders (price_setting_id)
  WHERE price_setting_id IS NOT NULL;

CREATE INDEX payment_orders_promotion_idx
  ON payment_orders (promotion_id)
  WHERE promotion_id IS NOT NULL;

CREATE FUNCTION validate_payment_order_price_reference()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  price_category_id UUID;
  price_duration INTEGER;
  promotion_price_setting_id UUID;
  price_base_amount BIGINT;
  expected_discount BIGINT;
BEGIN
  IF NEW.price_setting_id IS NULL THEN
    IF NEW.promotion_id IS NOT NULL THEN
      RAISE EXCEPTION 'A promotion cannot be linked without its price version.';
    END IF;
    RETURN NEW;
  END IF;

  SELECT ps.category_id, ps.duration_months, ps.base_amount_dzd
    INTO price_category_id, price_duration, price_base_amount
  FROM price_settings ps
  WHERE ps.id = NEW.price_setting_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'The referenced price version does not exist.';
  END IF;

  IF price_duration <> NEW.duration_months
     OR price_base_amount <> NEW.base_amount_dzd THEN
    RAISE EXCEPTION 'The payment obligation duration and base amount must match its price version.';
  END IF;

  IF NEW.request_id IS NOT NULL THEN
    IF NOT EXISTS (
      SELECT 1
      FROM requests r
      WHERE r.id = NEW.request_id
        AND (
          r.category_id = price_category_id
          OR EXISTS (
            SELECT 1
            FROM categories section
            WHERE section.id = r.category_id
              AND section.parent_id = price_category_id
          )
        )
    ) THEN
      RAISE EXCEPTION 'The price version does not apply to the request category.';
    END IF;
  ELSIF NEW.listing_id IS NOT NULL THEN
    IF NOT EXISTS (
      SELECT 1
      FROM listings l
      WHERE l.id = NEW.listing_id
        AND (
          l.category_id = price_category_id
          OR EXISTS (
            SELECT 1
            FROM categories section
            WHERE section.id = l.category_id
              AND section.parent_id = price_category_id
          )
        )
    ) THEN
      RAISE EXCEPTION 'The price version does not apply to the listing category.';
    END IF;
  END IF;

  IF NEW.promotion_id IS NOT NULL THEN
    SELECT p.price_setting_id INTO promotion_price_setting_id
    FROM price_promotions p
    WHERE p.id = NEW.promotion_id
      AND p.is_active = TRUE
      AND NOW() >= p.starts_at
      AND NOW() < p.ends_at;

    IF NOT FOUND OR promotion_price_setting_id <> NEW.price_setting_id THEN
      RAISE EXCEPTION 'The promotion is not active or does not belong to the selected price version.';
    END IF;

    SELECT CASE
      WHEN p.discount_type = 'fixed_amount'
        THEN p.discount_value::BIGINT
      ELSE FLOOR(price_base_amount * p.discount_value / 100)::BIGINT
    END
    INTO expected_discount
    FROM price_promotions p
    WHERE p.id = NEW.promotion_id;

    IF NEW.discount_amount_dzd <> expected_discount THEN
      RAISE EXCEPTION 'The payment obligation discount does not match the selected promotion.';
    END IF;
  ELSIF NEW.discount_amount_dzd <> 0 THEN
    RAISE EXCEPTION 'A discounted payment obligation must reference its promotion.';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER payment_orders_validate_price_reference
BEFORE INSERT ON payment_orders
FOR EACH ROW
EXECUTE FUNCTION validate_payment_order_price_reference();



CREATE FUNCTION protect_payment_order_price_snapshot()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.price_setting_id IS DISTINCT FROM OLD.price_setting_id
     OR NEW.promotion_id IS DISTINCT FROM OLD.promotion_id
     OR NEW.duration_months IS DISTINCT FROM OLD.duration_months
     OR NEW.base_amount_dzd IS DISTINCT FROM OLD.base_amount_dzd
     OR NEW.discount_amount_dzd IS DISTINCT FROM OLD.discount_amount_dzd
     OR NEW.total_amount_dzd IS DISTINCT FROM OLD.total_amount_dzd THEN
    RAISE EXCEPTION 'A payment obligation price, duration, discount, and promotion are immutable snapshots.';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER payment_orders_protect_price_snapshot
BEFORE UPDATE ON payment_orders
FOR EACH ROW
EXECUTE FUNCTION protect_payment_order_price_snapshot();

-- ---------------------------------------------------------------------------
-- 8. Initial settings, prices, promotions, and duration choices
-- ---------------------------------------------------------------------------

INSERT INTO site_settings (
  setting_key, setting_value, description, is_public
)
VALUES
  (
    'site.maintenance_mode',
    'false'::JSONB,
    'Whether the public website is temporarily in maintenance mode.',
    FALSE
  ),
  (
    'publishing.accepting_requests',
    'true'::JSONB,
    'Whether new property publication requests may be submitted.',
    FALSE
  ),
  (
    'site.time_zone',
    '"Africa/Algiers"'::JSONB,
    'The operational time zone used for site dates and schedules.',
    FALSE
  ),
  (
    'publication.reminder_days',
    '[30, 7]'::JSONB,
    'Reminder offsets before the current publication period expires.',
    FALSE
  )
ON CONFLICT (setting_key) DO NOTHING;

-- Group prices: the four sale/rent group rules and the under-construction group.
INSERT INTO price_settings (
  category_id, duration_months, base_amount_dzd, effective_from
)
SELECT c.id, d.duration_months, d.base_amount_dzd, TIMESTAMPTZ '2026-12-14 00:00:00+01'
FROM (
  VALUES
    ('lands-for-sale', 6, 1000::BIGINT),
    ('lands-for-sale', 12, 2000::BIGINT),
    ('buildings-for-sale', 6, 1000::BIGINT),
    ('buildings-for-sale', 12, 2000::BIGINT),
    ('projects-for-sale', 6, 2500::BIGINT),
    ('projects-for-sale', 12, 5000::BIGINT),
    ('properties-for-rent', 6, 1000::BIGINT),
    ('properties-for-rent', 12, 2000::BIGINT),
    ('under-construction-and-reservation', 6, 5000::BIGINT),
    ('under-construction-and-reservation', 12, 10000::BIGINT)
) AS d(category_slug, duration_months, base_amount_dzd)
JOIN categories c
  ON c.slug = d.category_slug
 AND c.type = 'group'
ON CONFLICT (category_id, duration_months, effective_from) DO NOTHING;

-- Wedding halls have a section-specific price that overrides their group price.
INSERT INTO price_settings (
  category_id, duration_months, base_amount_dzd, effective_from
)
SELECT c.id, d.duration_months, d.base_amount_dzd, TIMESTAMPTZ '2026-12-14 00:00:00+01'
FROM (
  VALUES
    ('wedding-halls-for-rent', 6, 2500::BIGINT),
    ('wedding-halls-for-rent', 12, 5000::BIGINT)
) AS d(category_slug, duration_months, base_amount_dzd)
JOIN categories c
  ON c.slug = d.category_slug
 AND c.type = 'section'
ON CONFLICT (category_id, duration_months, effective_from) DO NOTHING;

INSERT INTO publication_duration_options (
  duration_months, display_label, is_enabled, sort_order
)
VALUES
  (6, '6 أشهر', TRUE, 1),
  (12, 'سنة واحدة', TRUE, 2)
ON CONFLICT (duration_months) DO NOTHING;

-- ---------------------------------------------------------------------------
-- 9. New administrative permission
-- ---------------------------------------------------------------------------

INSERT INTO admin_permissions (permission_key, permission_name, description)
VALUES (
  'settings.manage',
  'إدارة إعدادات الموقع',
  'إدارة إعدادات التشغيل العامة وخيارات مدد النشر.'
)
ON CONFLICT (permission_key) DO NOTHING;

-- The 0006 trigger automatically grants every newly inserted permission to owner.

-- ---------------------------------------------------------------------------
-- 10. Documentation
-- ---------------------------------------------------------------------------

COMMENT ON TABLE site_settings IS
  'Typed JSONB site settings. Public exposure is controlled per key; secrets must never be stored here.';

COMMENT ON TABLE price_settings IS
  'Append-only, effective-dated price versions for a category group or section. A section-specific price overrides its parent group price in application pricing resolution.';

COMMENT ON TABLE price_promotions IS
  'Time-limited discounts attached to one immutable price version. Terms are immutable; promotions may be deactivated.';

COMMENT ON TABLE publication_duration_options IS
  'Administrative availability and display order for supported publication durations. The current database lifecycle supports six and twelve months.';

COMMENT ON TABLE configuration_history IS
  'Append-only audit trail for site settings, price versions, promotions, and publication duration options.';

COMMENT ON COLUMN payment_orders.price_setting_id IS
  'The immutable price version used when this obligation was calculated; amount columns remain the authoritative financial snapshot.';

COMMENT ON COLUMN payment_orders.promotion_id IS
  'The promotion used when calculating the obligation discount, when applicable.';
