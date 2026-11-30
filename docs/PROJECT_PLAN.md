# Project Plan

## Mission
Build an independent browser-first automotive navigation and driving assistant for Hanoi, with real geographic maps and deterministic navigation as later milestones. Provide an original, glanceable dashboard suitable for desktop/tablet and landscape automotive-sized viewports. Toyota Veloz Cross 2026 is a styling/vehicle-model target only; no compatibility or head-unit capability is assumed.

## Current phase and gate
**Phase 00 is complete; its remediation is being closed alongside Phase 01 kickoff.** The user explicitly authorized the review fixes and Phase 01 implementation in the current request, so no second architecture approval is required. Phase 01 is limited to the standalone browser simulation and actual Three.js/WebGL scene. Phase 02 (geographic Hanoi map/MapLibre) must not start.

## Phases
| Phase | Outcome | Exit evidence |
|---|---|---|
| 00 Research and architecture | Source-backed requirements, proposed boundaries, licensing/risk register, Phase 01 spec and backlog | Required docs reviewed; unknowns visible; user approval recorded |
| 01 Interactive 3D simulation prototype | Standalone browser dashboard, renderer-independent deterministic scenario engine, actual Three.js/WebGL environment and distinct Driving/Navigation/Overview modes | Ten deterministic scenarios, mode-state preservation, UI design system, lint/typecheck/unit/E2E/build CI, renderer behavior assertions and screenshots at target landscape sizes; all content labeled simulated |
| 02 Real map and GPS simulation | Geographic MapLibre map, licensed/self-hosted or otherwise approved tile source, vehicle layer and deterministic Hanoi route playback | Map/tile attribution checked; simulator tests; no dependence on unrestricted public OSM tile servers |
| 03 Navigation engine | Replaceable deterministic routing/geocoding adapters, route progress, maneuver, off-route/reroute/arrival states | Contract and integration tests with deterministic fixtures; routing provider limitations documented |
| 04 Traffic intelligence | Normalized sourced restrictions and route-aware warning engine | False-positive, direction, time, confidence, deduplication and stale-data tests; unverified items never represented as real |
| 05 ESP32 and AI copilot | Explicitly specified Xiaozhi/ESP32 adapter, structured deterministic tools and Vietnamese voice interaction | Protocol inspected from actual firmware/docs; authentication/reconnect and tool tests; hardware remains optional |
| 06 Computer vision | Replaceable perception contract and recorded/synthetic event visualization | License decision, calibration/data caveats, offline fixture tests; no safety-critical control |
| 07 Android/automotive | Separate native adapter investigation and, if approved, compliant Android for Cars app | Official API/quality requirements revalidated; no browser projection or head-unit modification assumed |

## Proposed stack (not yet installed or version-pinned)
- Web: React, strict TypeScript, Vite, Tailwind, Zustand, MapLibre GL JS, Three.js, GLB/glTF.
- Map archive: PMTiles with a reviewed dataset/style and appropriate hosting; use MapLibre's documented custom 3D layer integration for Three.js only after context lifecycle/resource behavior is tested.
- Domain: framework-independent TypeScript contracts and pure navigation/simulation/traffic logic.
- Later services, only when needed: Python/FastAPI, WebSocket, Valhalla, Photon, PostgreSQL/PostGIS. MQTT is optional for a documented device transport, not an MVP assumption.
- Later tests: Vitest, React Testing Library, Playwright. Backend tests use pytest if/when a Python service is approved.
- Docker Compose/GitHub Actions are proposed for later self-hosted services and CI, not prerequisites for the standalone prototype.

Exact versions and current compatibility must be verified from official release/docs pages when Phase 01 is approved; no versions are claimed here.

## Proposed verification commands after a web scaffold exists
`npm run dev`, `npm run lint`, `npm run typecheck`, `npm test`, `npm run test:e2e`, and `npm run build` are candidate script names only. They are not executable in this documentation-only repository and must match actual package scripts before being documented as commands. Backend candidates, if introduced, include `pytest` and container health/integration checks.

## Phase 01 acceptance overview
The approved prototype should present an original premium automotive dashboard; speed and unknown/illustrative speed-limit state; next maneuver and destination/ETA; assistant status; a central 3D-style map viewport and replaceable generic MPV representation; simulated driving clearly labeled; day/night, map-mode and fullscreen controls; and responsive checks at 1280×720, 1024×600 and 1920×1080. It must not call paid APIs, require hardware, claim live traffic, or alter firmware. Detailed criteria: [`specs/PHASE-01-PROTOTYPE.md`](specs/PHASE-01-PROTOTYPE.md).

## Project governance
- A task is independently verifiable and has a task ID, objective, scope, dependencies, acceptance criteria, implementation notes, test evidence, status, and remaining issues.
- No irreversible architectural choice, public publish, real-hardware connection, or safety-sensitive scope change without explicit approval.
- Evidence is recorded with the environment and exact command; unavailable checks are reported, not implied to pass.
