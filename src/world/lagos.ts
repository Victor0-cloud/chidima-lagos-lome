import * as THREE from 'three';
import { earthTexture, facadeTexture, nightRoadTexture, roadTexture, wallColor } from '../render/facades';
import { makePerson, type Person, wavePeople } from './people';
import { buildRouteWorld } from './route-mesh';
import {
  BRIDGE,
  BORDER_STOP_Z,
  CITY_END_Z,
  NIGHT_Z,
  CROSS_HALF_WIDTH,
  CROSS_STREETS,
  FUEL_Z,
  GATE_X,
  ROAD_END_Z,
  ROAD_HALF,
  ROAD_START_Z,
  groundHeight,
} from './roads';

export interface AABB {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  /** When false the box stays in the list but does not stop the car. */
  live?: boolean;
}

export type WindowMode = 'idle' | 'now' | 'clean' | 'paid';

export interface LagosWorld {
  colliders: AABB[];
  people: Person[];
  windows: THREE.MeshStandardMaterial[];
  barrier: THREE.Group;
  barrierCollider: AABB;
  pump: THREE.Vector3;
  update: (time: number) => void;
  setWindow: (index: number, mode: WindowMode) => void;
  setBarrierOpen: (open: boolean) => void;
}

const SHOPS = ['Mama Nkechi', 'Suya Spot', 'Ankara', 'Phone Charge', 'Pure Water', 'Tailor', 'Cold Room', 'Cement'];

export function buildLagos(scene: THREE.Scene): LagosWorld {
  const colliders: AABB[] = [];
  const people: Person[] = [];

  const cityGround = new THREE.Mesh(new THREE.PlaneGeometry(420, CITY_END_Z + 80), new THREE.MeshStandardMaterial({
    map: earthTexture(true),
    roughness: 0.95,
  }));
  cityGround.rotation.x = -Math.PI / 2;
  cityGround.position.set(0, -0.05, CITY_END_Z * 0.45);
  cityGround.receiveShadow = true;
  scene.add(cityGround);

  const red = new THREE.Mesh(new THREE.PlaneGeometry(520, ROAD_END_Z - CITY_END_Z + 200), new THREE.MeshStandardMaterial({
    map: earthTexture(false),
    roughness: 1,
  }));
  red.rotation.x = -Math.PI / 2;
  red.position.set(0, -0.08, (CITY_END_Z + ROAD_END_Z) / 2);
  red.receiveShadow = true;
  scene.add(red);

  const roadMat = new THREE.MeshStandardMaterial({ map: roadTexture(), roughness: 0.92 });
  const roadLen = CITY_END_Z - ROAD_START_Z;
  const road = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_HALF * 2, roadLen), roadMat);
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, 0.02, ROAD_START_Z + roadLen / 2);
  road.receiveShadow = true;
  const uv = road.geometry.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * (roadLen / 12));
  uv.needsUpdate = true;
  scene.add(road);

  // Driveway out of the compound, same asphalt, short.
  const drive = new THREE.Mesh(new THREE.PlaneGeometry(8, 22), roadMat);
  drive.rotation.x = -Math.PI / 2;
  drive.position.set(1.8, 0.021, 6);
  drive.receiveShadow = true;
  scene.add(drive);

  for (const cz of CROSS_STREETS) {
    const cross = new THREE.Mesh(
      new THREE.PlaneGeometry(GATE_X * 2, CROSS_HALF_WIDTH * 2),
      new THREE.MeshStandardMaterial({ color: 0x3c4148, roughness: 0.95 }),
    );
    cross.rotation.x = -Math.PI / 2;
    cross.position.set(0, 0.025, cz);
    cross.receiveShadow = true;
    scene.add(cross);
    // Gates keep the side streets from becoming a way out of the level.
    for (const side of [-1, 1]) {
      addGate(scene, colliders, side * GATE_X, cz);
    }
  }

  buildCompound(scene, colliders, people);
  buildBlocks(scene, colliders);
  buildRouteWorld(scene);
  buildHighway(scene);
  buildBridge(scene, colliders);
  const pump = buildFuel(scene, colliders);
  const border = buildBorder(scene, colliders);
  buildNightCarriageway(scene, colliders);

  return {
    colliders,
    people,
    windows: border.windows,
    barrier: border.barrier,
    barrierCollider: border.collider,
    pump,
    update: (time) => wavePeople(people, time),
    setWindow: (index, mode) => {
      const mat = border.windows[index];
      if (!mat) return;
      if (mode === 'clean') {
        mat.color.setHex(0x86efac);
        mat.emissive.setHex(0x16a34a);
        mat.emissiveIntensity = 1.3;
      } else if (mode === 'paid') {
        mat.color.setHex(0xfda4af);
        mat.emissive.setHex(0xbe123c);
        mat.emissiveIntensity = 1.1;
      } else if (mode === 'now') {
        mat.color.setHex(0xfde68a);
        mat.emissive.setHex(0xf59e0b);
        mat.emissiveIntensity = 1.5;
      } else {
        mat.color.setHex(0xe0f2fe);
        mat.emissive.setHex(0xbae6fd);
        mat.emissiveIntensity = 0.7;
      }
    },
    setBarrierOpen: (open) => {
      border.barrier.rotation.z = open ? -Math.PI / 2.2 : 0;
      border.collider.live = !open;
    },
  };
}

function buildCompound(scene: THREE.Scene, colliders: AABB[], people: Person[]): void {
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xe7e0d4, roughness: 0.85 });
  const green = new THREE.MeshStandardMaterial({ color: 0x1f7a43, roughness: 0.6 });
  addWall(scene, colliders, wallMat, 0, 1.3, -3.2, 20, 2.6, 0.4);
  addWall(scene, colliders, wallMat, -8.2, 1.3, 6, 0.4, 2.6, 18);
  addWall(scene, colliders, wallMat, 11.4, 1.3, 6, 0.4, 2.6, 18);

  for (const x of [-1.2, 5.4]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.35, 3.4, 0.35), green);
    post.position.set(x, 1.7, 15.2);
    post.castShadow = true;
    scene.add(post);
    colliders.push({ minX: x - 0.3, maxX: x + 0.3, minZ: 14.9, maxZ: 15.5 });
  }
  const banner = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 0.9), new THREE.MeshStandardMaterial({
    map: labelTexture('GO WELL', '#fff8ec', '#14233b'),
    roughness: 0.7,
  }));
  banner.position.set(2.1, 3.15, 15.2);
  scene.add(banner);

  const yard = new THREE.Mesh(
    new THREE.PlaneGeometry(16, 16),
    new THREE.MeshStandardMaterial({ color: 0xcbb89a, roughness: 1 }),
  );
  yard.rotation.x = -Math.PI / 2;
  yard.position.set(2, 0.01, 6);
  yard.receiveShadow = true;
  scene.add(yard);

  const shirts = [0xe11d48, 0x2563eb, 0xf59e0b, 0x059669, 0x7c3aed, 0xf97316, 0x0ea5e9, 0xfacc15];
  shirts.forEach((color, i) => {
    const person = makePerson(color, i % 2 === 0, i);
    const col = i % 4;
    const row = Math.floor(i / 4);
    person.group.position.set(-4.6 + col * 0.7, 0, 5.2 + row * 0.8);
    person.group.rotation.y = 0.6;
    scene.add(person.group);
    people.push(person);
  });

  const chairMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.55 });
  for (const x of [-5.5, -4.6]) {
    const chair = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.08, 0.45), chairMat);
    chair.position.set(x, 0.42, 8.5);
    scene.add(chair);
  }
  const drum = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.32, 0.7, 12),
    new THREE.MeshStandardMaterial({ color: 0x1d4e89, roughness: 0.5 }),
  );
  drum.position.set(8.2, 0.35, 7);
  drum.castShadow = true;
  scene.add(drum);
}

function buildBlocks(scene: THREE.Scene, colliders: AABB[]): void {
  let n = 0;
  for (let z = 78; z < 640; z += 28) {
    if (CROSS_STREETS.some((c) => Math.abs(z - c) < 20)) continue;
    for (const side of [-1, 1] as const) {
      if (side > 0 && z > FUEL_Z - 36 && z < FUEL_Z + 36) continue;
      const w = 11;
      const d = 16;
      const h = 5 + (n % 4) * 1.4;
      const x = side * (ROAD_HALF + 8.5);
      const wall = wallColor(n + side);
      const shop = SHOPS[n % SHOPS.length];
      const mat = new THREE.MeshStandardMaterial({
        map: facadeTexture(wall, shop),
        roughness: 0.72,
      });
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      mesh.position.set(x, h / 2, z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      scene.add(mesh);
      const roof = new THREE.Mesh(
        new THREE.BoxGeometry(w + 0.4, 0.35, d + 0.4),
        new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.7 }),
      );
      roof.position.set(x, h + 0.15, z);
      roof.castShadow = true;
      scene.add(roof);
      colliders.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 });
      n += 1;
    }
  }
  sign(scene, 'SURULERE', 40);
  sign(scene, 'BADAGRY ROAD', 520);
}

function buildHighway(scene: THREE.Scene): void {
  sign(scene, 'SEME BORDER', 760);
  sign(scene, 'SEME  ·  BENIN', 1500);
  void scene;
}

function buildBridge(scene: THREE.Scene, _colliders: AABB[]): void {
  const len = BRIDGE.z1 - BRIDGE.z0;
  const mid = (BRIDGE.z0 + BRIDGE.z1) / 2;
  const water = new THREE.Mesh(
    new THREE.PlaneGeometry(80, len + 30),
    new THREE.MeshStandardMaterial({ color: 0x2a6f78, roughness: 0.25, metalness: 0.15 }),
  );
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, -3.1, mid);
  scene.add(water);
}

function buildFuel(scene: THREE.Scene, colliders: AABB[]): THREE.Vector3 {
  const canopy = new THREE.Mesh(
    new THREE.BoxGeometry(8, 0.25, 14),
    new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.4, emissive: 0x14532d, emissiveIntensity: 0.15 }),
  );
  canopy.position.set(8.5, 3.3, FUEL_Z);
  canopy.castShadow = true;
  scene.add(canopy);
  for (const [x, z] of [
    [5.2, FUEL_Z - 5],
    [11.6, FUEL_Z - 5],
    [5.2, FUEL_Z + 5],
    [11.6, FUEL_Z + 5],
  ] as const) {
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.12, 3.3, 8),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 }),
    );
    pole.position.set(x, 1.65, z);
    pole.castShadow = true;
    scene.add(pole);
    colliders.push({ minX: x - 0.2, maxX: x + 0.2, minZ: z - 0.2, maxZ: z + 0.2 });
  }
  const pump = new THREE.Mesh(
    new THREE.BoxGeometry(0.7, 1.5, 0.4),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 }),
  );
  pump.position.set(6.4, 0.85, FUEL_Z);
  pump.castShadow = true;
  scene.add(pump);
  colliders.push({ minX: 6.0, maxX: 6.9, minZ: FUEL_Z - 0.4, maxZ: FUEL_Z + 0.4 });
  const board = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.7), new THREE.MeshStandardMaterial({
    map: labelTexture('PETROL  ₦1,100 / L', '#14532d', '#f0fdf4'),
  }));
  board.position.set(8.5, 2.85, FUEL_Z - 6.9);
  scene.add(board);
  return new THREE.Vector3(4.6, 0, FUEL_Z);
}

function buildBorder(scene: THREE.Scene, colliders: AABB[]): {
  windows: THREE.MeshStandardMaterial[];
  barrier: THREE.Group;
  collider: AABB;
  closedMaxZ: number;
} {
  const brick = new THREE.MeshStandardMaterial({ color: 0xc4745a, roughness: 0.82 });
  const block = new THREE.Mesh(new THREE.BoxGeometry(5.2, 6.2, 78), brick);
  block.position.set(12.4, 3.1, 1846);
  block.castShadow = true;
  block.receiveShadow = true;
  scene.add(block);
  colliders.push({ minX: 9.8, maxX: 15.1, minZ: 1807, maxZ: 1885 });
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 10; col++) {
      const pane = new THREE.Mesh(
        new THREE.PlaneGeometry(1.3, 0.9),
        new THREE.MeshStandardMaterial({
          color: 0x1c2836,
          emissive: row === 2 ? 0xf4e2b0 : 0x9ec9e8,
          emissiveIntensity: 0.35,
          roughness: 0.2,
        }),
      );
      pane.position.set(9.75, 3.4 + row * 1.15, 1812 + col * 7.2);
      pane.rotation.y = -Math.PI / 2;
      scene.add(pane);
    }
  }
  const windows: THREE.MeshStandardMaterial[] = [];
  for (let i = 0; i < 8; i++) {
    const z = 1814 + i * 9.2;
    const mat = new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      emissive: 0xdbeafe,
      emissiveIntensity: 0.9,
      roughness: 0.15,
    });
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.35), mat);
    glass.position.set(9.72, 1.55, z);
    glass.rotation.y = -Math.PI / 2;
    scene.add(glass);
    const tube = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.06, 2.3),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, emissive: 0xf4f7ff, emissiveIntensity: 1.4 }),
    );
    tube.position.set(9.7, 2.35, z);
    scene.add(tube);
    windows.push(mat);
  }
  buildCanopy(scene);
  const clerk = makePerson(0xf3a0b5, false, 3);
  clerk.group.position.set(8.4, 0, 1814);
  clerk.group.rotation.y = Math.PI / 2;
  const lanyard = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 0.32, 0.02),
    new THREE.MeshStandardMaterial({ color: 0x111827 }),
  );
  lanyard.position.set(0, 1.02, 0.12);
  clerk.group.add(lanyard);
  scene.add(clerk.group);
  const card = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.012, 0.26),
    new THREE.MeshStandardMaterial({ color: 0xf5d90a, roughness: 0.4 }),
  );
  card.position.set(8.7, 1.05, 1816.2);
  const wallet = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.04, 0.22),
    new THREE.MeshStandardMaterial({ color: 0x6b2430, roughness: 0.55 }),
  );
  wallet.position.set(8.7, 1.08, 1815.6);
  scene.add(card, wallet);

  const pivot = new THREE.Group();
  pivot.position.set(-ROAD_HALF + 0.2, 0.9, 1894);
  const armLen = 16.2;
  const arm = new THREE.Mesh(new THREE.BoxGeometry(armLen, 0.18, 0.28), stripeMat());
  arm.position.x = armLen / 2;
  arm.castShadow = true;
  pivot.add(arm);
  const housing = new THREE.Mesh(
    new THREE.BoxGeometry(0.4, 1.1, 0.4),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 }),
  );
  housing.position.y = -0.2;
  pivot.add(housing);
  scene.add(pivot);

  const closedMaxZ = 1894.4;
  const collider: AABB = { minX: -ROAD_HALF, maxX: 9.4, minZ: 1893.6, maxZ: closedMaxZ, live: true };
  colliders.push(collider);

  const benin = new THREE.Mesh(new THREE.PlaneGeometry(8, 1.4), new THREE.MeshStandardMaterial({
    map: labelTexture('BENIN', '#f59e0b', '#14233b'),
  }));
  benin.position.set(0, 3.6, 1960);
  scene.add(benin);

  // Simple flags. Colour bands only, no coats of arms.
  flag(scene, -8, 1908, ['#008751', '#ffffff', '#008751'], true);
  flag(scene, 6, 1952, ['#008751', '#fcd116', '#e8112d'], false);

  return { windows, barrier: pivot, collider, closedMaxZ };
}

function buildCanopy(scene: THREE.Scene): void {
  const steel = new THREE.MeshStandardMaterial({ color: 0x2a3038, roughness: 0.45, metalness: 0.55 });
  const z0 = 1808;
  const z1 = 1888;
  for (const x of [8.1, 14.6]) {
    for (let z = z0; z <= z1; z += 16) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 4.2, 0.14), steel);
      post.position.set(x, 2.1, z);
      post.castShadow = true;
      scene.add(post);
    }
  }
  const beam = new THREE.Mesh(new THREE.BoxGeometry(7, 0.12, z1 - z0), steel);
  beam.position.set(11.3, 4.15, (z0 + z1) / 2);
  scene.add(beam);
  for (let z = z0; z < z1; z += 2.2) {
    const brace = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.04, 0.04), steel);
    brace.position.set(11.3, 3.95, z);
    brace.rotation.y = z % 4 < 2 ? 0.35 : -0.35;
    scene.add(brace);
  }
}

function buildNightCarriageway(scene: THREE.Scene, colliders: AABB[]): void {
  const len = 1980 - NIGHT_Z;
  const mat = new THREE.MeshStandardMaterial({ map: nightRoadTexture(), roughness: 0.94 });
  const deck = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_HALF * 2, len), mat);
  deck.rotation.x = -Math.PI / 2;
  deck.position.set(0, 0.03, NIGHT_Z + len / 2);
  deck.receiveShadow = true;
  const uv = deck.geometry.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * (len / 14));
  uv.needsUpdate = true;
  scene.add(deck);

  for (let i = 0; i < 8; i++) {
    const stripe = new THREE.Mesh(
      new THREE.PlaneGeometry(1.15, 0.55),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 }),
    );
    stripe.rotation.x = -Math.PI / 2;
    stripe.position.set(-5.6 + i * 1.6, 0.04, 1768);
    scene.add(stripe);
  }

  const concrete = new THREE.MeshStandardMaterial({ color: 0xd9d6d1, roughness: 0.9 });
  const wall = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.85, 220), concrete);
  wall.position.set(-8.4, 0.42, 1680);
  wall.castShadow = true;
  scene.add(wall);
  colliders.push({ minX: -8.8, maxX: -8.0, minZ: 1570, maxZ: 1790 });

  gantry(scene, 1704);
  for (let z = NIGHT_Z + 10; z < 1900; z += 32) {
    streetLamp(scene, -10.2, z);
    streetLamp(scene, 10.2, z + 16);
  }
  for (const z of [1624, 1672, 1724]) {
    const shop = new THREE.Mesh(
      new THREE.BoxGeometry(6, 3.2, 5),
      new THREE.MeshStandardMaterial({ color: 0xc4846a, roughness: 0.8 }),
    );
    shop.position.set(16.5, 1.6, z);
    shop.castShadow = true;
    scene.add(shop);
    const glow = new THREE.Mesh(
      new THREE.PlaneGeometry(2.2, 1.2),
      new THREE.MeshStandardMaterial({ color: 0xfde68a, emissive: 0xfbbf24, emissiveIntensity: 0.8 }),
    );
    glow.position.set(13.4, 1.7, z);
    glow.rotation.y = -Math.PI / 2;
    scene.add(glow);
    colliders.push({ minX: 13.5, maxX: 19.6, minZ: z - 2.6, maxZ: z + 2.6 });
  }
  const shed = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 0.12, 2.4),
    new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.7 }),
  );
  shed.position.set(-12.5, 2.3, 1636);
  scene.add(shed);
  for (const x of [-13.8, -11.2]) {
    const post = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 2.3, 0.1),
      new THREE.MeshStandardMaterial({ color: 0x78350f }),
    );
    post.position.set(x, 1.15, 1636);
    scene.add(post);
  }
  const vendor = makePerson(0xf59e0b, true, 1);
  vendor.group.position.set(-12.2, 0, 1638);
  vendor.group.rotation.y = 0.8;
  scene.add(vendor.group);
}

function gantry(scene: THREE.Scene, z: number): void {
  const steel = new THREE.MeshStandardMaterial({ color: 0x3a414b, metalness: 0.4, roughness: 0.5 });
  for (const x of [-8.6, 8.6]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.28, 5.2, 0.28), steel);
    post.position.set(x, 2.6, z);
    scene.add(post);
  }
  const span = new THREE.Mesh(new THREE.BoxGeometry(17.6, 0.28, 0.35), steel);
  span.position.set(0, 5.1, z);
  scene.add(span);
  const panel = new THREE.Mesh(
    new THREE.BoxGeometry(4.2, 1.1, 0.08),
    new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.8 }),
  );
  panel.position.set(0, 4.3, z);
  scene.add(panel);
}

function streetLamp(scene: THREE.Scene, x: number, z: number): void {
  const poleMat = new THREE.MeshStandardMaterial({ color: 0xc5ccd4, metalness: 0.7, roughness: 0.3 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 7.2, 8), poleMat);
  pole.position.set(x, 3.6, z);
  scene.add(pole);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.06, 0.06), poleMat);
  arm.position.set(x + Math.sign(-x) * 0.6, 7.05, z);
  scene.add(arm);
  const head = new THREE.Mesh(
    new THREE.BoxGeometry(0.55, 0.08, 0.28),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, emissive: 0xf4f8ff, emissiveIntensity: 2.4 }),
  );
  head.position.set(x + Math.sign(-x) * 1.15, 6.95, z);
  scene.add(head);
  const flare = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: flareTexture(),
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      opacity: 0.9,
    }),
  );
  flare.position.set(head.position.x, head.position.y, z);
  flare.scale.set(3.4, 3.4, 1);
  scene.add(flare);
  const streak = new THREE.Mesh(
    new THREE.PlaneGeometry(7.5, 0.08),
    new THREE.MeshBasicMaterial({
      color: 0xf7fbff,
      transparent: true,
      opacity: 0.35,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  streak.position.set(head.position.x, 6.2, z);
  streak.rotation.z = x < 0 ? 0.7 : -0.7;
  scene.add(streak);
}

let flareMap: THREE.CanvasTexture | null = null;
function flareTexture(): THREE.CanvasTexture {
  if (flareMap) return flareMap;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d')!;
  const rad = g.createRadialGradient(64, 64, 4, 64, 64, 64);
  rad.addColorStop(0, 'rgba(255,255,255,0.95)');
  rad.addColorStop(0.25, 'rgba(220,235,255,0.45)');
  rad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = rad;
  g.fillRect(0, 0, 128, 128);
  flareMap = new THREE.CanvasTexture(c);
  return flareMap;
}

function flag(scene: THREE.Scene, x: number, z: number, colors: string[], verticalBands: boolean): void {
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.06, 4.2, 6),
    new THREE.MeshStandardMaterial({ color: 0xd6d3d1, metalness: 0.6, roughness: 0.35 }),
  );
  pole.position.set(x, 2.1, z);
  scene.add(pole);
  const c = document.createElement('canvas');
  c.width = 96;
  c.height = 64;
  const g = c.getContext('2d')!;
  if (verticalBands) {
    colors.forEach((color, i) => {
      g.fillStyle = color;
      g.fillRect(i * 32, 0, 32, 64);
    });
  } else {
    colors.forEach((color, i) => {
      g.fillStyle = color;
      g.fillRect(0, i * 21.4, 96, 22);
    });
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const cloth = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1), new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide }));
  cloth.position.set(x + 0.85, 3.5, z);
  scene.add(cloth);
}

function palm(
  scene: THREE.Scene,
  x: number,
  y: number,
  z: number,
  trunk: THREE.Material,
  leaf: THREE.Material,
  height: number,
): void {
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, height, 6), trunk);
  stem.position.set(x, y + height / 2, z);
  stem.castShadow = true;
  scene.add(stem);
  for (let i = 0; i < 5; i++) {
    const frond = new THREE.Mesh(new THREE.ConeGeometry(0.15, 1.6, 4), leaf);
    frond.position.set(x, y + height, z);
    frond.rotation.z = 1.1;
    frond.rotation.y = (i / 5) * Math.PI * 2;
    frond.geometry.translate(0, 0.7, 0);
    scene.add(frond);
  }
}

function sign(scene: THREE.Scene, text: string, z: number): void {
  const x = ROAD_HALF + 1.8;
  const board = new THREE.Mesh(new THREE.PlaneGeometry(Math.max(4.2, text.length * 0.42), 0.9), new THREE.MeshStandardMaterial({
    map: labelTexture(text, '#14233b', '#fde68a'),
  }));
  board.position.set(x, 2.4, z);
  board.rotation.y = -Math.PI / 2;
  scene.add(board);
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.06, 2.4, 6),
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.5, roughness: 0.4 }),
  );
  pole.position.set(x, 1.2, z);
  scene.add(pole);
}

function addGate(scene: THREE.Scene, colliders: AABB[], x: number, z: number): void {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const postMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 });
  for (const dz of [-1.4, 1.4]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.25, 1.4, 0.25), postMat);
    post.position.set(0, 0.7, dz);
    g.add(post);
  }
  const bar = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 2.8), stripeMat());
  bar.position.y = 0.85;
  g.add(bar);
  scene.add(g);
  colliders.push({ minX: x - 0.4, maxX: x + 0.4, minZ: z - 1.6, maxZ: z + 1.6 });
}

function addWall(
  scene: THREE.Scene,
  colliders: AABB[],
  mat: THREE.Material,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
): void {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  scene.add(mesh);
  colliders.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 });
}

function stripeMat(): THREE.MeshStandardMaterial {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 16;
  const g = c.getContext('2d')!;
  for (let i = 0; i < 8; i++) {
    g.fillStyle = i % 2 ? '#b91c1c' : '#f8fafc';
    g.fillRect(i * 8, 0, 8, 16);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5 });
}

function labelTexture(text: string, bg: string, fg: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const g = c.getContext('2d')!;
  g.fillStyle = bg;
  g.fillRect(0, 0, 512, 128);
  g.fillStyle = fg;
  g.font = 'bold 54px sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, 256, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
