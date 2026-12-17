# GEN-SVC-016 — Genesis Common Transaction Runtime R0.1
Status: synthetic routing reference, not deployed. Uses existing GEN-SVC-015 transaction engine, not another stock ledger. 39 assertions passed with pinned transaction engine commit 92eac035404420620d8fbee6c8f61d8a7d3cdc2b. Recorded cumulative reference count 280 (198 + 43 + 39), not a new full rerun.
## Architectural placement
Location OS provisioning binds Estate/tenant/location, versioned template, domain grammar, Door, network mode, policy, runtime capability, asset/line unit and evidence targets. DigitalMe authenticates principal; Warden admits exact command; Genesis routes to the existing authoritative execution boundary; RiverOS receives durable evidence in target architecture. Open/federated/private refer to discoverability and admission, never automatic permission. This reference only accepts registered service Door class; Back Door and classified on-location activation require separate authorized enforcement and are not implemented.
## Command envelope
tenant, location, domain, template, version, runtime, door, network, policy, request, verb, payload. Exact keys and normalized primitive payloads; material reserve requires explicit base unit and matching registered order-line/lot unit. Integer quantities only; no implicit conversion. Electronics each and textiles mm demonstrated with distinct location-scoped fixtures, not a validated textile ERP. Cost is integer paise per base unit in sample; production must support rational/decimal prices, rounding and measurement precision without distortion.
The reference validates the full outer command against injected grant and binding, then translates to existing GEN-SVC-015 command. This is synthetic grant translation, not permission to mint real Warden grants. The downstream journal currently stores the translated command and grant reference, not full outer envelope. Production MUST persist full canonical original envelope/digest, policy and template version, and bind replay to it across policy/template changes. No cross-location transfer. Bindings are preloaded trusted fixtures, not signed or live registry data; revocation refresh, registry lookup, location activation and real evidence target binding are outstanding.
## Runtime catalogue
material.v1 — reserve/issue/release/quarantine and local acknowledgement; reference tested.
equipment.v1 — proposed asset assignment, maintenance and calibration.
work.v1 — proposed task/work acceptance, progress and completion.
service.v1 — proposed diagnosis, quote, repair and quality handback.
custody.v1 — proposed possession/title distinction and controlled transfer.
commercial.v1 — proposed quote/obligation/reconciliation, no payment authority.
Only material.v1 is routed. Other names are reserved design proposals; unknown runtime fails closed. Domain grammars must specify permitted verbs, units, object schemas, role/capability, approval, evidence, exception and statutory rules. No universal permission, compulsory participation or cross-domain pooling.
## Reproduce
node --input-type=module -e "import {runRuntimeTests} from './electronics-service/runtime/common.mjs'; console.log(runRuntimeTests())"
39 assertions passed in JS harness against fetched pinned source; native Node and PostgreSQL not executed in this increment.
## Next acceptance
Define common registry contract and bind to authoritative Location OS/AAN definitions; verify full outer envelope replay identity and persistence; integrate one transactional stock ledger; execute isolated PostgreSQL tests and actual DigitalMe/Warden/RiverOS adapters. Validate measurement, costs and domain-specific approval in real pilots. Neon HTTP 423 remains last confirmed infrastructure blocker, not rechecked. No production changes, live assets or money moved.
