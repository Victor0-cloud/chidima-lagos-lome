import * as THREE from 'three';

/**
 * Dedicated full-body stylized 3D CGI photo-mode character rigs for Chidima (girl) and Uju (boy),
 * faithfully matching the supplied visual references:
 * - Chidima: rainbow locs + purple bow, purple yellow-heart headphones, large purple eyes,
 *   orange star hoodie w/ purple pocket, purple cargo trousers w/ yellow straps, white/purple/yellow sneakers,
 *   purple backpack, cheerful wave & peace sign (✌️) standing head-to-toe.
 * - Uju: rainbow braided locs w/ gold braid cuffs, large purple eyes & freckles, neck lightning headphones,
 *   orange hoodie under purple vest w/ yellow lightning badges, dark charcoal cargo trousers w/ yellow straps,
 *   white/purple/orange sneakers, thumbs-up (👍) standing head-to-toe.
 *
 * Kept strictly isolated from gameplay driving rigs (`src/characters/figures.ts`).
 */

function makeEyeTexture(freckles = false): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d')!;
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, 256, 256);

  // Outer violet-purple iris gradient
  const grad = g.createRadialGradient(128, 128, 18, 128, 128, 98);
  grad.addColorStop(0, '#4c1d95');
  grad.addColorStop(0.45, '#7c3aed');
  grad.addColorStop(0.85, '#a855f7');
  grad.addColorStop(1, '#3b0764');
  g.beginPath();
  g.arc(128, 128, 96, 0, Math.PI * 2);
  g.fillStyle = grad;
  g.fill();

  // Deep pupil
  g.beginPath();
  g.arc(128, 130, 48, 0, Math.PI * 2);
  g.fillStyle = '#120721';
  g.fill();

  // Animated-film double glossy catchlights
  g.beginPath();
  g.arc(98, 96, 24, 0, Math.PI * 2);
  g.fillStyle = '#ffffff';
  g.fill();

  g.beginPath();
  g.arc(154, 152, 11, 0, Math.PI * 2);
  g.fillStyle = 'rgba(255,255,255,0.92)';
  g.fill();

  void freckles;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeLogoDecal(kind: 'star' | 'bolt' | 'heart'): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d')!;
  g.clearRect(0, 0, 128, 128);
  g.fillStyle = '#facc15';
  g.strokeStyle = '#ffffff';
  g.lineWidth = 4;

  if (kind === 'star') {
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 48 : 21;
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      const x = 64 + Math.cos(a) * r;
      const y = 64 + Math.sin(a) * r;
      if (i === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.closePath();
    g.fill();
    g.stroke();
  } else if (kind === 'bolt') {
    g.beginPath();
    g.moveTo(74, 14);
    g.lineTo(36, 68);
    g.lineTo(62, 68);
    g.lineTo(50, 114);
    g.lineTo(94, 56);
    g.lineTo(66, 56);
    g.closePath();
    g.fill();
    g.stroke();
  } else {
    g.beginPath();
    g.moveTo(64, 102);
    g.bezierCurveTo(18, 72, 14, 34, 40, 26);
    g.bezierCurveTo(54, 22, 64, 36, 64, 40);
    g.bezierCurveTo(64, 36, 74, 22, 88, 26);
    g.bezierCurveTo(114, 34, 110, 72, 64, 102);
    g.closePath();
    g.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function addChunkySneaker(
  parent: THREE.Group,
  x: number,
  z: number,
  yaw: number,
  accentHex: number,
  lacesHex = 0xfacc15,
): void {
  const shoe = new THREE.Group();
  const whiteMat = new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, roughness: 0.34, clearcoat: 0.35 });
  const purpleMat = new THREE.MeshPhysicalMaterial({ color: 0x7c3aed, roughness: 0.38, clearcoat: 0.3 });
  const accentMat = new THREE.MeshPhysicalMaterial({ color: accentHex, roughness: 0.42, clearcoat: 0.25 });
  const laceMat = new THREE.MeshStandardMaterial({ color: lacesHex, roughness: 0.5 });

  // White chunky midsole + accent tread at y=0..0.065
  const tread = new THREE.Mesh(new THREE.BoxGeometry(0.155, 0.022, 0.28), accentMat);
  tread.scale.set(1, 1, 1);
  tread.position.set(0, 0.011, 0.035);
  const sole = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.048, 0.285), whiteMat);
  sole.position.set(0, 0.044, 0.035);

  // Upper collar & toe box
  const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.135, 8, 14), whiteMat);
  upper.rotation.x = Math.PI / 2;
  upper.position.set(0, 0.095, 0.03);
  const purpleSide = new THREE.Mesh(new THREE.BoxGeometry(0.156, 0.068, 0.14), purpleMat);
  purpleSide.position.set(0, 0.092, -0.015);
  const toeCap = new THREE.Mesh(new THREE.SphereGeometry(0.071, 12, 10), purpleMat);
  toeCap.scale.set(1.04, 0.72, 1.15);
  toeCap.position.set(0, 0.088, 0.11);

  const ankleCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.072, 0.07, 14), accentMat);
  ankleCollar.position.set(0, 0.135, -0.025);

  for (let i = 0; i < 3; i++) {
    const lace = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.082, 6), laceMat);
    lace.rotation.z = Math.PI / 2;
    lace.position.set(0, 0.125 + i * 0.014, 0.065 - i * 0.028);
    shoe.add(lace);
  }

  shoe.add(tread, sole, upper, purpleSide, toeCap, ankleCollar);
  shoe.position.set(x, 0, z);
  shoe.rotation.y = yaw;
  shoe.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh) {
      m.castShadow = true;
      m.receiveShadow = true;
    }
  });
  parent.add(shoe);
}

function addRainbowLocs(
  headPivot: THREE.Group,
  palette: number[],
  style: 'girl-flowing' | 'boy-crown',
  goldCuffs = false,
): void {
  const mats = palette.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.62 }));
  const cuffMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.75, roughness: 0.25 });

  if (style === 'girl-flowing') {
    // Rich voluminous halo of rainbow locs around crown, back, and cascading down over headphones/shoulders
    const strands = 34;
    for (let i = 0; i < strands; i++) {
      const u = i / strands;
      const azimuth = u * Math.PI * 2;
      if (Math.sin(azimuth) > 0.42 && Math.cos(azimuth) > -0.35 && Math.cos(azimuth) < 0.35) continue; // Keep center face clear!
      const mat = mats[i % mats.length];
      const sideSign = Math.cos(azimuth);
      const backDepth = Math.sin(azimuth);
      const len = backDepth < 0 ? 0.34 + (i % 3) * 0.055 : 0.26 + (i % 2) * 0.04;
      const loc = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, len, 6, 10), mat);
      const xBase = sideSign * (0.21 + (i % 3) * 0.035);
      const yBase = 0.09 - len * 0.22 + (i % 4) * 0.025;
      const zBase = backDepth * 0.14 - 0.06;
      loc.position.set(xBase, yBase, zBase);
      loc.rotation.z = -sideSign * (0.36 + (i % 3) * 0.11);
      loc.rotation.x = backDepth < 0 ? 0.24 : -0.08;
      headPivot.add(loc);
    }
    // Top volume locs arching above crown + framing forehead curls
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const mat = mats[(i + 2) % mats.length];
      const topLoc = new THREE.Mesh(new THREE.CapsuleGeometry(0.033, 0.16, 6, 10), mat);
      topLoc.position.set(Math.cos(a) * 0.135, 0.18 + (i % 2) * 0.025, Math.sin(a) * 0.11 - 0.02);
      topLoc.rotation.z = -Math.cos(a) * 0.55;
      topLoc.rotation.x = Math.sin(a) * 0.38;
      headPivot.add(topLoc);
    }
    // Signature purple satin hair bow atop crown
    const bowMat = new THREE.MeshPhysicalMaterial({ color: 0x7e22ce, roughness: 0.45, clearcoat: 0.25 });
    const bowCenter = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), bowMat);
    bowCenter.position.set(0.01, 0.25, 0.04);
    headPivot.add(bowCenter);
    for (const s of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.14, 10), bowMat);
      wing.rotation.z = s * (Math.PI / 2 - 0.24);
      wing.position.set(0.01 + s * 0.072, 0.258, 0.036);
      headPivot.add(wing);
    }
  } else {
    // High voluminous cluster of colorful braided locs curving forward & outward + metallic gold cuffs
    for (let i = 0; i < 28; i++) {
      const row = Math.floor(i / 10);
      const a = ((i % 10) / 10) * Math.PI * 2;
      const mat = mats[i % mats.length];
      const rad = 0.165 - row * 0.035;
      const x = Math.cos(a) * rad;
      const z = Math.sin(a) * rad * 0.9 - 0.02;
      const y = 0.155 + row * 0.055;
      const braid = new THREE.Mesh(new THREE.CapsuleGeometry(0.029, 0.16, 6, 10), mat);
      braid.position.set(x * 1.15, y, z);
      braid.rotation.z = -Math.cos(a) * 0.72;
      braid.rotation.x = Math.sin(a) * 0.48 + 0.12;
      headPivot.add(braid);

      if (goldCuffs && i % 4 === 0) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.031, 0.008, 6, 12), cuffMat);
        ring.position.set(x * 1.38, y - 0.025, z + Math.sin(a) * 0.04);
        ring.rotation.y = a;
        headPivot.add(ring);
      }
    }
  }
}

function buildCartoonFace(
  headPivot: THREE.Group,
  skinMat: THREE.Material,
  freckles: boolean,
): void {
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.205, 28, 22), skinMat);
  head.scale.set(1.02, 0.98, 0.96);
  head.castShadow = true;
  headPivot.add(head);

  // Rosy Pixar-style cheeks
  const blushMat = new THREE.MeshStandardMaterial({
    color: 0xf43f5e,
    roughness: 0.75,
    transparent: true,
    opacity: 0.28,
  });
  for (const s of [-1, 1]) {
    const blush = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 10), blushMat);
    blush.scale.set(1.2, 0.75, 0.45);
    blush.position.set(s * 0.108, -0.028, 0.168);
    headPivot.add(blush);

    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 10), skinMat);
    ear.scale.set(0.55, 0.9, 0.7);
    ear.position.set(s * 0.198, -0.01, -0.01);
    headPivot.add(ear);
  }

  // Cute rounded nose
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.026, 14, 12), skinMat);
  nose.scale.set(1.05, 0.85, 1.0);
  nose.position.set(0, -0.014, 0.204);
  headPivot.add(nose);

  // Expressive wide eyes with radiant violet-purple irises
  const eyeTex = makeEyeTexture(freckles);
  const eyeMat = new THREE.MeshPhysicalMaterial({
    map: eyeTex,
    roughness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
  });
  const lashMat = new THREE.MeshStandardMaterial({ color: 0x1e130c, roughness: 0.5 });

  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.049, 18, 14), eyeMat);
    eye.scale.set(0.95, 1.08, 0.65);
    eye.rotation.y = -Math.PI / 2 + s * 0.14;
    eye.position.set(s * 0.068, 0.022, 0.174);
    headPivot.add(eye);

    const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, 0.056, 6, 8), lashMat);
    brow.rotation.z = Math.PI / 2 - s * 0.16;
    brow.position.set(s * 0.068, 0.088, 0.184);
    headPivot.add(brow);
  }

  // Big bright open mouth smile + pearly white top teeth
  const mouthCavity = new THREE.Mesh(
    new THREE.SphereGeometry(0.052, 16, 12),
    new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.6 }),
  );
  mouthCavity.scale.set(1.2, 0.55, 0.45);
  mouthCavity.position.set(0, -0.075, 0.178);
  const teeth = new THREE.Mesh(
    new THREE.BoxGeometry(0.092, 0.022, 0.024),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 }),
  );
  teeth.position.set(0, -0.063, 0.194);
  headPivot.add(mouthCavity, teeth);

  if (freckles) {
    const freckleMat = new THREE.MeshStandardMaterial({ color: 0x5c2b14, roughness: 0.8 });
    for (const [fx, fy] of [
      [-0.075, -0.025],
      [-0.095, -0.036],
      [0.075, -0.025],
      [0.095, -0.036],
    ]) {
      const f = new THREE.Mesh(new THREE.SphereGeometry(0.005, 6, 6), freckleMat);
      f.position.set(fx, fy, 0.192);
      headPivot.add(f);
    }
  }
}

export function createSnapChidima(): THREE.Group {
  const root = new THREE.Group();
  root.name = 'snap-chidima-girl';

  const skin = new THREE.MeshPhysicalMaterial({ color: 0x9b6240, roughness: 0.48, clearcoat: 0.08 });
  const orangeHoodie = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.72 });
  const purpleCloth = new THREE.MeshStandardMaterial({ color: 0x7e22ce, roughness: 0.74 });
  const yellowAcc = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.45 });
  const hpPurple = new THREE.MeshPhysicalMaterial({ color: 0x9333ea, roughness: 0.25, clearcoat: 0.8 });

  // 1. Sneakers flush on y = 0
  addChunkySneaker(root, -0.145, 0.02, 0.08, 0xfacc15);
  addChunkySneaker(root, 0.135, 0.06, -0.12, 0xfacc15);

  // 2. Baggy purple cargo trousers + yellow pocket straps
  for (const [lx, lz, rotZ] of [
    [-0.13, 0.01, -0.06],
    [0.125, 0.03, 0.05],
  ]) {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.092, 0.34, 8, 14), purpleCloth);
    leg.position.set(lx, 0.34, lz);
    leg.rotation.z = rotZ;
    leg.castShadow = true;
    const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.14, 0.11), purpleCloth);
    pocket.position.set(lx + Math.sign(lx) * 0.08, 0.38, lz);
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.026, 0.09), yellowAcc);
    strap.position.set(lx + Math.sign(lx) * 0.085, 0.41, lz + 0.01);
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.018, 8, 14), purpleCloth);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.set(lx, 0.17, lz);
    root.add(leg, pocket, strap, cuff);
  }
  const hips = new THREE.Mesh(new THREE.SphereGeometry(0.185, 16, 12), purpleCloth);
  hips.scale.set(1.12, 0.75, 0.9);
  hips.position.set(0, 0.56, 0.01);
  root.add(hips);

  // 3. Orange hoodie torso + purple waistband + purple kangaroo pocket + chest yellow star
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.25, 10, 16), orangeHoodie);
  torso.scale.set(1.04, 1, 0.85);
  torso.position.set(0, 0.77, 0.01);
  torso.castShadow = true;
  const waistRib = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.178, 0.065, 16), purpleCloth);
  waistRib.scale.set(1.02, 1, 0.84);
  waistRib.position.set(0, 0.62, 0.01);
  const kPocket = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.11, 0.04), purpleCloth);
  kPocket.position.set(0, 0.685, 0.14);
  const starBadge = new THREE.Mesh(
    new THREE.PlaneGeometry(0.095, 0.095),
    new THREE.MeshBasicMaterial({ map: makeLogoDecal('star'), transparent: true }),
  );
  starBadge.position.set(0.05, 0.82, 0.156);

  // Purple backpack + shoulder straps
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, 0.14), purpleCloth);
  pack.position.set(0, 0.79, -0.17);
  for (const sx of [-0.11, 0.11]) {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.24, 0.045), purpleCloth);
    strap.position.set(sx, 0.84, 0.085);
    const clip = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.036, 0.05), yellowAcc);
    clip.position.set(sx, 0.79, 0.105);
    root.add(strap, clip);
  }
  root.add(torso, waistRib, kPocket, starBadge, pack);

  // 4. Arms: left arm (screen-left = -X) extended outward in cheerful welcoming wave; right arm (+X) raised giving ✌️ peace sign!
  // Girl's Right arm (-X screen left): cheerful open wave outward
  const armWave = new THREE.Group();
  armWave.position.set(-0.2, 0.89, 0.02);
  armWave.rotation.z = -0.95;
  armWave.rotation.x = -0.18;
  const slL = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.22, 6, 12), orangeHoodie);
  slL.position.y = -0.13;
  const cuffL = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.048, 0.04, 12), purpleCloth);
  cuffL.position.y = -0.25;
  const handL = new THREE.Mesh(new THREE.SphereGeometry(0.052, 12, 10), skin);
  handL.scale.set(1.1, 1.1, 0.6);
  handL.position.y = -0.31;
  for (let f = -2; f <= 2; f++) {
    const fin = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, 0.042, 4, 6), skin);
    fin.position.set(f * 0.019, -0.36, 0);
    fin.rotation.z = f * 0.16;
    armWave.add(fin);
  }
  armWave.add(slL, cuffL, handL);
  root.add(armWave);

  // Girl's Left arm (+X screen right): bent up flashing crisp ✌️ peace sign!
  const armPeace = new THREE.Group();
  armPeace.position.set(0.2, 0.89, 0.04);
  const upR = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.14, 6, 12), orangeHoodie);
  upR.position.set(0.06, -0.07, 0.04);
  upR.rotation.z = 0.55;
  const foreR = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.14, 6, 12), orangeHoodie);
  foreR.position.set(0.11, 0.05, 0.12);
  foreR.rotation.z = -0.28;
  foreR.rotation.x = -0.45;
  const fistR = new THREE.Mesh(new THREE.SphereGeometry(0.046, 12, 10), skin);
  fistR.position.set(0.12, 0.15, 0.16);
  for (const s of [-1, 1]) {
    const vFin = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, 0.055, 4, 6), skin);
    vFin.position.set(0.12 + s * 0.019, 0.21, 0.16);
    vFin.rotation.z = -s * 0.24;
    armPeace.add(vFin);
  }
  armPeace.add(upR, foreR, fistR);
  root.add(armPeace);

  // 5. Head, Purple Heart Headphones & Rainbow Locs + Bow
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 1.15, 0.03);
  headPivot.rotation.z = 0.06; // joyful head tilt
  buildCartoonFace(headPivot, skin, false);
  addRainbowLocs(headPivot, [0xec4899, 0xfacc15, 0xf97316, 0x06b6d4, 0x7c3aed], 'girl-flowing', false);

  // Over-ear purple headphones + yellow heart badge
  const hpBand = new THREE.Mesh(new THREE.TorusGeometry(0.218, 0.024, 10, 22, Math.PI), hpPurple);
  hpBand.position.set(0, 0.02, 0.0);
  headPivot.add(hpBand);
  const heartDecal = new THREE.MeshBasicMaterial({ map: makeLogoDecal('heart'), transparent: true });
  for (const s of [-1, 1]) {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.048, 18), hpPurple);
    cup.rotation.z = Math.PI / 2;
    cup.position.set(s * 0.222, -0.015, 0);
    const heart = new THREE.Mesh(new THREE.PlaneGeometry(0.072, 0.072), heartDecal);
    heart.rotation.y = s * (Math.PI / 2);
    heart.position.set(s * 0.249, -0.015, 0);
    headPivot.add(cup, heart);
  }

  root.add(headPivot);
  return root;
}

export function createSnapUju(): THREE.Group {
  const root = new THREE.Group();
  root.name = 'snap-uju-boy';

  const skin = new THREE.MeshPhysicalMaterial({ color: 0x8d5738, roughness: 0.46, clearcoat: 0.08 });
  const orangeHoodie = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.72 });
  const purpleVest = new THREE.MeshPhysicalMaterial({ color: 0x6d28d9, roughness: 0.62, clearcoat: 0.15 });
  const charcoalCargo = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.8 });
  const yellowAcc = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.42 });
  const blackHeadphones = new THREE.MeshPhysicalMaterial({ color: 0x1e293b, roughness: 0.25, clearcoat: 0.75 });

  // 1. Chunky white, purple & orange sneakers on y = 0
  addChunkySneaker(root, -0.145, 0.02, 0.06, 0xf97316);
  addChunkySneaker(root, 0.145, 0.04, -0.08, 0xf97316);

  // 2. Dark charcoal cargo trousers + yellow accent straps
  for (const [lx, lz, rotZ] of [
    [-0.13, 0.01, -0.04],
    [0.13, 0.02, 0.04],
  ]) {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.094, 0.36, 8, 14), charcoalCargo);
    leg.position.set(lx, 0.35, lz);
    leg.rotation.z = rotZ;
    leg.castShadow = true;
    const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.145, 0.115), charcoalCargo);
    pocket.position.set(lx + Math.sign(lx) * 0.082, 0.4, lz);
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.026, 0.095), yellowAcc);
    strap.position.set(lx + Math.sign(lx) * 0.088, 0.44, lz + 0.01);
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.018, 8, 14), charcoalCargo);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.set(lx, 0.175, lz);
    root.add(leg, pocket, strap, cuff);
  }
  const hips = new THREE.Mesh(new THREE.SphereGeometry(0.185, 16, 12), charcoalCargo);
  hips.scale.set(1.1, 0.75, 0.9);
  hips.position.set(0, 0.58, 0.01);
  root.add(hips);

  // 3. Orange inner hoodie + crisp Purple Athletic Vest + yellow lightning bolt decals
  const hoodieBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.168, 0.27, 10, 16), orangeHoodie);
  hoodieBody.scale.set(1.06, 1, 0.86);
  hoodieBody.position.set(0, 0.81, 0.01);
  hoodieBody.castShadow = true;
  root.add(hoodieBody);

  const boltMat = new THREE.MeshBasicMaterial({ map: makeLogoDecal('bolt'), transparent: true });
  for (const s of [-1, 1]) {
    const vestPanel = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.34, 0.29), purpleVest);
    vestPanel.position.set(s * 0.105, 0.8, 0.008);
    const bolt = new THREE.Mesh(new THREE.PlaneGeometry(0.075, 0.075), boltMat);
    bolt.position.set(s * 0.115, 0.86, 0.156);
    const pPocket = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.018, 0.03), yellowAcc);
    pPocket.position.set(s * 0.115, 0.72, 0.158);
    pPocket.rotation.z = s * 0.35;
    root.add(vestPanel, bolt, pPocket);
  }
  // White collar & vest zipper trim
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });
  const neckCollar = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.025, 8, 16), orangeHoodie);
  neckCollar.rotation.x = Math.PI / 2;
  neckCollar.position.set(0, 0.99, 0.01);
  const zipLine = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.34, 0.02), whiteMat);
  zipLine.position.set(0, 0.79, 0.156);
  root.add(neckCollar, zipLine);

  // 4. Neck Headphones with cyan-yellow accent
  const neckBand = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.025, 10, 20), blackHeadphones);
  neckBand.rotation.x = Math.PI / 2 + 0.28;
  neckBand.position.set(0, 0.99, 0.04);
  root.add(neckBand);
  const cyanMat = new THREE.MeshPhysicalMaterial({ color: 0x06b6d4, roughness: 0.2, clearcoat: 0.7 });
  for (const s of [-1, 1]) {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.044, 16), blackHeadphones);
    cup.rotation.z = Math.PI / 2 - s * 0.35;
    cup.position.set(s * 0.135, 0.945, 0.135);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.008, 8, 16), cyanMat);
    rim.rotation.y = Math.PI / 2;
    rim.position.set(s * 0.158, 0.945, 0.135);
    const bolt = new THREE.Mesh(new THREE.PlaneGeometry(0.055, 0.055), boltMat);
    bolt.rotation.y = s * (Math.PI / 2);
    bolt.position.set(s * 0.161, 0.945, 0.135);
    root.add(cup, rim, bolt);
  }

  // 5. Arms: screen-left arm (-X) relaxed to pocket; screen-right arm (+X) raised giving cheerful 👍 Thumbs-Up!
  const armLeft = new THREE.Group();
  armLeft.position.set(-0.21, 0.91, 0.02);
  armLeft.rotation.z = -0.25;
  const slL = new THREE.Mesh(new THREE.CapsuleGeometry(0.054, 0.25, 6, 12), orangeHoodie);
  slL.position.y = -0.14;
  const handL = new THREE.Mesh(new THREE.SphereGeometry(0.048, 12, 10), skin);
  handL.position.y = -0.3;
  armLeft.add(slL, handL);
  root.add(armLeft);

  const armThumb = new THREE.Group();
  armThumb.position.set(0.21, 0.91, 0.04);
  const upR = new THREE.Mesh(new THREE.CapsuleGeometry(0.054, 0.13, 6, 12), orangeHoodie);
  upR.position.set(0.06, -0.07, 0.04);
  upR.rotation.z = 0.45;
  const foreR = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.14, 6, 12), orangeHoodie);
  foreR.position.set(0.11, 0.05, 0.12);
  foreR.rotation.x = -0.5;
  const watch = new THREE.Mesh(
    new THREE.TorusGeometry(0.046, 0.012, 8, 14),
    new THREE.MeshStandardMaterial({ color: 0x6d28d9, roughness: 0.4 }),
  );
  watch.rotation.x = Math.PI / 2 - 0.5;
  watch.position.set(0.11, 0.11, 0.155);
  const fist = new THREE.Mesh(new THREE.SphereGeometry(0.048, 12, 10), skin);
  fist.position.set(0.12, 0.155, 0.18);
  const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.015, 0.052, 6, 8), skin);
  thumb.position.set(0.11, 0.22, 0.18);
  thumb.rotation.z = 0.2;
  armThumb.add(upR, foreR, watch, fist, thumb);
  root.add(armThumb);

  // 6. Head, Freckles, Huge Purple Eyes, Rainbow Braids w/ Gold Cuffs
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 1.21, 0.03);
  headPivot.rotation.z = -0.04;
  buildCartoonFace(headPivot, skin, true);
  addRainbowLocs(headPivot, [0xf97316, 0x06b6d4, 0x22c55e, 0x7c3aed, 0xfacc15], 'boy-crown', true);

  root.add(headPivot);
  return root;
}
