-- Al-Riwaq Al-Abyad
-- Published listings, publication periods, and period lifecycle events.
-- Apply after migrations 0001 through 0004.
-- This migration defines PostgreSQL schema only. It does not execute itself,
-- connect the application, publish listings, or configure scheduled jobs.

-- One permanent sequence per two-letter category code. Allocation is atomic.
CREATE TABLE listing_sequences (
  category_code VARCHAR(2) PRIMARY KEY
    CHECK (category_code ~ '^[A-Z]{2}$'),
  last_number BIGINT NOT NULL DEFAULT 0
    CHECK (last_number >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE FUNCTION protect_listing_sequence()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'Listing sequence rows cannot be deleted or reset.';
  END IF;

  IF NEW.category_code IS DISTINCT FROM OLD.category_code
     OR NEW.last_number < OLD.last_number THEN
    RAISE EXCEPTION 'Listing sequence identity is permanent and its counter can only increase.';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER listing_sequences_protect_integrity
BEFORE UPDATE OR DELETE ON listing_sequences
FOR EACH ROW
EXECUTE FUNCTION protect_listing_sequence();

CREATE TABLE listings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  -- One accepted request can create at most one permanent listing record.
  request_id UUID NOT NULL UNIQUE
    REFERENCES requests(id) ON DELETE RESTRICT,
  category_id UUID NOT NULL
    REFERENCES categories(id) ON DELETE RESTRICT,

  listing_number VARCHAR(20) NOT NULL UNIQUE,

  -- Historical category labels are preserved even if categories are renamed
  -- or moved later.
  group_name_snapshot VARCHAR(180) NOT NULL,
  category_name_snapshot VARCHAR(180) NOT NULL,
  category_code_snapshot VARCHAR(2) NOT NULL
    CHECK (category_code_snapshot ~ '^[A-Z]{2}$'),

  title VARCHAR(240) NOT NULL,
  description TEXT NULL,
  listing_data JSONB NOT NULL DEFAULT '{}'::JSONB
    CHECK (jsonb_typeof(listing_data) = 'object'),
  schema_version INTEGER NOT NULL DEFAULT 1
    CHECK (schema_version > 0),

  listing_status VARCHAR(30) NOT NULL DEFAULT 'expired'
    CHECK (listing_status IN (
      'published',
      'paused',
      'expired',
      'sold',
      'rented',
      'withdrawn'
    )),

  -- first_published_at never changes after the first publication.
  -- last_published_at changes on a renewal or a reactivation.
  first_published_at TIMESTAMPTZ NULL,
  last_published_at TIMESTAMPTZ NULL,

  -- Convenience copy of the current period's end. listing_periods remains
  -- the authoritative history of publication periods.
  expires_at TIMESTAMPTZ NULL,

  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX listings_category_status_idx
  ON listings (category_id, listing_status, created_at DESC);

CREATE INDEX listings_status_expiry_idx
  ON listings (listing_status, expires_at);

CREATE FUNCTION assign_listing_number()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  next_number BIGINT;
  actual_code VARCHAR(2);
  actual_category_type VARCHAR(20);
BEGIN
  SELECT c.code, c.type
    INTO actual_code, actual_category_type
  FROM categories c
  WHERE c.id = NEW.category_id;

  IF NOT FOUND OR actual_category_type IS DISTINCT FROM 'section' THEN
    RAISE EXCEPTION 'A listing must reference an existing section category.';
  END IF;

  IF actual_code IS DISTINCT FROM NEW.category_code_snapshot THEN
    RAISE EXCEPTION 'The listing category code snapshot does not match its section.';
  END IF;

  IF NEW.listing_number IS NULL OR NEW.listing_number = '' THEN
    INSERT INTO listing_sequences (category_code, last_number)
    VALUES (NEW.category_code_snapshot, 1)
    ON CONFLICT (category_code)
    DO UPDATE SET
      last_number = listing_sequences.last_number + 1,
      updated_at = NOW()
    RETURNING last_number INTO next_number;

    IF next_number > 99999 THEN
      RAISE EXCEPTION 'The five-digit listing number range for category % is exhausted.',
        NEW.category_code_snapshot;
    END IF;

    NEW.listing_number :=
      NEW.category_code_snapshot || '-' || LPAD(next_number::TEXT, 5, '0');
  ELSE
    RAISE EXCEPTION 'Listing numbers are assigned by the database and cannot be supplied manually.';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER listings_assign_number
BEFORE INSERT ON listings
FOR EACH ROW
EXECUTE FUNCTION assign_listing_number();

CREATE FUNCTION validate_listing_request()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  request_category_id UUID;
  request_status_value VARCHAR(40);
  request_group_name VARCHAR(180);
  request_category_name VARCHAR(180);
  request_category_code VARCHAR(2);
BEGIN
  SELECT r.category_id, r.request_status,
         r.group_name_snapshot, r.category_name_snapshot,
         r.category_code_snapshot
    INTO request_category_id, request_status_value,
         request_group_name, request_category_name,
         request_category_code
  FROM requests r
  WHERE r.id = NEW.request_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'The source request does not exist.';
  END IF;

  IF request_category_id IS DISTINCT FROM NEW.category_id THEN
    RAISE EXCEPTION 'The listing category must match its source request.';
  END IF;

  IF request_status_value IS DISTINCT FROM 'approved' THEN
    RAISE EXCEPTION 'Only an approved request can create a listing.';
  END IF;

  IF NEW.group_name_snapshot IS DISTINCT FROM request_group_name
     OR NEW.category_name_snapshot IS DISTINCT FROM request_category_name
     OR NEW.category_code_snapshot IS DISTINCT FROM request_category_code THEN
    RAISE EXCEPTION 'Listing category snapshots must match the approved source request.';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER listings_validate_request
BEFORE INSERT ON listings
FOR EACH ROW
EXECUTE FUNCTION validate_listing_request();

CREATE FUNCTION protect_listing_integrity()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.id IS DISTINCT FROM OLD.id
     OR NEW.request_id IS DISTINCT FROM OLD.request_id
     OR NEW.category_id IS DISTINCT FROM OLD.category_id
     OR NEW.listing_number IS DISTINCT FROM OLD.listing_number
     OR NEW.group_name_snapshot IS DISTINCT FROM OLD.group_name_snapshot
     OR NEW.category_name_snapshot IS DISTINCT FROM OLD.category_name_snapshot
     OR NEW.category_code_snapshot IS DISTINCT FROM OLD.category_code_snapshot THEN
    RAISE EXCEPTION 'A listing identity, number, source request, and category snapshots are permanent.';
  END IF;

  IF OLD.first_published_at IS NOT NULL
     AND NEW.first_published_at IS DISTINCT FROM OLD.first_published_at THEN
    RAISE EXCEPTION 'The first publication timestamp is permanent.';
  END IF;

  IF OLD.first_published_at IS NULL
     AND NEW.first_published_at IS NOT NULL
     AND NOT EXISTS (
       SELECT 1 FROM listing_periods lp
       WHERE lp.listing_id = NEW.id
         AND lp.period_status = 'active'
     ) THEN
    RAISE EXCEPTION 'The first publication timestamp can be set only by an active paid period.';
  END IF;

  IF NEW.last_published_at IS DISTINCT FROM OLD.last_published_at
     AND NOT EXISTS (
       SELECT 1 FROM listing_periods lp
       WHERE lp.listing_id = NEW.id
         AND lp.period_status = 'active'
     ) THEN
    RAISE EXCEPTION 'The latest publication timestamp can change only while a paid period is active.';
  END IF;

  IF OLD.last_published_at IS NOT NULL
     AND NEW.last_published_at < OLD.last_published_at THEN
    RAISE EXCEPTION 'The latest publication timestamp cannot move backwards.';
  END IF;

  IF NEW.expires_at IS DISTINCT FROM OLD.expires_at
     AND NOT EXISTS (
       SELECT 1 FROM listing_periods lp
       WHERE lp.listing_id = NEW.id
         AND lp.period_number = (
           SELECT MAX(latest.period_number)
           FROM listing_periods latest
           WHERE latest.listing_id = NEW.id
             AND latest.period_status IN ('active', 'paused', 'completed')
         )
         AND lp.ends_at IS NOT DISTINCT FROM NEW.expires_at
         AND lp.period_status IN ('active', 'paused', 'completed')
     ) THEN
    RAISE EXCEPTION 'The listing expiry timestamp must match its latest publication period.';
  END IF;

  IF OLD.listing_status IN ('sold', 'rented', 'withdrawn')
     AND NEW.listing_status IS DISTINCT FROM OLD.listing_status THEN
    RAISE EXCEPTION 'A final listing status cannot be reversed or changed.';
  END IF;

  IF NEW.listing_status = 'published'
     AND NOT EXISTS (
       SELECT 1 FROM listing_periods lp
       WHERE lp.listing_id = NEW.id
         AND lp.period_status = 'active'
     ) THEN
    RAISE EXCEPTION 'A listing can be published only while it has an active paid period.';
  END IF;

  IF NEW.listing_status = 'paused'
     AND NOT EXISTS (
       SELECT 1 FROM listing_periods lp
       WHERE lp.listing_id = NEW.id
         AND lp.period_status = 'paused'
     ) THEN
    RAISE EXCEPTION 'A listing can be paused only while its publication period is paused.';
  END IF;

  IF NEW.listing_status = 'expired'
     AND EXISTS (
       SELECT 1 FROM listing_periods lp
       WHERE lp.listing_id = NEW.id
         AND lp.period_status IN ('active', 'paused')
     ) THEN
    RAISE EXCEPTION 'A listing with an active or paused period cannot be marked expired.';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER listings_protect_integrity
BEFORE UPDATE ON listings
FOR EACH ROW
EXECUTE FUNCTION protect_listing_integrity();

CREATE TABLE listing_periods (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id UUID NOT NULL
    REFERENCES listings(id) ON DELETE RESTRICT,

  period_number INTEGER NOT NULL
    CHECK (period_number > 0),

  -- Each publication period has its own fully paid obligation.
  -- Initial period: payment_orders.request_id = listing.request_id.
  -- Renewal period: payment_orders.listing_id = listing.id.
  payment_order_id UUID NOT NULL UNIQUE
    REFERENCES payment_orders(id) ON DELETE RESTRICT,

  starts_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ends_at TIMESTAMPTZ NOT NULL,

  duration_months INTEGER NOT NULL
    CHECK (duration_months IN (6, 12)),

  period_status VARCHAR(20) NOT NULL DEFAULT 'active'
    CHECK (period_status IN (
      'active',
      'paused',
      'scheduled',
      'completed',
      'terminated'
    )),

  -- A paused period freezes its remaining time. On reactivation, ends_at
  -- is recalculated from the remaining seconds and the current time.
  paused_at TIMESTAMPTZ NULL,
  remaining_seconds BIGINT NULL
    CHECK (remaining_seconds IS NULL OR remaining_seconds >= 0),
  total_paused_seconds BIGINT NOT NULL DEFAULT 0
    CHECK (total_paused_seconds >= 0),

  -- Actor information is copied into the append-only event record.
  last_actor_type VARCHAR(20) NOT NULL DEFAULT 'system'
    CHECK (last_actor_type IN ('applicant', 'admin', 'system')),
  last_actor_id UUID NULL,
  last_change_note TEXT NULL,

  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT listing_period_number_unique
    UNIQUE (listing_id, period_number),

  CONSTRAINT listing_period_pause_state_check CHECK (
    (
      period_status = 'paused'
      AND paused_at IS NOT NULL
      AND remaining_seconds IS NOT NULL
    )
    OR
    (
      period_status <> 'paused'
      AND paused_at IS NULL
      AND remaining_seconds IS NULL
    )
  ),

  CONSTRAINT listing_period_end_after_start_check
    CHECK (ends_at > starts_at)
);

-- One current period and at most one early-renewal period may coexist.
CREATE UNIQUE INDEX listing_periods_one_current_per_listing_idx
  ON listing_periods (listing_id)
  WHERE period_status IN ('active', 'paused');

CREATE UNIQUE INDEX listing_periods_one_scheduled_per_listing_idx
  ON listing_periods (listing_id)
  WHERE period_status = 'scheduled';

CREATE INDEX listing_periods_listing_history_idx
  ON listing_periods (listing_id, period_number DESC);

CREATE INDEX listing_periods_status_end_idx
  ON listing_periods (period_status, ends_at);

-- Add the deferred listing foreign key to the previously created payment table.
ALTER TABLE payment_orders
  ADD CONSTRAINT payment_orders_listing_id_fkey
  FOREIGN KEY (listing_id) REFERENCES listings(id) ON DELETE RESTRICT;

-- Complete the attachment relationship reserved in migration 0004.
ALTER TABLE attachments
  ADD CONSTRAINT attachments_listing_id_fkey
  FOREIGN KEY (listing_id) REFERENCES listings(id) ON DELETE RESTRICT;

-- A listing image may be public only while its listing is actually published.
CREATE FUNCTION validate_attachment_listing_request()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  listing_request_id UUID;
BEGIN
  IF NEW.listing_id IS NOT NULL THEN
    IF NEW.attachment_type <> 'listing_image' THEN
      RAISE EXCEPTION 'Only listing images may be linked to a listing.';
    END IF;

    SELECT request_id
      INTO listing_request_id
    FROM listings
    WHERE id = NEW.listing_id;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'The linked listing does not exist.';
    END IF;

    IF NEW.request_id IS NOT NULL
       AND NEW.request_id IS DISTINCT FROM listing_request_id THEN
      RAISE EXCEPTION 'An attachment request must match the source request of its linked listing.';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER attachments_validate_listing_request
BEFORE INSERT OR UPDATE OF request_id, listing_id, attachment_type
ON attachments
FOR EACH ROW
EXECUTE FUNCTION validate_attachment_listing_request();

CREATE FUNCTION validate_public_listing_attachment()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  current_status VARCHAR(30);
BEGIN
  IF NEW.visibility = 'public' THEN
    IF NEW.attachment_type <> 'listing_image' OR NEW.listing_id IS NULL THEN
      RAISE EXCEPTION 'Only a listing image linked to a listing may be public.';
    END IF;

    SELECT listing_status
      INTO current_status
    FROM listings
    WHERE id = NEW.listing_id;

    IF current_status IS DISTINCT FROM 'published' THEN
      RAISE EXCEPTION 'A listing image can become public only after the listing is published.';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER attachments_validate_public_listing
BEFORE INSERT OR UPDATE OF visibility, listing_id, attachment_type
ON attachments
FOR EACH ROW
EXECUTE FUNCTION validate_public_listing_attachment();

CREATE FUNCTION make_listing_images_private_when_inactive()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF OLD.listing_status = 'published'
     AND NEW.listing_status <> 'published' THEN
    UPDATE attachments
    SET visibility = 'private'
    WHERE listing_id = NEW.id
      AND attachment_type = 'listing_image'
      AND visibility = 'public';

  ELSIF OLD.listing_status <> 'published'
        AND NEW.listing_status = 'published' THEN
    -- A newly published or reactivated listing makes its approved listing
    -- images public again. Payment proofs are a different attachment type.
    UPDATE attachments
    SET visibility = 'public'
    WHERE listing_id = NEW.id
      AND attachment_type = 'listing_image'
      AND visibility = 'private';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER listings_hide_images_when_inactive
AFTER UPDATE OF listing_status ON listings
FOR EACH ROW
WHEN (OLD.listing_status IS DISTINCT FROM NEW.listing_status)
EXECUTE FUNCTION make_listing_images_private_when_inactive();

CREATE FUNCTION prepare_listing_period()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  source_request_id UUID;
  source_listing_status VARCHAR(30);
  current_period_status VARCHAR(20);
  current_period_end TIMESTAMPTZ;
  obligation_status VARCHAR(30);
  obligation_duration_months INTEGER;
  expected_period_number INTEGER;
BEGIN
  -- Serialize period creation for this listing.
  PERFORM 1
  FROM listings
  WHERE id = NEW.listing_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'The listing does not exist.';
  END IF;

  SELECT request_id, listing_status
    INTO source_request_id, source_listing_status
  FROM listings
  WHERE id = NEW.listing_id;

  IF source_listing_status IN ('sold', 'rented', 'withdrawn') THEN
    RAISE EXCEPTION 'A sold, rented, or withdrawn listing cannot receive a new publication period.';
  END IF;

  SELECT payment_status, duration_months
    INTO obligation_status, obligation_duration_months
  FROM payment_orders
  WHERE id = NEW.payment_order_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'The payment obligation does not exist.';
  END IF;

  IF obligation_status IS DISTINCT FROM 'paid' THEN
    RAISE EXCEPTION 'A publication period can only start after its payment obligation is fully paid.';
  END IF;

  IF obligation_duration_months IS DISTINCT FROM NEW.duration_months THEN
    RAISE EXCEPTION 'The publication period duration must match the fully paid obligation.';
  END IF;

  SELECT COALESCE(MAX(period_number), 0) + 1
    INTO expected_period_number
  FROM listing_periods
  WHERE listing_id = NEW.listing_id;

  IF NEW.period_number IS DISTINCT FROM expected_period_number THEN
    RAISE EXCEPTION 'The next period number for this listing must be %.', expected_period_number;
  END IF;

  IF NEW.period_number > 1
     AND EXISTS (
       SELECT 1 FROM listing_periods
       WHERE listing_id = NEW.listing_id
         AND period_status = 'scheduled'
     ) THEN
    RAISE EXCEPTION 'This listing already has a scheduled renewal period.';
  END IF;

  -- Period one must use the initial request obligation. Later periods must
  -- use renewal obligations tied to this listing.
  IF NEW.period_number = 1 THEN
    IF NOT EXISTS (
      SELECT 1
      FROM payment_orders po
      WHERE po.id = NEW.payment_order_id
        AND po.request_id = source_request_id
        AND po.listing_id IS NULL
    ) THEN
      RAISE EXCEPTION 'The first period must use the payment obligation belonging to the source request.';
    END IF;
  ELSE
    IF NOT EXISTS (
      SELECT 1
      FROM payment_orders po
      WHERE po.id = NEW.payment_order_id
        AND po.request_id IS NULL
        AND po.listing_id = NEW.listing_id
    ) THEN
      RAISE EXCEPTION 'A renewal period must use a payment obligation belonging to this listing.';
    END IF;
  END IF;

  -- First publication begins immediately. A paid early renewal is scheduled
  -- at the exact end of the current active period; a post-expiry renewal
  -- starts immediately. Paused periods must be reactivated before scheduling.
  IF NEW.period_number = 1 THEN
    IF NEW.period_status <> 'active' THEN
      RAISE EXCEPTION 'The initial publication period must start as active.';
    END IF;
    NEW.starts_at := NOW();
    NEW.ends_at := NEW.starts_at + make_interval(months => NEW.duration_months);
  ELSE
    SELECT period_status, ends_at
      INTO current_period_status, current_period_end
    FROM listing_periods
    WHERE listing_id = NEW.listing_id
      AND period_status IN ('active', 'paused')
    ORDER BY period_number DESC
    LIMIT 1
    FOR UPDATE;

    IF NEW.period_status = 'scheduled' THEN
      IF current_period_status IS DISTINCT FROM 'active' THEN
        RAISE EXCEPTION 'Early renewal can only be scheduled while the current period is active; reactivate a paused listing first.';
      END IF;
      NEW.starts_at := current_period_end;
      NEW.ends_at := NEW.starts_at + make_interval(months => NEW.duration_months);
    ELSIF NEW.period_status = 'active' THEN
      IF current_period_status IS NOT NULL THEN
        RAISE EXCEPTION 'A new immediate period cannot start while another period is active or paused.';
      END IF;
      NEW.starts_at := NOW();
      NEW.ends_at := NEW.starts_at + make_interval(months => NEW.duration_months);
    ELSE
      RAISE EXCEPTION 'A renewal period must be active after expiry or scheduled before expiry.';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER listing_periods_prepare
BEFORE INSERT ON listing_periods
FOR EACH ROW
EXECUTE FUNCTION prepare_listing_period();

CREATE FUNCTION manage_listing_period_pause()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  pause_duration BIGINT;
  current_listing_status VARCHAR(30);
BEGIN
  IF OLD.period_status = NEW.period_status THEN
    RETURN NEW;
  END IF;

  IF OLD.period_status IN ('completed', 'terminated') THEN
    RAISE EXCEPTION 'A completed or terminated publication period is final and cannot be changed.';
  END IF;

  IF OLD.period_status = 'active' AND NEW.period_status = 'paused' THEN
    NEW.paused_at := NOW();
    NEW.remaining_seconds :=
      GREATEST(0, FLOOR(EXTRACT(EPOCH FROM (OLD.ends_at - NEW.paused_at)))::BIGINT);

    IF NEW.remaining_seconds <= 0 THEN
      RAISE EXCEPTION 'An expired period cannot be paused; it must be renewed.';
    END IF;

  ELSIF OLD.period_status = 'paused' AND NEW.period_status = 'active' THEN
    IF OLD.remaining_seconds IS NULL OR OLD.remaining_seconds <= 0 THEN
      RAISE EXCEPTION 'No remaining publication time is available; a paid renewal is required.';
    END IF;

    pause_duration :=
      GREATEST(0, FLOOR(EXTRACT(EPOCH FROM (NOW() - OLD.paused_at)))::BIGINT);

    NEW.ends_at := NOW() + make_interval(secs => OLD.remaining_seconds);
    NEW.total_paused_seconds := OLD.total_paused_seconds + pause_duration;
    NEW.paused_at := NULL;
    NEW.remaining_seconds := NULL;

  ELSIF OLD.period_status = 'scheduled' AND NEW.period_status = 'active' THEN
    SELECT listing_status
      INTO current_listing_status
    FROM listings
    WHERE id = NEW.listing_id
    FOR UPDATE;

    IF current_listing_status IN ('sold', 'rented', 'withdrawn') THEN
      RAISE EXCEPTION 'A final listing cannot activate a scheduled renewal.';
    END IF;

    IF NEW.starts_at > NOW() THEN
      RAISE EXCEPTION 'A scheduled renewal cannot activate before its start time.';
    END IF;

    IF NOT EXISTS (
      SELECT 1 FROM listing_periods previous_period
      WHERE previous_period.listing_id = NEW.listing_id
        AND previous_period.period_number < NEW.period_number
        AND previous_period.period_status = 'completed'
        AND previous_period.ends_at <= NOW()
    ) THEN
      RAISE EXCEPTION 'A scheduled renewal can activate only after the previous period has completed.';
    END IF;

    NEW.starts_at := NOW();
    NEW.ends_at := NEW.starts_at + make_interval(months => NEW.duration_months);
    NEW.paused_at := NULL;
    NEW.remaining_seconds := NULL;

  ELSIF NEW.period_status = 'completed' THEN
    IF OLD.period_status <> 'active' OR OLD.ends_at > NOW() THEN
      RAISE EXCEPTION 'Only an active period that has reached its end can be completed.';
    END IF;
    NEW.paused_at := NULL;
    NEW.remaining_seconds := NULL;

  ELSIF NEW.period_status = 'terminated' THEN
    SELECT listing_status
      INTO current_listing_status
    FROM listings
    WHERE id = NEW.listing_id
    FOR UPDATE;

    IF current_listing_status NOT IN ('sold', 'rented', 'withdrawn') THEN
      RAISE EXCEPTION 'A publication period can be terminated only after the listing becomes sold, rented, or withdrawn.';
    END IF;
    NEW.paused_at := NULL;
    NEW.remaining_seconds := NULL;

  ELSE
    RAISE EXCEPTION 'Unsupported publication period status transition: % to %.',
      OLD.period_status, NEW.period_status;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER listing_periods_manage_pause
BEFORE UPDATE OF period_status ON listing_periods
FOR EACH ROW
EXECUTE FUNCTION manage_listing_period_pause();

CREATE FUNCTION protect_listing_period_integrity()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.id IS DISTINCT FROM OLD.id
     OR NEW.listing_id IS DISTINCT FROM OLD.listing_id
     OR NEW.period_number IS DISTINCT FROM OLD.period_number
     OR NEW.payment_order_id IS DISTINCT FROM OLD.payment_order_id
     OR NEW.duration_months IS DISTINCT FROM OLD.duration_months THEN
    RAISE EXCEPTION 'A publication period identity, payment obligation, and duration are permanent.';
  END IF;

  IF NEW.starts_at IS DISTINCT FROM OLD.starts_at
     OR NEW.ends_at IS DISTINCT FROM OLD.ends_at THEN
    IF NOT (
      (OLD.period_status = 'paused' AND NEW.period_status = 'active')
      OR
      (OLD.period_status = 'scheduled' AND NEW.period_status = 'active')
      OR
      (
        OLD.period_status = 'scheduled'
        AND NEW.period_status = 'scheduled'
        AND EXISTS (
          SELECT 1 FROM listing_periods active_period
          WHERE active_period.listing_id = NEW.listing_id
            AND active_period.period_status = 'active'
            AND active_period.ends_at = NEW.starts_at
        )
      )
    ) THEN
      RAISE EXCEPTION 'Publication period dates can change only during a valid reactivation or renewal reschedule.';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER listing_periods_protect_integrity
BEFORE UPDATE ON listing_periods
FOR EACH ROW
EXECUTE FUNCTION protect_listing_period_integrity();

CREATE FUNCTION reschedule_listing_renewal_after_resume()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF OLD.period_status = 'paused' AND NEW.period_status = 'active' THEN
    UPDATE listing_periods
    SET starts_at = NEW.ends_at,
        ends_at = NEW.ends_at + make_interval(months => duration_months)
    WHERE listing_id = NEW.listing_id
      AND period_status = 'scheduled';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER listing_periods_reschedule_renewal_after_resume
AFTER UPDATE OF period_status ON listing_periods
FOR EACH ROW
WHEN (OLD.period_status = 'paused' AND NEW.period_status = 'active')
EXECUTE FUNCTION reschedule_listing_renewal_after_resume();

-- Administrative pause/resume operations must acquire locks in the same order
-- as the scheduler and renewal preparation: listing first, period second.
-- Application roles should execute these functions rather than updating
-- listing_periods.period_status directly.
CREATE FUNCTION pause_listing_period(
  p_period_id UUID,
  p_actor_type VARCHAR(20) DEFAULT 'admin',
  p_actor_id UUID DEFAULT NULL,
  p_note TEXT DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
AS $$
DECLARE
  target_listing_id UUID;
BEGIN
  SELECT listing_id
    INTO target_listing_id
  FROM listing_periods
  WHERE id = p_period_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'The publication period does not exist.';
  END IF;

  PERFORM 1
  FROM listings
  WHERE id = target_listing_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'The listing for this publication period does not exist.';
  END IF;

  UPDATE listing_periods
  SET period_status = 'paused',
      last_actor_type = p_actor_type,
      last_actor_id = p_actor_id,
      last_change_note = p_note
  WHERE id = p_period_id
    AND listing_id = target_listing_id
    AND period_status = 'active';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Only the active publication period can be paused.';
  END IF;
END;
$$;

CREATE FUNCTION resume_listing_period(
  p_period_id UUID,
  p_actor_type VARCHAR(20) DEFAULT 'admin',
  p_actor_id UUID DEFAULT NULL,
  p_note TEXT DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
AS $$
DECLARE
  target_listing_id UUID;
BEGIN
  SELECT listing_id
    INTO target_listing_id
  FROM listing_periods
  WHERE id = p_period_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'The publication period does not exist.';
  END IF;

  PERFORM 1
  FROM listings
  WHERE id = target_listing_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'The listing for this publication period does not exist.';
  END IF;

  UPDATE listing_periods
  SET period_status = 'active',
      last_actor_type = p_actor_type,
      last_actor_id = p_actor_id,
      last_change_note = p_note
  WHERE id = p_period_id
    AND listing_id = target_listing_id
    AND period_status = 'paused';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Only a paused publication period can be resumed.';
  END IF;
END;
$$;

COMMENT ON FUNCTION pause_listing_period(UUID, VARCHAR, UUID, TEXT) IS
  'Pauses an active period after locking its listing first to preserve global row-lock order.';

COMMENT ON FUNCTION resume_listing_period(UUID, VARCHAR, UUID, TEXT) IS
  'Resumes a paused period after locking its listing first and shifts any scheduled renewal to the resumed period end.';

CREATE TABLE listing_period_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id UUID NOT NULL
    REFERENCES listings(id) ON DELETE RESTRICT,
  listing_period_id UUID NOT NULL
    REFERENCES listing_periods(id) ON DELETE RESTRICT,

  event_type VARCHAR(30) NOT NULL
    CHECK (event_type IN (
      'period_started',
      'renewal_scheduled',
      'renewal_started',
      'paused',
      'resumed',
      'completed',
      'terminated'
    )),

  occurred_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  actor_type VARCHAR(20) NOT NULL
    CHECK (actor_type IN ('applicant', 'admin', 'system')),
  actor_id UUID NULL,
  note TEXT NULL,
  event_data JSONB NOT NULL DEFAULT '{}'::JSONB
    CHECK (jsonb_typeof(event_data) = 'object'),

  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX listing_period_events_history_idx
  ON listing_period_events (listing_period_id, occurred_at);

CREATE INDEX listing_period_events_listing_idx
  ON listing_period_events (listing_id, occurred_at DESC);

CREATE FUNCTION record_listing_period_event()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  recorded_event_type VARCHAR(30);
BEGIN
  IF TG_OP = 'INSERT' THEN
    recorded_event_type := CASE
      WHEN NEW.period_number = 1 THEN 'period_started'
      WHEN NEW.period_status = 'scheduled' THEN 'renewal_scheduled'
      ELSE 'renewal_started'
    END;

    INSERT INTO listing_period_events (
      listing_id, listing_period_id, event_type,
      occurred_at, actor_type, actor_id, note, event_data
    )
    VALUES (
      NEW.listing_id, NEW.id, recorded_event_type,
      NOW(), NEW.last_actor_type, NEW.last_actor_id,
      NEW.last_change_note,
      jsonb_build_object(
        'period_number', NEW.period_number,
        'duration_months', NEW.duration_months,
        'starts_at', NEW.starts_at,
        'ends_at', NEW.ends_at
      )
    );

    RETURN NEW;
  END IF;

  IF OLD.period_status IS DISTINCT FROM NEW.period_status THEN
    recorded_event_type :=
      CASE
        WHEN OLD.period_status = 'scheduled' AND NEW.period_status = 'active' THEN 'renewal_started'
        WHEN OLD.period_status = 'paused' AND NEW.period_status = 'active' THEN 'resumed'
        WHEN NEW.period_status = 'paused' THEN 'paused'
        WHEN NEW.period_status = 'completed' THEN 'completed'
        WHEN NEW.period_status = 'terminated' THEN 'terminated'
      END;

    INSERT INTO listing_period_events (
      listing_id, listing_period_id, event_type,
      occurred_at, actor_type, actor_id, note, event_data
    )
    VALUES (
      NEW.listing_id, NEW.id, recorded_event_type,
      NOW(), NEW.last_actor_type, NEW.last_actor_id,
      NEW.last_change_note,
      jsonb_build_object(
        'previous_status', OLD.period_status,
        'new_status', NEW.period_status,
        'ends_at', NEW.ends_at,
        'remaining_seconds', NEW.remaining_seconds,
        'total_paused_seconds', NEW.total_paused_seconds
      )
    );
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER listing_periods_record_insert_event
AFTER INSERT ON listing_periods
FOR EACH ROW
EXECUTE FUNCTION record_listing_period_event();

CREATE TRIGGER listing_periods_record_status_event
AFTER UPDATE OF period_status ON listing_periods
FOR EACH ROW
EXECUTE FUNCTION record_listing_period_event();

-- Event rows are append-only: the audit trail cannot be edited or deleted.
CREATE FUNCTION validate_listing_period_event_owner()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM listing_periods lp
    WHERE lp.id = NEW.listing_period_id
      AND lp.listing_id = NEW.listing_id
  ) THEN
    RAISE EXCEPTION 'A period event must reference the listing that owns its period.';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER listing_period_events_validate_owner
BEFORE INSERT ON listing_period_events
FOR EACH ROW
EXECUTE FUNCTION validate_listing_period_event_owner();

CREATE FUNCTION prevent_listing_period_event_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION 'Listing period events are immutable and cannot be updated or deleted.';
END;
$$;

CREATE TRIGGER listing_period_events_immutable
BEFORE UPDATE OR DELETE ON listing_period_events
FOR EACH ROW
EXECUTE FUNCTION prevent_listing_period_event_mutation();

CREATE FUNCTION sync_listing_from_period()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  current_listing_status VARCHAR(30);
BEGIN
  SELECT listing_status
    INTO current_listing_status
  FROM listings
  WHERE id = NEW.listing_id
  FOR UPDATE;

  IF NEW.period_status = 'active' THEN
    UPDATE listings
    SET listing_status = CASE
          WHEN listing_status IN ('sold', 'rented', 'withdrawn') THEN listing_status
          ELSE 'published'
        END,
        first_published_at = COALESCE(first_published_at, NOW()),
        last_published_at = NOW(),
        expires_at = NEW.ends_at,
        updated_at = NOW()
    WHERE id = NEW.listing_id;

  ELSIF NEW.period_status = 'paused' THEN
    UPDATE listings
    SET listing_status = CASE
          WHEN listing_status IN ('sold', 'rented', 'withdrawn') THEN listing_status
          ELSE 'paused'
        END,
        expires_at = NEW.ends_at,
        updated_at = NOW()
    WHERE id = NEW.listing_id;

  ELSIF NEW.period_status = 'completed' THEN
    UPDATE listings
    SET listing_status = CASE
          WHEN listing_status IN ('sold', 'rented', 'withdrawn') THEN listing_status
          ELSE 'expired'
        END,
        expires_at = NEW.ends_at,
        updated_at = NOW()
    WHERE id = NEW.listing_id;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER listing_periods_sync_listing_after_insert
AFTER INSERT ON listing_periods
FOR EACH ROW
EXECUTE FUNCTION sync_listing_from_period();

CREATE TRIGGER listing_periods_sync_listing_after_status_change
AFTER UPDATE OF period_status ON listing_periods
FOR EACH ROW
WHEN (OLD.period_status IS DISTINCT FROM NEW.period_status)
EXECUTE FUNCTION sync_listing_from_period();

-- A scheduler/application job must call this function periodically.
-- Expired active periods are completed; paused periods retain their frozen
-- remaining time and are not expired merely because wall-clock time passes.
CREATE FUNCTION complete_expired_listing_periods()
RETURNS INTEGER
LANGUAGE plpgsql
AS $$
DECLARE
  completed_count INTEGER := 0;
  changed_count INTEGER := 0;
  affected_listing RECORD;
BEGIN
  -- Complete the current period and activate its scheduled successor in
  -- the same transaction. Locking the listing serializes this with renewal.
  FOR affected_listing IN
    SELECT l.id AS listing_id
    FROM listings l
    WHERE EXISTS (
      SELECT 1 FROM listing_periods lp
      WHERE lp.listing_id = l.id
        AND lp.period_status = 'active'
        AND lp.ends_at <= NOW()
    )
    ORDER BY l.id
    FOR UPDATE OF l
  LOOP
    UPDATE listing_periods
    SET period_status = 'completed',
        last_actor_type = 'system',
        last_actor_id = NULL,
        last_change_note = 'Publication period reached its scheduled end.'
    WHERE listing_id = affected_listing.listing_id
      AND period_status = 'active'
      AND ends_at <= NOW();
    GET DIAGNOSTICS changed_count = ROW_COUNT;
    completed_count := completed_count + changed_count;

    -- A listing marked sold, rented, or withdrawn must never be
    -- republished by an already scheduled renewal.
    UPDATE listing_periods
    SET period_status = 'terminated',
        last_actor_type = 'system',
        last_actor_id = NULL,
        last_change_note = 'Scheduled renewal cancelled because the listing is no longer available.'
    WHERE listing_id = affected_listing.listing_id
      AND period_status = 'scheduled'
      AND EXISTS (
        SELECT 1 FROM listings l
        WHERE l.id = affected_listing.listing_id
          AND l.listing_status IN ('sold', 'rented', 'withdrawn')
      );

    UPDATE listing_periods
    SET period_status = 'active',
        last_actor_type = 'system',
        last_actor_id = NULL,
        last_change_note = 'Scheduled renewal period activated automatically.'
    WHERE listing_id = affected_listing.listing_id
      AND period_status = 'scheduled'
      AND starts_at <= NOW()
      AND EXISTS (
        SELECT 1 FROM listings l
        WHERE l.id = affected_listing.listing_id
          AND l.listing_status NOT IN ('sold', 'rented', 'withdrawn')
      );
  END LOOP;
  RETURN completed_count;
END;
$$;

CREATE FUNCTION terminate_listing_periods_when_final()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.listing_status IN ('sold', 'rented', 'withdrawn')
     AND OLD.listing_status IS DISTINCT FROM NEW.listing_status THEN
    UPDATE listing_periods
    SET period_status = 'terminated',
        last_actor_type = 'system',
        last_actor_id = NULL,
        last_change_note = 'Publication period terminated because the listing reached a final status.'
    WHERE listing_id = NEW.id
      AND period_status IN ('active', 'paused', 'scheduled');
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER listings_terminate_periods_when_final
AFTER UPDATE OF listing_status ON listings
FOR EACH ROW
WHEN (
  OLD.listing_status IS DISTINCT FROM NEW.listing_status
  AND NEW.listing_status IN ('sold', 'rented', 'withdrawn')
)
EXECUTE FUNCTION terminate_listing_periods_when_final();

CREATE TRIGGER listings_set_updated_at
BEFORE UPDATE ON listings
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER listing_periods_set_updated_at
BEFORE UPDATE ON listing_periods
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

CREATE FUNCTION ensure_listing_has_initial_period()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM listing_periods lp
    WHERE lp.listing_id = NEW.id
      AND lp.period_number = 1
  ) THEN
    RAISE EXCEPTION 'A listing must be created together with its first paid publication period in the same transaction.';
  END IF;

  RETURN NEW;
END;
$$;

CREATE CONSTRAINT TRIGGER listings_require_initial_period
AFTER INSERT ON listings
DEFERRABLE INITIALLY DEFERRED
FOR EACH ROW
EXECUTE FUNCTION ensure_listing_has_initial_period();

COMMENT ON TABLE listings IS
  'One permanent published-listing record per accepted request. Renewals retain the same listing number and record.';

COMMENT ON COLUMN listings.first_published_at IS
  'Timestamp of the first actual publication; it is preserved across renewals and reactivations.';

COMMENT ON COLUMN listings.last_published_at IS
  'Timestamp of the latest publication, renewal, or reactivation.';

COMMENT ON COLUMN listings.expires_at IS
  'Convenience copy of the current publication period end; listing_periods retains the complete period history.';

COMMENT ON TABLE listing_sequences IS
  'Atomic per-category listing number counters. Numbers are never reused, including after withdrawal or expiry.';

COMMENT ON TABLE listing_periods IS
  'One row per paid publication period. Pauses freeze remaining time; early renewals are scheduled after the current active period and activated automatically.';

COMMENT ON COLUMN listing_periods.payment_order_id IS
  'The fully paid financial obligation for this exact initial or renewal publication period.';

COMMENT ON TABLE listing_period_events IS
  'Append-only audit events for period start, scheduled and activated renewal, pause, reactivation, completion, and termination.';

COMMENT ON FUNCTION complete_expired_listing_periods() IS
  'Must be invoked periodically by a trusted scheduler or application worker to complete active periods whose end time has passed.';
