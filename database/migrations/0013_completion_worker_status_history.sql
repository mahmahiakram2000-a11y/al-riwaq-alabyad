-- Al-Riwaq Al-Abyad
-- Allow the SECURITY DEFINER completion path to append listing status history.
-- The function-owner role remains unable to read or mutate existing history.

BEGIN;

GRANT INSERT ON TABLE public.status_history TO riwaq_worker_fn_owner;

COMMIT;
