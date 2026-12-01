import type { Vector2 } from '../domain/types';

export const ROAD_CHUNK_LENGTH_M = 48;
export const ROAD_CHUNKS_BEHIND = 2;
export const ROAD_CHUNK_AHEAD = 5;
export const ROAD_CHUNK_COUNT = ROAD_CHUNKS_BEHIND + ROAD_CHUNK_AHEAD + 1;

export interface RouteSample extends Vector2 {
  headingRad: number;
}

const headingBetween = (start: Vector2, end: Vector2) => Math.atan2(end.x - start.x, start.z - end.z);

export const sampleRouteAtDistance = (routePoints: Vector2[], requestedDistanceM: number): RouteSample => {
  const first = routePoints[0] ?? { x: 0, z: 0 };
  if (routePoints.length < 2) return { ...first, headingRad: 0 };

  const firstHeading = headingBetween(routePoints[0], routePoints[1]);
  if (requestedDistanceM < 0) {
    return {
      x: first.x - Math.sin(firstHeading) * -requestedDistanceM,
      z: first.z + Math.cos(firstHeading) * -requestedDistanceM,
      headingRad: firstHeading,
    };
  }

  let traversedM = 0;
  for (let index = 1; index < routePoints.length; index += 1) {
    const start = routePoints[index - 1];
    const end = routePoints[index];
    const segmentLengthM = Math.hypot(end.x - start.x, end.z - start.z);
    if (requestedDistanceM <= traversedM + segmentLengthM) {
      const progress = segmentLengthM === 0 ? 0 : (requestedDistanceM - traversedM) / segmentLengthM;
      return {
        x: start.x + (end.x - start.x) * progress,
        z: start.z + (end.z - start.z) * progress,
        headingRad: headingBetween(start, end),
      };
    }
    traversedM += segmentLengthM;
  }

  const last = routePoints.at(-1)!;
  const lastHeading = headingBetween(routePoints.at(-2)!, last);
  const extraM = requestedDistanceM - traversedM;
  return {
    x: last.x + Math.sin(lastHeading) * extraM,
    z: last.z - Math.cos(lastHeading) * extraM,
    headingRad: lastHeading,
  };
};

export const getActiveRoadChunkIndices = (routeDistanceM: number): number[] => {
  const centerIndex = Math.floor(routeDistanceM / ROAD_CHUNK_LENGTH_M);
  const firstIndex = centerIndex - ROAD_CHUNKS_BEHIND;
  return Array.from({ length: ROAD_CHUNK_COUNT }, (_, offset) => firstIndex + offset);
};


export const projectRouteDistance = (position: Vector2, routePoints: Vector2[]) => {
  let routeDistanceM = 0;
  let nearestRouteDistanceM = 0;
  let minimumDistance = Number.POSITIVE_INFINITY;

  for (let index = 1; index < routePoints.length; index += 1) {
    const start = routePoints[index - 1];
    const end = routePoints[index];
    const dx = end.x - start.x;
    const dz = end.z - start.z;
    const segmentLengthM = Math.hypot(dx, dz);
    const lengthSquared = segmentLengthM * segmentLengthM;
    const projection = lengthSquared === 0
      ? 0
      : Math.max(0, Math.min(1, ((position.x - start.x) * dx + (position.z - start.z) * dz) / lengthSquared));
    const nearestX = start.x + projection * dx;
    const nearestZ = start.z + projection * dz;
    const distance = Math.hypot(position.x - nearestX, position.z - nearestZ);
    if (distance < minimumDistance) {
      minimumDistance = distance;
      nearestRouteDistanceM = routeDistanceM + projection * segmentLengthM;
    }
    routeDistanceM += segmentLengthM;
  }

  return nearestRouteDistanceM;
};


export const getRouteLengthM = (routePoints: Vector2[]) => {
  let lengthM = 0;
  for (let index = 1; index < routePoints.length; index += 1) {
    lengthM += Math.hypot(routePoints[index].x - routePoints[index - 1].x, routePoints[index].z - routePoints[index - 1].z);
  }
  return lengthM;
};
