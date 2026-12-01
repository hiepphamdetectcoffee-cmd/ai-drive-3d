import { EARTH_MEAN_RADIUS_M, haversineDistanceM } from '../domain/geo/wgs84';
import type { LngLat } from '../domain/geo/wgs84';

/**
 * The map is only viewable around the vehicle's GPS position, never as a whole country (owner decision
 * 2026-12-01, because of sensitive areas such as Hoàng Sa and Trường Sa; see KNOWN_ISSUES R-17).
 */
export const LOCAL_VIEW = {
  /** Half-width of the viewable square around the anchor. */
  radiusM: 2000,
  /** No zooming out past this level. */
  minZoom: 15,
  /** The window follows the vehicle once it has moved this far from the current anchor. */
  recenterAfterM: 250,
} as const;

export const localViewBounds = (anchor: LngLat, radiusM: number = LOCAL_VIEW.radiusM): [[number, number], [number, number]] => {
  const dLat = (radiusM / EARTH_MEAN_RADIUS_M) * (180 / Math.PI);
  const dLng = dLat / Math.cos((anchor.lat * Math.PI) / 180);
  return [[anchor.lng - dLng, anchor.lat - dLat], [anchor.lng + dLng, anchor.lat + dLat]];
};

export const shouldRecenterLocalView = (anchor: LngLat, position: LngLat, thresholdM: number = LOCAL_VIEW.recenterAfterM) =>
  haversineDistanceM(anchor, position) > thresholdM;
