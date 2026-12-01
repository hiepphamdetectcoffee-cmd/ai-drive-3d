import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { disposeObject3DResources } from './disposeResources';

describe('Three.js resource disposal', () => {
  it('disposes shared texture, geometry and material resources exactly once per tree', () => {
    const root = new THREE.Group();
    const geometry = new THREE.BoxGeometry();
    const material = new THREE.MeshBasicMaterial();
    const texture = new THREE.Texture();
    material.map = texture;
    root.add(new THREE.Mesh(geometry, material), new THREE.Mesh(geometry, material));

    const geometryDisposed = vi.fn();
    const materialDisposed = vi.fn();
    const textureDisposed = vi.fn();
    geometry.addEventListener('dispose', geometryDisposed);
    material.addEventListener('dispose', materialDisposed);
    texture.addEventListener('dispose', textureDisposed);

    disposeObject3DResources(root);

    expect(geometryDisposed).toHaveBeenCalledTimes(1);
    expect(materialDisposed).toHaveBeenCalledTimes(1);
    expect(textureDisposed).toHaveBeenCalledTimes(1);
  });
});
