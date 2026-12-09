import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { terrainY } from '../world/ground-cover';
import { ROAD_HALF } from '../world/roads';
import { routePose } from '../world/route';
import type { FootprintGrid, Footprint, ShopFrontAnchor } from '../world/roadside-towns';
export type { Footprint };
import { adsFor, imageFor, type AdCity, type AdCreative, type AdManifest, type SlotType } from './manifest';
import { boardOffset, rotationAt } from './rotation';
import { ImpressionTracker, MAX_VIEW_DISTANCE } from './impressions';

/**
 * In-world ad slots: rotating LED billboards on poles, printed building banners on plain shop-house fronts.
 *
 * Draw-call budget: every LED screen on the route is ONE InstancedMesh sampling a shared ad atlas (per-instance
 * attributes pick the current/next creative and the wipe progress). Frames + poles are one InstancedMesh with three
 * material groups, the night halo is one more, and banners are one. About 6 draw calls for the whole route, culled
 * per city chunk so only the nearby city's boards are drawn.
 */

// ---------------------------------------------------------------------------------------------
// Where the boards go
// ---------------------------------------------------------------------------------------------

/** Route distances (z) to try for LED boards, per city. Alternating sides. */
export const BOARD_PLAN: Record<AdCity, number[]> = {
  lagos: [150, 300, 455, 610],
  seme: [860, 960, 1290, 1420],
  cotonou: [2250, 2360, 2480, 2590],
  lome: [3430, 3600, 3720, 3860],
  ouagadougou: [5060, 5170, 5280, 5380],
  accra: [6480, 6590, 6690, 6810],
  abidjan: [7980, 8090, 8200, 8310],
  monrovia: [9600, 9700, 9800, 9900],
  conakry: [10800, 10900, 11000],
  bamako: [11950, 12060, 12170, 12280],
  banjul: [13060, 13180, 13300],
  dakar: [14080, 14190, 14300, 14420],
};

/** Town extents (route z) where building banners may hang. */
const BANNER_TOWNS: { city: AdCity; z: number; half: number }[] = [
  { city: 'seme', z: 880, half: 120 },
  { city: 'cotonou', z: 2420, half: 230 },
  { city: 'lome', z: 3740, half: 220 },
  { city: 'ouagadougou', z: 5220, half: 230 },
  { city: 'accra', z: 6640, half: 230 },
  { city: 'abidjan', z: 8140, half: 240 },
  { city: 'monrovia', z: 9740, half: 200 },
  { city: 'conakry', z: 10900, half: 130 },
  { city: 'bamako', z: 12100, half: 230 },
  { city: 'banjul', z: 13180, half: 150 },
  { city: 'dakar', z: 14240, half: 220 },
];
const BANNERS_PER_TOWN = 6;

export const SCREEN_W = 10;
export const SCREEN_H = 5;
const SCREEN_Y = 8.2; // centre above ground
const TOE_IN = 0.5; // rad the board turns toward the road, facing oncoming drivers
const BANNER_W = 3.2;
const BANNER_H = 6.4;

export interface BoardSpot {
  city: AdCity;
  /** Route distance. */
  s: number;
  side: -1 | 1;
  x: number;
  y: number;
  z: number;
  yaw: number;
  /** Lateral distance from the road centre. */
  lat: number;
}

export interface BannerSpot {
  city: AdCity;
  s: number;
  x: number;
  y: number;
  z: number;
  yaw: number;
}

function footprintOf(cx: number, cz: number, yaw: number, halfW: number, halfD: number): Footprint {
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  const f: Footprint = { minX: Infinity, maxX: -Infinity, minZ: Infinity, maxZ: -Infinity };
  for (const [lx, lz] of [[-halfW, -halfD], [halfW, -halfD], [-halfW, halfD], [halfW, halfD]] as const) {
    // local X across the board, local Z out of the screen
    const x = cx + lx * c + lz * s;
    const z = cz - lx * s + lz * c;
    f.minX = Math.min(f.minX, x);
    f.maxX = Math.max(f.maxX, x);
    f.minZ = Math.min(f.minZ, z);
    f.maxZ = Math.max(f.maxZ, z);
  }
  return f;
}

/**
 * Pick board positions: for each planned spot, nudge along the road and outward until the board's footprint is clear
 * of every existing building, landmark, station and earlier board (grid), and off the beach.
 */
export function planBoards(grid: FootprintGrid, coastal: (z: number, dx: number) => boolean, placedFootprints: Footprint[] = []): BoardSpot[] {
  const spots: BoardSpot[] = [];
  for (const [city, list] of Object.entries(BOARD_PLAN) as [AdCity, number[]][]) {
    list.forEach((s0, i) => {
      const preferred: -1 | 1 = i % 2 === 0 ? 1 : -1;
      for (const side of [preferred, -preferred as -1 | 1]) {
        for (const ds of [0, 14, -14, 28, -28, 42, -42, 56, -56, 70]) {
          for (const lat of [ROAD_HALF + 4.6, ROAD_HALF + 3.4, ROAD_HALF + 7.2, ROAD_HALF + 10, ROAD_HALF + 13]) {
            const s = s0 + ds;
            if (spots.some((o) => Math.abs(o.s - s) < 45 && o.side === side) || spots.some((o) => Math.abs(o.s - s) < 22)) continue;
            if (coastal(s, side * lat) || coastal(s, side * (lat + 3))) continue;
            const pose = routePose(s, side * lat, 0);
            const yaw = pose.heading + Math.PI + side * TOE_IN;
            const f = footprintOf(pose.x, pose.z, yaw, SCREEN_W / 2 + 0.5, 0.9);
            if (grid.hits(f, 0.4)) continue;
            grid.add(f);
            placedFootprints.push(f);
            const y = Math.min(terrainY(s, side * (lat - 3)), terrainY(s, side * (lat + 3)));
            spots.push({ city, s, side, x: pose.x, y, z: pose.z, yaw, lat });
            return;
          }
        }
      }
    });
  }
  return spots;
}

/** Choose banner anchors per town: tall plain fronts, at least 36 m apart. */
export function planBanners(anchors: readonly ShopFrontAnchor[]): BannerSpot[] {
  const out: BannerSpot[] = [];
  for (const town of BANNER_TOWNS) {
    const inTown = anchors
      .filter((a) => Math.abs(a.z - town.z) < town.half && a.width >= BANNER_W + 1.4)
      .sort((a, b) => Math.abs(a.z - town.z) - Math.abs(b.z - town.z));
    const chosen: ShopFrontAnchor[] = [];
    for (const a of inTown) {
      if (chosen.length >= BANNERS_PER_TOWN) break;
      if (chosen.some((c) => Math.abs(c.z - a.z) < 36)) continue;
      chosen.push(a);
    }
    for (const a of chosen) {
      const ax = Math.cos(a.heading) * a.side;
      const az = -Math.sin(a.heading) * a.side;
      const lx = -0.08;
      out.push({
        city: town.city,
        s: a.z,
        x: a.x + ax * lx,
        y: a.y + a.height - 0.7 - BANNER_H / 2,
        z: a.zw + az * lx,
        yaw: a.heading - a.side * (Math.PI / 2),
      });
    }
  }
  return out;
}

// ---------------------------------------------------------------------------------------------
// Ad atlas: one canvas texture holding every creative, drawn from the manifest images
// ---------------------------------------------------------------------------------------------

export class AdAtlas {
  readonly canvas: HTMLCanvasElement;
  readonly texture: THREE.CanvasTexture;
  private g: CanvasRenderingContext2D;
  private cells = new Map<string, number>();
  readonly cols: number;
  readonly rows: number;

  constructor(
    private cellW: number,
    private cellH: number,
    width: number,
    height: number,
    private baseUrl: string,
  ) {
    this.canvas = document.createElement('canvas');
    this.canvas.width = width;
    this.canvas.height = height;
    this.g = this.canvas.getContext('2d')!;
    this.cols = Math.floor(width / cellW);
    this.rows = Math.floor(height / cellH);
    this.g.fillStyle = '#0a1526';
    this.g.fillRect(0, 0, width, height);
    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.anisotropy = 4;
    this.texture.generateMipmaps = true;
    this.texture.minFilter = THREE.LinearMipmapLinearFilter;
  }

  get capacity(): number {
    return this.cols * this.rows;
  }

  /** Cell index for an image path, loading it on first use. Returns 0 (placeholder) when the atlas is full. */
  cell(image: string, label: string): number {
    // TODO(video): support video ads later
    const hit = this.cells.get(image);
    if (hit !== undefined) return hit;
    if (this.cells.size >= this.capacity) return 0;
    const idx = this.cells.size;
    this.cells.set(image, idx);
    this.placeholder(idx, label);
    const img = new Image();
    img.decoding = 'async';
    if (/^https:/.test(image)) img.crossOrigin = 'anonymous';
    img.onload = () => {
      const [x, y] = this.origin(idx);
      this.g.clearRect(x, y, this.cellW, this.cellH);
      this.g.drawImage(img, x, y, this.cellW, this.cellH);
      this.texture.needsUpdate = true;
    };
    img.src = /^https:/.test(image) ? image : this.baseUrl + image;
    return idx;
  }

  private origin(idx: number): [number, number] {
    return [(idx % this.cols) * this.cellW, Math.floor(idx / this.cols) * this.cellH];
  }

  private placeholder(idx: number, label: string): void {
    const [x, y] = this.origin(idx);
    const g = this.g;
    g.fillStyle = '#14233b';
    g.fillRect(x, y, this.cellW, this.cellH);
    g.strokeStyle = '#f59e0b';
    g.lineWidth = Math.max(2, this.cellW / 120);
    g.strokeRect(x + 4, y + 4, this.cellW - 8, this.cellH - 8);
    g.fillStyle = '#fde68a';
    g.font = `800 ${Math.round(this.cellH / 9)}px sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(label.slice(0, 26), x + this.cellW / 2, y + this.cellH / 2);
    this.texture.needsUpdate = true;
  }
}

// ---------------------------------------------------------------------------------------------
// Screen material: unlit LED panel with per-instance creative pair + glowing wipe
// ---------------------------------------------------------------------------------------------

interface ScreenUniforms {
  uAtlas: { value: THREE.Texture };
  uGrid: { value: THREE.Vector2 };
  uBright: { value: number };
  uLed: { value: number };
  uTime: { value: number };
}

function screenMaterial(atlas: AdAtlas, led: boolean): { mat: THREE.MeshBasicMaterial; uniforms: ScreenUniforms } {
  const uniforms: ScreenUniforms = {
    uAtlas: { value: atlas.texture },
    uGrid: { value: new THREE.Vector2(atlas.cols, atlas.rows) },
    uBright: { value: 1 },
    uLed: { value: led ? 1 : 0 },
    uTime: { value: 0 },
  };
  const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, fog: true });
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 aAd;\nvarying vec4 vAd;\nvarying vec2 vAdUv;')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nvAd = aAd;\nvAdUv = uv;');
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
uniform sampler2D uAtlas; uniform vec2 uGrid; uniform float uBright; uniform float uLed; uniform float uTime;
varying vec4 vAd; varying vec2 vAdUv;
vec3 adCell(float idx, vec2 uv) {
  float col = mod(idx, uGrid.x);
  float row = floor(idx / uGrid.x);
  vec2 inset = clamp(uv, vec2(0.004), vec2(0.996));
  vec2 a = vec2((col + inset.x) / uGrid.x, 1.0 - (row + 1.0 - inset.y) / uGrid.y);
  return texture2D(uAtlas, a).rgb;
}`,
      )
      .replace(
        '#include <map_fragment>',
        `{
  float mixT = vAd.z;
  // Diagonal wipe from left to right with a hot glowing edge.
  float edge = vAdUv.x + (vAdUv.y - 0.5) * 0.22;
  float front = mixT * 1.36 - 0.12;
  vec3 cur = adCell(vAd.x, vAdUv);
  vec3 nxt = adCell(vAd.y, vAdUv);
  vec3 col = mixT > 0.0 ? mix(cur, nxt, step(edge, front)) : cur;
  float band = mixT > 0.0 && mixT < 1.0 ? exp(-abs(edge - front) * 26.0) : 0.0;
  col += band * vec3(1.0, 0.86, 0.55) * 1.4;
  // LED pixel grid, faded out where it would shimmer (distance)
  vec2 px = vAdUv * vec2(192.0, 96.0);
  vec2 cell = abs(fract(px) - 0.5);
  float dotMask = 1.0 - smoothstep(0.32, 0.5, max(cell.x, cell.y));
  float fw = fwidth(px.x);
  float ledAmt = uLed * clamp(1.2 - fw * 2.2, 0.0, 1.0);
  col *= mix(1.0, 0.7 + 0.42 * dotMask, ledAmt);
  diffuseColor.rgb = col * uBright;
}`,
      );
  };
  mat.customProgramCacheKey = () => (led ? 'chidima-led-screen' : 'chidima-banner');
  return { mat, uniforms };
}

// ---------------------------------------------------------------------------------------------
// Geometry
// ---------------------------------------------------------------------------------------------

function box(w: number, h: number, d: number, x: number, y: number, z: number): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(w, h, d);
  g.translate(x, y, z);
  return g;
}

/** Board frame in local space (origin on the ground, screen facing +Z). Groups: 0 steel, 1 accent trim, 2 lamps. */
function frameGeometry(): THREE.BufferGeometry {
  const steel = [
    box(SCREEN_W + 0.5, SCREEN_H + 0.5, 0.5, 0, SCREEN_Y, -0.3), // cabinet
    box(0.55, SCREEN_Y - SCREEN_H / 2 + 1.2, 0.55, -3.0, (SCREEN_Y - SCREEN_H / 2 - 1.2) / 2, -0.45),
    box(0.55, SCREEN_Y - SCREEN_H / 2 + 1.2, 0.55, 3.0, (SCREEN_Y - SCREEN_H / 2 - 1.2) / 2, -0.45),
    box(6.5, 0.24, 0.24, 0, 2.9, -0.45), // brace
    box(SCREEN_W + 0.3, 0.08, 0.9, 0, SCREEN_Y - SCREEN_H / 2 - 0.35, 0.25), // catwalk
    box(SCREEN_W + 0.3, 0.05, 0.05, 0, SCREEN_Y - SCREEN_H / 2 + 0.25, 0.68), // rail
    box(1.3, 0.5, 0.6, -3.0, 0.0, -0.45), // footings
    box(1.3, 0.5, 0.6, 3.0, 0.0, -0.45),
  ];
  const accent = [
    box(SCREEN_W + 0.6, 0.16, 0.56, 0, SCREEN_Y + SCREEN_H / 2 + 0.22, -0.28),
    box(SCREEN_W + 0.6, 0.12, 0.56, 0, SCREEN_Y - SCREEN_H / 2 - 0.2, -0.28),
    box(0.14, SCREEN_H + 0.5, 0.56, -(SCREEN_W / 2 + 0.3), SCREEN_Y, -0.28),
    box(0.14, SCREEN_H + 0.5, 0.56, SCREEN_W / 2 + 0.3, SCREEN_Y, -0.28),
  ];
  const lamps = [-3.4, 0, 3.4].map((x) => box(0.5, 0.16, 0.22, x, SCREEN_Y + SCREEN_H / 2 + 0.42, 0.25));
  const parts = [mergeGeometries(steel), mergeGeometries(accent), mergeGeometries(lamps)];
  const merged = mergeGeometries(parts, true);
  [...steel, ...accent, ...lamps, ...parts].forEach((g) => g.dispose());
  return merged;
}

/** Glow ring for night: transparent over the screen itself, soft light spilling past the frame edges. */
const GLOW_SCALE_X = 1.5;
const GLOW_SCALE_Y = 1.9;
function glowTexture(): THREE.CanvasTexture {
  const W = 192;
  const H = 128;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d')!;
  const img = g.createImageData(W, H);
  const hx = 0.5 / GLOW_SCALE_X; // screen half-size in glow-plane UV units
  const hy = 0.5 / GLOW_SCALE_Y;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const u = Math.abs((x + 0.5) / W - 0.5);
      const v = Math.abs((y + 0.5) / H - 0.5);
      const dx = Math.max(0, u - hx) / (0.5 - hx);
      const dy = Math.max(0, v - hy) / (0.5 - hy);
      const d = Math.min(1, Math.hypot(dx, dy));
      const inside = u < hx && v < hy;
      const a = inside ? 0.06 : Math.pow(1 - d, 1.7) * 0.9;
      const i = (y * W + x) * 4;
      img.data[i] = 255;
      img.data[i + 1] = 255;
      img.data[i + 2] = 255;
      img.data[i + 3] = Math.round(a * 255);
    }
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// ---------------------------------------------------------------------------------------------
// The system
// ---------------------------------------------------------------------------------------------

interface BoardRuntime {
  spot: BoardSpot;
  ads: AdCreative[];
  cells: number[];
  durations: number[];
  offset: number;
  normal: THREE.Vector3;
  center: THREE.Vector3;
}

interface BannerRuntime {
  spot: BannerSpot;
  ad: AdCreative | null;
  center: THREE.Vector3;
  normal: THREE.Vector3;
}

export interface AdWorld {
  boards: number;
  banners: number;
  drawCalls: number;
  update: (timeSec: number, night: number, camera: THREE.Camera, dt: number) => void;
  impressions: ImpressionTracker;
  /** QA: what each board is showing now. */
  debug: () => { city: AdCity; s: number; ad: string; next: string; mix: number }[];
}

export interface AdWorldOptions {
  manifest: AdManifest;
  /** From planBoards / planBanners (placed synchronously with the towns so grass avoids them). */
  boardSpots: BoardSpot[];
  bannerSpots: BannerSpot[];
  baseUrl: string;
  now?: Date;
  /** Smaller atlas cells on phones. */
  lowRes?: boolean;
  impressions?: ImpressionTracker;
}

const CITY_CHUNKS = true;

export function buildAdWorld(scene: THREE.Scene, opts: AdWorldOptions): AdWorld {
  const now = opts.now ?? new Date();
  const low = !!opts.lowRes;
  const wide = new AdAtlas(low ? 256 : 512, low ? 128 : 256, low ? 1024 : 2048, low ? 1024 : 2048, opts.baseUrl);
  const tall = new AdAtlas(low ? 128 : 256, low ? 256 : 512, low ? 1024 : 2048, low ? 512 : 1024, opts.baseUrl);
  const impressions = opts.impressions ?? new ImpressionTracker();

  const { boardSpots, bannerSpots } = opts;

  const pick = (slot: SlotType, city: AdCity) => adsFor(opts.manifest, slot, city, now);

  const boards: BoardRuntime[] = boardSpots.map((spot, k) => {
    const ads = pick('led-billboard', spot.city);
    const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), spot.yaw);
    return {
      spot,
      ads,
      cells: ads.map((a) => wide.cell(imageFor(a, 'led-billboard'), a.advertiser)),
      durations: ads.map((a) => a.durationSec),
      offset: boardOffset(k, 7),
      normal: new THREE.Vector3(0, 0, 1).applyQuaternion(q),
      center: new THREE.Vector3(spot.x, spot.y + SCREEN_Y, spot.z),
    };
  });

  const bannerCount = new Map<AdCity, number>();
  const banners: BannerRuntime[] = bannerSpots.map((spot) => {
    const ads = pick('building-banner', spot.city);
    const i = bannerCount.get(spot.city) ?? 0;
    bannerCount.set(spot.city, i + 1);
    const ad = ads.length ? ads[i % ads.length] : null;
    const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), spot.yaw);
    return { spot, ad, center: new THREE.Vector3(spot.x, spot.y, spot.z), normal: new THREE.Vector3(0, 0, 1).applyQuaternion(q) };
  });

  // --- meshes, grouped per city so off-screen cities are frustum-culled -------------------------
  const screenGeo = new THREE.PlaneGeometry(SCREEN_W, SCREEN_H);
  screenGeo.translate(0, SCREEN_Y, 0.02);
  const haloGeo = new THREE.PlaneGeometry(SCREEN_W * GLOW_SCALE_X, SCREEN_H * GLOW_SCALE_Y);
  haloGeo.translate(0, SCREEN_Y, 0.1);
  const bannerGeo = new THREE.PlaneGeometry(BANNER_W, BANNER_H);
  const frameGeo = frameGeometry();

  const screen = screenMaterial(wide, true);
  const print = screenMaterial(tall, false);
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x2b3442, roughness: 0.55, metalness: 0.55 });
  const accentMat = new THREE.MeshStandardMaterial({ color: 0xff6a13, emissive: 0xff6a13, emissiveIntensity: 0.25, roughness: 0.4, metalness: 0.2 });
  const lampMat = new THREE.MeshStandardMaterial({ color: 0xfff7d6, emissive: 0xfff1c2, emissiveIntensity: 0.2, roughness: 0.3 });
  const haloMat = new THREE.MeshBasicMaterial({
    map: glowTexture(),
    color: 0xcfe6ff,
    transparent: true,
    toneMapped: false,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: true,
  });

  type Chunk = { screens: THREE.InstancedMesh; frames: THREE.InstancedMesh; halos: THREE.InstancedMesh; ad: THREE.InstancedBufferAttribute; members: number[] };
  const chunks: Chunk[] = [];
  const byCity = new Map<string, number[]>();
  boards.forEach((b, i) => {
    const key = CITY_CHUNKS ? b.spot.city : 'all';
    const list = byCity.get(key) ?? [];
    list.push(i);
    byCity.set(key, list);
  });
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const p = new THREE.Vector3();
  const one = new THREE.Vector3(1, 1, 1);
  let drawCalls = 0;
  for (const [city, members] of byCity) {
    const n = members.length;
    const geo = screenGeo.clone();
    const ad = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4);
    ad.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('aAd', ad);
    const screens = new THREE.InstancedMesh(geo, screen.mat, n);
    const frames = new THREE.InstancedMesh(frameGeo, [steelMat, accentMat, lampMat], n);
    const halos = new THREE.InstancedMesh(haloGeo, haloMat, n);
    members.forEach((bi, j) => {
      const s = boards[bi].spot;
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), s.yaw);
      m.compose(p.set(s.x, s.y, s.z), q, one);
      screens.setMatrixAt(j, m);
      frames.setMatrixAt(j, m);
      halos.setMatrixAt(j, m);
    });
    for (const im of [screens, frames, halos]) {
      im.instanceMatrix.needsUpdate = true;
      im.computeBoundingSphere();
      im.name = `led-billboards-${city}`;
      im.matrixAutoUpdate = false;
      im.updateMatrix();
    }
    frames.castShadow = true;
    frames.receiveShadow = true;
    halos.renderOrder = 2;
    halos.visible = false;
    scene.add(screens, frames, halos);
    drawCalls += 1 + 3 + 1;
    chunks.push({ screens, frames, halos, ad, members });
  }

  if (banners.length) {
    const geo = bannerGeo.clone();
    const ad = new THREE.InstancedBufferAttribute(new Float32Array(banners.length * 4), 4);
    banners.forEach((b, i) => {
      const cell = b.ad ? tall.cell(imageFor(b.ad, 'building-banner'), b.ad.advertiser) : 0;
      ad.setXYZW(i, cell, cell, 0, 0);
    });
    geo.setAttribute('aAd', ad);
    const mesh = new THREE.InstancedMesh(geo, print.mat, banners.length);
    banners.forEach((b, i) => {
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), b.spot.yaw);
      m.compose(p.set(b.spot.x, b.spot.y, b.spot.z), q, one);
      mesh.setMatrixAt(i, m);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
    mesh.name = 'building-banners';
    scene.add(mesh);
    drawCalls += 1;
  }

  // --- per-frame update ---------------------------------------------------------------------------
  const frustum = new THREE.Frustum();
  const pv = new THREE.Matrix4();
  const toCam = new THREE.Vector3();
  let sampleAcc = 0;
  let flushAcc = 0;
  const frames: { index: number; next: number; mix: number; sequence: number }[] = boards.map(() => ({ index: 0, next: 0, mix: 0, sequence: 0 }));

  function update(timeSec: number, night: number, camera: THREE.Camera, dt: number): void {
    const camPos = (camera as THREE.PerspectiveCamera).position;
    // LED screens are self-lit: a touch dimmer by day (so they sit in the sunlit scene), full at night.
    screen.uniforms.uBright.value = 0.92 + night * 0.18;
    screen.uniforms.uTime.value = timeSec;
    // Printed banners follow daylight; at night they are only lit by a little street spill.
    print.uniforms.uBright.value = 0.9 - night * 0.62;
    accentMat.emissiveIntensity = 0.25 + night * 1.6;
    lampMat.emissiveIntensity = 0.2 + night * 2.4;
    haloMat.opacity = night * 0.95;

    for (const chunk of chunks) {
      // Only animate cities near the camera; distant chunks keep their last frame (they are culled anyway).
      const first = boards[chunk.members[0]];
      const near = Math.abs(first.spot.z - camPos.z) < 900 || Math.abs(first.spot.s - camPos.z) < 900;
      chunk.halos.visible = night > 0.05;
      if (!near) continue;
      chunk.members.forEach((bi, j) => {
        const b = boards[bi];
        const f = rotationAt(timeSec, b.durations, b.offset);
        frames[bi] = f;
        const cur = b.cells[f.index] ?? 0;
        const nxt = b.cells[f.next] ?? cur;
        chunk.ad.setXYZW(j, cur, nxt, f.mix, 0);
      });
      chunk.ad.needsUpdate = true;
    }

    // Impressions, sampled at 5 Hz.
    sampleAcc += dt;
    flushAcc += dt;
    if (sampleAcc >= 0.2) {
      const step = sampleAcc;
      sampleAcc = 0;
      pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      frustum.setFromProjectionMatrix(pv);
      boards.forEach((b, bi) => {
        const ad = b.ads[frames[bi].index];
        if (!ad) return;
        const visible = isViewed(b.center, b.normal);
        impressions.observe(`b${bi}`, frames[bi].sequence, ad.id, b.spot.city, visible, step);
      });
      banners.forEach((b, i) => {
        if (!b.ad) return;
        impressions.observe(`n${i}`, Math.floor(timeSec / 8), b.ad.id, b.spot.city, isViewed(b.center, b.normal), step);
      });
    }
    if (flushAcc > 15) {
      flushAcc = 0;
      impressions.flush();
    }

    function isViewed(center: THREE.Vector3, normal: THREE.Vector3): boolean {
      const d = center.distanceTo(camPos);
      if (d > MAX_VIEW_DISTANCE) return false;
      toCam.subVectors(camPos, center).normalize();
      if (toCam.dot(normal) < 0.15) return false;
      return frustum.containsPoint(center);
    }
  }

  if (typeof window !== 'undefined') {
    window.addEventListener('pagehide', () => impressions.flush());
  }

  return {
    boards: boards.length,
    banners: banners.length,
    drawCalls,
    update,
    impressions,
    debug: () =>
      boards.map((b, i) => ({ city: b.spot.city, s: Math.round(b.spot.s), ad: b.ads[frames[i].index]?.id ?? '-', next: b.ads[frames[i].next]?.id ?? '-', mix: +frames[i].mix.toFixed(2) })),
  };
}
