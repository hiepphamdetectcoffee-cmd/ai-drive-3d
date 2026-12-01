# Phase 01 Remediation Review

## Decision
**NOT ACCEPTED / IN PROGRESS.** The original descriptions for findings F01–F14 remain unavailable, the latest completed CI run failed, and pushed remediation commit `d9cfb5f` has no fresh CI/artifact evidence (no checks had reported when queried). No F-ID mapping or resolution is claimed. `R-01`–`R-14` in `docs/KNOWN_ISSUES.md` are a separate register and were not substituted.

## Evidence checked
- Repository state before this remediation: clean `main`, up to date with `origin/main`, latest shared commit `b0e2038c7c881fc6facd548958f8b7a0620fa4ee`.
- GitHub Actions run `46573931259`, job `142391581004`, for `b0e2038`: **failed**. Locked `npm ci`, Chromium/software-WebGL installation, lint, typecheck and unit tests passed. Playwright E2E failed; the production build was skipped.
- Three E2E tests failed: route anchoring/resource cleanup; S01 two-minute renderer metrics; and required-viewport screenshot capture. The accessible log excerpt reports `Test timeout of 30000ms exceeded` at `page.screenshot` in `tests/e2e/dashboard.spec.ts:243`. Detailed assertion output for the other two failures was not available in the returned excerpt; their causes are not marked verified.
- Artifact upload succeeded: `phase-01-browser-evidence`, ID `15452281746`, 73,425,813 bytes. The artifact contents were not downloaded or visually reviewed.
- `package-lock.json` was generated in `fae6efb`; the latest run used and passed `npm ci`. Its initial-lockfile bootstrap step was skipped in this run.
- Search found no original F01–F14 wording in the local repository/history or reachable public GitHub Issues, PRs/reviews, commit messages, project/wiki/discussion pages or web search. GitHub code search is sign-in gated; Issues and PRs are empty, and Discussions/Wiki are unavailable. The request's F-ID block contains only a placeholder.

## Existing implementation evidence
- `src/domain/simulation.ts` and `src/domain/types.ts`: typed deterministic scenario state, route geometry, movement, warning lifecycle, distance/progress and terminal arrival invariants.
- `src/domain/simulation.test.ts` and `src/domain/store.test.ts`: regression coverage for scenario behavior, store presentation state, route progress and arrival. Existing committed unit suite passed in the CI run above; the newly added 408 m consistency case is unrun.
- `src/scene/roadChunks.ts`, `src/scene/ribbonGeometry.ts`, `src/scene/disposeResources.ts` and their tests: recycled bounded road geometry, route ribbons and resource disposal.
- `src/scene/DrivingScene.tsx`: Three.js scene, route/camera modes, lights/headlights, resources and renderer metrics.
- `src/App.tsx` and `src/index.css`: dashboard, warnings, route information and responsive layout. Pushed commit `d9cfb5f` moves warnings into the route panel, removes short-mobile forced scrolling and uses 16 px mobile selects; visual acceptance remains pending.
- `tests/e2e/dashboard.spec.ts`: existing WebGL/state/layout checks. Pushed commit `d9cfb5f` adds mobile overlap/fit/zoom regression checks, compares resource counts across repeats of the same scenario, and gives performance/screenshot captures suitable time limits without weakening their assertions. These edits have not run in CI.

## Current remediation changes and their evidence state
| Observable issue / check | Current change | Evidence state |
|---|---|---|
| Night warning hidden by route panel | Warning is rendered inside the route panel | Code change present; new Playwright regression not run; visual review pending |
| Day warning/maneuver overlap | Warning remains in the route column, separate from lower-left maneuver | Day/S08 manual previews at 852×393, 393×852 and 589×357 showed the warning clear of the maneuver; regression not run |
| Day mode-controls/maneuver-text overlap | Day-mode maneuver panel is raised above the bottom controls on mobile; compact landscape layout separates panels | Manual checks at 852×393 and 589×357 showed separated panels; 393×852 text wraps in-card; regressions not run |
| Day GPS status text overflow | Day GPS indicator wraps within the vehicle card at mobile widths | Manual checks at 393×852, 852×393 and 589×357 showed GPS text contained; no automated regression result |
| Portrait maneuver text overflow | Maneuver content column can shrink and wrap inside the narrow card | Manual 393×852 preview showed maneuver text wrapping within the card; text-bound regression is not run |
| Short-landscape status visibility | Limit and GPS rows are retained in a compact wrap instead of being hidden | Manual 589×357 and 852×393 previews showed GPS text and route warning visible; no automated regression result |
| Scenario option clipping | Compact scenario labels retain all ten IDs; mobile regression measures each option against the select width | Labels were visually readable at 393 px; select-fit regression remains unrun and a 357 px width was not inspected |
| Controls/content overflow below 620 px | Mobile shell/drive area no longer enforce a 620/390 px minimum; short-height route content is compacted | Manual 589×357 preview had no document scrolling and panels/controls fit; 357×589 and 357×540 remain uninspected and automated checks are unrun |
| Scenario selection zoom/clips route panel | Mobile selects use 16 px text; regression checks scale and bounds | Code change present; zoom behavior was not observed/verified; browser-specific/iOS behavior remains unverified |
| 98% progress with 408 m remaining | Added a deterministic test asserting 408 m on a 4.2 km route displays 90%, not 98% | Test authored, not run; no new state/artifact evidence |
| E2E failure: geometry resource cleanup | Assertion now compares repeated counts for each scenario instead of expecting different scenarios to allocate identical geometry | Source-based correction; CI result pending |
| E2E failure: two-minute metrics | Test timeout increased to allow the 120 simulated seconds plus runner overhead | Source-based correction; CI result pending |
| E2E failure: viewport screenshot capture | Capture is viewport-sized with an explicit screenshot/test timeout | Screenshot timeout observed in CI; correction not yet verified |

## Additional manual visual observations
- The latest preview publish succeeded for the current source; that is not a runtime/test pass. Manual checks at 1280×800 showed Navigation framing clear and the Night beam balanced after spotlight intensity was reduced to 900; lane markings and crosswalk remained readable.
- At S10 arrival, the raised amber beacon cleared the windshield, but the cyan stem still intersected the vehicle body. The same inspection showed a roadside “40” sign while the UI said `LIMIT UNKNOWN`, and the clock continued with Pause / RUNNING S10 after arrival. These findings are visual only and need triage; no source change for them is claimed.

## Remaining gates
1. Obtain the exact original F01–F14 text from the user. Do not declare any F-ID resolved before mapping its actual description.
2. Run and inspect CI for pushed commit `d9cfb5f` when checks become available. Read full logs for every failure; do not weaken or remove assertions.
3. Verify lint, strict typecheck, unit tests, Playwright Chromium/WebGL, production build and locked `npm ci` on pushed commit `d9cfb5f`.
4. Foreground previews were checked at 1280×800, 393×852, 852×393 and 589×357. Navigation framing/headlight appearance were inspected at 1280×800 only; capture and visually inspect screenshots at exactly 1280×720, 1024×600 and 1920×1080, and review actual screenshot/performance JSON artifacts.
5. Reconcile the progress/distance display against current state/test evidence; the new near-end test remains unrun.
6. Pushed remediation commit `d9cfb5f` is recorded; add its CI run and artifact evidence when available. Keep Phase 01 unaccepted until all evidence is complete.

## Scope
React, Zustand, Three.js and ten deterministic synthetic scenarios remain. No real traffic, GPS, geographic routing, hardware, firmware, vehicle control, backend or Phase 02 work was added.
