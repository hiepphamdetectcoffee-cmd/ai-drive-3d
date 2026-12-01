import { describe, expect, it } from 'vitest';
import {
  createTelemetryState,
  DEFAULT_TELEMETRY_POLICY,
  evaluateFreshness,
  ingestTelemetry,
  validateTelemetryEvent,
} from './telemetry';
import type { TelemetryEventV1 } from './telemetry';

const NOW_MS = Date.parse('2026-12-01T03:00:10.000Z');
const event = (overrides: Partial<TelemetryEventV1> = {}): TelemetryEventV1 => ({
  schema_version: 1,
  device_id: 'sim-01',
  source: 'simulator',
  timestamp: '2026-12-01T03:00:10.000Z',
  latitude: 21.0255,
  longitude: 105.8532,
  speed_kmh: 30,
  heading_deg: 5,
  accuracy_m: 5,
  ...overrides,
});

describe('telemetry event validation (schema v1)', () => {
  it('accepts a well-formed simulator event', () => {
    const result = validateTelemetryEvent(event(), NOW_MS);
    expect(result.ok).toBe(true);
  });

  it.each([
    ['latitude out of range', { latitude: 91 }, 'latitude'],
    ['longitude out of range', { longitude: -180.5 }, 'longitude'],
    ['non-finite speed', { speed_kmh: Number.NaN }, 'speed_kmh'],
    ['negative speed', { speed_kmh: -1 }, 'speed_kmh'],
    ['heading of 360', { heading_deg: 360 }, 'heading_deg'],
    ['negative accuracy', { accuracy_m: -0.1 }, 'accuracy_m'],
    ['malformed timestamp', { timestamp: '03:00 yesterday' }, 'timestamp'],
    ['timestamp without zone', { timestamp: '2026-12-01T03:00:10' }, 'timestamp'],
    ['timestamp far in the future', { timestamp: '2026-12-01T03:00:15.000Z' }, 'timestamp'],
    ['empty device id', { device_id: '' }, 'device_id'],
    ['unsupported schema version', { schema_version: 2 as 1 }, 'schema_version'],
    ['non-finite altitude', { altitude_m: Number.POSITIVE_INFINITY }, 'altitude_m'],
  ])('rejects %s', (_label, overrides, field) => {
    const result = validateTelemetryEvent(event(overrides as Partial<TelemetryEventV1>), NOW_MS);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.map((error) => error.field)).toContain(field);
  });

  it('rejects unknown sources safely instead of throwing', () => {
    const result = validateTelemetryEvent({ ...event(), source: 'satellite-uplink' }, NOW_MS);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors).toContainEqual({ field: 'source', reason: 'unknown-source' });
  });

  it('rejects non-object input', () => {
    expect(validateTelemetryEvent(null, NOW_MS).ok).toBe(false);
    expect(validateTelemetryEvent('{"latitude":21}', NOW_MS).ok).toBe(false);
  });
});

describe('telemetry ingest policy', () => {
  it('accepts in-order events and keeps the last valid fix', () => {
    const first = ingestTelemetry(createTelemetryState(), event({ timestamp: '2026-12-01T03:00:09.000Z' }), NOW_MS);
    const second = ingestTelemetry(first.state, event({ latitude: 21.026 }), NOW_MS);
    expect(first.outcome).toBe('accepted');
    expect(second.outcome).toBe('accepted');
    expect(second.state.lastValid?.latitude).toBe(21.026);
    expect(second.state.acceptedCount).toBe(2);
  });

  it('ignores duplicates and rejects out-of-order events without moving the fix', () => {
    const accepted = ingestTelemetry(createTelemetryState(), event(), NOW_MS);
    const duplicate = ingestTelemetry(accepted.state, event({ latitude: 22 }), NOW_MS);
    const stale = ingestTelemetry(accepted.state, event({ timestamp: '2026-12-01T03:00:09.500Z', latitude: 22 }), NOW_MS);
    expect(duplicate.outcome).toBe('duplicate');
    expect(stale.outcome).toBe('out-of-order');
    expect(duplicate.state.lastValid?.latitude).toBe(21.0255);
    expect(stale.state.lastValid?.latitude).toBe(21.0255);
  });

  it('keeps the previous fix when an invalid event arrives and records the rejection', () => {
    const accepted = ingestTelemetry(createTelemetryState(), event(), NOW_MS);
    const invalid = ingestTelemetry(accepted.state, event({ latitude: 999 }), NOW_MS);
    expect(invalid.outcome).toBe('invalid');
    expect(invalid.state.lastValid?.latitude).toBe(21.0255);
    expect(invalid.state.rejectedCount).toBe(1);
  });

  it('derives freshness from the age of the last valid fix, never claiming current when stale', () => {
    const { staleAfterMs, lostAfterMs } = DEFAULT_TELEMETRY_POLICY;
    const state = ingestTelemetry(createTelemetryState(), event(), NOW_MS).state;
    expect(evaluateFreshness(state, NOW_MS)).toBe('current');
    expect(evaluateFreshness(state, NOW_MS + staleAfterMs)).toBe('current');
    expect(evaluateFreshness(state, NOW_MS + staleAfterMs + 1)).toBe('stale');
    expect(evaluateFreshness(state, NOW_MS + lostAfterMs + 1)).toBe('lost');
  });

  it('reports lost before any input and invalid when only invalid input was seen', () => {
    expect(evaluateFreshness(createTelemetryState(), NOW_MS)).toBe('lost');
    const onlyInvalid = ingestTelemetry(createTelemetryState(), event({ longitude: 400 }), NOW_MS).state;
    expect(evaluateFreshness(onlyInvalid, NOW_MS)).toBe('invalid');
  });

  it('keeps sources separate: a fix from another device is not a duplicate of this one', () => {
    const accepted = ingestTelemetry(createTelemetryState(), event(), NOW_MS);
    const otherDevice = ingestTelemetry(accepted.state, event({ device_id: 'sim-02', source: 'recorded' }), NOW_MS);
    expect(otherDevice.outcome).toBe('accepted');
    expect(otherDevice.state.lastValid?.source).toBe('recorded');
  });
});
