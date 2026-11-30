# Test and Verification Strategy

Status: strategy only. No application or test runner is present yet; no command below is claimed to run.

## Verification principles
- Define acceptance criteria before implementation and test public behavior at the highest stable seam.
- Write a failing test for each new deterministic behavior before production implementation; verify that it fails for the intended reason, then implement minimally and verify green.
- Use fixed clocks, seeded simulator noise and deterministic fixtures. Avoid network dependencies in unit tests.
- For bugs, first create a reproducible red-capable loop, minimize the case, state a falsifiable root-cause hypothesis, and add a regression test.
- Record exact command, environment, result, and any unavailable checks. A screenshot is evidence of appearance at a viewport, not proof of behavior/performance.

## Proposed test layers
### Domain unit tests (Vitest; later)
- Telemetry schema/range/timestamp validation; stale/lost state; duplicate/out-of-order policy.
- Geographic distance and heading calculations, smoothing and deterministic interpolation.
- Map-match acceptance/rejection fixtures, route progress, off-route and arrival thresholds.
- Navigation state transition legality, reroute behavior, speed-limit unknown state.
- Traffic eligibility for route segment, heading/direction, parallel roads, time windows, vehicle type, accuracy/confidence/freshness, duplicate/cooldown/priority.
- Simulator controls, route playback, speed changes, noise seed, signal loss, deviation and simulated warnings.

### UI/component tests (React Testing Library; later)
- Source/simulated/stale data is visible and never mislabeled as live.
- Dashboard speed, unknown limit, maneuver, destination, assistant state and warning provenance.
- Theme/mode/fullscreen interactions, empty/error states, keyboard/touch affordances and status announcements.

### Integration tests (later)
- Telemetry adapter validation/reconnect/replay and navigation provider contract with deterministic fakes.
- Verify routing instructions and distances are provider/domain outputs, not LLM-generated text.
- Test tile/style loading only against a controlled fixture or local service; check attribution and failures.
- Test any backend authentication, rate limits, message bounds, revocation and privacy retention before remote telemetry is enabled.

### E2E (Playwright; later)
- Dashboard rendering; simulated drive start/pause/resume/stop; destination mock/search; navigation preview/stop; map mode/day-night/fullscreen; warning provenance; responsive layouts.
- Capture repeatable screenshots at 1280×720, 1024×600 and 1920×1080. Record browser/OS/device scale. Compare intentional layout behavior, not proprietary competitor screenshots.
- Do not access paid/public provider APIs in deterministic E2E runs.

### Future Python/backend tests (only if service is approved)
- Pytest for FastAPI/provider adapters, schema validation, WebSocket reconnect/authorization and deterministic routing/traffic integration. Container/service checks need local controlled data fixtures. No backend tests apply to Phase 01 static browser prototype.

## Performance verification
- 60 FPS desktop and 30 FPS lower-performance targets are goals, not established results.
- Define named hardware/browser, map/tile style, route/object count, duration, warm/cold cache, instrumentation and frame-time distribution before benchmarking.
- Measure map load, frame time, GPU/memory and resource disposal; exercise context loss where feasible. Do not claim target met from a visual inspection alone.

## Proposed commands after scaffolding
Candidate names: `npm run lint`, `npm run typecheck`, `npm test`, `npm run test:e2e`, `npm run build`; development: `npm run dev`. These are placeholders until matching scripts are actually committed. Backend commands (e.g. `pytest`) apply only if a Python service exists. CI should run the same declared commands on pinned dependencies and report failures without hiding them.

## Phase 00 verification performed
Manual document cross-check only. No code, static analysis, unit/integration/E2E run, screenshot, performance measurement, or build was possible because the repository has no app scaffold/tool manifests. This is explicitly not a passing software test result.
