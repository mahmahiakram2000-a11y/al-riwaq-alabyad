-- Al-Riwaq Al-Abyad
-- Request details and immutable revision history.
-- Apply after 0001_core_tables.sql.
-- This migration creates schema only; it does not connect the app to a live database.

CREATE TABLE request_details (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id UUID NOT NULL UNIQUE
    REFERENCES requests(id) ON DELETE RESTRICT,

  -- Identifies the form definition used to validate this payload.
  schema_version INTEGER NOT NULL DEFAULT 1
    CHECK (schema_version > 0),

  -- Shared and section-specific answers are kept separate.
  -- Both keys must exist and each value must be a JSON object.
  details JSONB NOT NULL
    CHECK (
      jsonb_typeof(details) = 'object'
      AND details ? 'common'
      AND details ? 'specific'
      AND jsonb_typeof(details -> 'common') = 'object'
      AND jsonb_typeof(details -> 'specific') = 'object'
    ),

  -- Supplied by the application on each content save.
  -- The database trigger copies these values into the immutable revision.
  revision_actor_type VARCHAR(20) NOT NULL DEFAULT 'applicant'
    CHECK (revision_actor_type IN ('applicant', 'admin', 'system')),
  revision_change_note TEXT NULL,

  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE request_revisions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id UUID NOT NULL
    REFERENCES requests(id) ON DELETE RESTRICT,
  revision_number INTEGER NOT NULL
    CHECK (revision_number > 0),
  schema_version INTEGER NOT NULL
    CHECK (schema_version > 0),
  details_snapshot JSONB NOT NULL
    CHECK (
      jsonb_typeof(details_snapshot) = 'object'
      AND details_snapshot ? 'common'
      AND details_snapshot ? 'specific'
      AND jsonb_typeof(details_snapshot -> 'common') = 'object'
      AND jsonb_typeof(details_snapshot -> 'specific') = 'object'
    ),
  actor_type VARCHAR(20) NOT NULL
    CHECK (actor_type IN ('applicant', 'admin', 'system')),
  change_note TEXT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT request_revisions_number_unique
    UNIQUE (request_id, revision_number)
);

CREATE INDEX request_revisions_request_created_idx
  ON request_revisions (request_id, created_at DESC);

-- Keep the current details row attached to its original request.
-- Content may be revised, but the row identity and request ownership are stable.
CREATE FUNCTION protect_request_details_identity()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'Current request details cannot be deleted; retain the request and its revision history.';
  END IF;

  IF NEW.id IS DISTINCT FROM OLD.id
     OR NEW.request_id IS DISTINCT FROM OLD.request_id THEN
    RAISE EXCEPTION 'A request details record cannot be moved to another request or have its identity changed.';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER request_details_protect_identity
BEFORE UPDATE OR DELETE ON request_details
FOR EACH ROW
EXECUTE FUNCTION protect_request_details_identity();

-- Create a full historical snapshot automatically whenever the details
-- are first inserted or their content/form version changes.
CREATE FUNCTION record_request_details_revision()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  next_revision_number INTEGER;
BEGIN
  -- Serialize revision numbering for this request.
  PERFORM 1
  FROM requests
  WHERE id = NEW.request_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Cannot create request details for a missing request.';
  END IF;

  SELECT COALESCE(MAX(revision_number), 0) + 1
    INTO next_revision_number
  FROM request_revisions
  WHERE request_id = NEW.request_id;

  INSERT INTO request_revisions (
    request_id,
    revision_number,
    schema_version,
    details_snapshot,
    actor_type,
    change_note
  )
  VALUES (
    NEW.request_id,
    next_revision_number,
    NEW.schema_version,
    NEW.details,
    NEW.revision_actor_type,
    NEW.revision_change_note
  );

  RETURN NEW;
END;
$$;

CREATE TRIGGER request_details_record_first_revision
AFTER INSERT ON request_details
FOR EACH ROW
EXECUTE FUNCTION record_request_details_revision();

CREATE TRIGGER request_details_record_changed_revision
AFTER UPDATE OF details, schema_version ON request_details
FOR EACH ROW
WHEN (
  OLD.details IS DISTINCT FROM NEW.details
  OR OLD.schema_version IS DISTINCT FROM NEW.schema_version
)
EXECUTE FUNCTION record_request_details_revision();

CREATE TRIGGER request_details_set_updated_at
BEFORE UPDATE ON request_details
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

-- Historical revisions are append-only: they cannot be edited or deleted.
CREATE FUNCTION prevent_request_revision_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION 'Request revision history is immutable.';
END;
$$;

CREATE TRIGGER request_revisions_prevent_update
BEFORE UPDATE OR DELETE ON request_revisions
FOR EACH ROW
EXECUTE FUNCTION prevent_request_revision_mutation();

COMMENT ON TABLE request_details IS
  'Current form answers for a request; shared and section-specific data are stored separately in JSONB.';

COMMENT ON COLUMN request_details.schema_version IS
  'Version of the section form schema used to validate the current details.';

COMMENT ON COLUMN request_details.revision_actor_type IS
  'Actor responsible for the next content save; copied to request_revisions by the database trigger.';

COMMENT ON TABLE request_revisions IS
  'Immutable full snapshots of request details, created automatically on initial insert and each content/schema change.';
