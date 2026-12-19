# Private Image API Rate-Limiting Design

> Status: proposed design for review; not implemented or activated.
> Scope: abuse resistance for the private public-listing-image GET endpoint.
> This document changes no runtime code, database schema, hosting configuration, provider account, secret, or deployment.

## 1. Goals and non-goals

Goals:
- Reduce abusive request bursts before they consume application, database, or object-storage resources.
- Preserve ordinary browsing, including multiple visitors behind carrier-grade NAT or shared Wi-Fi.
- Apply limits consistently across all application instances.
- Keep authorization independent from rate limiting: every image request must still pass the existing listing/image resolver before storage is read.
- Avoid exposing whether a listing or image exists through rate-limit responses.

Non-goals:
- Authentication or user accounts for public visitors.
- Permanent IP bans, fingerprinting, or invasive browser tracking.
- Database-backed counters.
- Enabling or selecting a rate-limit vendor.
- Activating Neon, R2, a WAF, CDN, or any production setting.

## 2. Existing request path and controls

The current route is:
`app/api/public/listings/[listingNumber]/images/[imageId]/route.ts`.

The existing route core validates route identifiers, resolves authorization through the database, and only then reads the private object. It bounds image size to 15 MiB, checks image content, applies restrictive response headers, and uses a per-process storage-read concurrency bound (currently eight reads per process).

Important distinction:
- The existing concurrency bound protects one process from too many simultaneous storage reads.
- It is not a request-rate limit and is not shared between instances.
- Requests can still reach the application and resolver before being rejected by that local storage concurrency bound.
- No shared edge or distributed per-client rate limiter is currently part of this design.

The authorization resolver remains authoritative. A rate-limit pass never grants access, and a rate-limit rejection must happen before resolver/database/storage work whenever enforced at the edge.

## 3. Proposed layered architecture

### Layer A — trusted edge limiter (primary per-client control)

Enforce limits at the trusted hosting/WAF edge before forwarding the request to Next.js.

Initial values for controlled load testing, not production commitments:

| Window | Initial threshold |
|---|---:|
| Short burst | 30 requests per 10 seconds per normalized client network key |
| Sustained | 180 requests per 60 seconds per normalized client network key |

Requirements:
- Select and document one concrete algorithm (for example, token bucket or sliding window) before implementation; specify its boundary semantics, clock assumptions, burst behavior, and how concurrent requests are serialized.
- Use an atomic distributed primitive supplied by the chosen edge platform. The two windows must be evaluated atomically or with well-defined independent counters, so simultaneous requests cannot exceed the intended thresholds through race conditions.
- Define how the implementation calculates the next permitted request time when more than one window is exceeded; `Retry-After` must reflect the earliest instant at which all enforced windows permit another request.
- The edge must key only from the client address observed by the trusted edge, not an arbitrary client-supplied header.
- The origin must not be directly reachable in a way that bypasses the edge policy. If direct-origin access is required for operations, it must use a separate authenticated path, not a client-controlled forwarding header.
- Return 429 with `Retry-After` when a client-specific limit is exceeded.
- Do not cache a 429 response as a successful image response.

The values must be tuned against observed legitimate browsing and load tests. Carrier-grade NAT, universities, offices, and shared household connections can place many legitimate visitors behind one IPv4 address. Do not introduce permanent bans or aggressive escalation based only on a shared IP key.

### Layer B — application guardrails (secondary)

Keep the current per-process storage concurrency limit of eight as a last-resort resource bound, subject to load testing.

Additionally, before any runtime implementation:
- Confirm a finite end-to-end route deadline and bounded provider read timeout.
- Ensure aborted requests cancel or destroy upstream storage streams.
- Keep the 15 MiB maximum response size.
- Keep validation and authorization before storage access.
- Do not increase database connection pool size to compensate for abusive traffic.
- Consider a small bounded queue only if measured behavior justifies it; otherwise reject excess concurrent work promptly rather than allowing unbounded waiting.

A local application limiter may be added as defense in depth, but it must not be described as global or used as a replacement for the edge limiter.

### Layer C — global resource protection

The chosen platform must provide a global or regionally coordinated control for aggregate route load and origin protection, or the application must use a separately approved distributed limiter.

Requirements:
- Protect aggregate request rate and concurrent origin work across all instances.
- Apply an explicit ceiling to concurrent storage reads globally where the provider/runtime architecture supports it.
- Avoid a PostgreSQL counter/table for each request.
- If the selected platform cannot offer a reliable distributed/global primitive, document the gap and do not claim global enforcement.

## 4. Client address and privacy rules

- Derive the client address only from the hosting edge's documented, authenticated request metadata.
- Never trust arbitrary `X-Forwarded-For`, `X-Real-IP`, `Forwarded`, or custom client headers supplied by the internet.
- Normalize IPv4 and IPv6 consistently. Evaluate IPv6 aggregation (for example, a /64 network key) carefully so trivial address rotation does not defeat limits while shared networks are not overblocked.
- Do not persist raw IP addresses in application logs or analytics for this feature.
- If a distributed key requires a client identifier, derive a keyed HMAC from the normalized address using a server-side secret held only by the selected limiter/edge environment. Never use an unhashed IP as a durable key.
- Define key rotation and retention with the selected platform. Rate-limit keys should expire with their windows; do not create a long-lived visitor identifier.
- Do not use browser fingerprinting, user-agent-only identity, or query parameters as identity.
- Do not log image UUIDs, internal storage keys, credentials, or raw provider errors.

## 5. Response contract

For a limit rejection:
- HTTP status: `429 Too Many Requests`.
- `Retry-After`: integer seconds, rounded up, until the earliest instant at which all currently enforced windows permit another request under the selected algorithm. If multiple windows are exceeded, calculate against all of them rather than reporting only one window.
- `Cache-Control: private, no-store`.
- `X-Content-Type-Options: nosniff`.
- Generic response body, for example: `{"error":"rate_limited","message":"طلبات كثيرة، يرجى المحاولة بعد قليل."}`.
- Do not disclose which counter/window was exceeded, client key, listing existence, image existence, or provider details.

For limiter infrastructure failure:
- The image route must not silently bypass the edge control.
- Prefer fail-closed for this sensitive resource: return a generic 503 with `Cache-Control: private, no-store` and `X-Content-Type-Options: nosniff` if the trusted limiter cannot determine a decision.
- The hosting design must provide health/alerting for limiter failure. Do not turn a fail-closed response into a permanent outage without monitoring and an operator recovery path.

For ordinary authorization outcomes, preserve the current generic 404/503 behavior and never let rate-limit handling weaken the resolver contract.

## 6. Fairness and abuse considerations

- Apply the per-network thresholds as a coarse abuse control, not proof of a person's identity.
- Do not automatically ban a network for a single threshold breach.
- Use short-lived penalties only if later telemetry demonstrates they are necessary and they are separately reviewed.
- Test multiple legitimate visitors sharing one IPv4 address and visitors using IPv6 privacy addresses.
- Do not introduce a per-image cap that prevents multiple visitors from viewing a popular listing.
- Avoid returning different rate-limit messages for valid versus invalid listing/image identifiers.

## 7. Observability

Collect aggregate counters only:
- requests allowed, limited, and rejected due to limiter failure;
- response status and latency buckets;
- aggregate resolver and storage error counts;
- aggregate concurrency saturation and timeout counts.

Do not record raw IP addresses, HMAC client keys, listing numbers, image UUIDs, storage keys, or response bodies in routine telemetry. Define short retention and access controls for operational metrics.

Alert on sustained 429 spikes, limiter errors, unusual 503 rates, and sustained concurrency saturation. Metrics must not become a secondary source of sensitive browsing histories.

## 8. Required test plan before implementation approval

### Edge policy tests
1. 30 requests inside the short window are allowed according to the selected algorithm; the next request is limited.
2. The sustained window limits a client even when requests are paced to avoid the short burst threshold.
3. Window expiry restores access without a permanent ban.
4. Two independent application instances share the same distributed decision.
5. Requests with spoofed forwarding headers cannot change the trusted client key.
6. IPv4, IPv6, IPv6 prefix aggregation, and normalization cases behave as documented.
7. Multiple legitimate simulated users behind one shared IPv4 address are not unreasonably blocked at expected browsing rates.
8. Limiter outage returns 503 and does not forward requests to the application.

### Application integration tests
1. Edge-limited requests cause zero route, resolver, database, and storage calls.
2. Resolver denial still causes zero storage reads even when the edge limiter allows the request.
3. Resolver/database failure still causes zero storage reads.
4. The current per-process concurrency bound remains effective under concurrent requests.
5. Aborted clients cancel upstream reads and release concurrency slots.
6. A storage timeout releases resources and returns a generic failure.
7. Oversized or invalid image bodies remain rejected.
8. 429 and 503 responses carry `Cache-Control: private, no-store` and `X-Content-Type-Options: nosniff`, and expose no internal identifiers.
9. Ordinary requests below the threshold continue to work across multiple visitors.

Tests should use deterministic fake clocks and in-memory test doubles for unit tests, plus a platform-specific staging test for distributed edge behavior. Do not connect staging tests to production resources.

## 9. Rollout gates

No implementation or activation until all of the following are separately reviewed:
1. Select the hosting/edge platform and confirm its exact rate-limiting semantics, trusted client-IP metadata, distribution model, failure behavior, and pricing.
2. Establish baseline legitimate traffic and run load tests to tune thresholds.
3. Implement the policy in a dedicated development branch and PR.
4. Pass unit, integration, spoofing, fairness, multi-instance, and failure-mode tests.
5. Review observability and retention.
6. Obtain explicit approval before changing any production/WAF/hosting configuration.

This design does not authorize creating accounts, enabling services, adding secrets, connecting Neon or R2, deploying, or changing production settings.

## 10. Decision record

Proposed initial thresholds: 30/10 seconds and 180/60 seconds per normalized client network key.

Decision status: accepted as a design baseline only after owner review; thresholds remain provisional until traffic measurements and platform selection. No runtime behavior changes are included in this document.
