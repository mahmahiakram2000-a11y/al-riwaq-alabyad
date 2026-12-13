-- Al-Riwaq Al-Abyad
-- Core database foundation (PostgreSQL)
-- This file defines the first three agreed tables only.
-- It does not connect the application to a database or create a live database.

CREATE SEQUENCE IF NOT EXISTS request_number_seq
  START WITH 1
  INCREMENT BY 1
  NO MINVALUE
  NO MAXVALUE
  CACHE 1;

CREATE TABLE categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(180) NOT NULL,
  slug VARCHAR(180) NOT NULL UNIQUE,
  type VARCHAR(20) NOT NULL
    CHECK (type IN ('group', 'section')),
  parent_id UUID NULL REFERENCES categories(id) ON DELETE RESTRICT,
  code VARCHAR(2) NULL,
  description TEXT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  is_visible BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT categories_type_parent_code_check CHECK (
    (type = 'group' AND parent_id IS NULL AND code IS NULL)
    OR
    (type = 'section' AND parent_id IS NOT NULL AND code IS NOT NULL)
  ),
  CONSTRAINT categories_code_format_check CHECK (
    code IS NULL OR code ~ '^[A-Z]{2}$'
  )
);

CREATE UNIQUE INDEX categories_code_unique
  ON categories (code)
  WHERE code IS NOT NULL;

CREATE INDEX categories_parent_sort_idx
  ON categories (parent_id, sort_order);

CREATE FUNCTION validate_category_parent()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  parent_type VARCHAR(20);
BEGIN
  IF NEW.type = 'section' THEN
    SELECT type INTO parent_type
    FROM categories
    WHERE id = NEW.parent_id;

    IF parent_type IS DISTINCT FROM 'group' THEN
      RAISE EXCEPTION 'A section must belong to an existing group.';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER categories_validate_parent
BEFORE INSERT OR UPDATE OF type, parent_id, code
ON categories
FOR EACH ROW
EXECUTE FUNCTION validate_category_parent();

-- Preserve category identity and prevent invalid structural changes.
CREATE FUNCTION protect_category_integrity()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF OLD.type = 'group'
     AND NEW.type = 'section'
     AND EXISTS (
       SELECT 1 FROM categories child
       WHERE child.parent_id = OLD.id
     ) THEN
    RAISE EXCEPTION 'A group containing sections cannot be converted into a section.';
  END IF;

  IF OLD.type IS DISTINCT FROM NEW.type
     AND EXISTS (
       SELECT 1 FROM requests r
       WHERE r.category_id = OLD.id
     ) THEN
    RAISE EXCEPTION 'A category type cannot change after requests reference it.';
  END IF;

  IF OLD.code IS DISTINCT FROM NEW.code
     AND OLD.code IS NOT NULL THEN
    RAISE EXCEPTION 'A section code is permanent once assigned.';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER categories_protect_integrity
BEFORE UPDATE OF type, code
ON categories
FOR EACH ROW
EXECUTE FUNCTION protect_category_integrity();

CREATE TABLE applicants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name VARCHAR(180) NOT NULL,
  phone_number VARCHAR(40) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Phone numbers are indexed for administrative matching, but are not unique:
-- a phone may be shared, changed, or entered by more than one applicant.
CREATE INDEX applicants_phone_number_idx
  ON applicants (phone_number);

CREATE TABLE requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  request_number VARCHAR(20) NOT NULL UNIQUE
    DEFAULT (
      'REQ-' || LPAD(NEXTVAL('request_number_seq')::TEXT, 5, '0')
    ),
  applicant_id UUID NOT NULL
    REFERENCES applicants(id) ON DELETE RESTRICT,
  category_id UUID NOT NULL
    REFERENCES categories(id) ON DELETE RESTRICT,

  -- Immutable applicant details as submitted with this particular request.
  applicant_name_snapshot VARCHAR(180) NOT NULL,
  applicant_phone_snapshot VARCHAR(40) NOT NULL,
  applicant_role VARCHAR(30) NOT NULL
    CHECK (applicant_role IN ('owner', 'authorized_agent', 'co_owner')),

  -- Immutable category labels preserve the historical classification
  -- if the section is renamed or moved to another group later.
  group_name_snapshot VARCHAR(180) NOT NULL,
  category_name_snapshot VARCHAR(180) NOT NULL,
  category_code_snapshot VARCHAR(2) NOT NULL
    CHECK (category_code_snapshot ~ '^[A-Z]{2}$'),

  request_status VARCHAR(40) NOT NULL DEFAULT 'new'
    CHECK (request_status IN (
      'new',
      'under_review',
      'requires_changes',
      'approved',
      'rejected'
    )),
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  reviewed_at TIMESTAMPTZ NULL,
  admin_notes TEXT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX requests_applicant_id_idx
  ON requests (applicant_id);

CREATE INDEX requests_category_submitted_idx
  ON requests (category_id, submitted_at DESC);

CREATE INDEX requests_status_submitted_idx
  ON requests (request_status, submitted_at DESC);

CREATE FUNCTION validate_request_category()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  category_type VARCHAR(20);
  category_active BOOLEAN;
  parent_active BOOLEAN;
  category_name VARCHAR(180);
  category_code VARCHAR(2);
  parent_name VARCHAR(180);
  applicant_name VARCHAR(180);
  applicant_phone VARCHAR(40);
BEGIN
  -- Existing requests remain editable for administrative review when a
  -- category is later deactivated. Revalidate only new requests or a
  -- deliberate change to their category.
  IF TG_OP = 'UPDATE'
     AND NEW.category_id IS NOT DISTINCT FROM OLD.category_id THEN
    RETURN NEW;
  END IF;

  SELECT c.type, c.is_active, p.is_active,
         c.name, c.code, p.name
    INTO category_type, category_active, parent_active,
         category_name, category_code, parent_name
  FROM categories c
  LEFT JOIN categories p ON p.id = c.parent_id
  WHERE c.id = NEW.category_id;

  IF category_type IS DISTINCT FROM 'section' THEN
    RAISE EXCEPTION 'A request must reference a section, not a group.';
  END IF;

  IF category_active IS DISTINCT FROM TRUE
     OR parent_active IS DISTINCT FROM TRUE THEN
    RAISE EXCEPTION 'New requests are not accepted for an inactive section or its inactive group.';
  END IF;

  SELECT full_name, phone_number
    INTO applicant_name, applicant_phone
  FROM applicants
  WHERE id = NEW.applicant_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'The request applicant does not exist.';
  END IF;

  -- Capture canonical applicant and category data at submission time.
  -- Never trust client-supplied snapshots for these historical fields.
  NEW.applicant_name_snapshot := applicant_name;
  NEW.applicant_phone_snapshot := applicant_phone;
  NEW.group_name_snapshot := parent_name;
  NEW.category_name_snapshot := category_name;
  NEW.category_code_snapshot := category_code;

  RETURN NEW;
END;
$$;

CREATE TRIGGER requests_validate_category
BEFORE INSERT OR UPDATE OF category_id
ON requests
FOR EACH ROW
EXECUTE FUNCTION validate_request_category();

-- Request identifiers and submitted snapshots describe the original
-- submission and must not be rewritten during later administrative work.
CREATE FUNCTION protect_request_submission_snapshot()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.request_number IS DISTINCT FROM OLD.request_number
     OR NEW.category_id IS DISTINCT FROM OLD.category_id
     OR NEW.applicant_name_snapshot IS DISTINCT FROM OLD.applicant_name_snapshot
     OR NEW.applicant_phone_snapshot IS DISTINCT FROM OLD.applicant_phone_snapshot
     OR NEW.applicant_role IS DISTINCT FROM OLD.applicant_role
     OR NEW.group_name_snapshot IS DISTINCT FROM OLD.group_name_snapshot
     OR NEW.category_name_snapshot IS DISTINCT FROM OLD.category_name_snapshot
     OR NEW.category_code_snapshot IS DISTINCT FROM OLD.category_code_snapshot
     OR NEW.submitted_at IS DISTINCT FROM OLD.submitted_at THEN
    RAISE EXCEPTION 'The request number and original submission snapshots are immutable.';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER requests_protect_submission_snapshot
BEFORE UPDATE ON requests
FOR EACH ROW
EXECUTE FUNCTION protect_request_submission_snapshot();

CREATE FUNCTION set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

CREATE TRIGGER categories_set_updated_at
BEFORE UPDATE ON categories
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER applicants_set_updated_at
BEFORE UPDATE ON applicants
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER requests_set_updated_at
BEFORE UPDATE ON requests
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();
