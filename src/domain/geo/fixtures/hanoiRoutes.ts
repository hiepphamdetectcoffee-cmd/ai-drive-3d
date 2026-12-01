import type { LngLat } from '../wgs84';

export interface GeoRouteFixture {
  id: string;
  label: string;
  destination: string;
  points: readonly LngLat[];
  provenance: {
    source: string;
    sourceBuildDate: string;
    osmReplicationTimestamp: string;
    license: 'ODbL-1.0';
    attribution: string;
    method: string;
    caveats: string;
  };
}

const coordinates: [number, number][] = [
  [105.8532473, 21.0254887], [105.8533037, 21.0256915], [105.8533788, 21.026072], [105.8534619, 21.0266754],
  [105.8536389, 21.027762], [105.8537301, 21.0282477], [105.8537731, 21.0285181], [105.8538106, 21.0288135],
  [105.8538347, 21.029164], [105.8538884, 21.0303707], [105.8538508, 21.0304183], [105.8537892, 21.030556],
  [105.853714, 21.0306811], [105.853655, 21.0307412], [105.8534941, 21.0309916], [105.8533895, 21.0311844],
  [105.8533439, 21.0313095], [105.8533198, 21.0313546], [105.8531642, 21.0315949], [105.853132, 21.0316325],
  [105.8530998, 21.03165], [105.8530086, 21.0316976], [105.8529577, 21.0316625], [105.8529013, 21.031665],
  [105.8521986, 21.0317501], [105.8520538, 21.0317777], [105.8519143, 21.0318127], [105.8518848, 21.0318553],
];

/**
 * Phố Đinh Tiên Hoàng along the east and north side of Hồ Hoàn Kiếm, 846 m.
 * Geometry is copied from OSM-derived z15 vector tiles; it is a playback path, not a computed route.
 */
export const HANOI_DINH_TIEN_HOANG_ROUTE: GeoRouteFixture = {
  id: 'H01',
  label: 'Phố Đinh Tiên Hoàng',
  destination: 'Phố Đinh Tiên Hoàng (north of Hồ Hoàn Kiếm)',
  points: coordinates.map(([lng, lat]) => ({ lng, lat })),
  provenance: {
    source: 'https://build.protomaps.com/20261130.pmtiles',
    sourceBuildDate: '20261130',
    osmReplicationTimestamp: '2026-11-30T04:00:00Z',
    license: 'ODbL-1.0',
    attribution: '© OpenStreetMap contributors',
    method: 'Two `roads` features named "Phố Đinh Tiên Hoàng" (kind major_road, oneway yes) from z15 tiles of public/maps/hanoi-hoan-kiem.pmtiles, joined across a 10.8 m junction gap, vertex order preserved.',
    caveats: 'Tile geometry is simplified and clipped. One-way travel direction follows tile vertex order and has not been verified against the source OSM way. Not a routing result; no turn restrictions or lane data are modelled.',
  },
};
