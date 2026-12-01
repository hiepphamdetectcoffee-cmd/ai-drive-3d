import { polylineLengthM, sampleAlongPolyline } from '../geo/wgs84';
import type { LngLat } from '../geo/wgs84';
import type { TelemetryEventV1 } from './telemetry';

export interface RoutePlaybackOptions {
  route: readonly LngLat[];
  deviceId: string;
  /** Simulated time origin; event timestamps are derived from it, never from the wall clock. */
  startTimeIso: string;
  speedKmh: number;
  /** Fixes are emitted on this grid (e.g. 1 s, like a 1 Hz GNSS receiver). */
  sampleIntervalS: number;
  /** Simulated signal loss: no fixes for elapsed seconds in [fromS, toS). */
  signalLoss?: { fromS: number; toS: number };
  accuracyM?: number;
}

export interface RoutePlayback {
  options: RoutePlaybackOptions;
  routeLengthM: number;
  startTimeMs: number;
}

export interface RoutePlaybackSample {
  /** Latest fix emitted at or before `elapsedS`, or null while the simulated signal is lost. */
  event: TelemetryEventV1 | null;
  /** Ground-truth simulated distance along the route at `elapsedS` (not what telemetry reports). */
  routeDistanceM: number;
  arrived: boolean;
}

export const createRoutePlayback = (options: RoutePlaybackOptions): RoutePlayback => {
  if (options.route.length < 2) throw new Error('Route playback needs at least two points');
  if (!(options.speedKmh > 0) || !(options.sampleIntervalS > 0)) throw new Error('Speed and sample interval must be positive');
  const startTimeMs = Date.parse(options.startTimeIso);
  if (Number.isNaN(startTimeMs)) throw new Error('Invalid playback start time');
  return { options, routeLengthM: polylineLengthM(options.route), startTimeMs };
};

const distanceAt = (playback: RoutePlayback, elapsedS: number) =>
  Math.min(playback.routeLengthM, Math.max(0, elapsedS) * (playback.options.speedKmh / 3.6));

export const sampleRoutePlayback = (playback: RoutePlayback, elapsedS: number): RoutePlaybackSample => {
  const { options } = playback;
  const routeDistanceM = distanceAt(playback, elapsedS);
  const arrived = routeDistanceM >= playback.routeLengthM;
  // Fixed sample grid: round to whole intervals with an epsilon so 3.0000000001 and 2.9999999 agree.
  const sampleIndex = Math.floor(Math.max(0, elapsedS) / options.sampleIntervalS + 1e-9);
  const sampleTimeS = sampleIndex * options.sampleIntervalS;
  // A fix is withheld when its own grid time falls in the loss window, so accumulated float error
  // in the caller's clock can never leak a fix that the window should suppress.
  const loss = options.signalLoss;
  if (loss && sampleTimeS >= loss.fromS && sampleTimeS < loss.toS) return { event: null, routeDistanceM, arrived };
  const sampleDistanceM = distanceAt(playback, sampleTimeS);
  const sample = sampleAlongPolyline(options.route, sampleDistanceM);
  const sampleArrived = sampleDistanceM >= playback.routeLengthM;
  const event: TelemetryEventV1 = {
    schema_version: 1,
    device_id: options.deviceId,
    source: 'simulator',
    timestamp: new Date(playback.startTimeMs + Math.round(sampleTimeS * 1000)).toISOString(),
    latitude: Number(sample.position.lat.toFixed(7)),
    longitude: Number(sample.position.lng.toFixed(7)),
    speed_kmh: sampleArrived ? 0 : options.speedKmh,
    heading_deg: Number(sample.headingDeg.toFixed(2)) % 360,
    accuracy_m: options.accuracyM ?? 5,
  };
  return { event, routeDistanceM, arrived };
};
