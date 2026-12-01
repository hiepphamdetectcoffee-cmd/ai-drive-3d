# AI Drive 3D

Browser-first automotive navigation and 3D driving-visualization prototype. The Toyota Veloz Cross 2026 is a visual reference only; no vehicle or head-unit compatibility is assumed. Phase 01 (synthetic 3D simulation) and Phase 02 (real Hà Nội map with simulated GPS playback) are implemented; see `docs/IMPLEMENTATION_STATUS.md` for verification status.

## Scope and safety
- A standalone React/TypeScript browser app with an actual Three.js/WebGL scene and deterministic simulated scenarios.
- All vehicle, route, traffic, sign, speed-limit and assistant data is synthetic and labeled **SIMULATION**. It is not road-safety advice or a real-time traffic source.
- No paid API, backend, physical GPS/camera/ESP32, firmware, CAN/ECU, Android Auto or vehicle control.
- Phase 02 adds scenario **H01**: a MapLibre map of central Hà Nội from a self-hosted OpenStreetMap extract (`public/maps/`, © OpenStreetMap contributors, ODbL) with a Three.js vehicle driven by simulated 1 Hz GPS fixes along real OSM road geometry. The vehicle, GPS fixes and timing are simulated; no routing, live traffic or real GPS is connected. The app makes no third-party network requests.
- Map of all of Vietnam (incl. Hoàng Sa and Trường Sa, ~0.9 GB, not in git): run `npm run map:fetch` to download and verify it; without it the app uses the small committed Hoàn Kiếm sample. Island place names come from OpenStreetMap and need review before any public release (`docs/KNOWN_ISSUES.md` R-17).
- Notices: map data and fonts in `public/maps/NOTICE.md`; bundled software in `public/THIRD_PARTY_NOTICES.txt` (regenerate with `node scripts/generate-third-party-notices.mjs` after dependency changes).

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
