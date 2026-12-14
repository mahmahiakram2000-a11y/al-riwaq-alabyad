# Publication-period worker

This worker handles only `complete_period` queue jobs. It does not send WhatsApp messages and does not process `send_notification` jobs.

## Run manually

Install the project dependencies, then provide a trusted PostgreSQL connection string through the environment:

```sh
DATABASE_URL='postgresql://...' npm run worker:complete-periods
```

Do not commit a real connection string or place it in source code. The database must already have migrations 0001–0010 applied.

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
- Each job attempt is acknowledged through `finish_scheduled_job`.
- A batch is deferred if its returned lease deadline is already expired or within five seconds.
- Database calls are separate short operations; the worker does not hold a transaction open between them.
- WhatsApp dispatch, production credentials, and a scheduler are intentionally out of scope.
