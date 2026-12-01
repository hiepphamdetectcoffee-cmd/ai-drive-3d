# AI Drive 3D

Browser-first automotive navigation and 3D driving-visualization prototype. The Toyota Veloz Cross 2026 is a visual reference only; no vehicle or head-unit compatibility is assumed. Current focus: Phase 01 synthetic simulation; Phase 02 has not started.

## Scope and safety
- A standalone React/TypeScript browser app with an actual Three.js/WebGL scene and deterministic simulated scenarios.
- All vehicle, route, traffic, sign, speed-limit and assistant data is synthetic and labeled **SIMULATION**. It is not road-safety advice or a real-time traffic source.
- No paid API, backend, physical GPS/camera/ESP32, firmware, CAN/ECU, Android Auto or vehicle control.
- Real Hanoi map data and MapLibre are out of scope until a later phase is explicitly authorized.

## Start and verify
```sh
npm ci
npm run dev
npm run lint
npm run typecheck
npm run test
npx playwright install chromium
npm run test:e2e
npm run build
```

E2E screenshots are written to `docs/evidence/` when tests run. GitHub Actions runs install, lint, typecheck, unit tests, Playwright E2E and production build; see `.github/workflows/ci.yml`.

## Dependency note
Direct dependency versions are pinned in `package.json`, and the committed `package-lock.json` was added in commit `fae6efb`. GitHub Actions run `46628975750` (branch `fix/phase01-e2e-ci`, commit `8696596`) passed every gate: `npm ci`, lint, typecheck, unit tests, Playwright E2E and production build. Use `npm ci` for reproducible installs.

## Project guide
- [`AGENTS.md`](AGENTS.md)
- [`docs/IMPLEMENTATION_STATUS.md`](docs/IMPLEMENTATION_STATUS.md)
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)
- [`docs/specs/PHASE-01-PROTOTYPE.md`](docs/specs/PHASE-01-PROTOTYPE.md)
- [`docs/specs/UI-DESIGN-SYSTEM.md`](docs/specs/UI-DESIGN-SYSTEM.md)
- [`docs/NEXT_TASKS.md`](docs/NEXT_TASKS.md)
- [`docs/reviews/PHASE-00-REMEDIATION.md`](docs/reviews/PHASE-00-REMEDIATION.md)
- [`docs/reviews/PHASE-01-COMPLETION.md`](docs/reviews/PHASE-01-COMPLETION.md)

Use Node.js 22 LTS and npm. Do not treat the synthetic scene or warnings as real geographic information.
