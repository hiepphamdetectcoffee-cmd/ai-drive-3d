# Implementation Status

## Overall
- **Phase 00:** research baseline and documentation remediation remain recorded in `docs/reviews/PHASE-00-REMEDIATION.md`.
- **Phase 01:** implementation and remediation remain in progress; acceptance is **not complete**.
- **Phase 02:** not started and out of scope.
- **Latest shared source:** `main` at `d9cfb5f` (`Apply Phase 01 responsive remediation`), pushed to `origin`.

## Remediation in pushed commit
- Moved active warnings into the route panel and added responsive behavior for mobile warning placement, short viewports, and 16 px scenario controls intended to prevent mobile browser zoom.
- Manual foreground Day/S08 checks visually passed at 852×393 and 393×852: GPS status and warning fit their cards, maneuver text wraps, maneuver and controls are separated, and the compact landscape demo row fits. A later 589×357 check also showed the panels/controls fitting, GPS text and route warning visible, and no page scrolling. Select zoom was not verified. The inspector could not provide 357×589 or 357×540, and the requested exact desktop sizes remain unavailable. These are visual observations, not automated test results.
- Added Playwright checks for mobile warning placement, mode-control/maneuver separation, 357×589 and 357×540 viewport fit, document scrolling, all option labels fitting their select, and zoom safeguards.
- Corrected the geometry-resource regression to compare repeat counts within each scenario; extended the performance/screenshot test timeouts without reducing assertions.
- Added a deterministic near-end unit case: on the 4.2 km S01 route, 408 m remaining corresponds to 90% complete, not 98%.
- Latest preview publication succeeded for this source; this is not evidence that tests or runtime behavior pass. Commit `d9cfb5f` is pushed, but no CI checks had reported for it when queried.

## Latest completed GitHub Actions verification
- Run `46573931259`, job `142391581004`, commit `b0e2038c7c881fc6facd548958f8b7a0620fa4ee`: **failed**. No checks had reported yet for pushed commit `d9cfb5f` when queried.
- Passed: locked `npm ci`, Chromium/software-WebGL setup, lint, typecheck and unit tests.
- Failed: Playwright E2E. Three tests failed: route anchoring/resource cleanup, two-minute renderer metrics and target-viewport screenshot capture. The accessible log excerpt gives the screenshot failure as `Test timeout of 30000ms exceeded` at `tests/e2e/dashboard.spec.ts:243`; detailed assertion messages for the other two failures were not available in the returned excerpt.
- Production build: **skipped** after the E2E failure.
- Artifact upload: succeeded for `phase-01-browser-evidence` (artifact `15452281746`, 73,425,813 bytes). Its screenshots and performance JSON have not been reviewed; the artifact is access-gated and expires 2026-12-15.
- `package-lock.json` exists, was generated in `fae6efb`, and `npm ci` passed on the latest CI run. The lockfile bootstrap step was skipped in run `46573931259`; that run does not reverify its token/branch-protection behavior.

## Finding IDs and blockers
- Exact original descriptions for **F01–F14** remain unavailable. Local project/history search and reachable public GitHub issues, PRs/reviews, commit messages and other public pages found no source; code search is sign-in gated. The user supplied only the placeholder. `R-01`–`R-14` are separate and were not substituted. No finding ID is claimed resolved.
- Pushed commit `d9cfb5f` has no `npm ci`, lint, typecheck, unit, Playwright/WebGL, build or artifact result yet.
- Latest manual preview checks include 589×357 Day/S08, 852×393 and 393×852 Day/S08. At 1280×800 Night/Navigation, framing was clear and the 900-intensity headlights appeared balanced; lane markings and crosswalk remained readable. Exact 1280×720, 1024×600 and 1920×1080 screenshots/review remain required and unavailable. No screenshot files at those requested sizes have been saved or reviewed.
- S10 arrival visual observations remain open for triage: the amber beacon clears the windshield but its cyan stem intersects the car body; a roadside “40” sign appeared while the UI stated `LIMIT UNKNOWN`; and the clock continued with Pause / RUNNING S10 after arrival. These are not CI-verified.
- Do not accept Phase 01 until F01–F14 are mapped to their original text and every acceptance gate has evidence. No real traffic, geospatial mapping, GPS, backend, hardware, firmware, vehicle control or Phase 02 work is included.
