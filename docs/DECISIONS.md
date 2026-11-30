# Decisions and Proposals

This file records rationale and status. Entries marked **PROPOSED** require approval before implementation; no architectural change below is irreversible at this stage.

## ADR-001 — Browser-first prototype, no backend in Phase 01
**Status:** PROPOSED.  
**Decision:** Implement the first demonstration as a standalone browser application with local deterministic/mock state. Do not require ESP32, camera, API key, paid service, server, database or persistent user data.  
**Reason:** This meets the browser-first/MVP objective and avoids introducing operational, privacy and credential risks before the UI is validated.  
**Trade-off:** No real routing, live traffic, server-side secrets, cross-device sync or device telemetry.  
**Revisit when:** a later approved requirement needs external routing, shared data, remote telemetry or durable storage.

## ADR-002 — Keep domain contracts provider/renderer independent
**Status:** PROPOSED.  
**Decision:** Contracts, telemetry validation, simulation, navigation transitions and warning policy do not import UI/map/3D/provider SDKs. Implement adapters at boundaries.  
**Reason:** Enables deterministic testing and later browser/native/device replacements.  
**Trade-off:** Adds explicit mapping code and interfaces; avoid speculative abstractions until a second adapter or stable boundary exists.

## ADR-003 — MapLibre for geographic map; Three.js only for 3D object rendering
**Status:** PROPOSED.  
**Decision:** Use MapLibre GL JS for map camera/vector data and building extrusion; integrate Three.js through its documented 3D custom-layer/WebGL path for replaceable vehicle and objects. PMTiles is a candidate archive/protocol, not an automatic data-license clearance.  
**Reason:** Officially documented integration points and clear separation between geographic map and generic 3D objects.  
**Trade-off:** WebGL context/lifecycle/coordinate transforms, browser compatibility and asset resource budgets need explicit testing.  
**Gate:** verify current versions, style/tile source licenses, CORS/range support, context-loss behavior and target-browser WebGL2 support before Phase 02.

## ADR-004 — Deterministic navigation provider boundary; Valhalla and Photon are candidates
**Status:** PROPOSED.  
**Decision:** Routing and geocoding are separate provider ports. Evaluate self-hosted Valhalla and Photon for Hanoi before adoption; public demos are not production dependencies.  
**Reason:** Routing/distance/maneuver results must be deterministic and cannot be delegated to an LLM. Self-hosting better matches control and data goals.
**Trade-off:** Regional map builds, server operation, updates and Vietnamese quality evaluation require work. A service can remain deferred while Phase 01 uses mock state.

## ADR-005 — No production traffic feed selected
**Status:** PROPOSED.  
**Decision:** Do not claim real-time traffic or complete sign/speed-limit coverage. Keep Phase 01 warning records simulated. Keep unknown limits unknown. NavBridge bundled datasets and Mapillary data are not approved.
**Reason:** No currently verified source rights/coverage/freshness and the source review has unresolved items.
**Trade-off:** The MVP demonstrates warning UI/engine inputs, not real traffic intelligence.
**Gate:** source-level legal/provenance review and false-positive validation before Phase 04.

## ADR-006 — Generic original MPV placeholder; no Toyota asset assumption
**Status:** PROPOSED.  
**Decision:** Use a generic, original placeholder for Phase 01; keep the asset replaceable. Do not include a downloaded model until license, source and format are documented.
**Reason:** No exact licensed Veloz model was verified.
**Trade-off:** Prototype does not claim exact Toyota styling.

## ADR-007 — Separate Android Auto adapter from browser UI
**Status:** PROPOSED.  
**Decision:** If pursued, use a native Android for Cars App Library navigation app and approved templates/surfaces; do not project arbitrary browser UI. Direct Toyota head-unit integration is a separate research project.
**Reason:** Official docs inspected describe host-rendered templated apps and constrained map surfaces.
**Trade-off:** Requires native Android engineering and a separate quality/review path; actual Veloz head-unit capability remains unknown.

## ADR-008 — Adopt engineering methods, not third-party harness code
**Status:** ACCEPTED FOR DOCUMENTATION BASELINE.  
**Decision:** Use spec approval, vertical tasks, test-first behavior seams, root-cause debugging and fresh evidence gates; do not install or execute external harness scripts.
**Reason:** Aligns the inspected skill guidance with this app's limited execution environment and avoids unnecessary dependencies/supply-chain risk.
**Trade-off:** This repository documents the practices rather than integrating automatic agent plugins; maintainers must follow the guide.
