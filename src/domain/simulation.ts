import type {
  ScenarioDefinition,
  ScenarioId,
  SimulationEvent,
  SimulationState,
  Theme,
  TrafficObject,
  TrafficWarning,
  VisualizationMode,
  Vector2,
} from './types';

export const SCENARIOS: ScenarioDefinition[] = [
  { id: 'S01', title: 'Straight-road cruise', description: 'Stable lane and heading', initialSpeedKmh: 48, speedLimitKmh: null, destination: 'Riverside District', nextManeuver: 'Continue straight' },
  { id: 'S02', title: 'Intersection turn', description: 'A gradual right turn through a synthetic junction', initialSpeedKmh: 38, speedLimitKmh: 40, destination: 'Old Quarter', nextManeuver: 'Turn right' },
  { id: 'S03', title: 'Slowing lead vehicle', description: 'Follow distance changes as traffic slows', initialSpeedKmh: 38, speedLimitKmh: 50, destination: 'West Lake', nextManeuver: 'Continue straight' },
  { id: 'S04', title: 'Motorcycle alongside', description: 'A motorcycle moves beside the vehicle', initialSpeedKmh: 42, speedLimitKmh: 50, destination: 'Central Market', nextManeuver: 'Keep right' },
  { id: 'S05', title: 'Red traffic light', description: 'A simulated signal and warning', initialSpeedKmh: 30, speedLimitKmh: 40, destination: 'City Centre', nextManeuver: 'Stop at signal' },
  { id: 'S06', title: 'Speed-limit sign', description: 'A synthetic speed limit becomes active', initialSpeedKmh: 45, speedLimitKmh: null, destination: 'North Gate', nextManeuver: 'Continue straight' },
  { id: 'S07', title: 'Simulated overspeed', description: 'A deduplicated speed warning', initialSpeedKmh: 72, speedLimitKmh: 50, destination: 'Garden Avenue', nextManeuver: 'Reduce speed' },
  { id: 'S08', title: 'GPS signal loss', description: 'Position source becomes unavailable', initialSpeedKmh: 40, speedLimitKmh: 50, destination: 'East Bridge', nextManeuver: 'Signal unavailable' },
  { id: 'S09', title: 'Route deviation', description: 'The simulated vehicle leaves its route onto a synthetic side road', initialSpeedKmh: 42, speedLimitKmh: 50, destination: 'South Park', nextManeuver: 'Route deviation' },
  { id: 'S10', title: 'Destination arrival', description: 'A short deterministic trip reaches its destination', initialSpeedKmh: 35, speedLimitKmh: 40, destination: 'Arrival Point', nextManeuver: 'Arrive at destination' },
];

const definitionFor = (id: ScenarioId) => SCENARIOS.find((scenario) => scenario.id === id)!;
const routeLengthM = (scenarioId: ScenarioId) => scenarioId === 'S10' ? 100 : 4200;

/** World coordinates: +X is right/east, -Z is forward/north, +Y is up. Heading is radians clockwise from -Z. */
export const forwardVector = (headingRad: number): Vector2 => ({ x: Math.sin(headingRad), z: -Math.cos(headingRad) });

const smoothStep = (value: number) => {
  const t = Math.max(0, Math.min(1, value));
  return t * t * (3 - 2 * t);
};

const scenarioHeadingAt = (scenarioId: ScenarioId, elapsedSeconds: number) => {
  if (scenarioId === 'S02') return (Math.PI / 2) * smoothStep((elapsedSeconds - 1.2) / 2.1);
  if (scenarioId === 'S09') return (Math.PI / 2) * smoothStep((elapsedSeconds - 2.5) / 1.8);
  return 0;
};

export const createRoutePoints = (scenarioId: ScenarioId): Vector2[] => {
  const lengthM = routeLengthM(scenarioId);
  const speedMps = definitionFor(scenarioId).initialSpeedKmh / 3.6;
  const points: Vector2[] = [{ x: 0, z: 0 }];
  let x = 0;
  let z = 0;
  const sampleSpacingM = 12;

  for (let distanceM = sampleSpacingM; distanceM < lengthM; distanceM += sampleSpacingM) {
    const elapsed = distanceM / speedMps;
    const heading = scenarioHeadingAt(scenarioId, elapsed);
    const forward = forwardVector(heading);
    x += forward.x * sampleSpacingM;
    z += forward.z * sampleSpacingM;
    points.push({ x, z });
  }

  const remainderM = lengthM - (points.length - 1) * sampleSpacingM;
  if (remainderM > 0) {
    const heading = scenarioHeadingAt(scenarioId, lengthM / speedMps);
    const forward = forwardVector(heading);
    x += forward.x * remainderM;
    z += forward.z * remainderM;
    points.push({ x, z });
  }
  return points;
};

export const distanceToRoute = (position: Vector2, routePoints: Vector2[]) => {
  let minimumDistance = Number.POSITIVE_INFINITY;
  for (let index = 1; index < routePoints.length; index += 1) {
    const start = routePoints[index - 1];
    const end = routePoints[index];
    const dx = end.x - start.x;
    const dz = end.z - start.z;
    const lengthSquared = dx * dx + dz * dz;
    const projection = lengthSquared === 0
      ? 0
      : Math.max(0, Math.min(1, ((position.x - start.x) * dx + (position.z - start.z) * dz) / lengthSquared));
    const nearestX = start.x + projection * dx;
    const nearestZ = start.z + projection * dz;
    minimumDistance = Math.min(minimumDistance, Math.hypot(position.x - nearestX, position.z - nearestZ));
  }
  return minimumDistance;
};

const createTraffic = (scenarioId: ScenarioId): TrafficObject[] => {
  const scenario = definitionFor(scenarioId);
  const objects: TrafficObject[] = [
    { id: 'nearby-car', kind: 'vehicle', position: { x: 2.6, z: -17 }, headingRad: 0, speedKmh: scenario.initialSpeedKmh },
    { id: 'crossing-pedestrian', kind: 'pedestrian', position: { x: 6.6, z: -44 }, headingRad: Math.PI / 2, speedKmh: 4 },
    { id: 'signal-east', kind: 'traffic-light', position: { x: 5.8, z: -39 }, headingRad: 0, speedKmh: 0, state: scenarioId === 'S05' ? 'red' : 'green' },
    { id: 'speed-limit-sign', kind: 'speed-sign', position: { x: -6.8, z: -31 }, headingRad: 0, speedKmh: 0, speedLimitKmh: scenarioId === 'S06' ? 40 : scenario.speedLimitKmh, state: 'visible' },
  ];
  if (scenarioId === 'S03') {
    objects.push({ id: 'lead-car', kind: 'vehicle', position: { x: 0, z: -13 }, headingRad: 0, speedKmh: 34 });
  }
  if (scenarioId === 'S04') {
    objects.push({ id: 'side-motorcycle', kind: 'motorcycle', position: { x: -2, z: -3 }, headingRad: 0, speedKmh: scenario.initialSpeedKmh });
  }
  return objects;
};

export const createInitialState = (scenarioId: ScenarioId): SimulationState => {
  const scenario = definitionFor(scenarioId);
  const remainingDistanceKm = routeLengthM(scenarioId) / 1000;
  return {
    clock: { elapsedSeconds: 0, status: 'idle', playbackRate: 1 },
    vehicle: {
      position: { x: 0, z: 0 },
      headingRad: 0,
      speedKmh: 0,
      speedLimitKmh: scenario.speedLimitKmh,
      gpsAvailable: true,
    },
    navigation: {
      status: 'NAVIGATING',
      routeProgress: 0,
      routePoints: createRoutePoints(scenarioId),
      nextManeuver: scenario.nextManeuver,
      distanceToManeuverM: scenarioId === 'S10' ? 100 : scenarioId === 'S02' ? 16 : 420,
      destination: scenario.destination,
      remainingDistanceKm,
      etaMinutes: Math.ceil((remainingDistanceKm / scenario.initialSpeedKmh) * 60),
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
  vehicle: state.clock.status === 'idle'
    ? { ...state.vehicle, speedKmh: definitionFor(state.scenario.id).initialSpeedKmh }
    : state.vehicle,
});

export const pauseSimulation = (state: SimulationState): SimulationState => ({
  ...state,
  clock: { ...state.clock, status: 'paused' },
});

export const resumeSimulation = (state: SimulationState): SimulationState => ({
  ...state,
  clock: { ...state.clock, status: 'running' },
});

export const selectScenario = (state: SimulationState, scenarioId: ScenarioId): SimulationState => {
  const initial = createInitialState(scenarioId);
  return {
    ...initial,
    camera: state.camera,
    clock: { ...initial.clock, playbackRate: state.clock.playbackRate },
  };
};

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

export const sortWarningsByPriority = (warnings: TrafficWarning[]) => {
  const order = { critical: 0, caution: 1, info: 2 };
  return [...warnings].filter((warning) => warning.lifecycle === 'ACTIVE').sort((a, b) => order[a.severity] - order[b.severity]);
};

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
): TrafficWarning => ({
  id,
  kind,
  severity,
  message,
  deduplicationKey,
  startedAtSeconds: atSeconds,
  lifecycle: 'ACTIVE',
  provenance: 'SIMULATION',
});

const setTrafficObject = (objects: TrafficObject[], id: string, update: Partial<TrafficObject>): TrafficObject[] => (
  objects.map((object) => object.id === id ? { ...object, ...update } : object)
);

const advanceManeuverDistance = (distanceM: number, traveledM: number, scenarioId: ScenarioId) => {
  const remainingM = distanceM - traveledM;
  if (scenarioId === 'S10' || remainingM >= 0) return Math.max(0, remainingM);
  const distancePastManeuverM = -remainingM;
  const nextManeuverProgress = distancePastManeuverM % 420;
  return nextManeuverProgress === 0 ? 0 : 420 - nextManeuverProgress;
};

const moveAlongHeading = (position: Vector2, headingRad: number, speedKmh: number, dt: number): Vector2 => {
  if (speedKmh <= 0) return position;
  const distanceM = (speedKmh / 3.6) * dt;
  const forward = forwardVector(headingRad);
  return { x: position.x + forward.x * distanceM, z: position.z + forward.z * distanceM };
};

const updateWarningLifecycles = (
  warnings: TrafficWarning[],
  elapsed: number,
  speedKmh: number,
  speedLimitKmh: number | null,
  gpsAvailable: boolean,
  routeDistanceM: number,
): TrafficWarning[] => warnings.map((warning) => {
  if (warning.lifecycle !== 'ACTIVE') return warning;

  const resolved = warning.kind === 'overspeed' && speedLimitKmh !== null && speedKmh <= speedLimitKmh
    || warning.kind === 'red-light' && speedKmh <= 0
    || warning.kind === 'gps-loss' && gpsAvailable
    || warning.kind === 'route-deviation' && routeDistanceM <= 5;
  const expired = warning.kind === 'speed-limit' && elapsed - warning.startedAtSeconds >= 8;
  if (resolved) return { ...warning, lifecycle: 'RESOLVED', resolvedAtSeconds: elapsed };
  if (expired) return { ...warning, lifecycle: 'EXPIRED', resolvedAtSeconds: elapsed };
  return warning;
});

export const stepSimulation = (state: SimulationState, deltaSeconds: number): SimulationState => {
  if (state.clock.status !== 'running' || !Number.isFinite(deltaSeconds) || deltaSeconds <= 0) return state;

  const dt = deltaSeconds * state.clock.playbackRate;
  const elapsed = state.scenario.elapsedSeconds + dt;
  if (state.navigation.status === 'ARRIVED') {
    return {
      ...state,
      clock: { ...state.clock, elapsedSeconds: state.clock.elapsedSeconds + dt },
      vehicle: { ...state.vehicle, speedKmh: 0 },
      scenario: { ...state.scenario, elapsedSeconds: elapsed },
    };
  }

  const scenarioId = state.scenario.id;
  let events = [...state.events];
  let warnings = [...state.warnings];
  let speedKmh = state.vehicle.speedKmh;
  const speedLimitKmh = scenarioId === 'S06' && elapsed >= 2.2 ? 40 : state.vehicle.speedLimitKmh;
  const headingRad = scenarioHeadingAt(scenarioId, elapsed);
  let gpsAvailable = state.vehicle.gpsAvailable;
  let navigationStatus: SimulationState['navigation']['status'] = state.navigation.status;
  let nextManeuver = state.navigation.nextManeuver;
  let trafficObjects = state.trafficObjects.map((object) => ({ ...object, position: { ...object.position } }));

  if (scenarioId === 'S02' && elapsed >= 1.2) {
    events = addEventOnce(events, scenarioEvent('S02-turn', 'maneuver', 'Right turn begins at the synthetic intersection', 1.2));
    nextManeuver = elapsed < 3.3 ? 'Turn right' : 'Continue on route';
  }
  if (scenarioId === 'S03') {
    speedKmh = Math.max(18, 38 - Math.max(0, elapsed - 1) * 2.8);
    const leadSpeed = Math.max(15, 34 - Math.max(0, elapsed - 0.5) * 4.2);
    trafficObjects = setTrafficObject(trafficObjects, 'lead-car', { speedKmh: leadSpeed });
  }
  if (scenarioId === 'S05') {
    speedKmh = Math.max(0, 30 - elapsed * 12);
    if (elapsed >= 0.5) {
      events = addEventOnce(events, scenarioEvent('S05-red-light', 'signal', 'Red traffic light ahead', 0.5));
      warnings = addWarningOnce(warnings, scenarioWarning('S05-red-light', 'red-light', 'critical', 'Simulated red light ahead', 'red-light', 0.5));
    }
  }
  if (scenarioId === 'S06' && elapsed >= 2.2) {
    events = addEventOnce(events, scenarioEvent('S06-limit-sign', 'speed-limit', 'Synthetic speed limit changes to 40 km/h', 2.2));
    warnings = addWarningOnce(warnings, scenarioWarning('S06-speed-limit', 'speed-limit', 'info', 'SIMULATION speed limit is now 40 km/h', 'speed-limit-sign', 2.2));
  }
  if (scenarioId === 'S07' && elapsed >= 0.1 && speedLimitKmh !== null && speedKmh > speedLimitKmh) {
    warnings = addWarningOnce(warnings, scenarioWarning('S07-overspeed', 'overspeed', 'caution', 'Simulated speed is above the synthetic limit', 'overspeed', 0.1));
  }
  if (scenarioId === 'S08' && elapsed >= 2) {
    gpsAvailable = false;
    navigationStatus = 'GPS_LOST';
    events = addEventOnce(events, scenarioEvent('S08-gps-loss', 'gps', 'Simulated GPS signal lost', 2));
    warnings = addWarningOnce(warnings, scenarioWarning('S08-gps-loss', 'gps-loss', 'caution', 'GPS signal unavailable; position is not a fresh fix', 'gps-loss', 2));
  }

  if (scenarioId === 'S06' && elapsed >= 2.2) {
    trafficObjects = setTrafficObject(trafficObjects, 'speed-limit-sign', { speedLimitKmh: 40 });
  }

  trafficObjects = setTrafficObject(trafficObjects, 'nearby-car', { speedKmh, headingRad });
  if (scenarioId === 'S04') {
    trafficObjects = setTrafficObject(trafficObjects, 'side-motorcycle', { speedKmh, headingRad });
  }
  trafficObjects = trafficObjects.map((object) => {
    const position = moveAlongHeading(object.position, object.headingRad, object.speedKmh, dt);
    return position === object.position ? object : { ...object, position };
  });

  const previousHeading = state.vehicle.headingRad;
  const movementHeading = (previousHeading + headingRad) / 2;
  const requestedDistanceM = (speedKmh / 3.6) * dt;
  const navigationCanAdvance = gpsAvailable && navigationStatus !== 'GPS_LOST';
  const remainingBeforeM = state.navigation.remainingDistanceKm * 1000;
  const traveledM = navigationCanAdvance ? Math.min(requestedDistanceM, remainingBeforeM) : requestedDistanceM;
  const forward = forwardVector(movementHeading);
  const position = {
    x: state.vehicle.position.x + forward.x * traveledM,
    z: state.vehicle.position.z + forward.z * traveledM,
  };
  let remainingDistanceKm = state.navigation.remainingDistanceKm;
  let routeProgress = state.navigation.routeProgress;
  let distanceToManeuverM = state.navigation.distanceToManeuverM;
  if (navigationCanAdvance) {
    remainingDistanceKm = Math.max(0, remainingDistanceKm - traveledM / 1000);
    routeProgress = Math.min(1, 1 - remainingDistanceKm / (routeLengthM(scenarioId) / 1000));
    distanceToManeuverM = advanceManeuverDistance(distanceToManeuverM, traveledM, scenarioId);
    if (remainingDistanceKm === 0) {
      navigationStatus = 'ARRIVED';
      nextManeuver = 'Destination reached';
      speedKmh = 0;
      distanceToManeuverM = 0;
      events = addEventOnce(events, scenarioEvent(`${scenarioId}-arrival`, 'arrival', 'Arrived at the simulated destination', elapsed));
    }
  }

  const routeDistanceM = distanceToRoute(position, state.navigation.routePoints);
  if (scenarioId === 'S09' && navigationCanAdvance && navigationStatus !== 'ARRIVED') {
    if (routeDistanceM > 5) {
      navigationStatus = 'OFF_ROUTE';
      events = addEventOnce(events, scenarioEvent('S09-deviation', 'route', 'Vehicle left the intended route onto a synthetic side road', elapsed));
      warnings = addWarningOnce(warnings, scenarioWarning('S09-deviation', 'route-deviation', 'caution', 'Vehicle is outside the simulated route', 'route-deviation', elapsed));
    } else if (navigationStatus === 'OFF_ROUTE') {
      navigationStatus = 'NAVIGATING';
    }
  }

  warnings = updateWarningLifecycles(warnings, elapsed, speedKmh, speedLimitKmh, gpsAvailable, routeDistanceM);
  const etaMinutes = remainingDistanceKm === 0 ? 0 : Math.ceil((remainingDistanceKm / Math.max(speedKmh, 5)) * 60);

  return {
    ...state,
    clock: { ...state.clock, elapsedSeconds: state.clock.elapsedSeconds + dt },
    vehicle: {
      ...state.vehicle,
      position,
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
