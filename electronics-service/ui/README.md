# GEN-SVC-006 — Service Cloud Store frontend R0.1

Status: isolated static prototype, synthetic single-store fixture. Not deployed. Browser role selection is not authentication; the reference engine runs entirely in memory and resets on reload. Never use real customer data.

## Run locally
From the repository root:
```sh
python3 -m http.server 8080
```
Open http://localhost:8080/electronics-service/ui/ . Serve locally on a trusted machine; for loopback-only binding add --bind 127.0.0.1.
```sh
node electronics-service/ui/workspace.test.mjs
```
Nine presentation-projection assertions passed in a JS harness before commit. The committed test file additionally contains seven shared-lifecycle assertions; full Node execution and browser visual/accessibility acceptance are separate gates.

## Walkthrough
Store/Reception: receive D1. Store/Engineer: diagnose. Store/Finance: quote. Customer: approve customer-paid quote (or Store/Warranty officer for synthetic warranty quote). Store/Engineer: assign. Store/Inventory: consume compatible module. Technician: record repair. Store/Quality: pass or return for rework. Customer: acknowledge handback. Manufacturer: inspect counts and cost aggregates. Quoted amounts are not actual revenue. Only one synthetic phone and part family are seeded; no real warranty is verified.

## Integration boundary
The production UI must call GEN-SVC-005 through a trusted server using DigitalMe authentication and authoritative Warden grants. The demo intentionally imports GEN-SVC-003, not the unverified database gateway. Replace all browser-side actor switching with verified role context, tenant and location admission. Staff views require real role/location/assignment restrictions. Manufacturer view requires separately authorized de-identified aggregates; it must never reuse raw engineer records across tenants.

Next: real service catalog, device selector, quotations with line items and tax, appointment booking, consent, parts availability, order search, disputes, accessible localization, and independent browser tests. No network calls, real service bookings, payments, device diagnostics or persistent records are made. Neon quota blocker and all GEN-SVC-004/005 acceptance gates remain open.
