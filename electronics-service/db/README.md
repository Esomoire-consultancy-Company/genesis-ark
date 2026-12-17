# GEN-SVC-004 — PostgreSQL integration candidate

Status: source committed; PostgreSQL execution NOT verified. Neon verification branch creation returned HTTP 423 quota exceeded on 2026-12-17. No migration was run on the parent qualification database. Do not merge as production-ready.

## Disposable database verification
Use a fresh authorized PostgreSQL 17+ development database, with psql configured securely:
```sh
psql -X -v ON_ERROR_STOP=1 -f electronics-service/db/schema.sql
psql -X -v ON_ERROR_STOP=1 -f electronics-service/db/acceptance.sql
```
Schema is deliberately standalone (not a Supabase CLI-generated migration). The acceptance suite wraps synthetic fixtures in BEGIN/ROLLBACK. Never run against live customer data. Inspect RLS, privileges, owner separation and concurrency with two independent connections before integration.

## Command contract
Server-side only: act(tenant UUID, location UUID, actor UUID, order UUID, expected_revision integer, request UUID, verb text, payload JSONB). The caller must be a trusted server with independently authenticated DigitalMe subject and verified Warden permission. The actor argument is not proof of identity. The private schema and functions revoke PUBLIC access; no application roles are granted yet. Never expose these SECURITY DEFINER procedures directly to clients. Production must use a dedicated non-login function owner with least privileges, a narrowly scoped gateway role, membership provisioning and revocation through the existing registry. Validate identity, session, consent and location scope at the gateway.

order_status takes tenant, location, authenticated actor, order IDs and returns a restricted status record. No direct customer table access. Staff role scope is location-bound, not yet capability-specific. All seven tables have RLS enabled without public policies; owner-controlled routines intentionally bypass the default-deny table policies. Supabase integration must separately inspect explicit grants/default privileges and exposed schemas; no integration or RLS advisor run has occurred.

A successful command advances the revision and emits a unique evidence record atomically. Duplicate request IDs are rejected (not replayed as a successful response); the gateway must reconcile ambiguous network responses before retrying. Inventory movement is transactional with stock decrement and evidence; quantities are positive integers and monetary values integer paise. Evidence is a database journal, not yet a tamper-evident or delivered RiverOS stream.

## Outstanding before release
1. Run the acceptance suite and concurrency/privilege tests on the disposable database.
2. Map actual Genesis Registry IDs, verified DigitalMe identity, Warden AAN grants and location provisioning. Do not populate production memberships from test data.
3. Add authenticated server API, exact request/response validation, canonical error mapping, quote line items, revised-quote approval and replay response reconciliation.
4. Verify warranty coverage against a real entitlement source; current reference only checks a coverage reference is present. Add part reservations, refunds/returns, cancellation, disputes, receipt alternatives and consent.
5. Implement durable RiverOS delivery with idempotent consumer and outbox acknowledgement; record actual costs, supplier recovery and warranty exposures without moving funds.
6. Run independent Sentinel acceptance, least-privilege tests and approved deployment plan.

No live service-store, customer identity, payment, production database or physical device was connected in this increment.
