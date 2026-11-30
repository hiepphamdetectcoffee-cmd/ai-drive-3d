import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import type { SimulationState } from '../domain/types';

interface DrivingSceneProps {
  simulation: SimulationState;
  showRouteDuringDrive: boolean;
}

const makeMaterial = (color: number | string, roughness = 0.78, metalness = 0.04) => new THREE.MeshStandardMaterial({ color, roughness, metalness });

const addBox = (
  parent: THREE.Object3D,
  size: [number, number, number],
  position: [number, number, number],
  material: THREE.Material,
) => {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
  mesh.position.set(...position);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
};

const createVehicle = (color: number, compact = false) => {
  const vehicle = new THREE.Group();
  const body = makeMaterial(color, 0.34, 0.18);
  const glass = new THREE.MeshStandardMaterial({ color: 0x8ba8b6, roughness: 0.2, metalness: 0.18, transparent: true, opacity: 0.84 });
  const dark = makeMaterial(0x17212a, 0.48, 0.1);
  const bodyLength = compact ? 3.5 : 4.6;
  const bodyWidth = compact ? 1.45 : 1.82;
  addBox(vehicle, [bodyWidth, 0.72, bodyLength], [0, 0.82, 0], body);
  addBox(vehicle, [bodyWidth * 0.79, 0.72, bodyLength * 0.45], [0, 1.48, -0.18], body);
  addBox(vehicle, [bodyWidth * 0.76, 0.44, bodyLength * 0.34], [0, 1.56, -0.19], glass);
  addBox(vehicle, [bodyWidth * 0.94, 0.12, 0.26], [0, 0.62, -bodyLength * 0.5 + 0.08], makeMaterial(0xeef5f8, 0.42));
  addBox(vehicle, [bodyWidth * 0.94, 0.13, 0.22], [0, 0.62, bodyLength * 0.5 - 0.06], makeMaterial(0xd94a45, 0.42));
  const wheelGeometry = new THREE.CylinderGeometry(compact ? 0.31 : 0.38, compact ? 0.31 : 0.38, 0.2, 18);
  for (const x of [-bodyWidth * 0.53, bodyWidth * 0.53]) {
    for (const z of [-bodyLength * 0.31, bodyLength * 0.31]) {
      const wheel = new THREE.Mesh(wheelGeometry, dark);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(x, 0.42, z);
      wheel.castShadow = true;
      vehicle.add(wheel);
    }
  }
  return vehicle;
};

const makeSignTexture = () => {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const context = canvas.getContext('2d');
  if (!context) return null;
  context.fillStyle = '#ffffff';
  context.beginPath();
  context.arc(128, 128, 112, 0, Math.PI * 2);
  context.fill();
  context.strokeStyle = '#d33838';
  context.lineWidth = 18;
  context.stroke();
  context.fillStyle = '#14202a';
  context.font = '700 88px sans-serif';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText('40', 128, 133);
  return new THREE.CanvasTexture(canvas);
};

const createTrafficVisual = (kind: string) => {
  const group = new THREE.Group();
  if (kind === 'vehicle') {
    group.add(createVehicle(0x6c8795, true));
  } else if (kind === 'motorcycle') {
    const frame = makeMaterial(0xf0a144, 0.4, 0.2);
    addBox(group, [0.42, 0.48, 1.45], [0, 0.72, 0], frame);
    const wheelGeometry = new THREE.CylinderGeometry(0.32, 0.32, 0.13, 14);
    for (const z of [-0.53, 0.53]) {
      const wheel = new THREE.Mesh(wheelGeometry, makeMaterial(0x18232a));
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(0, 0.35, z);
      group.add(wheel);
    }
    const rider = new THREE.Mesh(new THREE.SphereGeometry(0.27, 14, 12), makeMaterial(0x334d68));
    rider.position.set(0, 1.28, -0.04);
    group.add(rider);
  } else if (kind === 'pedestrian') {
    const person = new THREE.Group();
    const coat = makeMaterial(0x77bda5);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.23, 14, 12), makeMaterial(0xe3b38b));
    head.position.y = 1.48;
    person.add(head);
    addBox(person, [0.38, 0.74, 0.3], [0, 0.93, 0], coat);
    group.add(person);
  } else if (kind === 'traffic-light') {
    addBox(group, [0.12, 4.3, 0.12], [0, 2.15, 0], makeMaterial(0x46545c));
    addBox(group, [0.86, 1.7, 0.56], [0, 4.4, 0], makeMaterial(0x192127, 0.48));
    const lenses = [0xd74b45, 0xd7aa45, 0x51b986].map((color, index) => {
      const lens = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 12), new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: index === 0 ? 0.8 : 0.05 }));
      lens.position.set(0, 4.92 - index * 0.52, 0.29);
      group.add(lens);
      return lens;
    });
    group.userData.lenses = lenses;
  } else {
    addBox(group, [0.12, 2.6, 0.12], [0, 1.3, 0], makeMaterial(0x59666d));
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 1.05), new THREE.MeshStandardMaterial({ color: 0xffffff, map: makeSignTexture(), side: THREE.DoubleSide, roughness: 0.5 }));
    sign.position.set(0, 2.68, 0.02);
    group.add(sign);
  }
  return group;
};

const disposeObject = (object: THREE.Object3D) => {
  object.traverse((child) => {
    if (!(child instanceof THREE.Mesh)) return;
    child.geometry.dispose();
    const materials = Array.isArray(child.material) ? child.material : [child.material];
    materials.forEach((material) => {
      if ('map' in material && material.map instanceof THREE.Texture) material.map.dispose();
      material.dispose();
    });
  });
};

export function DrivingScene({ simulation, showRouteDuringDrive }: DrivingSceneProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const simulationRef = useRef(simulation);
  const showRouteRef = useRef(showRouteDuringDrive);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    simulationRef.current = simulation;
    showRouteRef.current = showRouteDuringDrive;
  }, [simulation, showRouteDuringDrive]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;

    let renderer: THREE.WebGLRenderer;
    let animationFrame = 0;
    let disposed = false;
    const trafficVisuals = new Map<string, THREE.Group>();
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x101a23);
    scene.fog = new THREE.Fog(0x101a23, 42, 190);
    const camera = new THREE.PerspectiveCamera(54, 1, 0.1, 260);
    camera.position.set(0, 6.5, 12);
    camera.lookAt(0, 1, -10);

    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.7));
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.domElement.setAttribute('aria-hidden', 'true');
      host.prepend(renderer.domElement);

      const world = new THREE.Group();
      scene.add(world);
      const ground = new THREE.Mesh(new THREE.PlaneGeometry(180, 240), makeMaterial(0x202a30));
      ground.rotation.x = -Math.PI / 2;
      ground.position.set(0, -0.12, -75);
      ground.receiveShadow = true;
      world.add(ground);
      const road = new THREE.Mesh(new THREE.PlaneGeometry(15, 230), makeMaterial(0x29333a, 0.96));
      road.rotation.x = -Math.PI / 2;
      road.position.set(0, 0, -76);
      road.receiveShadow = true;
      world.add(road);
      const laneMaterial = makeMaterial(0xb2bbc0, 0.8);
      const edgeMaterial = makeMaterial(0x6d7a80, 0.78);
      for (let segment = 0; segment < 24; segment += 1) {
        const z = 4 - segment * 9.5;
        for (const x of [-1.8, 1.8]) {
          const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.025, 4.4), laneMaterial);
          stripe.position.set(x, 0.035, z);
          world.add(stripe);
        }
      }
      for (const x of [-7.1, 7.1]) {
        const edge = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, 230), edgeMaterial);
        edge.position.set(x, 0.04, -76);
        world.add(edge);
      }
      for (const z of [-48, -104, -160]) {
        const crossing = new THREE.Mesh(new THREE.PlaneGeometry(45, 14), makeMaterial(0x303a40));
        crossing.rotation.x = -Math.PI / 2;
        crossing.position.set(0, 0.012, z);
        world.add(crossing);
        for (let stripe = 0; stripe < 12; stripe += 1) {
          const marking = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.025, 5.2), makeMaterial(0xaeb7ba));
          marking.position.set(-5.1 + stripe * 0.92, 0.05, z);
          world.add(marking);
        }
      }
      const buildingColors = [0x3b4850, 0x4b5558, 0x39464f, 0x5a5c55, 0x43545a];
      for (let index = 0; index < 22; index += 1) {
        for (const side of [-1, 1]) {
          const width = 5.2 + (index % 3) * 1.4;
          const height = 5.5 + ((index * 7) % 9) * 1.35;
          const depth = 7 + (index % 4) * 2;
          const z = 12 - index * 9.3;
          const building = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), makeMaterial(buildingColors[index % buildingColors.length]));
          building.position.set(side * (12 + (index % 2) * 3), height / 2 - 0.05, z);
          building.castShadow = true;
          building.receiveShadow = true;
          world.add(building);
          const windowMaterial = new THREE.MeshStandardMaterial({ color: 0x9fc1c8, emissive: 0x84aeb5, emissiveIntensity: 0.12, roughness: 0.55 });
          for (let row = 0; row < Math.min(4, Math.floor(height / 2.3)); row += 1) {
            for (let col = 0; col < 2; col += 1) {
              const windowPane = new THREE.Mesh(new THREE.PlaneGeometry(0.65, 0.75), windowMaterial);
              windowPane.position.set(building.position.x - side * (width * 0.18 + col * 1.5), 1.5 + row * 1.6, z + depth / 2 + 0.01);
              world.add(windowPane);
            }
          }
        }
      }

      const ambient = new THREE.HemisphereLight(0xc5d8e2, 0x273038, 1.55);
      scene.add(ambient);
      const keyLight = new THREE.DirectionalLight(0xffe8c5, 2.5);
      keyLight.position.set(-12, 28, 14);
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.left = -24;
      keyLight.shadow.camera.right = 24;
      keyLight.shadow.camera.top = 35;
      keyLight.shadow.camera.bottom = -35;
      scene.add(keyLight);

      const routePoints = [
        new THREE.Vector3(0, 0.08, 4), new THREE.Vector3(0, 0.08, -18),
        new THREE.Vector3(0, 0.08, -36), new THREE.Vector3(3, 0.08, -53),
        new THREE.Vector3(4, 0.08, -72), new THREE.Vector3(4, 0.08, -104),
      ];
      const routeCurve = new THREE.CatmullRomCurve3(routePoints);
      const route = new THREE.Mesh(new THREE.TubeGeometry(routeCurve, 90, 0.12, 8, false), new THREE.MeshStandardMaterial({ color: 0x53d7ed, emissive: 0x12768a, emissiveIntensity: 0.5, roughness: 0.32 }));
      route.position.y = 0.04;
      scene.add(route);

      const egoShadow = new THREE.Mesh(new THREE.CircleGeometry(1.65, 32), new THREE.MeshBasicMaterial({ color: 0x030609, transparent: true, opacity: 0.34 }));
      egoShadow.rotation.x = -Math.PI / 2;
      egoShadow.position.y = 0.025;
      scene.add(egoShadow);
      const egoVehicle = createVehicle(0xe9edf0);
      scene.add(egoVehicle);

      const syncTraffic = (snapshot: SimulationState) => {
        const activeIds = new Set(snapshot.trafficObjects.map((object) => object.id));
        for (const [id, visual] of trafficVisuals) {
          if (activeIds.has(id)) continue;
          scene.remove(visual);
          disposeObject(visual);
          trafficVisuals.delete(id);
        }
        for (const object of snapshot.trafficObjects) {
          let visual = trafficVisuals.get(object.id);
          if (!visual) {
            visual = createTrafficVisual(object.kind);
            visual.userData.kind = object.kind;
            trafficVisuals.set(object.id, visual);
            scene.add(visual);
          }
          visual.position.set(object.position.x, 0, object.position.z);
          visual.rotation.y = object.headingRad;
          if (object.kind === 'traffic-light') {
            const lenses = visual.userData.lenses as THREE.Mesh[] | undefined;
            if (lenses) {
              const activeIndex = object.state === 'red' ? 0 : object.state === 'yellow' ? 1 : 2;
              lenses.forEach((lens, index) => {
                const material = lens.material as THREE.MeshStandardMaterial;
                material.emissiveIntensity = index === activeIndex ? 0.9 : 0.04;
              });
            }
          }
        }
      };

      const resize = () => {
        const width = Math.max(1, host.clientWidth);
        const height = Math.max(1, host.clientHeight);
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
        renderer.setSize(width, height, false);
      };
      const resizeObserver = new ResizeObserver(resize);
      resizeObserver.observe(host);
      resize();
      host.dataset.renderer = 'ready';
      renderer.domElement.dataset.renderer = 'ready';
      setStatus('ready');

      const animate = () => {
        if (disposed) return;
        const snapshot = simulationRef.current;
        const night = snapshot.camera.theme === 'night';
        scene.background = new THREE.Color(night ? 0x101a23 : 0xb8d1db);
        (scene.fog as THREE.Fog).color.set(night ? 0x101a23 : 0xb8d1db);
        ambient.intensity = night ? 1.05 : 2.25;
        keyLight.intensity = night ? 2.1 : 3.4;
        (route.material as THREE.MeshStandardMaterial).opacity = snapshot.camera.visualizationMode === 'driving' ? 0.56 : 0.96;
        (route.material as THREE.MeshStandardMaterial).transparent = true;
        route.visible = snapshot.camera.visualizationMode !== 'driving' || showRouteRef.current;
        renderer.domElement.dataset.routeVisible = String(route.visible);
        egoVehicle.position.set(snapshot.vehicle.position.x, 0, snapshot.vehicle.position.z);
        egoVehicle.rotation.y = snapshot.vehicle.headingRad;
        egoShadow.position.set(snapshot.vehicle.position.x, 0.03, snapshot.vehicle.position.z);
        route.position.z = snapshot.vehicle.position.z;
        syncTraffic(snapshot);

        const driving = snapshot.camera.visualizationMode === 'driving';
        const overview = snapshot.camera.visualizationMode === 'overview';
        const targetCamera = overview
          ? new THREE.Vector3(snapshot.vehicle.position.x + 1, 34, snapshot.vehicle.position.z + 29)
          : driving
            ? new THREE.Vector3(snapshot.vehicle.position.x, 6.8, snapshot.vehicle.position.z + 13.5)
            : new THREE.Vector3(snapshot.vehicle.position.x, 17, snapshot.vehicle.position.z + 24);
        camera.position.lerp(targetCamera, overview ? 0.045 : 0.075);
        camera.fov = overview ? 49 : driving ? 54 : 50;
        camera.updateProjectionMatrix();
        const targetLook = overview
          ? new THREE.Vector3(snapshot.vehicle.position.x, 0, snapshot.vehicle.position.z - 31)
          : driving
            ? new THREE.Vector3(snapshot.vehicle.position.x, 1, snapshot.vehicle.position.z - 12)
            : new THREE.Vector3(snapshot.vehicle.position.x + 1.5, 0, snapshot.vehicle.position.z - 18);
        camera.lookAt(targetLook);
        renderer.render(scene, camera);
        renderer.domElement.dataset.egoZ = snapshot.vehicle.position.z.toFixed(3);
        renderer.domElement.dataset.simTime = snapshot.clock.elapsedSeconds.toFixed(3);
        renderer.domElement.dataset.frame = String(Number(renderer.domElement.dataset.frame || 0) + 1);
        animationFrame = window.requestAnimationFrame(animate);
      };
      animationFrame = window.requestAnimationFrame(animate);

      return () => {
        disposed = true;
        window.cancelAnimationFrame(animationFrame);
        resizeObserver.disconnect();
        scene.traverse((object) => {
          if (object instanceof THREE.Mesh) {
            object.geometry.dispose();
            const materials = Array.isArray(object.material) ? object.material : [object.material];
            materials.forEach((material) => {
              if ('map' in material && material.map instanceof THREE.Texture) material.map.dispose();
              material.dispose();
            });
          }
        });
        trafficVisuals.clear();
        renderer.dispose();
        renderer.domElement.remove();
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'WebGL renderer could not be created.';
      host.dataset.renderer = 'error';
      queueMicrotask(() => {
        if (!disposed) {
          setErrorMessage(message);
          setStatus('error');
        }
      });
      return () => {
        disposed = true;
        if (animationFrame) window.cancelAnimationFrame(animationFrame);
        if (typeof renderer !== 'undefined') renderer.dispose();
      };
    }
  }, []);

  return (
    <>
      <div className="scene-shell" ref={hostRef} data-renderer={status} role="img" aria-label="Procedural Three.js scene with a simulated vehicle, road, buildings and traffic">
        {status === 'loading' && <div className="scene-message">Initializing 3D simulation…</div>}
        {status === 'error' && (
          <div className="webgl-error" role="alert">
            <span className="error-mark" aria-hidden="true">!</span>
            <strong>3D renderer unavailable</strong>
            <span>This scene requires a browser with WebGL enabled.</span>
            <small>{errorMessage}</small>
          </div>
        )}
      </div>
      <span className="scene-caption">SYNTHETIC CITY · NOT A LIVE MAP</span>
    </>
  );
}
