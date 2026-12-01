# Data Sources and Licensing Status

Status: preliminary inventory, not legal clearance. A license for application code does not automatically license its data, map style, vehicle model, icons, or trained weights.

## Candidate map/geographic inputs
| Source | Proposed use | Evidence/status | Required follow-up |
|---|---|---|---|
| OpenStreetMap data | Hanoi roads, names, some restrictions/buildings/sign tags | Protomaps basemaps `README.md` and `LICENSE_DATA.md` identify OSM-derived tiles as ODbL/share-alike with visible OSM attribution. Official OSMF Tile Usage Policy was fetched and reviewed. The OSM copyright page itself failed TLS in this pass. | Before distributing a specific dataset, verify current ODbL obligations from the authoritative license page, record extract/build provenance, and preserve attribution/source metadata. |
| PMTiles format/protocol | Store/serve tiled vector data with range requests | PMTiles README/JS README inspected; implementation license BSD-3-Clause and spec CC0/public-domain statement reported | Review exact license and version; host must support HTTP Range/CORS; verify archive contents/style licenses independently |
| Protomaps basemap/style | Possible self-hosted visual baseline | Official `protomaps/basemaps` README and `LICENSE_DATA.md` inspected: software BSD-3-Clause; visual map design CC0; default OSM-derived tiles ODbL with OSM attribution; Natural Earth public domain; optional ESA WorldCover landcover CC-BY 4.0; Mapzen/Tangram icons MIT. The README also says a modified fork/service must use a different product name and code-derived notices must be retained. | Review the exact build configuration/layers and all source attribution before adopting an archive; terms vary with input data. |
| Local Hanoi extract | Offline/self-hosted vector map input | Proposed, not selected or built | Choose extraction/build pipeline, storage and update schedule; validate licensing and source freshness |

The official [OSMF Tile Usage Policy](https://operations.osmfoundation.org/policies/tiles/) was reviewed. It permits normal interactive viewport requests to the standard raster endpoint only under its conditions (visible attribution, identifiable requests/valid web Referer, honoring caching, no bulk prefetch/offline downloads); service is best-effort with no SLA and may block traffic. This policy is specific to `tile.openstreetmap.org` raster tiles; vector.openstreetmap.org has a separate policy. Do not rely on the community raster service as an unrestricted production tile backend. Phase 02 should choose a self-hosted or explicitly permitted provider/archive with content licensing verified.

## Phase 02 selected sources (2026-12-01)
| Asset | Source / revision | License | Use and obligations |
|---|---|---|---|
| `public/maps/hanoi-hoan-kiem.pmtiles` (1,465,073 bytes, 20 tiles, z13–15, bbox 105.834,21.014–105.866,21.040) | Range-request extract of `https://build.protomaps.com/20261130.pmtiles` (Planetiler 0.10.2, OSM replication 2026-11-30T04:00:00Z) via `scripts/map/extract_hanoi_pmtiles.py`; SHA-256 in `hanoi-hoan-kiem.provenance.json` | ODbL 1.0 (OSM; water/earth from osmdata.openstreetmap.de, also ODbL) | Visible “© OpenStreetMap contributors” link to the OSM copyright page in the route panel whenever the map shows. Zooms 0–12 are excluded, so no Natural Earth or CC-BY 4.0 WorldCover landcover is redistributed. Unmodified tiles. |
| Basemap layer definitions | `@protomaps/basemaps` 5.7.2 (npm) | Code BSD-3-Clause, style design CC0 | Upstream `LICENSE.md` (commit `42ffaaa`) is not in the npm package; copied to `scripts/license-texts/` and into `public/THIRD_PARTY_NOTICES.txt`. Sprite-icon layers removed, so no icon assets are used. |
| Glyphs `public/maps/fonts/` (Noto Sans Regular/Medium/Italic; ranges 0–1279, 7680–7935, 8192–8447) | `https://protomaps.github.io/basemaps-assets/fonts/` | SIL OFL 1.1 (`fonts/OFL.txt`) | Self-hosted. Unhosted ranges (e.g. CJK name variants) resolve to empty glyph sets through a local protocol instead of a remote request. |
| Map renderer | `maplibre-gl` 6.18.0, `pmtiles` 4.5.0 (npm) | BSD-3-Clause | Notices generated into `public/THIRD_PARTY_NOTICES.txt` (PMTiles `LICENSE` from upstream commit `aec8fa1`). |
| `vietnam-20261130.pmtiles` (917,342,092 bytes, 1,708,638 tiles, z5–15; mainland + Hoàng Sa + Trường Sa boxes) — **not in git** | Same Protomaps build, `scripts/map/extract_region_pmtiles.py` (deterministic: two runs gave SHA-256 `23c75da5…b258d`); GitHub Release `map-vietnam-20261130`, fetched by `npm run map:fetch` | ODbL 1.0 (OSM); z5–7 `landcover` from ESA WorldCover, CC BY 4.0; possible Natural Earth (public domain) | Credits in `public/maps/NOTICE.md` and the release notes. The style does not draw landcover. Island place names reflect OSM, not Vietnamese official mapping (R-17). |
| H01 route fixture `src/domain/geo/fixtures/hanoiRoutes.ts` | Two z15 `roads` features named “Phố Đinh Tiên Hoàng” (major_road, oneway=yes) from the extract above, 28 points, 846 m | ODbL 1.0 | Copied geometry, not a routing result. One-way direction follows tile vertex order and is not verified against the source OSM way (R-15). |

All production dependencies are MIT, ISC, BSD-2/3-Clause or MIT OR Apache-2.0 (license-checker, 2026-12-01). Nothing is fetched from third-party hosts at runtime (asserted by `tests/e2e/hanoi-map.spec.ts`).

## Routing and geocoding
- **Valhalla** is a candidate self-hosted deterministic routing/map-matching provider (MIT code; source map data remains separately licensed). Public demo is not a production dependency. Validate Vietnamese route behavior, costing, vehicle restrictions, and regional graph size.
- **Photon** is a candidate geocoder (Apache-2.0 code; OSM-derived data terms apply). Public demo has throttling/no SLA per inspected README. Build a Hanoi/Vietnamese name evaluation set before selection.
- Do not use LLM output as routing, location, ETA, traffic restriction, or speed-limit data.

## Traffic, signs and road restrictions
- No verified, legally reusable, current live Hanoi traffic feed was established in Phase 00.
- OSM may contain restrictions and selected sign/speed attributes, but coverage, freshness, correctness and completeness for Hanoi are unknown. Absence of a tag is not proof a restriction does not exist.
- NavBridge README describes bundled signs, cameras, speed-limit segments and POIs, but also says bundled datasets have their own upstream licenses and names sources including Waze and police-derived datasets. Their provenance, redistribution rights and update contracts were not cleared; do not reuse those bundled datasets.
- Mapillary was listed as a research candidate, but official API/data terms, attribution and redistribution rights could not be verified because the source inspection failed. Do not ingest, redistribute or rely on Mapillary data until terms and permitted uses are confirmed from official documentation.
- Until a vetted source exists, traffic warnings in prototype/testing are simulated fixtures visibly labeled as simulated. Unknown speed limits remain unknown; never imply full sign coverage.

## Vehicle and perception assets
- No exact Toyota Veloz Cross 2026 GLB/glTF asset or license was verified. Use an original generic MPV placeholder for the prototype; later replace only with a documented, compatible license.
- No YOLO weights, perception dataset, camera imagery or Mapillary imagery are approved. Ultralytics code is AGPL-3.0 or Enterprise per inspected README; model-weight and dataset terms are separately unverified.
- Any future sample route/recording must include provenance, license, date, coordinate reference and whether synthetic/recorded.

## Provenance contract for future normalized records
Every imported sign/traffic record should retain: stable ID, type, WGS84 position, road/segment key if available, applicable direction and vehicle types, speed limit only if sourced, time window, original source/source ID, source license/attribution, verification state, confidence, observed/updated timestamps, and import/version metadata. Keep raw source data separate from normalized data when license permits. Never let an ingestion step silently upgrade unverified data to verified.

## Required source-clearance checklist
Before using any dataset, style, imagery, tile archive, model, or asset:
1. Open the authoritative source and record exact URL/revision/date and terms.
2. Confirm use, caching, modification, redistribution, attribution and commercial-use rights for the intended deployment.
3. Record provenance and required notices in the application/docs.
4. Check privacy, API limits, retention and service terms separately from copyright.
5. Add a reproducible refresh process and freshness signal; preserve an unknown state when freshness cannot be established.
