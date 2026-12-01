import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import type { SimulationState, Vector2 } from '../domain/types';
import {
  getActiveRoadChunkIndices,
  getRouteLengthM,
  projectRouteDistance,
  ROAD_CHUNK_LENGTH_M,
  ROAD_CHUNK_COUNT,
  ROAD_CHUNK_AHEAD,
  ROAD_CHUNKS_BEHIND,
  sampleRouteAtDistance,
} from './roadChunks';
import { disposeObject3DResources } from './disposeResources';
import { createRibbonGeometry } from './ribbonGeometry';

interface DrivingSceneProps {
  simulation: SimulationState;
  showRouteDuringDrive: boolean;
}

interface RoadChunk {
  group: THREE.Group;
  ground: THREE.Mesh;
  road: THREE.Mesh;
  laneLines: THREE.Mesh[];
  edgeLines: THREE.Mesh[];
  branch: THREE.Mesh;
  crossing: THREE.Group;
  buildings: THREE.Group[];
  index: number | null;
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
  const dark = makeMaterial(0x17212a, 0.48, 0.1);
  const bodyLength = compact ? 3.5 : 4.6;
  const bodyWidth = compact ? 1.45 : 1.82;
  addBox(vehicle, [bodyWidth, 0.72, bodyLength], [0, 0.82, 0], body);
  addBox(vehicle, [bodyWidth * 0.79, 0.72, bodyLength * 0.45], [0, 1.48, -0.18], makeMaterial(compact ? 0x53616b : 0xc4cdd1, 0.38, 0.14));
  const glass = new THREE.MeshStandardMaterial({ color: 0x587b8c, roughness: 0.2, metalness: 0.12, transparent: true, opacity: 0.96, side: THREE.DoubleSide, emissive: 0x101e25, emissiveIntensity: 0.35 });
  const rearWindow = new THREE.Mesh(new THREE.PlaneGeometry(bodyWidth * 0.62, 0.34), glass);
  rearWindow.position.set(0, 1.53, -0.18 + bodyLength * 0.45 / 2 + 0.015);
  vehicle.add(rearWindow);
  const frontWindow = new THREE.Mesh(new THREE.PlaneGeometry(bodyWidth * 0.62, 0.34), glass);
  frontWindow.position.set(0, 1.53, -0.18 - bodyLength * 0.45 / 2 - 0.015);
  frontWindow.rotation.y = Math.PI;
  vehicle.add(frontWindow);
  const sideWindowGeometry = new THREE.PlaneGeometry(bodyLength * 0.28, 0.34);
  for (const side of [-1, 1]) {
    const sideWindow = new THREE.Mesh(sideWindowGeometry, glass);
    sideWindow.position.set(side * (bodyWidth * 0.79 / 2 + 0.012), 1.53, -0.18);
    sideWindow.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
    vehicle.add(sideWindow);
  }
  addBox(vehicle, [bodyWidth * 0.94, 0.12, 0.26], [0, 0.62, -bodyLength * 0.5 + 0.08], makeMaterial(0xeef5f8, 0.42));
  addBox(vehicle, [bodyWidth * 0.94, 0.13, 0.22], [0, 0.62, bodyLength * 0.5 - 0.06], makeMaterial(0xd94a45, 0.42));
  if (!compact) {
    const headlights: THREE.SpotLight[] = [];
    for (const x of [-0.55, 0.55]) {
      const lensMaterial = new THREE.MeshStandardMaterial({ color: 0xffe8bd, emissive: 0xffd18b, emissiveIntensity: 1.2 });
      addBox(vehicle, [0.32, 0.13, 0.06], [x, 0.66, -bodyLength * 0.5 - 0.03], lensMaterial);
      const headlight = new THREE.SpotLight(0xffe5b5, 0, 46, Math.PI / 5, 0.85, 1.25);
      headlight.position.set(x, 0.72, -bodyLength * 0.5);
      headlight.target.position.set(x, 0, -20);
      vehicle.add(headlight, headlight.target);
      headlights.push(headlight);
    }
    vehicle.userData.headlights = headlights;
  }
  const wheelGeometry = new THREE.CylinderGeometry(compact ? 0.31 : 0.38, compact ? 0.31 : 0.38, 0.2, 18);
  for (const x of [-(bodyWidth / 2 + 0.14), bodyWidth / 2 + 0.14]) {
    for (const z of [-bodyLength * 0.31, bodyLength * 0.31]) {
      const wheel = new THREE.Mesh(wheelGeometry, dark);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(x, 0.39, z);
      wheel.castShadow = true;
      vehicle.add(wheel);
    }
  }
  return vehicle;
};

const makeSignTexture = (speedLimitKmh: number | null) => {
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
  context.font = '700 78px sans-serif';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(speedLimitKmh === null ? '?' : String(speedLimitKmh), 128, 133);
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
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.4), new THREE.MeshStandardMaterial({ color: 0xffffff, side: THREE.DoubleSide, roughness: 0.5 }));
    sign.position.set(0, 2.68, 0.02);
    group.add(sign);
    group.userData.signFace = sign;
  }
  return group;
};

const updateRibbonGeometry = (
  geometry: THREE.BufferGeometry,
  routePoints: Vector2[],
  startDistanceM: number,
  endDistanceM: number,
  widthM: number,
  offsetM: number,
  dashed: boolean,
  origin: Vector2,
) => {
  const attribute = geometry.getAttribute('position') as THREE.BufferAttribute;
  const halfWidth = widthM / 2;
  const writePair = (vertex: number, distanceM: number, dashOffsetM: number) => {
    const sample = sampleRouteAtDistance(routePoints, distanceM);
    const sideX = Math.cos(sample.headingRad);
    const sideZ = Math.sin(sample.headingRad);
    const centerX = sample.x - origin.x + sideX * (offsetM + dashOffsetM);
    const centerZ = sample.z - origin.z + sideZ * (offsetM + dashOffsetM);
    attribute.setXYZ(vertex, centerX - sideX * halfWidth, 0, centerZ - sideZ * halfWidth);
    attribute.setXYZ(vertex + 1, centerX + sideX * halfWidth, 0, centerZ + sideZ * halfWidth);
  };

  if (dashed) {
    const dashCount = attribute.count / 4;
    for (let dash = 0; dash < dashCount; dash += 1) {
      const dashStart = startDistanceM + dash * 8;
      const dashEnd = Math.min(endDistanceM, dashStart + 4.6);
      const vertex = dash * 4;
      writePair(vertex, dashStart, 0);
      writePair(vertex + 2, dashEnd, 0);
    }
  } else {
    const sectionCount = attribute.count / 2 - 1;
    for (let section = 0; section <= sectionCount; section += 1) {
      const progress = section / sectionCount;
      writePair(section * 2, startDistanceM + (endDistanceM - startDistanceM) * progress, 0);
    }
  }
  attribute.needsUpdate = true;
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
};

const createBuilding = (variant: number) => {
  const group = new THREE.Group();
  const width = 6.2 + (variant % 2) * 2.2;
  const height = 7 + (variant % 3) * 2.3;
  const depth = 7.5 + (variant % 2) * 2.5;
  const palette = [0x56656d, 0x667277, 0x526168, 0x74766d];
  addBox(group, [width, height, depth], [0, height / 2, 0], makeMaterial(palette[variant % palette.length]));
  const windowMaterial = new THREE.MeshStandardMaterial({ color: 0x46585e, emissive: 0x8fb8c0, emissiveIntensity: 0.16, roughness: 0.55 });
  const facingSide = variant % 2 === 0 ? -1 : 1;
  for (let row = 0; row < Math.floor(height / 2.5); row += 1) {
    for (let column = 0; column < 2; column += 1) {
      const pane = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.75), windowMaterial);
      pane.position.set(facingSide * (width / 2 + 0.01), 1.6 + row * 1.7, -1.7 + column * 3.1);
      pane.rotation.y = facingSide < 0 ? -Math.PI / 2 : Math.PI / 2;
      group.add(pane);
    }
  }
  return group;
};

const createRoadChunk = (
  groundMaterial: THREE.Material,
  roadMaterial: THREE.Material,
  laneMaterial: THREE.Material,
  edgeMaterial: THREE.Material,
  branchMaterial: THREE.Material,
  crossingMaterial: THREE.Material,
): RoadChunk => {
  const group = new THREE.Group();
  const ground = new THREE.Mesh(createRibbonGeometry(24), groundMaterial);
  const road = new THREE.Mesh(createRibbonGeometry(24), roadMaterial);
  const laneLines = [-1.8, 1.8].map(() => new THREE.Mesh(createRibbonGeometry(6, true), laneMaterial));
  const edgeLines = [-7.1, 7.1].map(() => new THREE.Mesh(createRibbonGeometry(24), edgeMaterial));
  ground.position.y = -0.15;
  road.position.y = 0;
  ground.receiveShadow = true;
  road.receiveShadow = true;
  laneLines.forEach((line) => { line.position.y = 0.035; line.receiveShadow = true; });
  edgeLines.forEach((line) => { line.position.y = 0.04; line.receiveShadow = true; });
  group.add(ground, road, ...laneLines, ...edgeLines);

  const branch = new THREE.Mesh(new THREE.PlaneGeometry(62, 15), branchMaterial);
  branch.receiveShadow = true;
  branch.rotation.x = -Math.PI / 2;
  branch.position.y = 0.012;
  group.add(branch);

  const crossing = new THREE.Group();
  for (let stripe = 0; stripe < 10; stripe += 1) {
    addBox(crossing, [0.66, 0.025, 3.2], [-4.95 + stripe * 1.1, 0.035, 0], crossingMaterial);
  }
  group.add(crossing);

  const buildings = Array.from({ length: 4 }, (_, index) => {
    const building = createBuilding(index);
    group.add(building);
    return building;
  });
  return { group, ground, road, laneLines, edgeLines, branch, crossing, buildings, index: null };
};

const updateRoadChunk = (chunk: RoadChunk, index: number, routePoints: Vector2[]) => {
  const startDistanceM = index * ROAD_CHUNK_LENGTH_M;
  const endDistanceM = startDistanceM + ROAD_CHUNK_LENGTH_M;
  const origin = sampleRouteAtDistance(routePoints, startDistanceM);
  const crossingAt = sampleRouteAtDistance(routePoints, startDistanceM + 20);
  chunk.group.position.set(origin.x, 0, origin.z);
  updateRibbonGeometry(chunk.ground.geometry, routePoints, startDistanceM, endDistanceM, 180, 0, false, origin);
  updateRibbonGeometry(chunk.road.geometry, routePoints, startDistanceM, endDistanceM, 15, 0, false, origin);
  chunk.laneLines.forEach((line, lineIndex) => updateRibbonGeometry(line.geometry, routePoints, startDistanceM, endDistanceM, 0.14, lineIndex === 0 ? -1.8 : 1.8, true, origin));
  chunk.edgeLines.forEach((line, lineIndex) => updateRibbonGeometry(line.geometry, routePoints, startDistanceM, endDistanceM, 0.16, lineIndex === 0 ? -7.1 : 7.1, false, origin));

  const sideX = Math.cos(crossingAt.headingRad);
  const sideZ = Math.sin(crossingAt.headingRad);
  chunk.branch.position.set(crossingAt.x - origin.x + sideX * 36, 0.012, crossingAt.z - origin.z + sideZ * 36);
  chunk.branch.rotation.y = -crossingAt.headingRad;
  chunk.branch.visible = index === 0 || index % 4 === 0;
  chunk.crossing.position.set(crossingAt.x - origin.x, 0, crossingAt.z - origin.z);
  chunk.crossing.rotation.y = -crossingAt.headingRad;
  chunk.crossing.visible = chunk.branch.visible;

  chunk.buildings.forEach((building, buildingIndex) => {
    const station = sampleRouteAtDistance(routePoints, startDistanceM + (buildingIndex % 2 === 0 ? 8 : 35));
    const side = buildingIndex < 2 ? -1 : 1;
    const lateral = side * (20 + (buildingIndex % 2) * 6);
    building.position.set(station.x - origin.x + Math.cos(station.headingRad) * lateral, 0, station.z - origin.z + Math.sin(station.headingRad) * lateral);
    building.rotation.y = -station.headingRad;
  });
  chunk.index = index;
};

const createRouteGeometry = (points: Vector2[]) => {
  const curvePoints = points.map((point) => new THREE.Vector3(point.x, 0.12, point.z));
  const curve = new THREE.CatmullRomCurve3(curvePoints, false, 'catmullrom', 0.1);
  return new THREE.TubeGeometry(curve, Math.max(32, points.length * 2), 0.12, 7, false);
};

// Road half-width is 7.5 m; the pin stands just beyond the 7.1 m edge line.
const DESTINATION_MARKER_KERB_OFFSET_M = 8.6;

const createDestinationMarker = () => {
  const marker = new THREE.Group();
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 4, 8), new THREE.MeshStandardMaterial({ color: 0x56d7ee, emissive: 0x167b8a, emissiveIntensity: 0.6 }));
  stem.position.y = 2;
  const beacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.9, 0), new THREE.MeshStandardMaterial({ color: 0xffc65c, emissive: 0x9b5f12, emissiveIntensity: 0.8 }));
  beacon.position.y = 4.9;
  marker.add(stem, beacon);
  return marker;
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
    let lastFrameTime = 0;
    let lastMetricTime = 0;
    let frameCount = 0;
    let totalFrameTime = 0;
    const frameTimes = new Array<number>(300).fill(0);
    let frameTimesCursor = 0;
    let frameTimesFilled = 0;
    let routeScenario = '';
    let sceneTheme = '';
    let routeLengthMeters = 0;
    let previousSimTime = 0;
    let renderedPoseReady = false;
    let cameraPoseReady = false;
    let renderedHeading = 0;
    let renderedRouteIndex = Number.NaN;
    const trafficVisuals = new Map<string, THREE.Group>();
    const signTextures = new Map<string, THREE.CanvasTexture>();
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x101a23);
    scene.fog = new THREE.Fog(0x101a23, 48, 260);
    const camera = new THREE.PerspectiveCamera(54, 1, 0.1, 520);
    const cameraTarget = new THREE.PerspectiveCamera();
    const targetVehiclePosition = new THREE.Vector3();
    const renderedVehiclePosition = new THREE.Vector3();
    const cameraPositionTarget = new THREE.Vector3();
    const cameraLookTarget = new THREE.Vector3();
    const forward = new THREE.Vector3();
    const side = new THREE.Vector3();

    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.7));
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.domElement.setAttribute('aria-hidden', 'true');
      host.prepend(renderer.domElement);

      const ambient = new THREE.HemisphereLight(0xc5d8e2, 0x273038, 1.55);
      scene.add(ambient);
      const keyLight = new THREE.DirectionalLight(0xffe8c5, 2.5);
      keyLight.position.set(-12, 28, 14);
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.left = -32;
      keyLight.shadow.camera.right = 32;
      keyLight.shadow.camera.top = 42;
      keyLight.shadow.camera.bottom = -42;
      keyLight.shadow.camera.far = 160;
      keyLight.shadow.bias = -0.0003;
      keyLight.shadow.normalBias = 0.035;
      keyLight.shadow.camera.updateProjectionMatrix();
      scene.add(keyLight, keyLight.target);

      const groundMaterial = makeMaterial(0x263138);
      const roadMaterial = makeMaterial(0x39464d, 0.96);
      const laneMaterial = makeMaterial(0xe2e7e8, 0.8);
      const edgeMaterial = makeMaterial(0x8d9ba1, 0.78);
      const branchMaterial = makeMaterial(0x364249, 0.95);
      const crossingMaterial = makeMaterial(0xc5ced0);
      const roadChunks = Array.from({ length: ROAD_CHUNK_COUNT }, () => createRoadChunk(groundMaterial, roadMaterial, laneMaterial, edgeMaterial, branchMaterial, crossingMaterial));
      roadChunks.forEach((chunk) => scene.add(chunk.group));

      const routeMaterial = new THREE.MeshStandardMaterial({ color: 0x53d7ed, emissive: 0x12768a, emissiveIntensity: 0.5, roughness: 0.32, transparent: true, opacity: 0.96 });
      const route = new THREE.Mesh(new THREE.BufferGeometry(), routeMaterial);
      route.position.set(0, 0, 0);
      scene.add(route);
      const destinationMarker = createDestinationMarker();
      scene.add(destinationMarker);

      const egoShadow = new THREE.Mesh(new THREE.CircleGeometry(1, 32), new THREE.MeshBasicMaterial({ color: 0x030609, transparent: true, opacity: 0.3, depthWrite: false }));
      egoShadow.rotation.x = -Math.PI / 2;
      egoShadow.scale.set(1.4, 1, 2.2);
      egoShadow.position.y = 0.025;
      scene.add(egoShadow);
      const egoVehicle = createVehicle(0xe9edf0);
      scene.add(egoVehicle);

      const syncTraffic = (snapshot: SimulationState) => {
        const activeIds = new Set(snapshot.trafficObjects.map((object) => object.id));
        for (const [id, visual] of trafficVisuals) {
          if (activeIds.has(id)) continue;
          scene.remove(visual);
          disposeObject3DResources(visual);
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
          visual.rotation.y = -object.headingRad;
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
          if (object.kind === 'speed-sign') {
            const face = visual.userData.signFace as THREE.Mesh | undefined;
            const material = face?.material as THREE.MeshStandardMaterial | undefined;
            if (face && material) {
              const key = object.speedLimitKmh === null || object.speedLimitKmh === undefined ? 'unknown' : String(object.speedLimitKmh);
              let texture = signTextures.get(key);
              if (!texture) {
                texture = makeSignTexture(object.speedLimitKmh ?? null) ?? undefined;
                if (texture) signTextures.set(key, texture);
              }
              if (texture && material.map !== texture) {
                material.map = texture;
                material.needsUpdate = true;
              }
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
        const now = performance.now();
        const frameTimeMs = lastFrameTime === 0 ? 1000 / 60 : now - lastFrameTime;
        const deltaSeconds = Math.min(0.1, frameTimeMs / 1000);
        lastFrameTime = now;
        frameCount += 1;
        totalFrameTime += frameTimeMs;
        frameTimes[frameTimesCursor] = frameTimeMs;
        frameTimesCursor = (frameTimesCursor + 1) % frameTimes.length;
        frameTimesFilled = Math.min(frameTimes.length, frameTimesFilled + 1);

        const snapshot = simulationRef.current;
        const night = snapshot.camera.theme === 'night';
        if (sceneTheme !== snapshot.camera.theme) {
          (scene.background as THREE.Color).setHex(night ? 0x101a23 : 0xb8d1db);
          (scene.fog as THREE.Fog).color.setHex(night ? 0x101a23 : 0xb8d1db);
          groundMaterial.color.setHex(night ? 0x263138 : 0x9ba8a4);
          roadMaterial.color.setHex(night ? 0x39464d : 0x5f6d71);
          laneMaterial.color.setHex(night ? 0xe2e7e8 : 0xf7f8f5);
          edgeMaterial.color.setHex(night ? 0x8d9ba1 : 0x46545a);
          branchMaterial.color.setHex(night ? 0x364249 : 0x67767a);
          crossingMaterial.color.setHex(night ? 0xc5ced0 : 0xf8f8f4);
          ambient.intensity = night ? 0.85 : 2.25;
          keyLight.intensity = night ? 0.65 : 3.4;
          const headlights = egoVehicle.userData.headlights as THREE.SpotLight[] | undefined;
          headlights?.forEach((headlight) => { headlight.intensity = night ? 900 : 0; });
          sceneTheme = snapshot.camera.theme;
        }

        const simulationReset = snapshot.clock.elapsedSeconds < previousSimTime;
        previousSimTime = snapshot.clock.elapsedSeconds;
        if (simulationReset) {
          renderedPoseReady = false;
          cameraPoseReady = false;
        }
        if (routeScenario !== snapshot.scenario.id) {
          route.geometry.dispose();
          route.geometry = createRouteGeometry(snapshot.navigation.routePoints);
          routeLengthMeters = getRouteLengthM(snapshot.navigation.routePoints);
          const destination = sampleRouteAtDistance(snapshot.navigation.routePoints, routeLengthMeters);
          // Stand the pin on the right kerb so it never grows out of the vehicle stopped at the endpoint.
          destinationMarker.position.set(
            destination.x + Math.cos(destination.headingRad) * DESTINATION_MARKER_KERB_OFFSET_M,
            0,
            destination.z + Math.sin(destination.headingRad) * DESTINATION_MARKER_KERB_OFFSET_M,
          );
          renderer.domElement.dataset.destinationMarkerX = destinationMarker.position.x.toFixed(3);
          renderer.domElement.dataset.destinationMarkerZ = destinationMarker.position.z.toFixed(3);
          roadChunks.forEach((chunk) => { chunk.index = null; });
          renderedRouteIndex = Number.NaN;
          renderedPoseReady = false;
          cameraPoseReady = false;
          routeScenario = snapshot.scenario.id;
        }
        routeMaterial.opacity = snapshot.camera.visualizationMode === 'driving' ? 0.56 : 0.96;
        route.visible = snapshot.camera.visualizationMode !== 'driving' || showRouteRef.current;
        renderer.domElement.dataset.routeVisible = String(route.visible);

        targetVehiclePosition.set(snapshot.vehicle.position.x, 0, snapshot.vehicle.position.z);
        if (!renderedPoseReady) {
          renderedVehiclePosition.copy(targetVehiclePosition);
          renderedHeading = snapshot.vehicle.headingRad;
          renderedPoseReady = true;
        } else {
          const poseBlend = 1 - Math.exp(-deltaSeconds * 18 * snapshot.clock.playbackRate);
          renderedVehiclePosition.lerp(targetVehiclePosition, poseBlend);
          const headingDelta = Math.atan2(Math.sin(snapshot.vehicle.headingRad - renderedHeading), Math.cos(snapshot.vehicle.headingRad - renderedHeading));
          renderedHeading += headingDelta * poseBlend;
        }
        egoVehicle.position.copy(renderedVehiclePosition);
        egoVehicle.rotation.y = -renderedHeading;
        egoShadow.position.set(renderedVehiclePosition.x, 0.03, renderedVehiclePosition.z);
        keyLight.position.set(renderedVehiclePosition.x - 12, 28, renderedVehiclePosition.z + 14);
        keyLight.target.position.copy(renderedVehiclePosition);

        const routeDistanceM = snapshot.vehicle.gpsAvailable
          ? snapshot.navigation.routeProgress * routeLengthMeters
          : projectRouteDistance(snapshot.vehicle.position, snapshot.navigation.routePoints);
        destinationMarker.visible = snapshot.camera.visualizationMode !== 'driving'
          && routeDistanceM >= routeLengthMeters - 400;
        const routeIndex = Math.floor(routeDistanceM / ROAD_CHUNK_LENGTH_M);
        if (routeIndex !== renderedRouteIndex) {
          const chunkIndices = getActiveRoadChunkIndices(Math.max(0, routeDistanceM));
          chunkIndices.forEach((index, slotIndex) => {
            updateRoadChunk(roadChunks[slotIndex], index, snapshot.navigation.routePoints);
          });
          renderedRouteIndex = routeIndex;
        }
        syncTraffic(snapshot);
        renderer.domElement.dataset.resourceScenario = snapshot.scenario.id;
        renderer.domElement.dataset.mode = snapshot.camera.visualizationMode;
        renderer.domElement.dataset.theme = snapshot.camera.theme;
        renderer.domElement.dataset.destinationMarkerVisible = String(destinationMarker.visible);

        const heading = renderedHeading;
        forward.set(Math.sin(heading), 0, -Math.cos(heading));
        side.set(Math.cos(heading), 0, Math.sin(heading));
        const driving = snapshot.camera.visualizationMode === 'driving';
        const overview = snapshot.camera.visualizationMode === 'overview';
        const cameraDistance = overview ? 28 : driving ? 9.5 : 18;
        const cameraHeight = overview ? 27 : driving ? 4.8 : 13;
        cameraPositionTarget.set(
          renderedVehiclePosition.x - forward.x * cameraDistance,
          cameraHeight,
          renderedVehiclePosition.z - forward.z * cameraDistance,
        );
        cameraLookTarget.copy(renderedVehiclePosition).addScaledVector(forward, overview ? 24 : driving ? 4.5 : 6).addScaledVector(side, overview ? 0 : 1.5);
        cameraLookTarget.y = overview ? 0 : 1.2;
        cameraTarget.position.copy(cameraPositionTarget);
        cameraTarget.lookAt(cameraLookTarget);
        if (!cameraPoseReady) {
          camera.position.copy(cameraPositionTarget);
          camera.quaternion.copy(cameraTarget.quaternion);
          cameraPoseReady = true;
        } else {
          camera.position.lerp(cameraPositionTarget, 1 - Math.exp(-deltaSeconds * 8 * snapshot.clock.playbackRate));
          camera.quaternion.slerp(cameraTarget.quaternion, 1 - Math.exp(-deltaSeconds * 9 * snapshot.clock.playbackRate));
        }
        camera.fov = overview ? 49 : driving ? 54 : 50;
        camera.updateProjectionMatrix();
        renderer.render(scene, camera);

        renderer.domElement.dataset.egoX = snapshot.vehicle.position.x.toFixed(3);
        renderer.domElement.dataset.egoZ = snapshot.vehicle.position.z.toFixed(3);
        renderer.domElement.dataset.cameraHeading = renderedHeading.toFixed(3);
        renderer.domElement.dataset.simTime = snapshot.clock.elapsedSeconds.toFixed(3);
        renderer.domElement.dataset.routeAnchorX = String(snapshot.navigation.routePoints[0]?.x ?? 0);
        renderer.domElement.dataset.routeAnchorZ = String(snapshot.navigation.routePoints[0]?.z ?? 0);
        renderer.domElement.dataset.speedSignLimit = String(snapshot.trafficObjects.find((object) => object.kind === 'speed-sign')?.speedLimitKmh ?? 'UNKNOWN');
        renderer.domElement.dataset.roadChunkCount = String(roadChunks.length);
        renderer.domElement.dataset.roadChunkFirst = String(roadChunks[0].index ?? '');
        renderer.domElement.dataset.roadChunkLast = String(roadChunks.at(-1)?.index ?? '');
        renderer.domElement.dataset.roadCoverageBehindM = String(ROAD_CHUNKS_BEHIND * ROAD_CHUNK_LENGTH_M);
        renderer.domElement.dataset.roadCoverageAheadM = String(ROAD_CHUNK_AHEAD * ROAD_CHUNK_LENGTH_M);
        if (now - lastMetricTime >= 1000) {
          const sortedFrameTimes = frameTimes.slice(0, frameTimesFilled).sort((a, b) => a - b);
          renderer.domElement.dataset.fpsAverage = (frameCount / Math.max(0.001, totalFrameTime / 1000)).toFixed(1);
          renderer.domElement.dataset.frameTimeP95Ms = (sortedFrameTimes[Math.min(sortedFrameTimes.length - 1, Math.floor(sortedFrameTimes.length * 0.95))] ?? 0).toFixed(2);
          renderer.domElement.dataset.drawCalls = String(renderer.info.render.calls);
          renderer.domElement.dataset.geometryCount = String(renderer.info.memory.geometries);
          renderer.domElement.dataset.textureCount = String(renderer.info.memory.textures);
          let sceneObjectCount = 0;
          const sceneGeometries = new Set<THREE.BufferGeometry>();
          scene.traverse((object) => {
            sceneObjectCount += 1;
            if (object instanceof THREE.Mesh) sceneGeometries.add(object.geometry);
          });
          renderer.domElement.dataset.sceneObjectCount = String(sceneObjectCount);
          renderer.domElement.dataset.sceneGeometryCount = String(sceneGeometries.size);
          renderer.domElement.dataset.metricsScenario = snapshot.scenario.id;
          renderer.domElement.dataset.frame = String(frameCount);
          lastMetricTime = now;
        }
        animationFrame = window.requestAnimationFrame(animate);
      };
      animationFrame = window.requestAnimationFrame(animate);

      return () => {
        disposed = true;
        window.cancelAnimationFrame(animationFrame);
        resizeObserver.disconnect();
        disposeObject3DResources(scene);
        signTextures.clear();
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
        disposeObject3DResources(scene);
        if (typeof renderer !== 'undefined') renderer.dispose();
      };
    }
  }, []);

  return (
    <>
      <div className="scene-shell" ref={hostRef} data-renderer={status} role="img" aria-label="Procedural Three.js scene with a simulated vehicle, continuous recycled roads, buildings and traffic">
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

