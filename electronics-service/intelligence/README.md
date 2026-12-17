# GEN-SVC-008 — Manufacturer intelligence R0.1

Status: executable analytical reference; no field dataset connected. 25 synthetic assertions passed before commit. Run:
```sh
node --input-type=module -e "import {runCohortTests} from './electronics-service/intelligence/cohort.mjs'; console.log(runCohortTests())"
```

## Input and scope
analyze(input) accepts a trusted, reconciled snapshot scoped to one tenant and brand. Device records carry pseudonymous ID, model, batch, sale day, observed-through day, warranty days and completeness indicator. Case records carry unique ID, device ID, opening/closure day, component and supplier batch, service kind, adjudication status, integer paise cost breakdown and recovery, technician minutes and part quantity. Dates are integer days in a consistent epoch. Source class is synthetic or verified_field; this label is not evidence of authenticity. Reject duplicates, cross-scope references, invalid dates, negative amounts, excess recoveries and missing device links.

## Metric dictionary
For each model and production batch, eligible devices have complete observation through the specified horizon and coverage for that horizon. Include cases opened within that horizon. Accepted claims per device counts events; claim-device rate counts distinct affected devices. Pending claims reported separately. Observed failure-device rate includes recorded failure cases regardless of claim adjudication. This is reported service incidence, not independently measured physical failure probability.
Gross warranty cost = recorded parts + labour + logistics + other costs for accepted claims. Net = gross less recorded recovery. Average closed claim uses closed accepted claims only; recorded net cost per eligible device includes open accepted claims. Neither measures ultimate warranty liability or unreported failures.
Repeat cases count eligible closed failure cases followed by another recorded failure on the same device/component within 30 days. Only cases with the full 30-day window inside the cohort horizon enter denominator. Repeat rate is case-based, not device-based.
Component/supplier-batch incident mix is case count, recorded net cost and consumed units. Do not call it a supplier failure rate without the installed component denominator, validated root cause and comparable observation duration.
Zero denominators return null. Warranty expiry and observation cutoffs must be reconciled to authoritative policy and data sources. Later settlement costs can change the snapshot.

## Operational feedback
Merchandising: compare validated component exposure and consumption, request supplier corrective actions and replenishment.
Finance: reconcile realized costs and supplier recoveries; estimate remaining obligations separately with maturity curves and uncertainty. No automated provision changes.
Synnergyze: investigate repeated failure codes and confirm root cause before changing design.
Sentinel: verify source rights, cohort completeness, case deduplication, cost ledger and approved de-identification.
WRP: compare published quotations with actual cost; each independent partner sets own prices.
RiverOS: preserve evidence provenance and snapshot version; no delivery adapter implemented here.

## Release gates
Integrate actual installed-base cohorts, effective warranty policy, evidence-backed case records, part installation denominators, ledger settlement and recovery. Add confidence intervals, missing-data and reporting-bias checks, model-age stratification, independent manufacturer aggregate permissions and small-cell suppression before any cross-tenant publication. Provide immutable snapshot IDs and versioned metric definitions. Do not expose raw device IDs or personal records. No actual field estimates, automated purchasing, accounting entries or production deployment. Neon quota blocker and GEN-SVC-004/005/006/007 integration acceptance remain unresolved.
