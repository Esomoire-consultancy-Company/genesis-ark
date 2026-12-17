# GEN-SVC-005 Gateway R0.1
Status: executable reference, no live authentication, network endpoint, database grants or deployment.
Run tests from repository root with Node 20+:
```sh
node --input-type=module -e "import {runSelfTest} from './electronics-service/gateway.mjs'; import {runAdapterTest} from './electronics-service/db/adapter.mjs'; console.log(await runSelfTest(),await runAdapterTest())"
```
19 gateway and 9 adapter assertions passed in a JavaScript execution harness before committing. Tests use synthetic dependency implementations; no PostgreSQL calls were made. GEN-SVC-004 Neon quota blocker remains unresolved.

## Server boundary
gateway(req,deps) accepts method GET or POST, a bearer token extracted by a trusted HTTP adapter, and a parsed body. For GET the HTTP adapter should map validated path/query parameters to body (no GET request body on the wire).
GET: tenant, location, order UUIDs.
POST: tenant, location, order, revision, request UUID, verb, payload. Unknown fields rejected. Actor supplied only by verified identity adapter. Exact verb-specific validation; monetary amounts integer paise. No automatic retries. Duplicate or stale responses return conflict. Unknown outcomes require reconciliation before retrying. Current SQL does not provide a request-status lookup, so reconciliation remains a release gate.
Dependencies:
- identity.verify(token): validated issuer, audience, signature, expiry, revocation and subject mapping; return subject UUID, sessionId, active, expiresAt epoch ms. Adapter must reject invalid or revoked credentials.
- warden.authorize(scope): authoritative policy decision bound to subject, session, tenant, location, order, verb, request, revision, payload; deny by default, return allowed, grant ref and expiry. The reference trusts this injected adapter; policy decision is not persisted or atomically rechecked by SQL yet.
- warranty.verify(scope): authoritative entitlement and cost coverage check for warranty quotes; current reference requires valid=true, revalidation at approval and settlement remains outstanding.
- db.act/status: server-only parameterized database adapter; query executor must use dedicated least-privilege connection, not admin or browser credentials.
Response only returns status, order ID, revision and for reads permitted quote fields; no raw database exceptions or secret metadata. HTTP framework, body size limits, rate limits, TLS, CSRF decisions, timeout/abort and logging/redaction remain integration work. Verify grant/session expiry at point of execution and address revocation races. GET read is also policy gated.

## Operations
intake, diagnose, quote, approve, assign, consume, repair, quality, handback. Read status separate. No payment transfer, remote device control, or RiverOS delivery.
## Release gates
Validate real DigitalMe and Warden contracts against authoritative existing registry; map actual tenant and device identifiers. Run database schema and acceptance tests, least-privilege and concurrent transaction tests. Add durable decision/audit and request reconciliation, real warranty entitlement and consent checks, approved HTTP binding, rate controls and independent Sentinel verification. Do not grant direct client access or merge as production-ready.
