# Phase 01 Completion Review

## Status: NOT COMPLETE

This is an interim evidence record, not an acceptance report. Phase 01 remains open until original F01–F14 descriptions are supplied and mapped, the pushed remediation changes pass CI, and required visual/performance evidence is produced and reviewed.

## Current verification
- Latest pushed commit: `d9cfb5f` (`Apply Phase 01 responsive remediation`). No checks had reported for this commit when queried.
- Latest completed GitHub Actions run is `46573931259`, job `142391581004`, on prior commit `b0e2038`: **failed** on Playwright E2E.
- Passed on that commit: `npm ci`, Chromium/software-WebGL setup, lint, typecheck and unit tests.
- Failed: three E2E tests (route anchoring/resource cleanup, two-minute renderer metrics, viewport screenshot capture). The accessible log excerpt reports `Test timeout of 30000ms exceeded` during `page.screenshot` at `tests/e2e/dashboard.spec.ts:243`; detailed assertions for the other failures were not available in the returned excerpt.
- Production build: **skipped** after E2E failure.
- Evidence upload: succeeded as artifact `phase-01-browser-evidence` (`15452281746`), but screenshot/performance contents have not been reviewed. No claim is made that required screenshots were saved and visually accepted.
- Lockfile: committed in `fae6efb`; `npm ci` passed in the latest run. The initial bootstrap condition was skipped in run `46573931259`.
- The current new mobile E2E regressions and 408 m / 90% unit test have not run.

## Finding IDs and observable defects
- Exact descriptions for F01–F14 remain unavailable after repository/history and reachable public GitHub source checks. Issues/PRs are empty; Discussions/Wiki are unavailable; code search requires sign-in. The user message contains only the unfilled placeholder. No F-ID is marked resolved, and the unrelated R-01–R-14 register was not substituted.
- Manual Day/S08 previews at 393×852, 852×393 and 589×357 visually showed the warning/GPS content contained, maneuver text wrapped, panels separated and controls fitting; the 589×357 view had no page scrolling. Select zoom behavior was not verified. These are not automated test results. Exact 357×589 and 357×540 sizes remain unavailable.
- Navigation framing at 1280×800 was clear. After reducing Night spotlight intensity to 900, the headlight beam appeared balanced and lane markings/crosswalk stayed readable. Exact 1280×720, 1024×600 and 1920×1080 sizes are unavailable in the shared browser; no requested-size screenshot is saved/reviewed.
- S10 arrival visual checks showed the amber beacon clears the windshield but the cyan stem crosses the car body; a roadside “40” sign appeared while the interface said `LIMIT UNKNOWN`; and the clock continued with Pause / RUNNING S10 after arrival. These observations are not test-verified and need triage.
- The earlier 98% / 408 m report conflicts with the S01 4.2 km route invariant: 408 m remaining is about 90% complete. A deterministic test was added to enforce this but has not run.

## Acceptance checklist
- [ ] Exact F01–F14 descriptions obtained and individually mapped to code/test/evidence.
- [ ] All ten deterministic scenarios pass regression tests on the current source.
- [ ] Lint, strict typecheck, unit tests, Chromium/WebGL E2E, production build and `npm ci` pass on the current source.
- [ ] Screenshots at 1280×720, 1024×600 and 1920×1080 are captured and visually reviewed, including Navigation camera and headlights.
- [ ] Two-minute simulated performance JSON is produced and reviewed with runner/browser/renderer context; no unsupported device FPS claim is made.
- [ ] Mobile warning, maneuver, short-height and scenario-select zoom regressions pass in browser checks.
- [ ] CI run and uploaded evidence for pushed commit `d9cfb5f` are recorded.
- [ ] Phase 02 and real-data/hardware integrations remain out of scope.

Until every gate has evidence, do not mark T01-01–T01-04 complete or accept Phase 01.
