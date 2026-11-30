export type ScenarioId = 'S01' | 'S02' | 'S03' | 'S04' | 'S05' | 'S06' | 'S07' | 'S08' | 'S09' | 'S10';
export type VisualizationMode = 'driving' | 'navigation' | 'overview';
export type Theme = 'night' | 'day';
export type SimulationStatus = 'idle' | 'running' | 'paused';
export type NavigationStatus = 'NAVIGATING' | 'GPS_LOST' | 'OFF_ROUTE' | 'ARRIVED';
export type TrafficObjectKind = 'vehicle' | 'motorcycle' | 'pedestrian' | 'traffic-light' | 'speed-sign';
export type WarningSeverity = 'info' | 'caution' | 'critical';

export interface Vector2 {
  x: number;
  z: number;
}

export interface SimulationClock {
  elapsedSeconds: number;
  status: SimulationStatus;
  playbackRate: number;
}

export interface VehicleState {
  position: Vector2;
  headingRad: number;
  speedKmh: number;
  speedLimitKmh: number | null;
  gpsAvailable: boolean;
}

export interface NavigationState {
  status: NavigationStatus;
  routeProgress: number;
  nextManeuver: string;
  distanceToManeuverM: number;
  destination: string;
  remainingDistanceKm: number;
  etaMinutes: number;
}

export interface TrafficObject {
  id: string;
  kind: TrafficObjectKind;
  position: Vector2;
  headingRad: number;
  speedKmh: number;
  state?: 'red' | 'yellow' | 'green' | 'visible';
}

export interface TrafficWarning {
  id: string;
  kind: string;
  severity: WarningSeverity;
  message: string;
  startedAtSeconds: number;
  deduplicationKey: string;
  provenance: 'SIMULATION';
}

export interface SimulationEvent {
  id: string;
  kind: string;
  label: string;
  atSeconds: number;
  provenance: 'SIMULATION';
}

export interface ScenarioState {
  id: ScenarioId;
  title: string;
  elapsedSeconds: number;
}

export interface CameraState {
  visualizationMode: VisualizationMode;
  theme: Theme;
  fullscreen: boolean;
}

export interface SimulationState {
  clock: SimulationClock;
  vehicle: VehicleState;
  navigation: NavigationState;
  trafficObjects: TrafficObject[];
  warnings: TrafficWarning[];
  events: SimulationEvent[];
  scenario: ScenarioState;
  camera: CameraState;
}

export interface ScenarioDefinition {
  id: ScenarioId;
  title: string;
  description: string;
  initialSpeedKmh: number;
  speedLimitKmh: number | null;
  destination: string;
  nextManeuver: string;
}
