#!/usr/bin/env python3
"""Extract a small central-Hanoi vector-tile archive from a Protomaps daily OSM build.

Reproducible provenance for public/maps/hanoi-hoan-kiem.pmtiles (see docs/DATA_SOURCES.md).
Only HTTP range requests for the tiles covering the bounding box are made; no bulk download.

Requires: pip install pmtiles==3.8.1  (BSD-3-Clause)
Usage:    python3 -I scripts/map/extract_hanoi_pmtiles.py [BUILD_DATE] [OUTPUT_DIR]
"""
import functools
import hashlib
import json
import math
import sys
import urllib.request
from pathlib import Path

from pmtiles.reader import Reader
from pmtiles.tile import zxy_to_tileid
from pmtiles.writer import Writer

BUILD_DATE = sys.argv[1] if len(sys.argv) > 1 else "20261130"
OUTPUT_DIR = Path(sys.argv[2] if len(sys.argv) > 2 else "public/maps")
SOURCE_URL = f"https://build.protomaps.com/{BUILD_DATE}.pmtiles"
NAME = "hanoi-hoan-kiem"
# Hoàn Kiếm district core, WGS84 degrees (west, south, east, north).
BBOX = (105.8340, 21.0140, 105.8660, 21.0400)
# The app never zooms out past 13, so lower zooms (Natural Earth, CC-BY landcover) are not redistributed.
MIN_ZOOM, MAX_ZOOM = 13, 15


@functools.lru_cache(maxsize=512)
def get_bytes(offset: int, length: int) -> bytes:
    request = urllib.request.Request(
        SOURCE_URL,
        headers={"Range": f"bytes={offset}-{offset + length - 1}", "User-Agent": "ai-drive-3d-extract/1"},
    )
    with urllib.request.urlopen(request, timeout=60) as response:
        if response.status != 206:
            raise RuntimeError(f"Expected HTTP 206 range response, got {response.status}")
        data = response.read()
    if len(data) != length:
        raise RuntimeError(f"Short range read: wanted {length}, got {len(data)}")
    return data


def lon_to_x(lon: float, z: int) -> int:
    return int((lon + 180.0) / 360.0 * (1 << z))


def lat_to_y(lat: float, z: int) -> int:
    rad = math.radians(lat)
    return int((1.0 - math.asinh(math.tan(rad)) / math.pi) / 2.0 * (1 << z))


def main() -> None:
    reader = Reader(get_bytes)
    source_header = reader.header()
    source_metadata = reader.metadata()
    west, south, east, north = BBOX

    tiles = []
    for z in range(MIN_ZOOM, MAX_ZOOM + 1):
        for x in range(lon_to_x(west, z), lon_to_x(east, z) + 1):
            for y in range(lat_to_y(north, z), lat_to_y(south, z) + 1):
                data = reader.get(z, x, y)
                if data is not None:
                    tiles.append((zxy_to_tileid(z, x, y), data))
    tiles.sort(key=lambda item: item[0])

    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    archive_path = OUTPUT_DIR / f"{NAME}.pmtiles"
    header = dict(source_header)
    header.update({
        "min_lon_e7": int(west * 1e7), "min_lat_e7": int(south * 1e7),
        "max_lon_e7": int(east * 1e7), "max_lat_e7": int(north * 1e7),
        "center_zoom": 15,
        "center_lon_e7": int((west + east) / 2 * 1e7), "center_lat_e7": int((south + north) / 2 * 1e7),
    })
    metadata = {
        "name": f"AI Drive 3D {NAME} extract",
        "attribution": source_metadata.get("attribution", "© OpenStreetMap contributors"),
        "vector_layers": source_metadata.get("vector_layers", []),
        "source": SOURCE_URL,
        "source_build_date": BUILD_DATE,
        "bounds": list(BBOX),
        "license": "ODbL-1.0 (OpenStreetMap data). See public/maps/NOTICE.md.",
    }
    with open(archive_path, "wb") as output:
        writer = Writer(output)
        for tile_id, data in tiles:
            writer.write_tile(tile_id, data)
        writer.finalize(header, metadata)

    digest = hashlib.sha256(archive_path.read_bytes()).hexdigest()
    provenance = {
        "archive": archive_path.name,
        "sha256": digest,
        "bytes": archive_path.stat().st_size,
        "tiles": len(tiles),
        "zoom": [MIN_ZOOM, MAX_ZOOM],
        "bbox_wgs84": list(BBOX),
        "source_url": SOURCE_URL,
        "source_build_date": BUILD_DATE,
        "source_attribution": metadata["attribution"],
        "source_planetiler_version": source_metadata.get("planetiler:version"),
        "source_osm_replication_timestamp": source_metadata.get("planetiler:osm:osmosisreplicationtime"),
        "data_license": "ODbL-1.0",
        "extracted_with": "scripts/map/extract_hanoi_pmtiles.py, pmtiles 3.8.1",
    }
    (OUTPUT_DIR / f"{NAME}.provenance.json").write_text(json.dumps(provenance, indent=2, ensure_ascii=False) + "\n")
    print(json.dumps(provenance, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
