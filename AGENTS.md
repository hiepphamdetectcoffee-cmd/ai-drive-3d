# AI Drive 3D Agent Guide

## Before every task
1. Read `README.md`, `docs/IMPLEMENTATION_STATUS.md`, and `docs/NEXT_TASKS.md`.
2. Read the relevant product spec, architecture decision, and test guidance before changing that area.
3. Inspect the current files and history before editing; preserve existing conventions and keep the diff scoped.

## Working rules
- Work only on the approved task and its acceptance criteria. Do not begin a later phase without explicit approval.
- Separate deterministic domain logic from React, MapLibre, Three.js, providers, and device adapters.
- Keep simulated, recorded, browser-geolocation, and hardware telemetry distinguishable in contracts and UI. Never present mock or unverified traffic as real.
- Use test-first development at public behavior seams. Run the failing test before implementation, then the focused and relevant full checks. Record commands and observed outcomes; never infer a pass.
- For unexpected behavior, reproduce first, trace the root cause, state the hypothesis, and make one minimal fix with a regression test.
- Do not add paid services, credentials, copied datasets, unreviewed assets, or dependencies without an approved task and license/security review.
- Do not modify ESP32 firmware, CAN, ECU, vehicle safety systems, or infotainment firmware. No autonomous control of steering, throttle, or braking.
- Treat device location and voice data as sensitive. Do not log precise location or audio by default; design authentication, retention, consent, and threat controls before remote telemetry is enabled.
- Preserve source attribution and license notices. Repository code licenses do not automatically cover bundled datasets, models, or assets.
- Do not claim performance, build, or test success without fresh verification evidence.

## Harness and status
- `docs/IMPLEMENTATION_STATUS.md` is the status source of truth; detailed work items are in `docs/NEXT_TASKS.md` and machine-readable IDs/statuses in `docs/task-status.json`.
- Each task must state objective, scope, dependencies, acceptance criteria, implementation notes, test evidence, status, and remaining issues.
- Keep the human-readable and machine-readable status files synchronized. A task is complete only when its acceptance criteria and verification evidence are recorded.
- Commands in `docs/TEST_STRATEGY.md` are proposals until they exist in the repository's actual scripts/configuration. Prefer the repository's declared commands over duplicated documentation.

## Safety and scope boundary
This is a driver-assistance visualization and navigation project, not an autonomous-driving or vehicle-control system. Traffic warnings require sourced, directionally and contextually applicable data; unknown speed limits remain unknown. Phase 01 (standalone browser simulation and Three.js/WebGL scene, `docs/specs/PHASE-01-PROTOTYPE.md`) and Phase 02 (geographic MapLibre map, approved self-hosted tiles, simulated WGS84 telemetry playback; tasks T02-01 to T02-03) are authorized; the user approved Phase 02 on 2026-12-01. Keep all scenario, vehicle, GPS and warning data visibly simulated. Do not start Phase 03 (routing/geocoding providers) without explicit approval.
