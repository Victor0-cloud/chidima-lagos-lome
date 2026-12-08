import * as THREE from 'three';

/**
 * Dedicated full-body stylized 3D CGI character rigs matching the supplied visual references & voices:
 * - Chidima (male): rainbow braided locs w/ gold braid cuffs, large glossy purple eyes & freckles,
 *   neck lightning headphones, orange hoodie under purple varsity vest w/ yellow lightning badges,
 *   dark charcoal cargo trousers w/ yellow straps, white/purple/orange sneakers, thumbs-up (👍).
 * - Uju (female): rainbow locs + purple bow, purple yellow-heart headphones, large glossy purple eyes,
 *   orange star hoodie w/ purple pocket, purple cargo trousers w/ yellow straps, white/purple/yellow sneakers,
 *   purple backpack, cheerful wave & peace sign (✌️).
 */

function makeLogoDecal(kind: 'star' | 'bolt' | 'heart'): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d')!;
  g.clearRect(0, 0, 128, 128);
  g.fillStyle = kind === 'heart' && false ? '#facc15' : '#facc15';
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

  const tread = new THREE.Mesh(new THREE.BoxGeometry(0.155, 0.022, 0.28), accentMat);
  tread.position.set(0, 0.011, 0.035);
  const sole = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.048, 0.285), whiteMat);
  sole.position.set(0, 0.044, 0.035);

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
  const mats = palette.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.52 }));
  const darkBase = new THREE.MeshStandardMaterial({ color: 0x2a1810, roughness: 0.78 });
  const cuffMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    metalness: 0.8,
    roughness: 0.22,
    emissive: 0x6b4b00,
    emissiveIntensity: 0.2,
  });

  if (style === 'girl-flowing') {
    // Cozy warm hair cap underneath locs
    const scalp = new THREE.Mesh(new THREE.SphereGeometry(0.208, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.6), darkBase);
    scalp.position.set(0, 0.035, -0.015);
    headPivot.add(scalp);

    // Rich cascading rainbow locs sweeping smoothly back & over shoulders without poking forward into eyes
    const strands = 32;
    for (let i = 0; i < strands; i++) {
      const u = i / strands;
      const azimuth = u * Math.PI * 2;
      if (Math.sin(azimuth) > 0.25 && Math.abs(Math.cos(azimuth)) < 0.45) continue;
      const mat = mats[i % mats.length];
      const sideSign = Math.cos(azimuth);
      const backDepth = Math.sin(azimuth);
      const len = backDepth < 0 ? 0.34 + (i % 3) * 0.045 : 0.24 + (i % 2) * 0.035;
      const loc = new THREE.Mesh(new THREE.CapsuleGeometry(0.034, len, 6, 10), mat);
      const xBase = sideSign * (0.205 + (i % 3) * 0.025);
      const yBase = 0.075 - len * 0.24 + (i % 3) * 0.02;
      const zBase = backDepth * 0.12 - 0.07;
      loc.position.set(xBase, yBase, zBase);
      loc.rotation.z = -sideSign * (0.34 + (i % 3) * 0.09);
      loc.rotation.x = backDepth < 0 ? 0.22 : -0.04;
      headPivot.add(loc);
    }
    // Softly curved forehead fringe + top volume locs
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const mat = mats[(i + 1) % mats.length];
      const topLoc = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.145, 6, 10), mat);
      topLoc.position.set(Math.cos(a) * 0.13, 0.185 + (i % 2) * 0.018, Math.sin(a) * 0.1 - 0.025);
      topLoc.rotation.z = -Math.cos(a) * 0.62;
      topLoc.rotation.x = Math.sin(a) * 0.32;
      headPivot.add(topLoc);
    }
    // Signature glossy purple satin hair bow atop crown
    const bowMat = new THREE.MeshPhysicalMaterial({ color: 0x7e22ce, roughness: 0.35, clearcoat: 0.4 });
    const bowCenter = new THREE.Mesh(new THREE.SphereGeometry(0.04, 12, 10), bowMat);
    bowCenter.position.set(0.0, 0.255, 0.035);
    headPivot.add(bowCenter);
    for (const s of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.SphereGeometry(0.076, 14, 10), bowMat);
      wing.scale.set(1.25, 0.68, 0.62);
      wing.rotation.z = s * 0.28;
      wing.position.set(s * 0.088, 0.268, 0.03);
      headPivot.add(wing);
    }
  } else {
    // Cohesive rounded braided crown dome matching Chidima's thick colorful short braids + metallic gold cuffs
    const crownCap = new THREE.Mesh(new THREE.SphereGeometry(0.215, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.56), darkBase);
    crownCap.position.set(0, 0.055, -0.018);
    headPivot.add(crownCap);

    // Dense arched rainbow braids hugging crown cleanly
    for (let ringIdx = 0; ringIdx < 3; ringIdx++) {
      const count = 14 - ringIdx * 3;
      const rad = 0.185 - ringIdx * 0.048;
      const y = 0.155 + ringIdx * 0.048;
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2;
        const mat = mats[(i + ringIdx * 2) % mats.length];
        const x = Math.cos(a) * rad * 1.1;
        const z = Math.sin(a) * rad * 0.92 - 0.015;
        const braid = new THREE.Mesh(new THREE.CapsuleGeometry(0.033, 0.12, 6, 10), mat);
        braid.position.set(x, y, z);
        braid.rotation.z = -Math.cos(a) * 0.78;
        braid.rotation.x = Math.sin(a) * 0.45 + 0.06;
        headPivot.add(braid);

        if (goldCuffs && ringIdx === 0 && i % 3 === 0) {
          const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.0085, 8, 12), cuffMat);
          cuff.position.set(x * 1.16, y - 0.02, z + Math.sin(a) * 0.03);
          cuff.rotation.y = a;
          headPivot.add(cuff);
        }
      }
    }
  }
}

function buildCartoonFace(
  headPivot: THREE.Group,
  skinMat: THREE.Material,
  freckles: boolean,
  thickLashes = false,
): void {
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.206, 30, 24), skinMat);
  head.scale.set(1.03, 0.98, 0.96);
  head.castShadow = true;
  headPivot.add(head);

  // Soft rosy Pixar cheeks
  const blushMat = new THREE.MeshStandardMaterial({
    color: 0xf43f5e,
    roughness: 0.72,
    transparent: true,
    opacity: 0.25,
  });
  for (const s of [-1, 1]) {
    const blush = new THREE.Mesh(new THREE.SphereGeometry(0.044, 12, 10), blushMat);
    blush.scale.set(1.25, 0.72, 0.4);
    blush.position.set(s * 0.11, -0.032, 0.168);
    headPivot.add(blush);

    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.038, 12, 10), skinMat);
    ear.scale.set(0.55, 0.92, 0.68);
    ear.position.set(s * 0.198, -0.012, -0.01);
    headPivot.add(ear);
  }

  // Cute rounded button nose
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.024, 14, 12), skinMat);
  nose.scale.set(1.08, 0.84, 0.95);
  nose.position.set(0, -0.016, 0.204);
  headPivot.add(nose);

  // Crisp layered 3D glossy purple Pixar eyes (zero sphere UV distortion!)
  const scleraMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.08,
    clearcoat: 1.0,
    emissive: 0xffffff,
    emissiveIntensity: 0.12,
  });
  const irisOuterMat = new THREE.MeshPhysicalMaterial({
    color: 0x6d28d9,
    roughness: 0.12,
    clearcoat: 1.0,
    emissive: 0x4c1d95,
    emissiveIntensity: 0.35,
  });
  const irisInnerMat = new THREE.MeshPhysicalMaterial({
    color: 0xa855f7,
    roughness: 0.1,
    emissive: 0x7e22ce,
    emissiveIntensity: 0.28,
  });
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x120524 });
  const catchMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const browMat = new THREE.MeshStandardMaterial({ color: 0x1e1109, roughness: 0.6 });

  for (const s of [-1, 1]) {
    const ex = s * 0.068;
    const ey = 0.022;
    const yaw = s * 0.16;

    const eyeGrp = new THREE.Group();
    eyeGrp.position.set(ex, ey, 0.172);
    eyeGrp.rotation.y = yaw;

    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.052, 20, 16), scleraMat);
    sclera.scale.set(0.95, 1.06, 0.56);
    eyeGrp.add(sclera);

    const irisOuter = new THREE.Mesh(new THREE.SphereGeometry(0.036, 18, 14), irisOuterMat);
    irisOuter.scale.set(1.0, 1.05, 0.42);
    irisOuter.position.z = 0.021;
    eyeGrp.add(irisOuter);

    const irisInner = new THREE.Mesh(new THREE.SphereGeometry(0.027, 16, 12), irisInnerMat);
    irisInner.scale.set(1.0, 1.04, 0.36);
    irisInner.position.z = 0.027;
    eyeGrp.add(irisInner);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.017, 14, 10), pupilMat);
    pupil.scale.set(1.0, 1.02, 0.32);
    pupil.position.z = 0.032;
    eyeGrp.add(pupil);

    // Dual Pixar glossy specular catchlights
    const catchBig = new THREE.Mesh(new THREE.SphereGeometry(0.0085, 10, 8), catchMat);
    catchBig.scale.set(1.0, 1.0, 0.4);
    catchBig.position.set(-0.011, 0.012, 0.036);
    const catchSmall = new THREE.Mesh(new THREE.SphereGeometry(0.0045, 8, 6), catchMat);
    catchSmall.scale.set(1.0, 1.0, 0.4);
    catchSmall.position.set(0.012, -0.011, 0.036);
    eyeGrp.add(catchBig, catchSmall);

    // Sleek upper eyelid / eyelash rim
    const lashRadius = thickLashes ? 0.0082 : 0.0056;
    const lash = new THREE.Mesh(new THREE.TorusGeometry(0.052, lashRadius, 8, 16, Math.PI), browMat);
    lash.position.set(0, 0.002, 0.014);
    lash.rotation.z = s * -0.08;
    eyeGrp.add(lash);

    headPivot.add(eyeGrp);

    const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.0105, 0.054, 6, 8), browMat);
    brow.rotation.z = Math.PI / 2 - s * 0.16;
    brow.position.set(ex, ey + 0.068, 0.184);
    headPivot.add(brow);
  }

  // Cheerful bright white Pixar smile + soft warm lip arch
  const lipBg = new THREE.Mesh(
    new THREE.TorusGeometry(0.042, 0.013, 8, 16, Math.PI),
    new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.45 }),
  );
  lipBg.rotation.x = Math.PI - 0.12;
  lipBg.position.set(0, -0.066, 0.184);

  const teethArc = new THREE.Mesh(
    new THREE.TorusGeometry(0.034, 0.0095, 8, 16, Math.PI * 0.92),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.18, emissive: 0xffffff, emissiveIntensity: 0.15 }),
  );
  teethArc.rotation.x = Math.PI - 0.08;
  teethArc.rotation.z = 0.12;
  teethArc.position.set(0, -0.064, 0.189);
  headPivot.add(lipBg, teethArc);

  if (freckles) {
    const freckleMat = new THREE.MeshStandardMaterial({ color: 0x5c2b14, roughness: 0.8 });
    for (const [fx, fy] of [
      [-0.082, -0.025],
      [-0.104, -0.036],
      [-0.09, -0.045],
      [0.082, -0.025],
      [0.104, -0.036],
      [0.09, -0.045],
    ]) {
      const f = new THREE.Mesh(new THREE.SphereGeometry(0.0052, 6, 6), freckleMat);
      f.position.set(fx, fy, 0.192);
      headPivot.add(f);
    }
  }
}

export function createSnapUju(): THREE.Group {
  const root = new THREE.Group();
  root.name = 'snap-uju-girl';

  const skin = new THREE.MeshPhysicalMaterial({
    color: 0xae6942,
    emissive: 0x3b1808,
    emissiveIntensity: 0.25,
    roughness: 0.44,
    clearcoat: 0.08,
  });
  const orangeHoodie = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.65 });
  const purpleCloth = new THREE.MeshStandardMaterial({ color: 0x7e22ce, roughness: 0.66 });
  const yellowAcc = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 });
  const hpPurple = new THREE.MeshPhysicalMaterial({ color: 0x9333ea, roughness: 0.22, clearcoat: 0.85 });

  // 1. Chunky white/purple/yellow sneakers flush on y = 0
  addChunkySneaker(root, -0.145, 0.02, 0.08, 0xfacc15);
  addChunkySneaker(root, 0.135, 0.05, -0.1, 0xfacc15);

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
  kPocket.position.set(0, 0.685, 0.142);
  const starBadge = new THREE.Mesh(
    new THREE.PlaneGeometry(0.098, 0.098),
    new THREE.MeshBasicMaterial({ map: makeLogoDecal('star'), transparent: true }),
  );
  starBadge.position.set(0.045, 0.825, 0.158);

  // Purple backpack + shoulder straps w/ yellow clips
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

  // 4. Arms: cheerful open wave outward (-X) + peace sign ✌️ (+X)
  const armWave = new THREE.Group();
  armWave.name = 'arm-wave';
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

  const armPeace = new THREE.Group();
  armPeace.name = 'arm-peace';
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

  // 5. Head, Glossy Purple Heart Headphones & Rainbow Locs + Bow
  const headPivot = new THREE.Group();
  headPivot.name = 'head-pivot';
  headPivot.position.set(0, 1.15, 0.03);
  headPivot.rotation.z = 0.05;
  buildCartoonFace(headPivot, skin, true, true);
  addRainbowLocs(headPivot, [0xec4899, 0xfacc15, 0xf97316, 0x06b6d4, 0x7c3aed], 'girl-flowing', false);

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

export function createSnapChidima(): THREE.Group {
  const root = new THREE.Group();
  root.name = 'snap-chidima-boy';

  const skin = new THREE.MeshPhysicalMaterial({
    color: 0xa4603b,
    emissive: 0x3b1808,
    emissiveIntensity: 0.25,
    roughness: 0.44,
    clearcoat: 0.08,
  });
  const orangeHoodie = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.65 });
  const purpleVest = new THREE.MeshPhysicalMaterial({ color: 0x6d28d9, roughness: 0.52, clearcoat: 0.2 });
  const charcoalCargo = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.78 });
  const yellowAcc = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 });
  const blackHeadphones = new THREE.MeshPhysicalMaterial({ color: 0x1e293b, roughness: 0.22, clearcoat: 0.85 });

  // 1. Chunky white/purple/orange sneakers on y = 0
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

  // 3. Orange inner hoodie + smooth fitted Purple Varsity Vest + yellow lightning decals
  const hoodieBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.166, 0.27, 10, 16), orangeHoodie);
  hoodieBody.scale.set(1.04, 1, 0.85);
  hoodieBody.position.set(0, 0.81, 0.01);
  hoodieBody.castShadow = true;
  root.add(hoodieBody);

  const boltMat = new THREE.MeshBasicMaterial({ map: makeLogoDecal('bolt'), transparent: true });
  for (const s of [-1, 1]) {
    const vestSide = new THREE.Mesh(new THREE.CapsuleGeometry(0.098, 0.26, 8, 14), purpleVest);
    vestSide.scale.set(0.92, 1.0, 1.35);
    vestSide.position.set(s * 0.1, 0.8, 0.008);
    const bolt = new THREE.Mesh(new THREE.PlaneGeometry(0.075, 0.075), boltMat);
    bolt.position.set(s * 0.115, 0.85, 0.16);
    const pPocket = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.018, 0.028), yellowAcc);
    pPocket.position.set(s * 0.112, 0.72, 0.158);
    pPocket.rotation.z = s * 0.35;
    root.add(vestSide, bolt, pPocket);
  }
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });
  const neckCollar = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.024, 8, 16), orangeHoodie);
  neckCollar.rotation.x = Math.PI / 2;
  neckCollar.position.set(0, 0.985, 0.01);
  const zipLine = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.32, 0.02), whiteMat);
  zipLine.position.set(0, 0.79, 0.156);
  root.add(neckCollar, zipLine);

  // 4. Neck Headphones with cyan rim & glowing yellow lightning crest
  const neckBand = new THREE.Mesh(new THREE.TorusGeometry(0.142, 0.024, 10, 20), blackHeadphones);
  neckBand.rotation.x = Math.PI / 2 + 0.28;
  neckBand.position.set(0, 0.99, 0.04);
  root.add(neckBand);
  const cyanMat = new THREE.MeshPhysicalMaterial({ color: 0x06b6d4, roughness: 0.18, clearcoat: 0.75 });
  for (const s of [-1, 1]) {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.066, 0.042, 16), blackHeadphones);
    cup.rotation.z = Math.PI / 2 - s * 0.35;
    cup.position.set(s * 0.132, 0.945, 0.135);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.054, 0.008, 8, 16), cyanMat);
    rim.rotation.y = Math.PI / 2;
    rim.position.set(s * 0.156, 0.945, 0.135);
    const bolt = new THREE.Mesh(new THREE.PlaneGeometry(0.055, 0.055), boltMat);
    bolt.rotation.y = s * (Math.PI / 2);
    bolt.position.set(s * 0.159, 0.945, 0.135);
    root.add(cup, rim, bolt);
  }

  // 5. Arms: left hand relaxed (-X), right arm raised giving 👍 Thumbs-Up! (+X)
  const armLeft = new THREE.Group();
  armLeft.name = 'arm-left';
  armLeft.position.set(-0.21, 0.91, 0.02);
  armLeft.rotation.z = -0.25;
  const slL = new THREE.Mesh(new THREE.CapsuleGeometry(0.054, 0.25, 6, 12), orangeHoodie);
  slL.position.y = -0.14;
  const handL = new THREE.Mesh(new THREE.SphereGeometry(0.048, 12, 10), skin);
  handL.position.y = -0.3;
  armLeft.add(slL, handL);
  root.add(armLeft);

  const armThumb = new THREE.Group();
  armThumb.name = 'arm-thumb';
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

  // 6. Head, Freckles, Glossy Purple Eyes & Rainbow Braids w/ Gold Cuffs
  const headPivot = new THREE.Group();
  headPivot.name = 'head-pivot';
  headPivot.position.set(0, 1.21, 0.03);
  headPivot.rotation.z = -0.04;
  buildCartoonFace(headPivot, skin, true, false);
  addRainbowLocs(headPivot, [0xf97316, 0x06b6d4, 0x22c55e, 0x7c3aed, 0xfacc15], 'boy-crown', true);

  root.add(headPivot);
  return root;
}
