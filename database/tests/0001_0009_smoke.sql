-- Isolated integration smoke tests for migrations 0001 through 0011.
-- Run only against a disposable PostgreSQL test database.
BEGIN;

DO $$
DECLARE
  v_group_id UUID;
  v_section_id UUID;
  v_group_name VARCHAR(180);
  v_section_name VARCHAR(180);
  v_snapshot_applicant VARCHAR(180);
  v_snapshot_phone VARCHAR(40);
  v_snapshot_group VARCHAR(180);
  v_snapshot_section VARCHAR(180);
  v_snapshot_code VARCHAR(2);
  v_code VARCHAR(2);
  v_applicant_id UUID;
  v_other_applicant_id UUID;
  v_blocked_applicant_id UUID;
  v_request_id UUID;
  v_other_request_id UUID;
  v_payment_order_id UUID;
  v_payment_id UUID;
  v_listing_id UUID;
  v_listing_number VARCHAR(20);
  v_period_id UUID;
  v_renewal_order_id UUID;
  v_renewal_payment_id UUID;
  v_scheduled_period_id UUID;
  v_attachment_id UUID;
  v_revision_id UUID;
  v_event_id UUID;
  v_count INTEGER;
  v_status VARCHAR(30);
  v_visibility VARCHAR(20);
  v_start TIMESTAMPTZ;
  v_end TIMESTAMPTZ;
  v_rejected BOOLEAN;
  v_admin_id UUID;
  v_owner_role_id UUID;
  v_price_setting_id UUID;
  v_promotion_id UUID;
  v_price_order_id UUID;
  v_configuration_count INTEGER;
  v_job_count INTEGER;
  v_outbox_count INTEGER;
  v_job_id UUID;
  v_attempt_id UUID;
  v_previous_attempt_id UUID;
  v_delivery_status VARCHAR(20);
  v_job_status VARCHAR(20);
  v_dispatch_ready BOOLEAN;
  v_dispatch_decision VARCHAR(40);
  v_recipient_phone VARCHAR(40);
  v_dispatch_count INTEGER;
  v_lease_expires_at TIMESTAMPTZ;
  v_claimed_type VARCHAR(40);
BEGIN
  INSERT INTO admin_users (email, display_name, auth_provider, auth_subject)
  VALUES ('owner-test@example.invalid', 'Integration Test Owner', 'other', 'test-owner-subject')
  RETURNING id INTO v_admin_id;

  SELECT id INTO v_owner_role_id
  FROM admin_roles
  WHERE role_key = 'owner';

  INSERT INTO admin_user_roles (admin_user_id, admin_role_id)
  VALUES (v_admin_id, v_owner_role_id);

  PERFORM set_config('app.admin_user_id', v_admin_id::TEXT, TRUE);
  PERFORM set_config('app.status_change_reason', 'PostgreSQL integration test', TRUE);

  IF (SELECT count(*) FROM admin_role_permissions WHERE admin_role_id = v_owner_role_id)
     <> (SELECT count(*) FROM admin_permissions) THEN
    RAISE EXCEPTION 'The owner role does not have every defined permission.';
  END IF;
  SELECT parent.id, section.id, parent.name, section.name, section.code
    INTO v_group_id, v_section_id, v_group_name, v_section_name, v_code
  FROM categories section
  JOIN categories parent ON parent.id = section.parent_id
  WHERE section.type = 'section'
    AND section.code = 'LU'
    AND parent.type = 'group';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'The seeded LU section and its parent group are missing.';
  END IF;

  INSERT INTO applicants (full_name, phone_number)
  VALUES ('PostgreSQL Test Applicant', '+213000000001')
  RETURNING id INTO v_applicant_id;

  INSERT INTO requests (
    applicant_id, category_id,
    applicant_name_snapshot, applicant_phone_snapshot, applicant_role,
    group_name_snapshot, category_name_snapshot, category_code_snapshot,
    request_status
  )
  VALUES (
    v_applicant_id, v_section_id,
    'Incorrect client snapshot', '+213000000099', 'owner',
    'Incorrect group snapshot', 'Incorrect section snapshot', 'ZZ',
    'approved'
  )
  RETURNING id INTO v_request_id;

  SELECT applicant_name_snapshot, applicant_phone_snapshot,
         group_name_snapshot, category_name_snapshot, category_code_snapshot
    INTO v_snapshot_applicant, v_snapshot_phone,
         v_snapshot_group, v_snapshot_section, v_snapshot_code
  FROM requests
  WHERE id = v_request_id;

  IF v_snapshot_applicant <> 'PostgreSQL Test Applicant'
     OR v_snapshot_phone <> '+213000000001'
     OR v_snapshot_group <> v_group_name
     OR v_snapshot_section <> v_section_name
     OR v_snapshot_code <> v_code THEN
    RAISE EXCEPTION 'Request snapshots were not populated from their canonical source records.';
  END IF;

  INSERT INTO request_details (request_id, details)
  VALUES (
    v_request_id,
    '{"common":{"area_m2":500},"specific":{"frontage_m":20}}'::JSONB
  );

  UPDATE request_details
  SET details = '{"common":{"area_m2":520},"specific":{"frontage_m":21}}'::JSONB,
      revision_actor_type = 'admin',
      revision_change_note = 'Integration test revision'
  WHERE request_id = v_request_id;

  SELECT count(*) INTO v_count
  FROM request_revisions
  WHERE request_id = v_request_id;

  IF v_count <> 2 THEN
    RAISE EXCEPTION 'Expected two immutable request revisions, found %.', v_count;
  END IF;

  SELECT id INTO v_revision_id
  FROM request_revisions
  WHERE request_id = v_request_id
    AND revision_number = 1;

  v_rejected := FALSE;
  BEGIN
    UPDATE request_revisions
    SET change_note = 'Attempted mutation'
    WHERE id = v_revision_id;
  EXCEPTION WHEN raise_exception THEN
    v_rejected := TRUE;
  END;
  IF NOT v_rejected THEN
    RAISE EXCEPTION 'The revision history accepted an update.';
  END IF;


  v_rejected := FALSE;
  BEGIN
    UPDATE requests
    SET applicant_phone_snapshot = '+213000000099'
    WHERE id = v_request_id;
  EXCEPTION WHEN raise_exception THEN
    v_rejected := TRUE;
  END;
  IF NOT v_rejected THEN
    RAISE EXCEPTION 'The original request snapshot accepted an update.';
  END IF;

  v_rejected := FALSE;
  BEGIN
    UPDATE categories
    SET code = 'ZZ'
    WHERE id = v_section_id;
  EXCEPTION WHEN raise_exception THEN
    v_rejected := TRUE;
  END;
  IF NOT v_rejected THEN
    RAISE EXCEPTION 'A section code changed after assignment.';
  END IF;

  v_rejected := FALSE;
  BEGIN
    UPDATE categories
    SET type = 'section'
    WHERE id = v_group_id;
  EXCEPTION WHEN raise_exception THEN
    v_rejected := TRUE;
  END;
  IF NOT v_rejected THEN
    RAISE EXCEPTION 'A group containing sections was converted into a section.';
  END IF;

  UPDATE categories
  SET is_active = FALSE
  WHERE id = v_section_id;

  INSERT INTO applicants (full_name, phone_number)
  VALUES ('Blocked Test Applicant', '+213000000002')
  RETURNING id INTO v_blocked_applicant_id;

  v_rejected := FALSE;
  BEGIN
    INSERT INTO requests (
      applicant_id, category_id,
      applicant_name_snapshot, applicant_phone_snapshot, applicant_role,
      group_name_snapshot, category_name_snapshot, category_code_snapshot
    )
    VALUES (
      v_blocked_applicant_id, v_section_id,
      'Blocked Test Applicant', '+213000000002', 'owner',
      v_group_name, v_section_name, v_code
    );
  EXCEPTION WHEN raise_exception THEN
    v_rejected := TRUE;
  END;
  IF NOT v_rejected THEN
    RAISE EXCEPTION 'A new request was accepted for an inactive section.';
  END IF;

  UPDATE categories
  SET is_active = TRUE
  WHERE id = v_section_id;

  INSERT INTO payment_orders (
    request_id, duration_months, base_amount_dzd,
    discount_amount_dzd, total_amount_dzd
  )
  VALUES (v_request_id, 6, 1000, 0, 1000)
  RETURNING id INTO v_payment_order_id;

  INSERT INTO payments (
    payment_order_id, amount_claimed_dzd, payment_method,
    payment_status, proof_submitted_at
  )
  VALUES (
    v_payment_order_id, 1000, 'bank_transfer',
    'awaiting_verification', NOW()
  )
  RETURNING id INTO v_payment_id;

  UPDATE payments
  SET payment_status = 'verified',
      verified_amount_dzd = 1000,
      verified_at = NOW(),
      verified_by = v_admin_id
  WHERE id = v_payment_id;

  SELECT payment_status INTO v_status
  FROM payment_orders
  WHERE id = v_payment_order_id;

  IF v_status <> 'paid' THEN
    RAISE EXCEPTION 'The payment obligation did not become paid after full verification.';
  END IF;

  v_rejected := FALSE;
  BEGIN
    UPDATE payments
    SET payment_status = 'awaiting_verification',
        verified_amount_dzd = 0,
        verified_at = NULL,
        verified_by = NULL
    WHERE id = v_payment_id;
  EXCEPTION WHEN raise_exception THEN
    v_rejected := TRUE;
  END;
  IF NOT v_rejected THEN
    RAISE EXCEPTION 'A verified transfer amount was reversed.';
  END IF;

  v_rejected := FALSE;
  BEGIN
    UPDATE payment_orders
    SET payment_status = 'cancelled'
    WHERE id = v_payment_order_id;
  EXCEPTION WHEN raise_exception THEN
    v_rejected := TRUE;
  END;
  IF NOT v_rejected THEN
    RAISE EXCEPTION 'A fully paid obligation was cancelled.';
  END IF;

  INSERT INTO listings (
    request_id, category_id,
    group_name_snapshot, category_name_snapshot, category_code_snapshot,
    title, description
  )
  VALUES (
    v_request_id, v_section_id,
    v_group_name, v_section_name, v_code,
    'PostgreSQL integration test listing',
    'Temporary listing created only inside a rolled-back test transaction.'
  )
  RETURNING id, listing_number INTO v_listing_id, v_listing_number;

  IF v_listing_number <> 'LU-00001' THEN
    RAISE EXCEPTION 'Unexpected first listing number: %.', v_listing_number;
  END IF;

  INSERT INTO listing_periods (
    listing_id, period_number, payment_order_id, duration_months,
    last_actor_type, last_change_note
  )
  VALUES (
    v_listing_id, 1, v_payment_order_id, 6,
    'system', 'Initial integration test period'
  )
  RETURNING id INTO v_period_id;

  SELECT listing_status INTO v_status
  FROM listings
  WHERE id = v_listing_id;

  IF v_status <> 'published' THEN
    RAISE EXCEPTION 'A paid initial period did not publish its listing.';
  END IF;

  -- Migration 0008: active periods enqueue one completion task and two reminders.
  SELECT count(*) INTO v_job_count
  FROM scheduled_jobs WHERE listing_period_id = v_period_id;
  SELECT count(*) INTO v_outbox_count
  FROM notification_outbox WHERE listing_period_id = v_period_id;
  IF v_job_count <> 3 OR v_outbox_count <> 2 THEN
    RAISE EXCEPTION 'Expected one completion job and two reminder jobs/outbox rows; got % jobs and % notifications.',
      v_job_count, v_outbox_count;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM scheduled_jobs
    WHERE listing_period_id = v_period_id AND job_type = 'complete_period'
      AND scheduled_for = (SELECT ends_at FROM listing_periods WHERE id = v_period_id)
  ) THEN
    RAISE EXCEPTION 'The period completion task does not match the authoritative period end.';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM notification_outbox
    WHERE listing_period_id = v_period_id AND days_before = 30
      AND scheduled_for = (SELECT ends_at - INTERVAL '30 days' FROM listing_periods WHERE id = v_period_id)
  ) OR NOT EXISTS (
    SELECT 1 FROM notification_outbox
    WHERE listing_period_id = v_period_id AND days_before = 7
      AND scheduled_for = (SELECT ends_at - INTERVAL '7 days' FROM listing_periods WHERE id = v_period_id)
  ) THEN
    RAISE EXCEPTION 'The 30-day and 7-day reminder dates were not calculated correctly.';
  END IF;

  -- Re-running the period synchronization must not duplicate queued work.
  UPDATE listing_periods SET ends_at = ends_at WHERE id = v_period_id;
  IF (SELECT count(*) FROM scheduled_jobs WHERE listing_period_id = v_period_id) <> 3
     OR (SELECT count(*) FROM notification_outbox WHERE listing_period_id = v_period_id) <> 2 THEN
    RAISE EXCEPTION 'Period synchronization created duplicate jobs or notifications.';
  END IF;

  -- Make the 30-day reminder due using the normal pause/resume path.
  PERFORM pause_listing_period(v_period_id, 'admin', NULL, 'Prepare due-reminder test');
  UPDATE listing_periods SET remaining_seconds = 2592001 WHERE id = v_period_id;
  PERFORM resume_listing_period(v_period_id, 'admin', NULL, 'Prepare due-reminder test');
  PERFORM pg_sleep(1.1);

  SELECT j.id INTO v_job_id
  FROM scheduled_jobs j
  JOIN notification_outbox n ON n.scheduled_job_id = j.id
  WHERE j.listing_period_id = v_period_id
    AND j.job_type = 'send_notification' AND n.days_before = 30;
  UPDATE scheduled_jobs SET available_at = NOW() WHERE id = v_job_id;

  SELECT claimed_job_id, attempt_id, claimed_lease_expires_at INTO v_job_id, v_attempt_id, v_lease_expires_at
  FROM claim_scheduled_jobs('integration-worker', 10, 300, 'send_notification')
  WHERE claimed_job_type = 'send_notification' LIMIT 1;

  IF v_job_id IS NULL OR v_attempt_id IS NULL THEN
    RAISE EXCEPTION 'The due notification job could not be claimed.';
  END IF;
  IF v_lease_expires_at IS NULL OR v_lease_expires_at <= NOW()
     OR v_lease_expires_at > NOW() + INTERVAL '5 minutes' THEN
    RAISE EXCEPTION 'The claim did not return the correct bounded lease deadline.';
  END IF;
  IF EXISTS (
    SELECT 1 FROM scheduled_jobs
    WHERE job_status = 'processing'
      AND locked_by = 'integration-worker'
      AND job_type <> 'send_notification'
  ) THEN
    RAISE EXCEPTION 'The notification-only claim processed another job type.';
  END IF;

  v_rejected := FALSE;
  BEGIN
    PERFORM finish_scheduled_job(
      v_job_id, v_attempt_id, TRUE, NULL, NULL,
      '{"provider":"integration-test"}'::JSONB, 300, 'sent', 'must-not-be-accepted'
    );
  EXCEPTION WHEN raise_exception THEN
    v_rejected := TRUE;
  END;
  IF NOT v_rejected THEN
    RAISE EXCEPTION 'A notification was marked sent without dispatch preparation.';
  END IF;

  SELECT d.ready, d.decision, d.recipient_phone
    INTO v_dispatch_ready, v_dispatch_decision, v_recipient_phone
  FROM prepare_notification_dispatch(v_job_id, v_attempt_id, 'integration-worker') d;

  IF v_dispatch_ready IS DISTINCT FROM TRUE OR v_dispatch_decision <> 'ready'
     OR v_recipient_phone <> '+213000000001' THEN
    RAISE EXCEPTION 'A due active reminder was not prepared correctly (decision=%).', v_dispatch_decision;
  END IF;

  SELECT d.ready, d.decision INTO v_dispatch_ready, v_dispatch_decision
  FROM prepare_notification_dispatch(v_job_id, v_attempt_id, 'integration-worker') d;
  IF v_dispatch_ready OR v_dispatch_decision <> 'already_prepared' THEN
    RAISE EXCEPTION 'A repeated prepare call authorized duplicate dispatch.';
  END IF;

  PERFORM finish_scheduled_job(
    v_job_id, v_attempt_id, TRUE, NULL, NULL,
    '{"provider":"integration-test"}'::JSONB, 300, 'sent', 'integration-provider-message-0001'
  );

  SELECT delivery_status INTO v_delivery_status
  FROM notification_outbox WHERE scheduled_job_id = v_job_id;
  IF v_delivery_status <> 'sent' THEN
    RAISE EXCEPTION 'Successful worker completion did not mark the notification as sent.';
  END IF;

  v_rejected := FALSE;
  BEGIN
    UPDATE notification_outbox
    SET dispatch_attempt_id = NULL
    WHERE scheduled_job_id = v_job_id;
  EXCEPTION WHEN raise_exception THEN
    v_rejected := TRUE;
  END;
  IF NOT v_rejected THEN
    RAISE EXCEPTION 'A sent notification dispatch identity was mutable.';
  END IF;

  SELECT attempt_status INTO v_status
  FROM scheduled_job_attempts WHERE id = v_attempt_id;
  IF v_status <> 'succeeded' THEN
    RAISE EXCEPTION 'The successful job attempt was not recorded.';
  END IF;

  -- The worker can independently claim only period-completion work.
  UPDATE scheduled_jobs
  SET available_at = NOW()
  WHERE listing_period_id = v_period_id AND job_type = 'complete_period';
  SELECT claimed_job_id, attempt_id, claimed_job_type, claimed_lease_expires_at
    INTO v_job_id, v_attempt_id, v_claimed_type, v_lease_expires_at
  FROM claim_scheduled_jobs('completion-only-worker', 10, 300, 'complete_period')
  LIMIT 1;
  IF v_job_id IS NULL OR v_claimed_type <> 'complete_period'
     OR v_lease_expires_at IS NULL OR v_lease_expires_at <= NOW() THEN
    RAISE EXCEPTION 'The completion-only claim did not return a valid completion job and lease.';
  END IF;
  PERFORM finish_scheduled_job(
    v_job_id, v_attempt_id, TRUE, NULL, NULL,
    '{"sweep":"integration-test"}'::JSONB
  );
  IF (SELECT job_status FROM scheduled_jobs WHERE id = v_job_id) <> 'pending' THEN
    RAISE EXCEPTION 'A future active period completion job was not safely requeued.';
  END IF;

  -- An expired completion lease must not be acknowledged by its former worker.
  UPDATE scheduled_jobs
  SET available_at = NOW()
  WHERE id = v_job_id;

  SELECT claimed_job_id, attempt_id
    INTO v_job_id, v_previous_attempt_id
  FROM claim_scheduled_jobs('completion-only-worker', 10, 300, 'complete_period')
  WHERE claimed_period_id = v_period_id
  LIMIT 1;

  IF v_job_id IS NULL OR v_previous_attempt_id IS NULL THEN
    RAISE EXCEPTION 'The completion job could not be reclaimed for the lease-expiry test.';
  END IF;

  UPDATE scheduled_jobs
  SET lease_expires_at = clock_timestamp() - INTERVAL '1 second'
  WHERE id = v_job_id;

  v_rejected := FALSE;
  BEGIN
    PERFORM finish_scheduled_job(
      v_job_id, v_previous_attempt_id, TRUE, NULL, NULL,
      '{"sweep":"late-worker-must-be-rejected"}'::JSONB
    );
  EXCEPTION WHEN raise_exception THEN
    v_rejected := TRUE;
  END;

  IF NOT v_rejected THEN
    RAISE EXCEPTION 'An expired completion lease was incorrectly acknowledged.';
  END IF;

  SELECT claimed_job_id, attempt_id
    INTO v_job_id, v_attempt_id
  FROM claim_scheduled_jobs('completion-recovery-worker', 10, 300, 'complete_period')
  WHERE claimed_period_id = v_period_id
  LIMIT 1;

  IF v_job_id IS NULL OR v_attempt_id IS NULL
     OR v_attempt_id = v_previous_attempt_id THEN
    RAISE EXCEPTION 'The expired completion lease was not recovered with a new attempt.';
  END IF;

  SELECT attempt_status INTO v_status
  FROM scheduled_job_attempts
  WHERE id = v_previous_attempt_id;

  IF v_status <> 'abandoned' THEN
    RAISE EXCEPTION 'The expired completion attempt was not marked abandoned.';
  END IF;

  PERFORM finish_scheduled_job(
    v_job_id, v_attempt_id, TRUE, NULL, NULL,
    '{"sweep":"recovered-attempt"}'::JSONB
  );

  IF (SELECT job_status FROM scheduled_jobs WHERE id = v_job_id) <> 'pending' THEN
    RAISE EXCEPTION 'A recovered completion job did not return to its future schedule.';
  END IF;

  v_rejected := FALSE;
  BEGIN
    UPDATE scheduled_job_attempts
    SET error_message = 'Attempted mutation'
    WHERE id = v_attempt_id;
  EXCEPTION WHEN raise_exception THEN
    v_rejected := TRUE;
  END;
  IF NOT v_rejected THEN
    RAISE EXCEPTION 'A finished scheduled job attempt accepted mutation.';
  END IF;


  INSERT INTO attachments (
    request_id, listing_id, attachment_type, visibility,
    file_name, storage_path, mime_type, file_size_bytes, is_primary
  )
  VALUES (
    v_request_id, v_listing_id, 'listing_image', 'public',
    'test-image.jpg', 'integration-tests/listing-image.jpg',
    'image/jpeg', 1024, TRUE
  )
  RETURNING id INTO v_attachment_id;

  INSERT INTO applicants (full_name, phone_number)
  VALUES ('Other Test Applicant', '+213000000003')
  RETURNING id INTO v_other_applicant_id;

  INSERT INTO requests (
    applicant_id, category_id,
    applicant_name_snapshot, applicant_phone_snapshot, applicant_role,
    group_name_snapshot, category_name_snapshot, category_code_snapshot
  )
  VALUES (
    v_other_applicant_id, v_section_id,
    'Other Test Applicant', '+213000000003', 'owner',
    v_group_name, v_section_name, v_code
  )
  RETURNING id INTO v_other_request_id;

  v_rejected := FALSE;
  BEGIN
    UPDATE attachments
    SET request_id = v_other_request_id
    WHERE id = v_attachment_id;
  EXCEPTION WHEN raise_exception THEN
    v_rejected := TRUE;
  END;
  IF NOT v_rejected THEN
    RAISE EXCEPTION 'An image was linked to a request different from its listing source.';
  END IF;

  v_rejected := FALSE;
  BEGIN
    INSERT INTO attachments (
      payment_id, attachment_type, visibility,
      file_name, storage_path, mime_type, file_size_bytes
    )
    VALUES (
      v_payment_id, 'payment_proof', 'public',
      'proof.pdf', 'integration-tests/public-proof.pdf',
      'application/pdf', 1024
    );
  EXCEPTION WHEN raise_exception THEN
    v_rejected := TRUE;
  END;
  IF NOT v_rejected THEN
    RAISE EXCEPTION 'A payment proof was allowed to become public.';
  END IF;

  v_rejected := FALSE;
  BEGIN
    INSERT INTO attachments (
      request_id, listing_id, attachment_type, visibility,
      file_name, storage_path, mime_type, file_size_bytes, is_primary
    )
    VALUES (
      v_request_id, v_listing_id, 'listing_image', 'public',
      'duplicate-primary.jpg', 'integration-tests/duplicate-primary.jpg',
      'image/jpeg', 1024, TRUE
    );
  EXCEPTION WHEN unique_violation THEN
    v_rejected := TRUE;
  END;
  IF NOT v_rejected THEN
    RAISE EXCEPTION 'A second primary image was allowed for the same listing/request.';
  END IF;

  PERFORM pause_listing_period(v_period_id, 'admin', NULL, 'Pause integration test');

  SELECT listing_status INTO v_status
  FROM listings
  WHERE id = v_listing_id;

  SELECT visibility INTO v_visibility
  FROM attachments
  WHERE id = v_attachment_id;

  IF v_status <> 'paused' OR v_visibility <> 'private' THEN
    RAISE EXCEPTION 'Pausing did not pause the listing and privatize its image.';
  END IF;

  IF EXISTS (
    SELECT 1 FROM scheduled_jobs
    WHERE listing_period_id = v_period_id AND job_type = 'complete_period'
      AND job_status <> 'cancelled'
  ) OR EXISTS (
    SELECT 1 FROM notification_outbox
    WHERE listing_period_id = v_period_id AND delivery_status NOT IN ('cancelled','sent')
  ) THEN
    RAISE EXCEPTION 'Pausing did not cancel all unclaimed future work while preserving sent notifications.';
  END IF;

  PERFORM resume_listing_period(v_period_id, 'admin', NULL, 'Resume integration test');

  SELECT listing_status INTO v_status
  FROM listings
  WHERE id = v_listing_id;

  SELECT visibility INTO v_visibility
  FROM attachments
  WHERE id = v_attachment_id;

  IF v_status <> 'published' OR v_visibility <> 'public' THEN
    RAISE EXCEPTION 'Resuming did not republish the listing and its approved image.';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM scheduled_jobs
    WHERE listing_period_id = v_period_id AND job_type = 'complete_period'
      AND job_status = 'pending'
      AND scheduled_for = (SELECT ends_at FROM listing_periods WHERE id = v_period_id)
  ) OR NOT EXISTS (
    SELECT 1 FROM notification_outbox
    WHERE listing_period_id = v_period_id AND days_before = 7
      AND delivery_status = 'pending'
  ) THEN
    RAISE EXCEPTION 'Resuming did not reschedule the completion task and remaining unsent reminders.';
  END IF;

  IF (SELECT count(*) FROM notification_outbox
      WHERE listing_period_id = v_period_id AND delivery_status = 'sent') <> 1 THEN
    RAISE EXCEPTION 'Resuming incorrectly reset a notification that had already been sent.';
  END IF;

  -- Paused after claim, before prepare: the dispatch must be cancelled.
  SELECT j.id INTO v_job_id
  FROM scheduled_jobs j JOIN notification_outbox n ON n.scheduled_job_id = j.id
  WHERE j.listing_period_id = v_period_id AND j.job_type = 'send_notification'
    AND n.days_before = 7;
  UPDATE scheduled_jobs SET available_at = NOW() WHERE id = v_job_id;
  SELECT claimed_job_id, attempt_id INTO v_job_id, v_attempt_id
  FROM claim_scheduled_jobs('pause-race-worker', 10, 300, 'send_notification')
  WHERE claimed_job_type = 'send_notification' LIMIT 1;
  IF v_job_id IS NULL OR v_attempt_id IS NULL THEN
    RAISE EXCEPTION 'The 7-day reminder could not be claimed for the pause-race test.';
  END IF;
  PERFORM pause_listing_period(v_period_id, 'admin', NULL, 'Pause before dispatch preparation');
  SELECT d.ready, d.decision INTO v_dispatch_ready, v_dispatch_decision
  FROM prepare_notification_dispatch(v_job_id, v_attempt_id, 'pause-race-worker') d;
  IF v_dispatch_ready OR v_dispatch_decision <> 'publication_inactive' THEN
    RAISE EXCEPTION 'A paused listing was allowed to dispatch a reminder.';
  END IF;
  SELECT delivery_status INTO v_delivery_status FROM notification_outbox WHERE scheduled_job_id = v_job_id;
  SELECT attempt_status INTO v_status FROM scheduled_job_attempts WHERE id = v_attempt_id;
  IF v_delivery_status <> 'cancelled' OR v_status <> 'cancelled' THEN
    RAISE EXCEPTION 'The pre-dispatch pause did not cancel the outbox and attempt.';
  END IF;
  PERFORM resume_listing_period(v_period_id, 'admin', NULL, 'Resume after pre-dispatch cancellation');

  -- Pause/resume after claim changes the authoritative reminder timestamp.
  UPDATE scheduled_jobs SET available_at = NOW()
  WHERE id = (
    SELECT j.id FROM scheduled_jobs j JOIN notification_outbox n ON n.scheduled_job_id = j.id
    WHERE j.listing_period_id = v_period_id AND j.job_type = 'send_notification' AND n.days_before = 7
  );
  SELECT claimed_job_id, attempt_id INTO v_job_id, v_attempt_id
  FROM claim_scheduled_jobs('reschedule-race-worker', 10, 300, 'send_notification')
  WHERE claimed_job_type = 'send_notification' LIMIT 1;
  PERFORM pause_listing_period(v_period_id, 'admin', NULL, 'Change reminder schedule after claim');
  UPDATE listing_periods SET remaining_seconds = 2592002 WHERE id = v_period_id;
  PERFORM resume_listing_period(v_period_id, 'admin', NULL, 'Change reminder schedule after claim');
  SELECT d.ready, d.decision INTO v_dispatch_ready, v_dispatch_decision
  FROM prepare_notification_dispatch(v_job_id, v_attempt_id, 'reschedule-race-worker') d;
  IF v_dispatch_ready OR v_dispatch_decision <> 'rescheduled' THEN
    RAISE EXCEPTION 'A stale reminder schedule was not reconciled (decision=%).', v_dispatch_decision;
  END IF;
  SELECT job_status INTO v_job_status FROM scheduled_jobs WHERE id = v_job_id;
  IF v_job_status <> 'pending' THEN
    RAISE EXCEPTION 'A reminder with a changed schedule was not returned to pending.';
  END IF;

  -- Once dispatch is authorized, an expired lease becomes unknown and cannot be reclaimed.
  PERFORM pause_listing_period(v_period_id, 'admin', NULL, 'Prepare unknown-outcome test');
  UPDATE listing_periods SET remaining_seconds = 604801 WHERE id = v_period_id;
  PERFORM resume_listing_period(v_period_id, 'admin', NULL, 'Prepare unknown-outcome test');
  PERFORM pg_sleep(1.1);
  UPDATE scheduled_jobs SET available_at = NOW()
  WHERE id = (
    SELECT j.id FROM scheduled_jobs j JOIN notification_outbox n ON n.scheduled_job_id = j.id
    WHERE j.listing_period_id = v_period_id AND j.job_type = 'send_notification' AND n.days_before = 7
  );
  SELECT claimed_job_id, attempt_id INTO v_job_id, v_attempt_id
  FROM claim_scheduled_jobs('dispatch-worker', 10, 300, 'send_notification')
  WHERE claimed_job_type = 'send_notification' LIMIT 1;
  IF v_job_id IS NULL OR v_attempt_id IS NULL THEN
    RAISE EXCEPTION 'The 7-day reminder could not be claimed for the dispatch-expiry test.';
  END IF;
  SELECT d.ready, d.decision INTO v_dispatch_ready, v_dispatch_decision
  FROM prepare_notification_dispatch(v_job_id, v_attempt_id, 'dispatch-worker') d;
  IF NOT v_dispatch_ready OR v_dispatch_decision <> 'ready' THEN
    RAISE EXCEPTION 'The due 7-day reminder was not prepared for the lease-expiry test.';
  END IF;
  UPDATE scheduled_jobs SET lease_expires_at = NOW() - INTERVAL '10 minutes' WHERE id = v_job_id;
  SELECT count(*) INTO v_dispatch_count FROM claim_scheduled_jobs('recovery-worker', 10, 300, 'send_notification');
  IF v_dispatch_count <> 0 THEN
    RAISE EXCEPTION 'An expired authorized notification was claimed for a duplicate send.';
  END IF;
  SELECT delivery_status INTO v_delivery_status FROM notification_outbox WHERE scheduled_job_id = v_job_id;
  SELECT job_status INTO v_job_status FROM scheduled_jobs WHERE id = v_job_id;
  SELECT attempt_status INTO v_status FROM scheduled_job_attempts WHERE id = v_attempt_id;
  IF v_delivery_status <> 'unknown' OR v_job_status <> 'completed' OR v_status <> 'unknown' THEN
    RAISE EXCEPTION 'An expired authorized dispatch was not finalized as unknown.';
  END IF;

  v_rejected := FALSE;
  BEGIN
    UPDATE notification_outbox
    SET delivery_status = 'pending'
    WHERE scheduled_job_id = v_job_id;
  EXCEPTION WHEN raise_exception THEN
    v_rejected := TRUE;
  END;
  IF NOT v_rejected THEN
    RAISE EXCEPTION 'An unknown dispatch outcome was reset and could be resent.';
  END IF;

  INSERT INTO payment_orders (
    listing_id, duration_months, base_amount_dzd,
    discount_amount_dzd, total_amount_dzd
  )
  VALUES (v_listing_id, 12, 2000, 0, 2000)
  RETURNING id INTO v_renewal_order_id;

  INSERT INTO payments (
    payment_order_id, amount_claimed_dzd, payment_method,
    payment_status, proof_submitted_at
  )
  VALUES (
    v_renewal_order_id, 2000, 'postal_transfer',
    'awaiting_verification', NOW()
  )
  RETURNING id INTO v_renewal_payment_id;

  UPDATE payments
  SET payment_status = 'verified',
      verified_amount_dzd = 2000,
      verified_at = NOW(),
      verified_by = v_admin_id
  WHERE id = v_renewal_payment_id;

  INSERT INTO listing_periods (
    listing_id, period_number, payment_order_id, duration_months,
    period_status, last_actor_type, last_change_note
  )
  VALUES (
    v_listing_id, 2, v_renewal_order_id, 12,
    'scheduled', 'system', 'Scheduled renewal integration test'
  )
  RETURNING id INTO v_scheduled_period_id;

  SELECT starts_at INTO v_start
  FROM listing_periods
  WHERE id = v_scheduled_period_id;

  SELECT ends_at INTO v_end
  FROM listing_periods
  WHERE id = v_period_id;

  IF v_start IS DISTINCT FROM v_end THEN
    RAISE EXCEPTION 'The early renewal was not scheduled at the end of the current period.';
  END IF;

  PERFORM pause_listing_period(v_period_id, 'admin', NULL, 'Pause with scheduled renewal');

  PERFORM resume_listing_period(v_period_id, 'admin', NULL, 'Resume and reschedule renewal');

  SELECT starts_at INTO v_start
  FROM listing_periods
  WHERE id = v_scheduled_period_id;

  SELECT ends_at INTO v_end
  FROM listing_periods
  WHERE id = v_period_id;

  IF v_start IS DISTINCT FROM v_end THEN
    RAISE EXCEPTION 'The scheduled renewal was not shifted after resuming the paused listing.';
  END IF;

  v_rejected := FALSE;
  BEGIN
    UPDATE listing_periods
    SET period_status = 'active'
    WHERE id = v_scheduled_period_id;
  EXCEPTION WHEN raise_exception THEN
    v_rejected := TRUE;
  END;
  IF NOT v_rejected THEN
    RAISE EXCEPTION 'A scheduled renewal activated before its start and predecessor completion.';
  END IF;

  UPDATE listings
  SET listing_status = 'sold'
  WHERE id = v_listing_id;

  SELECT count(*) INTO v_count
  FROM listing_periods
  WHERE listing_id = v_listing_id
    AND period_status = 'terminated';

  SELECT visibility INTO v_visibility
  FROM attachments
  WHERE id = v_attachment_id;

  IF v_count <> 2 OR v_visibility <> 'private' THEN
    RAISE EXCEPTION 'Final listing status did not terminate both periods and privatize the image.';
  END IF;

  v_rejected := FALSE;
  BEGIN
    UPDATE listings
    SET listing_status = 'published'
    WHERE id = v_listing_id;
  EXCEPTION WHEN raise_exception THEN
    v_rejected := TRUE;
  END;
  IF NOT v_rejected THEN
    RAISE EXCEPTION 'A final listing status was reversed.';
  END IF;

  v_rejected := FALSE;
  BEGIN
    UPDATE listing_periods
    SET period_status = 'active'
    WHERE id = v_period_id;
  EXCEPTION WHEN raise_exception THEN
    v_rejected := TRUE;
  END;
  IF NOT v_rejected THEN
    RAISE EXCEPTION 'A terminated publication period was reactivated.';
  END IF;

  SELECT count(*) INTO v_count
  FROM status_history
  WHERE request_id = v_request_id;

  IF v_count < 1 THEN
    RAISE EXCEPTION 'Request status changes were not recorded in status_history.';
  END IF;

  SELECT count(*) INTO v_count
  FROM status_history
  WHERE payment_id IN (v_payment_id, v_renewal_payment_id)
    AND actor_type = 'admin'
    AND admin_user_id = v_admin_id;

  IF v_count < 2 THEN
    RAISE EXCEPTION 'Administrative payment status changes were not attributed to the owner account.';
  END IF;

  v_rejected := FALSE;
  BEGIN
    UPDATE status_history
    SET reason = 'Attempted mutation'
    WHERE request_id = v_request_id;
  EXCEPTION WHEN raise_exception THEN
    v_rejected := TRUE;
  END;
  IF NOT v_rejected THEN
    RAISE EXCEPTION 'The unified status history accepted an update.';
  END IF;

  v_rejected := FALSE;
  BEGIN
    UPDATE admin_users SET is_active = FALSE WHERE id = v_admin_id;
  EXCEPTION WHEN raise_exception THEN
    v_rejected := TRUE;
  END;
  IF NOT v_rejected THEN
    RAISE EXCEPTION 'The last active owner account was deactivated.';
  END IF;

  SELECT id INTO v_event_id
  FROM listing_period_events
  WHERE listing_period_id = v_period_id
  ORDER BY occurred_at
  LIMIT 1;

  v_rejected := FALSE;
  BEGIN
    UPDATE listing_period_events
    SET note = 'Attempted event mutation'
    WHERE id = v_event_id;
  EXCEPTION WHEN raise_exception THEN
    v_rejected := TRUE;
  END;
  IF NOT v_rejected THEN
    RAISE EXCEPTION 'The listing period event history accepted an update.';
  END IF;


  -- Migration 0007: initial configuration and prices.
  SELECT count(*) INTO v_count FROM price_settings;
  IF v_count <> 12 THEN
    RAISE EXCEPTION 'Expected 12 initial price versions, found %.', v_count;
  END IF;

  SELECT count(*) INTO v_count FROM publication_duration_options;
  IF v_count <> 2 THEN
    RAISE EXCEPTION 'Expected two publication duration options, found %.', v_count;
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM admin_role_permissions rp
    JOIN admin_roles r ON r.id = rp.admin_role_id
    JOIN admin_permissions p ON p.id = rp.admin_permission_id
    WHERE r.role_key = 'owner'
      AND p.permission_key = 'settings.manage'
  ) THEN
    RAISE EXCEPTION 'The owner role did not receive settings.manage.';
  END IF;

  SELECT ps.id INTO v_price_setting_id
  FROM price_settings ps
  JOIN categories c ON c.id = ps.category_id
  WHERE c.slug = 'lands-for-sale'
    AND ps.duration_months = 6
    AND ps.base_amount_dzd = 1000;

  IF v_price_setting_id IS NULL THEN
    RAISE EXCEPTION 'The initial six-month land group price is missing.';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM price_settings ps
    JOIN categories c ON c.id = ps.category_id
    WHERE c.slug = 'wedding-halls-for-rent'
      AND ps.duration_months = 6
      AND ps.base_amount_dzd = 2500
  ) THEN
    RAISE EXCEPTION 'The wedding halls section-specific price was not seeded.';
  END IF;

  INSERT INTO site_settings (
    setting_key, setting_value, description, is_public, updated_by
  )
  VALUES (
    'test.integration_flag', 'true'::JSONB,
    'Temporary integration test setting.', FALSE, v_admin_id
  );

  UPDATE site_settings
  SET setting_value = 'false'::JSONB,
      updated_by = v_admin_id
  WHERE setting_key = 'test.integration_flag';

  SELECT count(*) INTO v_configuration_count
  FROM configuration_history
  WHERE configuration_type = 'site_setting'
    AND configuration_id = (
      SELECT id FROM site_settings WHERE setting_key = 'test.integration_flag'
    );

  IF v_configuration_count <> 2 THEN
    RAISE EXCEPTION 'Expected two site-setting history entries, found %.', v_configuration_count;
  END IF;


  v_rejected := FALSE;
  BEGIN
    DELETE FROM site_settings
    WHERE setting_key = 'test.integration_flag';
  EXCEPTION WHEN raise_exception THEN
    v_rejected := TRUE;
  END;
  IF NOT v_rejected THEN
    RAISE EXCEPTION 'A site setting was deleted without preserving its configuration history.';
  END IF;

  INSERT INTO price_promotions (
    price_setting_id, discount_type, discount_value,
    starts_at, ends_at, created_by
  )
  VALUES (
    v_price_setting_id, 'percentage', 10,
    NOW() - INTERVAL '1 hour', NOW() + INTERVAL '1 day', v_admin_id
  )
  RETURNING id INTO v_promotion_id;


  v_rejected := FALSE;
  BEGIN
    INSERT INTO price_promotions (
      price_setting_id, discount_type, discount_value,
      starts_at, ends_at, created_by
    )
    VALUES (
      v_price_setting_id, 'percentage', 100,
      NOW(), NOW() + INTERVAL '1 day', v_admin_id
    );
  EXCEPTION WHEN raise_exception OR check_violation THEN
    v_rejected := TRUE;
  END;
  IF NOT v_rejected THEN
    RAISE EXCEPTION 'A 100 percent promotion was accepted and could create a zero-value obligation.';
  END IF;

  v_rejected := FALSE;
  BEGIN
    INSERT INTO price_promotions (
      price_setting_id, discount_type, discount_value,
      starts_at, ends_at, created_by
    )
    VALUES (
      v_price_setting_id, 'fixed_amount', 50,
      NOW(), NOW() + INTERVAL '2 days', v_admin_id
    );
  EXCEPTION WHEN raise_exception THEN
    v_rejected := TRUE;
  END;
  IF NOT v_rejected THEN
    RAISE EXCEPTION 'Overlapping active promotions were accepted for the same price version.';
  END IF;

  INSERT INTO payment_orders (
    listing_id, duration_months, base_amount_dzd,
    discount_amount_dzd, total_amount_dzd,
    price_setting_id, promotion_id
  )
  VALUES (
    v_listing_id, 6, 1000, 100, 900,
    v_price_setting_id, v_promotion_id
  )
  RETURNING id INTO v_price_order_id;

  v_rejected := FALSE;
  BEGIN
    UPDATE payment_orders
    SET promotion_id = NULL
    WHERE id = v_price_order_id;
  EXCEPTION WHEN raise_exception THEN
    v_rejected := TRUE;
  END;
  IF NOT v_rejected THEN
    RAISE EXCEPTION 'A payment obligation price snapshot reference was changed.';
  END IF;


  v_rejected := FALSE;
  BEGIN
    UPDATE payment_orders
    SET base_amount_dzd = 1100,
        total_amount_dzd = 1000
    WHERE id = v_price_order_id;
  EXCEPTION WHEN raise_exception THEN
    v_rejected := TRUE;
  END;
  IF NOT v_rejected THEN
    RAISE EXCEPTION 'A payment obligation amount snapshot changed before any transfer was submitted.';
  END IF;

  v_rejected := FALSE;
  BEGIN
    UPDATE price_settings
    SET base_amount_dzd = 1200
    WHERE id = v_price_setting_id;
  EXCEPTION WHEN raise_exception THEN
    v_rejected := TRUE;
  END;
  IF NOT v_rejected THEN
    RAISE EXCEPTION 'An existing price version was modified instead of creating a new version.';
  END IF;

  v_rejected := FALSE;
  BEGIN
    UPDATE price_promotions
    SET discount_value = 20
    WHERE id = v_promotion_id;
  EXCEPTION WHEN raise_exception THEN
    v_rejected := TRUE;
  END;
  IF NOT v_rejected THEN
    RAISE EXCEPTION 'The immutable terms of an existing promotion were modified.';
  END IF;

  UPDATE price_promotions
  SET is_active = FALSE
  WHERE id = v_promotion_id;

  UPDATE publication_duration_options
  SET is_enabled = FALSE,
      updated_by = v_admin_id
  WHERE duration_months = 12;

  IF (SELECT is_enabled FROM publication_duration_options WHERE duration_months = 12) THEN
    RAISE EXCEPTION 'The twelve-month publication option could not be disabled.';
  END IF;

  SELECT count(*) INTO v_configuration_count
  FROM configuration_history
  WHERE configuration_type = 'price_promotion'
    AND configuration_id = v_promotion_id;

  IF v_configuration_count <> 2 THEN
    RAISE EXCEPTION 'Expected promotion creation and deactivation history entries, found %.', v_configuration_count;
  END IF;

  v_rejected := FALSE;
  BEGIN
    UPDATE configuration_history
    SET reason = 'Attempted configuration history mutation'
    WHERE configuration_type = 'site_setting'
      AND configuration_id = (
        SELECT id FROM site_settings WHERE setting_key = 'test.integration_flag'
      );
  EXCEPTION WHEN raise_exception THEN
    v_rejected := TRUE;
  END;
  IF NOT v_rejected THEN
    RAISE EXCEPTION 'Configuration history accepted an update.';
  END IF;

END;
$$;

-- Force deferred constraints to run before the test transaction is rolled back.
SET CONSTRAINTS ALL IMMEDIATE;
ROLLBACK;
