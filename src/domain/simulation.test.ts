import { describe, expect, it } from 'vitest';
import {
  createInitialState,
  pauseSimulation,
  resumeSimulation,
  selectScenario,
  setFullscreen,
  setPlaybackRate,
  setTheme,
  setVisualizationMode,
  startSimulation,
  stepSimulation,
} from './simulation';
import type { ScenarioId } from './types';

const runFor = (scenario: ScenarioId, durationSeconds: number, stepSeconds = 0.1) => {
  let state = startSimulation(createInitialState(scenario));
  const steps = Math.round(durationSeconds / stepSeconds);
  for (let index = 0; index < steps; index += 1) {
    state = stepSimulation(state, stepSeconds);
  }
  return state;
};

describe('deterministic simulation lifecycle', () => {
  it('starts, advances fixed simulation time, pauses and resumes', () => {
    const initial = createInitialState('S01');
    const started = startSimulation(initial);
    const advanced = stepSimulation(started, 1);
    const paused = pauseSimulation(advanced);

    expect(advanced.clock.elapsedSeconds).toBe(1);
    expect(advanced.vehicle.position.z).toBeLessThan(initial.vehicle.position.z);
    expect(stepSimulation(paused, 1)).toBe(paused);
    expect(resumeSimulation(paused).clock.status).toBe('running');
  });

  it('applies playback rate deterministically and clamps unsupported rates', () => {
    const initial = setPlaybackRate(createInitialState('S01'), 2);
    const advanced = stepSimulation(startSimulation(initial), 0.5);
    expect(advanced.clock.elapsedSeconds).toBe(1);
    expect(setPlaybackRate(initial, 20).clock.playbackRate).toBe(4);
    expect(setPlaybackRate(initial, 0).clock.playbackRate).toBe(0.25);
  });

  it('replays the same scenario identically for the same fixed deltas', () => {
    expect(runFor('S02', 8)).toEqual(runFor('S02', 8));
  });

  it('resets the selected scenario without losing presentation preferences', () => {
    const initial = setVisualizationMode(setTheme(createInitialState('S01'), 'day'), 'navigation');
    const switched = selectScenario(initial, 'S04');
    expect(switched.scenario.id).toBe('S04');
    expect(switched.clock.elapsedSeconds).toBe(0);
    expect(switched.camera.visualizationMode).toBe('navigation');
    expect(switched.camera.theme).toBe('day');
  });
});

describe('required reproducible scenarios', () => {
  it('S01 drives straight with a stable heading', () => {
    const state = runFor('S01', 4);
    expect(state.vehicle.position.z).toBeLessThan(0);
    expect(state.vehicle.headingRad).toBe(0);
  });

  it('S02 emits a turn and changes heading smoothly', () => {
    const state = runFor('S02', 5);
    expect(state.events.some((event) => event.id === 'S02-turn')).toBe(true);
    expect(state.vehicle.headingRad).toBeGreaterThan(0);
  });

  it('S03 slows the lead vehicle ahead', () => {
    const state = runFor('S03', 5);
    expect(state.trafficObjects.find((object) => object.id === 'lead-car')?.speedKmh).toBeLessThan(25);
  });

  it('S04 includes a moving motorcycle beside the ego vehicle', () => {
    const state = runFor('S04', 2);
    expect(state.trafficObjects.some((object) => object.id === 'side-motorcycle' && object.kind === 'motorcycle')).toBe(true);
  });

  it('S05 presents a red light and a structured warning', () => {
    const state = runFor('S05', 1);
    expect(state.trafficObjects.find((object) => object.id === 'signal-east')?.state).toBe('red');
    expect(state.warnings.some((warning) => warning.id === 'S05-red-light')).toBe(true);
  });

  it('S06 changes the synthetic limit at the sign event', () => {
    const state = runFor('S06', 4);
    expect(state.vehicle.speedLimitKmh).toBe(40);
    expect(state.events.some((event) => event.id === 'S06-limit-sign')).toBe(true);
  });

  it('S07 emits one deduplicated overspeed warning', () => {
    const state = runFor('S07', 3);
    expect(state.vehicle.speedKmh).toBeGreaterThan(state.vehicle.speedLimitKmh ?? 0);
    expect(state.warnings.filter((warning) => warning.deduplicationKey === 'overspeed').length).toBe(1);
  });

  it('S08 reports GPS loss without claiming a fresh fix', () => {
    const state = runFor('S08', 6);
    expect(state.vehicle.gpsAvailable).toBe(false);
    expect(state.navigation.status).toBe('GPS_LOST');
    expect(state.warnings.some((warning) => warning.id === 'S08-gps-loss')).toBe(true);
  });

  it('S09 emits route deviation state and warning', () => {
    const state = runFor('S09', 5);
    expect(state.navigation.status).toBe('OFF_ROUTE');
    expect(state.warnings.some((warning) => warning.id === 'S09-deviation')).toBe(true);
  });

  it('S10 starts with a consistent short route and arrives deterministically', () => {
    const initial = createInitialState('S10');
    expect(initial.navigation.remainingDistanceKm).toBe(0.1);
    expect(initial.navigation.distanceToManeuverM).toBe(100);
    expect(initial.navigation.etaMinutes).toBe(1);

    const state = runFor('S10', 12);
    expect(state.navigation.status).toBe('ARRIVED');
    expect(state.events.some((event) => event.id === 'S10-arrival')).toBe(true);
  });
});

describe('presentation state isolation and warnings', () => {
  it('preserves simulation values while changing visual modes and theme', () => {
    const state = runFor('S07', 2);
    const navigation = setVisualizationMode(state, 'navigation');
    const overview = setVisualizationMode(navigation, 'overview');
    const day = setTheme(overview, 'day');
    const fullscreen = setFullscreen(day, true);

    expect(fullscreen.clock).toEqual(state.clock);
    expect(fullscreen.vehicle).toEqual(state.vehicle);
    expect(fullscreen.navigation).toEqual(state.navigation);
    expect(fullscreen.trafficObjects).toEqual(state.trafficObjects);
    expect(fullscreen.warnings).toEqual(state.warnings);
    expect(fullscreen.camera).toEqual({ ...state.camera, visualizationMode: 'overview', theme: 'day', fullscreen: true });
  });

  it('deduplicates scenario events and warning identities across multiple ticks', () => {
    const state = runFor('S06', 10);
    expect(state.events.filter((event) => event.id === 'S06-limit-sign')).toHaveLength(1);
    expect(state.warnings.filter((warning) => warning.deduplicationKey === 'speed-limit-sign')).toHaveLength(1);
  });
});
