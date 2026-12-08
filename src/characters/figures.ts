import * as THREE from 'three';

const SKIN_CHIDIMA = 0x8d5738;
const SKIN_UJU = 0x9b6240;

/**
 * Stylized seated cabin rigs matching the supplied visual references & voice genders:
 * - Chidima (male): rainbow braids crown, purple eyes, neck headphones, orange hoodie under purple vest.
 * - Uju (female, purple pants): rainbow locs, purple bow, purple yellow-heart headphones, orange star hoodie, purple eyes.
 */
export function makeChidima(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'chidima-anudu';
  const skin = new THREE.MeshStandardMaterial({ color: SKIN_CHIDIMA, roughness: 0.5 });
  const orangeHoodie = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.68 });
  const purpleVest = new THREE.MeshStandardMaterial({ color: 0x6d28d9, roughness: 0.6 });
  const yellow = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.42 });
  const darkHp = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35 });

  seatedTorso(g, orangeHoodie, skin, false);

  // Purple sleeveless vest over orange hoodie
  for (const s of [-1, 1]) {
    const vestPanel = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.25, 0.22), purpleVest);
    vestPanel.position.set(s * 0.075, 0.34, 0.005);
    const bolt = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.055, 0.02), yellow);
    bolt.position.set(s * 0.078, 0.4, 0.115);
    g.add(vestPanel, bolt);
  }

  // Neck headphones
  const hpRing = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.018, 8, 18), darkHp);
  hpRing.rotation.x = Math.PI / 2 + 0.25;
  hpRing.position.set(0, 0.5, 0.04);
  g.add(hpRing);
  for (const s of [-1, 1]) {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.03, 12), darkHp);
    cup.rotation.z = Math.PI / 2 - s * 0.3;
    cup.position.set(s * 0.09, 0.47, 0.1);
    const spark = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), yellow);
    spark.position.set(s * 0.105, 0.47, 0.1);
    g.add(cup, spark);
  }

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.05, 0.08, 12), skin);
  neck.position.set(0, 0.54, 0.015);
  g.add(neck);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.132, 22, 18), skin);
  head.scale.set(0.96, 1.0, 0.96);
  head.position.set(0, 0.675, 0.02);
  g.add(head);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.018, 12, 10), skin);
  nose.position.set(0, 0.66, 0.144);
  g.add(nose);

  const smile = new THREE.Mesh(
    new THREE.TorusGeometry(0.028, 0.007, 8, 14, Math.PI),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 }),
  );
  smile.rotation.x = Math.PI;
  smile.position.set(0, 0.624, 0.134);
  g.add(smile);

  purpleEyes(g, 0.684);

  // Rainbow braided locs crown
  const rainbow = [0xf97316, 0x06b6d4, 0x22c55e, 0x7c3aed, 0xfacc15].map(
    (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.62 }),
  );
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    const braid = new THREE.Mesh(new THREE.CapsuleGeometry(0.023, 0.11, 5, 8), rainbow[i % rainbow.length]);
    braid.position.set(Math.cos(a) * 0.11, 0.785 + (i % 2) * 0.02, Math.sin(a) * 0.095);
    braid.rotation.z = -Math.cos(a) * 0.6;
    braid.rotation.x = Math.sin(a) * 0.4;
    g.add(braid);
  }

  return g;
}

export function makeUju(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'uju';
  const skin = new THREE.MeshStandardMaterial({ color: SKIN_UJU, roughness: 0.5 });
  const orangeHoodie = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.68 });
  const purple = new THREE.MeshStandardMaterial({ color: 0x7e22ce, roughness: 0.6 });
  const yellow = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.42 });

  seatedTorso(g, orangeHoodie, skin, false);

  // Purple pocket cuff + yellow chest star
  const cuff = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, 0.04), purple);
  cuff.position.set(0, 0.27, 0.115);
  const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.032, 0), yellow);
  star.scale.set(1, 1, 0.35);
  star.position.set(0.035, 0.39, 0.118);
  g.add(cuff, star);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.05, 0.08, 12), skin);
  neck.position.set(0, 0.53, 0.015);
  g.add(neck);

  // Stylized head + purple eyes + warm grin
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.135, 22, 18), skin);
  head.scale.set(0.98, 1.0, 0.96);
  head.position.set(0, 0.665, 0.02);
  g.add(head);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.019, 12, 10), skin);
  nose.position.set(0, 0.65, 0.148);
  g.add(nose);

  const smile = new THREE.Mesh(
    new THREE.TorusGeometry(0.028, 0.007, 8, 14, Math.PI),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 }),
  );
  smile.rotation.x = Math.PI;
  smile.position.set(0, 0.614, 0.138);
  g.add(smile);

  purpleEyes(g, 0.674);

  // Colorful rainbow locs + purple top bow
  const rainbow = [0xec4899, 0xfacc15, 0xf97316, 0x06b6d4, 0x7c3aed].map(
    (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.62 }),
  );
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    if (Math.sin(a) > 0.5 && Math.abs(Math.cos(a)) < 0.45) continue;
    const loc = new THREE.Mesh(new THREE.CapsuleGeometry(0.025, 0.18, 5, 8), rainbow[i % rainbow.length]);
    loc.position.set(Math.cos(a) * 0.145, 0.68 + (i % 3) * 0.03, Math.sin(a) * 0.1 - 0.02);
    loc.rotation.z = -Math.cos(a) * 0.48;
    g.add(loc);
  }
  for (const s of [-1, 1]) {
    const wing = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.095, 8), purple);
    wing.rotation.z = s * (Math.PI / 2 - 0.25);
    wing.position.set(s * 0.048, 0.835, 0.04);
    g.add(wing);
  }

  // Over-ear purple headphones + yellow heart badge
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.148, 0.016, 8, 18, Math.PI), purple);
  band.position.set(0, 0.68, 0.02);
  g.add(band);
  for (const s of [-1, 1]) {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.032, 14), purple);
    cup.rotation.z = Math.PI / 2;
    cup.position.set(s * 0.148, 0.655, 0.02);
    const heart = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 8), yellow);
    heart.scale.set(0.4, 1, 1);
    heart.position.set(s * 0.165, 0.655, 0.02);
    g.add(cup, heart);
  }

  return g;
}

function addLimbSegment(
  parent: THREE.Group,
  from: THREE.Vector3,
  to: THREE.Vector3,
  radius: number,
  mat: THREE.Material,
): void {
  const delta = to.clone().sub(from);
  const len = Math.max(0.02, delta.length());
  const mesh = new THREE.Mesh(new THREE.CapsuleGeometry(radius, len, 6, 10), mat);
  mesh.position.copy(from).addScaledVector(delta, 0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.normalize());
  parent.add(mesh);
}

function seatedTorso(g: THREE.Group, shirt: THREE.Material, skin: THREE.Material, broad: boolean): void {
  const shoulderW = broad ? 1.1 : 1.0;
  const chest = new THREE.Mesh(new THREE.CapsuleGeometry(0.125, 0.22, 8, 14), shirt);
  chest.scale.set(shoulderW, 1, 0.84);
  chest.position.set(0, 0.33, 0);
  g.add(chest);

  const shoulders = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.2, 8, 12), shirt);
  shoulders.rotation.z = Math.PI / 2;
  shoulders.position.set(0, 0.44, 0.005);
  g.add(shoulders);

  const portraitArms = new THREE.Group();
  const driverArms = new THREE.Group();
  driverArms.visible = false;
  const passengerArms = new THREE.Group();
  passengerArms.visible = false;

  const watchBand = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35 });
  const watchFace = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.2 });

  for (const side of [-1, 1]) {
    const sx = side * 0.15;
    const upperArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.038, 0.14, 6, 10), shirt);
    upperArm.position.set(sx, 0.34, 0.045);
    upperArm.rotation.z = side * -0.18;
    upperArm.rotation.x = -0.45;
    const foreArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.034, 0.13, 6, 10), skin);
    foreArm.position.set(sx * 1.04, 0.235, 0.135);
    foreArm.rotation.x = -1.05;
    foreArm.rotation.z = side * 0.16;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), skin);
    hand.position.set(sx * 0.98, 0.205, 0.205);
    portraitArms.add(upperArm, foreArm, hand);

    // Driver pose: both hoodie-sleeved arms reaching forward onto the steering wheel (10 & 2 o'clock)
    const dShoulder = new THREE.Vector3(sx, 0.44, 0.01);
    const dElbow = new THREE.Vector3(side * 0.19, 0.365, 0.21);
    const dHandPos = new THREE.Vector3(side * 0.175, 0.422, 0.42);
    addLimbSegment(driverArms, dShoulder, dElbow, 0.038, shirt);
    addLimbSegment(driverArms, dElbow, dHandPos, 0.034, shirt);
    const dHand = new THREE.Mesh(new THREE.SphereGeometry(0.04, 12, 10), skin);
    dHand.position.copy(dHandPos);
    driverArms.add(dHand);
    if (side === 1) {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.008, 6, 14), watchBand);
      band.position.set(side * 0.18, 0.41, 0.37);
      const face = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.024, 0.014), watchFace);
      face.position.set(side * 0.182, 0.442, 0.37);
      driverArms.add(band, face);
    }

    // Passenger pose: outer hand cheerfully lifted near window, inner hand relaxed in lap
    const pShoulder = new THREE.Vector3(sx, 0.44, 0.01);
    if (side === -1) {
      const pElbow = new THREE.Vector3(-0.2, 0.36, 0.12);
      const pHandPos = new THREE.Vector3(-0.24, 0.48, 0.2);
      addLimbSegment(passengerArms, pShoulder, pElbow, 0.038, shirt);
      addLimbSegment(passengerArms, pElbow, pHandPos, 0.034, shirt);
      const pHand = new THREE.Mesh(new THREE.SphereGeometry(0.038, 12, 10), skin);
      pHand.position.copy(pHandPos);
      passengerArms.add(pHand);
    } else {
      const pElbow = new THREE.Vector3(0.165, 0.32, 0.11);
      const pHandPos = new THREE.Vector3(0.145, 0.245, 0.23);
      addLimbSegment(passengerArms, pShoulder, pElbow, 0.038, shirt);
      addLimbSegment(passengerArms, pElbow, pHandPos, 0.034, shirt);
      const pHand = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), skin);
      pHand.position.copy(pHandPos);
      passengerArms.add(pHand);
    }
  }

  g.add(portraitArms, driverArms, passengerArms);
  g.userData.setRole = (role: 'portrait' | 'driver' | 'passenger') => {
    portraitArms.visible = role === 'portrait';
    driverArms.visible = role === 'driver';
    passengerArms.visible = role === 'passenger';
  };
}

function purpleEyes(g: THREE.Group, y: number): void {
  const white = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.15, emissive: 0xffffff, emissiveIntensity: 0.12 });
  const violet = new THREE.MeshStandardMaterial({ color: 0x7c3aed, roughness: 0.12, emissive: 0x4c1d95, emissiveIntensity: 0.35 });
  const irisGlow = new THREE.MeshStandardMaterial({ color: 0xa855f7, roughness: 0.12, emissive: 0x7e22ce, emissiveIntensity: 0.25 });
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x120524 });
  const catchMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const browMat = new THREE.MeshStandardMaterial({ color: 0x1e130c, roughness: 0.65 });
  for (const side of [-1, 1]) {
    const x = side * 0.048;
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.028, 14, 12), white);
    eye.scale.set(0.95, 1.08, 0.56);
    eye.position.set(x, y, 0.126);
    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.02, 12, 10), violet);
    iris.scale.set(1, 1.04, 0.44);
    iris.position.set(x, y, 0.138);
    const inner = new THREE.Mesh(new THREE.SphereGeometry(0.015, 10, 8), irisGlow);
    inner.scale.set(1, 1.02, 0.38);
    inner.position.set(x, y, 0.143);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.01, 10, 8), pupilMat);
    pupil.scale.set(1, 1, 0.34);
    pupil.position.set(x, y, 0.146);
    const catchBig = new THREE.Mesh(new THREE.SphereGeometry(0.005, 8, 6), catchMat);
    catchBig.position.set(x - 0.006, y + 0.007, 0.149);
    const lash = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.004, 6, 12, Math.PI), browMat);
    lash.position.set(x, y + 0.002, 0.135);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.008, 0.01), browMat);
    brow.position.set(x, y + 0.038, 0.128);
    brow.rotation.z = side * -0.12;
    g.add(eye, iris, inner, pupil, catchBig, lash, brow);
  }
}

export function renderPortraits(renderer: THREE.WebGLRenderer): { chidima: string; uju: string } {
  return {
    chidima: shoot(renderer, makeChidima()),
    uju: shoot(renderer, makeUju()),
  };
}

function shoot(renderer: THREE.WebGLRenderer, figure: THREE.Group): string {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xf6efe2);
  scene.add(new THREE.HemisphereLight(0xfff1d8, 0x8a5a32, 0.95));
  const sun = new THREE.DirectionalLight(0xffe4b8, 1.45);
  sun.position.set(2, 3, 2.4);
  scene.add(sun);
  figure.position.set(0, -0.35, 0);
  figure.rotation.y = -0.14;
  scene.add(figure);
  const camera = new THREE.PerspectiveCamera(28, 1, 0.05, 10);
  camera.position.set(0.04, 0.36, 1.12);
  camera.lookAt(0, 0.31, 0.02);
  const rt = new THREE.WebGLRenderTarget(256, 256);
  const prev = renderer.getRenderTarget();
  renderer.setRenderTarget(rt);
  renderer.render(scene, camera);
  const pixels = new Uint8Array(256 * 256 * 4);
  renderer.readRenderTargetPixels(rt, 0, 0, 256, 256, pixels);
  renderer.setRenderTarget(prev);
  rt.dispose();
  figure.traverse((obj) => {
    const m = obj as THREE.Mesh;
    if (m.geometry) m.geometry.dispose();
    const mats = Array.isArray(m.material) ? m.material : [m.material];
    for (const mat of mats) mat?.dispose?.();
  });
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const image = ctx.createImageData(256, 256);
  for (let y = 0; y < 256; y++) {
    const src = (255 - y) * 256 * 4;
    image.data.set(pixels.subarray(src, src + 256 * 4), y * 256 * 4);
  }
  ctx.putImageData(image, 0, 0);
  return canvas.toDataURL('image/png');
}
