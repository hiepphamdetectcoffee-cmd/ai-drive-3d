# Implementation Status

## Overall
- **Phase 00:** research baseline and documentation remediation remain recorded in `docs/reviews/PHASE-00-REMEDIATION.md`.
- **Phase 01:** implementation and remediation remain in progress; acceptance is **not complete**. All automated quality gates now pass in CI (see below).
- **Phase 02:** approved by the user on 2026-12-01 and implemented on branch `phase02/hanoi-map` (scenario H01); all automated gates pass in CI. Tasks T02-01 to T02-03 remain `in_progress` for the open items listed below.
- **Latest source:** branch `fix/phase01-e2e-ci` at `8696596` (on top of `main` at `008946c`). Not yet merged to `main`.

## Phase 02 — Hà Nội map (branch `phase02/hanoi-map`)
- **CI run `46693385773`, commit `321d36a`: success.** Locked `npm ci`, lint, typecheck, 77 unit tests, Playwright 17/17 (9 Phase 01 + 8 Phase 02) on the first attempt with no retries, production build.
- **Delivered:** self-hosted OSM extract (z13–15, 1.47 MB) with provenance; MapLibre 6.18 map with Vietnamese labels from self-hosted glyphs, no sprites, no third-party requests (asserted in E2E); 3D extrusion only for OSM footprints with `height`; Three.js vehicle custom layer rebuilt after WebGL context restore; telemetry contract v1 with duplicate/out-of-order/invalid/freshness policy; deterministic 1 Hz route playback on real OSM geometry with simulated signal loss; panels show telemetry-derived values, `LIMIT UNKNOWN`, and SIMULATION GPS warnings; visible OSM attribution; `public/maps/NOTICE.md` and generated `public/THIRD_PARTY_NOTICES.txt`.
- **Fixed during implementation:** MapLibre worker URL broken by Vite pre-bundling (now bundled via `?url` + `setWorkerUrl`); map canvas 300 px tall because MapLibre CSS overrode the shell position; a float-error leak of a withheld GPS fix at the signal-loss edge (regression test added); context-restore handler that raced MapLibre's style reload; CC-BY landcover and Natural Earth removed from the shipped extract.
- **Flaky Phase 01 test fixed:** `main` run `46630671696` passed with one flaky test (canvas `data-ego-x` read one animation frame late). The reads now poll.
- **All of Vietnam (requested 2026-12-01):** `vietnam-20261130.pmtiles`, 917,342,092 bytes, 1,708,638 tiles, zoom 5–15, mainland + Hoàng Sa + Trường Sa; SHA-256 `23c75da5181f4e5d8ab58789fb9e7db45c8c400f0e709e87d49f8bfb8cdb258d`, identical across two extraction runs. Sample tiles from Hà Giang, Hà Nội, Đà Nẵng, TP.HCM, Cà Mau, Hoàng Sa and Trường Sa are byte-identical to the source build. Locally the app used it (`data-map-coverage="vietnam"`, min zoom 5), zoomed out to northern Vietnam with 0 errors and no third-party requests, and the coverage E2E passed with `EXPECT_MAP_COVERAGE=vietnam`. **The GitHub Release could not be created from the agent session** (HTTP 403: release creation not permitted for this session type); the owner must publish it (see HANDOFF). Until then CI uses the Hoàn Kiếm sample and says so.
- **CI run `46700863338`, commit `3104a48`: success.** 80 unit tests, 18/18 E2E on the first attempt, build. The Vietnam release was not yet published, so the job used and asserted the Hoàn Kiếm sample (`EXPECT_MAP_COVERAGE=hoan-kiem`).
- **Local view only (ADR-014, user request):** the map can only show a 2 km window around the GPS position at zoom ≥ 15; zooming out stops at 15.00 and dragging cannot leave the window (E2E). CI run `46704011356` on `phase02/hanoi-map`: 83 unit tests, 19/19 E2E, build passed. No country overview, so the archipelagos are not viewable.
- **Island naming check (R-17):** OSM labels in Hoàng Sa include Chinese names and 三沙市 ("Tam Sa"); near Trường Sa "Kalayaan"; Chinese secondary labels render via browser fonts. Internal demo only until reviewed and fixed.
- **Open:** authoritative ODbL/OSM attribution pages not reviewed (R-02); route one-way direction unverified (R-15); static snapshot, no refresh plan (R-16); no geographic off-route playback; no device performance measurement; `phase02/hanoi-map` not merged to `main`.

## Latest Phase 01 GitHub Actions verification — all gates pass
- Run `46628975750`, commit `8696596` (`fix/phase01-e2e-ci`, workflow_dispatch): **success**. Locked `npm ci`, Chromium/software-WebGL setup, lint, typecheck, unit (30 tests), Playwright E2E (**9/9 passed on the first attempt, no retries**) and production build all passed. Artifact `phase-01-browser-evidence` id `15478441525` (8,826,416 bytes, expires 2026-12-15) uploaded.
- Run `46628072484`, commit `bcbe1dc` (same branch): **success** with the same gates, before the S10 marker change.
- Previous `main` run `46601239443` on `008946c` **failed** with three E2E failures; their root causes and fixes are below.

## Fixes in `fix/phase01-e2e-ci`
1. **`.settings-button top edge at 1024x600` = −0.5.** Root cause: in the short-height desktop layout (≥761 px wide, ≤620 px tall) the topbar was 48 px `border-box` with a 1 px bottom border (47 px content), while the Settings button keeps the mandatory 48 px touch target, so it overflowed by 1 px and centred at −0.5. Fix: that topbar is now 49 px. Verified at 1280×720, 1024×600 and 1920×1080 for all checked panels.
2. **Mobile scenario option labels did not fit at 357 px.** Measured: widest label 117 px; select 166 px wide minus 59 px reserved (padding + arrow) = 107 px. Root cause: the mobile demo-bar grid `1fr auto 1fr` gave the scenario select only half the row. Fix: `minmax(0, 1fr) auto auto`, so the select takes the free width.
3. **Geometry count 248 → 302 during the 120 s run.** Root cause: `renderer.info.memory.geometries` only counts geometries already uploaded to the GPU; Three.js uploads on first draw, so recycled chunk slots that start off-screen or hidden upload once during the first traversal. Measured (local diagnostic): GPU count 302 and scene-referenced count 375 were constant from 14 s to 113 s simulated, so this was not a leak. Fix: the renderer exposes `data-scene-geometry-count`. The test now requires a constant scene-referenced count from start to end, constant GPU geometry/texture counts from a 30 s post-warm-up sample to 120 s, and GPU ≤ scene-referenced geometries. No assertion was removed.
4. **S10 destination stem intersected the car (manual observation, now fixed).** The marker sat on the route endpoint where the vehicle stops. It now stands on the right kerb, 8.6 m from the endpoint (beyond the 7.1 m edge line). The arrival E2E asserts more than 6 m clearance; local visual check at 1280×720 confirmed the pin is clear of the car.

## Performance evidence (CI run `46628975750`, SwiftShader software WebGL, GitHub ubuntu-24.04, Chromium 159.0.8154.6)
- Initial: GPU geometries 248, scene geometries 375, textures 2, scene objects 447, first chunk −2.
- After 30 simulated s: GPU geometries 302, textures 2.
- After 126.6 simulated s: GPU geometries 302, scene geometries 375, textures 2, scene objects 447, 8 active road chunks (96 m behind / 240 m ahead), chunks 33–40, route anchor unchanged, 218 draw calls, average 7.6 FPS, p95 frame time 245.1 ms.
- The FPS figures come from a CPU software renderer on a CI runner. They are **not** device performance evidence, and no frame-rate target is claimed.

## Corrected observation
- The earlier S10 note "roadside 40 sign while UI says `LIMIT UNKNOWN`" was **not reproduced**. At S10 arrival (1280×720, 4×), the UI shows `40 · LIMIT SIMULATED` and the sign data reports `40`, matching the fixture's `speedLimitKmh: 40`.

## Open blockers for Phase 01 acceptance
- Exact original descriptions for **F01–F14** remain unavailable. `R-01`–`R-14` are separate and were not substituted. No finding ID is claimed resolved.
- Screenshots in artifact `15478441525` have not been visually reviewed. In the agent environment, the artifact's blob-storage download host is blocked by network policy. Review the screenshots from the GitHub run page.
- **Product decision needed:** after S10 arrival the clock keeps `RUNNING` (elapsed time advances while position and speed stay frozen; covered by the domain terminal-invariant test). Decide whether arrival should stop or pause the clock.
- `fix/phase01-e2e-ci` must be merged to `main` and pass the push-triggered CI there.
- No real traffic, geospatial mapping, GPS, backend, hardware, firmware, vehicle control or Phase 02 work is included.
