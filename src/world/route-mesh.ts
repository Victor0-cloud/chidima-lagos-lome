import * as THREE from 'three';
import { facadeBoxMesh, grassDetailTexture, wallColor } from '../render/facades';
import { groundTintAt } from './ground-cover';
import {
  BURKINA_Z,
  CINKASSE_Z,
  COTE_Z,
  DAKAR_Z,
  ELUBO_Z,
  FAN_STOPS,
  FUEL_STOPS,
  GAMBIA_Z,
  GHANA_Z,
  GUINEA_BORDER_Z,
  GUINEA_Z,
  HILLA_Z,
  KARANG_Z,
  KAYES_Z,
  KOUREMALE_Z,
  LIBERIA_Z,
  LOGOUALE_Z,
  LOME_Z,
  MALI_Z,
  PAGA_Z,
  SENEGAL_Z,
} from '../trip/legs';
import { formatLocalFuel } from './countries';
import { buildExpansionLandmarks } from './landmarks-expansion';
import { makeCustomsOfficer, makePerson, type Person } from './people';
import { BRIDGE, NIGHT_Z, ROAD_END_Z, ROAD_HALF } from './roads';
import { centerX, centerY, routePose } from './route';

type CoastalKind = 'ocean' | 'lagoon';

/**
 * Coastal & river spans: `[z0, z1, side, kind]`.
 * Driving West (`+Z`) from Nigeria -> Benin -> Togo -> Dakar, Screen Left (`+X`, `side = 1`) is South = the Atlantic Ocean!
 * - `2005..4370` (`side = 1`): Continuous Benin (Cotonou Marina, Route des Pêches, Ouidah, Grand-Popo) -> Hillacondji Togo Border -> Aného -> Lomé Plage Atlantic Ocean & golden beaches!
 * - `3245..3665` (`side = -1`): Lake Togo / Mono Lagoon on the inland side opposite the Atlantic Ocean along the narrow Hillacondji–Aného RN2 sand spit!
 */
const COASTAL_SPANS: [number, number, -1 | 1, CoastalKind][] = [
  [2005, 4370, 1, 'ocean'],
  [3245, 3665, -1, 'lagoon'],
  [6580, 7260, 1, 'ocean'],
  [7800, 8460, 1, 'ocean'],
  [9720, 10360, 1, 'ocean'],
  [12050, 12350, -1, 'lagoon'],
  [12800, 13580, 1, 'ocean'],
  [14080, DAKAR_Z + 120, 1, 'ocean'],
];

export function coastalDepthAt(z: number, dx: number): number | null {
  for (const [z0, z1, side, kind] of COASTAL_SPANS) {
    if (z >= z0 - 12 && z <= z1 + 12) {
      if (side > 0 && dx > 15) {
        if (dx < 19) return -0.46;
        if (dx < 28) return -0.76;
        return kind === 'ocean' ? -2.45 : -2.15;
      }
      if (side < 0 && dx < -15) {
        if (dx > -19) return -0.42;
        if (dx > -28) return -0.72;
        return -2.15;
      }
    }
  }
  return null;
}

/**
 * Builds the winding 4-lane West African highway, compacted laterite shoulders, concrete edge curbs,
 * creek bridge deck, distant shoreline basins, regional towns, fuel stations, border plazas, and Dakar Finish Arch.
 *
 * CRITICAL INVARIANTS:
 * 1. `ribbon()` uses Counter-Clockwise upward (+Y) triangle winding `(a, a+2, a+1, a+1, a+2, a+3)` PLUS `DoubleSide`
 *    so the 4-lane asphalt road path is 100% solid and visible everywhere from Lagos to Dakar!
 * 2. Terrain directly under the road & shoulders (`|lat| <= ROAD_HALF + 3.6`) stays at `pose.y - 0.28` so earth/sand
 *    never pokes onto the asphalt.
 * 3. All water (creek gorge & distant coastal lagoons) follows curved terrain ribbons strictly below road level and
 *    far outside the carriageway so no car or bus ever touches water.
 */
export function buildRouteWorld(scene: THREE.Scene, people: Person[] = []): void {
  const dirt = new THREE.MeshStandardMaterial({
    color: 0xb86b3a,
    roughness: 0.95,
    side: THREE.DoubleSide,
  });
  const curbMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.78,
    side: THREE.DoubleSide,
  });
  // Grass detail texture tinted per vertex: laterite verge -> lush coastal grass -> dry Sahel savanna.
  const grassMap = grassDetailTexture();
  const terrainMat = new THREE.MeshStandardMaterial({
    map: grassMap,
    vertexColors: true,
    roughness: 0.94,
    side: THREE.DoubleSide,
  });
  const roadMap = tarmacTexture();
  roadMap.wrapS = THREE.ClampToEdgeWrapping;
  roadMap.wrapT = THREE.RepeatWrapping;
  roadMap.anisotropy = 8;
  const asphalt = new THREE.MeshStandardMaterial({
    map: roadMap,
    color: 0xffffff,
    roughness: 0.84,
    side: THREE.DoubleSide,
  });
  // Auto weather: wet sheen + puddle glints in rain; terrain darkens slightly when soaked.
  asphalt.userData.wetSurface = 'road';
  terrainMat.userData.wetSurface = 'ground';
  dirt.userData.wetSurface = 'ground';

  // Segment 1: Badagry highway & Creek Bridge (696 .. NIGHT_Z+2), overlapping Lagos city road seamlessly
  ribbon(scene, 696, NIGHT_Z + 4, 3, ROAD_HALF + 3.2, dirt, 0.008);
  ribbonBand(scene, 696, NIGHT_Z + 4, 3, -ROAD_HALF - 0.35, -ROAD_HALF, curbMat, 0.032);
  ribbonBand(scene, 696, NIGHT_Z + 4, 3, ROAD_HALF, ROAD_HALF + 0.35, curbMat, 0.032);
  ribbon(scene, 696, NIGHT_Z + 4, 3, ROAD_HALF, asphalt, 0.022);
  terrainSpan(scene, 696, NIGHT_Z + 4, terrainMat);

  // Segment 2: Benin (1978) all the way through Togo, Burkina, Ghana, Côte d'Ivoire, Liberia, Guinea, Mali, Gambia & Dakar
  ribbon(scene, 1978, ROAD_END_Z, 4, ROAD_HALF + 3.2, dirt, 0.008);
  ribbonBand(scene, 1978, ROAD_END_Z, 4, -ROAD_HALF - 0.35, -ROAD_HALF, curbMat, 0.032);
  ribbonBand(scene, 1978, ROAD_END_Z, 4, ROAD_HALF, ROAD_HALF + 0.35, curbMat, 0.032);
  ribbon(scene, 1978, ROAD_END_Z, 4, ROAD_HALF, asphalt, 0.022);
  terrainSpan(scene, 1978, ROAD_END_Z, terrainMat);

  buildCreekBridge(scene);
  const coastalMats = createCoastalMaterials();
  for (const [z0, z1, side, kind] of COASTAL_SPANS) {
    coastalRibbon(scene, z0, z1, side, kind, coastalMats);
  }
  dress(scene, people);
}

function tarmacTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const g = canvas.getContext('2d')!;
  g.fillStyle = '#28313e';
  g.fillRect(0, 0, 256, 512);

  for (let i = 0; i < 180; i++) {
    g.fillStyle = i % 2 ? '#333e4f' : '#1f2631';
    g.fillRect((i * 73) % 256, (i * 137) % 512, 3, 3);
  }

  // Bold white highway edge lines
  g.fillStyle = '#f8fafc';
  g.fillRect(6, 0, 7, 512);
  g.fillRect(243, 0, 7, 512);

  // Crisp double yellow centre divider
  g.fillStyle = '#facc15';
  g.fillRect(122, 0, 4, 512);
  g.fillRect(130, 0, 4, 512);

  // Dashed white lane dividers (2 outbound lanes + 2 inbound lanes)
  g.fillStyle = '#f8fafc';
  for (let y = 18; y < 512; y += 64) {
    g.fillRect(63, y, 5, 34);
    g.fillRect(188, y, 5, 34);
  }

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
  ribbonBand(scene, z0, z1, step, -half, half, material, yLift);
}

function ribbonBand(
  scene: THREE.Scene,
  z0: number,
  z1: number,
  step: number,
  latLeft: number,
  latRight: number,
  material: THREE.Material,
  yLift: number,
  uvOrigin = z0,
): void {
  const chunkSpan = Math.max(step * 10, Math.floor(360 / step) * step);
  if (z1 - z0 > chunkSpan + step) {
    for (let c0 = z0; c0 < z1; c0 += chunkSpan) {
      const c1 = Math.min(z1, c0 + chunkSpan);
      if (c1 > c0) ribbonBand(scene, c0, c1, step, latLeft, latRight, material, yLift, uvOrigin);
    }
    return;
  }
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const count = Math.ceil((z1 - z0) / step) + 1;
  for (let i = 0; i < count; i++) {
    const z = Math.min(z1, z0 + i * step);
    const left = edge(z, latLeft, yLift);
    const right = edge(z, latRight, yLift);
    positions.push(left.x, left.y, left.z, right.x, right.y, right.z);
    uvs.push(0, (z - uvOrigin) / 14, 1, (z - uvOrigin) / 14);
    if (i > 0) {
      const a = (i - 1) * 2;
      // Upward (+Y) counter-clockwise winding: (left, nextLeft, right) and (right, nextLeft, nextRight)
      indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
    if (z >= z1) break;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  const mesh = new THREE.Mesh(geo, material);
  mesh.receiveShadow = true;
  mesh.matrixAutoUpdate = false;
  mesh.updateMatrix();
  mesh.userData.minZ = z0 - 6;
  mesh.userData.maxZ = z1 + 6;
  scene.add(mesh);
}

function edge(z: number, lateral: number, lift: number): { x: number; y: number; z: number } {
  const pose = routePose(z, lateral, 0);
  return { x: pose.x, y: pose.y + lift, z: pose.z };
}

/**
 * Monotonic, non-folding terrain mesh: every row sits at exact `worldZ = z` and strictly increasing `worldX = centerX(z) + dx`.
 * Because `worldZ` never shifts by `-sin(heading) * lat`, outer terrain can NEVER fold over curves or create walls over the road!
 */
function terrainSpan(scene: THREE.Scene, z0: number, z1: number, material: THREE.Material, uvOrigin = z0): void {
  const stepZ = 10;
  const chunkSpan = 360;
  if (z1 - z0 > chunkSpan + stepZ) {
    for (let c0 = z0; c0 < z1; c0 += chunkSpan) {
      const c1 = Math.min(z1, c0 + chunkSpan);
      if (c1 > c0) terrainSpan(scene, c0, c1, material, uvOrigin);
    }
    return;
  }
  const dxs = [
    -260, -180, -120, -90, -60, -34, -22, -16.5, -13.2, 0, 13.2, 16.5, 22, 34, 60, 90, 120, 180, 260,
  ];
  const maxSteps = Math.ceil((z1 - z0) / stepZ) + 1;
  const positions: number[] = [];
  const uvs: number[] = [];
  const colors: number[] = [];
  const tint = new THREE.Color();
  const indices: number[] = [];
  let rows = 0;

  for (let iz = 0; iz < maxSteps; iz++) {
    const z = Math.min(z1, z0 + iz * stepZ);
    rows++;
    const cx = centerX(z);
    const cy = centerY(z);
    const inBridgeGorge = z > BRIDGE.z0 - 10 && z < BRIDGE.z1 + 10;

    for (const dx of dxs) {
      const absDx = Math.abs(dx);
      let y: number;

      const coastDepth = coastalDepthAt(z, dx);
      if (absDx <= 15.0) {
        // Strictly underneath the road & shoulders at all curve angles so earth NEVER pokes onto tarmac!
        y = cy - (inBridgeGorge ? 4.2 : 0.36);
      } else if (inBridgeGorge && absDx < 54) {
        y = cy - 4.0;
      } else if (coastDepth !== null) {
        y = cy + coastDepth;
      } else {
        // Smooth, low West African savanna / coastal plain (<= 0.55m gentle undulation, NEVER tall walls!)
        const away = Math.min(1, (absDx - 15.0) / 45);
        const ripple = Math.sin(z * 0.014 + dx * 0.03) * 0.35 * away + Math.cos(z * 0.008 - dx * 0.02) * 0.25 * away;
        y = cy - 0.14 + ripple;
      }

      positions.push(cx + dx, y, z);
      // ~5.5 m grass tiles, square in both directions
      uvs.push(dx / 5.5, (z - uvOrigin) / 5.5);
      groundTintAt(z, dx, coastDepth !== null, tint);
      colors.push(tint.r, tint.g, tint.b);
    }
    if (z >= z1) break;
  }

  const cols = dxs.length;
  for (let iz = 0; iz < rows - 1; iz++) {
    for (let ix = 0; ix < cols - 1; ix++) {
      const a = iz * cols + ix;
      indices.push(a, a + cols, a + 1, a + 1, a + cols, a + cols + 1);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  const mesh = new THREE.Mesh(geo, material);
  mesh.receiveShadow = true;
  mesh.matrixAutoUpdate = false;
  mesh.updateMatrix();
  mesh.userData.minZ = z0 - 6;
  mesh.userData.maxZ = z1 + 6;
  scene.add(mesh);
}

/** Solid concrete Creek Bridge deck, parapet guardrails, piers, and deeply recessed creek water below. */
function buildCreekBridge(scene: THREE.Scene): void {
  const concrete = new THREE.MeshStandardMaterial({
    color: 0xd6d3d1,
    roughness: 0.78,
    side: THREE.DoubleSide,
  });
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x0e7490,
    roughness: 0.18,
    metalness: 0.28,
    side: THREE.DoubleSide,
  });

  // Structural concrete bridge deck slab beneath the asphalt
  ribbon(scene, BRIDGE.z0 - 6, BRIDGE.z1 + 6, 2, ROAD_HALF + 1.1, concrete, 0.012);

  // Creek water ribbon strictly 3.4 metres BELOW the level bridge deck inside the gorge
  ribbon(scene, BRIDGE.z0 + 4, BRIDGE.z1 - 4, 4, 46, waterMat, -3.4);

  for (let z = BRIDGE.z0; z <= BRIDGE.z1; z += 8) {
    for (const side of [-1, 1]) {
      const railPose = routePose(z, side * (ROAD_HALF + 0.55), 0);
      const wall = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.95, 8.2), concrete);
      wall.position.set(railPose.x, railPose.y + 0.48, railPose.z);
      wall.rotation.y = railPose.heading;
      wall.castShadow = true;
      scene.add(wall);
    }
    if (z % 24 === 0) {
      for (const side of [-1, 1]) {
        const pierPose = routePose(z, side * 5.2, 0);
        const pier = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.58, 3.6, 10), concrete);
        pier.position.set(pierPose.x, pierPose.y - 1.85, pierPose.z);
        scene.add(pier);
      }
    }
  }
}

interface CoastalMaterials {
  sand: THREE.MeshStandardMaterial;
  shallowOcean: THREE.MeshStandardMaterial;
  deepOcean: THREE.MeshStandardMaterial;
  lagoon: THREE.MeshStandardMaterial;
  foam: THREE.MeshStandardMaterial;
}

function createCoastalMaterials(): CoastalMaterials {
  const sandCanvas = document.createElement('canvas');
  sandCanvas.width = 256;
  sandCanvas.height = 256;
  const sg = sandCanvas.getContext('2d')!;
  const sGrad = sg.createLinearGradient(0, 0, 256, 0);
  sGrad.addColorStop(0, '#f3d49b');
  sGrad.addColorStop(0.65, '#f6dea8');
  sGrad.addColorStop(1, '#d8b47c');
  sg.fillStyle = sGrad;
  sg.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 260; i++) {
    sg.fillStyle = i % 2 ? 'rgba(255,250,235,0.34)' : 'rgba(180,132,74,0.22)';
    sg.fillRect((i * 53) % 256, (i * 97) % 256, 12, 2);
  }
  const sandTex = new THREE.CanvasTexture(sandCanvas);
  sandTex.wrapS = THREE.ClampToEdgeWrapping;
  sandTex.wrapT = THREE.RepeatWrapping;
  sandTex.colorSpace = THREE.SRGBColorSpace;

  const makeOceanTex = (deep: boolean): THREE.CanvasTexture => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const g = c.getContext('2d')!;
    g.fillStyle = deep ? '#0369a1' : '#0284c7';
    g.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 16) {
      g.fillStyle = deep ? 'rgba(56,189,248,0.22)' : 'rgba(125,211,252,0.34)';
      g.fillRect(((y * 19) % 64), y, 180, 3);
      g.fillStyle = deep ? 'rgba(7,89,133,0.35)' : 'rgba(3,105,161,0.25)';
      g.fillRect(((y * 37) % 90), y + 7, 150, 2);
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };

  const foamCanvas = document.createElement('canvas');
  foamCanvas.width = 128;
  foamCanvas.height = 256;
  const fg = foamCanvas.getContext('2d')!;
  const fGrad = fg.createLinearGradient(0, 0, 128, 0);
  fGrad.addColorStop(0, 'rgba(186,230,253,0.45)');
  fGrad.addColorStop(0.45, '#ffffff');
  fGrad.addColorStop(0.75, '#f0f9ff');
  fGrad.addColorStop(1, 'rgba(125,211,252,0.4)');
  fg.fillStyle = fGrad;
  fg.fillRect(0, 0, 128, 256);
  const foamTex = new THREE.CanvasTexture(foamCanvas);
  foamTex.wrapS = THREE.ClampToEdgeWrapping;
  foamTex.wrapT = THREE.RepeatWrapping;
  foamTex.colorSpace = THREE.SRGBColorSpace;

  return {
    sand: new THREE.MeshStandardMaterial({ map: sandTex, roughness: 0.9, side: THREE.DoubleSide }),
    shallowOcean: new THREE.MeshStandardMaterial({
      map: makeOceanTex(false),
      roughness: 0.14,
      metalness: 0.22,
      side: THREE.DoubleSide,
    }),
    deepOcean: new THREE.MeshStandardMaterial({
      map: makeOceanTex(true),
      roughness: 0.17,
      metalness: 0.28,
      side: THREE.DoubleSide,
    }),
    lagoon: new THREE.MeshStandardMaterial({
      color: 0x0d9488,
      roughness: 0.16,
      metalness: 0.24,
      side: THREE.DoubleSide,
    }),
    foam: new THREE.MeshStandardMaterial({
      map: foamTex,
      emissive: 0xe0f2fe,
      emissiveIntensity: 0.22,
      roughness: 0.3,
      side: THREE.DoubleSide,
    }),
  };
}

function addMonotonicStrip(
  scene: THREE.Scene,
  z0: number,
  z1: number,
  step: number,
  sample: (z: number) => { xL: number; yL: number; xR: number; yR: number },
  material: THREE.Material,
  uvRepeatZ = 24,
): void {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const count = Math.floor((z1 - z0) / step) + 1;
  for (let i = 0; i < count; i++) {
    const z = Math.min(z1, z0 + i * step);
    const s = sample(z);
    positions.push(s.xL, s.yL, z, s.xR, s.yR, z);
    uvs.push(0, (z - z0) / uvRepeatZ, 1, (z - z0) / uvRepeatZ);
    if (i > 0) {
      const a = (i - 1) * 2;
      indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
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

/**
 * Golden sandy beach, foaming Atlantic whitecap surf, turquoise shallows, and deep Atlantic Ocean
 * right beside the coastal highway (monotonic `worldZ = z` rows = zero curve folding!).
 */
function coastalRibbon(
  scene: THREE.Scene,
  z0: number,
  z1: number,
  side: -1 | 1,
  kind: CoastalKind,
  mats: CoastalMaterials,
): void {
  if (side > 0 && kind === 'ocean') {
    // 1. Wide golden sandy beach sloping gently from highway shoulder edge (+11.4m) to surf (+31.5m)
    addMonotonicStrip(
      scene,
      z0,
      z1,
      10,
      (z) => {
        const cx = centerX(z);
        const cy = centerY(z);
        return { xL: cx + 11.4, yL: cy - 0.02, xR: cx + 31.5, yR: cy - 0.64 };
      },
      mats.sand,
      28,
    );
    // 2. Turquoise nearshore Atlantic shallows (+28m .. +74m)
    addMonotonicStrip(
      scene,
      z0,
      z1,
      12,
      (z) => {
        const cx = centerX(z);
        const cy = centerY(z);
        return { xL: cx + 28.0, yL: cy - 0.56, xR: cx + 74.0, yR: cy - 0.57 };
      },
      mats.shallowOcean,
      36,
    );
    // 3. Deep cobalt-sapphire Atlantic Ocean (+72m .. +260m)
    addMonotonicStrip(
      scene,
      z0,
      z1,
      16,
      (z) => {
        const cx = centerX(z);
        const cy = centerY(z);
        return { xL: cx + 72.0, yL: cy - 0.57, xR: cx + 260.0, yR: cy - 0.58 };
      },
      mats.deepOcean,
      52,
    );
    // 4. Inner swash & outer breaking whitecap surf foam lines
    addMonotonicStrip(
      scene,
      z0,
      z1,
      8,
      (z) => {
        const cx = centerX(z);
        const cy = centerY(z);
        const swash = Math.sin(z * 0.09) * 1.15;
        return { xL: cx + 27.6 + swash, yL: cy - 0.525, xR: cx + 30.4 + swash, yR: cy - 0.525 };
      },
      mats.foam,
      18,
    );
    addMonotonicStrip(
      scene,
      z0,
      z1,
      10,
      (z) => {
        const cx = centerX(z);
        const cy = centerY(z);
        const wave = Math.cos(z * 0.065) * 1.4;
        return { xL: cx + 37.0 + wave, yL: cy - 0.53, xR: cx + 39.6 + wave, yR: cy - 0.53 };
      },
      mats.foam,
      22,
    );
    return;
  }

  // Calm inland lagoon / river (e.g. Lake Togo Lagoon at Aného & Niger River at Bamako)
  addMonotonicStrip(
    scene,
    z0,
    z1,
    12,
    (z) => {
      const cx = centerX(z);
      const cy = centerY(z);
      return side < 0
        ? { xL: cx - 31.0, yL: cy - 0.62, xR: cx - 11.5, yR: cy - 0.03 }
        : { xL: cx + 11.5, yL: cy - 0.03, xR: cx + 31.0, yR: cy - 0.62 };
    },
    mats.sand,
    28,
  );
  addMonotonicStrip(
    scene,
    z0,
    z1,
    14,
    (z) => {
      const cx = centerX(z);
      const cy = centerY(z);
      return side < 0
        ? { xL: cx - 210.0, yL: cy - 0.56, xR: cx - 28.0, yR: cy - 0.56 }
        : { xL: cx + 28.0, yL: cy - 0.56, xR: cx + 210.0, yR: cy - 0.56 };
    },
    mats.lagoon,
    40,
  );
}

function dress(scene: THREE.Scene, people: Person[]): void {
  const trunk = new THREE.MeshStandardMaterial({ color: 0x6b3f24, roughness: 0.9 });
  const baobabTrunk = new THREE.MeshStandardMaterial({ color: 0x7c5a43, roughness: 0.92 });
  const leaf = new THREE.MeshStandardMaterial({ color: 0x2f7a32, roughness: 0.75 });
  const savannaLeaf = new THREE.MeshStandardMaterial({ color: 0x5d8233, roughness: 0.8 });
  const palmLeaf = new THREE.MeshStandardMaterial({ color: 0x3d8f45, roughness: 0.7 });
  const pole = new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.6 });

  const treeLat = ROAD_HALF + 8.2;

  for (let z = 740; z < 1500; z += 28) {
    if (z > BRIDGE.z0 - 18 && z < BRIDGE.z1 + 18) continue;
    for (const side of [-1, 1]) {
      const pose = routePose(z, side * treeLat, 0);
      if ((z / 28) % 2 < 1) palm(scene, pose.x, pose.y - 0.1, pose.z, trunk, palmLeaf);
      else tree(scene, pose.x, pose.y - 0.1, pose.z, trunk, leaf);
    }
  }

  // Benin -> Hillacondji Togo Border -> Aného -> Lomé continuous coastal palm avenue
  for (let z = 2020; z < 4360; z += 28) {
    if (Math.abs(z - HILLA_Z) < 16) continue;
    if (FUEL_STOPS.some((s) => Math.abs(z - s.z) < 20)) continue;
    // Inland side palms behind mural wall / lagoon promenade
    const inCotonouOrLome = Math.abs(z - 2420) < 46 || Math.abs(z - 3440) < 38 || Math.abs(z - 3740) < 46;
    if (!inCotonouOrLome) {
      const inlandLat = z < 3180 ? -(ROAD_HALF + 8.8) : -(ROAD_HALF + 7.2);
      const pIn = routePose(z, inlandLat, 0);
      palm(scene, pIn.x, pIn.y - 0.1, pIn.z, trunk, palmLeaf);
    }
    // Oceanfront golden-beach coconut palms (+X = Atlantic beach side!)
    const pBeach = routePose(z, ROAD_HALF + 7.4, 0);
    palm(scene, pBeach.x, pBeach.y - 0.12, pBeach.z, trunk, palmLeaf);
    if (z % 56 === 0) {
      const pOuter = routePose(z + 12, ROAD_HALF + 13.5, 0);
      palm(scene, pOuter.x, pOuter.y - 0.36, pOuter.z, trunk, palmLeaf);
    }
  }

  buildBeninCoastalArt(scene);
  buildCoastalBeachLife(scene);

  for (let z = BURKINA_Z + 80; z < PAGA_Z - 80; z += 34) {
    for (const side of [-1, 1]) {
      const pose = routePose(z, side * (treeLat + 0.8), 0);
      acacia(scene, pose.x, pose.y - 0.1, pose.z, trunk, savannaLeaf);
    }
  }

  for (let z = GHANA_Z + 80; z < ELUBO_Z - 80; z += 30) {
    for (const side of [-1, 1]) {
      const pose = routePose(z, side * treeLat, 0);
      if (z > 6550 && z < 7150) palm(scene, pose.x, pose.y - 0.1, pose.z, trunk, palmLeaf);
      else tree(scene, pose.x, pose.y - 0.1, pose.z, trunk, leaf);
    }
  }

  for (let z = COTE_Z + 80; z < LOGOUALE_Z - 80; z += 30) {
    for (const side of [-1, 1]) {
      const pose = routePose(z, side * treeLat, 0);
      palm(scene, pose.x, pose.y - 0.1, pose.z, trunk, palmLeaf);
    }
  }

  for (let z = LIBERIA_Z + 80; z < GUINEA_BORDER_Z - 80; z += 30) {
    for (const side of [-1, 1]) {
      const pose = routePose(z, side * treeLat, 0);
      tree(scene, pose.x, pose.y - 0.1, pose.z, trunk, leaf);
    }
  }

  for (let z = GUINEA_Z + 60; z < KOUREMALE_Z - 60; z += 28) {
    for (const side of [-1, 1]) {
      const pose = routePose(z, side * treeLat, 0);
      tree(scene, pose.x, pose.y - 0.1, pose.z, trunk, leaf);
    }
  }

  for (let z = MALI_Z + 80; z < KAYES_Z - 60; z += 36) {
    for (const side of [-1, 1]) {
      const pose = routePose(z, side * (treeLat + 1), 0);
      if ((z / 36) % 2 < 1) baobab(scene, pose.x, pose.y - 0.1, pose.z, baobabTrunk, savannaLeaf);
      else acacia(scene, pose.x, pose.y - 0.1, pose.z, trunk, savannaLeaf);
    }
  }

  for (let z = GAMBIA_Z + 70; z < KARANG_Z - 60; z += 30) {
    for (const side of [-1, 1]) {
      const pose = routePose(z, side * treeLat, 0);
      palm(scene, pose.x, pose.y - 0.1, pose.z, trunk, palmLeaf);
    }
  }

  for (let z = SENEGAL_Z + 70; z < DAKAR_Z - 40; z += 30) {
    for (const side of [-1, 1]) {
      const pose = routePose(z, side * treeLat, 0);
      if (z < 14150) baobab(scene, pose.x, pose.y - 0.1, pose.z, baobabTrunk, savannaLeaf);
      else palm(scene, pose.x, pose.y - 0.1, pose.z, trunk, palmLeaf);
    }
  }

  const towns: { z: number; name: string; shops: [string, string]; oceanOpen?: boolean }[] = [
    { z: 880, name: 'Badagry', shops: ['BADAGRY SUYA SPOT', 'PALM OIL DEPOT'] },
    { z: 2420, name: 'Cotonou', shops: ['PHARMACIE GANHI', 'BOULANGERIE COTONOU'], oceanOpen: true },
    { z: 3440, name: 'Aného', shops: ['ANÉHO PLAGE CAFÉ', 'MAISON DU LAGON'], oceanOpen: true },
    { z: 3740, name: 'Lomé', shops: ['GRAND MARCHÉ LOMÉ', 'CAFÉ DE LA PLAGE'], oceanOpen: true },
    { z: 5220, name: 'Ouagadougou', shops: ['MAISON DU FASO', 'ATELIER OUAGA'] },
    { z: 6640, name: 'Accra', shops: ['KWAME NKRUMAH CIRCLE', 'MAKOLA MARKET'], oceanOpen: true },
    { z: 8140, name: 'Abidjan', shops: ['MAQUIS LAGUNE', 'PLATEAU MOTORS'], oceanOpen: true },
    { z: 9740, name: 'Monrovia', shops: ['BROAD ST MART', 'ATLANTIC BAKERY'], oceanOpen: true },
    { z: 10900, name: 'Kindia', shops: ['RELAIS FOUTA', 'MARCHÉ KINDIA'] },
    { z: 12100, name: 'Bamako', shops: ['FLEUVE NIGER', 'MAISON SAHEL'] },
    { z: 13180, name: 'Serrekunda', shops: ['BANJUL TRADING', 'KAIRABA STORE'], oceanOpen: true },
    { z: 14240, name: 'Dakar', shops: ['TERANGA CAFÉ', 'CORNICHE PLAZA'], oceanOpen: true },
  ];
  for (const town of towns) buildTownCluster(scene, town.z, town.shops, town.oceanOpen);

  const signs: [number, string][] = [
    [2035, 'BOULEV’ART · MUR DU PATRIMOINE'],
    [2315, 'COTONOU · ESPLANADE AMAZONE'],
    [2650, 'ROUTE DES PÊCHES · BÉNIN'],
    [2855, 'OUIDAH · PORTE DU NON-RETOUR'],
    [HILLA_Z - 35, 'HILLACONDJI · CÔTE ATLANTIQUE'],
    [3395, 'ANÉHO · OCÉAN & LAGUNE'],
    [3690, 'LOMÉ PLAGE · RN2 CÔTIÈRE'],
    [LOME_Z - 90, 'LOMÉ · TOGO'],
    [CINKASSE_Z - 35, 'CINKASSE BORDER'],
    [4795, 'BOBO-DIOULASSO · MOSQUÉE'],
    [5060, 'OUAGA · MONUMENT DES HÉROS'],
    [5260, 'PLACE DES CINÉASTES · FESPACO'],
    [5530, 'COUR ROYALE DE TIÉBÉLÉ'],
    [PAGA_Z - 35, 'PAGA · GHANA'],
    [6580, 'ACCRA · GOLD COAST'],
    [6715, '⚓ JAMESTOWN FORT & LIGHTHOUSE'],
    [ELUBO_Z - 35, 'ELUBO · COTE D’IVOIRE'],
    [8060, 'ABIDJAN'],
    [8245, '🏖️ ASSOYAM BEACH · GRAND-BASSAM'],
    [LOGOUALE_Z - 35, 'LIBERIA BORDER'],
    [9650, 'PROVIDENCE ISLAND · 1822'],
    [9768, 'CENTENNIAL PAVILION · MONROVIA'],
    [9895, 'DUCOR HILL · SKYLINE'],
    [10002, '⛺ MONROVIA RV CAMP AHEAD'],
    [GUINEA_Z + 40, 'FOUTA DJALLON · GUINEA'],
    [12020, 'BAMAKO · MALI'],
    [13100, 'BANJUL · THE GAMBIA'],
    [14160, 'DAKAR CORNICHE'],
    [14350, 'PHARE DES MAMELLES · 1864'],
    [14458, 'RENAISSANCE AFRICAINE · DAKAR'],
    [14640, 'PLACE DE LA NATION · MCMLX'],
  ];
  for (const [z, label] of signs) placeSign(scene, z, label);

  buildFanPullOverBays(scene, people);
  buildTownWavingCrowds(scene, towns, people);
  buildBurkinaLandmarks(scene);
  buildExpansionLandmarks(scene, people);
  buildMonroviaLandmarksAndRvCamp(scene, people);
  buildDakarLandmarks(scene);

  const borders: [number, string][] = [
    [HILLA_Z, 'HILLACONDJI · TOGO CUSTOMS'],
    [CINKASSE_Z, 'CINKASSÉ · BURKINA CUSTOMS'],
    [PAGA_Z, 'PAGA · GHANA BORDER & CUSTOMS'],
    [ELUBO_Z, 'ELUBO · CÔTE D’IVOIRE CUSTOMS'],
    [LOGOUALE_Z, 'LOGOUALÉ · LIBERIA CUSTOMS'],
    [GUINEA_BORDER_Z, 'GUINEA FRONTIER & CUSTOMS'],
    [KOUREMALE_Z, 'KOURÉMALÉ · MALI CUSTOMS'],
    [KAYES_Z, 'KAYES · GAMBIA CORRIDOR POST'],
    [KARANG_Z, 'KARANG · SENEGAL CUSTOMS'],
  ];
  for (const [bz, label] of borders) checkpointBooth(scene, bz, label, people);

  for (const station of FUEL_STOPS) {
    if (station.z === 660) continue;
    buildRouteFuel(scene, station.z, `PETROL · ${formatLocalFuel(station.country)}`);
  }

  for (let z = 760; z < 1500; z += 42) {
    if (z > BRIDGE.z0 - 18 && z < BRIDGE.z1 + 18) continue;
    const pose = routePose(z, ROAD_HALF + 3.2, 0);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 6.2, 6), pole);
    post.position.set(pose.x, pose.y + 2.9, pose.z);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.06, 0.06), pole);
    arm.position.set(pose.x, pose.y + 5.6, pose.z);
    scene.add(post, arm);
  }

  buildDakarFinish(scene);
}

function buildTownCluster(
  scene: THREE.Scene,
  zCenter: number,
  shops: [string, string],
  oceanOpen = false,
): void {
  const sidewalkMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.84 });
  const roofPalette = [
    new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.6 }),
    new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.6 }),
    new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.6 }),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6 }),
  ];

  const count = oceanOpen ? 4 : 3;
  const sides: (-1 | 1)[] = oceanOpen ? [-1] : [-1, 1];

  for (let i = 0; i < count; i++) {
    const z = zCenter - ((count - 1) * 13) + i * 26;
    for (const side of sides) {
      const idx = i * 2 + (side > 0 ? 1 : 0);
      const lat = side * (ROAD_HALF + 11.2);
      const pose = routePose(z, lat, 0);
      const floors = 2 + (idx % 3);
      const h = floors * 3.5;
      const w = 12.2;
      const d = 16.5;

      const walkPose = routePose(z, side * (ROAD_HALF + 9.4), 0);
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 5.6, 1.2, d + 6.5), sidewalkMat);
      plinth.position.set(walkPose.x, pose.y - 0.38, walkPose.z);
      plinth.rotation.y = pose.heading;
      plinth.receiveShadow = true;
      scene.add(plinth);

      const bldg = facadeBoxMesh(w, h, d, wallColor(idx + Math.round(zCenter / 100)), shops[idx % 2]);
      bldg.position.set(pose.x, pose.y + 0.22 + h / 2, pose.z);
      bldg.rotation.y = pose.heading;
      bldg.castShadow = true;
      bldg.receiveShadow = true;
      scene.add(bldg);

      const cap = new THREE.Mesh(
        new THREE.BoxGeometry(w + 0.85, 0.65, d + 0.85),
        roofPalette[idx % roofPalette.length],
      );
      cap.position.set(pose.x, pose.y + 0.22 + h + 0.32, pose.z);
      cap.rotation.y = pose.heading;
      cap.castShadow = true;
      scene.add(cap);
    }
  }
}

function makeBeninMuralTexture(variant: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const g = c.getContext('2d')!;

  const themes = [
    { bg1: '#7c2d12', bg2: '#c2410c', accent: '#facc15', sec: '#15803d', ink: '#1e1b4b', title: 'MUR DU PATRIMOINE · AGODJIÉ' },
    { bg1: '#0f172a', bg2: '#1d4ed8', accent: '#f59e0b', sec: '#ec4899', ink: '#fef08a', title: 'MARINA BOULEV’ART · COTONOU' },
    { bg1: '#4c1d95', bg2: '#991b1b', accent: '#fde047', sec: '#10b981', ink: '#fffbeb', title: 'ROYAUME DU DAHOMEY · HISTOIRE' },
    { bg1: '#064e3b', bg2: '#0284c7', accent: '#fbbf24', sec: '#ef4444', ink: '#fefce8', title: 'VODUN · ZANGBETO & RYTHMES' },
    { bg1: '#0c4a6e', bg2: '#0ea5e9', accent: '#fde047', sec: '#f97316', ink: '#fff7ed', title: 'ROUTE DES PÊCHES · OUIDAH' },
    { bg1: '#14532d', bg2: '#b45309', accent: '#ef4444', sec: '#facc15', ink: '#ffffff', title: 'EFFET GRAFF · CULTURE BÉNIN' },
  ];
  const t = themes[variant % themes.length];

  const grad = g.createLinearGradient(0, 0, 512, 256);
  grad.addColorStop(0, t.bg1);
  grad.addColorStop(1, t.bg2);
  g.fillStyle = grad;
  g.fillRect(0, 0, 512, 256);

  // Benin tricolour top & bottom mosaic borders (Green · Yellow · Red)
  const tri = ['#16a34a', '#facc15', '#dc2626'];
  for (let i = 0; i < 32; i++) {
    g.fillStyle = tri[i % 3];
    g.fillRect(i * 16, 0, 16, 14);
    g.fillRect(i * 16, 242, 16, 14);
  }

  // Bold geometric African chevron & sun-disc tapestry blocks
  for (let x = 24; x < 490; x += 76) {
    g.fillStyle = t.accent;
    g.beginPath();
    g.arc(x + 30, 118, 34, 0, Math.PI * 2);
    g.fill();

    g.fillStyle = t.sec;
    g.beginPath();
    g.moveTo(x + 6, 186);
    g.lineTo(x + 30, 74);
    g.lineTo(x + 54, 186);
    g.closePath();
    g.fill();

    // Stylized Agojie warrior / mask / pirogue motif silhouette
    g.fillStyle = t.ink;
    g.beginPath();
    g.arc(x + 30, 88, 12, 0, Math.PI * 2);
    g.fill();
    g.fillRect(x + 22, 102, 16, 46);
    // Ceremonial shield & spear
    g.strokeStyle = '#ffffff';
    g.lineWidth = 3;
    g.beginPath();
    g.ellipse(x + 14, 126, 8, 18, 0, 0, Math.PI * 2);
    g.stroke();
    g.beginPath();
    g.moveTo(x + 48, 62);
    g.lineTo(x + 48, 178);
    g.stroke();
  }

  // Mural ribbon banner
  g.fillStyle = 'rgba(15, 23, 42, 0.82)';
  g.fillRect(36, 194, 440, 36);
  g.strokeStyle = t.accent;
  g.lineWidth = 2.5;
  g.strokeRect(36, 194, 440, 36);
  g.fillStyle = '#fef08a';
  g.font = '900 21px sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(t.title, 256, 213);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Benin Republic's world-famous coastal artwork corridor:
 * 1. Continuous 1.1 km painted mural wall (*Mur du Patrimoine / Marina Boulev’art*) along Boulevard de la Marina & Route des Pêches.
 * 2. Oceanfront polychrome Vodun & royal heritage sculpted totems framing the golden beach.
 * 3. *Monument de l'Amazone* bronze statue plaza in Cotonou (`z = 2348`).
 * 4. *La Porte du Non-Retour* (Door of No Return) monumental archway on Ouidah Beach (`z = 2885`).
 */
function buildBeninCoastalArt(scene: THREE.Scene): void {
  const plinthMat = new THREE.MeshStandardMaterial({ color: 0xd6c7b2, roughness: 0.85 });
  const pilasterMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.62 });
  const terracottaMat = new THREE.MeshStandardMaterial({ color: 0xc2410c, roughness: 0.58 });
  const bronzeMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.34, metalness: 0.72 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.36, metalness: 0.42 });
  const greenMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.5 });
  const redMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.5 });

  const muralMats = Array.from({ length: 6 }, (_, i) => {
    const face = new THREE.MeshStandardMaterial({ map: makeBeninMuralTexture(i), roughness: 0.48 });
    return [face, face, terracottaMat, plinthMat, pilasterMat, pilasterMat];
  });

  const bayGeo = new THREE.BoxGeometry(0.46, 3.3, 15.3);
  const plinthGeo = new THREE.BoxGeometry(0.76, 0.55, 16.0);
  const pilasterGeo = new THREE.BoxGeometry(0.72, 3.95, 0.72);
  const capGeo = new THREE.SphereGeometry(0.32, 8, 8);

  // Continuous painted Mur du Patrimoine / Marina Boulev'art bays from z = 2008 to z = 3168 (opening cleanly for Cotonou plaza)
  let bayIdx = 0;
  for (let z = 2008; z <= 3168; z += 16) {
    if (z > 2368 && z < 2472) continue;
    const pose = routePose(z, -(ROAD_HALF + 4.8), 0);

    const plinth = new THREE.Mesh(plinthGeo, plinthMat);
    plinth.position.set(pose.x, pose.y + 0.18, pose.z);
    plinth.rotation.y = pose.heading;
    scene.add(plinth);

    const panel = new THREE.Mesh(bayGeo, muralMats[bayIdx % muralMats.length]);
    panel.position.set(pose.x, pose.y + 2.08, pose.z);
    panel.rotation.y = pose.heading;
    panel.castShadow = true;
    panel.receiveShadow = true;
    scene.add(panel);

    const colPose = routePose(z - 8, -(ROAD_HALF + 4.8), 0);
    const pilaster = new THREE.Mesh(pilasterGeo, pilasterMat);
    pilaster.position.set(colPose.x, colPose.y + 1.95, colPose.z);
    pilaster.rotation.y = colPose.heading;
    const finialMat = bayIdx % 3 === 0 ? greenMat : bayIdx % 3 === 1 ? goldMat : redMat;
    const finial = new THREE.Mesh(capGeo, finialMat);
    finial.position.set(colPose.x, colPose.y + 4.12, colPose.z);
    scene.add(pilaster, finial);
    bayIdx += 1;
  }

  // Oceanfront polychrome sculpted Benin heritage totems along the beachside promenade (low-profile so ocean stays wide open!)
  const totemBaseGeo = new THREE.CylinderGeometry(0.36, 0.44, 0.7, 8);
  const totemRingGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.55, 8);
  const totemTopGeo = new THREE.ConeGeometry(0.36, 0.7, 6);
  const totemPalette = [terracottaMat, goldMat, greenMat, redMat];
  for (let z = 2032; z <= 3152; z += 56) {
    if (FUEL_STOPS.some((s) => Math.abs(z - s.z) < 24)) continue;
    if (Math.abs(z - 2885) < 28) continue;
    const pose = routePose(z, ROAD_HALF + 3.55, 0);
    const grp = new THREE.Group();
    const b = new THREE.Mesh(totemBaseGeo, plinthMat);
    b.position.y = 0.35;
    const r1 = new THREE.Mesh(totemRingGeo, totemPalette[(z / 56) % 4 | 0]);
    r1.position.y = 0.98;
    const r2 = new THREE.Mesh(totemRingGeo, totemPalette[((z / 56) + 1) % 4 | 0]);
    r2.position.y = 1.55;
    const top = new THREE.Mesh(totemTopGeo, bronzeMat);
    top.position.y = 2.18;
    grp.add(b, r1, r2, top);
    grp.position.set(pose.x, pose.y - 0.02, pose.z);
    scene.add(grp);
  }

  // Landmark 1: Monument de l'Amazone (Cotonou Esplanade, z = 2348, inland plaza)
  {
    const pose = routePose(2348, -(ROAD_HALF + 10.6), 0);
    const g = new THREE.Group();
    const step1 = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.65, 7.6), plinthMat);
    step1.position.y = 0.32;
    const ped = new THREE.Mesh(new THREE.BoxGeometry(3.4, 3.6, 3.4), pilasterMat);
    ped.position.y = 2.4;
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.88, 4.4, 10), bronzeMat);
    torso.position.y = 6.3;
    const cape = new THREE.Mesh(new THREE.BoxGeometry(1.7, 3.8, 0.45), bronzeMat);
    cape.position.set(-0.25, 6.0, -0.35);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 10), bronzeMat);
    head.position.y = 8.95;
    const spear = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 6.8, 6), goldMat);
    spear.position.set(0.85, 7.6, 0.55);
    spear.rotation.z = -0.18;
    g.add(step1, ped, torso, cape, head, spear);
    g.position.set(pose.x, pose.y - 0.1, pose.z);
    g.rotation.y = pose.heading;
    scene.add(g);
  }

  // Landmark 2: La Porte du Non-Retour (Door of No Return, Ouidah Beach, z = 2885, right on the golden Atlantic beach!)
  {
    const pose = routePose(2885, ROAD_HALF + 9.8, 0);
    const arch = new THREE.Group();
    const deck = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.55, 11.6), plinthMat);
    deck.position.y = 0.25;
    for (const dz of [-3.6, 3.6]) {
      const pylon = new THREE.Mesh(new THREE.BoxGeometry(1.85, 6.8, 1.95), terracottaMat);
      pylon.position.set(0, 3.65, dz);
      pylon.castShadow = true;
      const relief = new THREE.Mesh(new THREE.BoxGeometry(2.02, 2.6, 1.45), bronzeMat);
      relief.position.set(0, 3.2, dz);
      arch.add(pylon, relief);
    }
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(2.15, 1.65, 10.4), terracottaMat);
    lintel.position.set(0, 7.65, 0);
    lintel.castShadow = true;
    const frieze = new THREE.Mesh(new THREE.BoxGeometry(2.28, 0.92, 9.6), bronzeMat);
    frieze.position.set(0, 7.65, 0);
    arch.add(deck, lintel, frieze);
    arch.position.set(pose.x, pose.y - 0.2, pose.z);
    arch.rotation.y = pose.heading;
    scene.add(arch);
  }
}

/**
 * Artisanal West African painted fishing pirogues, beach thatch palapas, and WACA coastal rock groynes
 * along Benin's Route des Pêches and Togo's Hillacondji–Aného–Lomé Atlantic beach road!
 */
function buildCoastalBeachLife(scene: THREE.Scene): void {
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.82 });
  const sailMat = new THREE.MeshStandardMaterial({ color: 0xfefce8, roughness: 0.65, side: THREE.DoubleSide });
  const thatchMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.9 });
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.92 });
  const hullColors = [
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.55 }),
    new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.55 }),
    new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.55 }),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.55 }),
  ];

  const hullGeo = new THREE.BoxGeometry(1.15, 0.52, 5.2);
  const prowGeo = new THREE.ConeGeometry(0.62, 1.35, 4);
  const mastGeo = new THREE.CylinderGeometry(0.045, 0.06, 3.6, 6);
  const sailGeo = new THREE.ConeGeometry(1.35, 2.8, 3);
  const umbrellaPoleGeo = new THREE.CylinderGeometry(0.06, 0.07, 2.5, 6);
  const umbrellaTopGeo = new THREE.ConeGeometry(1.75, 0.85, 8);
  const boulderGeo = new THREE.DodecahedronGeometry(1.05, 0);

  const placePirogue = (z: number, dx: number, idx: number, onWater: boolean): void => {
    const cx = centerX(z);
    const cy = centerY(z);
    const grp = new THREE.Group();
    const hMat = hullColors[idx % hullColors.length];
    const hull = new THREE.Mesh(hullGeo, hMat);
    hull.position.y = 0.26;
    const bow = new THREE.Mesh(prowGeo, woodMat);
    bow.rotation.x = Math.PI / 2;
    bow.position.set(0, 0.34, 3.1);
    const stern = new THREE.Mesh(prowGeo, woodMat);
    stern.rotation.x = -Math.PI / 2;
    stern.position.set(0, 0.34, -3.1);
    grp.add(hull, bow, stern);
    if (onWater || idx % 2 === 0) {
      const mast = new THREE.Mesh(mastGeo, woodMat);
      mast.position.set(0, 2.0, 0.2);
      const sail = new THREE.Mesh(sailGeo, sailMat);
      sail.scale.set(0.25, 1, 1.1);
      sail.position.set(0, 2.35, 0.2);
      grp.add(mast, sail);
    }
    grp.position.set(cx + dx, cy + (onWater ? -0.58 : -0.44), z);
    grp.rotation.y = onWater ? 0.28 * ((idx % 3) - 1) : 1.15;
    scene.add(grp);
  };

  let pIdx = 0;
  const coastalBands: [number, number][] = [
    [2080, 4340],
    [6620, 7200],
    [14120, DAKAR_Z - 40],
  ];
  for (const [b0, b1] of coastalBands) {
    for (let z = b0; z <= b1; z += 92) {
      if (Math.abs(z - HILLA_Z) < 18 || Math.abs(z - 2885) < 24) continue;
      placePirogue(z, 22.5, pIdx, false);
      if (pIdx % 2 === 0) placePirogue(z + 44, 46.0 + (pIdx % 3) * 8, pIdx + 1, true);
      if (pIdx % 2 === 1) {
        const cx = centerX(z + 24);
        const cy = centerY(z + 24);
        const pole = new THREE.Mesh(umbrellaPoleGeo, woodMat);
        pole.position.set(cx + 18.8, cy + 0.92, z + 24);
        const shade = new THREE.Mesh(umbrellaTopGeo, thatchMat);
        shade.position.set(cx + 18.8, cy + 2.22, z + 24);
        scene.add(pole, shade);
      }
      pIdx += 1;
    }
  }

  // WACA stone coastal protection groynes / rock jetties jutting into the Atlantic surf around Grand-Popo, Hillacondji Border, Aného & Lomé!
  const groyneZs = [3065, 3172, 3264, 3385, 3525, 3690, 3935, 4185];
  for (const gz of groyneZs) {
    const cx = centerX(gz);
    const cy = centerY(gz);
    for (let dx = 24; dx <= 52; dx += 2.6) {
      const rock = new THREE.Mesh(boulderGeo, rockMat);
      rock.scale.set(1.35, 0.68, 1.25);
      rock.position.set(cx + dx, cy - 0.36, gz + ((dx * 7) % 3) * 0.35);
      rock.rotation.y = dx * 0.5;
      scene.add(rock);
    }
  }
}

function buildRouteFuel(scene: THREE.Scene, z: number, priceText: string): void {
  const padPose = routePose(z, ROAD_HALF + 4.4, 0);
  const pad = new THREE.Mesh(
    new THREE.BoxGeometry(9.6, 0.55, 19),
    new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.88 }),
  );
  pad.position.set(padPose.x, padPose.y - 0.22, padPose.z);
  pad.rotation.y = padPose.heading;
  pad.receiveShadow = true;
  scene.add(pad);

  const pose = routePose(z, ROAD_HALF + 3.6, 0);
  const canopy = new THREE.Mesh(
    new THREE.BoxGeometry(7.4, 0.34, 14),
    new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.38 }),
  );
  canopy.position.set(pose.x, pose.y + 3.7, pose.z);
  canopy.rotation.y = pose.heading;
  canopy.castShadow = true;
  scene.add(canopy);

  for (const dz of [-5.2, 5.2]) {
    const colPose = routePose(z + dz, ROAD_HALF + 1.8, 0);
    const col = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.14, 3.8, 8),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 }),
    );
    col.position.set(colPose.x, colPose.y + 1.85, colPose.z);
    scene.add(col);
  }

  const pumpPose = routePose(z, ROAD_HALF + 1.8, 0);
  const pump = new THREE.Mesh(
    new THREE.BoxGeometry(0.75, 1.65, 0.48),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 }),
  );
  pump.position.set(pumpPose.x, pumpPose.y + 0.85, pumpPose.z);
  pump.rotation.y = pumpPose.heading;
  scene.add(pump);

  const shopPose = routePose(z, ROAD_HALF + 7.2, 0);
  const shop = new THREE.Mesh(
    new THREE.BoxGeometry(3.8, 3.2, 8.5),
    new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.72 }),
  );
  shop.position.set(shopPose.x, shopPose.y + 1.55, shopPose.z);
  shop.rotation.y = shopPose.heading;
  scene.add(shop);

  placeSign(scene, z - 11, priceText);
}

function makeRouteSignBoard(w: number, h: number, tex: THREE.CanvasTexture): THREE.Group {
  const grp = new THREE.Group();
  const backing = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.08, h + 0.08, 0.05),
    new THREE.MeshStandardMaterial({ color: 0x14233b, roughness: 0.55 }),
  );
  const faceMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5, side: THREE.FrontSide });
  const front = new THREE.Mesh(new THREE.PlaneGeometry(w, h), faceMat);
  front.position.z = -0.028;
  front.rotation.y = Math.PI;
  const back = new THREE.Mesh(new THREE.PlaneGeometry(w, h), faceMat);
  back.position.z = 0.028;
  grp.add(backing, front, back);
  return grp;
}

function buildDakarFinish(scene: THREE.Scene): void {
  const pose = routePose(DAKAR_Z, 0, 0);
  const stone = new THREE.MeshStandardMaterial({ color: 0xe7dcc8, roughness: 0.55 });
  const bronze = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.32, metalness: 0.68 });

  for (const side of [-1, 1]) {
    const pillarPose = routePose(DAKAR_Z, side * (ROAD_HALF + 1.6), 0);
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.6, 7.4, 1.6), stone);
    pillar.position.set(pillarPose.x, pillarPose.y + 3.5, pillarPose.z);
    pillar.rotation.y = pillarPose.heading;
    pillar.castShadow = true;
    scene.add(pillar);
  }
  const beam = new THREE.Mesh(new THREE.BoxGeometry(ROAD_HALF * 2 + 5.2, 1.3, 1.3), bronze);
  beam.position.set(pose.x, pose.y + 6.7, pose.z);
  beam.rotation.y = pose.heading;
  scene.add(beam);

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const g = canvas.getContext('2d')!;
  g.fillStyle = '#14233b';
  g.fillRect(0, 0, 512, 128);
  g.fillStyle = '#fde68a';
  g.font = 'bold 52px sans-serif';
  g.textAlign = 'center';
  g.fillText('DAKAR · SENEGAL', 256, 82);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const banner = makeRouteSignBoard(11.5, 1.55, tex);
  banner.position.set(pose.x, pose.y + 6.7, pose.z - 0.7);
  banner.rotation.y = pose.heading;
  scene.add(banner);
}

function placeSign(scene: THREE.Scene, z: number, text: string): void {
  const pose = routePose(z, ROAD_HALF + 4.2, 0);
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const g = canvas.getContext('2d')!;
  g.fillStyle = '#14233b';
  g.fillRect(0, 0, 512, 128);
  g.fillStyle = '#fde68a';
  g.font = 'bold 44px sans-serif';
  g.textAlign = 'center';
  g.fillText(text, 256, 80);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const board = makeRouteSignBoard(4.8, 1.08, tex);
  board.position.set(pose.x, pose.y + 2.65, pose.z);
  board.rotation.y = pose.heading;
  const post = new THREE.Mesh(
    new THREE.CylinderGeometry(0.07, 0.08, 2.8, 6),
    new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.5, roughness: 0.4 }),
  );
  post.position.set(pose.x, pose.y + 1.25, pose.z);
  scene.add(board, post);
}

function checkpointStripeMat(): THREE.MeshStandardMaterial {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 16;
  const g = c.getContext('2d')!;
  for (let i = 0; i < 8; i++) {
    g.fillStyle = i % 2 ? '#dc2626' : '#f8fafc';
    g.fillRect(i * 8, 0, 8, 16);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45 });
}

function checkpointBooth(scene: THREE.Scene, z: number, label: string, people: Person[]): void {
  const boothNavy = new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.52 });
  const boothGreen = new THREE.MeshStandardMaterial({ color: 0x14532d, roughness: 0.52 });
  const goldRoof = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35 });
  const glassGlow = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    emissive: 0xbae6fd,
    emissiveIntensity: 0.9,
    roughness: 0.15,
  });

  // Left & Right Customs / Immigration Inspection Booths right beside the highway
  for (const side of [-1, 1] as const) {
    const pose = routePose(z + 3, side * (ROAD_HALF + 2.5), 0);
    const booth = new THREE.Mesh(new THREE.BoxGeometry(3.4, 3.3, 4.6), side > 0 ? boothGreen : boothNavy);
    booth.position.set(pose.x, pose.y + 1.65, pose.z);
    booth.rotation.y = pose.heading;
    booth.castShadow = true;
    const roof = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.3, 5.1), goldRoof);
    roof.position.set(pose.x, pose.y + 3.42, pose.z);
    roof.rotation.y = pose.heading;
    const winPose = routePose(z + 3, side * (ROAD_HALF + 0.78), 0);
    const win = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.25), glassGlow);
    win.position.set(winPose.x, winPose.y + 1.75, winPose.z);
    win.rotation.y = winPose.heading + (side > 0 ? -Math.PI / 2 : Math.PI / 2);
    scene.add(booth, roof, win);
  }

  // Overhead Border Plaza Canopy + Two-Sided Named Border & Customs Gantry
  const gate = routePose(z + 4.5, 0, 0);
  for (const side of [-1, 1]) {
    const pPose = routePose(z + 4.5, side * (ROAD_HALF + 1.5), 0);
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.45, 5.4, 0.45), boothNavy);
    pillar.position.set(pPose.x, pPose.y + 2.7, pPose.z);
    pillar.rotation.y = pPose.heading;
    scene.add(pillar);
  }
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(ROAD_HALF * 2 + 4.2, 0.38, 4.8), boothNavy);
  canopy.position.set(gate.x, gate.y + 5.3, gate.z);
  canopy.rotation.y = gate.heading;
  scene.add(canopy);

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const g = canvas.getContext('2d')!;
  g.fillStyle = '#0f172a';
  g.fillRect(0, 0, 512, 128);
  g.fillStyle = '#facc15';
  g.font = 'bold 34px sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(label, 256, 64);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const gantryBoard = makeRouteSignBoard(12.2, 1.32, tex);
  gantryBoard.position.set(gate.x, gate.y + 6.18, gate.z);
  gantryBoard.rotation.y = gate.heading;
  scene.add(gantryBoard);

  // Red-and-white striped overhead / half-lane customs check bar
  const stripeBar = new THREE.Mesh(new THREE.BoxGeometry(ROAD_HALF * 0.95, 0.2, 0.24), checkpointStripeMat());
  const barPose = routePose(z + 5.2, -ROAD_HALF * 0.48, 0);
  stripeBar.position.set(barPose.x, barPose.y + 1.05, barPose.z);
  stripeBar.rotation.y = barPose.heading;
  scene.add(stripeBar);

  // 3 Animated Uniformed 3D Customs & Immigration Officers on duty right at the border line!
  const leadPose = routePose(z + 3.2, -0.35, Math.PI);
  const leadOfficer = makeCustomsOfficer('customs', Math.round(z) % 5);
  leadOfficer.group.position.set(leadPose.x, leadPose.y + 0.02, leadPose.z);
  leadOfficer.group.rotation.y = leadPose.heading;
  scene.add(leadOfficer.group);
  people.push(leadOfficer);

  const leftPose = routePose(z + 2.8, 5.4, Math.PI + 0.25);
  const immigOfficer = makeCustomsOfficer('immigration', (Math.round(z) + 2) % 5);
  immigOfficer.group.position.set(leftPose.x, leftPose.y + 0.02, leftPose.z);
  immigOfficer.group.rotation.y = leftPose.heading;
  scene.add(immigOfficer.group);
  people.push(immigOfficer);

  const rightPose = routePose(z + 3.6, -5.2, Math.PI - 0.25);
  const guardOfficer = makeCustomsOfficer('guard', (Math.round(z) + 4) % 5);
  guardOfficer.group.position.set(rightPose.x, rightPose.y + 0.02, rightPose.z);
  guardOfficer.group.rotation.y = rightPose.heading;
  scene.add(guardOfficer.group);
  people.push(guardOfficer);
}

function tree(
  scene: THREE.Scene,
  x: number,
  y: number,
  z: number,
  trunkMat: THREE.Material,
  leafMat: THREE.Material,
): void {
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 2.5, 7), trunkMat);
  trunk.position.set(x, y + 1.1, z);
  trunk.castShadow = true;
  const crown = new THREE.Mesh(new THREE.SphereGeometry(1.45, 10, 8), leafMat);
  crown.position.set(x, y + 2.8, z);
  crown.castShadow = true;
  scene.add(trunk, crown);
}

function acacia(
  scene: THREE.Scene,
  x: number,
  y: number,
  z: number,
  trunkMat: THREE.Material,
  leafMat: THREE.Material,
): void {
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 3.4, 7), trunkMat);
  trunk.position.set(x, y + 1.5, z);
  const canopy = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 1.7, 0.72, 10), leafMat);
  canopy.position.set(x, y + 3.35, z);
  scene.add(trunk, canopy);
}

function baobab(
  scene: THREE.Scene,
  x: number,
  y: number,
  z: number,
  trunkMat: THREE.Material,
  leafMat: THREE.Material,
): void {
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.9, 4.6, 9), trunkMat);
  trunk.position.set(x, y + 2.1, z);
  const crown = new THREE.Mesh(new THREE.SphereGeometry(2.2, 10, 7), leafMat);
  crown.scale.set(1.25, 0.55, 1.25);
  crown.position.set(x, y + 4.75, z);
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
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.18, 5.2, 7), trunkMat);
  trunk.position.set(x, y + 2.4, z);
  trunk.castShadow = true;
  scene.add(trunk);
  for (let i = 0; i < 6; i++) {
    const frond = new THREE.Mesh(new THREE.ConeGeometry(0.18, 1.75, 4), leafMat);
    frond.position.set(x, y + 5.0, z);
    frond.rotation.z = 1.12;
    frond.rotation.y = (i / 6) * Math.PI * 2;
    frond.geometry.translate(0, 0.75, 0);
    scene.add(frond);
  }
}

/**
 * 3D Pull-Over Fan Bays along all 11 West African countries:
 * Paved pull-off apron, colourful canopy stall, welcome sign, and 4 animated 3D waving fans led by each country's named character!
 */
function buildFanPullOverBays(scene: THREE.Scene, people: Person[]): void {
  const apronMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.85 });
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.55 });
  const tableMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.78 });
  const crowdShirts = [0xf59e0b, 0x10b981, 0x3b82f6, 0xec4899, 0x8b5cf6];

  for (const [idx, stop] of FAN_STOPS.entries()) {
    const bayPose = routePose(stop.z + 6, ROAD_HALF + 4.4, 0);
    const apron = new THREE.Mesh(new THREE.BoxGeometry(7.8, 0.45, 16.5), apronMat);
    apron.position.set(bayPose.x, bayPose.y - 0.19, bayPose.z);
    apron.rotation.y = bayPose.heading;
    apron.receiveShadow = true;
    scene.add(apron);

    const canopyColor = Number.parseInt(stop.shirtHex.replace('#', ''), 16) || 0x16a34a;
    const canopyMat = new THREE.MeshStandardMaterial({ color: canopyColor, roughness: 0.55 });
    const stallPose = routePose(stop.z + 8, ROAD_HALF + 6.4, 0);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(2.6, 1.15, 4), canopyMat);
    roof.position.set(stallPose.x, stallPose.y + 3.05, stallPose.z);
    roof.rotation.y = stallPose.heading + Math.PI / 4;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 2.7, 6), poleMat);
    post.position.set(stallPose.x, stallPose.y + 1.35, stallPose.z);
    const table = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.82, 2.2), tableMat);
    table.position.set(stallPose.x, stallPose.y + 0.42, stallPose.z);
    table.rotation.y = stallPose.heading;
    scene.add(roof, post, table);

    // Lead named host character + 3 cheering waving friends facing oncoming Chidima!
    for (let k = 0; k < 4; k++) {
      const pPose = routePose(stop.z + 2 + k * 2.6, ROAD_HALF + 3.6 + (k % 2) * 1.1, Math.PI - 0.35);
      const hex = k === 0 ? canopyColor : crowdShirts[(idx + k) % crowdShirts.length];
      const fanPerson = makePerson(hex, k % 2 === 0, idx * 4 + k, {
        showWaveTag: k === 0,
        holdingCamera: k === 2,
      });
      fanPerson.group.position.set(pPose.x, pPose.y + 0.04, pPose.z);
      fanPerson.group.rotation.y = pPose.heading;
      scene.add(fanPerson.group);
      people.push(fanPerson);
    }
  }
}

/** Waving townsfolk greeting Chidima at every West African town along the route! */
function buildTownWavingCrowds(
  scene: THREE.Scene,
  towns: { z: number; name: string; oceanOpen?: boolean }[],
  people: Person[],
): void {
  const shirts = [0xe11d48, 0x0284c7, 0x16a34a, 0xf59e0b, 0x9333ea, 0xea580c];
  for (const [ti, town] of towns.entries()) {
    for (let k = 0; k < 3; k++) {
      const side: -1 | 1 = town.oceanOpen ? (k === 1 ? 1 : -1) : k % 2 === 0 ? 1 : -1;
      const z = town.z - 18 + k * 18;
      const pose = routePose(z, side * (ROAD_HALF + 3.1), Math.PI + (side > 0 ? -0.35 : 0.35));
      const p = makePerson(shirts[(ti * 3 + k) % shirts.length], (ti + k) % 2 === 0, ti * 3 + k, {
        showWaveTag: k === 1,
      });
      p.group.position.set(pose.x, pose.y + 0.03, pose.z);
      p.group.rotation.y = pose.heading;
      scene.add(p.group);
      people.push(p);
    }
  }
}

function makeTiebeleTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const g = c.getContext('2d')!;
  g.fillStyle = '#9a3412';
  g.fillRect(0, 0, 256, 128);
  for (let x = 0; x < 256; x += 32) {
    g.fillStyle = '#1c1917';
    g.fillRect(x, 12, 32, 18);
    g.fillRect(x, 96, 32, 18);
    g.strokeStyle = '#fafaf9';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(x, 32);
    g.lineTo(x + 16, 64);
    g.lineTo(x + 32, 32);
    g.moveTo(x, 94);
    g.lineTo(x + 16, 64);
    g.lineTo(x + 32, 94);
    g.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Authentic Burkina Faso 3D Landmarks:
 * 1. Grand Mosque of Bobo-Dioulasso (Sudano-Sahelian earthen minarets with wooden toron beams, `z = 4820`)
 * 2. Monument aux Héros Nationaux / Monument des Martyrs in Ouagadougou (`z = 5090`)
 * 3. Place des Cinéastes (FESPACO African Cinema stacked reels monument, `z = 5285`)
 * 4. Royal Court of Tiébélé painted Kassena geometric fresco compounds (`z = 5560`)
 */
function buildBurkinaLandmarks(scene: THREE.Scene): void {
  const adobeMat = new THREE.MeshStandardMaterial({ color: 0xc27849, roughness: 0.92 });
  const timberMat = new THREE.MeshStandardMaterial({ color: 0x3f2312, roughness: 0.88 });
  const lateriteMat = new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.85 });
  const creamStone = new THREE.MeshStandardMaterial({ color: 0xf1e9da, roughness: 0.58 });
  const bronzeMat = new THREE.MeshStandardMaterial({ color: 0xb45309, metalness: 0.68, roughness: 0.32 });
  const silverMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.78, roughness: 0.25 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.5, roughness: 0.4 });

  // 1. Grand Mosque of Bobo-Dioulasso (z = 4820, inland left/right)
  {
    const pose = routePose(4820, -(ROAD_HALF + 13.5), 0);
    const grp = new THREE.Group();
    const hall = new THREE.Mesh(new THREE.BoxGeometry(11.5, 4.8, 15.0), adobeMat);
    hall.position.y = 2.4;
    grp.add(hall);
    for (const dz of [-5.2, 0, 5.2]) {
      const h = dz === 0 ? 10.6 : 8.8;
      const minaret = new THREE.Mesh(new THREE.ConeGeometry(2.1, h, 8), adobeMat);
      minaret.position.set(3.2, h * 0.5, dz);
      grp.add(minaret);
      // Protruding wooden toron scaffolding beams
      for (let ty = 2.2; ty < h - 1.2; ty += 1.6) {
        for (let a = 0; a < 6; a++) {
          const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.5, 5), timberMat);
          beam.rotation.z = Math.PI / 2;
          beam.rotation.y = (a / 6) * Math.PI * 2;
          beam.position.set(3.2 + Math.cos(beam.rotation.y) * 1.35, ty, dz + Math.sin(beam.rotation.y) * 1.35);
          grp.add(beam);
        }
      }
    }
    grp.position.set(pose.x, pose.y - 0.1, pose.z);
    grp.rotation.y = pose.heading;
    scene.add(grp);
  }

  // 2. Monument aux Héros Nationaux / Monument des Martyrs, Ouaga 2000 (z = 5090, inspired by Pierre Goudiaby Atepa's 55m calabash-flame monument)
  {
    const pose = routePose(5090, -(ROAD_HALF + 16.5), 0);
    const grp = new THREE.Group();
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(7.8, 9.2, 1.2, 16), lateriteMat);
    plinth.position.y = 0.6;
    const baseCalabash = new THREE.Mesh(
      new THREE.SphereGeometry(4.4, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5),
      creamStone,
    );
    baseCalabash.scale.set(1.25, 0.55, 1.25);
    baseCalabash.position.y = 1.25;
    grp.add(plinth, baseCalabash);

    // Four inward-sweeping curved pillars representing Independence, Republic, Revolution & Democracy
    for (const [sx, sz] of [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ]) {
      const lowerLeg = new THREE.Mesh(new THREE.BoxGeometry(0.95, 9.6, 0.95), creamStone);
      lowerLeg.position.set(sx * 2.35, 5.4, sz * 2.35);
      lowerLeg.rotation.z = sx * 0.14;
      lowerLeg.rotation.x = -sz * 0.14;
      const upperLeg = new THREE.Mesh(new THREE.BoxGeometry(0.75, 7.6, 0.75), creamStone);
      upperLeg.position.set(sx * 1.15, 13.2, sz * 1.15);
      upperLeg.rotation.z = sx * 0.08;
      upperLeg.rotation.x = -sz * 0.08;
      grp.add(lowerLeg, upperLeg);
    }

    // Mid-height Unity Museum Ring + elevated Bronze Peace Calabash & flame tip
    const midRing = new THREE.Mesh(new THREE.TorusGeometry(2.65, 0.58, 10, 24), bronzeMat);
    midRing.rotation.x = Math.PI / 2;
    midRing.position.y = 9.8;
    const museumDrum = new THREE.Mesh(new THREE.CylinderGeometry(2.45, 2.25, 1.35, 16), creamStone);
    museumDrum.position.y = 9.8;
    const peaceCalabash = new THREE.Mesh(
      new THREE.SphereGeometry(2.2, 14, 10, 0, Math.PI * 2, Math.PI * 0.48, Math.PI * 0.52),
      bronzeMat,
    );
    peaceCalabash.scale.set(1.18, 0.85, 1.18);
    peaceCalabash.position.y = 16.4;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.42, 3.8, 8), creamStone);
    tip.position.y = 18.8;
    grp.add(midRing, museumDrum, peaceCalabash, tip);
    grp.position.set(pose.x, pose.y - 0.1, pose.z);
    grp.rotation.y = pose.heading;
    scene.add(grp);
  }

  // 3. Place des Cinéastes (FESPACO Stacked Cinema Reels & Lens Tower, z = 5285)
  {
    const pose = routePose(5285, ROAD_HALF + 10.2, 0);
    const grp = new THREE.Group();
    const base = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 4.2, 0.9, 16), darkMetal);
    base.position.y = 0.45;
    grp.add(base);
    for (let k = 0; k < 5; k++) {
      const r = 2.1 - k * 0.24;
      const reel = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.52, 16), k % 2 === 0 ? silverMat : bronzeMat);
      reel.position.set((k % 2 === 0 ? 0.18 : -0.18), 1.35 + k * 1.15, 0);
      reel.rotation.z = (k % 2 === 0 ? 0.08 : -0.08);
      const core = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.62, r * 0.62, 0.65, 12), darkMetal);
      core.position.set(0, 1.92 + k * 1.15, 0);
      grp.add(reel, core);
    }
    grp.position.set(pose.x, pose.y - 0.05, pose.z);
    grp.rotation.y = pose.heading;
    scene.add(grp);
  }

  // 4. Royal Court of Tiébélé (UNESCO Painted Kassena Geometric Fresco Compounds, z = 5560)
  {
    const tiebeleMat = new THREE.MeshStandardMaterial({ map: makeTiebeleTexture(), roughness: 0.88 });
    const pose = routePose(5560, -(ROAD_HALF + 12.2), 0);
    const grp = new THREE.Group();
    for (const [dx, dz, rad] of [
      [-1.5, -5.0, 2.8],
      [1.8, 0, 3.2],
      [-1.2, 5.4, 2.7],
    ] as const) {
      const hut = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.92, rad, 3.1, 16), tiebeleMat);
      hut.position.set(dx, 1.55, dz);
      const parapet = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.96, rad * 0.96, 0.35, 16), lateriteMat);
      parapet.position.set(dx, 3.22, dz);
      grp.add(hut, parapet);
    }
    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.45, 2.1, 11.5), tiebeleMat);
    wall.position.set(2.4, 1.05, 0);
    grp.add(wall);
    grp.position.set(pose.x, pose.y - 0.1, pose.z);
    grp.rotation.y = pose.heading;
    scene.add(grp);
  }
}

/**
 * Authentic Monrovia, Liberia 3D Landmarks + Drive-In Beach RV Camp for Fan Meet & Greet (`z = 10040`):
 * 1. Providence Island (*Dozoa*) with Peace Tree & Palaver Hut (`z = 9675`)
 * 2. Centennial Pavilion on Broad Street with J.J. Roberts Statue (`z = 9790`)
 * 3. Ducor Palace Hotel perched atop Ducor Hill (`z = 9920`)
 * 4. Monrovia Beach RV Camp (`z = 10014..10068`) — pull-aside apron, 3 RVs/campervans, festoon string lights, banner arch & 10 waving fans with phones!
 * 5. Hotel Africa 7-storey coastal ruin (`z = 10355`)
 */
function buildMonroviaLandmarksAndRvCamp(scene: THREE.Scene, people: Person[]): void {
  const whiteStone = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.52 });
  const redRoof = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.58 });
  const blueTrim = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.5 });
  const bronzeMat = new THREE.MeshStandardMaterial({ color: 0xb45309, metalness: 0.68, roughness: 0.32 });
  const silverTreeMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.75, roughness: 0.28 });
  const hillGreen = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.88 });
  const concreteRuin = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.85 });
  const darkVoid = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.9 });

  // 1. Providence Island (z = 9675) — Mesurado River lagoon + Conical Palaver Hut + Metallic Peace Tree
  {
    const pose = routePose(9675, -(ROAD_HALF + 14.8), 0);
    const grp = new THREE.Group();
    const water = new THREE.Mesh(
      new THREE.CylinderGeometry(11.5, 11.5, 0.18, 20),
      new THREE.MeshStandardMaterial({ color: 0x0e7490, roughness: 0.18, metalness: 0.25 }),
    );
    water.position.y = 0.02;
    const island = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 8.4, 0.9, 16), hillGreen);
    island.position.y = 0.45;
    // Conical Palaver Hut
    const hutCols = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.1, 2.2, 8), whiteStone);
    hutCols.position.set(-2.2, 1.9, -1.6);
    const hutRoof = new THREE.Mesh(
      new THREE.ConeGeometry(2.9, 2.1, 10),
      new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.88 }),
    );
    hutRoof.position.set(-2.2, 3.85, -1.6);
    // Symbolic Metallic Peace Tree
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.46, 4.2, 8), silverTreeMat);
    trunk.position.set(2.1, 2.8, 1.5);
    const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(1.95, 1), silverTreeMat);
    crown.scale.set(1.25, 0.72, 1.25);
    crown.position.set(2.1, 5.2, 1.5);
    grp.add(water, island, hutCols, hutRoof, trunk, crown);
    grp.position.set(pose.x, pose.y - 0.18, pose.z);
    grp.rotation.y = pose.heading;
    scene.add(grp);
  }

  // 2. Centennial Pavilion on Broad Street (z = 9790) — 6-column neoclassical inauguration hall + J.J. Roberts statue
  {
    const pose = routePose(9790, -(ROAD_HALF + 12.6), 0);
    const grp = new THREE.Group();
    const steps = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.85, 16.4), whiteStone);
    steps.position.y = 0.42;
    const hall = new THREE.Mesh(new THREE.BoxGeometry(6.8, 6.2, 14.2), whiteStone);
    hall.position.set(-0.8, 3.9, 0);
    // 6 tall classical front columns facing the highway (+X)
    for (let i = 0; i < 6; i++) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 6.1, 10), whiteStone);
      col.position.set(3.1, 3.85, -5.8 + i * 2.32);
      grp.add(col);
    }
    const pediment = new THREE.Mesh(new THREE.ConeGeometry(8.2, 2.2, 4), redRoof);
    pediment.rotation.y = Math.PI / 4;
    pediment.scale.set(0.65, 1, 1.35);
    pediment.position.set(-0.2, 8.05, 0);
    const starCrest = new THREE.Mesh(new THREE.BoxGeometry(0.35, 1.1, 3.4), blueTrim);
    starCrest.position.set(3.25, 7.1, 0);
    // Forecourt monument statue
    const statPed = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.8, 1.2), whiteStone);
    statPed.position.set(4.6, 1.6, 0);
    const statFig = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 2.1, 8), bronzeMat);
    statFig.position.set(4.6, 3.5, 0);
    grp.add(steps, hall, pediment, starCrest, statPed, statFig);
    grp.position.set(pose.x, pose.y - 0.1, pose.z);
    grp.rotation.y = pose.heading;
    scene.add(grp);
  }

  // 3. Ducor Palace Hotel atop Ducor Hill (z = 9920)
  {
    const pose = routePose(9920, -(ROAD_HALF + 18.2), 0);
    const grp = new THREE.Group();
    const hill = new THREE.Mesh(new THREE.ConeGeometry(13.5, 6.4, 14), hillGreen);
    hill.position.y = 3.1;
    const core = new THREE.Mesh(new THREE.BoxGeometry(5.2, 12.6, 13.4), concreteRuin);
    core.position.y = 11.4;
    grp.add(hill, core);
    for (let fl = 0; fl < 7; fl++) {
      const slab = new THREE.Mesh(new THREE.BoxGeometry(6.1, 0.28, 14.2), whiteStone);
      slab.position.set(0, 6.2 + fl * 1.68, 0);
      const shade = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.95, 13.6), darkVoid);
      shade.position.set(0, 6.8 + fl * 1.68, 0);
      grp.add(slab, shade);
    }
    const rotunda = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 1.6, 14), whiteStone);
    rotunda.position.y = 18.5;
    grp.add(rotunda);
    grp.position.set(pose.x, pose.y - 0.2, pose.z);
    grp.rotation.y = pose.heading;
    scene.add(grp);
  }

  // 4. Monrovia Beach RV Camp — Pull-Aside Fan Meet & Greet & Photo Shoot Plaza (z = 10014..10068, ocean side +X!)
  {
    const campGround = new THREE.MeshStandardMaterial({ color: 0xd6c7b2, roughness: 0.88 });
    const rvWhite = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35, metalness: 0.12 });
    const rvTeal = new THREE.MeshStandardMaterial({ color: 0x0d9488, roughness: 0.42 });
    const rvSand = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.48 });
    const rvSilver = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.22, metalness: 0.78 });
    const warmGlow = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.5,
      roughness: 0.2,
    });

    // Wide flush pull-aside RV Camp apron connected directly to outbound highway lane (`x = +8.6 .. +23.5`)
    const padPose = routePose(10042, ROAD_HALF + 7.4, 0);
    const pad = new THREE.Mesh(new THREE.BoxGeometry(15.6, 0.52, 56), campGround);
    pad.position.set(padPose.x, padPose.y - 0.24, padPose.z);
    pad.rotation.y = padPose.heading;
    pad.receiveShadow = true;
    scene.add(pad);

    // Entry Welcome Banner Arch at z = 10017 so driver sees where to pull in!
    const archCenter = routePose(10017, ROAD_HALF + 4.4, 0);
    const woodPole = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 });
    for (const dLat of [-3.4, 3.4]) {
      const p = routePose(10017, ROAD_HALF + 4.4 + dLat, 0);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 4.8, 8), woodPole);
      post.position.set(p.x, p.y + 2.4, p.z);
      scene.add(post);
    }
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 128;
    const g = c.getContext('2d')!;
    g.fillStyle = '#0f172a';
    g.fillRect(0, 0, 512, 128);
    g.strokeStyle = '#facc15';
    g.lineWidth = 6;
    g.strokeRect(4, 4, 504, 120);
    g.fillStyle = '#fde047';
    g.font = '900 32px sans-serif';
    g.textAlign = 'center';
    g.fillText('⛺ MONROVIA RV CAMP', 256, 52);
    g.fillStyle = '#7dd3fc';
    g.font = '800 24px sans-serif';
    g.fillText('PULL IN · FAN PHOTOS & MEET-UP 📸', 256, 94);
    const archTex = new THREE.CanvasTexture(c);
    archTex.colorSpace = THREE.SRGBColorSpace;
    const archSign = makeRouteSignBoard(7.4, 1.42, archTex);
    archSign.position.set(archCenter.x, archCenter.y + 4.55, archCenter.z);
    archSign.rotation.y = archCenter.heading;
    scene.add(archSign);

    // RV #1: Classic Class-C Motorhome with cab-over bunk & striped awning (z = 10029, lat = ROAD_HALF + 10.6)
    {
      const rvP = routePose(10029, ROAD_HALF + 10.6, -0.25);
      const rv = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(2.55, 2.75, 7.4), rvWhite);
      body.position.y = 1.65;
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.45, 7.44), rvTeal);
      stripe.position.y = 1.35;
      const bunk = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.85, 2.1), rvWhite);
      bunk.position.set(0, 2.75, 3.6);
      const cab = new THREE.Mesh(new THREE.BoxGeometry(2.35, 1.55, 1.8), rvWhite);
      cab.position.set(0, 1.15, 4.1);
      const win = new THREE.Mesh(new THREE.BoxGeometry(2.62, 0.72, 3.8), warmGlow);
      win.position.set(0, 1.95, -0.4);
      const awning = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.08, 4.8), rvTeal);
      awning.position.set(-2.1, 2.75, -0.2);
      awning.rotation.z = 0.14;
      rv.add(body, stripe, bunk, cab, win, awning);
      rv.position.set(rvP.x, rvP.y, rvP.z);
      rv.rotation.y = rvP.heading;
      scene.add(rv);
    }

    // RV #2: Expedition 4x4 Overland Camper with Pop-Up Rooftop Tent (z = 10046, lat = ROAD_HALF + 11.4)
    {
      const rvP = routePose(10046, ROAD_HALF + 11.4, -Math.PI * 0.5);
      const rv = new THREE.Group();
      const truck = new THREE.Mesh(new THREE.BoxGeometry(2.3, 2.2, 6.2), rvSand);
      truck.position.y = 1.38;
      const tent = new THREE.Mesh(new THREE.ConeGeometry(1.65, 1.45, 4), rvTeal);
      tent.rotation.y = Math.PI / 4;
      tent.position.set(0, 3.15, -0.6);
      const glowWin = new THREE.Mesh(new THREE.BoxGeometry(2.36, 0.62, 2.8), warmGlow);
      glowWin.position.set(0, 1.68, -0.8);
      rv.add(truck, tent, glowWin);
      rv.position.set(rvP.x, rvP.y, rvP.z);
      rv.rotation.y = rvP.heading;
      scene.add(rv);
    }

    // RV #3: Polished Silver Airstream-style Rounded Travel Trailer (z = 10059, lat = ROAD_HALF + 10.2)
    {
      const rvP = routePose(10059, ROAD_HALF + 10.2, -2.6);
      const trailer = new THREE.Group();
      const shell = new THREE.Mesh(new THREE.CylinderGeometry(1.28, 1.28, 5.8, 14), rvSilver);
      shell.rotation.x = Math.PI / 2;
      shell.position.y = 1.55;
      const capF = new THREE.Mesh(new THREE.SphereGeometry(1.28, 12, 10), rvSilver);
      capF.position.set(0, 1.55, 2.9);
      const capB = capF.clone();
      capB.position.z = -2.9;
      const doorGlow = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.45, 0.78), warmGlow);
      doorGlow.position.set(-1.24, 1.42, 0.5);
      trailer.add(shell, capF, capB, doorGlow);
      trailer.position.set(rvP.x, rvP.y, rvP.z);
      trailer.rotation.y = rvP.heading;
      scene.add(trailer);
    }

    // Festoon string-light poles + glowing warm bulbs + campfire ring
    for (let lz = 10022; lz <= 10062; lz += 10) {
      const lp = routePose(lz, ROAD_HALF + 8.2, 0);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 3.8, 6), woodPole);
      pole.position.set(lp.x, lp.y + 1.9, lp.z);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), warmGlow);
      bulb.position.set(lp.x, lp.y + 3.82, lp.z);
      scene.add(pole, bulb);
    }
    const firePose = routePose(10042, ROAD_HALF + 8.5, 0);
    const fireGlow = new THREE.Mesh(
      new THREE.ConeGeometry(0.55, 0.95, 7),
      new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xff4710, emissiveIntensity: 2.2 }),
    );
    fireGlow.position.set(firePose.x, firePose.y + 0.48, firePose.z);
    scene.add(fireGlow);

    // 10 Cheering, Waving Liberian Fans with Cameras & Phones around Chidima's RV Camp photo spot (`z = 10042, lat = +12.6`)!
    const fanColors = [0xdc2626, 0x1d4ed8, 0xfacc15, 0x16a34a, 0xec4899, 0xf97316];
    for (let i = 0; i < 10; i++) {
      const ang = -1.15 + (i / 9) * 2.3;
      const fanS = 10042 + Math.sin(ang) * 7.2;
      const fanLat = ROAD_HALF + 6.4 + Math.cos(ang) * 2.4;
      const fp = routePose(fanS, fanLat, Math.PI - ang * 0.6);
      const fanP = makePerson(fanColors[i % fanColors.length], i % 2 === 0, 60 + i, {
        showWaveTag: i === 2 || i === 7,
        holdingCamera: i % 2 === 1,
      });
      fanP.group.position.set(fp.x, fp.y + 0.03, fp.z);
      fanP.group.rotation.y = fp.heading;
      scene.add(fanP.group);
      people.push(fanP);
    }
  }

  // 5. Hotel Africa 7-Storey Coastal Ruin above the Atlantic (z = 10355, right at 'trig-hotel'!)
  {
    const pose = routePose(10355, ROAD_HALF + 10.8, 0);
    const ruin = new THREE.Group();
    const shell = new THREE.Mesh(new THREE.BoxGeometry(6.5, 13.8, 16.5), concreteRuin);
    shell.position.y = 6.9;
    ruin.add(shell);
    for (let f = 0; f < 7; f++) {
      const ledge = new THREE.Mesh(new THREE.BoxGeometry(7.1, 0.26, 17.0), whiteStone);
      ledge.position.y = 1.8 + f * 1.82;
      const opening = new THREE.Mesh(new THREE.BoxGeometry(6.7, 0.9, 15.8), darkVoid);
      opening.position.y = 2.45 + f * 1.82;
      ruin.add(ledge, opening);
    }
    ruin.position.set(pose.x, pose.y - 0.15, pose.z);
    ruin.rotation.y = pose.heading;
    scene.add(ruin);
  }
}

/**
 * Authentic Dakar, Senegal 3D Landmarks along the Atlantic Corniche (`z = 14375..14665`):
 * 1. Phare des Mamelles (1864 Mamelles Lighthouse atop volcanic coastal hill, `z = 14375`)
 * 2. Monument de la Renaissance Africaine (Tallest statue in Africa — bronze family atop Mamelles hill, `z = 14485`)
 * 3. Mosquée de la Divinité on the Atlantic Corniche shoreline (`z = 14565`)
 * 4. Place de la Nation Independence Obelisk (`MCMLX`, `z = 14665`)
 */
function buildDakarLandmarks(scene: THREE.Scene): void {
  const hillGreen = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.86 });
  const whiteWall = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.48 });
  const redBand = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.48 });
  const emeraldDome = new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.36, metalness: 0.25 });
  const bronzeStatue = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.3, metalness: 0.74 });
  const goldStar = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xd97706,
    emissiveIntensity: 0.5,
    metalness: 0.65,
    roughness: 0.25,
  });
  const beaconGlow = new THREE.MeshStandardMaterial({
    color: 0xfef9c3,
    emissive: 0xfde047,
    emissiveIntensity: 2.4,
    roughness: 0.1,
  });

  // 1. Phare des Mamelles (z = 14375, perched atop first Mamelles hill)
  {
    const pose = routePose(14375, -(ROAD_HALF + 17.5), 0);
    const grp = new THREE.Group();
    const hill = new THREE.Mesh(new THREE.ConeGeometry(13.0, 6.8, 16), hillGreen);
    hill.position.y = 3.3;
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.65, 8.6, 14), whiteWall);
    tower.position.y = 10.4;
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(1.38, 1.38, 1.1, 14), redBand);
    collar.position.y = 14.3;
    const lantern = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 1.4, 12), beaconGlow);
    lantern.position.y = 15.5;
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1.12, 12, 10), redBand);
    dome.position.y = 16.3;
    grp.add(hill, tower, collar, lantern, dome);
    grp.position.set(pose.x, pose.y - 0.2, pose.z);
    grp.rotation.y = pose.heading;
    scene.add(grp);
  }

  // 2. Monument de la Renaissance Africaine (z = 14485, colossal bronze trio atop second Mamelles peak!)
  {
    const pose = routePose(14485, -(ROAD_HALF + 18.5), 0);
    const grp = new THREE.Group();
    const hill = new THREE.Mesh(new THREE.ConeGeometry(14.8, 7.2, 16), hillGreen);
    hill.position.y = 3.5;
    // Grand ceremonial staircase cascading toward the Corniche (+X)
    const stairs = new THREE.Mesh(new THREE.BoxGeometry(10.5, 1.2, 4.8), whiteWall);
    stairs.position.set(6.2, 2.8, 0);
    stairs.rotation.z = -0.45;
    const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.8, 2.2, 12), whiteWall);
    pedestal.position.y = 7.6;
    // Man, Woman & Child pointing toward the Atlantic Ocean (+X / +Z)
    const man = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.35, 8.8, 10), bronzeStatue);
    man.position.set(0.2, 12.8, 0.3);
    man.rotation.z = -0.14;
    const manHead = new THREE.Mesh(new THREE.SphereGeometry(0.78, 10, 10), bronzeStatue);
    manHead.position.set(0.75, 17.5, 0.35);
    const pointingArm = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 4.6, 8), bronzeStatue);
    pointingArm.position.set(2.3, 16.8, 0.8);
    pointingArm.rotation.z = -1.08;
    const woman = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 1.15, 7.6, 10), bronzeStatue);
    woman.position.set(-0.85, 12.1, -0.65);
    const womanHead = new THREE.Mesh(new THREE.SphereGeometry(0.68, 10, 10), bronzeStatue);
    womanHead.position.set(-0.85, 16.2, -0.65);
    const child = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.48, 2.8, 8), bronzeStatue);
    child.position.set(-0.2, 16.9, 0.95);
    child.rotation.z = -0.35;
    grp.add(hill, stairs, pedestal, man, manHead, pointingArm, woman, womanHead, child);
    grp.position.set(pose.x, pose.y - 0.2, pose.z);
    grp.rotation.y = pose.heading;
    scene.add(grp);
  }

  // 3. Mosquée de la Divinité on the Atlantic Corniche water's edge (z = 14565, ocean side +X)
  {
    const pose = routePose(14565, ROAD_HALF + 10.6, 0);
    const grp = new THREE.Group();
    const sanctuary = new THREE.Mesh(new THREE.BoxGeometry(6.8, 5.2, 9.4), whiteWall);
    sanctuary.position.y = 2.6;
    const centerDome = new THREE.Mesh(new THREE.SphereGeometry(2.2, 14, 12), emeraldDome);
    centerDome.position.y = 5.6;
    for (const dz of [-4.2, 4.2]) {
      const min = new THREE.Mesh(new THREE.BoxGeometry(1.5, 10.4, 1.5), whiteWall);
      min.position.set(-1.8, 5.2, dz);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(1.15, 2.2, 4), emeraldDome);
      cap.rotation.y = Math.PI / 4;
      cap.position.set(-1.8, 11.4, dz);
      grp.add(min, cap);
    }
    grp.add(sanctuary, centerDome);
    grp.position.set(pose.x, pose.y - 0.18, pose.z);
    grp.rotation.y = pose.heading;
    scene.add(grp);
  }

  // 4. Place de la Nation Independence Obelisk (MCMLX, z = 14665)
  {
    const pose = routePose(14665, -(ROAD_HALF + 11.4), 0);
    const grp = new THREE.Group();
    const base = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.4, 5.6), whiteWall);
    base.position.y = 0.7;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 1.25, 13.2, 4), whiteWall);
    shaft.rotation.y = Math.PI / 4;
    shaft.position.y = 7.9;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.96, 1.8, 4), goldStar);
    tip.rotation.y = Math.PI / 4;
    tip.position.y = 15.4;
    grp.add(base, shaft, tip);
    grp.position.set(pose.x, pose.y - 0.08, pose.z);
    grp.rotation.y = pose.heading;
    scene.add(grp);
  }
}
