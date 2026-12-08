import * as THREE from 'three';

const cache = new Map<string, THREE.CanvasTexture>();

const WALLS = [
  '#f4a261',
  '#bae6fd',
  '#fde68a',
  '#bbf7d0',
  '#e76f51',
  '#2a9d8f',
  '#f8fafc',
  '#e9c46a',
  '#fbcfe8',
  '#93c5fd',
];

export function wallColor(i: number): string {
  return WALLS[Math.abs(i) % WALLS.length];
}

function paintFacade256x512(g: CanvasRenderingContext2D, wall: string, title: string): void {
  g.fillStyle = wall;
  g.fillRect(0, 0, 256, 512);

  // Corner pilasters & horizontal floor slab cornices
  g.fillStyle = 'rgba(15, 23, 42, 0.14)';
  g.fillRect(0, 0, 12, 512);
  g.fillRect(244, 0, 12, 512);
  for (let y = 0; y < 512; y += 110) {
    g.fillStyle = 'rgba(255, 255, 255, 0.45)';
    g.fillRect(0, y, 256, 8);
    g.fillStyle = 'rgba(15, 23, 42, 0.22)';
    g.fillRect(0, y + 8, 256, 5);
  }

  // Upper-floor multi-pane glass windows with white frames, mullions & AC units
  for (let row = 0; row < 3; row++) {
    const wy = 32 + row * 110;
    for (let col = 0; col < 3; col++) {
      const wx = 24 + col * 74;
      g.fillStyle = '#f1f5f9';
      g.fillRect(wx - 4, wy - 4, 58, 66);

      const wGrad = g.createLinearGradient(wx, wy, wx + 50, wy + 58);
      wGrad.addColorStop(0, '#0f172a');
      wGrad.addColorStop(0.5, '#1e3a8a');
      wGrad.addColorStop(1, '#0f172a');
      g.fillStyle = wGrad;
      g.fillRect(wx, wy, 50, 58);

      g.fillStyle = '#e2e8f0';
      g.fillRect(wx + 24, wy, 2, 58);
      g.fillRect(wx, wy + 28, 50, 2);

      if ((row + col) % 2 === 0) {
        g.fillStyle = '#cbd5e1';
        g.fillRect(wx + 8, wy + 64, 32, 16);
        g.fillStyle = '#334155';
        g.beginPath();
        g.arc(wx + 19, wy + 72, 6, 0, Math.PI * 2);
        g.fill();
      }
    }
  }

  // Ground-floor storefront frame + bright yellow shop signboard
  g.fillStyle = '#0f172a';
  g.fillRect(14, 368, 228, 144);
  g.fillStyle = '#facc15';
  g.fillRect(18, 372, 220, 32);
  g.fillStyle = '#111827';
  g.font = '900 13px system-ui, sans-serif';
  g.textAlign = 'center';
  g.fillText(title.slice(0, 24), 128, 393);

  // Left & Right blue glass shop display windows
  const sGrad = g.createLinearGradient(0, 408, 0, 510);
  sGrad.addColorStop(0, '#38bdf8');
  sGrad.addColorStop(1, '#0284c7');
  g.fillStyle = sGrad;
  g.fillRect(22, 414, 68, 78);
  g.fillRect(166, 414, 68, 78);
  g.strokeStyle = '#e2e8f0';
  g.lineWidth = 2;
  g.strokeRect(22, 414, 68, 78);
  g.strokeRect(166, 414, 68, 78);

  // Center wooden/glass entrance door with brass handle
  g.fillStyle = '#f8fafc';
  g.fillRect(100, 410, 56, 102);
  g.fillStyle = '#7c2d12';
  g.fillRect(104, 414, 48, 96);
  g.fillStyle = '#38bdf8';
  g.fillRect(110, 420, 16, 38);
  g.fillRect(130, 420, 16, 38);
  g.fillStyle = '#fbbf24';
  g.beginPath();
  g.arc(144, 466, 3.5, 0, Math.PI * 2);
  g.fill();
}

/**
 * Multi-storey West African building facade with floor bands, 3x3 reflective multi-pane windows,
 * window sills, split AC units, and a ground-floor shopfront with yellow signboard, display windows,
 * and wooden/glass entrance door. Cached per (wall, shop).
 */
export function facadeTexture(wall: string, shop: string): THREE.CanvasTexture {
  const title = shop.toUpperCase();
  const key = `${wall}|${title}`;
  const hit = cache.get(key);
  if (hit) return hit;

  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  paintFacade256x512(c.getContext('2d')!, wall, title);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  cache.set(key, tex);
  return tex;
}

export interface FacadeAtlasTile {
  mat: THREE.MeshStandardMaterial;
  u0: number;
  v0: number;
  u1: number;
  v1: number;
}

interface FacadeSheet {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  tex: THREE.CanvasTexture;
  mat: THREE.MeshStandardMaterial;
  nextSlot: number;
}

const ATLAS_W = 2048;
const ATLAS_H = 2048;
const TILE_W = 128;
const TILE_H = 256;
const ATLAS_COLS = ATLAS_W / TILE_W; // 16
const ATLAS_ROWS = ATLAS_H / TILE_H; // 8 -> 128 facades per 2048x2048 sheet
const facadeSheets: FacadeSheet[] = [];
const atlasTileCache = new Map<string, FacadeAtlasTile>();

function activeFacadeSheet(): FacadeSheet {
  const last = facadeSheets[facadeSheets.length - 1];
  if (last && last.nextSlot < ATLAS_COLS * ATLAS_ROWS) return last;
  const canvas = document.createElement('canvas');
  canvas.width = ATLAS_W;
  canvas.height = ATLAS_H;
  const ctx = canvas.getContext('2d')!;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.5,
    metalness: 0.06,
  });
  mat.name = `facade-atlas-${facadeSheets.length}`;
  const sheet: FacadeSheet = { canvas, ctx, tex, mat, nextSlot: 0 };
  facadeSheets.push(sheet);
  return sheet;
}

/**
 * Packs `(wall, shop)` into a shared 2048x2048 facade texture atlas so hundreds of painted shop-houses
 * across a road chunk share one single material and merge into one draw call.
 */
export function facadeAtlasEntry(wall: string, shop: string): FacadeAtlasTile {
  const title = shop.toUpperCase();
  const key = `${wall}|${title}`;
  const hit = atlasTileCache.get(key);
  if (hit) return hit;

  const sheet = activeFacadeSheet();
  const slot = sheet.nextSlot++;
  const col = slot % ATLAS_COLS;
  const row = Math.floor(slot / ATLAS_COLS);
  const px = col * TILE_W;
  const py = row * TILE_H;

  sheet.ctx.save();
  sheet.ctx.beginPath();
  sheet.ctx.rect(px, py, TILE_W, TILE_H);
  sheet.ctx.clip();
  sheet.ctx.translate(px, py);
  sheet.ctx.scale(TILE_W / 256, TILE_H / 512);
  paintFacade256x512(sheet.ctx, wall, title);
  sheet.ctx.restore();
  sheet.tex.needsUpdate = true;

  // 1px inner pad prevents adjacent facade bleeding under linear texture filtering
  const tile: FacadeAtlasTile = {
    mat: sheet.mat,
    u0: (px + 1) / ATLAS_W,
    u1: (px + TILE_W - 1) / ATLAS_W,
    v1: 1 - (py + 1) / ATLAS_H,
    v0: 1 - (py + TILE_H - 1) / ATLAS_H,
  };
  atlasTileCache.set(key, tile);
  return tile;
}

export function remapGeometryUvsToTile(
  geo: THREE.BufferGeometry,
  tile: Pick<FacadeAtlasTile, 'u0' | 'v0' | 'u1' | 'v1'>,
): THREE.BufferGeometry {
  const uv = geo.attributes.uv as THREE.BufferAttribute | undefined;
  if (!uv) return geo;
  const du = tile.u1 - tile.u0;
  const dv = tile.v1 - tile.v0;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, tile.u0 + uv.getX(i) * du, tile.v0 + uv.getY(i) * dv);
  }
  uv.needsUpdate = true;
  return geo;
}

export function facadeBoxMesh(w: number, h: number, d: number, wall: string, shop: string): THREE.Mesh {
  const tile = facadeAtlasEntry(wall, shop);
  const geo = remapGeometryUvsToTile(new THREE.BoxGeometry(w, h, d), tile);
  return new THREE.Mesh(geo, tile.mat);
}

export function roadTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const g = c.getContext('2d')!;
  g.fillStyle = '#2d3748';
  g.fillRect(0, 0, 256, 512);
  g.fillStyle = '#3b4659';
  for (let i = 0; i < 90; i++) {
    g.fillRect((i * 71) % 256, (i * 131) % 512, 2, 2);
  }
  g.fillStyle = '#f8fafc';
  g.fillRect(6, 0, 6, 512);
  g.fillRect(244, 0, 6, 512);
  g.fillStyle = '#facc15';
  g.fillRect(123, 0, 4, 512);
  g.fillRect(131, 0, 4, 512);
  g.fillStyle = '#f8fafc';
  for (let y = 20; y < 512; y += 64) {
    g.fillRect(62, y, 5, 34);
    g.fillRect(188, y, 5, 34);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  return tex;
}

/** Night dual carriageway: white dashes only. The day road keeps a yellow centre. */
export function nightRoadTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const g = c.getContext('2d')!;
  g.fillStyle = '#252c38';
  g.fillRect(0, 0, 256, 512);
  g.fillStyle = '#f8fafc';
  g.fillRect(8, 0, 5, 512);
  g.fillRect(243, 0, 5, 512);
  for (let y = 16; y < 512; y += 72) {
    g.fillRect(62, y, 6, 36);
    g.fillRect(124, y, 6, 36);
    g.fillRect(188, y, 6, 36);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  return tex;
}

export function earthTexture(green: boolean): THREE.CanvasTexture {
  if (green) return lushGrassTexture();
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d')!;
  g.fillStyle = '#b27844';
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 140; i++) {
    g.fillStyle = i % 2 ? '#c9915a' : '#966134';
    g.fillRect((i * 47) % 256, (i * 91) % 256, 6 + (i % 5), 4);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(18, 18);
  return tex;
}

/** Small deterministic PRNG so procedural textures look identical on every load. */
function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Bright, saturated tropical lawn grass (Ride Danfo's 0x5c8a47 lawn tone, with blade detail) for the Lagos city ground.
 */
export function lushGrassTexture(): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(grassCanvas(['#4f8f3a', '#5fa044', '#447f32', '#6cae4e', '#3d7330'], 11));
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(26, 26);
  tex.anisotropy = 8;
  return tex;
}

/**
 * Near-white grass detail texture (blades, clumps and soil specks in light greys/greens).
 * The route terrain multiplies it by per-vertex colours, so one texture can be laterite verge,
 * lush coastal grass or dry Sahel grass depending on where on the trip it is.
 */
export function grassDetailTexture(): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(grassCanvas(['#e9f2e2', '#f7fbf2', '#d5e3cc', '#ffffff', '#c7d8bd'], 23));
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  return tex;
}

function grassCanvas(palette: string[], seed: number): HTMLCanvasElement {
  const rand = seeded(seed);
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d')!;
  g.fillStyle = palette[0];
  g.fillRect(0, 0, 256, 256);
  // Soft mottled clumps
  for (let i = 0; i < 70; i++) {
    g.fillStyle = palette[1 + Math.floor(rand() * (palette.length - 1))];
    g.globalAlpha = 0.35 + rand() * 0.35;
    const x = rand() * 256;
    const y = rand() * 256;
    const r = 6 + rand() * 18;
    for (const [ox, oy] of [[0, 0], [256, 0], [-256, 0], [0, 256], [0, -256]]) {
      g.beginPath();
      g.ellipse(x + ox, y + oy, r, r * 0.7, rand() * Math.PI, 0, Math.PI * 2);
      g.fill();
    }
  }
  // Grass blades
  g.lineWidth = 1.2;
  for (let i = 0; i < 1400; i++) {
    g.strokeStyle = palette[Math.floor(rand() * palette.length)];
    g.globalAlpha = 0.55 + rand() * 0.45;
    const x = rand() * 256;
    const y = rand() * 256;
    const len = 3 + rand() * 6;
    const lean = (rand() - 0.5) * 3;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + lean, y - len);
    g.stroke();
  }
  // Tiny soil specks
  g.globalAlpha = 0.25;
  g.fillStyle = '#6b5a3a';
  for (let i = 0; i < 60; i++) g.fillRect(rand() * 256, rand() * 256, 1.5, 1.5);
  g.globalAlpha = 1;
  return c;
}
