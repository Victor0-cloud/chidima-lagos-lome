import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { facadeAtlasEntry, wallColor, type FacadeAtlasTile } from '../render/facades';
import { FUEL_STOPS, legAt, type LegId } from '../trip/legs';
import { rng, terrainY } from './ground-cover';
import { ROAD_HALF } from './roads';
import { routePose } from './route';

/**
 * Denser, more varied roadside towns along the Lagos → Dakar highway.
 *
 * Ride Danfo's Jamestown run feels alive because every block is lined with 3–4 storey painted shop-houses,
 * street lights and kerbs. Chidima is a highway trip, so here each city on the route gets two or three rows of
 * buildings close to the road (shop-houses, compound bungalows with zinc roofs, container kiosks, glass towers in
 * the capitals, banco mud houses in the Sahel, a church or mosque), and small villages appear between cities.
 * Every piece is merged per material and per 200 m stretch, so a whole town costs a few dozen draw calls.
 */

export interface Footprint {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

/** Footprints of route scenery recorded before it was merged by the static batcher (see world/lagos.ts). */
export const routeSceneryFootprints: Footprint[] = [];

/** 2D grid of existing scenery footprints, so new buildings never cut through landmarks, stations or borders. */
export class FootprintGrid {
  private cells = new Map<string, Footprint[]>();
  constructor(private cell = 24) {}
  private key(ix: number, iz: number): string {
    return `${ix},${iz}`;
  }
  add(f: Footprint): void {
    const c = this.cell;
    for (let ix = Math.floor(f.minX / c); ix <= Math.floor(f.maxX / c); ix++) {
      for (let iz = Math.floor(f.minZ / c); iz <= Math.floor(f.maxZ / c); iz++) {
        const k = this.key(ix, iz);
        let list = this.cells.get(k);
        if (!list) this.cells.set(k, (list = []));
        list.push(f);
      }
    }
  }
  hits(f: Footprint, margin = 0): boolean {
    const c = this.cell;
    for (let ix = Math.floor((f.minX - margin) / c); ix <= Math.floor((f.maxX + margin) / c); ix++) {
      for (let iz = Math.floor((f.minZ - margin) / c); iz <= Math.floor((f.maxZ + margin) / c); iz++) {
        const list = this.cells.get(this.key(ix, iz));
        if (!list) continue;
        for (const o of list) {
          if (f.minX - margin < o.maxX && f.maxX + margin > o.minX && f.minZ - margin < o.maxZ && f.maxZ + margin > o.minZ) return true;
        }
      }
    }
    return false;
  }
  hitsPoint(x: number, z: number): boolean {
    return this.hits({ minX: x, maxX: x, minZ: z, maxZ: z });
  }
}

/** Collect XZ footprints of every mesh under `root` (skipping huge ground/road/water meshes and tiny props). */
export function collectFootprints(
  objects: Iterable<THREE.Object3D>,
  opts: { minSize: number; maxSize: number },
  out: Footprint[],
): void {
  const box = new THREE.Box3();
  for (const root of objects) {
    root.updateMatrixWorld(true);
    root.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh || (mesh as THREE.InstancedMesh).isInstancedMesh) return;
      const g = mesh.geometry;
      if (!g.boundingBox) g.computeBoundingBox();
      if (!g.boundingBox) return;
      box.copy(g.boundingBox).applyMatrix4(mesh.matrixWorld);
      const sx = box.max.x - box.min.x;
      const sz = box.max.z - box.min.z;
      const big = Math.max(sx, sz);
      if (big > opts.maxSize || big < opts.minSize) return;
      if (!mesh.visible) return;
      out.push({ minX: box.min.x, maxX: box.max.x, minZ: box.min.z, maxZ: box.max.z });
    });
  }
}

// ---------------------------------------------------------------------------------------------
// Textures & shared materials
// ---------------------------------------------------------------------------------------------

function canvasTex(w: number, h: number, paint: (g: CanvasRenderingContext2D) => void, repeat = false): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  paint(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

const texCache = new Map<string, THREE.Material>();
function cachedMat(key: string, make: () => THREE.Material): THREE.Material {
  let m = texCache.get(key);
  if (!m) texCache.set(key, (m = make()));
  return m;
}

interface TownTile {
  mat: THREE.MeshStandardMaterial;
  u0: number;
  v0: number;
  u1: number;
  v1: number;
}

const TOWN_ATLAS_W = 1024;
const TOWN_ATLAS_H = 1024;
const TOWN_TILE_W = 128;
const TOWN_TILE_H = 64;
const TOWN_COLS = TOWN_ATLAS_W / TOWN_TILE_W; // 8
const TOWN_ROWS = TOWN_ATLAS_H / TOWN_TILE_H; // 16 -> 128 tiles in ONE 1024x1024 texture!
let townSheet: {
  ctx: CanvasRenderingContext2D;
  tex: THREE.CanvasTexture;
  mat: THREE.MeshStandardMaterial;
  next: number;
} | null = null;
const townTileCache = new Map<string, TownTile>();

function allocTownTile(key: string, srcW: number, srcH: number, paint: (g: CanvasRenderingContext2D) => void): TownTile {
  const hit = townTileCache.get(key);
  if (hit) return hit;
  if (!townSheet || townSheet.next >= TOWN_COLS * TOWN_ROWS) {
    const c = document.createElement('canvas');
    c.width = TOWN_ATLAS_W;
    c.height = TOWN_ATLAS_H;
    const ctx = c.getContext('2d')!;
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.generateMipmaps = false;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 });
    mat.name = 'town-wall-atlas';
    townSheet = { ctx, tex, mat, next: 0 };
  }
  const slot = townSheet.next++;
  const col = slot % TOWN_COLS;
  const row = Math.floor(slot / TOWN_COLS);
  const px = col * TOWN_TILE_W;
  const py = row * TOWN_TILE_H;

  townSheet.ctx.save();
  townSheet.ctx.beginPath();
  townSheet.ctx.rect(px, py, TOWN_TILE_W, TOWN_TILE_H);
  townSheet.ctx.clip();
  townSheet.ctx.translate(px, py);
  townSheet.ctx.scale(TOWN_TILE_W / srcW, TOWN_TILE_H / srcH);
  paint(townSheet.ctx);
  townSheet.ctx.restore();
  townSheet.tex.needsUpdate = true;

  const tile: TownTile = {
    mat: townSheet.mat,
    u0: (px + 1) / TOWN_ATLAS_W,
    u1: (px + TOWN_TILE_W - 1) / TOWN_ATLAS_W,
    v1: 1 - (py + 1) / TOWN_ATLAS_H,
    v0: 1 - (py + TOWN_TILE_H - 1) / TOWN_ATLAS_H,
  };
  townTileCache.set(key, tile);
  return tile;
}

/** One-storey compound bungalow wall: painted render, burglar-proofed windows, steel door. */
function bungalowTile(wall: string): TownTile {
  return allocTownTile(`bung|${wall}`, 256, 128, (g) => {
    g.fillStyle = wall;
    g.fillRect(0, 0, 256, 128);
    g.fillStyle = 'rgba(0,0,0,0.12)';
    g.fillRect(0, 112, 256, 16);
    for (const wx of [22, 176]) {
      g.fillStyle = '#f8fafc';
      g.fillRect(wx - 3, 33, 64, 50);
      g.fillStyle = '#1e3a5f';
      g.fillRect(wx, 36, 58, 44);
      g.strokeStyle = '#475569';
      g.lineWidth = 2;
      for (let k = 1; k < 6; k++) {
        g.beginPath();
        g.moveTo(wx + k * 10, 36);
        g.lineTo(wx + k * 10, 80);
        g.stroke();
      }
    }
    g.fillStyle = '#7c2d12';
    g.fillRect(108, 40, 40, 72);
    g.fillStyle = '#9a3412';
    g.fillRect(112, 44, 32, 30);
    g.fillStyle = '#fbbf24';
    g.fillRect(138, 78, 4, 4);
  });
}

function zincMat(rust: boolean): THREE.Material {
  return cachedMat(`zinc|${rust}`, () =>
    new THREE.MeshStandardMaterial({
      roughness: rust ? 0.75 : 0.42,
      metalness: rust ? 0.25 : 0.55,
      side: THREE.DoubleSide,
      map: canvasTex(
        128,
        128,
        (g) => {
          g.fillStyle = rust ? '#9a5a2e' : '#b8c2cc';
          g.fillRect(0, 0, 128, 128);
          for (let x = 0; x < 128; x += 8) {
            g.fillStyle = rust ? 'rgba(60,25,10,0.35)' : 'rgba(255,255,255,0.45)';
            g.fillRect(x, 0, 3, 128);
            g.fillStyle = 'rgba(0,0,0,0.18)';
            g.fillRect(x + 4, 0, 2, 128);
          }
          if (rust) {
            for (let i = 0; i < 30; i++) {
              g.fillStyle = 'rgba(120,53,15,0.45)';
              g.fillRect((i * 37) % 128, (i * 53) % 128, 10, 6);
            }
          }
        },
        true,
      ),
    }),
  );
}

/** Sahel banco (mud-brick) wall with small dark openings. */
function bancoTile(shade: number): TownTile {
  return allocTownTile(`banco|${shade}`, 256, 128, (g) => {
    const base = ['#b8743f', '#c58a52', '#a9683a'][shade % 3];
    g.fillStyle = base;
    g.fillRect(0, 0, 256, 128);
    for (let i = 0; i < 120; i++) {
      g.fillStyle = i % 2 ? 'rgba(255,230,190,0.12)' : 'rgba(80,40,15,0.12)';
      g.fillRect((i * 61) % 256, (i * 29) % 128, 14, 3);
    }
    g.fillStyle = '#3b2412';
    g.fillRect(112, 58, 34, 70);
    g.fillRect(36, 44, 22, 22);
    g.fillRect(196, 44, 22, 22);
  });
}

/** Repeating glass curtain-wall bay (one floor × one bay) for capital-city towers. */
function officeMat(tint: number): THREE.Material {
  return cachedMat(`office|${tint}`, () =>
    new THREE.MeshStandardMaterial({
      roughness: 0.25,
      metalness: 0.4,
      map: canvasTex(
        64,
        64,
        (g) => {
          const glass = ['#1e3a8a', '#0f766e', '#334155', '#0e7490'][tint % 4];
          g.fillStyle = '#e2e8f0';
          g.fillRect(0, 0, 64, 64);
          const grad = g.createLinearGradient(0, 0, 64, 64);
          grad.addColorStop(0, glass);
          grad.addColorStop(0.55, '#93c5fd');
          grad.addColorStop(1, glass);
          g.fillStyle = grad;
          g.fillRect(4, 8, 56, 50);
        },
        true,
      ),
    }),
  );
}

function signTile(text: string, bg: string, fg: string): TownTile {
  return allocTownTile(`sign|${text}|${bg}`, 256, 64, (g) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, 256, 64);
    g.fillStyle = fg;
    g.font = '900 22px system-ui, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text.slice(0, 18), 128, 33);
  });
}

/** Untextured paint: merged into one vertex-coloured material per finish, so colour variety costs no draw calls. */
interface Paint {
  hex: number;
  finish: 'matte' | 'satin' | 'gloss' | 'metal';
}
function plain(hex: number, rough = 0.7, metal = 0): Paint {
  const finish = metal > 0.3 ? 'metal' : rough >= 0.7 ? 'matte' : rough >= 0.4 ? 'satin' : 'gloss';
  return { hex, finish };
}
const FINISH: Record<Paint['finish'], [number, number]> = {
  matte: [0.85, 0],
  satin: [0.55, 0.05],
  gloss: [0.3, 0.1],
  metal: [0.4, 0.55],
};
function paintMaterial(finish: Paint['finish']): THREE.Material {
  return cachedMat(`paint|${finish}`, () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: FINISH[finish][0], metalness: FINISH[finish][1] }));
}

// ---------------------------------------------------------------------------------------------
// Local flavour
// ---------------------------------------------------------------------------------------------

const SHOPS: Record<'ng' | 'fr' | 'en' | 'sahel' | 'sn', string[]> = {
  ng: ['MAMA PUT KITCHEN', 'SUYA SPOT', 'POS · RECHARGE', 'ANKARA FABRICS', 'VULCANIZER', 'GOD’S GRACE STORES', 'PHARMACY', 'BUKKA EXPRESS'],
  fr: ['PHARMACIE', 'ALIMENTATION GÉNÉRALE', 'MAQUIS LE BON GOÛT', 'COIFFURE DAME', 'QUINCAILLERIE', 'BOULANGERIE', 'TRANSFERT D’ARGENT', 'PAGNES & TISSUS'],
  en: ['CHOP BAR', 'GOD IS GREAT STORES', 'MOBILE MONEY', 'KENKEY HOUSE', 'SPARE PARTS', 'BLESSED TAILORING', 'COLD STORE', 'PHARMACY'],
  sahel: ['TÉLÉCENTRE', 'RIZ GRAS', 'BOUTIQUE DU FASO', 'GRILLADES', 'MOTO PIÈCES', 'PHARMACIE', 'TISSUS BAZIN', 'ALIMENTATION'],
  sn: ['DIBITERIE', 'TANGANA CAFÉ', 'TÉLÉCENTRE', 'BOUTIQUE TERANGA', 'PHARMACIE', 'THIÉBOU DIEUNE', 'TAILLEUR', 'WARI · TRANSFERT'],
};

function shopSet(leg: LegId): string[] {
  switch (leg) {
    case 'nigeria':
      return SHOPS.ng;
    case 'ghana':
    case 'liberia':
    case 'gambia':
      return SHOPS.en;
    case 'burkina':
    case 'mali':
      return SHOPS.sahel;
    case 'senegal':
      return SHOPS.sn;
    default:
      return SHOPS.fr;
  }
}

const SAHEL: LegId[] = ['burkina', 'mali'];
const MUSLIM_MAJORITY: LegId[] = ['burkina', 'mali', 'senegal', 'gambia', 'guinea'];

// ---------------------------------------------------------------------------------------------
// Batching
// ---------------------------------------------------------------------------------------------

function prepTemplate(geo: THREE.BufferGeometry): THREE.BufferGeometry {
  const g = geo.index ? geo.toNonIndexed() : geo;
  for (const name of Object.keys(g.attributes)) {
    if (name !== 'position' && name !== 'normal' && name !== 'uv') g.deleteAttribute(name);
  }
  if (!g.attributes.uv) {
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
  }
  g.clearGroups();
  g.userData.prepped = true;
  return g;
}

class Batch {
  private parts = new Map<THREE.Material, THREE.BufferGeometry[]>();
  private col = new THREE.Color();
  constructor(private castShadow = true) {}
  add(
    geo: THREE.BufferGeometry,
    matOrPaint: THREE.Material | Paint | FacadeAtlasTile | TownTile,
    matrix: THREE.Matrix4,
  ): void {
    let g: THREE.BufferGeometry;
    if (geo.userData?.prepped) {
      g = geo.clone();
    } else {
      g = (geo.index ? geo.toNonIndexed() : geo.clone()) as THREE.BufferGeometry;
      for (const name of Object.keys(g.attributes)) {
        if (name !== 'position' && name !== 'normal' && name !== 'uv') g.deleteAttribute(name);
      }
      if (!g.attributes.uv) {
        g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
      }
      g.clearGroups();
    }

    let mat: THREE.Material;
    if ((matOrPaint as THREE.Material).isMaterial) {
      mat = matOrPaint as THREE.Material;
    } else if ('u0' in matOrPaint) {
      const tile = matOrPaint as FacadeAtlasTile | TownTile;
      mat = tile.mat;
      const uv = g.attributes.uv as THREE.BufferAttribute;
      const du = tile.u1 - tile.u0;
      const dv = tile.v1 - tile.v0;
      for (let i = 0; i < uv.count; i++) {
        uv.setXY(i, tile.u0 + uv.getX(i) * du, tile.v0 + uv.getY(i) * dv);
      }
    } else {
      const paint = matOrPaint as Paint;
      mat = paintMaterial(paint.finish);
      this.col.setHex(paint.hex);
      const n = g.attributes.position.count;
      const arr = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) {
        arr[i * 3] = this.col.r;
        arr[i * 3 + 1] = this.col.g;
        arr[i * 3 + 2] = this.col.b;
      }
      g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    }
    g.applyMatrix4(matrix);
    let list = this.parts.get(mat);
    if (!list) this.parts.set(mat, (list = []));
    list.push(g);
  }
  flush(scene: THREE.Scene, name: string): number {
    let n = 0;
    for (const [mat, list] of this.parts) {
      const merged = mergeGeometries(list, false);
      for (const g of list) g.dispose();
      if (!merged) continue;
      merged.computeBoundingBox();
      merged.computeBoundingSphere();
      const mesh = new THREE.Mesh(merged, mat);
      mesh.castShadow = this.castShadow;
      mesh.receiveShadow = true;
      mesh.name = name;
      mesh.matrixAutoUpdate = false;
      mesh.updateMatrix();
      if (merged.boundingBox) {
        mesh.userData.minZ = merged.boundingBox.min.z - 8;
        mesh.userData.maxZ = merged.boundingBox.max.z + 8;
      }
      scene.add(mesh);
      n++;
    }
    this.parts.clear();
    return n;
  }
}

/** A plain shop-house front (no balconies, 3+ floors) where a building banner can hang. World pose of the lot base. */
export interface ShopFrontAnchor {
  /** Route distance of the building centre. */
  z: number;
  side: -1 | 1;
  /** Lateral distance from road centre to the front face. */
  front: number;
  width: number;
  height: number;
  x: number;
  y: number;
  /** World Z of the lot base. */
  zw: number;
  heading: number;
}

/** Filled by buildRoadsideTowns. */
export const shopFrontAnchors: ShopFrontAnchor[] = [];

/** Local frame for one building: origin on the ground at the building's road-facing centre line. */
interface Lot {
  z: number;
  side: -1 | 1;
  /** Lateral distance from road centre to the building's front face. */
  front: number;
  /** Size along the road. */
  width: number;
  /** Size away from the road. */
  depth: number;
  leg: LegId;
  rand: () => number;
}

const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _p = new THREE.Vector3();
const _s = new THREE.Vector3();
const _e = new THREE.Euler();
const UNIT_BOX = prepTemplate(new THREE.BoxGeometry(1, 1, 1));
const TANK_CYL = prepTemplate(new THREE.CylinderGeometry(0.62, 0.62, 1.3, 10));
const ROOF_PRISM = (() => {
  const prism = new THREE.CylinderGeometry(1, 1, 1, 3, 1);
  prism.rotateX(-Math.PI / 2);
  prism.translate(0, 0.5, 0);
  prism.scale(1 / 1.732, 1 / 1.5, 1);
  return prepTemplate(prism);
})();
const UMBRELLA_CONE = prepTemplate(new THREE.ConeGeometry(1.4, 0.6, 8));
const UMBRELLA_POLE = prepTemplate(new THREE.CylinderGeometry(0.04, 0.04, 2.3, 5));
const TORON_STICK = (() => {
  const s = new THREE.CylinderGeometry(0.06, 0.06, 0.9, 4);
  s.rotateZ(Math.PI / 2);
  return prepTemplate(s);
})();
const STREET_POST = prepTemplate(new THREE.CylinderGeometry(0.09, 0.12, 7, 6));

/**
 * Builds a matrix for a part placed in lot space: `lx` = metres away from the road (0 = front face),
 * `ly` = height above the lot base, `lz` = metres along the road from the lot centre.
 */
function lotMatrix(lot: Lot, base: { x: number; y: number; z: number; heading: number }, lx: number, ly: number, lz: number, sx: number, sy: number, sz: number, yaw = 0): THREE.Matrix4 {
  const h = base.heading;
  // Lateral axis (away from road on this side) and along-road axis in world XZ.
  const ax = Math.cos(h) * lot.side;
  const az = -Math.sin(h) * lot.side;
  const fx = Math.sin(h);
  const fz = Math.cos(h);
  _p.set(base.x + ax * lx + fx * lz, base.y + ly, base.z + az * lx + fz * lz);
  _e.set(0, h + yaw, 0);
  _q.setFromEuler(_e);
  _s.set(sx, sy, sz);
  return _m.compose(_p, _q, _s);
}

function lotBase(lot: Lot): { x: number; y: number; z: number; heading: number } {
  const pose = routePose(lot.z, lot.side * lot.front, 0);
  const yFront = terrainY(lot.z, lot.side * lot.front);
  const yBack = terrainY(lot.z, lot.side * (lot.front + lot.depth));
  return { x: pose.x, y: Math.min(yFront, yBack) - 0.25, z: pose.z, heading: pose.heading };
}

/** Facade box: local X across (depth), Z along road. BoxGeometry faces get the texture on every side. */
function boxPart(
  batch: Batch,
  lot: Lot,
  base: ReturnType<typeof lotBase>,
  mat: THREE.Material | Paint | FacadeAtlasTile | TownTile,
  lx: number,
  ly: number,
  lz: number,
  depth: number,
  height: number,
  width: number,
): void {
  batch.add(UNIT_BOX, mat, lotMatrix(lot, base, lx + depth / 2, ly + height / 2, lz, depth, height, width));
}

function addShopHouse(batch: Batch, lot: Lot, shops: string[], palette: number): void {
  const r = lot.rand;
  const base = lotBase(lot);
  const floors = 2 + Math.floor(r() * 3) + (r() < 0.25 ? 1 : 0);
  const h = floors * 3.3 + 0.9;
  // Shared facade atlas packs all shop-houses into one texture/material per chunk!
  const shop = shops[(palette + Math.floor(r() * 3)) % shops.length];
  const wall = wallColor(palette + Math.floor(r() * 3) * 3);
  boxPart(batch, lot, base, facadeAtlasEntry(wall, shop), 0, 0, 0, lot.depth, h, lot.width);
  // Roof slab + parapet
  const roofs = [0x7c2d12, 0x991b1b, 0x1e3a8a, 0x334155, 0xe5e7eb];
  boxPart(batch, lot, base, plain(roofs[Math.floor(r() * roofs.length)], 0.6), -0.3, h, 0, lot.depth + 0.6, 0.5, lot.width + 0.6);
  // Black rooftop water tank on a steel stand — on almost every West African roof
  if (r() < 0.75) {
    const tankMat = plain(0x111827, 0.55);
    batch.add(TANK_CYL, tankMat, lotMatrix(lot, base, lot.depth * (0.3 + r() * 0.4), h + 1.25, (r() - 0.5) * lot.width * 0.5, 1, 1, 1));
  }
  // Balconies with railings on upper floors
  const balcony = r() < 0.55;
  // Plain 3+ storey fronts (no balconies) can carry a building banner ad slot (see ads/led-billboards.ts).
  if (!balcony && floors >= 3) {
    shopFrontAnchors.push({ z: lot.z, side: lot.side, front: lot.front, width: lot.width, height: h, x: base.x, y: base.y, zw: base.z, heading: base.heading });
  }
  if (balcony) {
    const rail = plain([0xf8fafc, 0x0f766e, 0x7c2d12][Math.floor(r() * 3)], 0.5);
    for (let f = 1; f < floors; f++) {
      boxPart(batch, lot, base, plain(0xcbd5e1, 0.8), -1.1, f * 3.3 + 0.5, 0, 1.1, 0.18, lot.width * 0.82);
      boxPart(batch, lot, base, rail, -1.15, f * 3.3 + 0.68, 0, 0.08, 0.8, lot.width * 0.82);
    }
  }
  // Shopfront awning
  if (r() < 0.6) {
    const aw = plain([0xdc2626, 0x15803d, 0x2563eb, 0xf59e0b, 0x7c3aed][Math.floor(r() * 5)], 0.6);
    batch.add(UNIT_BOX, aw, lotMatrix(lot, base, -0.9, 3.1, 0, 1.8, 0.12, lot.width * 0.9));
  }
}

function addBungalow(batch: Batch, lot: Lot): void {
  const r = lot.rand;
  const base = lotBase(lot);
  const walls = ['#f5e6c8', '#fde68a', '#bae6fd', '#fbcfe8', '#bbf7d0', '#fed7aa', '#e9d5ff', '#f8fafc'];
  const wall = walls[Math.floor(r() * walls.length)];
  const wh = 3.1;
  const inset = 2.2;
  boxPart(batch, lot, base, bungalowTile(wall), inset, 0, 0, lot.depth - inset, wh, lot.width);
  // Pitched corrugated zinc roof (ridge along the road)
  const roofH = 1.5;
  batch.add(ROOF_PRISM, zincMat(r() < 0.45), lotMatrix(lot, base, inset + (lot.depth - inset) / 2, wh, 0, lot.depth - inset + 0.9, roofH, lot.width + 0.8));
  // Low compound wall with a coloured steel gate
  if (r() < 0.6) {
    const fence = plain(0xe7dcc6, 0.85);
    boxPart(batch, lot, base, fence, 0, 0, -lot.width * 0.3, 0.25, 1.7, lot.width * 0.4);
    boxPart(batch, lot, base, fence, 0, 0, lot.width * 0.38, 0.25, 1.7, lot.width * 0.24);
    boxPart(batch, lot, base, plain([0x1d4ed8, 0x15803d, 0x111827, 0xb91c1c][Math.floor(r() * 4)], 0.45, 0.4), 0, 0, lot.width * 0.13, 0.12, 1.9, lot.width * 0.26);
  }
}

function addKiosk(batch: Batch, lot: Lot, shops: string[]): void {
  const r = lot.rand;
  const base = lotBase(lot);
  const colors = [0x1d4ed8, 0x15803d, 0xfacc15, 0xdc2626, 0x0891b2, 0xf97316];
  const body = plain(colors[Math.floor(r() * colors.length)], 0.5, 0.3);
  const w = Math.min(lot.width, 6);
  boxPart(batch, lot, base, body, 0.4, 0, 0, 2.5, 2.6, w);
  const si = Math.floor(r() * shops.length);
  const shop = shops[si];
  const bgs: [string, string][] = [
    ['#facc15', '#111827'],
    ['#15803d', '#f8fafc'],
    ['#dc2626', '#f8fafc'],
    ['#1d4ed8', '#f8fafc'],
  ];
  const [bg, fg] = bgs[si % bgs.length];
  boxPart(batch, lot, base, signTile(shop, bg, fg), 0.25, 2.6, 0, 0.15, 0.75, w);
  // Sun umbrella
  batch.add(UMBRELLA_CONE, plain([0xef4444, 0xf59e0b, 0x22c55e, 0x3b82f6][Math.floor(r() * 4)], 0.6), lotMatrix(lot, base, -1.2, 2.4, (r() - 0.5) * w * 0.6, 1, 1, 1));
  batch.add(UMBRELLA_POLE, plain(0x9ca3af, 0.4, 0.6), lotMatrix(lot, base, -1.2, 1.15, (r() - 0.5) * w * 0.6, 1, 1, 1));
}

function addBanco(batch: Batch, lot: Lot, mali: boolean): void {
  const r = lot.rand;
  const base = lotBase(lot);
  const twoStorey = r() < 0.3;
  const h = twoStorey ? 6.2 : 3.6;
  const mat = bancoTile(Math.floor(r() * 3));
  boxPart(batch, lot, base, mat, 0.5, 0, 0, lot.depth - 0.5, h, lot.width);
  // Rounded parapet merlons
  const merlon = plain(0xb06c3a, 0.95);
  const n = Math.max(3, Math.floor(lot.width / 1.6));
  for (let i = 0; i < n; i++) {
    const lz = -lot.width / 2 + (i + 0.5) * (lot.width / n);
    boxPart(batch, lot, base, merlon, 0.45, h, lz, 0.5, 0.7, 0.55);
  }
  // Toron (protruding palm-wood sticks), the Malian Sudano-Sahelian signature
  if (mali) {
    const wood = plain(0x5b3a1e, 0.9);
    for (let i = 0; i < n; i++) {
      const lz = -lot.width / 2 + (i + 0.5) * (lot.width / n);
      batch.add(TORON_STICK, wood, lotMatrix(lot, base, 0.2, h * 0.62, lz, 1, 1, 1));
    }
  }
}

function addTower(batch: Batch, lot: Lot): void {
  const r = lot.rand;
  const base = lotBase(lot);
  const floors = 8 + Math.floor(r() * 9);
  const h = floors * 3.4;
  const tint = Math.floor(r() * 4);
  const geo = new THREE.BoxGeometry(1, 1, 1);
  // Scale UVs so the curtain-wall texture repeats once per 3.4 m floor and per ~4 m bay.
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  const bays = Math.max(2, Math.round(lot.width / 4));
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * bays, uv.getY(i) * floors);
  batch.add(geo, officeMat(tint), lotMatrix(lot, base, lot.depth / 2, h / 2, 0, lot.depth, h, lot.width));
  geo.dispose();
  boxPart(batch, lot, base, plain(0xe2e8f0, 0.4, 0.3), -0.2, h, 0, lot.depth + 0.4, 0.8, lot.width + 0.4);
  if (r() < 0.5) boxPart(batch, lot, base, plain(0x94a3b8, 0.5, 0.3), lot.depth * 0.3, h + 0.8, 0, lot.depth * 0.4, 2.2, lot.width * 0.4);
}

function addWorshipHouse(batch: Batch, lot: Lot, muslim: boolean): void {
  const base = lotBase(lot);
  if (muslim) {
    const white = plain(0xf8fafc, 0.6);
    const green = plain(0x15803d, 0.45);
    boxPart(batch, lot, base, white, 1, 0, 0, lot.depth - 1, 5, lot.width);
    const dome = new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2);
    batch.add(dome, green, lotMatrix(lot, base, lot.depth / 2 + 0.5, 5, 0, 3.2, 3, 3.2));
    dome.dispose();
    const minaret = new THREE.CylinderGeometry(0.7, 0.85, 14, 10);
    batch.add(minaret, white, lotMatrix(lot, base, 1.6, 7, lot.width / 2 - 1.2, 1, 1, 1));
    minaret.dispose();
    const cap = new THREE.ConeGeometry(0.9, 2.2, 10);
    batch.add(cap, green, lotMatrix(lot, base, 1.6, 15.1, lot.width / 2 - 1.2, 1, 1, 1));
    cap.dispose();
  } else {
    const cream = plain(0xfef3c7, 0.7);
    boxPart(batch, lot, base, cream, 1, 0, 0, lot.depth - 1, 6.5, lot.width);
    const roof = new THREE.CylinderGeometry(1, 1, 1, 3, 1);
    roof.rotateZ(Math.PI / 2);
    roof.rotateX(Math.PI / 2);
    roof.rotateY(Math.PI / 2);
    batch.add(roof, plain(0x991b1b, 0.6), lotMatrix(lot, base, lot.depth / 2 + 0.5, 7.4, 0, (lot.depth - 1) * 0.58, 1.9, lot.width + 0.6));
    roof.dispose();
    boxPart(batch, lot, base, cream, 0.4, 0, 0, 2.6, 12, 2.6);
    const spire = new THREE.ConeGeometry(1.7, 4, 4);
    batch.add(spire, plain(0x991b1b, 0.6), lotMatrix(lot, base, 1.7, 14, 0, 1, 1, 1, Math.PI / 4));
    spire.dispose();
    const gold = plain(0xfacc15, 0.3, 0.7);
    boxPart(batch, lot, base, gold, 1.62, 16, 0, 0.16, 1.8, 0.16);
    boxPart(batch, lot, base, gold, 1.62, 16.9, 0, 0.16, 0.16, 1.0);
  }
}

function addStreetLight(batch: Batch, z: number, side: -1 | 1, lat: number): void {
  const pose = routePose(z, side * lat, 0);
  const y = pose.y;
  const steel = plain(0x374151, 0.5, 0.6);
  _p.set(pose.x, y + 3.5, pose.z);
  batch.add(STREET_POST, steel, _m.compose(_p, _q.identity(), _s.set(1, 1, 1)));
  const ax = -Math.cos(pose.heading) * side;
  const az = Math.sin(pose.heading) * side;
  _p.set(pose.x + ax * 1.1, y + 6.95, pose.z + az * 1.1);
  _e.set(0, pose.heading, 0);
  batch.add(UNIT_BOX, steel, _m.compose(_p, _q.setFromEuler(_e), _s.set(2.3, 0.1, 0.12)));
  _p.set(pose.x + ax * 2.1, y + 6.85, pose.z + az * 2.1);
  batch.add(UNIT_BOX, plain(0xfef9c3, 0.2), _m.compose(_p, _q, _s.set(0.6, 0.12, 0.3)));
}

// ---------------------------------------------------------------------------------------------
// Placement
// ---------------------------------------------------------------------------------------------

interface Town {
  z: number;
  half: number;
  capital: boolean;
}

const TOWNS: Town[] = [
  { z: 880, half: 120, capital: false }, // Badagry
  { z: 2420, half: 230, capital: true }, // Cotonou
  { z: 2885, half: 80, capital: false }, // Ouidah
  { z: 3440, half: 110, capital: false }, // Aného
  { z: 3740, half: 220, capital: true }, // Lomé
  { z: 5220, half: 230, capital: true }, // Ouagadougou
  { z: 6640, half: 230, capital: true }, // Accra
  { z: 8140, half: 240, capital: true }, // Abidjan
  { z: 9740, half: 200, capital: true }, // Monrovia
  { z: 10900, half: 130, capital: false }, // Kindia
  { z: 12100, half: 230, capital: true }, // Bamako
  { z: 13180, half: 150, capital: false }, // Serrekunda
  { z: 14240, half: 220, capital: true }, // Dakar
];

/** Stretches with their own hand-built scenery (Lagos city, creek bridge, Seme night border, Dakar finale). */
function skipZ(z: number): boolean {
  return z < 720 || (z > 1010 && z < 1170) || (z > 1470 && z < 2010) || z > 14700;
}

export interface RoadsideTownsOptions {
  grid: FootprintGrid;
  /** True for beach / lagoon water on that side. */
  coastal: (z: number, dx: number) => boolean;
}

export function buildRoadsideTowns(
  scene: THREE.Scene,
  opts: RoadsideTownsOptions,
): { buildings: number; drawCalls: number; placed: Footprint[] } {
  const rand = rng(14240);
  const placed: Footprint[] = [];
  let buildings = 0;
  let drawCalls = 0;
  const CHUNK = 200;
  const batches = new Map<number, Batch>();
  const batchFor = (z: number, map: Map<number, Batch>): Batch => {
    const k = Math.floor(z / CHUNK);
    let b = map.get(k);
    if (!b) map.set(k, (b = new Batch(true)));
    return b;
  };

  const reject = { skip: 0, coast: 0, grid: 0 };
  const tryLot = (lot: Lot, kind: (b: Batch, l: Lot) => void): boolean => {
    if (skipZ(lot.z)) return (reject.skip++, false);
    if (opts.coastal(lot.z, lot.side * (lot.front + 0.5)) || opts.coastal(lot.z, lot.side * (lot.front + lot.depth))) return (reject.coast++, false);
    // Footprint in world XZ (axis-aligned bounds of the rotated lot)
    const corners: [number, number][] = [
      [lot.front, -lot.width / 2],
      [lot.front, lot.width / 2],
      [lot.front + lot.depth, -lot.width / 2],
      [lot.front + lot.depth, lot.width / 2],
    ];
    const f: Footprint = { minX: Infinity, maxX: -Infinity, minZ: Infinity, maxZ: -Infinity };
    for (const [lat, along] of corners) {
      const p = routePose(lot.z + along, lot.side * lat, 0);
      f.minX = Math.min(f.minX, p.x);
      f.maxX = Math.max(f.maxX, p.x);
      f.minZ = Math.min(f.minZ, p.z);
      f.maxZ = Math.max(f.maxZ, p.z);
    }
    if (opts.grid.hits(f, 0.8)) return (reject.grid++, false);
    opts.grid.add(f);
    placed.push(f);
    kind(batchFor(lot.z, batches), lot);
    buildings++;
    return true;
  };

  const fillRow = (
    z0: number,
    z1: number,
    side: -1 | 1,
    front: number,
    depthRange: [number, number],
    pick: (lot: Lot) => ((b: Batch, l: Lot) => void) | null,
    fill = 1,
    gap: [number, number] = [1.2, 4],
  ): void => {
    let z = z0;
    while (z < z1) {
      const width = 8 + rand() * 6;
      const zc = z + width / 2;
      if (rand() < fill) {
        const lot: Lot = {
          z: zc,
          side,
          front: front + rand() * 1.2,
          width,
          depth: depthRange[0] + rand() * (depthRange[1] - depthRange[0]),
          leg: legAt(zc),
          rand,
        };
        const kind = pick(lot);
        if (kind) tryLot(lot, kind);
      }
      z += width + gap[0] + rand() * (gap[1] - gap[0]);
    }
  };

  const FRONT1 = ROAD_HALF + 5.6; // ~14.2 m: tight street frontage like Danfo's blocks
  for (const town of TOWNS) {
    const z0 = town.z - town.half * 1.3;
    const z1 = town.z + town.half * 1.3;
    let worship = false;
    for (const side of [-1, 1] as const) {
      const leg = legAt(town.z);
      const shops = shopSet(leg);
      const palette = Math.floor(town.z / 97);
      const sahel = SAHEL.includes(leg);
      // Row 1: shop-houses on the street, some kiosks & bungalows
      fillRow(z0, z1, side, FRONT1, [9, 13], (lot) => {
        const x = lot.rand();
        if (!worship && x < 0.06 && lot.width > 10) {
          worship = true;
          const muslim = MUSLIM_MAJORITY.includes(lot.leg);
          return (b, l) => addWorshipHouse(b, l, muslim);
        }
        if (sahel && x < 0.45) return (b, l) => addBanco(b, l, l.leg === 'mali');
        if (x < 0.72) return (b, l) => addShopHouse(b, l, shops, palette);
        if (x < 0.86) return (b, l) => addKiosk(b, l, shops);
        return (b, l) => addBungalow(b, l);
      }, 1, [0.4, 1.8]);
      // Row 2: taller blocks & compounds behind
      fillRow(z0 + 10, z1 - 10, side, FRONT1 + 16, [10, 14], (lot) => {
        const x = lot.rand();
        if (town.capital && x < 0.22) return (b, l) => addTower(b, l);
        if (sahel && x < 0.55) return (b, l) => addBanco(b, l, l.leg === 'mali');
        if (x < 0.7) return (b, l) => addShopHouse(b, l, shops, palette + 3);
        return (b, l) => addBungalow(b, l);
      }, 0.95, [0.8, 2.5]);
      // Row 3 (capitals): skyline towers
      if (town.capital) {
        fillRow(z0 + 40, z1 - 40, side, FRONT1 + 36, [14, 18], () => (b, l) => addTower(b, l), 0.45);
      }
      // Concrete kerb + sidewalk between the laterite shoulder and the shopfronts (Danfo's blocks all have one)
      for (let z = z0; z < z1; z += 12) {
        if (skipZ(z) || opts.coastal(z, side * 13.5)) continue;
        if (FUEL_STOPS.some((f) => Math.abs(z - f.z) < 45) || (z > 9990 && z < 10090)) continue;
        const p = routePose(z + 6, side * 13.05, 0);
        if (opts.grid.hits({ minX: p.x - 1.2, maxX: p.x + 1.2, minZ: p.z - 6, maxZ: p.z + 6 })) continue;
        _e.set(0, p.heading, 0);
        _q.setFromEuler(_e);
        _p.set(p.x, routePose(z + 6, 0, 0).y + 0.0, p.z);
        batchFor(z, batches).add(UNIT_BOX, plain(0xb8c0ca, 0.8), _m.compose(_p, _q, _s.set(2.3, 0.3, 12.5)));
        _p.set(p.x - Math.cos(p.heading) * side * 1.2, routePose(z + 6, 0, 0).y + 0.02, p.z + Math.sin(p.heading) * side * 1.2);
        batchFor(z, batches).add(UNIT_BOX, plain(0xf1f5f9, 0.6), _m.compose(_p, _q, _s.set(0.22, 0.36, 12.5)));
      }
      // Street lights along the town frontage
      for (let z = z0; z <= z1; z += 26) {
        if (skipZ(z) || opts.coastal(z, side * 13)) continue;
        const p = routePose(z, side * (ROAD_HALF + 4.2), 0);
        if (opts.grid.hits({ minX: p.x - 0.6, maxX: p.x + 0.6, minZ: p.z - 0.6, maxZ: p.z + 0.6 })) continue;
        addStreetLight(batchFor(z, batches), z, side, ROAD_HALF + 4.2);
      }
    }
  }

  // Villages between towns: a handful of compounds, kiosks or banco houses every ~320 m
  const sorted = [...TOWNS].sort((a, b) => a.z - b.z);
  for (let i = 0; i < sorted.length - 1; i++) {
    const from = sorted[i].z + sorted[i].half + 120;
    const to = sorted[i + 1].z - sorted[i + 1].half - 120;
    for (let vz = from; vz < to; vz += 200 + rand() * 90) {
      for (const side of [-1, 1] as const) {
        if (rand() < 0.2) continue;
        fillRow(vz - 45, vz + 45, side, FRONT1 + 1 + rand() * 4, [8, 11], (lot) => {
          const x = lot.rand();
          const sahel = SAHEL.includes(lot.leg);
          if (sahel && x < 0.6) return (b, l) => addBanco(b, l, l.leg === 'mali');
          if (x < 0.25) return (b, l) => addKiosk(b, l, shopSet(l.leg));
          if (x < 0.4) return (b, l) => addShopHouse(b, l, shopSet(l.leg), Math.floor(l.z / 53));
          return (b, l) => addBungalow(b, l);
        }, 0.75);
      }
    }
  }

  for (const [k, b] of batches) drawCalls += b.flush(scene, `roadside-towns-${k}`);
  if (import.meta.env.DEV) console.info('[roadside-towns] rejected', JSON.stringify(reject));
  return { buildings, drawCalls, placed };
}
