import { distanceToPolylineM, polylineLengthM } from './geo/wgs84';
import { HANOI_DINH_TIEN_HOANG_ROUTE } from './geo/fixtures/hanoiRoutes';
import { createRoutePlayback, sampleRoutePlayback } from './telemetry/routePlayback';
import { createTelemetryState, evaluateFreshness, ingestTelemetry } from './telemetry/telemetry';
import type { TelemetryFreshness, TelemetryState } from './telemetry/telemetry';

/** H01: deterministic 1 Hz simulator fixes along real OSM geometry, with one simulated signal loss. */
export const H01_ROUTE = HANOI_DINH_TIEN_HOANG_ROUTE;
export const H01_SPEED_KMH = 30;
export const H01_SIGNAL_LOSS = { fromS: 40, toS: 52 } as const;
const H01_START_TIME_ISO = '2026-12-01T03:00:00.000Z';
const ARRIVAL_TOLERANCE_M = 0.5;

const playback = createRoutePlayback({
  route: H01_ROUTE.points,
  deviceId: 'sim-hanoi-01',
  startTimeIso: H01_START_TIME_ISO,
  speedKmh: H01_SPEED_KMH,
  sampleIntervalS: 1,
  signalLoss: { ...H01_SIGNAL_LOSS },
});

export type GeoPlaybackStatus = 'idle' | 'running' | 'paused' | 'completed';
export type GeoNavigationStatus = 'NAVIGATING' | 'GPS_LOST' | 'ARRIVED';

export interface GeoPlaybackState {
  routeId: string;
  status: GeoPlaybackStatus;
  playbackRate: number;
  elapsedS: number;
  routeLengthM: number;
  telemetry: TelemetryState;
  freshness: TelemetryFreshness;
  navigation: {
    status: GeoNavigationStatus;
    /** Distance along the route of the last valid fix (telemetry-derived, not ground truth). */
    routeDistanceM: number;
    remainingM: number;
    progress: number;
  };
}

const routeLengthM = polylineLengthM(H01_ROUTE.points);

export const createGeoPlaybackState = (): GeoPlaybackState => ({
  routeId: H01_ROUTE.id,
  status: 'idle',
  playbackRate: 1,
  elapsedS: 0,
  routeLengthM,
  telemetry: createTelemetryState(),
  freshness: 'lost',
  navigation: { status: 'NAVIGATING', routeDistanceM: 0, remainingM: routeLengthM, progress: 0 },
});

export const startGeoPlayback = (state: GeoPlaybackState): GeoPlaybackState =>
  state.status === 'idle' || state.status === 'paused' ? { ...state, status: 'running' } : state;

export const pauseGeoPlayback = (state: GeoPlaybackState): GeoPlaybackState =>
  state.status === 'running' ? { ...state, status: 'paused' } : state;

export const setGeoPlaybackRate = (state: GeoPlaybackState, playbackRate: number): GeoPlaybackState =>
  [0.5, 1, 2, 4].includes(playbackRate) ? { ...state, playbackRate } : state;

/** Reset playback and telemetry while keeping the viewer's playback-rate preference. */
export const resetGeoPlayback = (state: GeoPlaybackState): GeoPlaybackState => ({
  ...createGeoPlaybackState(),
  playbackRate: state.playbackRate,
});

export const stepGeoPlayback = (state: GeoPlaybackState, deltaSeconds: number): GeoPlaybackState => {
  if (state.status !== 'running' || !Number.isFinite(deltaSeconds) || deltaSeconds <= 0) return state;
  const elapsedS = state.elapsedS + deltaSeconds * state.playbackRate;
  const nowMs = playback.startTimeMs + elapsedS * 1000;
  const { event } = sampleRoutePlayback(playback, elapsedS);
  const telemetry = event ? ingestTelemetry(state.telemetry, event, nowMs).state : state.telemetry;
  const freshness = evaluateFreshness(telemetry, nowMs);

  const fix = telemetry.lastValid;
  const routeDistanceM = fix ? distanceToPolylineM({ lng: fix.longitude, lat: fix.latitude }, H01_ROUTE.points).alongM : 0;
  const remainingM = Math.max(0, routeLengthM - routeDistanceM);
  const arrived = fix !== null && freshness === 'current' && fix.speed_kmh === 0 && remainingM <= ARRIVAL_TOLERANCE_M;
  const navigationStatus: GeoNavigationStatus = arrived ? 'ARRIVED' : freshness === 'lost' ? 'GPS_LOST' : 'NAVIGATING';

  return {
    ...state,
    // Arrival is terminal: the clock stops so the final fix never ages into a false "stale" state.
    status: arrived ? 'completed' : state.status,
    elapsedS,
    telemetry,
    freshness,
    navigation: {
      status: navigationStatus,
      routeDistanceM,
      remainingM: arrived ? 0 : remainingM,
      progress: arrived ? 1 : Math.min(1, routeDistanceM / routeLengthM),
    },
  };
};
