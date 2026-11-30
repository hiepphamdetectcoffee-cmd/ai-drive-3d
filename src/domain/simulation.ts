import type {
  ScenarioDefinition,
  ScenarioId,
  SimulationEvent,
  SimulationState,
  Theme,
  TrafficObject,
  TrafficWarning,
  VisualizationMode,
} from './types';

export const SCENARIOS: ScenarioDefinition[] = [
  { id: 'S01', title: 'Straight-road cruise', description: 'Stable lane and heading', initialSpeedKmh: 48, speedLimitKmh: null, destination: 'Riverside District', nextManeuver: 'Continue straight' },
  { id: 'S02', title: 'Intersection turn', description: 'A gradual turn through a synthetic junction', initialSpeedKmh: 38, speedLimitKmh: 40, destination: 'Old Quarter', nextManeuver: 'Turn right' },
  { id: 'S03', title: 'Slowing lead vehicle', description: 'Follow distance changes as traffic slows', initialSpeedKmh: 38, speedLimitKmh: 50, destination: 'West Lake', nextManeuver: 'Continue straight' },
  { id: 'S04', title: 'Motorcycle alongside', description: 'A motorcycle moves beside the vehicle', initialSpeedKmh: 42, speedLimitKmh: 50, destination: 'Central Market', nextManeuver: 'Keep right' },
  { id: 'S05', title: 'Red traffic light', description: 'A simulated signal and warning', initialSpeedKmh: 30, speedLimitKmh: 40, destination: 'City Centre', nextManeuver: 'Stop at signal' },
  { id: 'S06', title: 'Speed-limit sign', description: 'A synthetic speed limit becomes active', initialSpeedKmh: 45, speedLimitKmh: null, destination: 'North Gate', nextManeuver: 'Continue straight' },
  { id: 'S07', title: 'Simulated overspeed', description: 'A deduplicated speed warning', initialSpeedKmh: 72, speedLimitKmh: 50, destination: 'Garden Avenue', nextManeuver: 'Reduce speed' },
  { id: 'S08', title: 'GPS signal loss', description: 'Position source becomes unavailable', initialSpeedKmh: 40, speedLimitKmh: 50, destination: 'East Bridge', nextManeuver: 'Signal unavailable' },
  { id: 'S09', title: 'Route deviation', description: 'The simulated vehicle leaves its route', initialSpeedKmh: 42, speedLimitKmh: 50, destination: 'South Park', nextManeuver: 'Route deviation' },
  { id: 'S10', title: 'Destination arrival', description: 'A short deterministic trip reaches its destination', initialSpeedKmh: 35, speedLimitKmh: 40, destination: 'Arrival Point', nextManeuver: 'Arrive at destination' },
];

const definitionFor = (id: ScenarioId) => SCENARIOS.find((scenario) => scenario.id === id)!;

const createTraffic = (scenarioId: ScenarioId): TrafficObject[] => {
  const objects: TrafficObject[] = [
    { id: 'nearby-car', kind: 'vehicle', position: { x: 1.8, z: -17 }, headingRad: 0, speedKmh: 32 },
    { id: 'crossing-pedestrian', kind: 'pedestrian', position: { x: 6.2, z: -25 }, headingRad: Math.PI / 2, speedKmh: 4 },
    { id: 'signal-east', kind: 'traffic-light', position: { x: 5.8, z: -39 }, headingRad: 0, speedKmh: 0, state: scenarioId === 'S05' ? 'red' : 'green' },
    { id: 'speed-limit-sign', kind: 'speed-sign', position: { x: -6.8, z: -31 }, headingRad: 0, speedKmh: 0, state: 'visible' },
  ];
  if (scenarioId === 'S03') {
    objects.push({ id: 'lead-car', kind: 'vehicle', position: { x: 0, z: -13 }, headingRad: 0, speedKmh: 34 });
  }
  if (scenarioId === 'S04') {
    objects.push({ id: 'side-motorcycle', kind: 'motorcycle', position: { x: -2, z: -3 }, headingRad: 0, speedKmh: 44 });
  }
  return objects;
};

export const createInitialState = (scenarioId: ScenarioId): SimulationState => {
  const scenario = definitionFor(scenarioId);
  return {
    clock: { elapsedSeconds: 0, status: 'idle', playbackRate: 1 },
    vehicle: {
      position: { x: 0, z: 0 },
      headingRad: 0,
      speedKmh: scenario.initialSpeedKmh,
      speedLimitKmh: scenario.speedLimitKmh,
      gpsAvailable: true,
    },
    navigation: {
      status: 'NAVIGATING',
      routeProgress: 0,
      nextManeuver: scenario.nextManeuver,
      distanceToManeuverM: scenarioId === 'S10' ? 100 : 420,
      destination: scenario.destination,
      remainingDistanceKm: scenarioId === 'S10' ? 0.1 : 4.2,
      etaMinutes: scenarioId === 'S10' ? 1 : 9,
    },
    trafficObjects: createTraffic(scenarioId),
    warnings: [],
    events: [],
    scenario: { id: scenario.id, title: scenario.title, elapsedSeconds: 0 },
    camera: { visualizationMode: 'driving', theme: 'night', fullscreen: false },
  };
};

export const startSimulation = (state: SimulationState): SimulationState => ({
  ...state,
  clock: { ...state.clock, status: 'running' },
});

export const pauseSimulation = (state: SimulationState): SimulationState => ({
  ...state,
  clock: { ...state.clock, status: 'paused' },
});

export const resumeSimulation = (state: SimulationState): SimulationState => ({
  ...state,
  clock: { ...state.clock, status: 'running' },
});

export const selectScenario = (state: SimulationState, scenarioId: ScenarioId): SimulationState => ({
  ...createInitialState(scenarioId),
  camera: state.camera,
  clock: { ...createInitialState(scenarioId).clock, playbackRate: state.clock.playbackRate },
});

export const setPlaybackRate = (state: SimulationState, playbackRate: number): SimulationState => ({
  ...state,
  clock: { ...state.clock, playbackRate: Math.min(4, Math.max(0.25, playbackRate)) },
});

export const setVisualizationMode = (state: SimulationState, visualizationMode: VisualizationMode): SimulationState => ({
  ...state,
  camera: { ...state.camera, visualizationMode },
});

export const setTheme = (state: SimulationState, theme: Theme): SimulationState => ({
  ...state,
  camera: { ...state.camera, theme },
});

export const setFullscreen = (state: SimulationState, fullscreen: boolean): SimulationState => ({
  ...state,
  camera: { ...state.camera, fullscreen },
});

const addEventOnce = (events: SimulationEvent[], event: SimulationEvent): SimulationEvent[] => (
  events.some((existing) => existing.id === event.id) ? events : [...events, event]
);

const addWarningOnce = (warnings: TrafficWarning[], warning: TrafficWarning): TrafficWarning[] => (
  warnings.some((existing) => existing.deduplicationKey === warning.deduplicationKey)
    ? warnings
    : [...warnings, warning]
);

const scenarioEvent = (id: string, kind: string, label: string, atSeconds: number): SimulationEvent => ({
  id,
  kind,
  label,
  atSeconds,
  provenance: 'SIMULATION',
});

const scenarioWarning = (
  id: string,
  kind: string,
  severity: TrafficWarning['severity'],
  message: string,
  deduplicationKey: string,
  atSeconds: number,
): TrafficWarning => ({ id, kind, severity, message, deduplicationKey, startedAtSeconds: atSeconds, provenance: 'SIMULATION' });

const setTrafficObject = (objects: TrafficObject[], id: string, update: Partial<TrafficObject>): TrafficObject[] => (
  objects.map((object) => object.id === id ? { ...object, ...update } : object)
);

export const stepSimulation = (state: SimulationState, deltaSeconds: number): SimulationState => {
  if (state.clock.status !== 'running' || !Number.isFinite(deltaSeconds) || deltaSeconds <= 0) return state;

  const dt = deltaSeconds * state.clock.playbackRate;
  const elapsed = state.scenario.elapsedSeconds + dt;
  const scenarioId = state.scenario.id;
  let events = [...state.events];
  let warnings = [...state.warnings];
  let trafficObjects = state.trafficObjects.map((object) => ({ ...object, position: { ...object.position } }));
  let speedKmh = state.vehicle.speedKmh;
  let headingRad = state.vehicle.headingRad;
  let speedLimitKmh = state.vehicle.speedLimitKmh;
  let gpsAvailable = state.vehicle.gpsAvailable;
  let navigationStatus = state.navigation.status;
  let routeProgress = state.navigation.routeProgress;
  let remainingDistanceKm = state.navigation.remainingDistanceKm;
  let nextManeuver = state.navigation.nextManeuver;
  let distanceToManeuverM = state.navigation.distanceToManeuverM;

  if (scenarioId === 'S02' && elapsed >= 1.2) {
    events = addEventOnce(events, scenarioEvent('S02-turn', 'maneuver', 'Turn begins at the synthetic intersection', 1.2));
    headingRad = Math.min(0.72, headingRad + dt * 0.34);
    distanceToManeuverM = Math.max(0, 160 - (elapsed - 1.2) * 24);
    nextManeuver = elapsed < 3.2 ? 'Turn right' : 'Continue on route';
  }
  if (scenarioId === 'S03') {
    const leadSpeed = Math.max(15, 34 - Math.max(0, elapsed - 0.5) * 4.2);
    trafficObjects = setTrafficObject(trafficObjects, 'lead-car', { speedKmh: leadSpeed, position: { x: 0, z: -13 - elapsed * 0.25 } });
    speedKmh = Math.max(18, 38 - Math.max(0, elapsed - 1) * 2.8);
  }
  if (scenarioId === 'S04') {
    trafficObjects = setTrafficObject(trafficObjects, 'side-motorcycle', {
      position: { x: -2 + Math.sin(elapsed * 0.3) * 0.25, z: -3 - (44 / 3.6) * elapsed },
      speedKmh: 44,
    });
  }
  if (scenarioId === 'S05') {
    speedKmh = Math.max(0, 30 - elapsed * 12);
    if (elapsed >= 0.5) {
      events = addEventOnce(events, scenarioEvent('S05-red-light', 'signal', 'Red traffic light ahead', 0.5));
      warnings = addWarningOnce(warnings, scenarioWarning('S05-red-light', 'red-light', 'critical', 'Simulated red light ahead', 'red-light', 0.5));
    }
  }
  if (scenarioId === 'S06' && elapsed >= 2.2) {
    speedLimitKmh = 40;
    events = addEventOnce(events, scenarioEvent('S06-limit-sign', 'speed-limit', 'Synthetic speed limit changes to 40 km/h', 2.2));
    warnings = addWarningOnce(warnings, scenarioWarning('S06-speed-limit', 'speed-limit', 'info', 'SIMULATION speed limit is now 40 km/h', 'speed-limit-sign', 2.2));
  }
  if (scenarioId === 'S07' && elapsed >= 0.1) {
    warnings = addWarningOnce(warnings, scenarioWarning('S07-overspeed', 'overspeed', 'caution', 'Simulated speed is above the synthetic limit', 'overspeed', 0.1));
  }
  if (scenarioId === 'S08' && elapsed >= 2) {
    gpsAvailable = false;
    navigationStatus = 'GPS_LOST';
    events = addEventOnce(events, scenarioEvent('S08-gps-loss', 'gps', 'Simulated GPS signal lost', 2));
    warnings = addWarningOnce(warnings, scenarioWarning('S08-gps-loss', 'gps-loss', 'caution', 'GPS signal unavailable; position is not a fresh fix', 'gps-loss', 2));
  }
  if (scenarioId === 'S09' && elapsed >= 2.5) {
    navigationStatus = 'OFF_ROUTE';
    events = addEventOnce(events, scenarioEvent('S09-deviation', 'route', 'Simulated route deviation', 2.5));
    warnings = addWarningOnce(warnings, scenarioWarning('S09-deviation', 'route-deviation', 'caution', 'Vehicle is outside the simulated route', 'route-deviation', 2.5));
  }

  const routeLengthKm = scenarioId === 'S10' ? 0.1 : 4.2;
  if (navigationStatus === 'NAVIGATING' && gpsAvailable) {
    remainingDistanceKm = Math.max(0, state.navigation.remainingDistanceKm - (speedKmh / 3600) * dt);
    routeProgress = Math.min(1, 1 - remainingDistanceKm / routeLengthKm);
    if (remainingDistanceKm === 0) {
      navigationStatus = 'ARRIVED';
      nextManeuver = 'Destination reached';
      events = addEventOnce(events, scenarioEvent(`${scenarioId}-arrival`, 'arrival', 'Arrived at the simulated destination', elapsed));
    }
    if (scenarioId !== 'S02') {
      distanceToManeuverM = Math.max(0, distanceToManeuverM - (speedKmh / 3.6) * dt);
    }
  }

  const etaMinutes = remainingDistanceKm === 0 ? 0 : Math.ceil((remainingDistanceKm / Math.max(speedKmh, 5)) * 60);

  return {
    ...state,
    clock: { ...state.clock, elapsedSeconds: state.clock.elapsedSeconds + dt },
    vehicle: {
      ...state.vehicle,
      position: { x: state.vehicle.position.x, z: state.vehicle.position.z - (speedKmh / 3.6) * dt },
      headingRad,
      speedKmh,
      speedLimitKmh,
      gpsAvailable,
    },
    navigation: {
      ...state.navigation,
      status: navigationStatus,
      routeProgress,
      nextManeuver,
      distanceToManeuverM,
      remainingDistanceKm,
      etaMinutes,
    },
    trafficObjects,
    warnings,
    events,
    scenario: { ...state.scenario, elapsedSeconds: elapsed },
  };
};
