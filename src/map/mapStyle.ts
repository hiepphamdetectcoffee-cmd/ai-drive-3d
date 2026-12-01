import { layers as basemapLayers, namedFlavor } from '@protomaps/basemaps';
import type { LayerSpecification, StyleSpecification } from 'maplibre-gl';
import type { LngLat } from '../domain/geo/wgs84';
import type { Theme } from '../domain/types';

/** Self-hosted, attributed OSM extract (see public/maps/NOTICE.md). */
export const MAP_ARCHIVE_PATH = '/maps/hanoi-hoan-kiem.pmtiles';
export const MAP_BOUNDS: [[number, number], [number, number]] = [[105.834, 21.014], [105.866, 21.04]];
export const OSM_ATTRIBUTION_HTML = '<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors</a>';

export const HOSTED_FONTS = ['Noto Sans Regular', 'Noto Sans Medium', 'Noto Sans Italic'] as const;
export const HOSTED_GLYPH_RANGES = ['0-255', '256-511', '512-767', '768-1023', '1024-1279', '7680-7935', '8192-8447'] as const;
export const isHostedGlyphRange = (fontstack: string, range: string) =>
  (HOSTED_FONTS as readonly string[]).includes(fontstack) && (HOSTED_GLYPH_RANGES as readonly string[]).includes(range);

/** Layers whose only purpose is sprite icons (one-way arrows, road shields). */
const ICON_ONLY_LAYERS = new Set(['roads_oneway', 'roads_shields']);
/** The extract holds zooms 13-15 only; landcover (CC-BY WorldCover) exists only at lower zooms and is not shipped. */
const UNSHIPPED_LAYERS = new Set(['landcover']);

const withoutIcons = (layer: LayerSpecification): LayerSpecification => {
  if (layer.type !== 'symbol' || !layer.layout || !('icon-image' in layer.layout)) return layer;
  const layout = { ...layer.layout };
  for (const key of Object.keys(layout)) if (key.startsWith('icon-')) delete (layout as Record<string, unknown>)[key];
  return { ...layer, layout };
};

export interface HanoiStyleOptions {
  /** Absolute URL of the PMTiles archive. */
  archiveUrl: string;
  theme: Theme;
  route: readonly LngLat[];
}

export const buildHanoiStyle = ({ archiveUrl, theme, route }: HanoiStyleOptions): StyleSpecification => {
  const night = theme === 'night';
  const base = basemapLayers('protomaps', namedFlavor(night ? 'dark' : 'light'), { lang: 'vi' })
    .filter((layer) => !ICON_ONLY_LAYERS.has(layer.id) && !UNSHIPPED_LAYERS.has(layer.id))
    .map(withoutIcons);

  const buildings3d: LayerSpecification = {
    id: 'buildings-3d',
    type: 'fill-extrusion',
    source: 'protomaps',
    'source-layer': 'buildings',
    minzoom: 14,
    // Only footprints with an OSM-sourced height are extruded; no height is ever invented.
    filter: ['all', ['in', ['get', 'kind'], ['literal', ['building', 'building_part']]], ['has', 'height']],
    paint: {
      'fill-extrusion-color': night ? '#3a4852' : '#c9d2d6',
      'fill-extrusion-height': ['get', 'height'],
      'fill-extrusion-base': ['coalesce', ['get', 'min_height'], 0],
      'fill-extrusion-opacity': 0.86,
    },
  };
  const routeLayers: LayerSpecification[] = [
    { id: 'route-casing', type: 'line', source: 'route', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': night ? '#06242b' : '#ffffff', 'line-width': ['interpolate', ['linear'], ['zoom'], 14, 6, 19, 18] } },
    { id: 'route-line', type: 'line', source: 'route', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#2fc6e0', 'line-width': ['interpolate', ['linear'], ['zoom'], 14, 3, 19, 11] } },
  ];

  const firstSymbol = base.findIndex((layer) => layer.type === 'symbol');
  const insertAt = firstSymbol === -1 ? base.length : firstSymbol;
  const layers = [...base.slice(0, insertAt), buildings3d, ...routeLayers, ...base.slice(insertAt)];

  return {
    version: 8,
    glyphs: 'localglyphs://{fontstack}/{range}',
    sources: {
      protomaps: { type: 'vector', url: `pmtiles://${archiveUrl}`, attribution: OSM_ATTRIBUTION_HTML },
      route: {
        type: 'geojson',
        data: { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: route.map(({ lng, lat }) => [lng, lat]) } },
      },
    },
    layers,
  };
};
