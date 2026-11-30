# Test and Verification Strategy

Phase 01 has a runnable React/TypeScript application and executable quality gates. Exact commands are declared in `package.json`; CI is `.github/workflows/ci.yml`. Never report a pass without current command output or GitHub check evidence.

## Required commands
- `npm install` — dependency installation for local development. Commit the generated lockfile; CI uses `npm ci` for reproducibility.
- `npm run dev` — local Vite development server.
- `npm run lint` — ESLint.
- `npm run typecheck` — strict TypeScript checks for app and tooling.
- `npm run test` — Vitest unit tests.
- `npm run test:e2e` — Playwright Chromium end-to-end suite; first install browser with `npx playwright install chromium`.
- `npm run build` — production Vite build.

## Unit-test seams
Test exported pure simulation operations and public Zustand-store actions, not Three.js internals.
- Simulation clock: start/pause/resume/reset, monotonic deterministic elapsed time, playback-rate behavior.
- All S01–S10 scenario fixtures reproduce identical outputs for identical fixed deltas.
- Vehicle position and heading update; turn interpolation crosses angle wrap correctly.
- Navigation transitions and route progress; route deviation and arrival states.
- Warning severity ordering and deduplication; speed-limit transition and overspeed.
- GPS loss state never claims a fresh position.
- Switching Driving/Navigation/Overview/Day/Night/Fullscreen preserves clock, pose, speed, route progress and active warnings.
- Traffic objects have stable identities and scenario-specific behaviors (lead vehicle slow, motorcycle alongside, signal/sign state).

## Playwright E2E
- App starts and key dashboard facts are rendered with explicit simulation provenance.
- Scenario selection and start/pause/resume/reset/rate controls change state.
- Three.js renderer reports ready; a real WebGL context/renderer has initialized; a known scene object transform/time changes during playback. Checking only for a `canvas` element is not sufficient.
- Driving/Navigation/Overview and day/night changes update presentation while preserving simulation state.
- Warning display and assistant disconnected/demo state remain explicit.
- Fullscreen is tested where browser permission is supported; unsupported environments are handled without false failure.
- At 1280×720, 1024×600 and 1920×1080, test essential elements within viewport and capture screenshots. Inspect actual images for clipping, readability, scene composition, vehicle visibility, camera framing, theme consistency and visual clutter.
- Collect browser console/page errors and fail on unexpected errors.

## GitHub Actions quality gates
On pushes and pull requests: install dependencies, lint, typecheck, unit tests, install/run Chromium Playwright E2E, production build; upload Playwright report and viewport screenshots as artifacts even on test failure where possible. Use pinned Node runtime and dependency lock for reproducibility. CI software-WebGL proves functional renderer startup only; it is not an FPS benchmark.

## Performance and visual claims
60 FPS desktop and 30 FPS lower-power are targets, not results. Measure only with named device/browser, scene load, warm/cold cache, duration and frame-time method. Screenshots establish only visual state at the captured viewport and do not prove performance, geographic accuracy, road safety or live data.

## Phase 00 verification record
Documentation-only checks are recorded in `docs/IMPLEMENTATION_STATUS.md`. For Phase 01, update that record with exact local/CI command results, commit SHA and environment. If an environment cannot run a check, record the exact blocker and leave that acceptance item unresolved.