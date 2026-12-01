# Phase 01 Handoff

## Current state
- Repository: `https://github.com/hiepphamdetectcoffee-cmd/ai-drive-3d`
- Branch: `main`
- Latest project commit: `da64873` (`Remediate Phase 01 simulation and scene`), pushed on 2026-12-01.
- Working tree was clean before this handoff file was added.
- GitHub Actions check `Lint, typecheck, unit, browser E2E and build` is still running for `da64873` (job `142389491381`). No result should be assumed until it finishes.
- Phase 01 remains **in progress / not accepted**.

## Scope and constraints
Keep the existing React, Zustand, Three.js architecture and all ten deterministic synthetic scenarios. Work only on Phase 01 remediation and verification. Do not introduce live traffic, geographic routing, GPS, hardware, firmware, backend, vehicle control or Phase 02 work. Do not weaken tests or claim an acceptance finding is resolved without evidence.

## Work in `da64873`
- Added route geometry and movement, traffic motion, warning lifecycle, arrival invariants and expanded simulation/store tests.
- Added bounded recycled road chunks, route sampling, ribbon geometry and deduplicated Three.js resource disposal with tests.
- Updated the dashboard, scene rendering, camera behavior, warning presentation and responsive styling.
- Expanded Playwright coverage for scenarios, renderer behavior, viewport screenshots and simulated-time performance metrics.
- Updated CI runner/dependency pins and evidence artifact upload; added an initial lockfile bootstrap path that is not yet verified.
- Added interim remediation and completion reviews. They correctly leave acceptance unresolved.

## Open blockers
1. The exact original descriptions for findings **F01–F14** are not available in the repository/history reachable here. Obtain them before mapping individual findings. Do not substitute `R-01`–`R-14` from `docs/KNOWN_ISSUES.md`; that is a separate register.
2. Mobile visual defects remain: Night warning text is occluded by the route panel; Day warning and maneuver panels overlap; short viewports scroll/cut off demo controls; selecting a scenario triggers browser zoom and clips the route panel.
3. The latest headlight and Navigation camera changes have not had a fresh desktop visual check. An earlier inspection also reported a possible progress/remaining-distance mismatch near route end; reconcile it with fresh state/test evidence.
4. No current CI gate has been confirmed passing. The current run must produce and review screenshots at 1280×720, 1024×600 and 1920×1080 and the performance JSON before recording those as evidence.
5. Verify the workflow's first-push lockfile bootstrap, token permissions, branch-protection compatibility and the subsequent `npm ci` run. The bootstrap may create an additional automated commit on `main`.

## Evidence already available
- The latest FreeMilk preview build succeeded before `da64873` was pushed; this is a build result, not proof that the page or all tests pass.
- Earlier manual review was partial: desktop at 1280×800 and phone at 393 px / 357×589. It confirmed the scene and some simulation behavior, but also found the mobile issues above. It does not satisfy the required three desktop screenshot checks.
- CI for baseline `bd037e65b675ae246e1eac195a781c8185eafdea` failed at Playwright browser installation because Playwright 1.50.1 attempted unsupported Ubuntu 26.04 dependencies. The updated runner/version have not yet been validated by the current run.

## Recommended continuation
1. Check the existing GitHub Actions run for `da64873` once it finishes; inspect logs for actual failures and fix their causes without weakening assertions.
2. Obtain the exact F01–F14 text, map every finding to a code change and regression test, and preserve unresolved findings as unresolved.
3. Fix the known mobile issues, add/adjust regression checks, then publish and visually recheck the latest preview at the required sizes, including desktop camera/headlights.
4. Review CI screenshots and performance JSON; reconcile the progress report; validate lockfile bootstrap and locked installation.
5. Update implementation/task/review documents with the actual CI run, artifacts and final commit SHA. Mark Phase 01 complete only when every acceptance gate is backed by evidence.

## Relevant documents
- `docs/reviews/PHASE-01-REMEDIATION.md`
- `docs/reviews/PHASE-01-COMPLETION.md`
- `docs/IMPLEMENTATION_STATUS.md`
- `docs/NEXT_TASKS.md`
