# Development Database Baseline

> Status: observational baseline; documentation only. No database changes are performed by this document or PR.

## Scope and reference

- Repository: `mahmahiakram2000-a11y/al-riwaq-alabyad`
- Reviewed source branch: `main`
- Source commit: `151361a9eae76a613e70d158f358ab247be25abd`
- Neon project: `young-base-49737872`
- Neon branch: `development` (`br-muddy-unit-bgf5fbtp`)
- Database: `neondb`
- PostgreSQL: 18.7
- Branch status at inspection: `ready`

This is a point-in-time inspection record. It is not a migration ledger and does not claim that every historical migration file was executed byte-for-byte or in sequence.

## Migration files in the reviewed source

The `main` branch contains the following migration sequence:

1. `0001_core_tables.sql`
2. `0002_request_details_and_revisions.sql`
3. `0003_payment_orders_and_payments.sql`
4. `0004_attachments.sql`
5. `0005_listings_and_periods.sql`
6. `0006_status_history_and_admin_users.sql`
7. `0007_site_settings_pricing_and_publication_options.sql`
8. `0008_scheduled_jobs_and_notifications.sql`
9. `0009_notification_dispatch_preparation.sql`
10. `0010_worker_queue_contract.sql`
11. `0011_completion_lease_enforcement.sql`
12. `0012_completion_worker_least_privilege.sql`
13. `0013_completion_worker_status_history.sql`
14. `0014_restrict_notification_dispatch_execution.sql`
15. `0015_restrict_public_function_execution.sql`
16. `0016_application_database_roles.sql`
17. `0017_application_api_permissions.sql`
18. `0018_public_price_parent_visibility.sql`

Seed file inspected: `database/seeds/0001_initial_categories.sql`.

## Observed database inventory

Read-only catalog queries against the development branch observed:

- 26 base tables in schema `public`.
- 62 routines in schema `public`.
- 9 routines in schema `app_api`.
- 385 constraints in schema `public`.
- 76 distinct table-trigger definitions (107 rows in `information_schema.triggers`, because a trigger can appear for multiple event types).
- One sequence in schema `public`.
- Application and worker roles described below.

These counts are inventory snapshots, not proof that each object originated from a particular migration.

### Core data and category seed

The expected application table families were present, including requests and revisions, payment orders and payments, attachments, listings and publication periods, category/pricing settings, scheduled jobs, notification outbox, and administrative/audit structures.

The category seed data matched the expected shape:

- 5 top-level groups.
- 18 sections.
- 23 categories total.
- Section codes observed: `LU, LA, LI, LT, AP, HS, CS, SO, IP, FP, ME, BA, RC, AR, RH, WH, CR, VE`.

The group and section names, slugs, parent relationships, and sort order were inspected against the seed file.

### Worker and notification boundaries

Observed worker roles:

- `riwaq_period_worker`
- `riwaq_worker_fn_owner`

The three completion-worker routines were present and executable by `riwaq_period_worker`. The worker role did not have execute permission on `prepare_notification_dispatch`. The status-history insert permission required by the worker function owner was present.

The database default function privileges for `neondb_owner` showed execution granted to the owner itself, not to `PUBLIC`.

### Application database roles and schemas

Observed roles:

- `riwaq_app_public`
- `riwaq_app_admin`
- `riwaq_public_api_owner`
- `riwaq_admin_api_owner`
- `riwaq_period_worker`
- `riwaq_worker_fn_owner`

All six were observed as `NOLOGIN`. Both application roles had schema `USAGE` on `public` and `app_api`, and no `CREATE` on either schema. The application roles had no direct table privileges in `public`.

The `app_api` schema contained nine routines: five public-facing routines and four administrative routines. Their ownership, `SECURITY DEFINER` status, fixed `search_path`, and the intended role EXECUTE boundaries were inspected. The public application role could not execute the four admin routines.

No real application LOGIN role, application connection URL, or application secret was created as part of this review.

## Migration-by-migration assessment

The following status labels describe evidence observed in the current catalog, not a claim of historical execution order.

| Migration | Purpose | Observed assessment |
|---|---|---|
| 0001 | Core tables and initial structure | Core schema objects present; exact historical execution not proven |
| 0002 | Request details and revisions | Corresponding table family present |
| 0003 | Payment orders and payments | Corresponding table family present |
| 0004 | Attachments | Attachments structure present |
| 0005 | Listings and publication periods | Listings and period structures present |
| 0006 | Status history and admin users | Administrative and history structures present |
| 0007 | Settings, pricing, publication options | Settings and pricing structures present |
| 0008 | Scheduled jobs and notifications | Job and notification structures present |
| 0009 | Notification dispatch preparation | Dispatch-related routine and structures present |
| 0010 | Worker queue contract | Worker queue routines/structures present |
| 0011 | Completion lease enforcement | Completion worker routines present |
| 0012 | Worker least privilege | Worker roles and restricted routine grants present |
| 0013 | Worker status history | Required status-history insert grant present |
| 0014 | Restrict notification dispatch | Worker cannot execute dispatch preparation routine |
| 0015 | Restrict public function execution | Default function privileges and relevant grants inspected |
| 0016 | Application database roles | Neon-compatible/manual application of role design; not asserted as literal execution of canonical SQL |
| 0017 | Application API permissions | Applied through the reviewed Neon adapter; ownership and API ACL postconditions observed |
| 0018 | Public price parent visibility | Applied on development; function definition and visibility behavior were previously verified |

### Neon-specific qualifications

- Migration `0016` was not applied as a straightforward literal execution of the canonical file. Neon restrictions required manual/provider-compatible handling. The resulting roles and principal permission boundaries were inspected and matched the intended design. Treat this as a Neon-compatible implementation, not byte-for-byte execution of the canonical migration.
- Migration `0017` was applied using `scripts/neon/apply-0017.mjs`. The adapter uses explicit `SET ROLE` sections for owner-scoped function ACL changes and comments, and a SET-only membership for the migration executor. It does not grant application roles membership in API-owner or worker roles.
- Migration `0018` was applied using the Neon-compatible owner-scoped procedure. The public price function retained its expected owner, `SECURITY DEFINER`, fixed `search_path`, and application EXECUTE grants; the API owner did not retain schema CREATE.
- The platform-managed grantor membership used by the Neon adapter is a provider-specific detail and should not be described as revoked by the migration session.

## Limitations and unresolved evidence

1. No migration ledger such as `schema_migrations` or `migration_history` was found in the inspected schemas.
2. Therefore, this inspection cannot prove the exact application timestamp, order, or file hash used for each historical migration.
3. For migrations `0001–0015`, catalog evidence supports the expected structures and permissions, but does not independently establish byte-for-byte migration provenance.
4. The application API routines were inspected through catalog metadata and ACLs. A live backend connection using a dedicated application LOGIN identity was not tested because no such identity or secret exists.
5. No live public API integration test was run from the website.
6. This baseline does not certify production and does not include changes to production.

## Safety boundary

This document records observations only. During the review:

- No SQL migration was executed.
- No schema, role, privilege, data, or Neon setting was changed.
- No application LOGIN role, connection string, or secret was created.
- The production branch was not accessed for modification.
- The temporary test branch was left untouched.

## Next step

After review and acceptance of this baseline, design the website integration in small read-only stages, beginning with category reads, then public prices, then published listings. Keep the application connection identity least-privileged and test it on development only. Do not enable writes, admin endpoints, worker scheduling, or production connectivity as part of the initial public-read integration.
