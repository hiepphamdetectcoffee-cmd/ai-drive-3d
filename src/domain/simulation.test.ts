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
  distanceToRoute,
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
  it('starts at the scenario speed, advances fixed simulation time, pauses and resumes', () => {
    const initial = createInitialState('S01');
    expect(initial.vehicle.speedKmh).toBe(0);
    const started = startSimulation(initial);
    expect(started.vehicle.speedKmh).toBe(48);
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

  it('S02 follows its right-turn geometry and heading matches the direction of travel', () => {
    const beforeFinalTick = runFor('S02', 4.9);
    const state = runFor('S02', 5);
    expect(state.events.some((event) => event.id === 'S02-turn')).toBe(true);
    expect(state.vehicle.headingRad).toBeGreaterThan(1.4);
    expect(state.vehicle.position.x).toBeGreaterThan(8);

    const dx = state.vehicle.position.x - beforeFinalTick.vehicle.position.x;
    const dz = state.vehicle.position.z - beforeFinalTick.vehicle.position.z;
    const forwardX = Math.sin(state.vehicle.headingRad);
    const forwardZ = -Math.cos(state.vehicle.headingRad);
    expect(dx * forwardX + dz * forwardZ).toBeGreaterThan(0);
    expect(Math.abs(dx * forwardZ - dz * forwardX)).toBeLessThan(0.01);
  });

  it('S03 integrates lead-vehicle movement using its simulated speed', () => {
    const initial = createInitialState('S03');
    const state = stepSimulation(startSimulation(initial), 1);
    const leadBefore = initial.trafficObjects.find((object) => object.id === 'lead-car')!;
    const leadAfter = state.trafficObjects.find((object) => object.id === 'lead-car')!;
    const distance = Math.hypot(leadAfter.position.x - leadBefore.position.x, leadAfter.position.z - leadBefore.position.z);

    expect(leadAfter.speedKmh).toBeLessThan(34);
    expect(distance).toBeCloseTo(leadAfter.speedKmh / 3.6, 6);
  });

  it('S04 integrates the motorcycle alongside the ego vehicle', () => {
    const initial = createInitialState('S04');
    const state = runFor('S04', 2);
    const motorcycleBefore = initial.trafficObjects.find((object) => object.id === 'side-motorcycle')!;
    const motorcycleAfter = state.trafficObjects.find((object) => object.id === 'side-motorcycle')!;
    expect(motorcycleAfter.kind).toBe('motorcycle');
    expect(motorcycleAfter.position.z).toBeLessThan(motorcycleBefore.position.z);
    expect(motorcycleAfter.speedKmh).toBe(state.vehicle.speedKmh);
  });

  it('keeps nearby traffic moving with the simulated route instead of leaving it behind', () => {
    const initial = createInitialState('S01');
    const state = runFor('S01', 120);
    const nearbyBefore = initial.trafficObjects.find((object) => object.id === 'nearby-car')!;
    const nearbyAfter = state.trafficObjects.find((object) => object.id === 'nearby-car')!;

    expect(nearbyAfter.position.x).toBe(nearbyBefore.position.x);
    expect(nearbyAfter.position.z - state.vehicle.position.z).toBeCloseTo(-17, 6);
    expect(nearbyAfter.speedKmh).toBe(state.vehicle.speedKmh);
  });

  it('moves pedestrian traffic while keeping signs and signals stationary', () => {
    const initial = createInitialState('S01');
    const state = stepSimulation(startSimulation(initial), 1);
    const before = new Map(initial.trafficObjects.map((object) => [object.id, object]));
    const after = new Map(state.trafficObjects.map((object) => [object.id, object]));

    expect(after.get('crossing-pedestrian')?.position.x).toBeGreaterThan(before.get('crossing-pedestrian')!.position.x);
    expect(after.get('signal-east')?.position).toEqual(before.get('signal-east')!.position);
    expect(after.get('speed-limit-sign')?.position).toEqual(before.get('speed-limit-sign')!.position);
  });

  it('S05 presents a red light and a structured warning', () => {
    const state = runFor('S05', 1);
    expect(state.trafficObjects.find((object) => object.id === 'signal-east')?.state).toBe('red');
    expect(state.warnings.some((warning) => warning.id === 'S05-red-light')).toBe(true);
  });

  it('S06 keeps the dashboard limit, event and visible sign value in agreement', () => {
    const state = runFor('S06', 4);
    const sign = state.trafficObjects.find((object) => object.kind === 'speed-sign');
    expect(state.vehicle.speedLimitKmh).toBe(40);
    expect(sign?.speedLimitKmh).toBe(40);
    expect(state.events.some((event) => event.id === 'S06-limit-sign')).toBe(true);
  });

  it('S07 activates an overspeed warning once and resolves it when the condition clears', () => {
    const state = runFor('S07', 3);
    const overspeed = state.warnings.find((warning) => warning.deduplicationKey === 'overspeed');
    expect(state.vehicle.speedKmh).toBeGreaterThan(state.vehicle.speedLimitKmh ?? 0);
    expect(state.warnings.filter((warning) => warning.deduplicationKey === 'overspeed')).toHaveLength(1);
    expect(overspeed?.lifecycle).toBe('ACTIVE');

    const slowed = { ...state, vehicle: { ...state.vehicle, speedKmh: 40 } };
    const resolved = stepSimulation(slowed, 0.1).warnings.find((warning) => warning.deduplicationKey === 'overspeed');
    expect(resolved?.lifecycle).toBe('RESOLVED');
    expect(resolved?.resolvedAtSeconds).toBeDefined();
  });

  it('S08 reports GPS loss without claiming a fresh fix', () => {
    const state = runFor('S08', 6);
    expect(state.vehicle.gpsAvailable).toBe(false);
    expect(state.navigation.status).toBe('GPS_LOST');
    expect(state.warnings.some((warning) => warning.id === 'S08-gps-loss')).toBe(true);
  });

  it('S09 physically leaves the route before reporting geometric deviation', () => {
    const state = runFor('S09', 10);
    const distanceFromRoute = distanceToRoute(state.vehicle.position, state.navigation.routePoints);
    expect(state.navigation.status).toBe('OFF_ROUTE');
    expect(state.vehicle.position.x).toBeGreaterThan(5);
    expect(distanceFromRoute).toBeGreaterThan(5);
    expect(state.warnings.some((warning) => warning.id === 'S09-deviation' && warning.lifecycle === 'ACTIVE')).toBe(true);
  });

  it('S10 stops exactly at arrival and preserves terminal invariants on later ticks', () => {
    const initial = createInitialState('S10');
    expect(initial.navigation.remainingDistanceKm).toBe(0.1);
    expect(initial.navigation.distanceToManeuverM).toBe(100);
    expect(initial.navigation.etaMinutes).toBe(1);

    const state = runFor('S10', 12);
    const afterArrival = stepSimulation(state, 10);
    expect(state.navigation.status).toBe('ARRIVED');
    expect(state.navigation.remainingDistanceKm).toBe(0);
    expect(state.navigation.routeProgress).toBe(1);
    expect(state.navigation.distanceToManeuverM).toBe(0);
    expect(state.vehicle.speedKmh).toBe(0);
    expect(state.vehicle.position.z).toBeCloseTo(-100, 4);
    expect(afterArrival.vehicle.position).toEqual(state.vehicle.position);
    expect(afterArrival.vehicle.speedKmh).toBe(0);
    expect(afterArrival.events.filter((event) => event.id === 'S10-arrival')).toHaveLength(1);
    expect(selectScenario(state, 'S01').navigation.status).toBe('NAVIGATING');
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

  it('keeps the route anchored while the vehicle advances', () => {
    const initial = createInitialState('S02');
    const routeBefore = structuredClone(initial.navigation.routePoints);
    const advanced = stepSimulation(startSimulation(initial), 2);
    expect(advanced.vehicle.position).not.toEqual(initial.vehicle.position);
    expect(advanced.navigation.routePoints).toEqual(routeBefore);
  });

  it('continues reporting positive distance to the next straight-road maneuver', () => {
    const state = runFor('S01', 120);
    expect(state.navigation.remainingDistanceKm).toBeGreaterThan(0);
    expect(state.navigation.routeProgress).toBeCloseTo(1 - state.navigation.remainingDistanceKm / 4.2, 10);
    expect(state.navigation.distanceToManeuverM).toBeGreaterThan(0);
    expect(state.navigation.distanceToManeuverM).toBeLessThan(420);
  });

  it('keeps displayed progress consistent with remaining distance near the route end', () => {
    const state = runFor('S01', 284.4);
    const remainingMeters = Math.round(state.navigation.remainingDistanceKm * 1000);
    const displayedPercent = Math.floor(state.navigation.routeProgress * 100);

    expect(remainingMeters).toBe(408);
    expect(state.navigation.routeProgress).toBeCloseTo(1 - state.navigation.remainingDistanceKm / 4.2, 10);
    expect(displayedPercent).toBe(90);
    expect(displayedPercent).not.toBe(98);
  });

  it('resolves a red-light warning after the simulated vehicle stops', () => {
    const state = runFor('S05', 4);
    expect(state.vehicle.speedKmh).toBe(0);
    expect(state.warnings.find((warning) => warning.id === 'S05-red-light')?.lifecycle).toBe('RESOLVED');
  });

  it('expires informational sign warnings and deduplicates scenario events', () => {
    const state = runFor('S06', 12);
    expect(state.events.filter((event) => event.id === 'S06-limit-sign')).toHaveLength(1);
    expect(state.warnings.filter((warning) => warning.deduplicationKey === 'speed-limit-sign')).toHaveLength(1);
    expect(state.warnings.find((warning) => warning.deduplicationKey === 'speed-limit-sign')?.lifecycle).toBe('EXPIRED');
  });
});
