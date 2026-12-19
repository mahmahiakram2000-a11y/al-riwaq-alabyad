# Private Image API Rate-Limit Monitoring and Test Plan

## Status

- Design status: approved for planning.
- Implementation status: not enabled.
- Vercel plan considered: Hobby.
- Scope: private listing-image delivery endpoint only.
- This document is a monitoring and test plan. It does not authorize production configuration changes.

## Goals

1. Observe request patterns before blocking visitors.
2. Validate the proposed short-window threshold against real traffic.
3. Detect false positives, especially for visitors behind shared carrier, university, office, or household IP addresses.
4. Verify that the application-level safeguards remain effective.
5. Record the limits of regional counters so they are not mistaken for a globally consistent counter.

## Proposed Edge rule for Hobby

Vercel Hobby supports one rate-limiting rule per project. Therefore, the initial candidate is:

- Match only the private image API route:
  `/api/public/listings/*/images/*`
- Key: the platform-provided, trusted client network identity. Do not derive the key from an arbitrary client-supplied forwarding header.
- Threshold: 30 requests per 10 seconds.
- Initial mode: **Log / observe only**. Do not block during the observation period.

The previously discussed 180 requests per 60 seconds threshold is not configured as a second rule on Hobby. The 30/10-second candidate is not equivalent to a complete two-window policy: fixed windows can permit bursts around window boundaries.

Vercel rate-limit counters are regional, not one globally shared counter. Requests distributed across regions may therefore exceed the nominal threshold in aggregate. This limitation must be included in any interpretation of the observations.

## Cost and included-usage guardrail

The current Vercel documentation lists **1,000,000 allowed rate-limited requests as included on Hobby**. It separately lists a regional reference price of **$0.50 per 1,000,000 allowed requests**. Do not interpret that reference price as proof that Hobby automatically bills overages: Hobby is a usage-capped plan, and Vercel states that exceeded usage limits generally require waiting for the relevant reset period rather than purchasing additional usage.

Before any rule is enabled, verify the current project's actual plan, the WAF rate-limiting usage meter, the applicable region, and the current pricing/limit presentation in the Vercel dashboard. Do not assume that Log mode is cost-free or exempt from the rate-limiting usage meter: the rule evaluates matching requests, and the documentation describes pricing by allowed requests. Treat the dashboard meter as authoritative for observed consumption.

References (re-check before production approval):

- [Vercel WAF Rate Limiting — limits, Log action, regional counters, and included requests](https://vercel.com/docs/vercel-firewall/vercel-waf/rate-limiting)
- [Vercel WAF Usage & Pricing](https://vercel.com/docs/vercel-firewall/vercel-waf/usage-and-pricing)
- [Vercel Hobby Plan — usage caps](https://vercel.com/docs/plans/hobby)

## Observation procedure

1. Confirm that the rule matches only the private image API route and does not match public pages, listing metadata, or unrelated APIs.
2. Configure the candidate rule in Log mode only after a separate production-change approval.
3. Observe representative traffic across normal visitor periods and peak periods.
4. Record aggregate counts, timestamps, rule outcomes, and region-level information where available.
5. Review the WAF rate-limiting usage meter and included-usage consumption during the observation period; do not infer billing from raw request totals alone.
6. Do not place raw IP addresses, image UUIDs, listing codes, storage paths, or secrets in ordinary application logs.
7. Review apparent repeat-request patterns and likely shared-IP effects before proposing enforcement.

## Test cases

| Case | Expected observation |
| --- | --- |
| Normal browsing of a listing gallery | Requests are logged without blocking in observation mode. |
| More than 30 matching requests within 10 seconds | The rule records a threshold event; observation mode does not block. |
| Requests to unrelated API routes | The rule does not match. |
| Requests to public listing metadata | The rule does not match. |
| Visitors sharing one public IP | Potential aggregation is identified and reviewed to avoid harming legitimate visitors. |
| IPv6 clients | Confirm the platform's key behavior; do not assume prefix normalization unless documented. |
| Requests served in different regions | Confirm regional-counter limitations; do not interpret counters as globally aggregated. |
| Client disconnect during image streaming | Application stream cancellation and resource cleanup behave as designed. |
| Concurrent storage reads | Existing process-local concurrency cap of 8 remains in force. |

## Application safeguards to retain

- Keep the existing process-local limit of 8 concurrent storage reads per server process.
- Retain strict validation of listing identifiers and image identifiers.
- Retain database authorization checks before storage access.
- Retain the 15 MiB image size limit and content/type validation.
- Verify bounded timeouts and cancellation when the client disconnects before enforcement is enabled.
- Do not introduce a PostgreSQL counter for every image request.

## Enforcement readiness criteria

Do not change the rule from Log to blocking until all of the following are reviewed:

- The observed traffic is representative of normal and peak use.
- Legitimate shared-IP users are not likely to be blocked at an unacceptable rate.
- Route matching is verified to be narrowly scoped.
- The response behavior for blocked requests is verified: HTTP 429, a correct `Retry-After`, `Cache-Control: private, no-store`, and `X-Content-Type-Options: nosniff`.
- The response body is generic and does not reveal internal identifiers or storage details.
- Included-usage consumption and any applicable pricing are reviewed against the dashboard.
- Rollback steps are documented and tested operationally.

## Failure and privacy requirements

- Do not silently bypass rate limiting if the enforcement component is unavailable. The previously approved design calls for a generic 503 fail-closed response if an application-side limiter is later introduced and unavailable.
- Do not impose permanent IP bans.
- Do not log raw IP addresses or image/listing/storage identifiers in ordinary operational logs.
- If a short-lived pseudonymous identifier is needed for analysis, use a keyed HMAC with key rotation and limited retention; do not store the raw IP.
- Do not add database tables solely for this rate limiter.

## Explicitly out of scope

This plan does not authorize:

- Enabling or changing a Vercel Firewall rule.
- Switching from Log mode to blocking.
- Upgrading the Vercel plan.
- Introducing Cloudflare, changing DNS, or changing origin routing.
- Adding secrets, credentials, or environment variables.
- Changing production code, deploying, or modifying the database.

Each of those actions requires a separate review and explicit approval.

## Review outcome template

Before enforcement is proposed, record:

- Observation period:
- Approximate matching request volume:
- Rule events by time window and region:
- WAF rate-limiting usage-meter consumption:
- Suspected false positives / shared-IP effects:
- Route-scope verification:
- Application safeguards verification:
- Recommendation: continue observing / revise threshold or key / propose enforcement.
