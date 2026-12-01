/**
 * Versioned telemetry contract (schema v1) and ingest policy. Pure: callers pass the current time.
 * Location values are sensitive; this module never logs or persists them.
 */
export const TELEMETRY_SOURCES = ['simulator', 'browser', 'esp32', 'android', 'recorded'] as const;
export type TelemetrySource = (typeof TELEMETRY_SOURCES)[number];
export type TelemetryFreshness = 'current' | 'stale' | 'lost' | 'invalid';

export interface TelemetryEventV1 {
  schema_version: 1;
  device_id: string;
  source: TelemetrySource;
  /** ISO 8601 with an explicit zone (Z or ±hh:mm). */
  timestamp: string;
  latitude: number;
  longitude: number;
  speed_kmh: number;
  /** Degrees clockwise from true north, [0, 360). */
  heading_deg: number;
  accuracy_m: number;
  altitude_m?: number;
}

export interface TelemetryPolicy {
  /** Events timestamped further than this beyond `now` are rejected. */
  futureToleranceMs: number;
  /** Last valid fix older than this is `stale`. */
  staleAfterMs: number;
  /** Last valid fix older than this is `lost`. */
  lostAfterMs: number;
  maxSpeedKmh: number;
  maxAccuracyM: number;
}

export const DEFAULT_TELEMETRY_POLICY: TelemetryPolicy = {
  futureToleranceMs: 2_000,
  staleAfterMs: 3_000,
  lostAfterMs: 10_000,
  maxSpeedKmh: 300,
  maxAccuracyM: 10_000,
};

export interface ValidationError {
  field: string;
  reason: string;
}

export type ValidationResult = { ok: true; event: TelemetryEventV1 } | { ok: false; errors: ValidationError[] };

const ISO_WITH_ZONE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,9})?(Z|[+-]\d{2}:\d{2})$/;

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
const finiteIn = (value: unknown, min: number, max: number, maxExclusive = false) =>
  typeof value === 'number' && Number.isFinite(value) && value >= min && (maxExclusive ? value < max : value <= max);

export const validateTelemetryEvent = (
  input: unknown,
  nowMs: number,
  policy: TelemetryPolicy = DEFAULT_TELEMETRY_POLICY,
): ValidationResult => {
  if (!isRecord(input)) return { ok: false, errors: [{ field: 'event', reason: 'not-an-object' }] };
  const errors: ValidationError[] = [];
  if (input.schema_version !== 1) errors.push({ field: 'schema_version', reason: 'unsupported' });
  if (typeof input.device_id !== 'string' || input.device_id.trim() === '' || input.device_id.length > 128) {
    errors.push({ field: 'device_id', reason: 'invalid' });
  }
  if (typeof input.source !== 'string' || !(TELEMETRY_SOURCES as readonly string[]).includes(input.source)) {
    errors.push({ field: 'source', reason: 'unknown-source' });
  }
  if (typeof input.timestamp !== 'string' || !ISO_WITH_ZONE.test(input.timestamp) || Number.isNaN(Date.parse(input.timestamp))) {
    errors.push({ field: 'timestamp', reason: 'malformed' });
  } else if (Date.parse(input.timestamp) - nowMs > policy.futureToleranceMs) {
    errors.push({ field: 'timestamp', reason: 'in-future' });
  }
  if (!finiteIn(input.latitude, -90, 90)) errors.push({ field: 'latitude', reason: 'out-of-range' });
  if (!finiteIn(input.longitude, -180, 180)) errors.push({ field: 'longitude', reason: 'out-of-range' });
  if (!finiteIn(input.speed_kmh, 0, policy.maxSpeedKmh)) errors.push({ field: 'speed_kmh', reason: 'out-of-range' });
  if (!finiteIn(input.heading_deg, 0, 360, true)) errors.push({ field: 'heading_deg', reason: 'out-of-range' });
  if (!finiteIn(input.accuracy_m, 0, policy.maxAccuracyM)) errors.push({ field: 'accuracy_m', reason: 'out-of-range' });
  if (input.altitude_m !== undefined && !finiteIn(input.altitude_m, -500, 10_000)) errors.push({ field: 'altitude_m', reason: 'out-of-range' });
  if (errors.length > 0) return { ok: false, errors };
  return { ok: true, event: input as unknown as TelemetryEventV1 };
};

export interface TelemetryState {
  lastValid: TelemetryEventV1 | null;
  lastValidTimestampMs: number | null;
  /** Latest accepted timestamp per device, for duplicate/out-of-order decisions. */
  latestTimestampByDevice: Readonly<Record<string, number>>;
  lastRejection: ValidationError[] | null;
  acceptedCount: number;
  rejectedCount: number;
}

export type IngestOutcome = 'accepted' | 'duplicate' | 'out-of-order' | 'invalid';

export const createTelemetryState = (): TelemetryState => ({
  lastValid: null,
  lastValidTimestampMs: null,
  latestTimestampByDevice: {},
  lastRejection: null,
  acceptedCount: 0,
  rejectedCount: 0,
});

/**
 * Policy: an event identical in (device_id, timestamp) to the latest accepted one is a duplicate and ignored;
 * an older timestamp for the same device is out-of-order and dropped; invalid events never replace the last fix.
 */
export const ingestTelemetry = (
  state: TelemetryState,
  input: unknown,
  nowMs: number,
  policy: TelemetryPolicy = DEFAULT_TELEMETRY_POLICY,
): { state: TelemetryState; outcome: IngestOutcome } => {
  const result = validateTelemetryEvent(input, nowMs, policy);
  if (!result.ok) {
    return { state: { ...state, lastRejection: result.errors, rejectedCount: state.rejectedCount + 1 }, outcome: 'invalid' };
  }
  const event = result.event;
  const timestampMs = Date.parse(event.timestamp);
  const latest = state.latestTimestampByDevice[event.device_id];
  if (latest !== undefined && timestampMs === latest) return { state, outcome: 'duplicate' };
  if (latest !== undefined && timestampMs < latest) return { state, outcome: 'out-of-order' };
  return {
    state: {
      ...state,
      lastValid: { ...event },
      lastValidTimestampMs: timestampMs,
      latestTimestampByDevice: { ...state.latestTimestampByDevice, [event.device_id]: timestampMs },
      acceptedCount: state.acceptedCount + 1,
    },
    outcome: 'accepted',
  };
};

export const evaluateFreshness = (
  state: TelemetryState,
  nowMs: number,
  policy: TelemetryPolicy = DEFAULT_TELEMETRY_POLICY,
): TelemetryFreshness => {
  if (state.lastValidTimestampMs === null) return state.rejectedCount > 0 ? 'invalid' : 'lost';
  const ageMs = nowMs - state.lastValidTimestampMs;
  if (ageMs > policy.lostAfterMs) return 'lost';
  if (ageMs > policy.staleAfterMs) return 'stale';
  return 'current';
};
