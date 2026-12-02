import * as THREE from 'three';

const ORANGE = 0xf04a16;

export interface ShellParts {
  paint: THREE.MeshPhysicalMaterial;
  headlights: THREE.Mesh[];
  brakeLights: THREE.Mesh[];
  wheels: { pivot: THREE.Group; spin: THREE.Group; steer: boolean }[];
}

interface Silhouette {
  top: number;
  bot: number;
  belt: number;
  wSh: number;
  wRf: number;
  wBot: number;
}

const KEYS: { z: number; s: Silhouette }[] = [
  { z: -2.46, s: { top: 0.55, bot: 0.36, belt: 0.5, wSh: 0.68, wRf: 0.42, wBot: 0.58 } },
  { z: -2.15, s: { top: 0.92, bot: 0.34, belt: 0.78, wSh: 0.9, wRf: 0.66, wBot: 0.74 } },
  { z: -1.72, s: { top: 1.16, bot: 0.34, belt: 0.98, wSh: 0.94, wRf: 0.74, wBot: 0.72 } },
  { z: -1.32, s: { top: 1.58, bot: 0.36, belt: 1.04, wSh: 0.94, wRf: 0.74, wBot: 0.76 } },
  { z: -1.02, s: { top: 1.7, bot: 0.36, belt: 1.05, wSh: 0.96, wRf: 0.72, wBot: 0.78 } },
  { z: 0.38, s: { top: 1.72, bot: 0.36, belt: 1.05, wSh: 0.97, wRf: 0.72, wBot: 0.8 } },
  { z: 0.78, s: { top: 1.14, bot: 0.36, belt: 1.02, wSh: 0.94, wRf: 0.78, wBot: 0.76 } },
  { z: 1.45, s: { top: 1.06, bot: 0.34, belt: 0.96, wSh: 0.93, wRf: 0.8, wBot: 0.74 } },
  { z: 2.05, s: { top: 0.78, bot: 0.34, belt: 0.7, wSh: 0.84, wRf: 0.55, wBot: 0.68 } },
  { z: 2.46, s: { top: 0.55, bot: 0.38, belt: 0.5, wSh: 0.64, wRf: 0.36, wBot: 0.52 } },
];

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function smooth(t: number): number {
  const u = Math.min(1, Math.max(0, t));
  return u * u * (3 - 2 * u);
}

function silhouette(z: number): Silhouette {
  let i = 0;
  while (i < KEYS.length - 2 && KEYS[i + 1].z < z) i += 1;
  const a = KEYS[i];
  const b = KEYS[i + 1];
  const t = (z - a.z) / (b.z - a.z);
  return {
    top: lerp(a.s.top, b.s.top, t),
    bot: lerp(a.s.bot, b.s.bot, t),
    belt: lerp(a.s.belt, b.s.belt, t),
    wSh: lerp(a.s.wSh, b.s.wSh, t),
    wRf: lerp(a.s.wRf, b.s.wRf, t),
    wBot: lerp(a.s.wBot, b.s.wBot, t),
  };
}

function archLift(z: number): number {
  let lift = 0;
  for (const wz of [1.52, -1.52]) {
    const d = Math.abs(z - wz);
    if (d < 0.58) lift = Math.max(lift, Math.sqrt(Math.max(0, 1 - (d / 0.58) ** 2)));
  }
  return lift;
}

function section(z: number, t: number): { x: number; y: number } {
  const s = silhouette(z);
  const arch = archLift(z);
  const bot = s.bot + arch * 0.28;
  const wBot = s.wBot;
  const wSh = s.wSh * (1 + arch * 0.03);
  const top = s.top;
  if (t < 0.1) return { x: lerp(0.02, wBot, t / 0.1), y: bot - 0.02 };
  if (t < 0.2) return { x: lerp(wBot, wSh, (t - 0.1) / 0.1), y: lerp(bot, bot + 0.16, (t - 0.1) / 0.1) };
  if (t < 0.46) return { x: wSh, y: lerp(bot + 0.16, s.belt, (t - 0.2) / 0.26) };
  if (t < 0.56) return { x: lerp(wSh, s.wRf, (t - 0.46) / 0.1), y: lerp(s.belt, s.belt + 0.12, (t - 0.46) / 0.1) };
  if (t < 0.78) return { x: s.wRf, y: lerp(s.belt + 0.12, top - 0.02, (t - 0.56) / 0.22) };
  return { x: lerp(s.wRf, 0, (t - 0.78) / 0.22), y: top };
}

function buildBody(): THREE.BufferGeometry {
  const zn = 48;
  const half = 12;
  const positions: number[] = [];
  for (let iz = 0; iz < zn; iz++) {
    const z = -2.46 + (4.92 * iz) / (zn - 1);
    for (let it = 0; it <= half * 2; it++) {
      const side = it <= half ? 1 : -1;
      const t = it <= half ? it / half : (half * 2 - it) / half;
      const p = section(z, t);
      positions.push(side * p.x, clearWheel(p.y, z), z);
    }
  }
  return gridGeometry(positions, zn, half * 2 + 1);
}

function clearWheel(y: number, z: number): number {
  let next = y;
  for (const wz of [1.52, -1.52]) {
    const dz = z - wz;
    const dy = next - 0.4;
    const dist = Math.hypot(dz, dy);
    if (dist < 0.5 && next < 1.05) next = 0.4 + dy * (0.5 / Math.max(dist, 0.05));
  }
  return next;
}

/** Doors, sills and bumpers. Stops at the belt so the glasshouse is not a red dome. */
function buildLower(): THREE.BufferGeometry {
  const zn = 40;
  const steps = 6;
  const cols = steps * 2;
  const positions: number[] = [];
  for (let iz = 0; iz < zn; iz++) {
    const z = -2.46 + (4.92 * iz) / (zn - 1);
    const s = silhouette(z);
    const arch = archLift(z);
    const bot = clearWheel(s.bot + arch * 0.42, z);
    for (let it = 0; it < cols; it++) {
      const goingUp = it < steps;
      const t = goingUp ? it / (steps - 1) : (cols - 1 - it) / (steps - 1);
      const side = goingUp ? 1 : -1;
      const w = lerp(s.wBot * (1 + arch * 0.06), s.wSh, smooth(t));
      const y = clearWheel(lerp(bot, s.belt, t), z);
      const x = t === 0 ? 0 : side * w;
      positions.push(x, t === 0 ? bot - 0.05 : y, z);
    }
  }
  return gridGeometry(positions, zn, cols);
}

function buildSlab(z0: number, z1: number, y0: number, y1: number, w0: number, w1: number): THREE.BufferGeometry {
  const zn = 16;
  const xn = 8;
  const positions: number[] = [];
  for (let iz = 0; iz < zn; iz++) {
    const u = iz / (zn - 1);
    const z = lerp(z0, z1, u);
    const y = lerp(y0, y1, u);
    const w = lerp(w0, w1, u);
    for (let ix = 0; ix < xn; ix++) {
      const t = ix / (xn - 1);
      const x = lerp(-w, w, t);
      const crown = 1 - (x / Math.max(w, 0.01)) ** 2;
      positions.push(x, y + crown * 0.06, z);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  const indices: number[] = [];
  for (let iz = 0; iz < zn - 1; iz++) {
    for (let ix = 0; ix < xn - 1; ix++) {
      const a = iz * xn + ix;
      indices.push(a, a + xn, a + 1, a + 1, a + xn, a + xn + 1);
    }
  }
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function gridGeometry(positions: number[], zn: number, cols: number): THREE.BufferGeometry {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  const indices: number[] = [];
  for (let iz = 0; iz < zn - 1; iz++) {
    for (let ix = 0; ix < cols - 1; ix++) {
      const a = iz * cols + ix;
      indices.push(a, a + cols, a + 1, a + 1, a + cols, a + cols + 1);
    }
  }
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function glassSheet(
  group: THREE.Group,
  mat: THREE.Material,
  points: [number, number, number][],
): void {
  const geo = new THREE.BufferGeometry();
  const pos = points.flat();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const idx: number[] = [];
  const cols = 2;
  const rows = points.length / cols;
  for (let r = 0; r < rows - 1; r++) {
    for (let c = 0; c < cols - 1; c++) {
      const a = r * cols + c;
      idx.push(a, a + cols, a + 1, a + 1, a + cols, a + cols + 1);
    }
  }
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = false;
  group.add(mesh);
}

export function buildShell(group: THREE.Group): ShellParts {
  const paint = new THREE.MeshPhysicalMaterial({
    color: ORANGE,
    roughness: 0.22,
    metalness: 0.08,
    clearcoat: 0.85,
    clearcoatRoughness: 0.12,
  });
  const black = new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.55, metalness: 0.2 });
  const chrome = new THREE.MeshStandardMaterial({ color: 0xd5d8dc, roughness: 0.18, metalness: 0.92 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x1a242c,
    roughness: 0.05,
    metalness: 0.4,
    transparent: true,
    opacity: 0.55,
    side: THREE.DoubleSide,
  });
  const lampWhite = new THREE.MeshStandardMaterial({
    color: 0xf7fbff,
    emissive: 0xd6e6ff,
    emissiveIntensity: 0.85,
    roughness: 0.15,
  });
  const lampAmber = new THREE.MeshStandardMaterial({
    color: 0xffb020,
    emissive: 0xff8a00,
    emissiveIntensity: 0.45,
  });
  const brakeMat = new THREE.MeshStandardMaterial({
    color: 0x8d1018,
    emissive: 0xff1a1a,
    emissiveIntensity: 0.2,
    roughness: 0.3,
  });

  const body = new THREE.Mesh(buildBody(), paint);
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // Dark glass: raked screen, side glass, sloping tailgate.
  glassSheet(group, glassMat, [
    [-0.66, 1.62, 0.42], [0.66, 1.62, 0.42],
    [-0.84, 1.12, 0.78], [0.84, 1.12, 0.78],
  ]);
  glassSheet(group, glassMat, [
    [-0.55, 1.64, -1.22], [0.55, 1.64, -1.22],
    [-0.7, 1.14, -1.7], [0.7, 1.14, -1.7],
  ]);
  for (const side of [-1, 1]) {
    glassSheet(group, glassMat, [
      [side * 0.9, 1.5, 0.28], [side * 0.9, 1.08, 0.32],
      [side * 0.88, 1.52, -0.15], [side * 0.9, 1.08, -0.15],
      [side * 0.86, 1.55, -0.7], [side * 0.88, 1.08, -0.7],
      [side * 0.84, 1.5, -1.12], [side * 0.86, 1.1, -1.12],
    ]);
  }

  // Black roof rails follow the curved roof.
  const railCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 1.7, 0.35),
    new THREE.Vector3(0, 1.78, -0.2),
    new THREE.Vector3(0, 1.76, -0.9),
    new THREE.Vector3(0, 1.62, -1.25),
  ]);
  for (const side of [-1, 1]) {
    const rail = new THREE.Mesh(new THREE.TubeGeometry(railCurve, 20, 0.025, 6, false), black);
    rail.position.x = side * 0.48;
    rail.castShadow = true;
    group.add(rail);
  }

  // Grille: horizontal slats only. The badge spot stays empty.
  const grille: THREE.Mesh[] = [];
  for (let i = 0; i < 5; i++) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.72 - i * 0.02, 0.035, 0.04), i % 2 ? chrome : black);
    bar.position.set(0, 0.58 + i * 0.07, 2.3);
    group.add(bar);
    grille.push(bar);
  }

  const headlights: THREE.Mesh[] = [];
  const brakeLights: THREE.Mesh[] = [];
  for (const side of [-1, 1]) {
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.16, 18, 12), lampWhite);
    lamp.scale.set(1.7, 0.48, 0.72);
    lamp.position.set(side * 0.7, 0.78, 2.18);
    lamp.rotation.y = side * -0.55;
    lamp.rotation.z = side * -0.08;
    group.add(lamp);
    headlights.push(lamp);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.03, 0.06), lampWhite);
    brow.position.set(side * 0.62, 0.9, 2.12);
    brow.rotation.y = side * -0.6;
    group.add(brow);
    headlights.push(brow);
    const aux = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), lampWhite);
    aux.position.set(side * 0.42, 0.46, 2.32);
    group.add(aux);
    headlights.push(aux);

    const tail = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 10), brakeMat);
    tail.scale.set(1.5, 0.55, 0.45);
    tail.position.set(side * 0.72, 0.92, -2.22);
    tail.rotation.y = side * 0.4;
    group.add(tail);
    brakeLights.push(tail);
  }
  const high = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.035, 0.03), brakeMat);
  high.position.set(0, 1.58, -1.2);
  group.add(high);
  brakeLights.push(high);

  // Chrome lower trim and the beltline, not a second body.
  const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.06, 3.3), chrome);
  skirt.position.set(0.96, 0.42, 0.05);
  group.add(skirt.clone(), skirt);
  (group.children[group.children.length - 2] as THREE.Mesh).position.x = -0.96;
  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.025, 2.4), chrome);
  belt.position.set(0.93, 1.04, -0.15);
  group.add(belt);
  const beltL = belt.clone();
  beltL.position.x = -0.93;
  group.add(beltL);

  // Mirrors.
  for (const side of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.04, 0.06), paint);
    arm.position.set(side * 1.02, 1.12, 0.55);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.08), paint);
    head.position.set(side * 1.1, 1.14, 0.62);
    group.add(arm, head);
  }

  const wheels = addWheels(group, black, chrome);

  // Cabin: brown leather, dark dash, blank steering hub.
  const leather = new THREE.MeshStandardMaterial({ color: 0x8a6244, roughness: 0.62 });
  const dash = new THREE.MeshStandardMaterial({ color: 0x1c1c1e, roughness: 0.45 });
  const wood = new THREE.MeshStandardMaterial({ color: 0x6b3a24, roughness: 0.4 });
  addBox(group, 0.42, 0.28, 0.46, leather, -0.38, 0.72, 0.12);
  addBox(group, 0.42, 0.28, 0.46, leather, 0.38, 0.72, 0.12);
  addBox(group, 1.15, 0.16, 0.42, leather, 0, 0.78, -0.85);
  addBox(group, 1.3, 0.22, 0.38, dash, 0, 0.98, 0.72);
  addBox(group, 1.1, 0.04, 0.08, wood, 0, 1.08, 0.7);
  const wheel = new THREE.Group();
  wheel.position.set(-0.38, 1.05, 0.58);
  wheel.rotation.x = 0.55;
  wheel.add(new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.018, 8, 18), black));
  const hub = new THREE.Mesh(new THREE.CircleGeometry(0.055, 16), black);
  hub.position.z = 0.02;
  wheel.add(hub);
  group.add(wheel);

  return { paint, headlights, brakeLights, wheels };
}

function addWheels(group: THREE.Group, black: THREE.Material, chrome: THREE.Material): ShellParts['wheels'] {
  const wheels: ShellParts['wheels'] = [];
  const face = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.35, metalness: 0.55 });
  for (const [x, z, steer] of [
    [-0.84, 1.52, true],
    [0.84, 1.52, true],
    [-0.84, -1.52, false],
    [0.84, -1.52, false],
  ] as const) {
    const pivot = new THREE.Group();
    pivot.position.set(x, 0.39, z);
    const spin = new THREE.Group();
    const tyre = new THREE.Mesh(
      new THREE.CylinderGeometry(0.39, 0.39, 0.24, 28),
      new THREE.MeshStandardMaterial({ color: 0x161616, roughness: 0.9 }),
    );
    tyre.rotation.z = Math.PI / 2;
    tyre.castShadow = true;
    spin.add(tyre);
    for (const side of [-1, 1]) {
      for (let i = 0; i < 10; i++) {
        const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.28, 0.04), face);
        const a = (i / 10) * Math.PI * 2;
        spoke.position.set(side * 0.08, Math.sin(a) * 0.12, Math.cos(a) * 0.12);
        spoke.rotation.x = a;
        spin.add(spoke);
      }
      const lip = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.02, 6, 24), face);
      lip.rotation.y = Math.PI / 2;
      lip.position.x = side * 0.07;
      spin.add(lip);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.02, 12), chrome);
      cap.rotation.z = Math.PI / 2;
      cap.position.x = side * 0.1;
      spin.add(cap);
    }
    pivot.add(spin);
    group.add(pivot);
    wheels.push({ pivot, spin, steer });
    const liner = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.04, 6, 12, Math.PI), black);
    liner.rotation.y = Math.PI / 2;
    liner.rotation.x = Math.PI;
    liner.position.set(x, 0.55, z);
    group.add(liner);
  }
  return wheels;
}

function addBox(
  parent: THREE.Object3D,
  w: number,
  h: number,
  d: number,
  material: THREE.Material,
  x: number,
  y: number,
  z: number,
): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}
