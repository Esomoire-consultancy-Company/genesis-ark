# GEN-SVC-003 — Electronics Service Cloud Store R0.1

Status: bounded reference implementation, synthetic data only. No production deployment.
Domain: Technology Arc 04. Reference interfaces: Genesis Registry, DigitalMe, Warden, RiverOS, SILK, VSR Location OS.
Author attribution: Faiz Ahmed (concept); implementation draft for review.

## Run
Node.js: `node electronics-service/reference.mjs`. No dependencies. The assertion suite exercises the in-memory domain model. Do not expose this module as a network API: actor IDs are test inputs, not authenticated principals.

## Location provisioning contract
Each independent service business has its own tenant and one or more registered locations. Backend Door provisioning must bind Estate/Location IDs, tenant ID, qualified repair capability, roles, policy version, service catalog, evidence target and finance mandate. Open Door publishes only service availability and public prices; federated visibility requires customer selection; private rooms require explicit grants. No live device access is included.

Rooms: Reception, Diagnostics, Repair, Parts, Quality, Commercial, Return Back, Engineering. First executable slice: intake, diagnose, quote, approve, assign, consume, repair, quality pass/fail, customer handback. Return Back and Engineering analytics are subsequent slices.

## Authorization
| Verb | Principal | Gate |
|---|---|---|
| intake | reception | tenant device registration |
| diagnose | engineer | received |
| quote | finance | diagnosed, integer paise, payer, coverage reference for warranty |
| approve | owner customer or warranty officer | quoted, payer-specific authority |
| assign | engineer | approved, same-tenant technician |
| consume | inventory | assigned, compatible part, adequate stock |
| repair | assigned technician | assigned, report |
| quality | independent quality role | repaired, evidence, pass or rework |
| handback | owner customer | quality passed, receipt |

No direct mutation endpoint. Customer reads own work orders; technician reads assigned orders; trusted staff roles read within tenant in this demo. Production must further scope staff by location, capability and assignment, and restrict event fields by purpose. Test roles are single-role and immutable within the seeded fixture.

## Data contracts for backend implementation (not migrated)
- Tenant/location/membership: composite tenant-bound keys, role grants, expiry, revocation.
- Device/passport: tenant, owner principal, brand, model, serial token, warranty policy version; transfer via independently verified workflow.
- Work order: tenant, location, device, owner, assignment, state, severity, revision, idempotency key.
- Diagnosis and quote version: failure code, estimate line items, payer, tax, coverage decision reference, approval bound to exact quote revision.
- Part and stock movement: compatible model/BOM version, batch, cost paise, quantity, stock location; atomic stock and ledger updates.
- Repair/QA: procedure version, evidence references, test result, separate principals.
- Evidence outbox: append-only event id, actor, timestamp, previous state, new state, correlation and policy version. Redact customer data; retention policy, external evidence verification and replay protection required.
- Settlement: invoice and warranty payable records; no fund custody or automatic transfer. SILK adapter later.
- R&D aggregate: cohort denominator, warranty exposure, component failure codes, repeat repair, supplier batch, cost severity; de-identify before cross-tenant aggregation.

## Mandatory production acceptance
Verified DigitalMe authentication and tenant membership; RLS/API authorization tests for every role; deny cross-tenant references via composite foreign keys; transaction-safe state changes and inventory; quote change requires renewed approval; exact warranty entitlement validation; approval and safety checks before repair; cancellation, disputes, warranty refusals and repeat repair workflows; separate consent for diagnostics and data access; no customer passcodes stored; evidence integrity and retention; finance reconciliation; service load test, supplier agreements, spare BOM and product safety qualification. No production claims until accepted.

## Financial parameters
Carry GEN-SVC-002 assumptions as editable inputs, not actual rates: 500 devices, INR 1.8 crore illustrative sales, INR 7.4 lakh warranty provision, INR 13.2 lakh annual shared service overhead. Expected claims at 5% = INR 1.625 lakh. Provision is a forecast liability, not additional realized expenditure. Obtain actual quotes and field data. No finance account or payment integration in R0.1.

## Handover
Next integration: map existing Registry and DigitalMe identifiers; select nonproduction backend; create migrations and transactional API; verify RLS and negative tests; bind a service operator pilot. Do not merge or deploy without review.
