import * as THREE from 'three';
import { DAKAR_Z } from '../trip/legs';
import { LANES } from './roads';
import { routePose } from './route';

export const BOOST_DURATION_SEC = 5;
export const BOOST_SPEED_MULT = 1.48;
export const BOOST_ACCEL_MULT = 2.0;
export const BOOST_VOICE_COOLDOWN_SEC = 8;

export const UJU_BOOST_LINES = [
  "Woooohoooo! Let's go!",
  'Yeah! More speed!',
  'Chidima, faster!',
  'That was amazing!',
] as const;

export interface TurboBoostState {
  active: boolean;
  remaining: number;
  pickups: number;
  lastLineIndex: number;
  voiceCooldown: number;
}

export interface TurboBoostStepResult {
  active: boolean;
  remaining: number;
  justExpired: boolean;
}

export interface BoostCollectible {
  id: number;
  z: number;
  lat: number;
  worldX: number;
  worldY: number;
  worldZ: number;
  collected: boolean;
  popT: number;
  mesh: THREE.Group;
  rings: THREE.Mesh[];
  flames: THREE.Mesh[];
  halo: THREE.Sprite;
}

export function createTurboBoostState(): TurboBoostState {
  return {
    active: false,
    remaining: 0,
    pickups: 0,
    lastLineIndex: -1,
    voiceCooldown: 0,
  };
}

/**
 * Activates (or refreshes to 5.0s) a turbo boost pickup without stacking speed multipliers.
 */
export function activateTurboBoost(state: TurboBoostState): { wasAlreadyActive: boolean } {
  const wasAlreadyActive = state.active && state.remaining > 0;
  state.active = true;
  state.remaining = BOOST_DURATION_SEC;
  state.pickups += 1;
  return { wasAlreadyActive };
}

/**
 * Advances the active boost timer & voice cooldown cleanly; reports exact expiration frame.
 */
export function stepTurboBoost(state: TurboBoostState, dt: number): TurboBoostStepResult {
  const safeDt = Math.max(0, dt);
  if (state.voiceCooldown > 0) {
    state.voiceCooldown = Math.max(0, state.voiceCooldown - safeDt);
  }
  if (!state.active || state.remaining <= 0) {
    state.active = false;
    state.remaining = 0;
    return { active: false, remaining: 0, justExpired: false };
  }
  state.remaining = Math.max(0, state.remaining - safeDt);
  if (state.remaining <= 0) {
    state.remaining = 0;
    state.active = false;
    return { active: false, remaining: 0, justExpired: true };
  }
  return { active: true, remaining: state.remaining, justExpired: false };
}

/**
 * Resolves single non-stacking speed and acceleration multipliers during boost or manual turbo toggle.
 */
export function computeBoostMultipliers(
  boost: TurboBoostState,
  manualTurbo: boolean,
  preview: boolean,
): { speedMult: number; accelMult: number } {
  if (preview) return { speedMult: 1, accelMult: 1 };
  if (boost.active && boost.remaining > 0) {
    return { speedMult: BOOST_SPEED_MULT, accelMult: BOOST_ACCEL_MULT };
  }
  if (manualTurbo) {
    return { speedMult: 1.36, accelMult: 1.35 };
  }
  return { speedMult: 1, accelMult: 1 };
}

/**
 * Picks a non-repeating excited voice line for Uju, honoring dialogue priority and cooldown.
 */
export function tryPickUjuBoostLine(
  state: TurboBoostState,
  dialogueBusy: boolean,
): string | null {
  if (dialogueBusy || state.voiceCooldown > 0) return null;
  const nextIdx = (state.lastLineIndex + 1) % UJU_BOOST_LINES.length;
  state.lastLineIndex = nextIdx;
  state.voiceCooldown = BOOST_VOICE_COOLDOWN_SEC;
  return UJU_BOOST_LINES[nextIdx];
}

function makeTurboBadgeTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 160;
  c.height = 160;
  const g = c.getContext('2d')!;

  const grad = g.createRadialGradient(80, 74, 10, 80, 80, 76);
  grad.addColorStop(0, '#fef9c3');
  grad.addColorStop(0.32, '#38bdf8');
  grad.addColorStop(0.7, '#1d4ed8');
  grad.addColorStop(1, '#0a1526');
  g.fillStyle = grad;
  g.beginPath();
  g.arc(80, 80, 76, 0, Math.PI * 2);
  g.fill();

  g.strokeStyle = '#fb923c';
  g.lineWidth = 8;
  g.beginPath();
  g.arc(80, 80, 68, 0, Math.PI * 2);
  g.stroke();

  g.strokeStyle = '#7dd3fc';
  g.lineWidth = 3;
  g.beginPath();
  g.arc(80, 80, 58, 0, Math.PI * 2);
  g.stroke();

  // Supersonic dual blue energy streaks behind lightning bolt
  g.strokeStyle = '#bae6fd';
  g.lineWidth = 5;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(28, 62);
  g.lineTo(54, 62);
  g.moveTo(24, 80);
  g.lineTo(48, 80);
  g.moveTo(28, 98);
  g.lineTo(54, 98);
  g.stroke();

  // Bright yellow/orange turbo bolt emblem
  g.fillStyle = '#fde047';
  g.strokeStyle = '#ea580c';
  g.lineWidth = 4;
  g.beginPath();
  g.moveTo(92, 26);
  g.lineTo(54, 84);
  g.lineTo(78, 84);
  g.lineTo(66, 134);
  g.lineTo(114, 70);
  g.lineTo(86, 70);
  g.closePath();
  g.fill();
  g.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeGlowSpriteTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(64, 64, 4, 64, 64, 62);
  grad.addColorStop(0, 'rgba(254, 240, 138, 0.95)');
  grad.addColorStop(0.28, 'rgba(251, 146, 60, 0.72)');
  grad.addColorStop(0.62, 'rgba(56, 189, 248, 0.42)');
  grad.addColorStop(1, 'rgba(14, 165, 233, 0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

interface SharedBoosterAssets {
  coreGeo: THREE.BufferGeometry;
  medallionMat: THREE.MeshStandardMaterial;
  orangeFlameMat: THREE.MeshBasicMaterial;
  yellowFlameMat: THREE.MeshBasicMaterial;
  streakBlueMat: THREE.MeshBasicMaterial;
  streakElectricMat: THREE.MeshBasicMaterial;
  ring1Geo: THREE.BufferGeometry;
  ring2Geo: THREE.BufferGeometry;
  finGeo: THREE.BufferGeometry;
  coneGeos: THREE.BufferGeometry[];
  glowTex: THREE.CanvasTexture;
}

const FLAME_SPECS: { x: number; y: number; z: number; rx: number; rz: number; h: number; r: number; inner: boolean }[] = [
  { x: 0, y: 0.56, z: 0, rx: 0, rz: 0, h: 0.44, r: 0.19, inner: true },
  { x: -0.34, y: 0.4, z: 0.04, rx: 0, rz: 0.52, h: 0.36, r: 0.16, inner: false },
  { x: 0.34, y: 0.4, z: -0.04, rx: 0, rz: -0.52, h: 0.36, r: 0.16, inner: false },
  { x: 0, y: -0.5, z: 0, rx: Math.PI, rz: 0, h: 0.34, r: 0.16, inner: false },
  { x: -0.24, y: -0.36, z: 0, rx: Math.PI, rz: -0.45, h: 0.28, r: 0.13, inner: true },
  { x: 0.24, y: -0.36, z: 0, rx: Math.PI, rz: 0.45, h: 0.28, r: 0.13, inner: true },
];

let sharedBoosterAssets: SharedBoosterAssets | null = null;
function getBoosterAssets(): SharedBoosterAssets {
  if (sharedBoosterAssets) return sharedBoosterAssets;
  const coreTex = makeTurboBadgeTexture();
  const glowTex = makeGlowSpriteTexture();
  const coreGeo = new THREE.CylinderGeometry(0.46, 0.46, 0.16, 18);
  coreGeo.rotateX(Math.PI / 2);
  // Pin side-wall group UVs to dark outer border of badge texture so medallion renders in 1 single draw call
  const sideGroup = coreGeo.groups[0];
  const uv = coreGeo.attributes.uv as THREE.BufferAttribute;
  const idx = coreGeo.index;
  if (sideGroup && uv && idx) {
    const sideVerts = new Set<number>();
    for (let i = sideGroup.start; i < sideGroup.start + sideGroup.count; i++) sideVerts.add(idx.getX(i));
    for (const vi of sideVerts) uv.setXY(vi, 0.5, 0.03);
    uv.needsUpdate = true;
  }
  coreGeo.clearGroups();

  sharedBoosterAssets = {
    coreGeo,
    medallionMat: new THREE.MeshStandardMaterial({
      map: coreTex,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.65,
      metalness: 0.45,
      roughness: 0.2,
    }),
    orangeFlameMat: new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.92 }),
    yellowFlameMat: new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.95 }),
    streakBlueMat: new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.88 }),
    streakElectricMat: new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.82 }),
    ring1Geo: new THREE.TorusGeometry(0.64, 0.036, 6, 20, Math.PI * 1.45),
    ring2Geo: new THREE.TorusGeometry(0.72, 0.03, 6, 20, Math.PI * 1.35),
    finGeo: new THREE.ConeGeometry(0.08, 0.42, 4),
    coneGeos: FLAME_SPECS.map((spec) => new THREE.ConeGeometry(spec.r, spec.h, 7)),
    glowTex,
  };
  return sharedBoosterAssets;
}

function buildBoosterCollectibleMesh(): {
  group: THREE.Group;
  rings: THREE.Mesh[];
  flames: THREE.Mesh[];
  halo: THREE.Sprite;
} {
  const a = getBoosterAssets();
  const group = new THREE.Group();
  const medallion = new THREE.Mesh(a.coreGeo, a.medallionMat);
  group.add(medallion);

  const flames: THREE.Mesh[] = [];
  for (let i = 0; i < FLAME_SPECS.length; i++) {
    const spec = FLAME_SPECS[i];
    const cone = new THREE.Mesh(a.coneGeos[i], spec.inner ? a.yellowFlameMat : a.orangeFlameMat);
    cone.position.set(spec.x, spec.y, spec.z);
    cone.rotation.set(spec.rx, 0, spec.rz);
    flames.push(cone);
    group.add(cone);
  }

  const ring1 = new THREE.Mesh(a.ring1Geo, a.streakBlueMat);
  ring1.rotation.set(0.55, 0.2, 0.3);
  const ring2 = new THREE.Mesh(a.ring2Geo, a.streakElectricMat);
  ring2.rotation.set(-0.62, -0.3, 1.85);
  const rings = [ring1, ring2];
  group.add(ring1, ring2);

  for (const side of [-1, 1]) {
    const fin = new THREE.Mesh(a.finGeo, a.streakBlueMat);
    fin.position.set(side * 0.54, 0.02, -0.05);
    fin.rotation.z = side * -1.18;
    group.add(fin);
  }

  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: a.glowTex,
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  halo.scale.set(2.15, 2.15, 1);
  group.add(halo);

  return { group, rings, flames, halo };
}

/**
 * Places unified Turbo Boost collectibles along open highway stretches all the way to Dakar.
 */
export function createBoostCollectibles(scene: THREE.Scene): BoostCollectible[] {
  const boosters: BoostCollectible[] = [];

  // First booster sits cleanly ahead on Badagry highway (z=118, outbound[0]) after starting gate greeting
  const spots: { z: number; lat: number }[] = [
    { z: 118, lat: LANES.outbound[0] },
    { z: 245, lat: LANES.outbound[1] },
    { z: 390, lat: LANES.outbound[0] },
    { z: 565, lat: 0 },
  ];
  const laneCycle = [LANES.outbound[0], LANES.outbound[1], LANES.outbound[0], 0];
  let idx = 0;
  for (let z = 755; z < DAKAR_Z - 140; z += 235) {
    if (Math.abs(z - 1804) < 55) continue;
    spots.push({ z, lat: laneCycle[idx % laneCycle.length] });
    idx += 1;
  }

  for (let i = 0; i < spots.length; i++) {
    const spot = spots[i];
    const pose = routePose(spot.z, spot.lat, 0);
    const lift = 0.96;
    const built = buildBoosterCollectibleMesh();
    built.group.position.set(pose.x, pose.y + lift, pose.z);
    built.group.visible = false;
    scene.add(built.group);
    boosters.push({
      id: i,
      z: spot.z,
      lat: spot.lat,
      worldX: pose.x,
      worldY: pose.y + lift,
      worldZ: pose.z,
      collected: false,
      popT: 0,
      mesh: built.group,
      rings: built.rings,
      flames: built.flames,
      halo: built.halo,
    });
  }

  return boosters;
}

export function resetBoostCollectibles(boosters: BoostCollectible[]): void {
  for (const b of boosters) {
    b.collected = false;
    b.popT = 0;
    b.mesh.scale.setScalar(1);
    b.mesh.position.set(b.worldX, b.worldY, b.worldZ);
    b.halo.material.opacity = 0.88;
  }
}

export function updateBoostCollectibles(
  boosters: BoostCollectible[],
  carS: number,
  carLat: number,
  hopY: number,
  time: number,
  dt: number,
): number {
  let picked = 0;
  for (const b of boosters) {
    if (b.collected) {
      if (b.popT > 0) {
        b.popT = Math.max(0, b.popT - dt * 3.4);
        const u = 1 - b.popT;
        b.mesh.visible = b.popT > 0.02;
        b.mesh.position.y = b.worldY + u * 2.2;
        b.mesh.rotation.y += dt * 22;
        b.mesh.scale.setScalar(Math.max(0.04, 1 + u * 0.6 - u * u * 1.45));
        b.halo.material.opacity = 0.88 * b.popT;
      } else {
        b.mesh.visible = false;
      }
      continue;
    }

    const ds = b.z - carS;
    if (ds < -32 || ds > 250) {
      b.mesh.visible = false;
      continue;
    }

    b.mesh.visible = true;
    b.mesh.rotation.y = time * 2.8 + b.id * 0.65;
    b.mesh.position.y = b.worldY + Math.sin(time * 4.8 + b.id) * 0.1;

    // Spin blue supersonic streaks & flicker flames + glow halo smoothly
    b.rings[0].rotation.z += dt * 5.2;
    b.rings[1].rotation.z -= dt * 6.4;
    const pulse = 1 + Math.sin(time * 9 + b.id) * 0.14;
    b.halo.scale.set(2.15 * pulse, 2.15 * pulse, 1);
    for (let f = 0; f < b.flames.length; f++) {
      const flick = 0.88 + Math.sin(time * 24 + f * 1.4) * 0.22;
      b.flames[f].scale.set(1, flick, 1);
    }

    // One-time road-space collision pickup (works smoothly even on low hop)
    if (Math.abs(ds) < 2.85 && Math.abs(b.lat - carLat) < 1.9 && hopY < 2.2) {
      b.collected = true;
      b.popT = 1;
      picked += 1;
    }
  }
  return picked;
}
