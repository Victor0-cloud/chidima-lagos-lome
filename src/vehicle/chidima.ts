import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { makeChidima, makeUju } from '../characters/figures';
import { logoCanvas, PREVIEW_SPONSORS, reviewName, type SponsorTier } from '../sponsors/logo';
import { CAR_FALLBACK_URL, CAR_MODEL_URL } from './car-config';

/** Kenney SUV Luxury is about 2.86 m long. Scale it to a mid-size SUV. The ML file is already real size. */
const KENNEY_SCALE = 1.68;

export interface ChidimaRig {
  group: THREE.Group;
  setSteer: (steer: number) => void;
  setRoll: (speed: number, dt: number) => void;
  setLamps: (night: number, braking: boolean) => void;
  addDonor: (name: string) => void;
  addSponsor: (name: string, tier: SponsorTier) => { ok: boolean; reason?: string };
  setCharityLivery: () => void;
}

export function createChidima(): ChidimaRig {
  const group = new THREE.Group();
  group.name = 'chidima';
  const wheels: { node: THREE.Object3D; steer: boolean }[] = [];
  const paint = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.25,
    metalness: 0.06,
    clearcoat: 0.85,
    clearcoatRoughness: 0.12,
  });
  const black = new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.45, metalness: 0.35 });
  const cargo = new THREE.Group();
  cargo.name = 'cargo';
  group.add(cargo);
  const loader = new GLTFLoader();
  const base = import.meta.env.BASE_URL;
  const mount = (gltf: { scene: THREE.Group }, scale: number, kenney: boolean) => {
    const root = gltf.scene;
    root.scale.setScalar(scale);
    root.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      const source = mesh.material as THREE.MeshStandardMaterial;
      if (kenney && source?.map && !`${mesh.name} ${mesh.parent?.name ?? ''}`.includes('wheel')) {
        source.map.colorSpace = THREE.SRGBColorSpace;
        paint.map = source.map;
        mesh.material = paint;
      } else if (!kenney && source?.color && source.color.r > 0.7 && source.color.g < 0.45 && source.color.b < 0.25) {
        mesh.material = new THREE.MeshPhysicalMaterial({
          color: source.color,
          metalness: 0.45,
          roughness: 0.25,
          clearcoat: 0.85,
          clearcoatRoughness: 0.12,
        });
      }
    });
    root.traverse((obj) => {
      const pivot = obj.name.startsWith('wheel-') && !obj.parent?.name.startsWith('wheel-');
      if (!pivot) return;
      wheels.push({ node: obj, steer: obj.name.startsWith('wheel-front') });
    });
    group.add(root);
    const box = new THREE.Box3().setFromObject(root);
    cargo.position.y = box.max.y + 0.04 - 2.08;
  };
  loader.load(
    `${base}${CAR_MODEL_URL}`,
    (gltf) => mount(gltf, 1, false),
    undefined,
    () => loader.load(`${base}${CAR_FALLBACK_URL}`, (gltf) => mount(gltf, KENNEY_SCALE, true)),
  );
  addRoofLoad(cargo, black);
  addCrew(group);
  addDish(group);

  const plate = plateTexture();
  const plateMat = new THREE.MeshStandardMaterial({ map: plate, roughness: 0.6 });
  addBox(group, 0.38, 0.14, 0.02, plateMat, 0, 0.42, 2.4);
  addBox(group, 0.38, 0.14, 0.02, plateMat, 0, 0.5, -2.34);

  const ribbonMat = new THREE.MeshStandardMaterial({
    map: ribbonTexture(),
    transparent: true,
    depthWrite: false,
    roughness: 0.5,
  });
  const ribbon = addBox(group, 0.22, 0.3, 0.01, ribbonMat, 0.28, 1.32, -1.55);
  ribbon.rotation.x = 0.55;

  const donorCanvas = document.createElement('canvas');
  donorCanvas.width = 256;
  donorCanvas.height = 128;
  const donorMap = new THREE.CanvasTexture(donorCanvas);
  const donor = addBox(
    group,
    0.42,
    0.18,
    0.01,
    new THREE.MeshStandardMaterial({ map: donorMap, transparent: true, depthWrite: false }),
    -0.4,
    0.7,
    -2.28,
  );
  paintDonor(donorCanvas, []);
  donorMap.needsUpdate = true;
  const names: string[] = [];

  return {
    group,
    setSteer: (steer) => {
      const angle = steer * 0.4;
      for (const wheel of wheels) if (wheel.steer) wheel.node.rotation.y = angle;
    },
    setRoll: (speed, dt) => {
      const spin = speed * dt * 1.6;
      for (const wheel of wheels) wheel.node.rotateX(spin);
    },
    setLamps: () => undefined,
    addDonor: (name) => {
      if (!name || names.includes(name)) return;
      names.push(name);
      paintDonor(donorCanvas, names);
      donorMap.needsUpdate = true;
    },
    addSponsor: (name, tier) => placeSponsor(group, name, tier),
    setCharityLivery: () => {
      const map = new THREE.CanvasTexture(liveryCanvas());
      map.colorSpace = THREE.SRGBColorSpace;
      map.wrapS = THREE.RepeatWrapping;
      map.wrapT = THREE.RepeatWrapping;
      paint.color.set(0xffffff);
      paint.map = map;
      paint.needsUpdate = true;
    },
  };
}

function addCrew(group: THREE.Group): void {
  const driver = makeChidima();
  driver.position.set(-0.36, 0.78, 0.05);
  driver.scale.setScalar(0.92);
  const rider = makeUju();
  rider.position.set(0.36, 0.78, 0.02);
  rider.scale.setScalar(0.9);
  group.add(driver, rider);
}

function addDish(group: THREE.Group): void {
  const white = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });
  const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.035, 18), white);
  dish.position.set(0, 1.05, 0.55);
  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.012, 0.012, 0.16, 6),
    new THREE.MeshStandardMaterial({ color: 0x334155 }),
  );
  stem.position.set(0, 1.14, 0.55);
  const screen = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.14, 0.02),
    new THREE.MeshStandardMaterial({ color: 0x101418, roughness: 0.35, metalness: 0.4 }),
  );
  screen.position.set(0.34, 0.98, 0.42);
  screen.rotation.x = -0.4;
  group.add(dish, stem, screen);
}

function addRoofLoad(group: THREE.Group, black: THREE.Material): void {
  const carrier = new THREE.MeshStandardMaterial({ color: 0x2a2e33, roughness: 0.55, metalness: 0.4 });
  addBox(group, 0.05, 0.04, 1.6, black, -0.48, 2.08, -0.2);
  addBox(group, 0.05, 0.04, 1.6, black, 0.48, 2.08, -0.2);
  addBox(group, 0.7, 0.04, 0.7, carrier, 0, 2.12, -1.15);
  const tyre = new THREE.Mesh(
    new THREE.TorusGeometry(0.3, 0.07, 8, 18),
    new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.9 }),
  );
  tyre.rotation.x = Math.PI / 2;
  tyre.position.set(0, 2.32, -1.15);
  const rim = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.18, 0.05, 16),
    new THREE.MeshStandardMaterial({ color: 0xe2b007, roughness: 0.4, metalness: 0.35 }),
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.set(0, 2.32, -1.15);
  group.add(tyre, rim);
  addBox(group, 0.04, 0.02, 0.62, black, 0, 2.04, -0.95);
  const panel = addBox(
    group,
    0.68,
    0.03,
    0.4,
    new THREE.MeshStandardMaterial({ color: 0x1e3a4c, roughness: 0.35, metalness: 0.25 }),
    0.02,
    1.92,
    0.05,
  );
  panel.rotation.x = -0.06;
  const shell = new THREE.MeshStandardMaterial({ color: 0xd8d2c8, roughness: 0.45 });
  const duffel = new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.8 });
  const box = new THREE.MeshStandardMaterial({ color: 0xc4a574, roughness: 0.9 });
  const power = new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.5 });
  addBox(group, 0.4, 0.26, 0.26, shell, -0.26, 0.82, -1.5);
  addBox(group, 0.34, 0.3, 0.2, shell, 0.22, 0.84, -1.58);
  addBox(group, 0.42, 0.14, 0.18, duffel, 0.02, 0.74, -1.28);
  addBox(group, 0.26, 0.2, 0.22, box, -0.2, 1.02, -1.48);
  addBox(group, 0.2, 0.14, 0.16, power, 0.26, 0.74, -1.25);
}

const SPONSOR_SLOTS: { tier: SponsorTier; w: number; h: number; x: number; y: number; z: number; rx: number; ry: number }[] = [
  { tier: 'individual', w: 0.26, h: 0.26, x: -0.96, y: 0.86, z: 0.15, rx: 0, ry: -Math.PI / 2 },
  { tier: 'individual', w: 0.26, h: 0.26, x: 0.96, y: 0.86, z: -0.15, rx: 0, ry: Math.PI / 2 },
  { tier: 'individual', w: 0.24, h: 0.24, x: -0.36, y: 0.78, z: -2.2, rx: 0, ry: Math.PI },
  { tier: 'individual', w: 0.24, h: 0.24, x: 0.32, y: 0.78, z: -2.2, rx: 0, ry: Math.PI },
  { tier: 'corporate', w: 0.62, h: 0.32, x: 0, y: 1.02, z: 1.45, rx: -1.15, ry: 0 },
  { tier: 'corporate', w: 0.82, h: 0.36, x: 0.98, y: 0.95, z: 0.35, rx: 0, ry: Math.PI / 2 },
  { tier: 'corporate', w: 0.82, h: 0.36, x: -0.98, y: 0.95, z: 0.05, rx: 0, ry: -Math.PI / 2 },
];
const sponsorUsed = new Set<number>();

function placeSponsor(group: THREE.Group, name: string, tier: SponsorTier): { ok: boolean; reason?: string } {
  const review = reviewName(name);
  if (!review.ok) return review;
  const index = SPONSOR_SLOTS.findIndex((slot, i) => slot.tier === tier && !sponsorUsed.has(i));
  if (index < 0) return { ok: false, reason: `No free ${tier} slot.` };
  sponsorUsed.add(index);
  const slot = SPONSOR_SLOTS[index];
  const map = new THREE.CanvasTexture(logoCanvas(name, tier));
  map.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(slot.w, slot.h),
    new THREE.MeshStandardMaterial({ map, roughness: 0.45, transparent: true }),
  );
  mesh.position.set(slot.x, slot.y, slot.z);
  mesh.rotation.set(slot.rx, slot.ry, 0);
  group.add(mesh);
  return { ok: true };
}

export function seedPreviewSponsors(rig: ChidimaRig): void {
  for (const sponsor of PREVIEW_SPONSORS) rig.addSponsor(sponsor.name, sponsor.tier);
}

function liveryCanvas(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const g = canvas.getContext('2d')!;
  g.fillStyle = '#f04a16';
  g.fillRect(0, 0, 256, 256);
  g.strokeStyle = '#f472b6';
  g.lineWidth = 18;
  for (let i = -2; i < 6; i++) {
    g.beginPath();
    g.moveTo(i * 48, 0);
    g.lineTo(i * 48 + 80, 256);
    g.stroke();
  }
  g.strokeStyle = '#f5d90a';
  g.lineWidth = 6;
  for (let i = -2; i < 6; i++) {
    g.beginPath();
    g.moveTo(i * 48 + 16, 0);
    g.lineTo(i * 48 + 96, 256);
    g.stroke();
  }
  return canvas;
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

function plateTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const g = c.getContext('2d')!;
  g.fillStyle = '#f4f7f2';
  g.fillRect(0, 0, 256, 128);
  g.fillStyle = '#1f8a4c';
  g.fillRect(0, 0, 256, 28);
  g.fillRect(0, 100, 256, 28);
  g.fillStyle = '#f4f7f2';
  g.font = 'bold 16px sans-serif';
  g.textAlign = 'center';
  g.fillText('LAGOS', 128, 20);
  g.fillStyle = '#14233b';
  g.font = 'bold 54px sans-serif';
  g.fillText('CHD 350', 128, 82);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function ribbonTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 320;
  const g = c.getContext('2d')!;
  g.clearRect(0, 0, 256, 320);
  g.lineCap = 'round';
  g.strokeStyle = '#e23b78';
  g.lineWidth = 28;
  g.beginPath();
  g.moveTo(128, 270);
  g.quadraticCurveTo(28, 180, 78, 96);
  g.quadraticCurveTo(110, 40, 128, 108);
  g.quadraticCurveTo(146, 40, 178, 96);
  g.quadraticCurveTo(228, 180, 128, 270);
  g.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function paintDonor(canvas: HTMLCanvasElement, names: string[]): void {
  const g = canvas.getContext('2d')!;
  g.clearRect(0, 0, canvas.width, canvas.height);
  if (names.length === 0) return;
  g.fillStyle = 'rgba(255,248,236,0.92)';
  g.fillRect(0, 0, canvas.width, canvas.height);
  g.fillStyle = '#14233b';
  g.font = 'bold 28px sans-serif';
  g.textAlign = 'center';
  names.slice(-3).forEach((name, i) => g.fillText(name, 128, 36 + i * 34));
}
