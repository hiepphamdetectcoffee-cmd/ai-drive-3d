import { describe, expect, it } from 'vitest';
import { distanceToPolylineM, polylineLengthM } from '../geo/wgs84';
import { HANOI_DINH_TIEN_HOANG_ROUTE } from '../geo/fixtures/hanoiRoutes';
import { createTelemetryState, evaluateFreshness, ingestTelemetry, validateTelemetryEvent } from './telemetry';
import { createRoutePlayback, sampleRoutePlayback } from './routePlayback';

const playback = createRoutePlayback({
  route: HANOI_DINH_TIEN_HOANG_ROUTE.points,
  deviceId: 'sim-hanoi-01',
  startTimeIso: '2026-12-01T03:00:00.000Z',
  speedKmh: 30,
  sampleIntervalS: 1,
  signalLoss: { fromS: 20, toS: 32 },
});

describe('Hanoi route fixture', () => {
  it('is real OSM-derived geometry with recorded provenance', () => {
    expect(HANOI_DINH_TIEN_HOANG_ROUTE.points).toHaveLength(28);
    expect(HANOI_DINH_TIEN_HOANG_ROUTE.provenance.source).toBe('https://build.protomaps.com/20261130.pmtiles');
    expect(HANOI_DINH_TIEN_HOANG_ROUTE.provenance.license).toBe('ODbL-1.0');
    expect(polylineLengthM(HANOI_DINH_TIEN_HOANG_ROUTE.points)).toBeCloseTo(846, 0);
  });
});

describe('deterministic WGS84 route playback', () => {
  it('emits schema-valid simulator events on a fixed sample grid', () => {
    const sample = sampleRoutePlayback(playback, 3.4);
    expect(sample.event).not.toBeNull();
    expect(sample.event?.timestamp).toBe('2026-12-01T03:00:03.000Z');
    expect(sample.event?.source).toBe('simulator');
    expect(validateTelemetryEvent(sample.event, Date.parse('2026-12-01T03:00:03.000Z')).ok).toBe(true);
  });

  it('places every emitted fix on the route with heading following the route', () => {
    for (let second = 0; second < 90; second += 1) {
      const { event } = sampleRoutePlayback(playback, second);
      if (!event) continue;
      const match = distanceToPolylineM({ lng: event.longitude, lat: event.latitude }, HANOI_DINH_TIEN_HOANG_ROUTE.points);
      expect(match.offsetM).toBeLessThan(0.5);
    }
    // The first leg of Phố Đinh Tiên Hoàng runs roughly north; the final leg runs west.
    expect(sampleRoutePlayback(playback, 5).event?.heading_deg).toBeLessThan(20);
    expect(sampleRoutePlayback(playback, 100).event?.heading_deg).toBeGreaterThan(260);
  });

  it('advances 30 km/h × elapsed time along the route and stops at its end', () => {
    expect(sampleRoutePlayback(playback, 10).routeDistanceM).toBeCloseTo(83.33, 1);
    const end = sampleRoutePlayback(playback, 200);
    expect(end.arrived).toBe(true);
    expect(end.routeDistanceM).toBeCloseTo(playback.routeLengthM, 6);
    expect(end.event?.speed_kmh).toBe(0);
  });

  it('withholds fixes during the simulated signal loss and resumes afterwards', () => {
    expect(sampleRoutePlayback(playback, 19.9).event).not.toBeNull();
    expect(sampleRoutePlayback(playback, 20).event).toBeNull();
    expect(sampleRoutePlayback(playback, 31.9).event).toBeNull();
    expect(sampleRoutePlayback(playback, 32).event).not.toBeNull();
  });

  it('never leaks a withheld fix through accumulated clock error just below the loss window', () => {
    // 19.99999999999 snaps to the 20 s grid fix, which lies inside the loss window.
    expect(sampleRoutePlayback(playback, 19.99999999999).event).toBeNull();
  });

  it('drives the ingest policy to stale/lost during signal loss without moving the last fix', () => {
    let state = createTelemetryState();
    let lastLatitude = 0;
    for (let tenth = 0; tenth <= 300; tenth += 1) {
      const elapsed = tenth / 10;
      const { event } = sampleRoutePlayback(playback, elapsed);
      const nowMs = Date.parse('2026-12-01T03:00:00.000Z') + elapsed * 1000;
      if (event) state = ingestTelemetry(state, event, nowMs).state;
      if (elapsed === 19.9) lastLatitude = state.lastValid?.latitude ?? 0;
      if (elapsed === 23) expect(evaluateFreshness(state, nowMs)).toBe('stale');
      if (elapsed === 30) {
        expect(evaluateFreshness(state, nowMs)).toBe('lost');
        expect(state.lastValid?.latitude).toBe(lastLatitude);
      }
    }
  });

  it('replays identically', () => {
    const replay = createRoutePlayback({ ...playback.options });
    for (const elapsed of [0, 7.5, 19, 33, 64.2, 150]) {
      expect(sampleRoutePlayback(replay, elapsed)).toEqual(sampleRoutePlayback(playback, elapsed));
    }
  });
});
