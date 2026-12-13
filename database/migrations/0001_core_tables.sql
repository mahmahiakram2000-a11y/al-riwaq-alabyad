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
BEGIN
  SELECT type INTO category_type
  FROM categories
  WHERE id = NEW.category_id;

  IF category_type IS DISTINCT FROM 'section' THEN
    RAISE EXCEPTION 'A request must reference a section, not a group.';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER requests_validate_category
BEFORE INSERT OR UPDATE OF category_id
ON requests
FOR EACH ROW
EXECUTE FUNCTION validate_request_category();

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
