# GEN-EDGE-OPS-001 — Genesis OS & AI Cloud lifecycle R0.1

Status: proposed engineering operating model, 16 December 2026. No production release, Discord server, commercial entitlement or hardware integration is activated by this document.

## Boundaries and ownership

- Each compatible device is a registered logical edge node with a Board ID, Device ID, OS profile, runtime version, capabilities, account binding and optional local services. An edge node is not necessarily an always-on server: phones, televisions, vehicles and constrained controllers may suspend, use OEM APIs, or require a gateway. No publicly exposed inbound ports by default.
- Genesis OS is a versioned runtime/profile on the OEM operating system where required. Physical board designs and external LLM model weights are outside this repository; preserve references, hardware compatibility manifests, provider adapters, API contracts and permitted version metadata only.
- Genesis Cloud registers GPT, Gemini, Claude and GitHub/Copilot capabilities and independent provider contracts. DigitalMe or V Cloud subscribes to eligible packages; Warden authorizes actual use; VCN routes; Quantum Connect preserves workstreams; RiverOS records evidence. No credentials, private device records, proprietary model weights or customer logs in GitHub.
- GitHub is authoritative for source, versioned configuration templates, tests and release manifests. Genesis registry is authoritative for active device/account/entitlement bindings. River is authoritative for evidence receipts. Discord is a communication surface, not authority or evidence store.
- Use existing genesis-ark reference atlas and control plane; inspect legacy OS repositories before moving code or changing production. This folder is a test lab, not a competing OS.

## Proposed repository topology (logical paths, not a migration)

| Family | Maintained content |
|---|---|
| OS core | portable runtime, capability/adapter contracts, compatibility tests |
| Device profiles | phone, laptop, TV, car, gateway, industrial controller; OEM restrictions |
| Cloud core | registry API, policy gateway, VCN, workstream and evidence interfaces |
| Provider adapters | GPT, Gemini, Claude, GitHub/Copilot; no model weights or secrets |
| Release catalogue | signed artifacts, software bill of materials, provenance, supported profiles, rollback and expiry |
| Support tooling | sanitized diagnostics, case links, runbooks, incident and recovery tests |

## Release and update lifecycle

GitHub issue -> scoped work order -> Copilot/engineer branch -> PR -> CI (unit, compatibility, security and tenant isolation) -> independent approval -> signed immutable release -> registry admission -> account entitlement + Warden authorization -> canary rollout -> device verification -> River receipt -> expand or rollback.

Use platform-approved app stores/MDM/OEM channels where required. Never bypass OEM signing or safety interlocks. No autonomous LLM approval for safety-critical operations or production release. Verify signed manifest, artifact hash, allowed device profile, minimum/maximum compatible versions, revocation, rollback policy, expiry and anti-downgrade controls. Monitor canary and pause on failure. Offline devices retain safe local behavior. Track intended version separately from installed and observed version.

## Discord development and support model (proposal)

One internal Synnergyze community server, not one Discord server per physical device. Suggested private channels: #os-core, #cloud-core, #phone, #laptop, #display-tv, #mobility, #device-adapters, #release-qualification, #support-triage, #incidents. Separate customer-facing support by permission and tenant. Use channels or threads per product/incident; each device remains a separately registered Genesis edge node. Do not publish device IDs, tokens, customer identities, precise location, raw telemetry or personal logs. Post sanitized incident references, affected profile/version, severity, status and links to authorized case systems. Restrict support access, retention, escalation and moderation. Discord bots may relay approved status notifications only; never authorize device operations from chat commands. No Discord account connection or server creation has been performed.

Support workflow: Twin exception -> Warden-approved sanitized case -> Discord triage -> GitHub issue (redacted defect) -> scoped fix/PR -> signed release -> device confirmation -> River closure -> support notification. Record source timestamps and provenance; preserve approved communication records only as necessary.

## Telemetry qualification

The existing qualification.mjs runs synthetic seven-dimension checks. telemetry_fixture.py demonstrates HMAC-bound synthetic observations with per-check trusted source, account/device/board/OS/entitlement match, replay exclusion, expiry and revocation. It is not production ingestion: keys are fixtures, replay state is process-local, evidence strings are not verified receipts. Next qualify per-device hardware-backed or registered keys, mutual TLS or scoped tokens, canonical event schema, durable transactional replay ledger, rate limits, key rotation/revocation, trusted time, and independent Warden/entitlement/River receipts. No live event accepted by test lab. Live health remains unverified.

## Run locally

`node experiments/device-twin/qualification.mjs`
`python experiments/device-twin/telemetry_fixture.py`

No real device access, no live endpoint, no production write.
