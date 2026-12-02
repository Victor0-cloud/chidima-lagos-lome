import * as THREE from 'three';
import { ROAD_END_Z, ROAD_HALF } from './roads';
import { routeFrame, routePose } from './route';

const Z0 = 680;
const Z1 = ROAD_END_Z;

export function buildRouteWorld(scene: THREE.Scene): void {
  const dirt = new THREE.MeshStandardMaterial({ color: 0xc47a45, roughness: 1 });
  const grass = new THREE.MeshStandardMaterial({ color: 0xc4a15a, roughness: 1 });
  const roadMap = tarmacTexture();
  roadMap.wrapS = THREE.RepeatWrapping;
  roadMap.wrapT = THREE.RepeatWrapping;
  const asphalt = new THREE.MeshStandardMaterial({ map: roadMap, color: 0xffffff, roughness: 0.88 });
  ribbon(scene, Z0, Z1, 5, ROAD_HALF + 3.2, dirt, 0.12);
  ribbon(scene, Z0, Z1, 5, ROAD_HALF, asphalt, 0.42);
  terrain(scene, grass);
  dress(scene);
}

function tarmacTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const g = canvas.getContext('2d')!;
  g.fillStyle = '#23272c';
  g.fillRect(0, 0, 128, 256);
  g.strokeStyle = '#f4f1ea';
  g.lineWidth = 5;
  g.beginPath();
  g.moveTo(7, 0);
  g.lineTo(7, 256);
  g.moveTo(121, 0);
  g.lineTo(121, 256);
  g.stroke();
  g.strokeStyle = '#e6c84a';
  g.lineWidth = 3;
  g.setLineDash([22, 18]);
  g.beginPath();
  g.moveTo(64, 0);
  g.lineTo(64, 256);
  g.stroke();
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function ribbon(
  scene: THREE.Scene,
  z0: number,
  z1: number,
  step: number,
  half: number,
  material: THREE.Material,
  yLift: number,
): void {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const count = Math.floor((z1 - z0) / step) + 1;
  for (let i = 0; i < count; i++) {
    const z = z0 + i * step;
    const left = edge(z, -half, yLift);
    const right = edge(z, half, yLift);
    positions.push(left.x, left.y, left.z, right.x, right.y, right.z);
    uvs.push(0, i * 0.35, 1, i * 0.35);
    if (i > 0) {
      const a = (i - 1) * 2;
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.receiveShadow = true;
  scene.add(mesh);
}

function edge(z: number, lateral: number, lift: number): { x: number; y: number; z: number } {
  const pose = routePose(z, lateral, 0);
  return { x: pose.x, y: pose.y + lift, z: pose.z };
}

function terrain(scene: THREE.Scene, material: THREE.Material): void {
  const stepZ = 16;
  const stepL = 10;
  const lats: number[] = [];
  for (let lat = -80; lat <= 80; lat += stepL) lats.push(lat);
  const rows = Math.floor((Z1 - Z0) / stepZ) + 1;
  const positions: number[] = [];
  const indices: number[] = [];
  for (let iz = 0; iz < rows; iz++) {
    const z = Z0 + iz * stepZ;
    const frame = routeFrame(z);
    for (const lat of lats) {
      const fall = Math.exp(-Math.abs(lat) / 46);
      const y = frame.y * (0.25 + 0.75 * fall);
      const pose = routePose(z, lat, 0);
      positions.push(pose.x, y, pose.z);
    }
  }
  const cols = lats.length;
  for (let iz = 0; iz < rows - 1; iz++) {
    for (let ix = 0; ix < cols - 1; ix++) {
      const a = iz * cols + ix;
      indices.push(a, a + cols, a + 1, a + 1, a + cols, a + cols + 1);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.receiveShadow = true;
  scene.add(mesh);
}

function dress(scene: THREE.Scene): void {
  const trunk = new THREE.MeshStandardMaterial({ color: 0x6b3f24, roughness: 0.9 });
  const leaf = new THREE.MeshStandardMaterial({ color: 0x2f7a32, roughness: 0.75 });
  const palmLeaf = new THREE.MeshStandardMaterial({ color: 0x3d8f45, roughness: 0.7 });
  const hut = new THREE.MeshStandardMaterial({ color: 0xc4a574, roughness: 0.85 });
  const roof = new THREE.MeshStandardMaterial({ color: 0x8a3b24, roughness: 0.7 });
  const pole = new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.6 });
  const stall = new THREE.MeshStandardMaterial({ color: 0xf5c400, roughness: 0.5 });

  for (let z = 740; z < 1500; z += 22) {
    for (const side of [-1, 1]) {
      const pose = routePose(z, side * 14, 0);
      if ((z / 22) % 2 < 1) palm(scene, pose.x, pose.y, pose.z, trunk, palmLeaf);
      else tree(scene, pose.x, pose.y, pose.z, trunk, leaf);
      if (z % 66 < 22) {
        const grass = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.7, 5), leaf);
        const gpose = routePose(z + 6, side * 9, 0);
        grass.position.set(gpose.x, gpose.y + 0.3, gpose.z);
        scene.add(grass);
      }
    }
  }

  for (let z = 2100; z < 3050; z += 16) {
    for (const side of [-1, 1]) {
      const pose = routePose(z, side * 13, 0);
      palm(scene, pose.x, pose.y, pose.z, trunk, palmLeaf);
    }
  }
  for (let z = 3500; z < 4300; z += 24) {
    for (const side of [-1, 1]) {
      const pose = routePose(z, side * 14, 0);
      tree(scene, pose.x, pose.y, pose.z, trunk, leaf);
    }
  }
  placeSign(scene, 2300, 'COTONOU');
  placeSign(scene, 3200, 'HILLACONDJI');
  placeSign(scene, 4300, 'LOME');
  checkpointBooth(scene, 3200);

  for (let z = 760; z < 1500; z += 36) {
    const pose = routePose(z, 16, 0);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 6, 6), pole);
    post.position.set(pose.x, pose.y + 3, pose.z);
    post.castShadow = true;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.06, 0.06), pole);
    arm.position.set(pose.x, pose.y + 5.6, pose.z);
    scene.add(post, arm);
  }

  const villages = [860, 1120, 1360];
  for (const z of villages) {
    for (let i = 0; i < 3; i++) {
      const pose = routePose(z + i * 8, 20 + (i % 2) * 4, 0);
      const walls = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.2, 2.8), hut);
      walls.position.set(pose.x, pose.y + 1.1, pose.z);
      walls.castShadow = true;
      const cap = new THREE.Mesh(new THREE.ConeGeometry(2.4, 1.1, 4), roof);
      cap.position.set(pose.x, pose.y + 2.6, pose.z);
      cap.rotation.y = 0.4;
      scene.add(walls, cap);
    }
    const kiosk = routePose(z + 4, 11, 0);
    const box = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2, 1.6), stall);
    box.position.set(kiosk.x, kiosk.y + 1, kiosk.z);
    box.castShadow = true;
    const awning = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.08, 1.8), roof);
    awning.position.set(kiosk.x, kiosk.y + 2.1, kiosk.z);
    scene.add(box, awning);
  }
}

function placeSign(scene: THREE.Scene, z: number, text: string): void {
  const pose = routePose(z, 11, 0);
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const g = canvas.getContext('2d')!;
  g.fillStyle = '#14233b';
  g.fillRect(0, 0, 512, 128);
  g.fillStyle = '#fde68a';
  g.font = 'bold 64px sans-serif';
  g.textAlign = 'center';
  g.fillText(text, 256, 84);
  const board = new THREE.Mesh(
    new THREE.PlaneGeometry(4.2, 1),
    new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(canvas) }),
  );
  board.position.set(pose.x, pose.y + 2.4, pose.z);
  board.lookAt(pose.x - 4, pose.y + 2.4, pose.z);
  scene.add(board);
}

function checkpointBooth(scene: THREE.Scene, z: number): void {
  const brick = new THREE.MeshStandardMaterial({ color: 0xc4745a, roughness: 0.82 });
  const pose = routePose(z, 8.5, 0);
  const booth = new THREE.Mesh(new THREE.BoxGeometry(3.2, 3.4, 8), brick);
  booth.position.set(pose.x, pose.y + 1.7, pose.z);
  booth.castShadow = true;
  scene.add(booth);
  const bar = new THREE.Mesh(
    new THREE.BoxGeometry(14, 0.35, 0.35),
    new THREE.MeshStandardMaterial({ color: 0xf5d90a, roughness: 0.5 }),
  );
  const gate = routePose(z + 10, 0, 0);
  bar.position.set(gate.x, gate.y + 1.1, gate.z);
  bar.rotation.y = gate.heading;
  scene.add(bar);
}

function tree(
  scene: THREE.Scene,
  x: number,
  y: number,
  z: number,
  trunkMat: THREE.Material,
  leafMat: THREE.Material,
): void {
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 2.2, 6), trunkMat);
  trunk.position.set(x, y + 1.1, z);
  trunk.castShadow = true;
  const crown = new THREE.Mesh(new THREE.SphereGeometry(1.3, 8, 6), leafMat);
  crown.position.set(x, y + 2.6, z);
  crown.castShadow = true;
  scene.add(trunk, crown);
}

function palm(
  scene: THREE.Scene,
  x: number,
  y: number,
  z: number,
  trunkMat: THREE.Material,
  leafMat: THREE.Material,
): void {
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.16, 5, 6), trunkMat);
  trunk.position.set(x, y + 2.5, z);
  trunk.castShadow = true;
  scene.add(trunk);
  for (let i = 0; i < 5; i++) {
    const frond = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.04, 1.6), leafMat);
    frond.position.set(x, y + 5, z);
    frond.rotation.y = (i / 5) * Math.PI * 2;
    frond.rotation.x = 0.6;
    scene.add(frond);
  }
}
