import { describe, expect, it } from 'vitest';
import { getActiveRoadChunkIndices, getRouteLengthM, projectRouteDistance, sampleRouteAtDistance } from './roadChunks';

const route = [{ x: 0, z: 0 }, { x: 0, z: -48 }, { x: 24, z: -72 }];

describe('bounded procedural road chunks', () => {
  it('keeps a fixed number of recycled chunks ahead of and behind long-running traffic', () => {
    const start = getActiveRoadChunkIndices(0);
    const afterTwoMinutes = getActiveRoadChunkIndices((48 / 3.6) * 120);

    expect(start).toHaveLength(8);
    expect(afterTwoMinutes).toHaveLength(8);
    expect(start[0]).toBeLessThan(0);
    expect(start.at(-1)).toBeGreaterThan(0);
    expect(afterTwoMinutes[0]).toBeGreaterThan(start[0]);
    expect(afterTwoMinutes.at(-1)).toBeGreaterThan(afterTwoMinutes[0]);
  });

  it('samples a stable world-space anchor and heading along a bent route', () => {
    const first = sampleRouteAtDistance(route, 24);
    const second = sampleRouteAtDistance(route, 24);
    const after = sampleRouteAtDistance(route, 60);

    expect(first).toEqual(second);
    expect(first.z).toBeLessThan(0);
    expect(after.x).toBeGreaterThan(first.x);
    expect(after.headingRad).toBeGreaterThan(0);
    expect(projectRouteDistance({ x: 12, z: -60 }, route)).toBeGreaterThan(48);
    expect(getRouteLengthM(route)).toBeCloseTo(48 + Math.hypot(24, 24));
  });
});
