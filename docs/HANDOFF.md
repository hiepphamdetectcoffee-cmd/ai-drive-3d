# Phase 01 Handoff

## Current state
- Repository: `https://github.com/hiepphamdetectcoffee-cmd/ai-drive-3d`
- Shared branch/remote: `main` / `origin`; latest remediation commit `d9cfb5f` (`Apply Phase 01 responsive remediation`) is pushed to `main`.
- The remediation source and handoff updates are committed. Phase 01 remains **in progress / not accepted**.
- Keep React, Zustand, Three.js and all ten deterministic synthetic scenarios. No live traffic, geographic mapping, GPS, backend, hardware, firmware, vehicle control or Phase 02 work.

## CI evidence
- The latest completed GitHub Actions run is `46573931259`, job `142391581004`, head `b0e2038`, conclusion **failure** (4m 29s job; 4m 33s run).
- After pushing `d9cfb5f`, the GitHub checks query reported no checks yet; the remediation commit has no fresh CI result recorded.
- `npm ci`, Chromium/software-WebGL setup, lint, typecheck and unit tests passed. The Playwright E2E step failed; production build was skipped.
- Three E2E tests failed: route anchoring/resource cleanup, two-minute renderer metrics, and viewport screenshot capture. The accessible log excerpt reports `Test timeout of 30000ms exceeded` during `page.screenshot` at `tests/e2e/dashboard.spec.ts:243`. The exact assertion output for the other two failures was not available in the returned log excerpt; do not represent their cause as verified.
- The upload step succeeded for artifact `15452281746` (`phase-01-browser-evidence`, 73,425,813 bytes). Its contents/screenshots/performance JSON have not been downloaded or visually reviewed. Artifact expires 2026-12-15.
- Lockfile `package-lock.json` was created in commit `fae6efb`; run `46573931259` skipped the bootstrap step and verified the locked `npm ci` path. The first-push bootstrap/permissions path was not revalidated by this run.

## Changes in pushed remediation commit (not yet CI-verified)
- Mobile warning presentation is moved into the route information card. Short-height mobile layout removes the forced 620 px minimum, keeps the document from scrolling, and uses 16 px selects to prevent browser auto-zoom.
- Foreground Day/S08 preview checks passed visually at 393×852 and 852×393: GPS status and warning content are contained, maneuver text wraps within its card, maneuver and controls are separated, and demo controls fit. A later 589×357 check also passed visually for panel/control fit, GPS text and route warning visibility, with no page scrolling. Select zoom behavior was not verified; the browser could not inspect 357×589 or 357×540. These are manual preview observations, not Playwright results.
- Playwright regressions cover Night/Day warning placement, mode-control/maneuver separation, 357×589 and 357×540 fit, document overflow, 16 px scale safeguards, and measured fit of all scenario option labels. E2E resource-count comparison compares repeated runs of the same scenario.
- Performance and screenshot tests have explicit longer limits; screenshots capture the actual viewport dimensions.
- A deterministic near-end unit case checks that 408 m remaining corresponds to 90% displayed progress on the 4.2 km S01 route, not 98%.
- README and verification documents reflect the committed lockfile and actual latest CI result.
- Latest preview publication succeeded for the current source, but this was a publish/build result only; it does not verify tests or runtime behavior.

## Finding IDs and acceptance blockers
1. The original text for **F01–F14** was not found in the repository or reachable history. Public GitHub Issues, PRs/reviews, commit messages, project/wiki/discussion pages and web search were checked; Issues and PRs are empty, Discussions/Wiki are unavailable, and GitHub code search requires sign-in. The request contains only the unfilled placeholder. `R-01`–`R-14` in `docs/KNOWN_ISSUES.md` are a separate register and were not substituted. No F-ID resolution is claimed; obtain the original text from the user.
2. The pushed remediation commit `d9cfb5f` has no fresh CI results. No new `npm ci`, lint, typecheck, unit, E2E/WebGL or production-build result exists for this commit.
3. The latest committed-source E2E run failed and the production build did not run. Artifact upload succeeded but its screenshots and performance data have not been inspected.
4. The shared inspector could not provide the requested exact desktop sizes: its desktop preset is 1280×800, with phone presets including 393×852 and 852×393; a later 589×357 view was also available. Navigation framing at 1280×800 was clear, and after the Night spotlight intensity change to 900 the headlights appeared balanced while lane markings and the crosswalk remained readable. Exact 1280×720, 1024×600 and 1920×1080 screenshots remain unavailable; no screenshot files at those target sizes have been saved or reviewed.
5. The S10 arrival preview showed the raised amber beacon clearing the windshield, but its cyan stem still intersects the car body. The same visual inspection showed a roadside “40” sign while the UI says `LIMIT UNKNOWN`, and the clock continues with Pause / RUNNING S10 after arrival. These are manual visual observations, not test-verified; decide whether to remediate them within Phase 01 scope.
6. Do not mark Phase 01 accepted until original findings are mapped, all required tests/builds pass, required screenshots/performance evidence are reviewed and the blockers are resolved.

## Relevant documents
- `docs/reviews/PHASE-01-REMEDIATION.md`
- `docs/reviews/PHASE-01-COMPLETION.md`
- `docs/IMPLEMENTATION_STATUS.md`
- `docs/NEXT_TASKS.md`
- `docs/TEST_STRATEGY.md`
