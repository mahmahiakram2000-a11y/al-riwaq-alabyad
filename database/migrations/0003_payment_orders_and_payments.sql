-- Al-Riwaq Al-Abyad
-- Payment obligations and external transfer records.
-- Apply after 0001_core_tables.sql and 0002_request_details_and_revisions.sql.
-- This migration defines database structure only; it does not connect the app
-- to a live database or process electronic payments.

CREATE TABLE payment_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  -- Exactly one source is associated with an obligation:
  -- an initial publication request now, or a published listing renewal later.
  request_id UUID NULL UNIQUE
    REFERENCES requests(id) ON DELETE RESTRICT,
  -- The listings table is planned in a later migration. Its foreign key will
  -- be added in that migration; the XOR constraint is already enforced here.
  listing_id UUID NULL,

  duration_months INTEGER NOT NULL
    CHECK (duration_months IN (6, 12)),
  base_amount_dzd BIGINT NOT NULL
    CHECK (base_amount_dzd > 0),
  discount_amount_dzd BIGINT NOT NULL DEFAULT 0
    CHECK (discount_amount_dzd >= 0),
  total_amount_dzd BIGINT NOT NULL
    CHECK (
      total_amount_dzd > 0
      AND total_amount_dzd = base_amount_dzd - discount_amount_dzd
    ),

  payment_status VARCHAR(30) NOT NULL DEFAULT 'awaiting_payment'
    CHECK (payment_status IN (
      'awaiting_payment',
      'partially_paid',
      'paid',
      'cancelled'
    )),

  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT payment_orders_exactly_one_source_check CHECK (
    (request_id IS NOT NULL AND listing_id IS NULL)
    OR
    (request_id IS NULL AND listing_id IS NOT NULL)
  ),
  CONSTRAINT payment_orders_discount_limit_check CHECK (
    discount_amount_dzd < base_amount_dzd
  )
);

CREATE INDEX payment_orders_listing_id_idx
  ON payment_orders (listing_id)
  WHERE listing_id IS NOT NULL;

CREATE INDEX payment_orders_status_created_idx
  ON payment_orders (payment_status, created_at DESC);

CREATE TABLE payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  payment_order_id UUID NOT NULL
    REFERENCES payment_orders(id) ON DELETE RESTRICT,

  amount_claimed_dzd BIGINT NOT NULL
    CHECK (amount_claimed_dzd > 0),
  payment_method VARCHAR(30) NOT NULL
    CHECK (payment_method IN (
      'bank_transfer',
      'postal_transfer',
      'other'
    )),
  transfer_reference VARCHAR(180) NULL,
  transfer_date TIMESTAMPTZ NULL,
  proof_submitted_at TIMESTAMPTZ NULL,

  -- Only this verified amount contributes to the obligation's paid total.
  verified_amount_dzd BIGINT NOT NULL DEFAULT 0
    CHECK (
      verified_amount_dzd >= 0
      AND verified_amount_dzd <= amount_claimed_dzd
    ),
  payment_status VARCHAR(30) NOT NULL DEFAULT 'awaiting_proof'
    CHECK (payment_status IN (
      'awaiting_proof',
      'awaiting_verification',
      'verified',
      'partially_verified',
      'rejected',
      'cancelled'
    )),

  verified_at TIMESTAMPTZ NULL,
  -- References the future admin_users table; FK is added when that table exists.
  verified_by UUID NULL,
  admin_notes TEXT NULL,

  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT payments_verification_state_check CHECK (
    (
      payment_status IN ('awaiting_proof', 'awaiting_verification', 'rejected', 'cancelled')
      AND verified_amount_dzd = 0
      AND verified_at IS NULL
      AND verified_by IS NULL
    )
    OR
    (
      payment_status = 'verified'
      AND verified_amount_dzd = amount_claimed_dzd
      AND verified_at IS NOT NULL
      AND verified_by IS NOT NULL
    )
    OR
    (
      payment_status = 'partially_verified'
      AND verified_amount_dzd > 0
      AND verified_amount_dzd < amount_claimed_dzd
      AND verified_at IS NOT NULL
      AND verified_by IS NOT NULL
    )
  )
);

CREATE INDEX payments_order_created_idx
  ON payments (payment_order_id, created_at);

CREATE INDEX payments_status_created_idx
  ON payments (payment_status, created_at DESC);

-- Acquire the obligation lock before the payment row reaches its foreign-key
-- checks. This serializes concurrent transfers for the same obligation.
CREATE FUNCTION lock_payment_order_before_payment_write()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  current_order_status VARCHAR(30);
BEGIN
  SELECT payment_status
    INTO current_order_status
  FROM payment_orders
  WHERE id = NEW.payment_order_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Payment obligation does not exist.';
  END IF;

  IF current_order_status = 'cancelled' THEN
    RAISE EXCEPTION 'Cannot add or modify payments for a cancelled obligation.';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER payments_lock_order_before_write
BEFORE INSERT OR UPDATE ON payments
FOR EACH ROW
EXECUTE FUNCTION lock_payment_order_before_payment_write();

-- Serialize payment changes per obligation, prevent overpayment, and derive
-- the obligation status from the sum of verified amounts only.
CREATE FUNCTION refresh_payment_order_status()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  affected_order_id UUID;
  order_total BIGINT;
  verified_total BIGINT;
  current_order_status VARCHAR(30);
BEGIN
  IF TG_OP = 'DELETE' THEN
    affected_order_id := OLD.payment_order_id;
  ELSE
    affected_order_id := NEW.payment_order_id;
  END IF;

  -- Lock the obligation so concurrent verification attempts cannot
  -- independently pass the remaining-balance check.
  SELECT total_amount_dzd, payment_status
    INTO order_total, current_order_status
  FROM payment_orders
  WHERE id = affected_order_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Payment obligation does not exist.';
  END IF;

  IF current_order_status = 'cancelled'
     AND TG_OP <> 'DELETE' THEN
    RAISE EXCEPTION 'Cannot add or modify payments for a cancelled obligation.';
  END IF;

  SELECT COALESCE(SUM(verified_amount_dzd), 0)
    INTO verified_total
  FROM payments
  WHERE payment_order_id = affected_order_id
    AND payment_status IN ('verified', 'partially_verified');

  IF verified_total > order_total THEN
    RAISE EXCEPTION
      'Verified payments (%) exceed the obligation amount (%).',
      verified_total, order_total;
  END IF;

  UPDATE payment_orders
  SET payment_status = CASE
        WHEN verified_total = 0 THEN 'awaiting_payment'
        WHEN verified_total < order_total THEN 'partially_paid'
        ELSE 'paid'
      END,
      updated_at = NOW()
  WHERE id = affected_order_id
    AND payment_status <> 'cancelled';

  RETURN CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END;
END;
$$;

CREATE TRIGGER payments_refresh_order_after_insert
AFTER INSERT ON payments
FOR EACH ROW
EXECUTE FUNCTION refresh_payment_order_status();

CREATE TRIGGER payments_refresh_order_after_update
AFTER UPDATE OF payment_order_id, payment_status, verified_amount_dzd
ON payments
FOR EACH ROW
EXECUTE FUNCTION refresh_payment_order_status();

-- A transfer record must not be moved to another obligation or deleted;
-- rejected/cancelled records remain available for the financial audit trail.
CREATE FUNCTION protect_payment_record_identity()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'Payment records cannot be deleted; cancel or reject the record instead.';
  END IF;

  IF NEW.id IS DISTINCT FROM OLD.id
     OR NEW.payment_order_id IS DISTINCT FROM OLD.payment_order_id THEN
    RAISE EXCEPTION 'A payment record cannot be moved to another payment obligation.';
  END IF;

  IF NEW.verified_amount_dzd < OLD.verified_amount_dzd THEN
    RAISE EXCEPTION 'A verified transfer amount cannot be reduced or reversed.';
  END IF;

  IF OLD.payment_status = 'verified'
     AND (
       NEW.payment_status IS DISTINCT FROM OLD.payment_status
       OR NEW.verified_amount_dzd IS DISTINCT FROM OLD.verified_amount_dzd
       OR NEW.verified_at IS DISTINCT FROM OLD.verified_at
       OR NEW.verified_by IS DISTINCT FROM OLD.verified_by
     ) THEN
    RAISE EXCEPTION 'A fully verified transfer cannot be reversed or have its verification changed.';
  END IF;

  IF OLD.verified_amount_dzd > 0
     AND NEW.amount_claimed_dzd IS DISTINCT FROM OLD.amount_claimed_dzd THEN
    RAISE EXCEPTION 'The claimed amount cannot change after any amount has been verified.';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER payments_protect_identity
BEFORE UPDATE OR DELETE ON payments
FOR EACH ROW
EXECUTE FUNCTION protect_payment_record_identity();

-- Financial obligations are immutable in source and value after transfers
-- exist. Cancellation is allowed only when no transfer is still pending or
-- verified; a cancelled obligation cannot be reopened.
CREATE FUNCTION protect_payment_order_integrity()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  verified_total BIGINT;
  expected_status VARCHAR(30);
  has_open_payments BOOLEAN;
BEGIN
  IF NEW.id IS DISTINCT FROM OLD.id
     OR NEW.request_id IS DISTINCT FROM OLD.request_id
     OR NEW.listing_id IS DISTINCT FROM OLD.listing_id THEN
    RAISE EXCEPTION 'A payment obligation cannot be reassigned to another source.';
  END IF;

  IF EXISTS (
    SELECT 1 FROM payments p
    WHERE p.payment_order_id = OLD.id
  ) AND (
    NEW.duration_months IS DISTINCT FROM OLD.duration_months
    OR NEW.base_amount_dzd IS DISTINCT FROM OLD.base_amount_dzd
    OR NEW.discount_amount_dzd IS DISTINCT FROM OLD.discount_amount_dzd
    OR NEW.total_amount_dzd IS DISTINCT FROM OLD.total_amount_dzd
  ) THEN
    RAISE EXCEPTION 'A payment obligation amount or duration cannot change after transfer records exist.';
  END IF;

  IF OLD.payment_status = 'cancelled'
     AND NEW.payment_status <> 'cancelled' THEN
    RAISE EXCEPTION 'A cancelled payment obligation cannot be reopened.';
  END IF;

  IF NEW.payment_status = 'cancelled'
     AND OLD.payment_status <> 'cancelled' THEN
    SELECT EXISTS (
      SELECT 1
      FROM payments p
      WHERE p.payment_order_id = OLD.id
        AND p.payment_status NOT IN ('rejected', 'cancelled')
    )
    INTO has_open_payments;

    IF has_open_payments THEN
      RAISE EXCEPTION 'An obligation cannot be cancelled while a transfer is pending or verified.';
    END IF;
  ELSE
    SELECT COALESCE(SUM(p.verified_amount_dzd), 0)
      INTO verified_total
    FROM payments p
    WHERE p.payment_order_id = OLD.id
      AND p.payment_status IN ('verified', 'partially_verified');

    expected_status := CASE
      WHEN verified_total = 0 THEN 'awaiting_payment'
      WHEN verified_total < NEW.total_amount_dzd THEN 'partially_paid'
      ELSE 'paid'
    END;

    IF NEW.payment_status IS DISTINCT FROM expected_status THEN
      RAISE EXCEPTION 'Payment obligation status must match the verified transfer total (%).', expected_status;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER payment_orders_protect_integrity
BEFORE UPDATE ON payment_orders
FOR EACH ROW
EXECUTE FUNCTION protect_payment_order_integrity();

CREATE TRIGGER payment_orders_set_updated_at
BEFORE UPDATE ON payment_orders
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER payments_set_updated_at
BEFORE UPDATE ON payments
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

COMMENT ON TABLE payment_orders IS
  'A fixed financial obligation for an initial request or a future listing renewal; one obligation has one or more external transfer records.';

COMMENT ON COLUMN payment_orders.listing_id IS
  'Reserved for linking renewal obligations to listings; its foreign key is added when the listings table is introduced.';

COMMENT ON TABLE payments IS
  'Individual external bank/postal transfer records; only verified_amount_dzd contributes to the obligation total.';

COMMENT ON COLUMN payments.verified_by IS
  'Administrative user who verified receipt; foreign key is added with the admin_users table.';

COMMENT ON COLUMN payments.proof_submitted_at IS
  'Timestamp when the private transfer proof is submitted; the proof file itself is stored in attachments.';
