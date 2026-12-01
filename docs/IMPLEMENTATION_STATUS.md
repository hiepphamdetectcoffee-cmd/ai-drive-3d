# Implementation Status

## Overall
- **Phase 00:** research baseline and documentation remediation remain recorded in `docs/reviews/PHASE-00-REMEDIATION.md`.
- **Phase 01:** implementation changes and remediation are in progress; acceptance is **not complete** pending exact F01–F14 descriptions, CI evidence, generated screenshots/performance data and resolution/review of the known visual issues.
- **Phase 02:** not started and out of scope.
- **Repository:** public GitHub repository on `main`; current work is uncommitted until the requested commit/push is completed.

## Current tasks
- **T00-02:** implementation requirements are documented; final CI-backed verification is still pending.
- **T01-01–T01-04:** renderer, deterministic simulation, warning lifecycle, regression tests and CI updates are present in the working tree; all authored automated checks remain unverified until CI completes.

## Verification record
- The current source passed FreeMilk's preview build after the latest code edits.
- Browser inspection of that preview confirmed the WebGL scene, the idle 0 km/h state, route-panel readability at 393 px, and corrected traffic follow/camera reset behavior. The inspector's desktop frame was 1280×800; interactive phone states were observed at 357×589.
- The phone inspection still found a Night warning strip occluded by the route panel, Day warning/maneuver overlap, viewport overflow below 620 px height, and browser auto-zoom after scenario selection. These remain open.
- An earlier browser report flagged progress/remaining-distance disagreement near route end; the domain formula appears consistent by inspection, so reconcile with fresh automated evidence before accepting.
- Existing CI failure on `bd037e65b675ae246e1eac195a781c8185eafdea` was traced to Playwright 1.50.1 attempting browser dependencies for unsupported ubuntu26.04. The workflow runner and Playwright version are now pinned, but the updated workflow has not run.
- No current lint, typecheck, unit, E2E, production-build or performance result is available. The current CI E2E run must produce and upload viewport screenshots and performance JSON before those checks can be marked passed.
- The workflow attempts to create and commit `package-lock.json` on the first push to `main`; that bootstrap, permissions and subsequent locked CI run are unverified.
- Repository search and GitHub PR listing found no descriptions for F01–F14; `R-01` through `R-14` in `docs/KNOWN_ISSUES.md` are unrelated and were not substituted.

## Current blockers and limitations
- Exact F01–F14 descriptions are unavailable in the reachable repository/history and are required to map individual findings without guessing.
- Required 1280×720, 1024×600 and 1920×1080 E2E screenshots and measured performance JSON have not yet been generated or visually reviewed.
- Latest visual changes (headlight intensity, Navigation framing, destination-marker distance and maneuver arrival distance) need one more visual check after the latest preview publish.
- Synthetic roads, routes, signs, warnings, vehicle behavior and assistant text are not geographic or safety data. No live traffic, external APIs, hardware, firmware, vehicle control or Phase 02 work is included.
- Physical-device performance and browser/device compatibility have not been benchmarked.
