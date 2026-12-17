# GEN-SVC-007 — Physical service partner provisioning R0.1

Status: reference qualification engine and versioned template. No actual partner is onboarded or activated. No database writes, commercial mandate or legal verification performed.

## Partner journey
1. Register interest: business identity, establishment, authorized representative, product/service scope.
2. Verify: evidence through authorized Registry and independent reviewers, not applicant self-certification.
3. Configure: tenant, location, visibility, service rooms, verified staff, capability matrix, service BOM and rate catalogue.
4. Contract: brand authorization where claimed, warranty scope, service-level obligations, data handling, complaints, settlement, parts recovery and exit/handback.
5. Qualify: safety, test equipment, independent quality checks, staff training, privacy and evidence.
6. Review: qualification engine returns eligibleForReview only. Independent approval, signed agreement, backend security acceptance and Warden binding are mandatory before activation.
7. Monitor: expiry, scope changes, complaints, repeat repairs and safety incidents; suspend capability where qualification lapses. Operational revocation integration remains unimplemented.

## Service rates / WRP
Publish each partner's own versioned labour and visit rates, tax classification, model scope, effective interval and exclusions. Parts and taxes quoted separately; obtain explicit customer approval for total and changes. No coordinated resale price fixing or compulsory rate parity. No unauthorized brand or warranty claims. R0.1 validates only nonnegative integer paise and presence of tax/rate references, not statutory treatment or market prices.

## Independent tenant model
Open Door lists explicitly published service catalogue; federated discoverability follows customer selection; private is invitation-only. Staff rooms are private even when service listings are open. Do not publish personal records, internal stock costs or customer identities. No home-office service location assumed. Each service location must be independently bound, and manufacturer reporting must use authorized minimized aggregates.

## Verification
Run from repo root with Node 20+:
```sh
node --input-type=module -e "import {runQualificationTests} from './electronics-service/provisioning/qualification.mjs'; console.log(runQualificationTests())"
```
14 assertions passed in a JS harness before commit. The qualification engine expects normalized inputs and trusted, preverified evidence records; these are injected fixtures, not signatures or actual registry lookups. Production requires strict schema validation, canonical globally unique IDs, cryptographic evidence binding, evidence revocation, tenant-specific staff and capability enforcement, audit records and transactional activation. Reference output cannot activate a tenant.

## Pilot commercial planning (illustrative, not quotations)
Start with three independent establishments and a central escalation route. Each operator chooses their own service pricing and may decline participation. Collect actual labour time, spare costs, repeat repairs and warranty claims with consent and contractual data rights. Suggested first 90-day pilot target: 100 completed cases per establishment, not a sales commitment. No target substitutes for safety or quality.

## Next integration
GEN-SVC-008 aggregates actual exposure denominators, incident counts, repair severity, supplier batch failures and total lifecycle cost. Database execution is still blocked by Neon quota (GEN-SVC-004); do not activate partners before backend and identity acceptance.
