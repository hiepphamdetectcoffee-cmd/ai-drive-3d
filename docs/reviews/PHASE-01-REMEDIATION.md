# Phase 01 Remediation Review

## Decision
**NOT ACCEPTED / IN PROGRESS.** The implementation changes below address observable defects and strengthen regression coverage, but the original descriptions of findings F01–F14 are not present in the files or history reachable in this workspace. No mapping to those IDs is claimed. The `R-01`–`R-14` register in `docs/KNOWN_ISSUES.md` is a separate research-risk list and was not substituted.

## Evidence checked
- Current FreeMilk preview build succeeded after the latest source edits.
- Desktop browser inspection used 1280×800 (not the required 1280×720) and confirmed a live WebGL scene, fixed idle speed, visible road/traffic, continuous recycled road through long S01 playback, scenario arrival and camera reset behavior. The inspector reported that the vehicle remains ahead of traffic with clearance and no post-arrival motion.
- Phone inspection saw the route card fit at 393 px in the idle state and at 357×589 during interaction. It also reproduced Night warning text hidden under the route card, Day warning/maneuver overlap, document scrolling/cut-off below 620 px height and auto-zoom after scenario selection.
- Earlier CI for baseline `bd037e65b675ae246e1eac195a781c8185eafdea` failed before tests at Playwright 1.50.1 browser dependency installation (`ubuntu26.04-x64` unsupported). Updated pins/runner have not yet been validated by CI.
- No current unit/E2E/lint/typecheck CI result, required viewport screenshots, performance JSON or artifact inspection is available.

## Code changes in this remediation
- `src/domain/simulation.ts` and `src/domain/types.ts`: explicit route geometry/world coordinates, route-aware movement, moving traffic, active/resolved/expired warning lifecycle, distance/progress calculations, terminal arrival invariants and zero speed while idle.
- `src/domain/simulation.test.ts` and `src/domain/store.test.ts`: regression assertions for all ten scenarios and store reset/presentation-state behavior, including turns, traffic movement, warning lifecycle, route deviation, arrival, route anchoring and long-run progress.
- `src/scene/roadChunks.ts`, `src/scene/roadChunks.test.ts`, `src/scene/ribbonGeometry.ts`, `src/scene/ribbonGeometry.test.ts`, `src/scene/disposeResources.ts` and `src/scene/disposeResources.test.ts`: fixed-size recycled road geometry, bounded vertex allocation and shared-resource disposal.
- `src/scene/DrivingScene.tsx`: scenario-specific sign textures, route anchoring, resource reuse, camera reset/follow updates, headlights/shadow receivers, destination marker and renderer metrics.
- `src/App.tsx` and `src/index.css`: active-warning display, maneuver glyphs, stale-GPS wording, arrival progress and contrast/layout refinements.
- `tests/e2e/dashboard.spec.ts`: renderer/behavior/resource/viewport assertions, screenshot capture and two-minute simulated-time metrics; screenshots/JSON are intended as CI artifacts.
- `package.json` and `.github/workflows/ci.yml`: updated Playwright pin, fixed Ubuntu runner, lockfile bootstrap and evidence artifact upload. Bootstrap remains unverified.

## Known issues / follow-up gates
1. Obtain the exact original text for F01–F14 before declaring any individual finding resolved.
2. Fix mobile warning-panel occlusion, Day-theme maneuver/control overlap, sub-620 px overflow and scenario-select zoom; add regression coverage.
3. Recheck the latest reduced headlight intensity and Navigation camera framing. An earlier browser pass found over-bright nearby facades and an ego vehicle partly under the mode bar in Navigation; those changes were made after that pass and need fresh visual confirmation.
4. Reconcile the earlier browser report of `98%` progress with `408 m` remaining against fresh E2E/state output. The inspected domain formula derives progress from remaining route distance, so the report may have captured stale or mismatched UI state.
5. Run CI: install, lint, typecheck, unit, Playwright Chromium/WebGL E2E, required 1280×720 / 1024×600 / 1920×1080 screenshots, 120-second simulated performance capture and production build. Review the earliest failure and logs; do not weaken assertions to make the run pass.
6. Verify the workflow-generated lockfile is committed and a normal locked CI run succeeds. Record final commit SHA and exact check/artifact evidence.

## Scope
No real traffic, GPS, geographic routing, hardware, firmware, vehicle control, backend or Phase 02 work was added. All scenario values and road data remain synthetic.
