import { describe, expect, it } from 'vitest';
import {
  createGeoPlaybackState,
  H01_SIGNAL_LOSS,
  pauseGeoPlayback,
  resetGeoPlayback,
  setGeoPlaybackRate,
  startGeoPlayback,
  stepGeoPlayback,
} from './geoPlayback';
import type { GeoPlaybackState } from './geoPlayback';

const runTo = (elapsedTargetS: number, stepS = 0.05) => {
  let state = startGeoPlayback(createGeoPlaybackState());
  // Stops early when playback completes (arrival stops the clock).
  while (state.status === 'running' && state.elapsedS < elapsedTargetS - 1e-9) state = stepGeoPlayback(state, stepS);
  return state;
};

describe('H01 geographic playback state', () => {
  it('starts idle with no fix and does not claim a position', () => {
    const state = createGeoPlaybackState();
    expect(state.status).toBe('idle');
    expect(state.freshness).toBe('lost');
    expect(state.telemetry.lastValid).toBeNull();
    expect(stepGeoPlayback(state, 1)).toBe(state);
  });

  it('navigates from received telemetry and reports progress along the OSM route', () => {
    const state = runTo(10);
    expect(state.freshness).toBe('current');
    expect(state.navigation.status).toBe('NAVIGATING');
    // 1 Hz fixes at 30 km/h: the 10 s fix is 83.3 m along the route.
    expect(state.navigation.routeDistanceM).toBeCloseTo(83.33, 0);
    expect(state.navigation.remainingM).toBeCloseTo(state.routeLengthM - 83.33, 0);
    expect(state.navigation.progress).toBeCloseTo(83.33 / state.routeLengthM, 2);
  });

  it('turns stale then GPS_LOST during the simulated signal loss and holds the last fix', () => {
    const beforeLoss = runTo(H01_SIGNAL_LOSS.fromS - 0.05);
    const stale = runTo(H01_SIGNAL_LOSS.fromS + 4);
    const lost = runTo(H01_SIGNAL_LOSS.fromS + 11);
    expect(stale.freshness).toBe('stale');
    expect(stale.navigation.status).toBe('NAVIGATING');
    expect(lost.freshness).toBe('lost');
    expect(lost.navigation.status).toBe('GPS_LOST');
    expect(lost.telemetry.lastValid).toEqual(beforeLoss.telemetry.lastValid);
    expect(lost.navigation.routeDistanceM).toBeCloseTo(beforeLoss.navigation.routeDistanceM, 6);
  });

  it('recovers when fixes resume', () => {
    const recovered = runTo(H01_SIGNAL_LOSS.toS + 1);
    expect(recovered.freshness).toBe('current');
    expect(recovered.navigation.status).toBe('NAVIGATING');
  });

  it('arrives at the route end exactly once and stays there', () => {
    const arrived = runTo(110);
    const later = stepGeoPlayback(arrived, 5);
    expect(arrived.navigation.status).toBe('ARRIVED');
    expect(arrived.navigation.remainingM).toBeLessThan(0.5);
    expect(arrived.navigation.progress).toBe(1);
    expect(later.navigation.status).toBe('ARRIVED');
    expect(later.telemetry.lastValid).toEqual(arrived.telemetry.lastValid);
  });

  it('honours pause, playback rate and reset deterministically', () => {
    const paused = pauseGeoPlayback(runTo(5));
    expect(stepGeoPlayback(paused, 1)).toBe(paused);
    const fast = stepGeoPlayback(setGeoPlaybackRate(startGeoPlayback(createGeoPlaybackState()), 4), 1);
    expect(fast.elapsedS).toBe(4);
    const reset: GeoPlaybackState = resetGeoPlayback(fast);
    expect(reset).toEqual({ ...createGeoPlaybackState(), playbackRate: 4 });
    expect(runTo(37.3)).toEqual(runTo(37.3));
  });
});
