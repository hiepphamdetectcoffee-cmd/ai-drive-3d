# Decisions and Proposals

This file records rationale and status. The Phase 00 architecture is accepted. New Phase 01 decisions are marked accepted under the user's current authorization; later-phase decisions remain proposals.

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



## ADR-009 — Phase 01 requires an actual Three.js/WebGL scene and shared deterministic simulation
**Status:** ACCEPTED BY USER REQUEST (Phase 00 remediation).  
**Decision:** Phase 01 renders original procedural 3D geometry in Three.js/WebGL; it is not a static dashboard illustration. A renderer-independent scenario engine owns deterministic vehicle/navigation/traffic/warning state. Driving and Navigation are different visualizations over that same state.  
**Reason:** Resolves review findings REVIEW-001, REVIEW-002 and REVIEW-004 while preserving the approved domain/rendering boundary and avoiding unlicensed assets.  
**Trade-off:** Synthetic coordinates/geometry are not a real Hanoi map; MapLibre and actual OSM geometry remain Phase 02. Browser/GPU support must be tested; graceful WebGL failure is required.

## ADR-010 — Phase 01 uses an original procedural vehicle/environment
**Status:** ACCEPTED BY USER REQUEST.  
**Decision:** Build the generic MPV and scene from original Three.js geometry; do not bundle third-party/Tesla/Toyota assets.  
**Reason:** No exact Veloz model license was verified; geometry is immediately replaceable and avoids asset licensing dependency.  
**Trade-off:** It is a stylized generic MPV, not an exact Veloz replica.

## ADR-012 — Phase 02 map stack: self-hosted PMTiles extract, MapLibre, Three.js custom layer
**Status:** ACCEPTED BY USER REQUEST (Phase 02 approved 2026-12-01).  
**Decision:** Render central Hà Nội with MapLibre GL JS 6.18 from a small self-hosted PMTiles extract of a Protomaps OSM build, styled with `@protomaps/basemaps` minus sprite-icon layers, with self-hosted glyphs and a bundled worker. Extrude buildings only when OSM provides `height` (base `min_height`). Draw the vehicle with Three.js as a MapLibre custom layer sharing the WebGL context; rebuild it after context restore. MapLibre is lazy-loaded only for H01.  
**Reason:** Meets ADR-003 and the OSMF tile-policy constraint without third-party runtime requests, keeps data provenance reproducible, and never invents building heights.  
**Trade-off:** Coverage is a ~3 × 3 km Hoàn Kiếm area at zoom 13–15 and a static 2026-11-30 snapshot; a refresh process and larger coverage need hosting decisions. Most footprints (about 95% in the area) have no height and stay flat.

## ADR-013 — Versioned telemetry contract and ingest policy
**Status:** ACCEPTED BY USER REQUEST (Phase 02).  
**Decision:** Telemetry schema v1 (`src/domain/telemetry/telemetry.ts`) with a closed source set; unknown sources, malformed or zone-less timestamps, events more than 2 s in the future and out-of-range values are rejected without replacing the last fix. Per device, an identical timestamp is a duplicate (ignored) and an older one is out-of-order (dropped). Freshness: `current` ≤ 3 s, `stale` ≤ 10 s, then `lost`; `invalid` when only invalid input was seen. Navigation in H01 uses the last valid fix, never ground truth. Arrival is terminal and stops the H01 clock so the final fix cannot age into a false stale state.  
**Reason:** Implements the ARCHITECTURE telemetry contract so stale or lost data is never shown as a current position, ahead of any network adapter.  
**Trade-off:** Thresholds are UX defaults for 1 Hz simulated fixes, not validated against real receivers. Network transport, authentication and replay protection remain future work (R-12).

## ADR-014 — The map is only viewable around the GPS position
**Status:** ACCEPTED BY USER REQUEST (2026-12-01).  
**Decision:** The map never shows the whole country. The camera is limited to a 2 km half-width window around the vehicle's last GPS fix (before the first fix: the route start) and to zoom ≥ 15; the window follows the vehicle after it moves more than 250 m and stays on the last fix during GPS loss (`src/map/localView.ts`).  
**Reason:** Hoàng Sa and Trường Sa labels in OSM data are sensitive (R-17); a navigation view only needs the surroundings of the vehicle.  
**Trade-off:** No country or city overview. The archive file itself still contains the archipelagos; excluding them from the extract is a separate option.

## ADR-011 — Phase 01 includes runnable quality gates and viewport evidence
**Status:** ACCEPTED BY USER REQUEST.  
**Decision:** Define npm scripts for dev/lint/typecheck/unit/E2E/build and a GitHub Actions workflow; Playwright exercises renderer behavior and captures the three required target viewports.  
**Reason:** Turns review finding REVIEW-006 into executable project checks and evidence.  
**Trade-off:** Headless WebGL availability can vary; CI must run Chromium with a software WebGL path and assert scene readiness.