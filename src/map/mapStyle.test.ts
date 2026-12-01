import { describe, expect, it } from 'vitest';
import { buildHanoiStyle, HOSTED_GLYPH_RANGES, isHostedGlyphRange, OSM_ATTRIBUTION_HTML } from './mapStyle';

const route = [{ lng: 105.8532, lat: 21.0255 }, { lng: 105.8531, lat: 21.0316 }];
const style = buildHanoiStyle({ archiveUrl: 'http://127.0.0.1:5173/maps/hanoi-hoan-kiem.pmtiles', theme: 'night', route });
const serialized = JSON.stringify(style);

describe('Hanoi map style', () => {
  it('reads tiles only from the self-hosted PMTiles archive and glyphs only through the local protocol', () => {
    expect(style.sources.protomaps).toMatchObject({ type: 'vector', url: 'pmtiles://http://127.0.0.1:5173/maps/hanoi-hoan-kiem.pmtiles' });
    expect(style.glyphs).toBe('localglyphs://{fontstack}/{range}');
    expect(style.sprite).toBeUndefined();
    const remoteUrls = serialized.match(/https?:\/\/[^"\\]+/g) ?? [];
    expect(remoteUrls.filter((url) => !url.startsWith('http://127.0.0.1:5173/') && url !== 'https://www.openstreetmap.org/copyright')).toEqual([]);
  });

  it('credits OpenStreetMap on the basemap source', () => {
    expect(OSM_ATTRIBUTION_HTML).toContain('© OpenStreetMap contributors');
    expect(OSM_ATTRIBUTION_HTML).toContain('https://www.openstreetmap.org/copyright');
    expect((style.sources.protomaps as { attribution?: string }).attribution).toBe(OSM_ATTRIBUTION_HTML);
  });

  it('extrudes only buildings that carry a source height, using that height', () => {
    const extrusion = style.layers.find((layer) => layer.id === 'buildings-3d');
    expect(extrusion?.type).toBe('fill-extrusion');
    expect(JSON.stringify((extrusion as { filter?: unknown }).filter)).toContain('["has","height"]');
    expect((extrusion as { paint: Record<string, unknown> }).paint['fill-extrusion-height']).toEqual(['get', 'height']);
  });

  it('uses no sprite icons, so no icon assets are requested', () => {
    expect(serialized).not.toContain('icon-image');
    expect(style.layers.map((layer) => layer.id)).not.toContain('roads_shields');
  });

  it('draws nothing from data the extract does not ship (CC-BY landcover)', () => {
    expect(style.layers.some((layer) => 'source-layer' in layer && layer['source-layer'] === 'landcover')).toBe(false);
  });

  it('draws the playback route under the labels', () => {
    const ids = style.layers.map((layer) => layer.id);
    const firstSymbol = style.layers.findIndex((layer) => layer.type === 'symbol');
    expect(ids.indexOf('route-line')).toBeGreaterThan(-1);
    expect(ids.indexOf('route-line')).toBeLessThan(firstSymbol);
    expect(style.sources.route).toMatchObject({ type: 'geojson' });
  });

  it('switches basemap flavour with the theme', () => {
    const day = buildHanoiStyle({ archiveUrl: 'http://x/a.pmtiles', theme: 'day', route });
    const background = (layers: typeof style.layers) => (layers.find((layer) => layer.id === 'background') as { paint: Record<string, unknown> }).paint['background-color'];
    expect(background(day.layers)).not.toEqual(background(style.layers));
  });

  it('hosts the Latin and Vietnamese glyph ranges', () => {
    for (const range of ['0-255', '256-511', '7680-7935']) expect(HOSTED_GLYPH_RANGES).toContain(range);
    expect(isHostedGlyphRange('Noto Sans Regular', '7680-7935')).toBe(true);
    expect(isHostedGlyphRange('Noto Sans Regular', '19968-20223')).toBe(false);
    expect(isHostedGlyphRange('Comic Sans', '0-255')).toBe(false);
  });
});
