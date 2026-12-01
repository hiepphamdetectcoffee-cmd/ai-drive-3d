import { describe, expect, it } from 'vitest';
import { HOAN_KIEM_ARCHIVE, selectMapArchive, VIETNAM_ARCHIVE } from './mapArchive';

const responseWith = (status: number, body: string) => new Response(body, { status });

describe('map archive selection', () => {
  it('uses the full Vietnam archive when its PMTiles header is served', async () => {
    const requests: { url: string; range: string | null }[] = [];
    const archive = await selectMapArchive(async (url, init) => {
      requests.push({ url: String(url), range: new Headers(init?.headers).get('Range') });
      return responseWith(206, 'PMTiles');
    });
    expect(archive).toBe(VIETNAM_ARCHIVE);
    expect(requests).toEqual([{ url: VIETNAM_ARCHIVE.path, range: 'bytes=0-6' }]);
  });

  it('falls back to the committed Hoàn Kiếm sample when the Vietnam archive is missing', async () => {
    // Vite's dev server answers unknown paths with index.html and status 200, so the magic bytes decide.
    expect(await selectMapArchive(async () => responseWith(200, '<!doctype html>'))).toBe(HOAN_KIEM_ARCHIVE);
    expect(await selectMapArchive(async () => responseWith(404, 'Not found'))).toBe(HOAN_KIEM_ARCHIVE);
    expect(await selectMapArchive(async () => { throw new TypeError('offline'); })).toBe(HOAN_KIEM_ARCHIVE);
  });

  it('describes coverage, bounds and zoom limits for each archive', () => {
    expect(VIETNAM_ARCHIVE.minZoom).toBe(5);
    expect(HOAN_KIEM_ARCHIVE.minZoom).toBe(13);
    const [[west, south], [east, north]] = VIETNAM_ARCHIVE.bounds;
    // Covers Hà Giang in the north, Cà Mau in the south, and the Trường Sa archipelago in the east.
    expect(north).toBeGreaterThan(23.3);
    expect(south).toBeLessThan(8.6);
    expect(west).toBeLessThan(102.2);
    expect(east).toBeGreaterThan(117);
  });
});
