import { describe, expect, it } from 'vitest';
import {
  distanceToPolylineM,
  haversineDistanceM,
  initialBearingDeg,
  polylineLengthM,
  sampleAlongPolyline,
} from './wgs84';
import type { LngLat } from './wgs84';

// One degree of latitude on the mean-radius sphere (6,371,008.8 m) is 111,195.08 m.
const ONE_DEGREE_LAT_M = 111_195.08;

describe('WGS84 geometry', () => {
  it('measures great-circle distance on the mean-radius sphere', () => {
    expect(haversineDistanceM({ lng: 105.85, lat: 21 }, { lng: 105.85, lat: 22 })).toBeCloseTo(ONE_DEGREE_LAT_M, 0);
    expect(haversineDistanceM({ lng: 105.85, lat: 21.02 }, { lng: 105.85, lat: 21.02 })).toBe(0);
  });

  it('reports compass bearings clockwise from true north in [0, 360)', () => {
    const origin = { lng: 105.85, lat: 21.02 };
    expect(initialBearingDeg(origin, { lng: 105.85, lat: 21.03 })).toBeCloseTo(0, 6);
    expect(initialBearingDeg(origin, { lng: 105.86, lat: 21.02 })).toBeCloseTo(90, 2);
    expect(initialBearingDeg(origin, { lng: 105.85, lat: 21.01 })).toBeCloseTo(180, 6);
    expect(initialBearingDeg(origin, { lng: 105.84, lat: 21.02 })).toBeCloseTo(270, 2);
  });

  const lShape: LngLat[] = [
    { lng: 105.85, lat: 21.02 },
    { lng: 105.85, lat: 21.021 },
    { lng: 105.849, lat: 21.021 },
  ];

  it('samples position and heading by distance along a polyline, clamped to its ends', () => {
    const length = polylineLengthM(lShape);
    const northLeg = haversineDistanceM(lShape[0], lShape[1]);
    expect(length).toBeCloseTo(northLeg + haversineDistanceM(lShape[1], lShape[2]), 6);

    const midNorth = sampleAlongPolyline(lShape, northLeg / 2);
    expect(midNorth.position.lat).toBeCloseTo(21.0205, 6);
    expect(midNorth.headingDeg).toBeCloseTo(0, 4);
    expect(midNorth.segmentIndex).toBe(0);

    const onWestLeg = sampleAlongPolyline(lShape, northLeg + 10);
    expect(onWestLeg.headingDeg).toBeCloseTo(270, 1);
    expect(onWestLeg.segmentIndex).toBe(1);

    expect(sampleAlongPolyline(lShape, -50).position).toEqual(lShape[0]);
    const end = sampleAlongPolyline(lShape, length + 50);
    expect(end.position).toEqual(lShape[2]);
    expect(end.distanceM).toBeCloseTo(length, 6);
  });

  it('measures perpendicular offset from a polyline and the matched route distance', () => {
    const eastOfNorthLeg = { lng: 105.8501, lat: 21.0205 };
    const match = distanceToPolylineM(eastOfNorthLeg, lShape);
    // 0.0001° of longitude at 21.0205° N ≈ 10.38 m.
    expect(match.offsetM).toBeCloseTo(10.38, 1);
    expect(match.alongM).toBeCloseTo(haversineDistanceM(lShape[0], lShape[1]) / 2, 0);
  });
});
