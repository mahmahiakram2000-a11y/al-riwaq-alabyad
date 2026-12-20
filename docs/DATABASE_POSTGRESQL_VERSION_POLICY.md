# PostgreSQL Version Policy

> Status: proposed repository policy for review.
> Scope: development and disposable test environments.
> This document does not change, upgrade, or otherwise modify any Neon branch or production database.

## Decision

PostgreSQL 18 is the project's standard version for new development and disposable integration-test environments.

The current Neon development environment was observed running PostgreSQL 18.7. This existing environment is the practical baseline for ongoing development.

## Compatibility testing

The CI validation workflow currently tests migrations and worker integration against PostgreSQL 16 and 18.

Keep both versions in the compatibility matrix for now. PostgreSQL 18 is the primary development baseline; PostgreSQL 16 remains a compatibility check while the project still has historical documentation and test coverage for it. Removing PostgreSQL 16 from CI is a separate decision and should only happen after reviewing deployment/provider requirements and the remaining compatibility value.

New database-specific changes should be validated on PostgreSQL 18. Where the CI matrix runs both versions, changes should continue to pass both until that matrix is deliberately revised.

## Scope and safety boundaries

This decision is documentation and development policy only. It does not:

- change the PostgreSQL version of any Neon project or branch;
- apply, replay, or modify database migrations;
- change production database settings or connection strings;
- create database roles, login credentials, or secrets;
- change Vercel environment variables or deployment configuration.

Any future Neon upgrade, branch recreation, migration application, production change, or credential creation requires its own review and explicit approval.

## Deployment checks before launch

Before connecting the live application or choosing a production database target, verify:

1. The selected hosting provider supports PostgreSQL 18 for the intended plan and region.
2. The deployed PostgreSQL driver and runtime are compatible with the provider's PostgreSQL 18 service.
3. All repository migrations and relevant integration/security tests pass against PostgreSQL 18.
4. Provider-specific SQL adapters and role/privilege setup have been tested on a disposable branch or database.
5. The production database version and migration state are inspected independently; this policy must not be treated as proof that production is already on PostgreSQL 18.

## Rationale

PostgreSQL 18 matches the version already used by the Neon development branch and provides one clear default for new work. Retaining PostgreSQL 16 in CI temporarily preserves useful backward-compatibility coverage without making it the project's primary development target.
