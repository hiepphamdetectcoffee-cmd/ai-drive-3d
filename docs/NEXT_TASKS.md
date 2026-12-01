# Prioritized Task Backlog

Statuses are synchronized with [`task-status.json`](task-status.json). Phase 01 is authorized; Phase 02 remains out of scope. Each item carries objective, scope, dependencies, acceptance criteria, implementation notes, test evidence, status and remaining issues.

## T00-01 — Phase 00 research and architecture baseline
- **Objective:** establish source-backed requirements, architecture and roadmap.
- **Scope:** initial Phase 00 documentation/repository research.
- **Dependencies:** none.
- **Acceptance criteria:** required project documents and proposed Phase 01 spec exist; unknowns are explicit.
- **Implementation notes:** baseline already committed; do not recreate it.
- **Test evidence:** documented manual cross-check and research citations.
- **Status:** complete.
- **Remaining issues:** review findings are tracked by T00-02; primary source gaps remain listed separately.

## T00-02 — Phase 00 review remediation
- **Objective:** resolve REVIEW-001 through REVIEW-006 in specs/backlog/decisions/design and provide evidence report.
- **Scope:** actual 3D requirement, distinct modes/state invariant, UI design system, deterministic ten-scenario engine contract, pre-Phase-04 traffic audit task, runnable quality gates/CI requirement.
- **Dependencies:** T00-01.
- **Acceptance criteria:** `docs/reviews/PHASE-00-REMEDIATION.md` maps every finding to changed docs/code/check evidence and limitations; no finding falsely marked verified before CI evidence exists.
- **Implementation notes:** update existing T01 task IDs where possible; preserve architecture; remediation is staged before app implementation.
- **Test evidence:** Phase 00 gate cross-check plus later CI evidence for REVIEW-006.
- **Status:** in_progress.
- **Remaining issues:** implementation and CI verification are being completed in Phase 01.

## T01-00 — Phase 01 authorization and scope lock
- **Objective:** record permission and boundaries for Phase 01.
- **Scope:** apply the user's explicit current authorization; no second approval request.
- **Dependencies:** T00-02 documentation gate.
- **Acceptance criteria:** Phase 01 proceeds; Phase 02 and vehicle/hardware integrations remain excluded.
- **Implementation notes:** user explicitly asked to remediate and automatically continue.
- **Test evidence:** current user request and scoped spec.
- **Status:** complete.
- **Remaining issues:** none for Phase 01 authorization.

## T01-01 — Frontend scaffold and automotive UI foundation (Tasks A+B)
- **Objective:** produce a runnable, responsive branded automotive dashboard and executable quality commands.
- **Scope:** Vite/React/strict TypeScript, Tailwind, Zustand, lint, unit/E2E test tooling, build, GitHub Actions, dashboard shell, design tokens, day/night, primary navigation info, fullscreen, assistant demo panel.
- **Dependencies:** T00-02, T01-00.
- **Acceptance criteria:** commands `dev`, `lint`, `typecheck`, `test`, `test:e2e`, `build` exist; CI invokes all required gates; layout follows `UI-DESIGN-SYSTEM.md`; no paid services or backend.
- **Implementation notes:** direct package versions are exact-pinned and no remote assets are used. `package-lock.json` was generated in `fae6efb`; the bootstrap step stays skipped once the lockfile exists. The short-height desktop topbar is 49 px so the 48 px Settings touch target fits; the mobile demo-bar grid gives the scenario select the free width.
- **Test evidence:** CI run `46628975750` on `8696596` (branch `fix/phase01-e2e-ci`) passed every gate: locked `npm ci`, lint, typecheck, 30 unit tests, 9/9 Playwright E2E with no retries, and production build.
- **Status:** in_progress.
- **Remaining issues:** merge `fix/phase01-e2e-ci` to `main` and confirm push CI. The lockfile bootstrap token/branch-protection path has still not been exercised.

## T01-02 — Renderer-independent simulation core (Task C)
- **Objective:** implement typed state, deterministic engine and all ten scenario fixtures.
- **Scope:** clock, vehicle, navigation, traffic objects/warnings, scenario, camera/view state; lifecycle and playback rate; deterministic tick/events.
- **Dependencies:** T01-01.
- **Acceptance criteria:** S01–S10 replay identically for fixed deltas; controls work; mode/theme/fullscreen actions preserve simulation state; GPS-loss/deviation/arrival and warning priority/dedup are tested.
- **Implementation notes:** pure domain modules and explicit store actions; no renderer or wall-clock logic in domain.
- **Test evidence:** CI run `46628975750` on `8696596` (branch `fix/phase01-e2e-ci`) passed every gate: locked `npm ci`, lint, typecheck, 30 unit tests, 9/9 Playwright E2E with no retries, and production build; unit tests cover all ten scenarios, warning lifecycle, route behavior, arrival invariants and the 408 m / 90% near-end case.
- **Status:** in_progress.
- **Remaining issues:** exact F01–F14 mapping awaits the original finding text; scenario thresholds are synthetic UX values, not driving guidance. Product decision pending: after S10 arrival the clock stays RUNNING while position and speed stay frozen.

## T01-03 — Actual Three.js scene and distinct visual modes (Tasks D+E+F)
- **Objective:** render original synthetic 3D driving/city environments sourced from simulation snapshots.
- **Scope:** procedural MPV, roads/lanes/intersections/buildings/lights/signs/surrounding traffic, perspective follow and overview cameras, lighting/shadows, route line and navigation-mode framing.
- **Dependencies:** T01-02.
- **Acceptance criteria:** real WebGLRenderer and perspective camera initialize; world objects use real 3D geometry; movement/heading/intersection/traffic respond to ticks; Driving and Navigation modes are distinct; mode switch retains domain state; cleanup and WebGL error path work.
- **Implementation notes:** no asset/model download; reuse scene objects; not georeferenced, no MapLibre until Phase 02.
- **Test evidence:** CI run `46628975750` on `8696596` (branch `fix/phase01-e2e-ci`) passed every gate: locked `npm ci`, lint, typecheck, 30 unit tests, 9/9 Playwright E2E with no retries, and production build. The 120 s S01 run kept 375 scene-referenced geometries, 302 GPU geometries from the 30 s warm-up sample to 126.6 s, 2 textures, 447 scene objects, 8 recycled chunks (96 m behind / 240 m ahead) and a fixed route anchor. The earlier 248→302 delta was lazy first-draw GPU upload, not a leak. SwiftShader software WebGL averaged 7.6 FPS (p95 245.1 ms); this is not device performance. The S10 destination pin is now 8.6 m from the stopped vehicle, checked by an E2E clearance assertion and a local visual check at 1280×720.
- **Status:** in_progress.
- **Remaining issues:** screenshots in artifact `15478441525` still need visual review. No device FPS claim. The earlier note about a roadside “40” sign with `LIMIT UNKNOWN` at S10 was not reproduced: the UI shows `40 · SIMULATED`.

## T01-04 — Warnings, copilot demo and end-to-end quality (Tasks G+H)
- **Objective:** verify user-visible simulated events and ship evidence-backed Phase 01.
- **Scope:** warning priority/dedup, assistant demo event preview, browser console checks, target viewport tests/screenshots, docs and completion report.
- **Dependencies:** T01-01, T01-02, T01-03.
- **Acceptance criteria:** all ten scenarios and warning cases are discoverable; simulation labels are explicit; Playwright suite asserts actual scene state changes; lint/typecheck/unit/E2E/build pass; screenshots are inspected and recorded; no Phase 02 files/services are added.
- **Implementation notes:** screenshot files are test outputs/artifacts; avoid committing transient reports unless requested.
- **Test evidence:** CI run `46628975750` on `8696596` (branch `fix/phase01-e2e-ci`) passed every gate: locked `npm ci`, lint, typecheck, 30 unit tests, 9/9 Playwright E2E with no retries, and production build. The viewport test captured 8 visual states at 1280×720, 1024×600 and 1920×1080 with fit checks passing; artifact `15478441525` uploaded (expires 2026-12-15), but its screenshots have not yet been visually reviewed. The artifact download host is blocked in the agent environment.
- **Status:** in_progress.
- **Remaining issues:** original F01–F14 text is unavailable and must be supplied; do not map or claim any F-ID resolved. Review the CI screenshots, decide the S10 post-arrival clock behavior, and merge the branch to `main` with passing push CI. Acceptance remains unresolved.

## T02-01 — Map/tile source and licensing gate
- **Objective:** select approved geographic data, vector tile archive/style and attribution for Hanoi.
- **Scope:** primary-source license review, source freshness/build process, self-host/range/CORS requirements and browser compatibility.
- **Dependencies:** T01-04 (Phase 02 approved by the user on 2026-12-01).
- **Acceptance criteria:** chosen data/style licenses and notices documented; authoritative ODbL obligations verified for exact dataset/build; no reliance on unrestricted public tile servers.
- **Implementation notes:** self-hosted z13–15 extract of Protomaps OSM build 20261130 (`scripts/map/extract_hanoi_pmtiles.py`, provenance JSON with SHA-256); Protomaps basemaps style without sprites; self-hosted Noto Sans glyphs (OFL); `public/maps/NOTICE.md`; generated `public/THIRD_PARTY_NOTICES.txt` covering all 32 production packages. Zooms 0–12 are excluded from the committed sample, so it ships no Natural Earth or CC-BY landcover. All-Vietnam archive (user request 2026-12-01; mainland + Hoàng Sa + Trường Sa, z5–15, 917 MB) extracted deterministically by `scripts/map/extract_region_pmtiles.py`, kept out of git, fetched with `npm run map:fetch` from GitHub Release `map-vietnam-20261130`; the app uses it when present (`src/map/mapArchive.ts`, PMTiles magic check) and otherwise the sample. CI caches and fetches it once the release exists. See `docs/DATA_SOURCES.md` and ADR-012.
- **Test evidence:** license-checker over production dependencies (MIT/ISC/BSD/MIT-or-Apache only); package and upstream LICENSE files inspected; extract layers verified by decoding all tiles (roads, buildings, water, earth, landuse, places, pois, boundaries); `mapStyle.test.ts` checks no remote URLs, no icons, no landcover and the OSM attribution; E2E asserts no third-party requests and a visible attribution link.
- **Status:** in_progress.
- **Remaining issues:** the authoritative OSM copyright and attribution-guideline pages could not be fetched (hosts unreachable from the agent environment), so the ODbL review criterion is not yet met (R-02). The Vietnam release must be published by the owner (R-16). Island labels need legal review and fixes before public release (R-17). Mapillary terms remain unreviewed and unused.

## T02-02 — Geographic MapLibre map and renderer lifecycle
- **Objective:** render real WGS84 map data and replaceable 3D vehicle overlay.
- **Scope:** MapLibre adapter, approved tiles, Three custom-layer integration, camera modes, route line, context/resource cleanup.
- **Dependencies:** T02-01, T01-03.
- **Acceptance criteria:** actual geographic base map with attribution, true source building heights where present, context loss/disposal handled, no scene rebuild per GPS update.
- **Implementation notes:** `src/map/HanoiMapView.tsx` (lazy-loaded), `src/map/mapStyle.ts`, `src/map/vehicleLayer.ts`; shared procedural vehicle in `src/scene/vehicleModel.ts` drawn at 2.5× display scale. Driving/Navigation/Overview use pitch 70/55/30 and follow the smoothed last fix; Overview is north-up on the route bounds. On WebGL context restore MapLibre reloads the style and the vehicle layer is re-added with a new Three.js renderer. The map is removed (layer `onRemove` disposes Three.js resources) when leaving H01. The view is limited to 2 km around the GPS position at zoom ≥ 15 (ADR-014).
- **Test evidence:** `tests/e2e/hanoi-map.spec.ts` (10 tests) passed locally except the time-bound playback test, which the local software renderer cannot pace (see HANDOFF). Local checks: map loads with 0 map errors and no third-party requests; 157–315 height-sourced buildings rendered; context loss → restored with vehicle-layer generation 2; production build (`vite preview`) loads the map and worker. CI run `46693385773` on `321d36a` (branch `phase02/hanoi-map`): lint, typecheck, 77 unit tests, 17/17 E2E (all 8 Hà Nội map tests, including signal loss → GPS_LOST → recovery → arrival) on the first attempt, and production build passed.
- **Status:** in_progress.
- **Remaining issues:** no device/mobile GPU performance measurement; label density over the panels on phones; one-way direction of the route unverified (R-15).

## T02-03 — Geographic GPS simulator and telemetry contract
- **Objective:** add WGS84 route playback and real telemetry-quality behavior beyond Phase 01's synthetic visual scenarios.
- **Scope:** versioned schema, source/timestamps/accuracy, position/heading smoothing, route playback, signal loss/deviation and interpolation.
- **Dependencies:** T02-02.
- **Acceptance criteria:** invalid/stale/duplicate/out-of-order cases are handled by documented policy; simulation deterministic; ingest is separate from rendering.
- **Implementation notes:** pure modules `src/domain/geo/wgs84.ts`, `src/domain/telemetry/telemetry.ts` (schema v1 and policy, ADR-013), `src/domain/telemetry/routePlayback.ts`, `src/domain/geoPlayback.ts` (H01 state; navigation from the last valid fix) and the `geoStore` Zustand store. Rendering smooths between 1 Hz fixes on the animation frame. Route fixture copied from OSM tile geometry with provenance.
- **Test evidence:** test-first; 47 new unit tests covering geometry, validation of every field, unknown sources, duplicates, out-of-order, invalid-keeps-last-fix, freshness thresholds, deterministic playback, signal loss → stale → GPS_LOST → recovery, terminal arrival, and a regression for a float-error leak of a withheld fix at the loss-window edge (found and fixed during implementation). Full unit suite 77/77 locally.
- **Status:** in_progress.
- **Remaining issues:** route deviation/off-route playback is not implemented for geographic routes (Phase 01 S09 remains synthetic). Thresholds are UX defaults, not receiver-validated. No network transport, authentication or replay protection (R-12).

## T03-01 — Routing and geocoding provider evaluation
- **Objective:** evaluate deterministic Valhalla/Photon use for Hanoi.
- **Scope:** self-host cost, Vietnamese quality, vehicle restrictions and provider contracts.
- **Dependencies:** T02-01, T02-03.
- **Acceptance criteria:** test corpus/provider decision recorded; provider failures explicit; no public demo SLA.
- **Implementation notes:** use actual official APIs only after docs inspected.
- **Test evidence:** contract/integration tests with controlled data.
- **Status:** not_started.
- **Remaining issues:** Hanoi quality is unknown.

## T03-02 — Navigation state and route progress
- **Objective:** implement deterministic navigation transitions/progress.
- **Scope:** route preview, navigation, off-route, reroute, GPS loss, arrival and error behavior.
- **Dependencies:** T03-01, T02-03.
- **Acceptance criteria:** legal transitions; sourced maneuvers; deterministic route progress/off-route/arrival tests.
- **Implementation notes:** pure domain module; no LLM-authored route facts.
- **Test evidence:** unit and provider integration tests.
- **Status:** not_started.
- **Remaining issues:** production thresholds need decision.

## T03-03 — Hanoi traffic-data audit (before Phase 04)
- **Objective:** assess source coverage, quality, freshness, provenance and legal reuse before implementing real traffic intelligence.
- **Scope:** OpenStreetMap, NavBridge, Mapillary and other legally reusable public datasets; Hanoi sign/camera/speed-limit coverage; directional and vehicle-specific restrictions; road-segment association; time rules; duplicates; freshness; confidence; source lineage; license/redistribution.
- **Dependencies:** T00-02. This research task is explicitly independent of and does not block Phase 01.
- **Acceptance criteria:** source-by-source coverage and gaps, sample audit methodology, source license/redistribution decision, freshness/update plan, provenance model and recommendation recorded; NavBridge data is not assumed reusable/complete; no unverified traffic data imported.
- **Implementation notes:** preserve unknown coverage and unknown speed limits; do not scrape prohibited services.
- **Test evidence:** documented source audit with URLs/revisions/terms and deterministic sample validation plan.
- **Status:** planned_before_phase_04.
- **Remaining issues:** current live Hanoi feed remains unverified.

## T04-01 — Traffic warning engine (only after data audit)
- **Objective:** implement route-aware warnings only for lawful, adequate data.
- **Scope:** normalized restrictions, route/segment/direction/time/vehicle/accuracy/confidence/freshness filtering, dedup/cooldown.
- **Dependencies:** T03-03, T03-02.
- **Acceptance criteria:** opposite direction/parallel roads/bridges/tunnels/time windows covered; radius-only alerts impossible; unknown values remain unknown.
- **Implementation notes:** no Phase 01 real traffic import.
- **Test evidence:** deterministic warning fixtures and false-positive matrix.
- **Status:** not_started.
- **Remaining issues:** blocked if no source qualifies.

## T05-01 — ESP32/Xiaozhi adapter research and mock
- **Objective:** document and mock a verified protocol without changing firmware.
- **Scope:** inspect exact device firmware/protocol, identity/auth/heartbeat/schema/reconnect/privacy.
- **Dependencies:** shared contracts from later phases and explicit scope approval.
- **Acceptance criteria:** no guessed message format; mock reconnection/error tests; no firmware changes.
- **Implementation notes:** do not assume A2DP or cloud consent.
- **Test evidence:** protocol citations and mock contract tests.
- **Status:** not_started.
- **Remaining issues:** device firmware not in repository.

## T06-01 — Perception feasibility and licensing
- **Objective:** assess a compatible non-safety-critical perception prototype.
- **Scope:** source/model/data licenses, recorded fixtures, calibration and distance limits.
- **Dependencies:** later map/navigation contracts and explicit approval.
- **Acceptance criteria:** licenses resolved; synthetic/recorded/detected provenance clear; no vehicle control.
- **Implementation notes:** Ultralytics AGPL/Enterprise gate remains.
- **Test evidence:** recorded fixture tests and measured environment.
- **Status:** not_started.
- **Remaining issues:** model and runtime terms unknown.

## T07-01 — Android for Cars / Toyota head-unit feasibility
- **Objective:** research a separate compliant native adapter and actual head-unit capability.
- **Scope:** current official APIs, quality rules, native map rendering, permissions, distribution and verified Toyota facts.
- **Dependencies:** stable domain contract and explicit later approval.
- **Acceptance criteria:** supported surfaces/permissions sourced; no browser projection assumption; no firmware flash/root assumption.
- **Implementation notes:** separate project decision, not Phase 01.
- **Test evidence:** official documentation checklist and emulator/device plan.
- **Status:** not_started.
- **Remaining issues:** head-unit OS/capability unknown.
