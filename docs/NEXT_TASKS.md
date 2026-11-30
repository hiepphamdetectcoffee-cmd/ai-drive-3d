# Prioritized Task Backlog

Statuses are synchronized with [`task-status.json`](task-status.json). Every task below has acceptance criteria and evidence fields; no implementation task is authorized until the architecture/prototype approval gate is cleared.

## T00-01 — Research and architecture package
- **Objective:** create a source-backed Phase 00 decision package and clear Phase 01 gate.
- **Scope:** project/harness, requirements, architecture, repository/data research, known risks, test strategy, Phase 01 spec and ordered tasks.
- **Dependencies:** none.
- **Acceptance criteria:** all required Phase 00 documents exist; all 11 technical repositories and 4 engineering-method repositories are covered; each uninspected source and unresolved legal/data claim is labeled; Phase 01 criteria distinguish mock/simulated from real; no app/firmware/data/dependencies are added.
- **Implementation notes:** new dedicated project created because workspace had no matching project; no external repos cloned and no scripts run.
- **Test evidence:** manual cross-check recorded in `IMPLEMENTATION_STATUS.md`; no software tests exist in documentation-only repository.
- **Status:** complete (documentation only).
- **Remaining issues:** primary-source OSM/Mapillary licensing checks and runtime compatibility remain open.

## T01-00 — Architecture and prototype approval
- **Objective:** obtain explicit approval of proposed boundaries and Phase 01 acceptance spec.
- **Scope:** review ADRs 001–008 and `specs/PHASE-01-PROTOTYPE.md`; resolve any changed scope.
- **Dependencies:** T00-01.
- **Acceptance criteria:** user explicitly approves Phase 01 or records required revisions; no undocumented high-impact choice remains.
- **Implementation notes:** do not create app files or add dependencies before approval.
- **Test evidence:** approval/revision recorded in project status.
- **Status:** blocked pending user approval.
- **Remaining issues:** map viewport fidelity and prototype interaction details are proposals.

## T01-01 — Standalone dashboard shell
- **Objective:** make the approved desktop/tablet dashboard render with original visual hierarchy.
- **Scope:** React/TypeScript/Vite shell, responsive layout, dark/light themes, mode/fullscreen controls, mock assistant and destination panels.
- **Dependencies:** T01-00.
- **Acceptance criteria:** page loads without API/hardware; controls change visible state; mock/source labeling is clear; target viewports render without clipping; no competitor branding/assets.
- **Implementation notes:** select/pin compatible dependencies and ensure root entry point before code; use declared repository scripts.
- **Test evidence:** component tests, build/typecheck/lint, Playwright smoke, screenshots at 1280×720, 1024×600, 1920×1080.
- **Status:** planned.
- **Remaining issues:** exact UI component/API details are implementation decisions within approved spec.

## T01-02 — Prototype driving state and map viewport
- **Objective:** demonstrate a replaceable vehicle representation, simulated speed/maneuver/destination and 3D-style map viewport.
- **Scope:** deterministic fixture/state, vehicle placeholder, map/viewport visuals and interactions; no live geographic service required by this prototype slice.
- **Dependencies:** T01-01.
- **Acceptance criteria:** fixture is reproducible; all synthetic values are labeled; speed limit can be unknown; map mode/day-night/overview behavior is testable; no claims of live route/traffic.
- **Implementation notes:** keep driving state separate from rendering; generic original MPV placeholder, no unlicensed model.
- **Test evidence:** unit and E2E behavior tests plus same viewport screenshots.
- **Status:** planned.
- **Remaining issues:** later Phase 02 replaces the mock map with verified geographic tiles.

## T02-01 — Map/tile source and licensing gate
- **Objective:** select approved geographic data, vector tile archive/style and attribution for Hanoi.
- **Scope:** primary-source license review, source freshness/build process, self-host/range/CORS requirements and browser compatibility.
- **Dependencies:** T01-00; can research in parallel with prototype after approval.
- **Acceptance criteria:** chosen data/style licenses and notices documented; authoritative ODbL obligations verified for the exact dataset/build (OSMF raster Tile Usage Policy already reviewed); no production reliance on unrestricted public tile servers; reproducible local/controlled tile fixture defined.
- **Implementation notes:** PMTiles is a format candidate only; validate content separately.
- **Test evidence:** attribution/source manifest review and a controlled tile-load test plan.
- **Status:** planned.
- **Remaining issues:** exact ODbL obligations for the selected build and Mapillary use terms remain open; Protomaps default layer/license summary is documented but actual build inputs still need review.

## T02-02 — Geographic map and renderer lifecycle
- **Objective:** render real WGS84 map data, building extrusion where available, and replaceable 3D vehicle overlay.
- **Scope:** MapLibre adapter, approved tiles, Three custom-layer integration, camera modes, route line, context/resource cleanup.
- **Dependencies:** T02-01, T01-02.
- **Acceptance criteria:** actual geographic base map is used; data attribution visible; no fictitious building-height claims; camera/heading behavior is deterministic; context loss/disposal handled; map updates do not reconstruct the full scene.
- **Implementation notes:** check WebGL2/browser support and preserve domain-renderer boundary.
- **Test evidence:** controlled map integration tests, lifecycle checks and measured viewport performance with device/environment recorded.
- **Status:** planned.
- **Remaining issues:** mobile GPU/performance envelope unmeasured.

## T02-03 — Hanoi GPS simulation and telemetry contract
- **Objective:** implement validated deterministic telemetry playback and stale/lost states.
- **Scope:** versioned schema, timestamp/range validation, source identity, smoothing/interpolation, simulator controls, reproducible route fixture and loss/deviation scenarios.
- **Dependencies:** T01-00; map contract from T02-02 for visualization.
- **Acceptance criteria:** invalid, duplicate, stale and out-of-order inputs are handled per documented policy; signal loss is visible; simulation can be replayed deterministically; rendering cadence is separate from ingest.
- **Implementation notes:** start with pure domain contracts; no ESP32 dependency.
- **Test evidence:** unit/property tests for validation, geographic math, heading, interpolation, simulator lifecycle and deterministic fixtures.
- **Status:** planned.
- **Remaining issues:** route fixture provenance and GPS thresholds require source/test design.

## T03-01 — Routing and geocoding provider evaluation
- **Objective:** prove deterministic Hanoi destination search and route/maneuver behavior with replaceable providers.
- **Scope:** evaluate Photon/Valhalla self-host cost, data, Vietnamese quality, vehicle costing, route alternatives and provider contracts.
- **Dependencies:** T02-01, T02-03.
- **Acceptance criteria:** test corpus and chosen provider documented; route results/maneuvers are deterministic and source-backed; provider failure is explicit; no public demo SLA assumed.
- **Implementation notes:** exact request/API fields must come from inspected official docs, not invented here.
- **Test evidence:** contract/integration tests against controlled data/executable service.
- **Status:** planned.
- **Remaining issues:** Hanoi route and Vietnamese geocoding quality not established.

## T03-02 — Navigation state and route progress
- **Objective:** implement deterministic navigation transitions and progress.
- **Scope:** IDLE/SEARCHING/ROUTE_PREVIEW/NAVIGATING/OFF_ROUTE/REROUTING/GPS_LOST/ARRIVED/ERROR; maneuver, remaining distance, reroute/arrival thresholds.
- **Dependencies:** T03-01, T02-03.
- **Acceptance criteria:** legal transitions are enforced; provider outputs source instructions; off-route/arrival outcomes pass fixed scenarios; AI never supplies route facts.
- **Implementation notes:** pure module without React/map imports.
- **Test evidence:** transition, distance/progress, off-route, reroute and arrival unit/integration tests.
- **Status:** planned.
- **Remaining issues:** threshold values require documented product/source decision.

## T04-01 — Traffic source and warning-engine gate
- **Objective:** validate lawful, fresh Hanoi restriction/traffic source and implement route-aware warnings only if adequate.
- **Scope:** source provenance/license/coverage review; normalized restriction; route/segment/direction/time/vehicle/accuracy/confidence/freshness filtering; dedup/cooldown.
- **Dependencies:** T02-01, T03-02.
- **Acceptance criteria:** source and completeness limits are stated; unknown values remain unknown; opposite direction, parallel roads, bridges/tunnels and time windows are tested; false alerts cannot arise from radius-only checks.
- **Implementation notes:** if no source qualifies, preserve the feature as unavailable/simulated; do not substitute undocumented data.
- **Test evidence:** deterministic warning fixtures and false-positive matrix.
- **Status:** blocked on data-source clearance.
- **Remaining issues:** no verified live Hanoi feed.

## T05-01 — ESP32/Xiaozhi adapter research and mock
- **Objective:** create a documented, replaceable adapter from an inspected protocol without firmware changes.
- **Scope:** inspect actual target firmware/revision and Xiaozhi WebSocket/MQTT/MCP docs; document identity, auth, heartbeat, schema, reconnect and privacy; create mock adapter.
- **Dependencies:** approved shared contracts; T02-03 and T03-02 as applicable.
- **Acceptance criteria:** protocol evidence cited; no guessed message format; mock reconnection/error tests pass; no firmware modifications; explicit user approval before device connection.
- **Implementation notes:** do not assume A2DP; default vendor cloud and voice data need privacy review.
- **Test evidence:** mock contract, validation, duplicate/reconnect/heartbeat tests.
- **Status:** planned.
- **Remaining issues:** device firmware unavailable in this workspace.

## T06-01 — Perception adapter feasibility and licensing
- **Objective:** decide whether a legally compatible perception stack merits a separate non-safety-critical prototype.
- **Scope:** licenses for source/models/data, recorded/synthetic fixtures, camera calibration and relative-position limitations.
- **Dependencies:** T01-00; traffic/map contracts stable enough for visualization.
- **Acceptance criteria:** license decision and benchmark environment recorded; generic perception contract remains replaceable; simulated vs detected clearly distinguished; no vehicle control.
- **Implementation notes:** Ultralytics AGPL/Enterprise and model terms require explicit review.
- **Test evidence:** recorded-fixture contract tests and performance measurements if approved.
- **Status:** blocked on legal/technical research and approval.
- **Remaining issues:** model/weights/runtime compatibility unknown.

## T07-01 — Android for Cars / Toyota head-unit feasibility
- **Objective:** investigate a separate native adapter and actual target-hardware capabilities.
- **Scope:** current official Android for Cars APIs/quality requirements, native map rendering option, app distribution/permissions, Toyota head-unit facts.
- **Dependencies:** stable domain/navigation contracts; explicit scope approval.
- **Acceptance criteria:** native vs browser boundary documented; supported APIs and permissions verified; head-unit facts sourced; no firmware flash/ADB/root assumption.
- **Implementation notes:** Android Auto is not arbitrary browser projection.
- **Test evidence:** official documentation checklist and compatible emulator/device plan.
- **Status:** planned.
- **Remaining issues:** head-unit OS/capability unknown.
