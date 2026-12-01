import * as THREE from 'three';

export const createRibbonGeometry = (segmentCount: number, dashed = false) => {
  const geometry = new THREE.BufferGeometry();
  const vertexCount = dashed ? segmentCount * 4 : (segmentCount + 1) * 2;
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(vertexCount * 3), 3));
  const indices: number[] = [];
  for (let index = 0; index < segmentCount; index += 1) {
    const vertex = index * (dashed ? 4 : 2);
    indices.push(vertex, vertex + 1, vertex + 2, vertex + 1, vertex + 3, vertex + 2);
  }
  geometry.setIndex(indices);
  return geometry;
};
