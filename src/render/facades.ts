import * as THREE from 'three';

const cache = new Map<string, THREE.CanvasTexture>();

const WALLS = ['#f4a261', '#e07a4c', '#2a9d8f', '#f2cc8f', '#8fb8e8', '#f7f3ea', '#e9c46a', '#d4a373'];

export function wallColor(i: number): string {
  return WALLS[Math.abs(i) % WALLS.length];
}

/** Shop front with a painted name. Cached so a street of stalls does not rebuild the same canvas. */
export function facadeTexture(wall: string, shop: string): THREE.CanvasTexture {
  const key = `${wall}|${shop}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d')!;
  g.fillStyle = wall;
  g.fillRect(0, 0, 256, 256);
  g.fillStyle = 'rgba(20,35,59,0.18)';
  for (let y = 0; y < 256; y += 32) g.fillRect(0, y, 256, 2);
  g.fillStyle = '#14233b';
  g.fillRect(18, 150, 220, 78);
  g.fillStyle = '#fff8ec';
  g.font = 'bold 28px sans-serif';
  g.textAlign = 'center';
  g.fillText(shop, 128, 198);
  g.fillStyle = '#9ad0f5';
  for (let x = 28; x < 220; x += 48) {
    g.fillStyle = (x / 48) % 2 === 0 ? '#d7ecff' : '#8fb6d6';
    g.fillRect(x, 36, 36, 48);
    g.fillStyle = '#fff4cc';
    g.fillRect(x + 6, 48, 10, 16);
  }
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
  g.fillStyle = '#3c4148';
  g.fillRect(0, 0, 256, 512);
  g.fillStyle = '#5c636c';
  for (let i = 0; i < 80; i++) {
    g.fillRect(Math.random() * 256, Math.random() * 512, 2, 2);
  }
  g.fillStyle = '#f8fafc';
  g.fillRect(6, 0, 6, 512);
  g.fillRect(244, 0, 6, 512);
  g.fillStyle = '#f5d90a';
  g.fillRect(124, 0, 4, 512);
  g.fillRect(132, 0, 4, 512);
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
  g.fillStyle = '#2c3036';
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
  g.fillStyle = green ? '#3f6b3a' : '#a56b3c';
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 140; i++) {
    g.fillStyle = green ? (i % 2 ? '#4e8046' : '#2f522c') : i % 2 ? '#c48a52' : '#8a542c';
    g.fillRect((i * 47) % 256, (i * 91) % 256, 6 + (i % 5), 4);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(18, 18);
  return tex;
}
