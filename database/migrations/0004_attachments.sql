-- Al-Riwaq Al-Abyad
-- Listing images and private payment proofs.
-- Apply after 0001_core_tables.sql, 0002_request_details_and_revisions.sql,
-- and 0003_payment_orders_and_payments.sql.
-- This migration defines schema only. It does not create a live database,
-- connect the application, or configure a file-storage provider.

CREATE TABLE attachments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  -- Listing images are first attached to a request. After publication,
  -- the same stored file can also be linked to its published listing.
  request_id UUID NULL
    REFERENCES requests(id) ON DELETE RESTRICT,

  -- Payment proofs are attached to the exact external transfer record.
  payment_id UUID NULL
    REFERENCES payments(id) ON DELETE RESTRICT,

  -- The listings table is planned for a later migration. Its foreign key
  -- will be added when that table is introduced.
  listing_id UUID NULL,

  attachment_type VARCHAR(30) NOT NULL
    CHECK (attachment_type IN ('listing_image', 'payment_proof')),

  -- Files are private by default. Only approved listing images may become public.
  visibility VARCHAR(20) NOT NULL DEFAULT 'private'
    CHECK (visibility IN ('private', 'public')),

  file_name VARCHAR(255) NOT NULL,
  storage_path TEXT NOT NULL UNIQUE,
  mime_type VARCHAR(100) NOT NULL,
  file_size_bytes BIGINT NOT NULL
    CHECK (file_size_bytes > 0),

  is_primary BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order INTEGER NOT NULL DEFAULT 0
    CHECK (sort_order >= 0),

  uploaded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT attachments_type_target_check CHECK (
    (
      attachment_type = 'listing_image'
      AND payment_id IS NULL
      AND (request_id IS NOT NULL OR listing_id IS NOT NULL)
    )
    OR
    (
      attachment_type = 'payment_proof'
      AND request_id IS NULL
      AND payment_id IS NOT NULL
      AND listing_id IS NULL
      AND is_primary = FALSE
      AND visibility = 'private'
    )
  ),

  CONSTRAINT attachments_public_visibility_check CHECK (
    visibility <> 'public'
    OR (
      attachment_type = 'listing_image'
      AND listing_id IS NOT NULL
    )
  ),

  CONSTRAINT attachments_mime_type_check CHECK (
    (
      attachment_type = 'listing_image'
      AND mime_type IN ('image/jpeg', 'image/png', 'image/webp')
    )
    OR
    (
      attachment_type = 'payment_proof'
      AND mime_type IN (
        'image/jpeg',
        'image/png',
        'image/webp',
        'application/pdf'
      )
    )
  )
);

CREATE INDEX attachments_request_type_idx
  ON attachments (request_id, attachment_type, sort_order)
  WHERE request_id IS NOT NULL;

CREATE INDEX attachments_payment_id_idx
  ON attachments (payment_id)
  WHERE payment_id IS NOT NULL;

CREATE INDEX attachments_listing_type_idx
  ON attachments (listing_id, attachment_type, sort_order)
  WHERE listing_id IS NOT NULL;

-- At most one primary image per request and at most one primary image
-- per published listing. A request image may retain its request link
-- when it is also linked to the resulting listing.
CREATE UNIQUE INDEX attachments_one_primary_per_request_idx
  ON attachments (request_id)
  WHERE request_id IS NOT NULL
    AND attachment_type = 'listing_image'
    AND is_primary = TRUE;

CREATE UNIQUE INDEX attachments_one_primary_per_listing_idx
  ON attachments (listing_id)
  WHERE listing_id IS NOT NULL
    AND attachment_type = 'listing_image'
    AND is_primary = TRUE;

COMMENT ON TABLE attachments IS
  'File metadata for listing images and private payment proofs. File bytes are stored outside PostgreSQL.';

COMMENT ON COLUMN attachments.attachment_type IS
  'The file purpose: listing_image or payment_proof.';

COMMENT ON COLUMN attachments.visibility IS
  'Access classification. Payment proofs are constrained to private; listing images are private until explicitly approved for a published listing.';

COMMENT ON COLUMN attachments.storage_path IS
  'Private storage object path, not a permanent public URL. Access should be mediated by the application/storage authorization layer.';

COMMENT ON COLUMN attachments.listing_id IS
  'Reserved for linking an approved listing image to its published listing; the foreign key is added with the future listings table.';

COMMENT ON COLUMN attachments.file_size_bytes IS
  'Actual file size in bytes. Upload-size limits and content inspection must also be enforced by the application/storage layer.';
