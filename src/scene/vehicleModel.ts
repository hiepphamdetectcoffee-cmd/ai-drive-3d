import * as THREE from 'three';

export const makeMaterial = (color: number | string, roughness = 0.78, metalness = 0.04) => new THREE.MeshStandardMaterial({ color, roughness, metalness });

export const addBox = (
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

export const createVehicle = (color: number, compact = false) => {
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
