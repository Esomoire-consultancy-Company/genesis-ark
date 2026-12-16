# GEN-SERVICE-001 — Account, location and post-sale service architecture R0.1

16 December 2026. Proposed service design; not a deployed service or a partner contract.

## Mission
Enable progressive, voluntary digital transformation of physical locations and everyday activities using a common, interoperable architecture. Device and location packages are selected by use case, not imposed universally. Preserve existing assets, statutory authority, customer choice and provider independence. National-scale adoption is an aspiration, not a claim of authority or coverage.

## Account and location
DigitalMe is the human identity and personal subscription context. V Cloud is a separate enterprise tenant and subscription context. One person may hold multiple enterprise memberships; explicit context selection, scoped delegation and tenant isolation apply. A device or location is registered separately from its payer, owner and operator. VSR chat is a common front door, not a grant of authority. Genesis/Warden decides whether an action is allowed; the device/OS/cloud runtime performs eligible actions; River records the result.

Every package defines use case, target device/location profile, prerequisites, subscribed capabilities, roles, workflows, service hours and SLA, support responsibilities, cost/meter, local/offline behavior, release channel, consent, evidence and exit/portability terms. No invented coverage or pricing.

## Service catalogue
Personal: device setup, subscription eligibility, account and access recovery, health checks, software updates, backup/restore, approved home/media/mobility workflows, bills and warranty, privacy/revocation, human support.
Enterprise: employee onboarding/offboarding, fleet inventory, location provisioning, policy/entitlements, device diagnostics, ERP and production workflows, network/power visibility, maintenance, procurement/accounting integration, approved releases, cost allocation, compliance evidence and service cases.
Physical: home, office, factory, retail, education, logistics, public service access points; on-site installation, inspection and repair when remote resolution is insufficient. Clinical, financial, vehicle and public authority matters require qualified humans and statutory authorization.

## Post-sale service loop
Sales records product/package and clearly explains setup, subscription, support, update policy, warranty and privacy. Provisioning team validates compatibility and links the account, device, OS and entitlement with consent. Demonstrate VSR chatbot for end users and explain optional Discord communities and GitHub public docs/release notes or authorized engineering access. Never require consumers to create either external account to receive core support. Enterprise administrators/developers receive role-specific training and access. Maintain an alternative accessible support channel.

Chat request -> explicit personal/enterprise context -> Warden scoped admission -> Twin evidence -> permitted self-service or case -> human support triage -> field partner or engineering escalation -> redacted GitHub issue/PR -> qualified signed release -> authorized device confirmation -> River receipt -> customer notification, review and closure. Discord is optional collaboration, not an authorization system. Keep private account data and raw diagnostics in authorized service systems; share redacted defect references only. No auto-execution of high-impact or safety-critical actions.

## Roles
VSR sales/channel: disclose package, demonstrate use, hand off complete onboarding. Provisioning/support partner: installation, customer training, L1/L2 diagnosis, escalation, case ownership, SLA and field dispatch where contracted. Synnergyze: L3 product engineering, adapters and maintenance via GitHub/Copilot. OEM/carrier/provider: issues within their respective service/warranty scopes. Warden: enforce policy and route; not a statutory authority. Sentinel: independently qualify releases and service evidence.

## Measurement and pilot
First four device profiles: phone, laptop, TV, vehicle (read-only OEM-authorized telemetry). Start with synthetic service cases; real users require consented enrollment and verified telemetry. Track onboarding completion, time to first successful use, incident resolution time, repeat incidents, update adoption/rollback, customer satisfaction, actual measured downtime and cost per resolved case. Baseline first; targets and SLA require agreement. Escalation owner and fallback contact required. No live claims based on simulation.

See EDGE-OPS.md for release lifecycle and safety boundaries. No new model weights, board designs, customer data or credentials belong in the public engineering repository.
