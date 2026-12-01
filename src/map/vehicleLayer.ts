import * as THREE from 'three';
import { MercatorCoordinate } from 'maplibre-gl';
import type { CustomLayerInterface, CustomRenderMethodInput, Map as MapLibreMap } from 'maplibre-gl';
import { disposeObject3DResources } from '../scene/disposeResources';
import { createVehicle } from '../scene/vehicleModel';

/** The car is drawn larger than life (4.6 m × 2.5) so it stays legible at navigation zooms, as map apps do. */
export const VEHICLE_DISPLAY_SCALE = 2.5;

export interface VehiclePose {
  lng: number;
  lat: number;
  /** Degrees clockwise from true north. */
  headingDeg: number;
  /** False while the last fix is stale/lost: the vehicle is drawn as a translucent "last known" marker. */
  current: boolean;
}

export interface VehicleLayer extends CustomLayerInterface {
  setPose(pose: VehiclePose | null): void;
  readonly generation: number;
}

/**
 * Replaceable 3D vehicle overlay sharing MapLibre's WebGL context (MapLibre custom-layer path).
 * The scene is built once in onAdd; per-frame work only updates the transform.
 */
export const createVehicleLayer = (id = 'vehicle-3d'): VehicleLayer => {
  let map: MapLibreMap | null = null;
  let renderer: THREE.WebGLRenderer | null = null;
  let scene: THREE.Scene | null = null;
  let vehicle: THREE.Group | null = null;
  let materials: THREE.Material[] = [];
  let pose: VehiclePose | null = null;
  let renderedCurrent: boolean | null = null;
  let generation = 0;
  const camera = new THREE.Camera();
  const projection = new THREE.Matrix4();
  const model = new THREE.Matrix4();
  const rotation = new THREE.Matrix4();
  const scale = new THREE.Vector3();

  return {
    id,
    type: 'custom',
    renderingMode: '3d',
    get generation() {
      return generation;
    },
    setPose(next) {
      pose = next;
      map?.triggerRepaint();
    },
    onAdd(nextMap, gl) {
      // Re-added after a context restore: release the previous renderer and scene first.
      if (scene) disposeObject3DResources(scene);
      renderer?.dispose();
      map = nextMap;
      renderer = new THREE.WebGLRenderer({ canvas: nextMap.getCanvas(), context: gl as WebGL2RenderingContext, antialias: true });
      renderer.autoClear = false;
      scene = new THREE.Scene();
      scene.add(new THREE.HemisphereLight(0xdde8ee, 0x2a3138, 2.4));
      const sun = new THREE.DirectionalLight(0xffffff, 2.2);
      sun.position.set(-20, 40, 30);
      scene.add(sun);
      vehicle = createVehicle(0xe9edf0);
      scene.add(vehicle);
      materials = [];
      vehicle.traverse((object) => {
        if (object instanceof THREE.Mesh) materials.push(...(Array.isArray(object.material) ? object.material : [object.material]));
      });
      renderedCurrent = null;
      generation += 1;
    },
    onRemove() {
      if (scene) disposeObject3DResources(scene);
      renderer?.dispose();
      renderer = null;
      scene = null;
      vehicle = null;
      materials = [];
      map = null;
    },
    render(_gl, args: CustomRenderMethodInput) {
      if (!renderer || !scene || !vehicle || !pose) return;
      if (renderedCurrent !== pose.current) {
        for (const material of materials) {
          material.transparent = !pose.current;
          material.opacity = pose.current ? 1 : 0.42;
          material.needsUpdate = true;
        }
        renderedCurrent = pose.current;
      }
      const anchor = MercatorCoordinate.fromLngLat({ lng: pose.lng, lat: pose.lat }, 0);
      const metres = anchor.meterInMercatorCoordinateUnits() * VEHICLE_DISPLAY_SCALE;
      // Model space: metres, +Y up, front towards -Z. Mercator: +Y south, +Z up.
      model.makeTranslation(anchor.x, anchor.y, anchor.z ?? 0);
      model.multiply(rotation.makeScale(...scale.set(metres, -metres, metres).toArray()));
      model.multiply(rotation.makeRotationX(Math.PI / 2));
      model.multiply(rotation.makeRotationY(-THREE.MathUtils.degToRad(pose.headingDeg)));
      camera.projectionMatrix.copy(projection.fromArray(args.defaultProjectionData.mainMatrix as unknown as number[]).multiply(model));
      renderer.resetState();
      renderer.render(scene, camera);
    },
  };
};
