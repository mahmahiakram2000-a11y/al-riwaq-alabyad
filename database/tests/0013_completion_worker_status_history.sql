-- Verify the completion function owner can append, but cannot read or alter,
-- the unified status history. The worker execution role has no direct access.
DO $$
BEGIN
  IF NOT has_table_privilege(
    'riwaq_worker_fn_owner', 'public.status_history', 'INSERT'
  ) THEN
    RAISE EXCEPTION 'Completion function owner cannot append status history.';
  END IF;

  IF has_table_privilege(
       'riwaq_worker_fn_owner', 'public.status_history', 'SELECT'
     )
     OR has_table_privilege(
       'riwaq_worker_fn_owner', 'public.status_history', 'UPDATE'
     )
     OR has_table_privilege(
       'riwaq_worker_fn_owner', 'public.status_history', 'DELETE'
     ) THEN
    RAISE EXCEPTION 'Completion function owner has excessive status-history access.';
  END IF;

  IF has_table_privilege(
       'riwaq_period_worker', 'public.status_history', 'SELECT'
     )
     OR has_table_privilege(
       'riwaq_period_worker', 'public.status_history', 'INSERT'
     )
     OR has_table_privilege(
       'riwaq_period_worker', 'public.status_history', 'UPDATE'
     )
     OR has_table_privilege(
       'riwaq_period_worker', 'public.status_history', 'DELETE'
     ) THEN
    RAISE EXCEPTION 'Completion worker has direct status-history access.';
  END IF;
END;
$$;
