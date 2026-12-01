#!/usr/bin/env python3
"""Extract a large region (e.g. all of Vietnam) from a Protomaps daily OSM build into one PMTiles archive.

Unlike extract_hanoi_pmtiles.py (one request per tile, fine for a few dozen tiles), this resolves every tile
from the archive directories first, merges neighbouring byte ranges into large range requests, downloads them
in parallel, and writes the tiles in tile-id order. Shared tiles are de-duplicated by their source offset.

Requires: pip install pmtiles==3.8.1  (BSD-3-Clause)
Usage:    python3 -I scripts/map/extract_region_pmtiles.py vietnam [BUILD_DATE] [OUTPUT_DIR]
"""
import bisect
import concurrent.futures
import gzip
import hashlib
import json
import math
import sys
import tempfile
import time
import urllib.request
from pathlib import Path

from pmtiles.reader import deserialize_directory, deserialize_header
from pmtiles.tile import Entry, zxy_to_tileid
from pmtiles.writer import finalize_header

# Bounding boxes in WGS84 (west, south, east, north) and zoom ranges.
REGIONS = {
    "vietnam": {
        "name": "vietnam",
        "boxes": [
            # Mainland bounding box. It necessarily also covers parts of neighbouring countries and the sea.
            ("mainland", (102.14, 8.17, 109.47, 23.40)),
            ("hoang-sa", (111.1, 15.7, 112.8, 17.2)),
            ("truong-sa", (111.4, 6.2, 117.8, 11.6)),
        ],
        "zoom": (5, 15),
        "center": (105.8542, 21.0285, 12),  # Hà Nội
    },
}

REGION = REGIONS[sys.argv[1] if len(sys.argv) > 1 else "vietnam"]
BUILD_DATE = sys.argv[2] if len(sys.argv) > 2 else "20261130"
OUTPUT_DIR = Path(sys.argv[3] if len(sys.argv) > 3 else "public/maps")
SOURCE_URL = f"https://build.protomaps.com/{BUILD_DATE}.pmtiles"
MAX_GAP = 256 * 1024          # merge ranges separated by less than this many unused bytes
MAX_RANGE = 48 * 1024 * 1024  # but never request more than this in one go
WORKERS = 8


def get_bytes(offset: int, length: int, attempts: int = 5) -> bytes:
    for attempt in range(attempts):
        try:
            request = urllib.request.Request(
                SOURCE_URL,
                headers={"Range": f"bytes={offset}-{offset + length - 1}", "User-Agent": "ai-drive-3d-extract/1"},
            )
            with urllib.request.urlopen(request, timeout=300) as response:
                if response.status != 206:
                    raise RuntimeError(f"Expected HTTP 206, got {response.status}")
                data = response.read()
            if len(data) != length:
                raise RuntimeError(f"Short read: wanted {length}, got {len(data)}")
            return data
        except Exception as error:  # network hiccups: back off and retry
            if attempt == attempts - 1:
                raise
            wait = 2 ** attempt
            print(f"  retry {attempt + 1} for {offset}+{length} after {error!r}; waiting {wait}s", flush=True)
            time.sleep(wait)
    raise AssertionError("unreachable")


def lon_to_x(lon: float, z: int) -> int:
    return min((1 << z) - 1, int((lon + 180.0) / 360.0 * (1 << z)))


def lat_to_y(lat: float, z: int) -> int:
    rad = math.radians(lat)
    return min((1 << z) - 1, int((1.0 - math.asinh(math.tan(rad)) / math.pi) / 2.0 * (1 << z)))


def main() -> None:
    started = time.time()
    header = deserialize_header(get_bytes(0, 127))
    metadata_bytes = get_bytes(header["metadata_offset"], header["metadata_length"])
    source_metadata = json.loads(gzip.decompress(metadata_bytes) if header["internal_compression"].value == 2 else metadata_bytes)
    root = deserialize_directory(get_bytes(header["root_offset"], header["root_length"]))

    leaf_cache: dict = {}
    key_cache: dict = {}

    def keys(directory):
        if id(directory) not in key_cache:
            key_cache[id(directory)] = [entry.tile_id for entry in directory]
        return key_cache[id(directory)]

    def lookup(tile_id: int):
        directory = root
        for _ in range(4):
            index = bisect.bisect_right(keys(directory), tile_id) - 1
            if index < 0:
                return None
            entry = directory[index]
            if entry.run_length == 0:
                key = (entry.offset, entry.length)
                if key not in leaf_cache:
                    leaf_cache[key] = deserialize_directory(get_bytes(header["leaf_directory_offset"] + entry.offset, entry.length))
                directory = leaf_cache[key]
                continue
            return entry if tile_id < entry.tile_id + entry.run_length else None
        return None

    min_zoom, max_zoom = REGION["zoom"]
    tile_ids = set()
    for _label, (west, south, east, north) in REGION["boxes"]:
        for z in range(min_zoom, max_zoom + 1):
            for x in range(lon_to_x(west, z), lon_to_x(east, z) + 1):
                for y in range(lat_to_y(north, z), lat_to_y(south, z) + 1):
                    tile_ids.add(zxy_to_tileid(z, x, y))

    tiles = []  # (tile_id, source_offset, length)
    for tile_id in sorted(tile_ids):
        entry = lookup(tile_id)
        if entry is not None:
            tiles.append((tile_id, entry.offset, entry.length))
    unique = sorted({(offset, length) for _tile, offset, length in tiles})
    unique_bytes = sum(length for _offset, length in unique)
    print(f"Resolved {len(tiles)} tiles ({len(unique)} unique, {unique_bytes / 1e6:.1f} MB) "
          f"using {len(leaf_cache)} leaf directories in {time.time() - started:.0f}s", flush=True)

    ranges = []  # [start, end, [(offset, length), ...]]
    for offset, length in unique:
        if ranges and offset - ranges[-1][1] <= MAX_GAP and offset + length - ranges[-1][0] <= MAX_RANGE:
            ranges[-1][1] = max(ranges[-1][1], offset + length)
            ranges[-1][2].append((offset, length))
        else:
            ranges.append([offset, offset + length, [(offset, length)]])
    requested = sum(end - start for start, end, _ in ranges)
    print(f"Fetching {len(ranges)} merged ranges, {requested / 1e6:.1f} MB", flush=True)

    blob_file = tempfile.TemporaryFile()
    blob_index: dict = {}  # source offset -> (offset in blob_file, length)
    done = 0

    def fetch(task):
        start, end, members = task
        data = get_bytes(header["tile_data_offset"] + start, end - start)
        return [(offset, data[offset - start: offset - start + length]) for offset, length in members]

    with concurrent.futures.ThreadPoolExecutor(max_workers=WORKERS) as pool:
        for parts in pool.map(fetch, ranges):
            for offset, data in parts:
                blob_index[offset] = (blob_file.tell(), len(data))
                blob_file.write(data)
            done += 1
            if done % 25 == 0 or done == len(ranges):
                print(f"  {done}/{len(ranges)} ranges, {blob_file.tell() / 1e6:.1f} MB, {time.time() - started:.0f}s", flush=True)

    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    archive_path = OUTPUT_DIR / f"{REGION['name']}-{BUILD_DATE}.pmtiles"
    tile_data = tempfile.TemporaryFile()
    entries: list = []
    written: dict = {}  # source offset -> offset in output tile data
    tile_data_length = 0
    for tile_id, source_offset, length in tiles:
        if source_offset in written:
            out_offset = written[source_offset]
            last = entries[-1]
            if tile_id == last.tile_id + last.run_length and last.offset == out_offset:
                last.run_length += 1
            else:
                entries.append(Entry(tile_id, out_offset, length, 1))
            continue
        blob_offset, blob_length = blob_index[source_offset]
        blob_file.seek(blob_offset)
        data = blob_file.read(blob_length)
        written[source_offset] = tile_data_length
        entries.append(Entry(tile_id, tile_data_length, length, 1))
        tile_data.write(data)
        tile_data_length += length

    lons = [box[1][0] for box in REGION["boxes"]] + [box[1][2] for box in REGION["boxes"]]
    lats = [box[1][1] for box in REGION["boxes"]] + [box[1][3] for box in REGION["boxes"]]
    out_header = dict(header)
    center_lon, center_lat, center_zoom = REGION["center"]
    out_header.update({
        "min_lon_e7": int(min(lons) * 1e7), "min_lat_e7": int(min(lats) * 1e7),
        "max_lon_e7": int(max(lons) * 1e7), "max_lat_e7": int(max(lats) * 1e7),
        "center_zoom": center_zoom, "center_lon_e7": int(center_lon * 1e7), "center_lat_e7": int(center_lat * 1e7),
    })
    metadata = {
        "name": f"AI Drive 3D {REGION['name']} extract",
        "attribution": source_metadata.get("attribution", "© OpenStreetMap contributors"),
        "vector_layers": source_metadata.get("vector_layers", []),
        "source": SOURCE_URL,
        "source_build_date": BUILD_DATE,
        "boxes": {label: list(box) for label, box in REGION["boxes"]},
        "license": "ODbL-1.0 (OpenStreetMap data). See public/maps/NOTICE.md.",
    }
    header_bytes, root_bytes, compressed_metadata, leaves_bytes = finalize_header(
        out_header, len(tiles), entries, len(written), metadata, True, tile_data_length,
    )
    digest = hashlib.sha256()
    with open(archive_path, "wb") as output:
        for chunk in (header_bytes, root_bytes, compressed_metadata, leaves_bytes):
            output.write(chunk)
            digest.update(chunk)
        tile_data.seek(0)
        while chunk := tile_data.read(8 * 1024 * 1024):
            output.write(chunk)
            digest.update(chunk)

    provenance = {
        "archive": archive_path.name,
        "sha256": digest.hexdigest(),
        "bytes": archive_path.stat().st_size,
        "tiles_addressed": len(tiles),
        "tiles_unique": len(written),
        "zoom": [min_zoom, max_zoom],
        "boxes_wgs84": {label: list(box) for label, box in REGION["boxes"]},
        "source_url": SOURCE_URL,
        "source_build_date": BUILD_DATE,
        "source_attribution": metadata["attribution"],
        "source_planetiler_version": source_metadata.get("planetiler:version"),
        "source_osm_replication_timestamp": source_metadata.get("planetiler:osm:osmosisreplicationtime"),
        "data_license": "ODbL-1.0",
        "extracted_with": "scripts/map/extract_region_pmtiles.py, pmtiles 3.8.1",
    }
    (OUTPUT_DIR / f"{REGION['name']}-{BUILD_DATE}.provenance.json").write_text(json.dumps(provenance, indent=2, ensure_ascii=False) + "\n")
    print(json.dumps(provenance, indent=2, ensure_ascii=False))
    print(f"Done in {time.time() - started:.0f}s")


if __name__ == "__main__":
    main()
