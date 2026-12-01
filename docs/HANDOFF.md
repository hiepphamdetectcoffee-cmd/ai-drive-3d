# Phase 01 Handoff

## Current state
- Repository: `https://github.com/hiepphamdetectcoffee-cmd/ai-drive-3d`
- `main` at `008946c` (last `main` CI run `46601239443`: failed, 3 E2E failures).
- Branch `fix/phase01-e2e-ci` at `8696596` fixes those failures. CI run `46628975750` on it: **all gates passed** (lint, typecheck, 30 unit tests, 9/9 E2E with no retries, production build, artifact upload). Not merged to `main` yet.
- Phase 01 remains **in progress / not accepted**. Keep React, Zustand, Three.js and all ten deterministic synthetic scenarios. No live traffic, geographic mapping, GPS, backend, hardware, firmware, vehicle control or Phase 02 work.

## What changed on the branch
See `docs/IMPLEMENTATION_STATUS.md` for root causes and measurements:
1. Short-height desktop topbar is 49 px, so the 48 px Settings touch target plus border fits (1024×600 overflow of −0.5 px).
2. Mobile demo-bar grid gives the scenario select the free width (labels clipped at 357 px).
3. The 120 s leak check measures GPU-resident counts after warm-up and adds a scene-referenced geometry count. The 248→302 delta was lazy first-draw GPU upload, not a leak.
4. The S10 destination pin stands on the right kerb (8.6 m) instead of growing out of the stopped car; an E2E clearance assertion guards it.
5. The performance test prints its metrics JSON to the CI job log.

## Local verification notes
- The pinned `@playwright/test` 1.65.1 expects browser build 1255; the agent container has build 1243 at `/opt/pw-browsers`. A git-excluded local config set `executablePath` to that headless shell. CI is unaffected.
- The simulation clock is driven by `setInterval(advance(0.05), 50)`, so it is wall-clock-paced. On a slow software renderer, interval callbacks are starved and simulated time runs well below real time (locally about 0.7 sim-s per wall-s at 4×). Time-bound E2E waits therefore fail locally but pass on CI. This is an environment limit, not a CI regression.

## Phase 02 (approved 2026-12-01)
- Branch `phase02/hanoi-map`; code at `321d36a` passed CI run `46693385773` (17/17 E2E, no retries). Docs follow in later commits.
- Map data refresh: `python3 -I scripts/map/extract_hanoi_pmtiles.py <BUILD_DATE> public/maps` (needs `pip install pmtiles==3.8.1` and network access to `build.protomaps.com`). Update the route fixture provenance if the build date changes.
- After dependency changes run `node scripts/generate-third-party-notices.mjs`.
- Open items: R-02 ODbL page review, R-15 route direction, R-16 refresh plan, geographic off-route playback, device performance, merge to `main`.

## Publishing the all-Vietnam map (owner action, urgent)
The agent session may not create GitHub Releases. Protomaps keeps daily builds only for a short time, so publish soon after 2026-11-30 or re-extract from a newer build (and update the manifest, notices and route provenance).
```sh
git checkout phase02/hanoi-map
python3 -m venv .venv-map && .venv-map/bin/pip install pmtiles==3.8.1
.venv-map/bin/python -I scripts/map/extract_region_pmtiles.py vietnam 20261130 out   # ~1 min, ~0.9 GB
sha256sum out/vietnam-20261130.pmtiles   # must be 23c75da5181f4e5d8ab58789fb9e7db45c8c400f0e709e87d49f8bfb8cdb258d
gh release create map-vietnam-20261130 --target main \
  --title "Vietnam map data 2026-11-30 (OSM, zoom 5–15)" --notes-file docs/releases/map-vietnam-20261130.md \
  out/vietnam-20261130.pmtiles out/vietnam-20261130.provenance.json public/maps/NOTICE.md
npm run map:fetch   # then verifies the published asset
```
After publishing, re-run CI: it caches the archive and asserts `EXPECT_MAP_COVERAGE=vietnam`.

## Next steps
1. Merge `fix/phase01-e2e-ci` into `main` and confirm the push CI run passes.
2. Review the 24 viewport screenshots (8 states × 3 viewports) and the Playwright report in artifact `15478441525` (expires 2026-12-15) from the GitHub run page, and record the observations.
3. Decide the S10 post-arrival clock behaviour (keep RUNNING vs stop/pause).
4. Obtain the original F01–F14 finding text and map each finding to evidence.
5. Only then consider Phase 01 acceptance (`docs/reviews/PHASE-01-COMPLETION.md`).

## Relevant documents
- `docs/IMPLEMENTATION_STATUS.md`
- `docs/reviews/PHASE-01-REMEDIATION.md`
- `docs/reviews/PHASE-01-COMPLETION.md`
- `docs/NEXT_TASKS.md`
- `docs/TEST_STRATEGY.md`
