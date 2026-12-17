# GEN-SVC-018 — Cloud Store deployment manifest R0.1

Status: versioned planning prescription and synthetic validator; no production provisioning or activation. Reuses GEN-SVC-017 catalogue and planner. 23 new assertions passed in JS harness against pinned provisioning commit bf86b73f077ac33cb9ce9220527250ef68c7a045. Recorded cumulative reference count 327 (304+23), not a consolidated rerun.

## One establishment prescription
Scope: Estate, tenant, location, domain, location-class template/version, service Door, network, policy, RiverOS destination, runtime selection. Physical section: property and survey, area allocations, rooms, equipment assets, Stage position bound to Face. Digital section: backend, network, DigitalMe, Warden, RiverOS, Face and Door references. Workflow section: domain grammar, room, role, runtime, verb and evidence type. Commercial section: versioned rates, currency, quantity, integer paise, capex/setup/recurring categories, exclusions and mandate. Governance section: operator, capability references, retention, revocation, assurance and handback.

## Handover
Sales prepares requirements and commercial scope; architect verifies survey, room areas and physical assets; merchandising obtains actual specifications and rates; developer binds existing registry and runtime dependencies; post-projects verifies commissioning, training and support; Sentinel independently reviews evidence; authorized operator accepts. Changes create a new revision and invalidate prior full-manifest reviews. Preserve previous revisions and evidence. No claim that the manifest itself is a signed contract or approved architectural drawing.

## Example
example-electronics.json contains the GEN-SVC-010 1,200 sq ft room allocation and 16 BOQ lines plus contingency; total INR 1,721,500. Two example assets, one Stage and two workflow bindings are illustrative only, not complete schedules. Uses retail as a provisional location-class template because dedicated service-establishment class is not yet in GEN-SVC-017; VSR-EL-SVC-001 is the domain grammar reference. Private network is proposed. All DEMO references are placeholders, no evidence supplied. Evaluated with no evidence: structural checks passed, runtime_dependencies_or_maturity flagged, referenceReviewEligible=false, activated=false. No actual site, quotes, people or approvals.

## Validation and limits
Validator reconciles room allocations, internal references, Stage/Face placement and commercial arithmetic, calls provisioning planner, and requires six current unique trusted review records bound to the exact canonical manifest text, identity, revision and location. This canonical text is not a cryptographic signature or production digest. Placeholder refs may satisfy structure but cannot supply actual evidence. Review evidence is injected, not independently authenticated. Back Door descriptions require private visibility, authorization ref and on-location activation in this conservative draft; actual classified access enforcement is absent. Not all Back Doors necessarily require on-location activation under the wider doctrine; this reference models the stricter case only. No Door authorization is granted. Workflow verb/capability semantics, statutory rules, exact runtime implementation digest, all six backend foundations, installed vs designed quantities, tax and recurrence periods, acceptance roles/independence, immutable storage and change control need authoritative integration. Mixed recurring and one-time amounts must not be presented as a total investment without time basis; sample contains only one-time items. No live provisioning or backend changes.

## Reproduce
node --input-type=module -e "import {runManifestTests} from './electronics-service/manifest/validate.mjs'; console.log(runManifestTests())"
Native Node execution not independently verified this increment. Last verified Neon HTTP 423 blocker remains outstanding; not rechecked.

## Next
Build designed-versus-built commissioning and deviation register against a pinned manifest revision, then reconcile actual registry interfaces and perform isolated database/security acceptance before any deployment.
