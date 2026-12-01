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
- **Implementation notes:** direct package versions are exact-pinned and no remote assets are used. `package-lock.json` was generated in `fae6efb`; CI run `46573931259` on `b0e2038` used the `npm ci` branch. The bootstrap condition was skipped in that run.
- **Test evidence:** the run passed `npm ci`, Chromium setup, lint, typecheck and unit tests. Playwright E2E failed; the production build was skipped. The artifact uploaded, but its screenshot/performance contents were not reviewed.
- **Status:** in_progress.
- **Remaining issues:** three E2E tests failed on the prior committed source; remediation fixes are now pushed in `d9cfb5f`, but no CI checks had reported for that commit when queried. Confirm the lockfile bootstrap permissions/branch-protection behavior separately.

## T01-02 — Renderer-independent simulation core (Task C)
- **Objective:** implement typed state, deterministic engine and all ten scenario fixtures.
- **Scope:** clock, vehicle, navigation, traffic objects/warnings, scenario, camera/view state; lifecycle and playback rate; deterministic tick/events.
- **Dependencies:** T01-01.
- **Acceptance criteria:** S01–S10 replay identically for fixed deltas; controls work; mode/theme/fullscreen actions preserve simulation state; GPS-loss/deviation/arrival and warning priority/dedup are tested.
- **Implementation notes:** pure domain modules and explicit store actions; no renderer or wall-clock logic in domain.
- **Test evidence:** on `b0e2038`, CI unit tests passed and cover all ten scenarios, warning lifecycle, route behavior and arrival. A new near-end assertion checks the 408 m / 90% consistency; it is unrun pending CI for the current working tree.
- **Status:** in_progress.
- **Remaining issues:** exact F01–F14 mapping awaits the original finding text; scenario thresholds are synthetic UX values, not driving guidance.

## T01-03 — Actual Three.js scene and distinct visual modes (Tasks D+E+F)
- **Objective:** render original synthetic 3D driving/city environments sourced from simulation snapshots.
- **Scope:** procedural MPV, roads/lanes/intersections/buildings/lights/signs/surrounding traffic, perspective follow and overview cameras, lighting/shadows, route line and navigation-mode framing.
- **Dependencies:** T01-02.
- **Acceptance criteria:** real WebGLRenderer and perspective camera initialize; world objects use real 3D geometry; movement/heading/intersection/traffic respond to ticks; Driving and Navigation modes are distinct; mode switch retains domain state; cleanup and WebGL error path work.
- **Implementation notes:** no asset/model download; reuse scene objects; not georeferenced, no MapLibre until Phase 02.
- **Test evidence:** CI run `46573931259` on `b0e2038` had E2E failures in route/resource cleanup, two-minute renderer metrics and viewport screenshot capture. The accessible log excerpt reports a 30-second `page.screenshot` timeout; run artifacts uploaded but are not available for visual review. Manual preview inspection at 1280×800 found Navigation framing clear and Night headlights balanced at intensity 900, with lane markings/crosswalk readable. Exact screenshots at 1280×720, 1024×600 and 1920×1080 still require capture and review.
- **Status:** in_progress.
- **Remaining issues:** current responsive and timeout/resource-test changes are unverified until CI. S10 arrival visuals also need triage: cyan destination stem crosses the car body, roadside “40” appears with `LIMIT UNKNOWN`, and the simulation remains RUNNING after arrival. Do not claim screenshot/artifact acceptance or device FPS.

## T01-04 — Warnings, copilot demo and end-to-end quality (Tasks G+H)
- **Objective:** verify user-visible simulated events and ship evidence-backed Phase 01.
- **Scope:** warning priority/dedup, assistant demo event preview, browser console checks, target viewport tests/screenshots, docs and completion report.
- **Dependencies:** T01-01, T01-02, T01-03.
- **Acceptance criteria:** all ten scenarios and warning cases are discoverable; simulation labels are explicit; Playwright suite asserts actual scene state changes; lint/typecheck/unit/E2E/build pass; screenshots are inspected and recorded; no Phase 02 files/services are added.
- **Implementation notes:** screenshot files are test outputs/artifacts; avoid committing transient reports unless requested.
- **Test evidence:** latest completed committed-source check is GitHub Actions run `46573931259` on `b0e2038`: locked install, lint, typecheck and unit tests passed; E2E failed and production build was skipped. The run uploaded artifact `15452281746` (contents not reviewed). No checks had reported for pushed remediation commit `d9cfb5f` when queried. Manual Day/S08 foreground checks visually passed at 852×393, 393×852 and 589×357 for warning/GPS visibility, panel separation and fit; the 589×357 view had no page scrolling. Select zoom was not verified. Mobile regressions, scenario-specific geometry checks, longer performance/screenshot timeouts and the 408 m progress regression remain unrun.
- **Status:** in_progress.
- **Remaining issues:** original F01–F14 text is unavailable and must be supplied; do not map or claim any F-ID resolved. The shared browser cannot emulate the exact 1280×720, 1024×600 or 1920×1080 screenshots. Navigation framing/headlights were inspected at 1280×800 only and looked clear/balanced; obtain exact target-size evidence. S10 arrival still shows a cyan stem intersecting the car, a roadside “40” with `LIMIT UNKNOWN`, and RUNNING state after arrival. Verify all current changes in CI and review generated screenshots/performance evidence. Acceptance remains unresolved.

## T02-01 — Map/tile source and licensing gate
- **Objective:** select approved geographic data, vector tile archive/style and attribution for Hanoi.
- **Scope:** primary-source license review, source freshness/build process, self-host/range/CORS requirements and browser compatibility.
- **Dependencies:** T01-04; no work in this task during current request.
- **Acceptance criteria:** chosen data/style licenses and notices documented; authoritative ODbL obligations verified for exact dataset/build; no reliance on unrestricted public tile servers.
- **Implementation notes:** PMTiles is a format candidate only; validate each content source separately.
- **Test evidence:** attribution/source manifest review and controlled tile-load checks.
- **Status:** not_started.
- **Remaining issues:** exact archive inputs and Mapillary terms open.

## T02-02 — Geographic MapLibre map and renderer lifecycle
- **Objective:** render real WGS84 map data and replaceable 3D vehicle overlay.
- **Scope:** MapLibre adapter, approved tiles, Three custom-layer integration, camera modes, route line, context/resource cleanup.
- **Dependencies:** T02-01, T01-03.
- **Acceptance criteria:** actual geographic base map with attribution, true source building heights where present, context loss/disposal handled, no scene rebuild per GPS update.
- **Implementation notes:** Phase 02 only.
- **Test evidence:** controlled map integration tests and measured performance environment.
- **Status:** not_started.
- **Remaining issues:** map source/hosting and mobile GPU envelope.

## T02-03 — Geographic GPS simulator and telemetry contract
- **Objective:** add WGS84 route playback and real telemetry-quality behavior beyond Phase 01's synthetic visual scenarios.
- **Scope:** versioned schema, source/timestamps/accuracy, position/heading smoothing, route playback, signal loss/deviation and interpolation.
- **Dependencies:** T02-02.
- **Acceptance criteria:** invalid/stale/duplicate/out-of-order cases are handled by documented policy; simulation deterministic; ingest is separate from rendering.
- **Implementation notes:** keep Phase 01 scenario fixtures distinct from GPS/geographic telemetry.
- **Test evidence:** unit tests for schema, geo calculations, smoothing and playback.
- **Status:** not_started.
- **Remaining issues:** GPS thresholds and route fixture provenance.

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
