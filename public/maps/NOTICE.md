# Map data and font notices

## `hanoi-hoan-kiem.pmtiles`: OpenStreetMap data, ODbL 1.0

Map data © OpenStreetMap contributors, available under the
[Open Database License (ODbL) 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
See <https://www.openstreetmap.org/copyright>.

- Contents: vector tiles at zoom 13–15 for central Hà Nội (Hoàn Kiếm), bounding box
  105.834, 21.014 – 105.866, 21.040 (WGS84). Layers: roads, buildings, water, earth, landuse,
  places, pois and boundaries. Water and earth polygons come from osmdata.openstreetmap.de (also ODbL).
- Source: Protomaps daily OpenStreetMap build `https://build.protomaps.com/20261130.pmtiles`
  (Planetiler 0.10.2, OSM replication timestamp 2026-11-30T04:00:00Z). The basemap schema and
  styles come from [protomaps/basemaps](https://github.com/protomaps/basemaps) (code BSD-3-Clause,
  style design CC0).
- Extraction: `scripts/map/extract_hanoi_pmtiles.py` (range requests for the tiles covering the
  bounding box only, tile bytes unmodified). Size, tile count and SHA-256 are recorded in
  `hanoi-hoan-kiem.provenance.json`.
- Not included: zooms 0–12, so neither Natural Earth data nor ESA WorldCover landcover (CC-BY 4.0)
  is redistributed. No sprite icons are used.
- Share-alike: this file is an unmodified extract of a publicly available ODbL database. The
  extraction script and source URL above make it reproducible. Whether a particular use counts as a
  Produced Work or a Derivative Database must be checked against the ODbL text before any wider
  distribution (see `docs/KNOWN_ISSUES.md` R-02).

The app credits OpenStreetMap visibly in the route panel whenever the Hà Nội map is shown.

## `vietnam-20261130.pmtiles`: all of Vietnam (downloaded, not in git)

Fetched by `npm run map:fetch` from the GitHub Release `map-vietnam-20261130`; size and SHA-256 are in
`vietnam.manifest.json`. Extracted with `scripts/map/extract_region_pmtiles.py` from the same Protomaps build
(`https://build.protomaps.com/20261130.pmtiles`, OSM replication 2026-11-30T04:00:00Z), zoom 5–15, for three
bounding boxes: the mainland (102.14, 8.17 – 109.47, 23.40), Hoàng Sa (111.1, 15.7 – 112.8, 17.2) and Trường Sa
(111.4, 6.2 – 117.8, 11.6). The bounding boxes also cover parts of neighbouring countries and the sea.
1,708,638 tiles; tile bytes are unmodified.

- Map data © OpenStreetMap contributors, ODbL 1.0 (including water and earth polygons from
  osmdata.openstreetmap.de).
- Zoom 5–7 tiles include a `landcover` layer derived from the ESA WorldCover dataset,
  © ESA WorldCover project, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
  (see the Overture Maps attribution guidelines). The app's style does not draw this layer, but the archive
  contains it, so this credit applies whenever the archive is shared.
- Low-zoom tiles may contain Natural Earth data, which is in the public domain.
- **Place names reflect OpenStreetMap, not Vietnamese official mapping.** In Hoàng Sa the data contains
  Chinese names and the PRC administrative unit 三沙市 (labelled "Tam Sa" in Vietnamese); near Trường Sa it
  contains "Kalayaan" (Philippines). Review this against Vietnamese map regulations before any public
  release (`docs/KNOWN_ISSUES.md` R-17).

## `fonts/`: Noto Sans glyphs, SIL Open Font License 1.1

`Noto Sans Regular`, `Noto Sans Medium` and `Noto Sans Italic` glyph ranges (Latin, Latin Extended,
combining marks, Cyrillic, Vietnamese precomposed letters and general punctuation) from
[protomaps/basemaps-assets](https://github.com/protomaps/basemaps-assets), generated with
maplibre/font-maker. Copyright 2022 The Noto Project Authors. Licensed under the SIL Open Font
License 1.1; the full text is in `fonts/OFL.txt`.
