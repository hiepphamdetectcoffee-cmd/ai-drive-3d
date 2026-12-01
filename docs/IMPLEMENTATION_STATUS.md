# Implementation Status

## Overall
- **Phase 00:** research baseline and documentation remediation remain recorded in `docs/reviews/PHASE-00-REMEDIATION.md`.
- **Phase 01:** implementation and remediation remain in progress; acceptance is **not complete**. All automated quality gates now pass in CI (see below).
- **Phase 02:** not started and out of scope.
- **Latest source:** branch `fix/phase01-e2e-ci` at `8696596` (on top of `main` at `008946c`). Not yet merged to `main`.

## Latest GitHub Actions verification — all gates pass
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
