import * as THREE from 'three';
import type { CountryId } from '../core/types';
import type { CameraAngleId } from './travel-camera';
import { createSnapChidima, createSnapUju } from './snap-characters';

export interface SnapRenderOptions {
  countryId: CountryId;
  countryName: string;
  city: string;
  landmark: string;
  day: number;
  angle: CameraAngleId;
  sunset?: boolean;
}

const COUNTRY_FLAGS: Record<CountryId, string> = {
  nigeria: '🇳🇬',
  benin: '🇧🇯',
  togo: '🇹🇬',
  burkina: '🇧🇫',
  ghana: '🇬🇭',
  cote: '🇨🇮',
  liberia: '🇱🇷',
  guinea: '🇬🇳',
  mali: '🇲🇱',
  gambia: '🇬🇲',
  senegal: '🇸🇳',
};

function makeCountryFlagTex(c: CountryId): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = 180;
  cv.height = 120;
  const g = cv.getContext('2d')!;
  if (c === 'ghana') {
    g.fillStyle = '#ce1126'; g.fillRect(0, 0, 180, 40);
    g.fillStyle = '#fcd116'; g.fillRect(0, 40, 180, 40);
    g.fillStyle = '#006b3f'; g.fillRect(0, 80, 180, 40);
    g.fillStyle = '#111111';
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 15 : 6;
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      if (i === 0) g.moveTo(90 + Math.cos(a) * r, 60 + Math.sin(a) * r);
      else g.lineTo(90 + Math.cos(a) * r, 60 + Math.sin(a) * r);
    }
    g.closePath();
    g.fill();
  } else if (c === 'burkina') {
    g.fillStyle = '#ef2b2d'; g.fillRect(0, 0, 180, 60);
    g.fillStyle = '#009e49'; g.fillRect(0, 60, 180, 60);
    g.fillStyle = '#fcd116';
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 16 : 6.5;
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      if (i === 0) g.moveTo(90 + Math.cos(a) * r, 60 + Math.sin(a) * r);
      else g.lineTo(90 + Math.cos(a) * r, 60 + Math.sin(a) * r);
    }
    g.closePath();
    g.fill();
  } else if (c === 'cote') {
    g.fillStyle = '#f77f00'; g.fillRect(0, 0, 60, 120);
    g.fillStyle = '#ffffff'; g.fillRect(60, 0, 60, 120);
    g.fillStyle = '#009e60'; g.fillRect(120, 0, 60, 120);
  } else if (c === 'liberia') {
    for (let i = 0; i < 11; i++) {
      g.fillStyle = i % 2 === 0 ? '#bf0a30' : '#ffffff';
      g.fillRect(0, (i * 120) / 11, 180, 120 / 11 + 1);
    }
    g.fillStyle = '#002868';
    g.fillRect(0, 0, 68, (5 * 120) / 11);
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.arc(34, 27, 13, 0, Math.PI * 2);
    g.fill();
  } else {
    g.fillStyle = '#008751'; g.fillRect(0, 0, 60, 120);
    g.fillStyle = '#ffffff'; g.fillRect(60, 0, 60, 120);
    g.fillStyle = '#008751'; g.fillRect(120, 0, 60, 120);
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeCobbleFloorTex(sand: boolean): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = 512;
  cv.height = 512;
  const g = cv.getContext('2d')!;
  if (sand) {
    g.fillStyle = '#efd298';
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 1400; i++) {
      g.fillStyle = i % 2 === 0 ? 'rgba(217,172,102,0.35)' : 'rgba(255,244,214,0.35)';
      g.fillRect((i * 73) % 512, (i * 137) % 512, 4, 3);
    }
  } else {
    g.fillStyle = '#8b7e72';
    g.fillRect(0, 0, 512, 512);
    for (let row = 0; row < 16; row++) {
      const off = (row % 2) * 16;
      for (let col = 0; col < 16; col++) {
        const shade = 126 + ((row * 17 + col * 31) % 38);
        g.fillStyle = `rgb(${shade + 8}, ${shade}, ${shade - 10})`;
        g.beginPath();
        g.roundRect(col * 32 + off - 12, row * 32 + 2, 28, 28, 5);
        g.fill();
      }
    }
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 5);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeSignTexture(title: string, sub: string, stoneStyle: boolean): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = 320;
  cv.height = 200;
  const g = cv.getContext('2d')!;
  g.fillStyle = stoneStyle ? '#e7dcc8' : '#78350f';
  g.fillRect(0, 0, 320, 200);
  g.strokeStyle = stoneStyle ? '#475569' : '#facc15';
  g.lineWidth = 8;
  g.strokeRect(8, 8, 304, 184);
  g.fillStyle = stoneStyle ? '#1e293b' : '#fffbeb';
  g.font = '900 32px Georgia, serif';
  g.textAlign = 'center';
  g.fillText(title, 160, 80);
  g.font = '700 22px Georgia, serif';
  g.fillText(sub, 160, 126);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeLighthouseStripeTex(): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = 128;
  cv.height = 512;
  const g = cv.getContext('2d')!;
  for (let i = 0; i < 8; i++) {
    g.fillStyle = i % 2 === 0 ? '#dc2626' : '#f8fafc';
    g.fillRect(0, i * 64, 128, 64);
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function addPalm(scene: THREE.Scene, x: number, y: number, z: number, scale = 1): void {
  const grp = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14 * scale, 0.24 * scale, 4.6 * scale, 8),
    new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.9 }),
  );
  trunk.position.y = 2.3 * scale;
  trunk.rotation.z = x < 0 ? -0.14 : 0.14;
  grp.add(trunk);

  const leafMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.7 });
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const frond = new THREE.Mesh(new THREE.ConeGeometry(0.45 * scale, 2.3 * scale, 5), leafMat);
    frond.position.set(Math.cos(a) * 0.9 * scale, 4.4 * scale, Math.sin(a) * 0.9 * scale);
    frond.rotation.z = -Math.cos(a) * 1.1;
    frond.rotation.x = Math.sin(a) * 1.1;
    grp.add(frond);
  }
  grp.position.set(x, y, z);
  scene.add(grp);
}

function addStylizedOrangeSuv(scene: THREE.Scene, x: number, z: number, yaw: number): void {
  const suv = new THREE.Group();
  const bodyPaint = new THREE.MeshPhysicalMaterial({
    color: 0xff4d12,
    roughness: 0.18,
    metalness: 0.15,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
  });
  const glass = new THREE.MeshPhysicalMaterial({
    color: 0x0f172a,
    roughness: 0.08,
    metalness: 0.2,
    clearcoat: 1.0,
  });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.85 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.2 });

  const lower = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.66, 3.85), bodyPaint);
  lower.position.y = 0.62;
  lower.castShadow = true;
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.56, 2.05), glass);
  cabin.position.set(0, 1.16, -0.2);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.09, 2.1), bodyPaint);
  roof.position.set(0, 1.46, -0.2);
  const grille = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.26, 0.08), tireMat);
  grille.position.set(0, 0.64, 1.94);

  const headMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfef9c3, emissiveIntensity: 1.2 });
  for (const s of [-1, 1]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.08), headMat);
    hl.position.set(s * 0.62, 0.68, 1.94);
    suv.add(hl);
    for (const wz of [1.22, -1.2]) {
      const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.24, 16), tireMat);
      tire.rotation.z = Math.PI / 2;
      tire.position.set(s * 0.88, 0.35, wz);
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.26, 12), rimMat);
      rim.rotation.z = Math.PI / 2;
      rim.position.set(s * 0.88, 0.35, wz);
      suv.add(tire, rim);
    }
  }

  suv.add(lower, cabin, roof, grille);
  suv.position.set(x, 0, z);
  suv.rotation.y = yaw;
  scene.add(suv);
}

function addBackdropForCountry(scene: THREE.Scene, opts: SnapRenderOptions): void {
  const showSuv = opts.angle === 'beside-suv' || opts.angle === 'landmark-panorama' || opts.countryId === 'liberia';
  if (showSuv) {
    addStylizedOrangeSuv(scene, 1.95, -2.55, -0.45);
  }

  // Flag mast centered behind the characters
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.06, 6.2, 8),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.7, roughness: 0.3 }),
  );
  pole.position.set(-0.2, 3.1, -6.5);
  const flag = new THREE.Mesh(
    new THREE.PlaneGeometry(1.7, 1.1),
    new THREE.MeshStandardMaterial({ map: makeCountryFlagTex(opts.countryId), side: THREE.DoubleSide, roughness: 0.6 }),
  );
  flag.position.set(0.66, 5.45, -6.5);
  scene.add(pole, flag);

  if (opts.countryId === 'ghana') {
    // James Fort (1673) cream weathered stone fortress left
    const fortMat = new THREE.MeshStandardMaterial({ color: 0xe2d4ba, roughness: 0.88 });
    const wall = new THREE.Mesh(new THREE.BoxGeometry(6.8, 4.2, 2.4), fortMat);
    wall.position.set(-3.2, 2.1, -7.8);
    const towerL = new THREE.Mesh(new THREE.BoxGeometry(2.4, 5.1, 2.6), fortMat);
    towerL.position.set(-5.8, 2.55, -7.4);
    for (let m = -6; m <= 0; m += 0.9) {
      const merlon = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.45, 0.45), fortMat);
      merlon.position.set(m, 4.42, -6.7);
      scene.add(merlon);
    }
    scene.add(wall, towerL);

    // Jamestown Lighthouse (1932) tapered red & white horizontal stripes right
    const lh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.75, 1.18, 6.8, 20),
      new THREE.MeshStandardMaterial({ map: makeLighthouseStripeTex(), roughness: 0.55 }),
    );
    lh.position.set(2.8, 3.4, -7.2);
    const beacon = new THREE.Mesh(
      new THREE.CylinderGeometry(0.55, 0.55, 0.85, 14),
      new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfacc15, emissiveIntensity: 1.1 }),
    );
    beacon.position.set(2.8, 7.1, -7.2);
    const cap = new THREE.Mesh(
      new THREE.ConeGeometry(0.72, 0.75, 14),
      new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.5 }),
    );
    cap.position.set(2.8, 7.85, -7.2);
    scene.add(lh, beacon, cap);

    // Coastal Atlantic Ocean + painted Ga Mashie fishing canoes right
    const sea = new THREE.Mesh(
      new THREE.PlaneGeometry(36, 18),
      new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.25, metalness: 0.1 }),
    );
    sea.rotation.x = -Math.PI / 2;
    sea.position.set(6, -0.02, -14);
    scene.add(sea);

    [0xea580c, 0x0284c7, 0xfacc15].forEach((cHex, i) => {
      const boat = new THREE.Mesh(
        new THREE.BoxGeometry(0.62, 0.34, 2.2),
        new THREE.MeshStandardMaterial({ color: cHex, roughness: 0.65 }),
      );
      boat.position.set(2.5 + i * 0.75, 0.16, -4.6 - i * 0.4);
      boat.rotation.y = 0.75;
      scene.add(boat);
    });

    // JAMES FORT stone signboard left foreground
    const plaque = new THREE.Mesh(
      new THREE.BoxGeometry(1.35, 1.1, 0.24),
      new THREE.MeshStandardMaterial({ map: makeSignTexture('JAMES FORT', 'JAMESTOWN · ACCRA', true), roughness: 0.75 }),
    );
    plaque.position.set(-1.65, 0.58, -1.8);
    plaque.rotation.y = 0.28;
    scene.add(plaque);

    addPalm(scene, -4.2, 0, -4.6, 1.1);
    addPalm(scene, 4.4, 0, -5.2, 1.15);
  } else if (opts.countryId === 'burkina') {
    const stone = new THREE.MeshStandardMaterial({ color: 0xf3ead8, roughness: 0.65 });
    const bronze = new THREE.MeshStandardMaterial({ color: 0xb45309, metalness: 0.7, roughness: 0.3 });
    for (const [sx, sz] of [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ]) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.45, 7.6, 0.45), stone);
      rib.position.set(sx * 0.8, 3.8, -8.5 + sz * 0.8);
      rib.rotation.z = sx * 0.1;
      scene.add(rib);
    }
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.28, 10, 20), bronze);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(0, 4.8, -8.5);
    const calabash = new THREE.Mesh(new THREE.SphereGeometry(1.15, 14, 10), bronze);
    calabash.scale.set(1.2, 0.75, 1.2);
    calabash.position.set(0, 7.2, -8.5);
    scene.add(ring, calabash);

    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(1.6, 1.0, 0.2),
      new THREE.MeshStandardMaterial({ map: makeSignTexture('OUAGADOUGOU', 'HÉROS NATIONAUX', false) }),
    );
    sign.position.set(-1.7, 0.55, -2.0);
    sign.rotation.y = 0.25;
    scene.add(sign);
  } else if (opts.countryId === 'cote') {
    // Atlantic surf + golden beach umbrellas + Assoyam Boutique Hotel backdrop
    const sea = new THREE.Mesh(
      new THREE.PlaneGeometry(42, 24),
      new THREE.MeshStandardMaterial({
        color: opts.sunset ? 0xd97706 : 0x0ea5e9,
        roughness: 0.18,
        metalness: 0.25,
      }),
    );
    sea.rotation.x = -Math.PI / 2;
    sea.position.set(0, -0.02, -16);
    scene.add(sea);

    const hotel = new THREE.Mesh(
      new THREE.BoxGeometry(4.8, 2.5, 2.2),
      new THREE.MeshStandardMaterial({ color: 0xfef7ed, roughness: 0.78 }),
    );
    hotel.position.set(-3.4, 1.25, -7.8);
    scene.add(hotel);

    [0xf97316, 0x0ea5e9, 0xec4899].forEach((cHex, i) => {
      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.05, 0.05, 2.2, 6),
        new THREE.MeshStandardMaterial({ color: 0x78350f }),
      );
      pole.position.set(1.8 + i * 1.4, 1.1, -5.0 - i * 0.4);
      const canopy = new THREE.Mesh(
        new THREE.ConeGeometry(1.15, 0.52, 12),
        new THREE.MeshStandardMaterial({ color: cHex, roughness: 0.6 }),
      );
      canopy.position.set(1.8 + i * 1.4, 2.25, -5.0 - i * 0.4);
      scene.add(pole, canopy);
    });

    if (opts.angle === 'dining-table') {
      const table = new THREE.Mesh(
        new THREE.CylinderGeometry(0.55, 0.55, 0.72, 14),
        new THREE.MeshStandardMaterial({ color: 0xfffbeb, roughness: 0.5 }),
      );
      table.position.set(0.0, 0.36, 0.42);
      scene.add(table);
    }

    addPalm(scene, -4.0, 0, -4.4, 1.2);
    addPalm(scene, 4.1, 0, -4.6, 1.15);
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(1.6, 1.0, 0.2),
      new THREE.MeshStandardMaterial({ map: makeSignTexture('ASSOYAM BEACH', 'GRAND-BASSAM', false) }),
    );
    sign.position.set(-1.7, 0.55, -2.0);
    sign.rotation.y = 0.25;
    scene.add(sign);
  } else {
    // Monrovia RV Camp & pan-African highway stops
    const camper = new THREE.Mesh(
      new THREE.BoxGeometry(4.4, 2.3, 2.0),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55 }),
    );
    camper.position.set(-3.2, 1.15, -7.2);
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(4.44, 0.35, 2.04),
      new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.5 }),
    );
    stripe.position.set(-3.2, 1.2, -7.2);
    scene.add(camper, stripe);
    addPalm(scene, -4.0, 0, -4.6, 1.1);
    addPalm(scene, 3.9, 0, -4.8, 1.15);
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(1.65, 1.0, 0.2),
      new THREE.MeshStandardMaterial({ map: makeSignTexture(opts.city.toUpperCase(), opts.countryName.toUpperCase(), false) }),
    );
    sign.position.set(-1.65, 0.55, -2.0);
    sign.rotation.y = 0.25;
    scene.add(sign);
  }
}

function drawSnapPhotoFrameOverlay(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  opts: SnapRenderOptions,
): void {
  const flag = COUNTRY_FLAGS[opts.countryId] ?? '🌍';
  // Clean camera viewfinder brackets in all 4 corners (leaves center 100% unobstructed)
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.lineWidth = Math.max(4, w * 0.008);
  ctx.lineCap = 'round';
  const m = w * 0.036;
  const arm = w * 0.065;
  const corners: [number, number, number, number][] = [
    [m, m, 1, 1],
    [w - m, m, -1, 1],
    [m, h - m, 1, -1],
    [w - m, h - m, -1, -1],
  ];
  for (const [cx, cy, dx, dy] of corners) {
    ctx.beginPath();
    ctx.moveTo(cx + dx * arm, cy);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx, cy + dy * arm);
    ctx.stroke();
  }

  // Top-left frosted badge: 📷 Snap Photo
  ctx.save();
  ctx.fillStyle = 'rgba(15, 23, 42, 0.56)';
  ctx.beginPath();
  ctx.roundRect(w * 0.065, h * 0.04, w * 0.265, h * 0.056, h * 0.028);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = `800 ${Math.round(w * 0.027)}px system-ui, sans-serif`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText('📷  Snap Photo', w * 0.088, h * 0.068);
  ctx.restore();

  // Top-right frosted location pill: Country + Flag & City
  ctx.save();
  const pillW = w * 0.27;
  const pillX = w - w * 0.065 - pillW;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.56)';
  ctx.beginPath();
  ctx.roundRect(pillX, h * 0.04, pillW, h * 0.078, h * 0.022);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'right';
  ctx.font = `900 ${Math.round(w * 0.026)}px system-ui, sans-serif`;
  ctx.fillText(`${opts.countryName} ${flag}`, w - w * 0.088, h * 0.068);
  ctx.fillStyle = '#fef08a';
  ctx.font = `700 ${Math.round(w * 0.022)}px system-ui, sans-serif`;
  ctx.fillText(`${opts.city} · Day ${opts.day}`, w - w * 0.088, h * 0.098);
  ctx.restore();

  // Bottom-right caption stamp ("Chidima & Uju at ...", never touching faces or sneakers!)
  ctx.save();
  const shortLandmark = opts.landmark.length > 26 ? `${opts.landmark.slice(0, 24)}…` : opts.landmark;
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
  ctx.font = `italic 800 ${Math.round(w * 0.029)}px Georgia, serif`;
  ctx.fillText('Chidima & Uju', w - w * 0.065 + 2, h * 0.905 + 2);
  ctx.fillText(`at ${shortLandmark}`, w - w * 0.065 + 2, h * 0.942 + 2);

  ctx.fillStyle = '#ffffff';
  ctx.fillText('Chidima & Uju', w - w * 0.065, h * 0.905);
  ctx.fillText(`at ${shortLandmark}`, w - w * 0.065, h * 0.942);

  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = Math.max(3, w * 0.005);
  ctx.beginPath();
  ctx.moveTo(w * 0.72, h * 0.96);
  ctx.quadraticCurveTo(w * 0.83, h * 0.952, w * 0.93, h * 0.962);
  ctx.stroke();
  ctx.restore();
}

export class SnapPhotoRenderer {
  private static outCanvas: HTMLCanvasElement | null = null;

  /**
   * Renders an isolated high-resolution CGI photograph of full-body Chidima & Uju standing in front
   * of the destination landmark using the shared WebGLRenderer without altering normal gameplay state.
   */
  static render(renderer: THREE.WebGLRenderer, opts: SnapRenderOptions, size = 760): string {
    const prevSize = new THREE.Vector2();
    renderer.getSize(prevSize);
    const prevPixelRatio = renderer.getPixelRatio();

    const studioScene = new THREE.Scene();
    const isSunset = !!opts.sunset;
    const isNightCamp = opts.countryId === 'liberia';
    const skyColor = isSunset ? 0xf59e0b : isNightCamp ? 0x1e3a8a : 0x38bdf8;
    studioScene.background = new THREE.Color(skyColor);
    studioScene.fog = new THREE.FogExp2(isSunset ? 0xfbbf24 : 0xbae6fd, 0.014);

    // Three-point animated-film studio lighting + contact shadows
    const hemi = new THREE.HemisphereLight(isSunset ? 0xfef3c7 : 0xe0f2fe, 0xb45309, isSunset ? 1.05 : 1.15);
    studioScene.add(hemi);

    const keyLight = new THREE.DirectionalLight(isSunset ? 0xffb36b : 0xfffbeb, isSunset ? 1.9 : 1.75);
    keyLight.position.set(3.8, 6.2, 5.4);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 25;
    keyLight.shadow.camera.left = -4;
    keyLight.shadow.camera.right = 4;
    keyLight.shadow.camera.top = 4;
    keyLight.shadow.camera.bottom = -1;
    keyLight.shadow.bias = -0.0005;
    studioScene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(isSunset ? 0xf97316 : 0xfef08a, 0.95);
    rimLight.position.set(-4.0, 4.5, -5.0);
    studioScene.add(rimLight);

    // Ground plaza receiving soft grounded shoe shadows
    const sandFloor = opts.countryId === 'cote' || opts.countryId === 'togo' || opts.countryId === 'liberia';
    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(18, 36),
      new THREE.MeshStandardMaterial({ map: makeCobbleFloorTex(sandFloor), roughness: 0.85 }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    studioScene.add(floor);

    // Full-body stylized Chidima (girl) & Uju (boy) standing side by side, head to toe
    const chidima = createSnapChidima();
    chidima.position.set(-0.48, 0, 0);
    chidima.rotation.y = 0.1;

    const uju = createSnapUju();
    uju.position.set(0.48, 0, 0.04);
    uju.rotation.y = -0.1;

    studioScene.add(chidima, uju);
    addBackdropForCountry(studioScene, opts);

    // Cinematic portrait camera framing complete bodies (y = 0 shoes to y = 1.48 bow/braids + landmark skyline!)
    const cam = new THREE.PerspectiveCamera(34, 1, 0.1, 80);
    if (opts.angle === 'landmark-panorama' || opts.angle === 'seaside-sunset') {
      cam.position.set(0, 1.02, 5.35);
      cam.lookAt(0, 0.95, -2.5);
    } else if (opts.angle === 'beside-suv') {
      cam.position.set(-0.25, 0.92, 4.75);
      cam.lookAt(0.25, 0.84, -1.5);
    } else {
      cam.position.set(0, 0.88, 4.25);
      cam.lookAt(0, 0.78, -2.0);
    }

    try {
      renderer.setPixelRatio(1);
      renderer.setSize(size, size, false);
      renderer.render(studioScene, cam);

      if (!this.outCanvas) this.outCanvas = document.createElement('canvas');
      this.outCanvas.width = size;
      this.outCanvas.height = size;
      const ctx = this.outCanvas.getContext('2d')!;
      ctx.drawImage(renderer.domElement, 0, 0, size, size);
      drawSnapPhotoFrameOverlay(ctx, size, size, opts);

      return this.outCanvas.toDataURL('image/jpeg', 0.84);
    } catch {
      return '';
    } finally {
      renderer.setPixelRatio(prevPixelRatio);
      renderer.setSize(Math.max(1, prevSize.x), Math.max(1, prevSize.y), false);
      studioScene.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        mats.forEach((m) => {
          if (!m) return;
          const std = m as THREE.MeshStandardMaterial;
          if (std.map) std.map.dispose();
          m.dispose();
        });
      });
    }
  }
}
