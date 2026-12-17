# GEN-SVC-014 — Integrated engineering acceptance R0.1

Date: 2026-12-17. Status: reference acceptance passed; production activation BLOCKED.
Baseline Git revision: 30a1ff9f5ae179c5a043a86e8ce08c83c5205b6c.
Boundary test commit: b74fcf0b03011d939f089bd878cb95b7d07e1348.

## Executed verification
The committed source files were fetched at the exact baseline revision and executed in a JavaScript harness using their exported functions (module export syntax adapted for the harness; not a Node or GitHub Actions run). The workspace test was executed with its imported functions supplied from the same pinned source. All passed.

| Suite | Assertions |
|---|---:|
| reference.mjs | 16 |
| gateway.mjs | 19 |
| db/adapter.mjs | 9 |
| ui/workspace.test.mjs | 16 |
| provisioning/qualification.mjs | 14 |
| intelligence/cohort.mjs | 25 |
| pilot/economics.mjs | 9 |
| spares/inventory.mjs | 27 |
| return-back/recovery.mjs | 24 |
| control-room/master.mjs | 23 |
| Baseline total | 182 |
| acceptance/boundary.test.mjs | 16 |
| Total reference assertions in this acceptance exercise | 198 |

The additional boundary test joins actual gateway, parameterized database adapter, and in-memory workflow via a synthetic SQL executor. It verifies nine successful service operations, identity derivation, policy denial before querying, revision conflict, premature handback denial, read projection, nine evidence records and INR 700 issued part cost. These are not independent production security or PostgreSQL transaction tests. The reference tests across spares, return-back, analytics and control-room remain separate, not a unified live ledger.

## Reproduce
From repository root using Node 20+:
```sh
node electronics-service/acceptance/run.mjs
```
The runner checks exact assertion counts and imports the existing workspace and boundary suites. Run independently in CI before release. This runner was authored after the above harness run; native Node runner execution has not yet been verified here.

## Database blocker
The isolated verification branch creation was retried on the existing Genesis contextual-onboarding qualification test project. Neon returned HTTP 423 quota exceeded. No schema was applied; the existing database and its default branch are unchanged by this attempt. Local runtime did not have PostgreSQL server binaries available. Do not use the production/default database to bypass the capacity restriction. Provide a separately approved disposable PostgreSQL environment, then run db/schema.sql and db/acceptance.sql, transaction/concurrency tests and privilege checks.

## Integration findings / release blockers
- P0: Database execution, RLS and function ownership/grants, concurrent stock updates and replay reconciliation remain unverified.
- P0: Real DigitalMe subject/session, Warden decision binding, expiry and revocation must be checked at execution; the SQL does not persist the gateway's admission decision. Live warranty approval revalidation remains absent.
- P1: The work-order service consumes stock directly in its reference; GEN-SVC-011 uses separate reservation/lot state. Replace both with one authoritative transactional stock movement/reservation ledger, including quote quantity caps, compatibility and quarantine. No duplicate decrements.
- P1: GEN-SVC-012 return evidence must be case-bound and custody reconciled with the stock ledger. Evidence references alone do not establish actual sanitization or recovery.
- P1: RiverOS durable delivery, unique event IDs, acknowledgment, replay and source reconciliation remain unimplemented. Reconciled financial/analytics inputs require authoritative ledgers and measured exposure.
- P2: Real UI integration, browser/accessibility acceptance, partner and physical qualification, independent Sentinel approval, and agreed commercial mandates remain open.
- GEN-SVC-001 and original GEN-SVC-002 workbook are historical/external to branch; their provenance still requires integration review.

## Disposition
PR #40 remains a draft review branch. No production merge, live activation, procurement, finance posting, customer data intake or physical partner onboarding. 198 assertions are reference checks, not production readiness. Next: prove the single transactional service/inventory/evidence boundary in an approved isolated database; build live adapters only against authoritative existing registry contracts.
