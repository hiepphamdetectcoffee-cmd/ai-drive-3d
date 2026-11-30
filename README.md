# AI Drive 3D

Browser-first automotive navigation and 3D driving-visualization prototype for Hanoi, Vietnam. The Toyota Veloz Cross 2026 is a visual reference only; no vehicle/head-unit compatibility is assumed. **Current work: Phase 00 remediation and authorized Phase 01 implementation.**

## Scope and safety
- Phase 01 is a standalone React/TypeScript browser app with an actual Three.js/WebGL scene and deterministic simulated scenarios.
- All vehicle, route, traffic, sign, speed-limit and assistant data is synthetic and labeled **SIMULATION**. It is not a road-safety or real-time traffic source.
- No paid API, backend, physical GPS/camera/ESP32, firmware, CAN/ECU, Android Auto or vehicle control.
- Phase 02 (real Hanoi map data/MapLibre) is out of scope until separately requested.

## Start and verify
```sh
npm install
npm run dev
npm run lint
npm run typecheck
npm run test
npx playwright install chromium
npm run test:e2e
npm run build
```

E2E screenshots are written to `docs/evidence/` when tests run. CI runs install, lint, typecheck, unit tests, Playwright E2E and production build; see `.github/workflows/ci.yml`.

## Project guide
- [`AGENTS.md`](AGENTS.md)
- [`docs/IMPLEMENTATION_STATUS.md`](docs/IMPLEMENTATION_STATUS.md)
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)
- [`docs/specs/PHASE-01-PROTOTYPE.md`](docs/specs/PHASE-01-PROTOTYPE.md)
- [`docs/specs/UI-DESIGN-SYSTEM.md`](docs/specs/UI-DESIGN-SYSTEM.md)
- [`docs/NEXT_TASKS.md`](docs/NEXT_TASKS.md)
- [`docs/reviews/PHASE-00-REMEDIATION.md`](docs/reviews/PHASE-00-REMEDIATION.md)
- [`docs/reviews/PHASE-01-COMPLETION.md`](docs/reviews/PHASE-01-COMPLETION.md)

Use Node.js 22 LTS and npm. Exact dependency versions and actual verification results are recorded in the manifest and CI; do not treat the synthetic scene or warnings as real geographic information.
