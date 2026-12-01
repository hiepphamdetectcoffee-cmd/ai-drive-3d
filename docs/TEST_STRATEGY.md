# Test and Verification Strategy

Phase 01 has a React/TypeScript application and executable quality gates. Exact commands are declared in `package.json`; CI is `.github/workflows/ci.yml`. Never report a pass without current command output or GitHub check evidence.

## Required commands
- `npm install` — dependency installation for local development; direct dependency versions are exact-pinned.
- `npm run dev` — local Vite development server.
- `npm run lint` — ESLint.
- `npm run typecheck` — strict TypeScript checks for app and tooling.
- `npm run test` — Vitest unit tests.
- `npm run test:e2e` — Playwright Chromium end-to-end suite; first install the browser with `npx playwright install chromium`.
- `npm run build` — production Vite build.

The repository currently has no committed `package-lock.json`. The updated workflow attempts to bootstrap and commit one on the first push to `main`, then dispatch a locked CI run. This workflow behavior and token/branch-protection permissions are unverified; do not claim reproducible installs until a generated lockfile is committed and `npm ci` passes.

## Unit-test seams
Test exported pure simulation operations and public Zustand-store actions, not Three.js internals.
- Simulation clock: start/pause/resume/reset, deterministic elapsed time and playback-rate behavior.
- All S01–S10 scenario fixtures reproduce identical outputs for identical fixed deltas.
- Vehicle position and heading update; turns change heading smoothly.
- Navigation transitions and route progress; route deviation and arrival states.
- Warning severity ordering and deduplication; speed-limit transition and overspeed.
- GPS loss state never claims a fresh position.
- Switching Driving/Navigation/Overview/Day/Night/Fullscreen preserves clock, pose, speed, route progress and active warnings.
- Traffic objects have stable identities and scenario-specific behavior (lead vehicle slows, motorcycle moves alongside, signal/sign state).

## Playwright E2E
- App startup and key dashboard facts include explicit simulation provenance.
- Scenario selection and start/pause/resume/reset/rate controls change state.
- Three.js reports a ready renderer and the canvas exposes a state-driven vehicle transform/time that changes during playback; a canvas-only check is insufficient.
- Driving/Navigation/Overview and day/night changes update presentation while preserving paused simulation state.
- Warning display and assistant disconnected/demo state remain explicit.
- Test fullscreen state without requiring browser permission; browser fullscreen remains best-effort.
- At 1280×720, 1024×600 and 1920×1080, assert essential elements fit and capture screenshots. Visual review of actual screenshots is a separate recorded check.
- Collect browser console and page errors and fail on unexpected errors.

## GitHub Actions quality gates
On pushes and pull requests: install dependencies, lint, typecheck, unit tests, install/run Chromium Playwright E2E, production build; upload Playwright reports and viewport screenshots even on test failure where possible. Node and direct dependency versions are pinned. Until the npm lockfile is committed, transitive dependency resolution is not fully reproducible. CI software-WebGL proves functional renderer startup only; it is not an FPS benchmark.

## Performance and visual claims
60 FPS desktop and 30 FPS lower-power are targets, not results. Measure only with named device/browser, scene load, warm/cold cache, duration and frame-time method. Screenshots establish only visual state at the captured viewport and do not prove performance, geographic accuracy, road safety or live data.

## Verification record
Phase 00 documentation-only checks and Phase 01 command/CI evidence are recorded in `docs/IMPLEMENTATION_STATUS.md` and `docs/reviews/PHASE-01-COMPLETION.md`. For Phase 01, record exact CI results, commit SHA, environment and actual screenshot review. If a command/check cannot run, record the exact blocker and leave that acceptance item unresolved.
