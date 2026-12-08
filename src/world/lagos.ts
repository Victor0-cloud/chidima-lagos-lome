import * as THREE from 'three';
import { earthTexture, facadeBoxMesh, nightRoadTexture, roadTexture, wallColor } from '../render/facades';
import { makeCustomsOfficer, makePerson, type Person, wavePeople } from './people';
import { batchStaticMeshes } from '../render/static-batch';
import { buildRouteWorld } from './route-mesh';
import { collectFootprints, routeSceneryFootprints } from './roadside-towns';
import {
  CITY_END_Z,
  CROSS_HALF_WIDTH,
  CROSS_STREETS,
  FUEL_Z,
  GATE_X,
  NIGHT_Z,
  ROAD_HALF,
  ROAD_START_Z,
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
  update: (time: number, focusZ?: number, viewRadius?: number) => void;
  setWindow: (index: number, mode: WindowMode) => void;
  setBarrierOpen: (open: boolean) => void;
}

const SHOPS = [
  'BALOGUN MARKET PLAZA',
  'MAMA NKECHI KITCHEN',
  'SURULERE AUTO PARTS',
  'TEJUOSHO PLAZA',
  'ANKARA FABRICS',
  'POS & SIM CENTRE',
  'EKO TAILOR STUDIO',
  'BADAGRY HARDWARE',
];

export function buildLagos(scene: THREE.Scene): LagosWorld {
  const colliders: AABB[] = [];
  const people: Person[] = [];

  // Flat Lagos city ground (z = -40 .. CITY_END_Z + 18) where centerY(z) === 0
  const cityLen = CITY_END_Z + 58;
  const cityGround = new THREE.Mesh(
    new THREE.PlaneGeometry(460, cityLen),
    new THREE.MeshStandardMaterial({
      map: earthTexture(true),
      roughness: 0.95,
    }),
  );
  cityGround.rotation.x = -Math.PI / 2;
  cityGround.position.set(0, -0.04, -40 + cityLen / 2);
  cityGround.receiveShadow = true;
  scene.add(cityGround);

  // Flat Seme border plaza ground ONLY (z = 1550 .. 1990) where centerY(z) === 0
  // (No giant flat sand plane over winding valleys so roads/cars never sink into sand!)
  const semeGroundLen = 1990 - 1550;
  const semeGround = new THREE.Mesh(
    new THREE.PlaneGeometry(460, semeGroundLen),
    new THREE.MeshStandardMaterial({
      map: earthTexture(false),
      roughness: 0.98,
    }),
  );
  semeGround.rotation.x = -Math.PI / 2;
  semeGround.position.set(0, -0.05, 1550 + semeGroundLen / 2);
  semeGround.receiveShadow = true;
  scene.add(semeGround);

  // City asphalt road (y = 0.02, matching route-mesh asphalt y = 0.02 seamlessly)
  const roadMat = new THREE.MeshStandardMaterial({ map: roadTexture(), roughness: 0.9 });
  roadMat.userData.wetSurface = 'road';
  const roadLen = CITY_END_Z - ROAD_START_Z;
  const road = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_HALF * 2, roadLen), roadMat);
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, 0.02, ROAD_START_Z + roadLen / 2);
  road.receiveShadow = true;
  const uv = road.geometry.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * (roadLen / 12));
  uv.needsUpdate = true;
  scene.add(road);

  // Wide raised concrete sidewalks along both sides of the Lagos road so buildings sit directly on pavement
  const curbMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.8 });
  const walkMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.82 });
  for (const side of [-1, 1]) {
    const curb = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.22, roadLen), curbMat);
    curb.position.set(side * (ROAD_HALF + 0.17), 0.11, ROAD_START_Z + roadLen / 2);
    curb.receiveShadow = true;
    const walk = new THREE.Mesh(new THREE.BoxGeometry(18.5, 0.2, roadLen), walkMat);
    walk.position.set(side * (ROAD_HALF + 9.45), 0.1, ROAD_START_Z + roadLen / 2);
    walk.receiveShadow = true;
    scene.add(curb, walk);
  }

  // Driveway out of the compound, flush with road at y = 0.019
  const drive = new THREE.Mesh(new THREE.PlaneGeometry(11.6, 28), roadMat);
  drive.rotation.x = -Math.PI / 2;
  drive.position.set(2.4, 0.019, 3);
  drive.receiveShadow = true;
  scene.add(drive);

  for (const cz of CROSS_STREETS) {
    const cross = new THREE.Mesh(
      new THREE.PlaneGeometry(GATE_X * 2, CROSS_HALF_WIDTH * 2),
      new THREE.MeshStandardMaterial({ color: 0x363b42, roughness: 0.92 }),
    );
    cross.rotation.x = -Math.PI / 2;
    cross.position.set(0, 0.022, cz);
    cross.receiveShadow = true;
    scene.add(cross);
    for (const side of [-1, 1]) {
      addGate(scene, colliders, side * GATE_X, cz);
    }
  }

  const beforeStatic = new Set(scene.children);
  // Protect huge flat Lagos/Seme ground & main Lagos asphalt strips from merging into tiny props while tagging their Z bounds
  cityGround.userData.minZ = -45;
  cityGround.userData.maxZ = CITY_END_Z + 25;
  cityGround.matrixAutoUpdate = false;
  cityGround.updateMatrix();
  semeGround.userData.minZ = 1540;
  semeGround.userData.maxZ = 2000;
  semeGround.matrixAutoUpdate = false;
  semeGround.updateMatrix();
  road.userData.minZ = ROAD_START_Z - 10;
  road.userData.maxZ = CITY_END_Z + 10;
  road.matrixAutoUpdate = false;
  road.updateMatrix();

  buildCompound(scene, colliders, people);
  buildBlocks(scene, colliders, people);
  const beforeRoute = new Set(scene.children);
  buildRouteWorld(scene, people);
  // Remember where the route scenery stands before merging, so later roadside towns & grass can avoid it.
  const routeObjects = scene.children.filter((o) => !beforeRoute.has(o));
  collectFootprints(routeObjects, { minSize: 0.3, maxSize: 120 }, routeSceneryFootprints);
  buildHighway(scene);
  const pump = buildFuel(scene, colliders);
  const border = buildBorder(scene, colliders, people);
  buildNightCarriageway(scene, colliders);

  // Merge all static Lagos + Route + Border + Night scenery across 200m chunks (including Group subtrees), excluding animated people & barrier!
  const dynamicWorldExcludes = new Set<THREE.Object3D>([
    border.barrier,
    ...people.map((p) => p.group),
  ]);
  const allStaticCandidates = scene.children.filter((o) => !beforeStatic.has(o));
  batchStaticMeshes(scene, allStaticCandidates, 200, dynamicWorldExcludes);

  return {
    colliders,
    people,
    windows: border.windows,
    barrier: border.barrier,
    barrierCollider: border.collider,
    pump,
    update: (time, focusZ, viewRadius) => wavePeople(people, time, focusZ, viewRadius),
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
      border.barrier.rotation.z = open ? Math.PI / 2.2 : 0;
      border.collider.live = !open;
    },
  };
}

function buildCompound(scene: THREE.Scene, colliders: AABB[], people: Person[]): void {
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xe7dfd1, roughness: 0.82 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.7 });
  const green = new THREE.MeshStandardMaterial({ color: 0x1f7a43, roughness: 0.55 });

  // Spacious courtyard so the follow camera sits cleanly inside the compound behind the car
  addWall(scene, colliders, wallMat, 1.6, 1.25, -11.8, 24, 2.5, 0.45);
  addWall(scene, colliders, wallMat, -10.2, 1.25, 1.7, 0.45, 2.5, 27);
  addWall(scene, colliders, wallMat, 13.4, 1.25, 1.7, 0.45, 2.5, 27);

  // Compound family bungalow on the left side of the yard
  const house = new THREE.Mesh(
    new THREE.BoxGeometry(6.2, 3.4, 7.6),
    new THREE.MeshStandardMaterial({ color: 0xf4e3c8, roughness: 0.78 }),
  );
  house.position.set(-6.4, 1.7, -5.2);
  house.castShadow = true;
  house.receiveShadow = true;
  const houseRoof = new THREE.Mesh(new THREE.ConeGeometry(5.3, 1.5, 4), trimMat);
  houseRoof.position.set(-6.4, 4.15, -5.2);
  houseRoof.rotation.y = Math.PI / 4;
  houseRoof.castShadow = true;
  scene.add(house, houseRoof);
  colliders.push({ minX: -9.6, maxX: -3.2, minZ: -9.1, maxZ: -1.3 });

  for (const x of [-2.2, 7.0]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.42, 3.6, 0.42), green);
    post.position.set(x, 1.8, 15.2);
    post.castShadow = true;
    scene.add(post);
    colliders.push({ minX: x - 0.32, maxX: x + 0.32, minZ: 14.9, maxZ: 15.5 });
  }
  const banner = makeTwoSidedSign(
    8.8,
    0.96,
    labelTexture('GO WELL · LAGOS TO DAKAR', '#fff8ec', '#14233b'),
  );
  banner.position.set(2.4, 3.35, 15.2);
  scene.add(banner);

  const yard = new THREE.Mesh(
    new THREE.PlaneGeometry(23, 26.5),
    new THREE.MeshStandardMaterial({ color: 0xd4c3a8, roughness: 0.95 }),
  );
  yard.rotation.x = -Math.PI / 2;
  yard.position.set(1.6, 0.012, 1.7);
  yard.receiveShadow = true;
  scene.add(yard);

  const shirts = [0xe11d48, 0x2563eb, 0xf59e0b, 0x059669, 0x7c3aed, 0xf97316, 0x0ea5e9, 0xfacc15];
  shirts.forEach((color, i) => {
    const person = makePerson(color, i % 2 === 0, i);
    const col = i % 4;
    const row = Math.floor(i / 4);
    person.group.position.set(-5.2 + col * 0.78, 0, 5.4 + row * 0.9);
    person.group.rotation.y = 0.65;
    scene.add(person.group);
    people.push(person);
  });

  const chairMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.55 });
  for (const x of [-6.0, -5.0]) {
    const chair = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.45, 0.48), chairMat);
    chair.position.set(x, 0.225, 8.8);
    scene.add(chair);
  }
  const drum = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.32, 0.75, 14),
    new THREE.MeshStandardMaterial({ color: 0x1d4e89, roughness: 0.5 }),
  );
  drum.position.set(8.6, 0.375, 7.2);
  drum.castShadow = true;
  scene.add(drum);
}

function buildBlocks(scene: THREE.Scene, colliders: AABB[], people: Person[]): void {
  const roofPalette = [
    new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.6 }),
    new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.6 }),
    new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.6 }),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6 }),
    new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.6 }),
  ];
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.9 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.65 });

  let n = 0;
  for (let z = 64; z < 652; z += 28) {
    if (CROSS_STREETS.some((c) => Math.abs(z - c) < 18)) continue;
    for (const side of [-1, 1] as const) {
      if (side > 0 && z > FUEL_Z - 38 && z < FUEL_Z + 38) continue;

      const w = 13.2;
      const d = 17.6;
      const floors = 2 + (n % 3);
      const h = floors * 3.5;
      const x = side * (ROAD_HALF + 10.2);
      const wall = wallColor(n + (side > 0 ? 3 : 0));
      const shop = SHOPS[n % SHOPS.length];

      const mainBlock = facadeBoxMesh(w, h, d, wall, shop);
      mainBlock.position.set(x, 0.2 + h / 2, z);
      mainBlock.castShadow = true;
      mainBlock.receiveShadow = true;
      scene.add(mainBlock);

      // Overhanging roof slab (clean Ride Danfo silhouette so windows & yellow shopfront sign stay 100% clear)
      const cap = new THREE.Mesh(
        new THREE.BoxGeometry(w + 0.85, 0.65, d + 0.85),
        roofPalette[n % roofPalette.length],
      );
      cap.position.set(x, 0.2 + h + 0.32, z);
      cap.castShadow = true;
      scene.add(cap);

      // Sidewalk streetlamp & tropical palm on the raised concrete pavement
      if (n % 2 === 0) {
        cityLamp(scene, side * (ROAD_HALF + 1.35), z - 7);
      } else {
        palm(scene, side * (ROAD_HALF + 2.2), 0.18, z + 6, trunkMat, leafMat, 5.2);
      }

      colliders.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 });
      n += 1;
    }
  }
  // Cheerful waving Lagosians along the Surulere & Badagry sidewalks
  const sidewalkShirts = [0x16a34a, 0xf59e0b, 0xe11d48, 0x2563eb, 0x9333ea];
  for (const [idx, wz] of [118, 276, 448, 596].entries()) {
    for (const side of [-1, 1] as const) {
      const p = makePerson(sidewalkShirts[(idx + (side > 0 ? 1 : 0)) % sidewalkShirts.length], side < 0, idx * 2 + 1, {
        showWaveTag: idx % 2 === 0 && side > 0,
      });
      p.group.position.set(side * (ROAD_HALF + 2.4), 0.2, wz);
      p.group.rotation.y = side > 0 ? -Math.PI / 2 - 0.3 : Math.PI / 2 + 0.3;
      scene.add(p.group);
      people.push(p);
    }
  }
  sign(scene, 'SURULERE · LAGOS', 44);
  sign(scene, 'BADAGRY EXPRESSWAY', 520);
}

const CITY_LAMP_MAT = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.5, roughness: 0.55 });
const CITY_LAMP_GLOW = new THREE.MeshStandardMaterial({
  color: 0xfef08a,
  emissive: 0xfde047,
  emissiveIntensity: 1.6,
  roughness: 0.15,
});

function cityLamp(scene: THREE.Scene, x: number, z: number): void {
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 5.4, 8), CITY_LAMP_MAT);
  pole.position.set(x, 2.85, z);
  const armDir = -Math.sign(x);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.08, 0.08), CITY_LAMP_MAT);
  arm.position.set(x + armDir * 0.6, 5.5, z);
  const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.24), CITY_LAMP_GLOW);
  bulb.position.set(x + armDir * 1.12, 5.42, z);
  scene.add(pole, arm, bulb);
}

function buildHighway(scene: THREE.Scene): void {
  sign(scene, 'SEME BORDER AHEAD', 755);
  sign(scene, 'SEME · BENIN FRONTIER', 1535);
}

function buildFuel(scene: THREE.Scene, colliders: AABB[]): THREE.Vector3 {
  const baseX = ROAD_HALF + 3.8;
  // Forecourt concrete pad flush with road shoulder
  const pad = new THREE.Mesh(
    new THREE.BoxGeometry(11.5, 0.08, 24),
    new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.9 }),
  );
  pad.position.set(baseX + 0.6, 0.02, FUEL_Z);
  pad.receiveShadow = true;
  scene.add(pad);

  const canopy = new THREE.Mesh(
    new THREE.BoxGeometry(8.6, 0.36, 15),
    new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.38, emissive: 0x14532d, emissiveIntensity: 0.15 }),
  );
  canopy.position.set(baseX, 3.6, FUEL_Z);
  canopy.castShadow = true;
  scene.add(canopy);

  // Station convenience kiosk behind pumps
  const shop = new THREE.Mesh(
    new THREE.BoxGeometry(4.2, 3.1, 9.5),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7 }),
  );
  shop.position.set(baseX + 5.8, 1.55, FUEL_Z);
  shop.castShadow = true;
  scene.add(shop);
  colliders.push({ minX: baseX + 3.6, maxX: baseX + 8.0, minZ: FUEL_Z - 4.8, maxZ: FUEL_Z + 4.8 });

  for (const [x, z] of [
    [ROAD_HALF + 0.9, FUEL_Z - 5.5],
    [baseX + 3.0, FUEL_Z - 5.5],
    [ROAD_HALF + 0.9, FUEL_Z + 5.5],
    [baseX + 3.0, FUEL_Z + 5.5],
  ] as const) {
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.14, 3.6, 10),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 }),
    );
    pole.position.set(x, 1.8, z);
    pole.castShadow = true;
    scene.add(pole);
    colliders.push({ minX: x - 0.22, maxX: x + 0.22, minZ: z - 0.22, maxZ: z + 0.22 });
  }
  const pump = new THREE.Mesh(
    new THREE.BoxGeometry(0.75, 1.65, 0.48),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 }),
  );
  pump.position.set(ROAD_HALF + 1.8, 0.85, FUEL_Z);
  pump.castShadow = true;
  scene.add(pump);
  colliders.push({ minX: ROAD_HALF + 1.3, maxX: ROAD_HALF + 2.3, minZ: FUEL_Z - 0.45, maxZ: FUEL_Z + 0.45 });

  const board = makeTwoSidedSign(
    3.8,
    0.8,
    labelTexture('PETROL  ₦1,100 / L', '#14532d', '#f0fdf4'),
  );
  board.position.set(baseX, 3.15, FUEL_Z - 7.55);
  scene.add(board);
  return new THREE.Vector3(6.0, 0, FUEL_Z);
}

function buildBorder(
  scene: THREE.Scene,
  colliders: AABB[],
  people: Person[],
): {
  windows: THREE.MeshStandardMaterial[];
  barrier: THREE.Group;
  collider: AABB;
  closedMaxZ: number;
} {
  // Bright international frontier plaza floodlighting so Seme border & officers are 100% visible even at night
  const plazaLight1 = new THREE.PointLight(0xfff4d6, 36, 75, 1.4);
  plazaLight1.position.set(0, 7.2, 1806);
  const plazaLight2 = new THREE.PointLight(0xe0f2fe, 28, 70, 1.4);
  plazaLight2.position.set(0, 7.2, 1828);
  scene.add(plazaLight1, plazaLight2);

  // Right & Left Customs / Immigration Inspection Pavilions right beside the highway at z = 1804..1846
  const brick = new THREE.MeshStandardMaterial({ color: 0xc4745a, roughness: 0.72 });
  const boothBlue = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.48 });
  const boothGreen = new THREE.MeshStandardMaterial({ color: 0x14532d, roughness: 0.48 });
  const goldRoof = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35 });

  // Main 8-window Seme Customs & Immigration hall along the driver's side (x = 12.2, z = 1805..1845)
  const block = new THREE.Mesh(new THREE.BoxGeometry(4.6, 5.2, 42), brick);
  block.position.set(12.2, 2.6, 1825);
  block.castShadow = true;
  block.receiveShadow = true;
  scene.add(block);
  colliders.push({ minX: 9.9, maxX: 14.6, minZ: 1804, maxZ: 1846 });

  // Forward Nigeria Exit Booth (left side, x = 9.9, z = 1805.5) & Benin Entry Customs Booth (right side, x = -9.9, z = 1805.5)
  const ngBooth = new THREE.Mesh(new THREE.BoxGeometry(2.8, 3.1, 3.4), boothGreen);
  ngBooth.position.set(9.9, 1.55, 1805.5);
  const ngRoof = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.28, 3.8), goldRoof);
  ngRoof.position.set(9.9, 3.22, 1805.5);

  const bjBooth = new THREE.Mesh(new THREE.BoxGeometry(2.8, 3.1, 3.4), boothBlue);
  bjBooth.position.set(-9.9, 1.55, 1805.5);
  const bjRoof = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.28, 3.8), goldRoof);
  bjRoof.position.set(-9.9, 3.22, 1805.5);
  scene.add(ngBooth, ngRoof, bjBooth, bjRoof);

  // Full-span overhead Border Control Plaza Canopy right over the highway at SEME_Z (z = 1807)
  const canopyMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.42, metalness: 0.55 });
  const plazaCanopy = new THREE.Mesh(new THREE.BoxGeometry(ROAD_HALF * 2 + 7.2, 0.42, 10.5), canopyMat);
  plazaCanopy.position.set(0, 5.5, 1808);
  scene.add(plazaCanopy);
  for (const px of [-(ROAD_HALF + 2.8), ROAD_HALF + 2.8]) {
    for (const pz of [1803.5, 1812.5]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.42, 5.5, 0.42), canopyMat);
      post.position.set(px, 2.75, pz);
      scene.add(post);
    }
  }
  // Glowing canopy under-lights
  for (const lx of [-4.5, 0, 4.5]) {
    const strip = new THREE.Mesh(
      new THREE.BoxGeometry(2.4, 0.08, 0.65),
      new THREE.MeshStandardMaterial({ color: 0xfffbeb, emissive: 0xfef08a, emissiveIntensity: 2.2 }),
    );
    strip.position.set(lx, 5.25, 1808);
    scene.add(strip);
  }

  const semeGantry = makeTwoSidedSign(
    13.5,
    1.35,
    labelTexture('SEME BORDER CONTROL & CUSTOMS', '#0f172a', '#facc15'),
  );
  semeGantry.position.set(0, 6.45, 1803.2);
  scene.add(semeGantry);

  // 8 illuminated Seme inspection windows (4 on each side / along z = 1808..1840)
  const windows: THREE.MeshStandardMaterial[] = [];
  for (let i = 0; i < 8; i++) {
    const z = 1809 + i * 4.4;
    const mat = new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      emissive: 0xdbeafe,
      emissiveIntensity: 1.15,
      roughness: 0.15,
    });
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.3), mat);
    glass.position.set(9.86, 1.65, z);
    glass.rotation.y = -Math.PI / 2;
    scene.add(glass);
    const tube = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.07, 2.0),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, emissive: 0xfef08a, emissiveIntensity: 1.6 }),
    );
    tube.position.set(9.82, 2.4, z);
    scene.add(tube);
    windows.push(mat);
  }
  buildCanopy(scene);

  // Uniformed 3D Customs, Immigration & Border Officers clearly visible in front of Chidima!
  const leadCustoms = makeCustomsOfficer('customs', 1);
  leadCustoms.group.position.set(-0.35, 0.02, 1806.6);
  leadCustoms.group.rotation.y = Math.PI; // Faces oncoming Chidima directly
  scene.add(leadCustoms.group);
  people.push(leadCustoms);

  const immigLeft = makeCustomsOfficer('immigration', 2);
  immigLeft.group.position.set(5.2, 0.02, 1806.2);
  immigLeft.group.rotation.y = Math.PI + 0.25;
  scene.add(immigLeft.group);
  people.push(immigLeft);

  const customsRight = makeCustomsOfficer('customs', 3);
  customsRight.group.position.set(-5.0, 0.02, 1806.8);
  customsRight.group.rotation.y = Math.PI - 0.25;
  scene.add(customsRight.group);
  people.push(customsRight);

  const guardPost = makeCustomsOfficer('guard', 4);
  guardPost.group.position.set(-7.9, 0.02, 1808.2);
  guardPost.group.rotation.y = Math.PI * 0.85;
  scene.add(guardPost.group);
  people.push(guardPost);

  // Red-and-White Hinged Barrier Gate right in front of the Seme stop (z = 1808.6)!
  const pivot = new THREE.Group();
  pivot.position.set(-ROAD_HALF + 0.3, 1.02, 1808.6);
  const armLen = ROAD_HALF * 2 + 0.6;
  const arm = new THREE.Mesh(new THREE.BoxGeometry(armLen, 0.22, 0.28), stripeMat());
  arm.position.x = armLen / 2;
  arm.castShadow = true;
  pivot.add(arm);
  const housing = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 1.25, 0.46),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35 }),
  );
  housing.position.y = -0.38;
  pivot.add(housing);
  scene.add(pivot);

  const closedMaxZ = 1809.2;
  const collider: AABB = { minX: -ROAD_HALF, maxX: ROAD_HALF + 2.0, minZ: 1808.1, maxZ: closedMaxZ, live: true };
  colliders.push(collider);

  const benin = makeTwoSidedSign(
    9.2,
    1.4,
    labelTexture('WELCOME TO BENIN REPUBLIC', '#f59e0b', '#14233b'),
  );
  benin.position.set(0, 4.8, 1834);
  scene.add(benin);

  flag(scene, -9.2, 1802, ['#008751', '#ffffff', '#008751'], true);
  flag(scene, 9.2, 1814, ['#008751', '#fcd116', '#e8112d'], false);

  return { windows, barrier: pivot, collider, closedMaxZ };
}

function buildCanopy(scene: THREE.Scene): void {
  const steel = new THREE.MeshStandardMaterial({ color: 0x2a3038, roughness: 0.45, metalness: 0.55 });
  const z0 = 1806;
  const z1 = 1844;
  for (const x of [9.4, 14.5]) {
    for (let z = z0; z <= z1; z += 12) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 4.2, 0.16), steel);
      post.position.set(x, 2.1, z);
      post.castShadow = true;
      scene.add(post);
    }
  }
  const beam = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.14, z1 - z0), steel);
  beam.position.set(11.9, 4.15, (z0 + z1) / 2);
  scene.add(beam);
}

function buildNightCarriageway(scene: THREE.Scene, colliders: AABB[]): void {
  const len = 1984 - NIGHT_Z;
  const mat = new THREE.MeshStandardMaterial({
    map: nightRoadTexture(),
    roughness: 0.9,
    side: THREE.DoubleSide,
  });
  const deck = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_HALF * 2, len), mat);
  deck.rotation.x = -Math.PI / 2;
  deck.position.set(0, 0.02, NIGHT_Z + len / 2);
  deck.receiveShadow = true;
  const uv = deck.geometry.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * (len / 14));
  uv.needsUpdate = true;
  scene.add(deck);

  for (let i = 0; i < 9; i++) {
    const stripe = new THREE.Mesh(
      new THREE.PlaneGeometry(1.2, 0.55),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 }),
    );
    stripe.rotation.x = -Math.PI / 2;
    stripe.position.set(-6.4 + i * 1.6, 0.028, 1768);
    scene.add(stripe);
  }

  const concrete = new THREE.MeshStandardMaterial({ color: 0xd9d6d1, roughness: 0.9 });
  const wall = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.85, 220), concrete);
  wall.position.set(-ROAD_HALF - 1.2, 0.42, 1680);
  wall.castShadow = true;
  scene.add(wall);
  colliders.push({ minX: -ROAD_HALF - 1.6, maxX: -ROAD_HALF - 0.8, minZ: 1570, maxZ: 1790 });

  gantry(scene, 1704);
  for (let z = NIGHT_Z + 10; z < 1900; z += 32) {
    streetLamp(scene, -(ROAD_HALF + 2.6), z);
    streetLamp(scene, ROAD_HALF + 2.6, z + 16);
  }
  for (const z of [1624, 1672, 1724]) {
    const shop = new THREE.Mesh(
      new THREE.BoxGeometry(6, 3.4, 5.5),
      new THREE.MeshStandardMaterial({ color: 0xc4846a, roughness: 0.8 }),
    );
    shop.position.set(17.8, 1.7, z);
    shop.castShadow = true;
    scene.add(shop);
    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(6.5, 0.28, 6.0),
      new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.7 }),
    );
    roof.position.set(17.8, 3.52, z);
    scene.add(roof);
    const glow = new THREE.Mesh(
      new THREE.PlaneGeometry(2.2, 1.2),
      new THREE.MeshStandardMaterial({ color: 0xfde68a, emissive: 0xfbbf24, emissiveIntensity: 0.8 }),
    );
    glow.position.set(14.7, 1.7, z);
    glow.rotation.y = -Math.PI / 2;
    scene.add(glow);
    colliders.push({ minX: 14.8, maxX: 20.9, minZ: z - 2.8, maxZ: z + 2.8 });
  }
  const shed = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 0.14, 2.4),
    new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.7 }),
  );
  shed.position.set(-14.0, 2.3, 1636);
  scene.add(shed);
  for (const x of [-15.3, -12.7]) {
    const post = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 2.3, 0.1),
      new THREE.MeshStandardMaterial({ color: 0x78350f }),
    );
    post.position.set(x, 1.15, 1636);
    scene.add(post);
  }
  const vendor = makePerson(0xf59e0b, true, 1);
  vendor.group.position.set(-13.7, 0.02, 1638);
  vendor.group.rotation.y = 0.8;
  scene.add(vendor.group);
}

function gantry(scene: THREE.Scene, z: number): void {
  const steel = new THREE.MeshStandardMaterial({ color: 0x3a414b, metalness: 0.4, roughness: 0.5 });
  for (const x of [-(ROAD_HALF + 1.6), ROAD_HALF + 1.6]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.32, 5.4, 0.32), steel);
    post.position.set(x, 2.7, z);
    scene.add(post);
  }
  const span = new THREE.Mesh(new THREE.BoxGeometry((ROAD_HALF + 1.6) * 2 + 0.6, 0.3, 0.38), steel);
  span.position.set(0, 5.3, z);
  scene.add(span);
  const panel = makeTwoSidedSign(
    5.6,
    1.1,
    labelTexture('SEME BORDER · 100 M', '#0f172a', '#fde68a'),
  );
  panel.position.set(0, 4.55, z - 0.22);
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
      opacity: 0.85,
    }),
  );
  flare.position.set(head.position.x, head.position.y, z);
  flare.scale.set(3.2, 3.2, 1);
  scene.add(flare);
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
    new THREE.CylinderGeometry(0.06, 0.06, 4.6, 6),
    new THREE.MeshStandardMaterial({ color: 0xd6d3d1, metalness: 0.6, roughness: 0.35 }),
  );
  pole.position.set(x, 2.3, z);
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
  const cloth = new THREE.Mesh(
    new THREE.PlaneGeometry(1.6, 1.05),
    new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide }),
  );
  cloth.position.set(x + 0.85, 3.8, z);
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
  for (let i = 0; i < 6; i++) {
    const frond = new THREE.Mesh(new THREE.ConeGeometry(0.18, 1.75, 4), leaf);
    frond.position.set(x, y + height, z);
    frond.rotation.z = 1.12;
    frond.rotation.y = (i / 6) * Math.PI * 2;
    frond.geometry.translate(0, 0.75, 0);
    scene.add(frond);
  }
}

function makeTwoSidedSign(w: number, h: number, map: THREE.CanvasTexture): THREE.Group {
  const g = new THREE.Group();
  const frame = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.08, h + 0.08, 0.05),
    new THREE.MeshStandardMaterial({ color: 0x14233b, roughness: 0.55 }),
  );
  const faceMat = new THREE.MeshStandardMaterial({ map, roughness: 0.52, side: THREE.FrontSide });
  // Front face (-Z) faces oncoming outbound driver and reads left-to-right
  const front = new THREE.Mesh(new THREE.PlaneGeometry(w, h), faceMat);
  front.position.z = -0.028;
  front.rotation.y = Math.PI;
  // Back face (+Z) faces returning inbound driver and also reads left-to-right
  const back = new THREE.Mesh(new THREE.PlaneGeometry(w, h), faceMat);
  back.position.z = 0.028;
  g.add(frame, front, back);
  return g;
}

function sign(scene: THREE.Scene, text: string, z: number): void {
  const x = ROAD_HALF + 2.4;
  const board = makeTwoSidedSign(
    Math.max(4.4, text.length * 0.34),
    0.92,
    labelTexture(text, '#14233b', '#fde68a'),
  );
  board.position.set(x, 2.75, z);
  scene.add(board);
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.06, 2.75, 6),
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.5, roughness: 0.4 }),
  );
  pole.position.set(x, 1.375, z);
  scene.add(pole);
}

function addGate(scene: THREE.Scene, colliders: AABB[], x: number, z: number): void {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const postMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 });
  for (const dz of [-1.8, 1.8]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.26, 1.4, 0.26), postMat);
    post.position.set(0, 0.7, dz);
    g.add(post);
  }
  const bar = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 3.6), stripeMat());
  bar.position.y = 0.88;
  g.add(bar);
  scene.add(g);
  colliders.push({ minX: x - 0.4, maxX: x + 0.4, minZ: z - 2.0, maxZ: z + 2.0 });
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
  g.font = 'bold 46px sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, 256, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
