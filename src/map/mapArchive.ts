/** Map archives the app can serve from its own origin (see public/maps/NOTICE.md). */
export interface MapArchive {
  id: 'vietnam' | 'hoan-kiem';
  path: string;
  label: string;
  bounds: [[number, number], [number, number]];
  minZoom: number;
}

/**
 * All of Vietnam incl. Hoàng Sa and Trường Sa, zoom 5–15 (~0.9 GB). Not in git: fetched from the GitHub
 * Release by `npm run map:fetch` (manifest in public/maps/vietnam.manifest.json).
 */
export const VIETNAM_ARCHIVE: MapArchive = {
  id: 'vietnam',
  path: '/maps/vietnam-20261130.pmtiles',
  label: 'Việt Nam',
  bounds: [[102.14, 6.2], [117.8, 23.4]],
  minZoom: 5,
};

/** Small committed sample (Hoàn Kiếm, zoom 13–15) so the app and tests work without the large download. */
export const HOAN_KIEM_ARCHIVE: MapArchive = {
  id: 'hoan-kiem',
  path: '/maps/hanoi-hoan-kiem.pmtiles',
  label: 'Hoàn Kiếm sample',
  bounds: [[105.834, 21.014], [105.866, 21.04]],
  minZoom: 13,
};

type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

/** Picks the Vietnam archive when it is actually served (PMTiles magic bytes), else the committed sample. */
export const selectMapArchive = async (fetchImpl: FetchLike = (input, init) => fetch(input, init)): Promise<MapArchive> => {
  try {
    const response = await fetchImpl(VIETNAM_ARCHIVE.path, { headers: { Range: 'bytes=0-6' } });
    if (!response.ok) return HOAN_KIEM_ARCHIVE;
    const magic = new TextDecoder().decode((await response.arrayBuffer()).slice(0, 7));
    return magic === 'PMTiles' ? VIETNAM_ARCHIVE : HOAN_KIEM_ARCHIVE;
  } catch {
    return HOAN_KIEM_ARCHIVE;
  }
};
