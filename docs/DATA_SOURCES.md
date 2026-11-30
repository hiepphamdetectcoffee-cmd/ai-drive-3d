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
