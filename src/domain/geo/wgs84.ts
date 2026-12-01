/**
 * Pure WGS84 geometry for route playback and matching. Spherical model (mean Earth radius);
 * adequate for city-scale navigation display, not for survey-grade measurement.
 */
export interface LngLat {
  lng: number;
  lat: number;
}

export const EARTH_MEAN_RADIUS_M = 6_371_008.8;

const toRad = (degrees: number) => (degrees * Math.PI) / 180;
const toDeg = (radians: number) => (radians * 180) / Math.PI;
const normalizeBearing = (degrees: number) => ((degrees % 360) + 360) % 360;

export const haversineDistanceM = (a: LngLat, b: LngLat): number => {
  const phi1 = toRad(a.lat);
  const phi2 = toRad(b.lat);
  const dPhi = phi2 - phi1;
  const dLambda = toRad(b.lng - a.lng);
  const h = Math.sin(dPhi / 2) ** 2 + Math.cos(phi1) * Math.cos(phi2) * Math.sin(dLambda / 2) ** 2;
  return 2 * EARTH_MEAN_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)));
};

/** Initial great-circle bearing from `a` to `b`, degrees clockwise from true north in [0, 360). */
export const initialBearingDeg = (a: LngLat, b: LngLat): number => {
  const phi1 = toRad(a.lat);
  const phi2 = toRad(b.lat);
  const dLambda = toRad(b.lng - a.lng);
  const y = Math.sin(dLambda) * Math.cos(phi2);
  const x = Math.cos(phi1) * Math.sin(phi2) - Math.sin(phi1) * Math.cos(phi2) * Math.cos(dLambda);
  return normalizeBearing(toDeg(Math.atan2(y, x)));
};

export const polylineLengthM = (points: readonly LngLat[]): number => {
  let length = 0;
  for (let index = 1; index < points.length; index += 1) length += haversineDistanceM(points[index - 1], points[index]);
  return length;
};

export interface PolylineSample {
  position: LngLat;
  headingDeg: number;
  segmentIndex: number;
  /** Distance along the polyline after clamping to [0, length]. */
  distanceM: number;
}

/** Position and heading at `distanceM` along the polyline, clamped to its ends. */
export const sampleAlongPolyline = (points: readonly LngLat[], distanceM: number): PolylineSample => {
  if (points.length === 0) throw new Error('Cannot sample an empty polyline');
  if (points.length === 1) return { position: { ...points[0] }, headingDeg: 0, segmentIndex: 0, distanceM: 0 };
  const lastSegment = points.length - 2;
  if (distanceM <= 0) {
    return { position: { ...points[0] }, headingDeg: initialBearingDeg(points[0], points[1]), segmentIndex: 0, distanceM: 0 };
  }
  let travelled = 0;
  for (let index = 0; index <= lastSegment; index += 1) {
    const start = points[index];
    const end = points[index + 1];
    const segmentLength = haversineDistanceM(start, end);
    if (travelled + segmentLength >= distanceM && segmentLength > 0) {
      const t = (distanceM - travelled) / segmentLength;
      return {
        position: { lng: start.lng + (end.lng - start.lng) * t, lat: start.lat + (end.lat - start.lat) * t },
        headingDeg: initialBearingDeg(start, end),
        segmentIndex: index,
        distanceM,
      };
    }
    travelled += segmentLength;
  }
  return {
    position: { ...points[points.length - 1] },
    headingDeg: initialBearingDeg(points[lastSegment], points[lastSegment + 1]),
    segmentIndex: lastSegment,
    distanceM: travelled,
  };
};

export interface PolylineMatch {
  /** Perpendicular distance from the point to the closest polyline segment. */
  offsetM: number;
  /** Distance along the polyline to the matched foot point. */
  alongM: number;
  segmentIndex: number;
}

/** Closest-segment match using a local equirectangular projection around each segment. */
export const distanceToPolylineM = (point: LngLat, points: readonly LngLat[]): PolylineMatch => {
  let best: PolylineMatch = { offsetM: Number.POSITIVE_INFINITY, alongM: 0, segmentIndex: 0 };
  let travelled = 0;
  for (let index = 0; index < points.length - 1; index += 1) {
    const start = points[index];
    const end = points[index + 1];
    const metresPerDegLat = (Math.PI / 180) * EARTH_MEAN_RADIUS_M;
    const metresPerDegLng = metresPerDegLat * Math.cos(toRad((start.lat + end.lat) / 2));
    const ex = (end.lng - start.lng) * metresPerDegLng;
    const ey = (end.lat - start.lat) * metresPerDegLat;
    const px = (point.lng - start.lng) * metresPerDegLng;
    const py = (point.lat - start.lat) * metresPerDegLat;
    const lengthSquared = ex * ex + ey * ey;
    const t = lengthSquared === 0 ? 0 : Math.max(0, Math.min(1, (px * ex + py * ey) / lengthSquared));
    const offsetM = Math.hypot(px - ex * t, py - ey * t);
    const segmentLength = haversineDistanceM(start, end);
    if (offsetM < best.offsetM) best = { offsetM, alongM: travelled + segmentLength * t, segmentIndex: index };
    travelled += segmentLength;
  }
  return best;
};
