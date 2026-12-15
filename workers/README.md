# Publication-period worker

This worker handles only `complete_period` queue jobs. It does not send WhatsApp messages and does not process `send_notification` jobs.

## Run manually

Install the project dependencies, then provide a trusted PostgreSQL connection string through the environment:

```sh
DATABASE_URL='postgresql://...' npm run worker:complete-periods
```

Do not commit a real connection string or place it in source code. The database must already have migrations 0001–0014 applied.

## Optional environment settings

| Variable | Default | Purpose |
| --- | ---: | --- |
| `WORKER_ID` | Generated for each process | Identifies this worker in the queue and attempt history |
| `WORKER_BATCH_SIZE` | `10` | Jobs claimed per batch (1–100) |
| `WORKER_LEASE_SECONDS` | `300` | Lease assigned to each claimed job (30–3600 seconds) |
| `WORKER_MAX_BATCHES` | `10` | Maximum batches handled in one run (1–100) |
| `WORKER_RETRY_DELAY_SECONDS` | `300` | Retry delay after a failed sweep (1–86400 seconds) |

The process exits when no due completion jobs remain or when it reaches the configured batch limit. A scheduler is not configured by this change; it can invoke the command periodically in a later deployment phase.

## Safety boundaries

- The claim call filters explicitly for `complete_period`.
- The global expiry sweep runs once per claimed batch.
- The worker uses only `worker_claim_completion_jobs`, `worker_run_completion_sweep`, and `worker_finish_completion_job`; it cannot execute the generic queue functions directly.\n- Notification dispatch authorization is revoked from `PUBLIC`; a future notification/backend identity must receive a separate explicit grant.
- A batch is deferred if its returned lease deadline is already expired or within five seconds.
- Database calls are separate short operations; the worker does not hold a transaction open between them.
- WhatsApp dispatch, production credentials, and a scheduler are intentionally out of scope.

## Database role provisioning

Migration `0012_completion_worker_least_privilege.sql` creates two `NOLOGIN` roles:

- `riwaq_worker_fn_owner`: owns the three restricted `SECURITY DEFINER` wrapper functions and has only the table/column privileges required by the completion path and its database triggers.
- `riwaq_period_worker`: the execution group granted permission to call those three wrappers. It has no direct table privileges and cannot call the generic claim, sweep, or finish functions.

Neither role is a connection account. When a real database is provisioned, create a separate `LOGIN` role (for example, `riwaq_period_worker_login`) with `INHERIT`, grant it membership in `riwaq_period_worker`, and provision its credential only through the database provider's secret-management interface. Do not put a password or connection string in this repository. Ensure the login role has no other role memberships or direct grants. The migration does not create that login role, set a password, or configure `DATABASE_URL`.
