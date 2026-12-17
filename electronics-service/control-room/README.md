# GEN-SVC-013 — Unified Electronics Lifecycle Control Room R0.1

Status: consolidated package register and bounded executable readiness/financial reference. Not a deployed control plane. No real data, live identity, financial posting or activation. Technology Arc 04. The control room coordinates rather than replaces legal owners and authorized operator functions.

## Package register
packages.json indexes GEN-SVC-001 through 013. The first two artifacts are not present/verified in this branch; references to them are historical. The remaining package docs were checked on the branch. Counts summarize separate reference harness runs, not an integration test result. Run this increment:
node --input-type=module -e "import {runControlRoomTests} from './electronics-service/control-room/master.mjs'; console.log(runControlRoomTests())"
23 reference assertions passed before commit.

## Master workspaces
Manufacturing: product and component BOM, batch, cost, supplier, release. Procurement: approved purchasing, warranty and service stock. Distribution: title, custody, shipment and sale. Service: work orders, exact quote and quality handback. Warranty: accepted claims, pending liabilities and recoveries. Inventory: reservations, quarantine, movement and reconciliation. Return Back: custody, disposition, data handling and secondary release. Finance: separate revenue, operating costs, inventory and provisions. Engineering: age-matched reliability cohorts and verified root-cause feedback.
Common integration: Genesis Registry authoritative asset identity, DigitalMe principal, Warden decision, RiverOS evidence, Sentinel independent assurance, SILK authorized reconciliation, Arc 13 approved funding. No direct cross-tenant raw data access; manufacturer views require approved aggregate data. Manufacturing/distribution execution, resale and actual treasury remain target workspaces rather than implemented integrations.

## Readiness
readiness(input) checks twelve gates for a tenant/location/release and a supplied reference clock. Missing, conflicting, blocked, expired or unverified evidence cannot pass. Complete records yield eligibleForActivationReview only, never activated. Input evidence is presumed normalized by a trusted server; flags do not establish authentic approval. Production requires signed, case-bound records, authority/independence checks, revocation, server time and durable decision records. All gates applied conservatively to full-scope service store; narrower counter-only release requires explicit approved applicability policy.

## Financial reconciliation
reconcile(input) accepts one tenant/product/period scoped snapshot with unique ledger line IDs/references and integer paise, already independently reconciled. Separates four revenue streams (new, paid service, spare parts, refurbished), operating costs and warranty recoveries. Closing inventory, closing warranty provision and capital expenditure are displayed separately; not added to operating costs. Manufacturing cost means matched cost of units sold, not cash paid to manufacture unsold stock; other costs must be mutually exclusive and matched to period. No internal transfers recognized as external revenue; source must eliminate intercompany double counts. Recovery offset only against scoped recorded warranty costs in this simplified slice. Provision movement, depreciation, accrual adjustments, taxes, refunds, inventory valuation and cash flow are not modeled. This is management scenario contribution, not statutory profit. No funds, automated procurement or entries. Source-class label is not evidence. Snapshot completeness, ledger identity and authorization require independent verification.

## Release priorities
P0: resolve isolated database test capacity, execute schema and negative/concurrent tests, verified identity/policy adapters and least-privilege grants; production unchanged.
P1: unify registry IDs, authoritative transactional stock and order ledger, decision-bound events, durable RiverOS delivery and reconciliation. Do not maintain duplicate inventory across references.
P2: browser acceptance, partner evidence, physical commissioning, warranty and recovery contracts, independent Sentinel and operator acceptance.
P3: controlled three-partner pilot only after approved release; measure outcomes, review scope and expand only by authorized decision.

No separate manufacturing or financial systems deployed. Previous Neon HTTP 423 remains last known blocker, not rechecked in this increment.
