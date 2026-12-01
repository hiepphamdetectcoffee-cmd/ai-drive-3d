import { describe, expect, it } from 'vitest';
import { haversineDistanceM } from '../domain/geo/wgs84';
import { LOCAL_VIEW, localViewBounds, shouldRecenterLocalView } from './localView';

const hoanKiem = { lng: 105.8532, lat: 21.0255 };

describe('local map view around the GPS position', () => {
  it('limits the view to a box of the configured radius around the anchor', () => {
    const [[west, south], [east, north]] = localViewBounds(hoanKiem, 2000);
    expect(haversineDistanceM(hoanKiem, { lng: hoanKiem.lng, lat: north })).toBeCloseTo(2000, -1);
    expect(haversineDistanceM(hoanKiem, { lng: hoanKiem.lng, lat: south })).toBeCloseTo(2000, -1);
    expect(haversineDistanceM(hoanKiem, { lng: east, lat: hoanKiem.lat })).toBeCloseTo(2000, -1);
    expect(haversineDistanceM(hoanKiem, { lng: west, lat: hoanKiem.lat })).toBeCloseTo(2000, -1);
  });

  it('never reaches far-away areas such as the Hoàng Sa or Trường Sa archipelagos', () => {
    const [[west, south], [east, north]] = localViewBounds(hoanKiem, LOCAL_VIEW.radiusM);
    expect(east).toBeLessThan(106);
    expect(south).toBeGreaterThan(20.9);
    expect(west).toBeGreaterThan(105.7);
    expect(north).toBeLessThan(21.1);
    expect(LOCAL_VIEW.minZoom).toBeGreaterThanOrEqual(15);
  });

  it('moves the window only after the vehicle has travelled a meaningful distance', () => {
    const near = { lng: hoanKiem.lng, lat: hoanKiem.lat + 0.001 }; // ~111 m
    const far = { lng: hoanKiem.lng, lat: hoanKiem.lat + 0.003 }; // ~334 m
    expect(shouldRecenterLocalView(hoanKiem, near)).toBe(false);
    expect(shouldRecenterLocalView(hoanKiem, far)).toBe(true);
  });
});
