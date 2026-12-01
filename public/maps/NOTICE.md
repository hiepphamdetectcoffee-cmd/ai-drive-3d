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

## `fonts/`: Noto Sans glyphs, SIL Open Font License 1.1

`Noto Sans Regular`, `Noto Sans Medium` and `Noto Sans Italic` glyph ranges (Latin, Latin Extended,
combining marks, Cyrillic, Vietnamese precomposed letters and general punctuation) from
[protomaps/basemaps-assets](https://github.com/protomaps/basemaps-assets), generated with
maplibre/font-maker. Copyright 2022 The Noto Project Authors. Licensed under the SIL Open Font
License 1.1; the full text is in `fonts/OFL.txt`.
