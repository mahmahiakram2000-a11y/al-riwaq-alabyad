-- Al-Riwaq Al-Abyad
-- Keep notification dispatch outside the completion worker's callable API.
-- A future backend/notification identity must receive an explicit grant.

BEGIN;

REVOKE ALL ON FUNCTION
  public.prepare_notification_dispatch(UUID, UUID, VARCHAR)
FROM PUBLIC;

COMMENT ON FUNCTION public.prepare_notification_dispatch(UUID, UUID, VARCHAR) IS
  'Notification dispatch authorization; execution must be granted only to a dedicated notification/backend role, never PUBLIC or the completion-period worker.';

COMMIT;
