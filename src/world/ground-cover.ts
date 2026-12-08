import * as THREE from 'three';
import { legAt, type LegId } from '../trip/legs';
import { centerX, centerY } from './route';

/**
 * Roadside ground colour and grass cover for the Lagos → Dakar route.
 *
 * Ride Danfo's lawns are a flat saturated green (0x5c8a47) under strong sun; the same idea is used here,
 * but tinted per country so the trip reads as coast → forest → Sahel → Atlantic again.
 */

const LATERITE = new THREE.Color(0xb9774a);
const SAND = new THREE.Color(0xe6d2a2);

/** Grass colour (linear, used as a vertex tint over a near-white grass detail texture). */
const REGION_GRASS: Record<LegId, number> = {
  nigeria: 0x5d9a3c,
  benin: 0x62a040,
  togo: 0x5f9d3e,
  burkina: 0x9fa548,
  ghana: 0x569637,
  cote: 0x4f9134,
  liberia: 0x468a31,
  guinea: 0x4b8c33,
  mali: 0xa8a34c,
  gambia: 0x77a044,
  senegal: 0x8fa84c,
};

const tmpA = new THREE.Color();
const tmpB = new THREE.Color();

function regionGrass(z: number, out: THREE.Color): THREE.Color {
  // Blend across ±90 m so country changes fade instead of snapping.
  out.setRGB(0, 0, 0);
  for (const dz of [-90, -30, 30, 90]) {
    tmpA.setHex(REGION_GRASS[legAt(z + dz)]);
    out.r += tmpA.r * 0.25;
    out.g += tmpA.g * 0.25;
    out.b += tmpA.b * 0.25;
  }
  return out;
}

/** Writes the ground tint at route distance `z`, lateral offset `dx` into `out`. */
export function groundTintAt(z: number, dx: number, coastal: boolean, out: THREE.Color): THREE.Color {
  const absDx = Math.abs(dx);
  if (coastal) return out.copy(SAND);
  if (absDx <= 13.2) return out.copy(LATERITE);
  regionGrass(z, tmpB);
  // Laterite verge fades into grass between 13 m and 21 m from the centre line.
  const t = Math.min(1, Math.max(0, (absDx - 13.2) / 8));
  out.copy(LATERITE).lerp(tmpB, t);
  // Gentle large-scale mottling so the grass never looks like one flat sheet.
  const n = 0.92 + 0.08 * Math.sin(z * 0.021 + dx * 0.05) * Math.cos(z * 0.007 - dx * 0.031);
  return out.multiplyScalar(n);
}

/** Height of the route terrain mesh at (z, dx) away from coast/bridge (same formula as route-mesh terrainSpan). */
export function terrainY(z: number, dx: number): number {
  const absDx = Math.abs(dx);
  const cy = centerY(z);
  if (absDx <= 15) return cy - 0.36;
  const away = Math.min(1, (absDx - 15.0) / 45);
  const ripple = Math.sin(z * 0.014 + dx * 0.03) * 0.35 * away + Math.cos(z * 0.008 - dx * 0.02) * 0.25 * away;
  return cy - 0.14 + ripple;
}

export function terrainPoint(z: number, dx: number): THREE.Vector3 {
  return new THREE.Vector3(centerX(z) + dx, terrainY(z, dx), z);
}

/** Small deterministic PRNG (mulberry32). */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Three crossed grass blades, ~0.55 m tall, base at y = 0. */
function tuftGeometry(): THREE.BufferGeometry {
  const pos: number[] = [];
  const blades = 5;
  for (let i = 0; i < blades; i++) {
    const a = (i / blades) * Math.PI * 2 + i * 0.4;
    const r = 0.07 + (i % 2) * 0.05;
    const bx = Math.cos(a) * r;
    const bz = Math.sin(a) * r;
    const w = 0.07;
    const h = 0.42 + (i % 3) * 0.1;
    const lean = 0.16;
    const px = -Math.sin(a) * w;
    const pz = Math.cos(a) * w;
    pos.push(bx - px, 0, bz - pz, bx + px, 0, bz + pz, bx + Math.cos(a) * lean, h, bz + Math.sin(a) * lean);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  // Upward normals make blades light like the ground they grow from (no dark back faces).
  const n: number[] = [];
  for (let i = 0; i < pos.length / 3; i++) n.push(0, 1, 0);
  g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
  return g;
}

export interface GroundCoverOptions {
  z0: number;
  z1: number;
  /** Returns true where nothing may grow (buildings, plazas, stations, water...). */
  blocked: (x: number, z: number) => boolean;
  /** Return true for coastal / water spots. */
  coastal: (z: number, dx: number) => boolean;
  /** Skip z spans (bridge gorge, flat border plazas). */
  skipZ: (z: number) => boolean;
}

/**
 * Instanced grass tufts and a sprinkle of wild flowers along both verges, in 400 m chunks so
 * three.js frustum culling drops everything behind the camera. One draw call per visible chunk.
 */
export function buildGroundCover(scene: THREE.Scene, opts: GroundCoverOptions): number {
  const geo = tuftGeometry();
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.9, side: THREE.DoubleSide });
  const flowers = [0xfacc15, 0xf472b6, 0xffffff, 0xfb923c];
  const CHUNK = 400;
  const PER_SIDE = 700;
  const rand = rng(90210);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const sc = new THREE.Vector3();
  const p = new THREE.Vector3();
  const col = new THREE.Color();
  const up = new THREE.Vector3(0, 1, 0);
  let total = 0;

  for (let c0 = opts.z0; c0 < opts.z1; c0 += CHUNK) {
    const c1 = Math.min(opts.z1, c0 + CHUNK);
    const mats: THREE.Matrix4[] = [];
    const cols: THREE.Color[] = [];
    for (const side of [-1, 1]) {
      for (let k = 0; k < PER_SIDE; k++) {
        const z = c0 + rand() * (c1 - c0);
        // Denser near the road where the camera sees it, thinning out to 46 m.
        const dx = side * (15.6 + Math.pow(rand(), 1.8) * 32);
        if (opts.skipZ(z) || opts.coastal(z, dx)) continue;
        const leg = legAt(z);
        const dry = leg === 'mali' || leg === 'burkina' || leg === 'senegal';
        if (dry && rand() < 0.45) continue;
        const x = centerX(z) + dx;
        if (opts.blocked(x, z)) continue;
        p.set(x, terrainY(z, dx) - 0.05, z);
        q.setFromAxisAngle(up, rand() * Math.PI * 2);
        const s = 1.1 + rand() * 1.1;
        sc.set(s, s * (dry ? 1.25 : 1), s);
        m.compose(p, q, sc);
        mats.push(m.clone());
        if (rand() < (dry ? 0.02 : 0.06)) {
          col.setHex(flowers[Math.floor(rand() * flowers.length)]);
        } else {
          groundTintAt(z, dx, false, col);
          col.multiplyScalar(0.9 + rand() * 0.35);
          if (dry) col.lerp(tmpA.setHex(0xc9b56a), 0.35);
        }
        cols.push(col.clone());
      }
    }
    if (!mats.length) continue;
    const mesh = new THREE.InstancedMesh(geo, mat, mats.length);
    for (let i = 0; i < mats.length; i++) {
      mesh.setMatrixAt(i, mats[i]);
      mesh.setColorAt(i, cols[i]);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
    mesh.computeBoundingBox();
    mesh.receiveShadow = true;
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    mesh.userData.minZ = c0 - 12;
    mesh.userData.maxZ = c1 + 12;
    mesh.name = 'ground-cover';
    scene.add(mesh);
    total += mats.length;
  }
  return total;
}
