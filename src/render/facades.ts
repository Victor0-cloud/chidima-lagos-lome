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
  const g = c.getContext('2d')!;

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

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  cache.set(key, tex);
  return tex;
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
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d')!;
  g.fillStyle = green ? '#4b7a42' : '#b27844';
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 140; i++) {
    g.fillStyle = green ? (i % 2 ? '#5c8d52' : '#3a6234') : i % 2 ? '#c9915a' : '#966134';
    g.fillRect((i * 47) % 256, (i * 91) % 256, 6 + (i % 5), 4);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(18, 18);
  return tex;
}
