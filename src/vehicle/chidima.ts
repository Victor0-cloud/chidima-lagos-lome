import * as THREE from 'three';
import type { CharacterId } from '../characters/types';
import { makeChidima, makeUju } from '../characters/figures';
import { createSnapChidima, createSnapUju } from '../photo/snap-characters';
import { logoCanvas, PREVIEW_SPONSORS, reviewName, type SponsorTier } from '../sponsors/logo';
import { buildW166Core } from './chidima-w166-v2';

export type CrewScenePose =
  | 'side-suv'
  | 'joint-front'
  | 'landmark-pair'
  | 'dining'
  | 'beach'
  | 'horses';

export interface ChidimaRig {
  group: THREE.Group;
  setSteer: (steer: number) => void;
  setRoll: (speed: number, dt: number) => void;
  setLamps: (night: number, braking: boolean) => void;
  setDriver: (driverId: CharacterId) => void;
  setCrewOutside: (outside: boolean, celebrate?: boolean, clockSec?: number) => void;
  setCrewScenePose: (
    pose: CrewScenePose,
    sideSign?: -1 | 1,
    celebrate?: boolean,
    clockSec?: number,
  ) => void;
  triggerWave: () => void;
  triggerIceSplash: (target: 'chidima' | 'uju' | 'fan') => void;
  updateWave: (dt: number) => void;
  setBoostVisual: (intensity: number, clockSec: number) => void;
  addDonor: (name: string) => void;
  addSponsor: (name: string, tier: SponsorTier) => { ok: boolean; reason?: string };
  setCharityLivery: () => void;
  /** Ad manifest ML350 decal: a 3:1 artwork on both rear doors (the two corporate side slots). Null removes it. */
  setDecal: (art: HTMLCanvasElement | null) => void;
  /** Optional coin-store paint job. Null restores the factory orange. */
  setPaint: (hex: number | null) => void;
}

/**
 * Live-game CHIDIMA SUV rig powered by the approved Phase 3 W166 Mercedes-Benz ML 350 4MATIC core,
 * with Chidima & Uju visibly seated driving inside the cabin.
 */
export function createChidima(): ChidimaRig {
  sponsorUsed.clear();
  decalMeshes = [];

  const core = buildW166Core({
    groupName: 'chidima',
    paintEnvIntensity: 0.62,
    paintMetalness: 0.3,
    glassOpacity: 0.22,
    includeInteriorCabin: true,
  });
  const { group, headMat, drlMat, brakeMat, beams, mlBodyPaint, kenneyPaint } = core;
  const factoryPaint = mlBodyPaint.color.getHex();
  const factoryKenney = kenneyPaint.color.getHex();

  // Front-angled cabin fill so Chidima & Uju (plus hands on steering wheel) read brightly inside windshield & side windows
  const cabinLight = new THREE.PointLight(0xfff6e8, 1.25, 2.6);
  cabinLight.position.set(0, 1.43, 0.28);
  group.add(cabinLight);

  // Rear interior luggage stowage nested cleanly behind the rear seats inside cargo bay
  const cargo = new THREE.Group();
  cargo.name = 'cargo';
  group.add(cargo);
  addTrunkLuggage(cargo);

  const crewFigs = addCrew(group);
  const outsideFigs = {
    chidima: createSnapChidima(),
    uju: createSnapUju(),
  };
  outsideFigs.chidima.visible = false;
  outsideFigs.uju.visible = false;
  outsideFigs.chidima.scale.setScalar(0.98);
  outsideFigs.uju.scale.setScalar(0.98);
  group.add(outsideFigs.chidima, outsideFigs.uju);

  const waveHands = buildWindowWaveHands(group);
  const iceRig = buildIceSplashRig(group);
  const boostFx = buildTurboBoostEffects(group);
  let waveRemain = 0;
  let waveClock = 0;
  let iceRemain = 0;
  let iceTargetX = 1.52;
  let iceTargetZ = 0.65;

  const ribbonMat = new THREE.MeshStandardMaterial({
    map: ribbonTexture(),
    transparent: true,
    depthWrite: false,
    roughness: 0.5,
  });
  const ribbon = addBox(group, 0.2, 0.26, 0.01, ribbonMat, 0.28, 1.24, -1.72);
  ribbon.rotation.x = 0.52;

  const donorCanvas = document.createElement('canvas');
  donorCanvas.width = 256;
  donorCanvas.height = 128;
  const donorMap = new THREE.CanvasTexture(donorCanvas);
  const donorPlaque = addBox(
    group,
    0.34,
    0.12,
    0.01,
    new THREE.MeshStandardMaterial({ map: donorMap, transparent: true, depthWrite: false }),
    -0.38,
    0.72,
    -1.968,
  );
  donorPlaque.rotation.x = -0.1;
  paintDonor(donorCanvas, []);
  donorMap.needsUpdate = true;
  const names: string[] = [];

  let crewExited = false;
  return {
    group,
    setSteer: (steer) => core.setSteer(steer),
    setRoll: (speed, dt) => core.setRoll(speed, dt),
    setLamps: (night, braking) => {
      const headOn = night > 0.32;
      headMat.emissiveIntensity = headOn ? 3.1 : 1.45;
      drlMat.emissiveIntensity = headOn ? 2.4 : 1.55;
      for (const beam of beams) {
        beam.visible = headOn;
        (beam.material as THREE.MeshBasicMaterial).opacity = Math.min(0.28, Math.max(0, (night - 0.3) * 0.42));
      }
      brakeMat.emissiveIntensity = braking ? 3.4 : headOn ? 1.75 : 1.2;
    },
    setDriver: (driverId) => {
      if (crewExited) return;
      outsideFigs.chidima.visible = false;
      outsideFigs.uju.visible = false;
      crewFigs.chidima.visible = true;
      crewFigs.uju.visible = true;
      const setRole = (fig: THREE.Group, role: 'driver' | 'passenger') => {
        const fn = fig.userData.setRole as ((r: 'driver' | 'passenger') => void) | undefined;
        fn?.(role);
      };
      if (driverId === 'uju') {
        crewFigs.uju.position.set(0.36, 0.805, 0.06);
        crewFigs.chidima.position.set(-0.36, 0.805, 0.04);
        setRole(crewFigs.uju, 'driver');
        setRole(crewFigs.chidima, 'passenger');
      } else {
        crewFigs.chidima.position.set(0.36, 0.805, 0.06);
        crewFigs.uju.position.set(-0.36, 0.805, 0.04);
        setRole(crewFigs.chidima, 'driver');
        setRole(crewFigs.uju, 'passenger');
      }
      crewFigs.chidima.scale.setScalar(0.81);
      crewFigs.uju.scale.setScalar(0.81);
      crewFigs.chidima.rotation.y = 0;
      crewFigs.uju.rotation.y = 0;
    },
    setCrewOutside: (outside, celebrate = false, clockSec = 0) => {
      crewExited = outside;
      if (!outside) {
        outsideFigs.chidima.visible = false;
        outsideFigs.uju.visible = false;
        crewFigs.chidima.visible = true;
        crewFigs.uju.visible = true;
        return;
      }
      crewFigs.chidima.visible = false;
      crewFigs.uju.visible = false;
      outsideFigs.chidima.visible = true;
      outsideFigs.uju.visible = true;
      const bounceC = celebrate ? Math.abs(Math.sin(clockSec * 8)) * 0.14 : 0;
      const bounceU = celebrate ? Math.abs(Math.sin(clockSec * 8 + 1.2)) * 0.14 : 0;
      outsideFigs.uju.position.set(1.58, bounceU, 1.15);
      outsideFigs.uju.scale.setScalar(0.95);
      outsideFigs.uju.rotation.y = 0.72;
      outsideFigs.chidima.position.set(2.22, bounceC, 0.35);
      outsideFigs.chidima.scale.setScalar(0.95);
      outsideFigs.chidima.rotation.y = 0.72;
    },
    setCrewScenePose: (pose, sideSign = 1, celebrate = false, clockSec = 0) => {
      crewExited = true;
      crewFigs.chidima.visible = false;
      crewFigs.uju.visible = false;
      outsideFigs.chidima.visible = true;
      outsideFigs.uju.visible = true;
      const bounceC = celebrate ? Math.abs(Math.sin(clockSec * 7.5)) * 0.12 : 0;
      const bounceU = celebrate ? Math.abs(Math.sin(clockSec * 7.5 + 1.1)) * 0.12 : 0;
      const faceYaw = sideSign > 0 ? 0.58 : -0.58;
      if (pose === 'joint-front') {
        outsideFigs.uju.position.set(-0.44, bounceU, 2.9);
        outsideFigs.chidima.position.set(0.44, bounceC, 2.9);
        outsideFigs.uju.rotation.y = 0.08;
        outsideFigs.chidima.rotation.y = -0.08;
      } else if (pose === 'landmark-pair') {
        outsideFigs.uju.position.set(sideSign * 1.92, bounceU, 1.25);
        outsideFigs.chidima.position.set(sideSign * 2.45, bounceC, 0.45);
        outsideFigs.uju.rotation.y = -faceYaw;
        outsideFigs.chidima.rotation.y = -faceYaw;
      } else if (pose === 'dining') {
        outsideFigs.uju.position.set(sideSign * 3.05, bounceU, 0.65);
        outsideFigs.chidima.position.set(sideSign * 3.15, bounceC, -0.35);
        outsideFigs.uju.rotation.y = sideSign * 1.5;
        outsideFigs.chidima.rotation.y = sideSign * 1.35;
      } else if (pose === 'horses') {
        outsideFigs.uju.position.set(sideSign * 3.85, bounceU, 1.05);
        outsideFigs.chidima.position.set(sideSign * 3.9, bounceC, 0.12);
        outsideFigs.uju.rotation.y = -sideSign * 0.88;
        outsideFigs.chidima.rotation.y = -sideSign * 0.85;
      } else if (pose === 'beach') {
        outsideFigs.uju.position.set(sideSign * 2.42, bounceU, 1.32);
        outsideFigs.chidima.position.set(sideSign * 2.88, bounceC, 0.48);
        outsideFigs.uju.rotation.y = -sideSign * 0.65;
        outsideFigs.chidima.rotation.y = -sideSign * 0.65;
      } else {
        outsideFigs.uju.position.set(1.58, bounceU, 1.15);
        outsideFigs.chidima.position.set(2.22, bounceC, 0.35);
        outsideFigs.uju.rotation.y = 0.72;
        outsideFigs.chidima.rotation.y = 0.72;
      }
      outsideFigs.chidima.scale.setScalar(0.95);
      outsideFigs.uju.scale.setScalar(0.95);
    },
    triggerWave: () => {
      waveRemain = 2.6;
    },
    triggerIceSplash: (target) => {
      iceRemain = 2.2;
      if (target === 'chidima') {
        iceTargetX = 1.52;
        iceTargetZ = 0.65;
      } else if (target === 'uju') {
        iceTargetX = 1.48;
        iceTargetZ = -0.35;
      } else {
        iceTargetX = 2.45;
        iceTargetZ = 0.15;
      }
      iceRig.reset();
    },
    updateWave: (dt) => {
      if (iceRemain > 0) {
        iceRemain = Math.max(0, iceRemain - dt);
        const u = 1 - iceRemain / 2.2;
        iceRig.root.visible = true;
        iceRig.root.position.set(iceTargetX, 0, iceTargetZ);
        iceRig.bucket.rotation.z = u < 0.25 ? (u / 0.25) * 2.2 : 2.2;
        iceRig.updateDroplets(dt, u);
      } else {
        iceRig.root.visible = false;
      }
      if (waveRemain <= 0) {
        waveHands.left.visible = false;
        waveHands.right.visible = false;
        return;
      }
      waveRemain = Math.max(0, waveRemain - dt);
      waveClock += dt;
      const extend =
        waveRemain > 2.35
          ? (2.6 - waveRemain) / 0.25
          : waveRemain < 0.28
            ? waveRemain / 0.28
            : 1;
      const e = Math.max(0, Math.min(1, extend));
      waveHands.left.visible = e > 0.02;
      waveHands.right.visible = e > 0.02;

      waveHands.left.position.set(0.58 + 0.34 * e, 1.16 + 0.14 * e, 0.16);
      waveHands.right.position.set(-0.58 - 0.34 * e, 1.16 + 0.14 * e, 0.16);
      waveHands.left.scale.setScalar(0.55 + 0.45 * e);
      waveHands.right.scale.setScalar(0.55 + 0.45 * e);

      const swing = Math.sin(waveClock * 15) * 0.44;
      waveHands.leftPivot.rotation.z = -0.68 + swing;
      waveHands.rightPivot.rotation.z = 0.68 - swing;
      waveHands.leftPivot.rotation.x = Math.cos(waveClock * 7.5) * 0.14;
      waveHands.rightPivot.rotation.x = -Math.cos(waveClock * 7.5) * 0.14;
    },
    setBoostVisual: (intensity, clockSec) => {
      boostFx.update(intensity, clockSec);
    },
    addDonor: (name) => {
      if (!name || names.includes(name)) return;
      names.push(name);
      paintDonor(donorCanvas, names);
      donorMap.needsUpdate = true;
    },
    addSponsor: (name, tier) => placeSponsor(group, name, tier),
    setDecal: (art) => placeDecal(group, art),
    setPaint: (hex) => {
      if (mlBodyPaint.map) return; // charity livery wins
      mlBodyPaint.color.set(hex ?? factoryPaint);
      kenneyPaint.color.set(hex ?? factoryKenney);
    },
    setCharityLivery: () => {
      const map = new THREE.CanvasTexture(liveryCanvas());
      map.colorSpace = THREE.SRGBColorSpace;
      map.wrapS = THREE.RepeatWrapping;
      map.wrapT = THREE.RepeatWrapping;
      map.repeat.set(3, 3);
      mlBodyPaint.color.set(0xffffff);
      mlBodyPaint.map = map;
      mlBodyPaint.needsUpdate = true;
      kenneyPaint.color.set(0xffffff);
      kenneyPaint.map = map;
      kenneyPaint.needsUpdate = true;
    },
  };
}

function addCrew(group: THREE.Group): { chidima: THREE.Group; uju: THREE.Group } {
  const driver = makeChidima();
  driver.position.set(0.36, 0.805, 0.06);
  driver.scale.setScalar(0.81);
  (driver.userData.setRole as ((r: 'driver' | 'passenger') => void) | undefined)?.('driver');
  const rider = makeUju();
  rider.position.set(-0.36, 0.805, 0.04);
  rider.scale.setScalar(0.81);
  (rider.userData.setRole as ((r: 'driver' | 'passenger') => void) | undefined)?.('passenger');
  group.add(driver, rider);
  return { chidima: driver, uju: rider };
}

function addTrunkLuggage(group: THREE.Group): void {
  const shell = new THREE.MeshStandardMaterial({ color: 0xd8d2c8, roughness: 0.45 });
  const duffel = new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.8 });
  const box = new THREE.MeshStandardMaterial({ color: 0xc4a574, roughness: 0.9 });
  const power = new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.5 });
  addBox(group, 0.38, 0.22, 0.24, shell, -0.24, 0.94, -1.36);
  addBox(group, 0.32, 0.24, 0.2, shell, 0.2, 0.95, -1.4);
  addBox(group, 0.4, 0.14, 0.18, duffel, 0.02, 0.88, -1.18);
  addBox(group, 0.24, 0.16, 0.2, box, -0.18, 1.1, -1.34);
  addBox(group, 0.2, 0.14, 0.16, power, 0.24, 0.88, -1.16);
}

function buildWindowWaveHands(parent: THREE.Group): {
  left: THREE.Group;
  right: THREE.Group;
  leftPivot: THREE.Group;
  rightPivot: THREE.Group;
} {
  const makeArmHand = (side: 1 | -1, sleeveHex: number, skinHex: number) => {
    const root = new THREE.Group();
    root.visible = false;
    const pivot = new THREE.Group();
    root.add(pivot);

    const sleeveMat = new THREE.MeshStandardMaterial({ color: sleeveHex, roughness: 0.52 });
    const cuffMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 });
    const skinMat = new THREE.MeshStandardMaterial({ color: skinHex, roughness: 0.62 });

    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.078, 0.24, 10), sleeveMat);
    sleeve.position.y = 0.12;
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.04, 10), cuffMat);
    cuff.position.y = 0.23;
    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.062, 0.34, 10), skinMat);
    forearm.position.y = 0.39;

    const hand = new THREE.Group();
    hand.position.y = 0.59;
    const palm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.17, 0.055), skinMat);
    hand.add(palm);

    const fingerOffsets = [
      { x: -0.055, y: 0.14, h: 0.12, rz: 0.14 },
      { x: -0.018, y: 0.155, h: 0.14, rz: 0.04 },
      { x: 0.019, y: 0.15, h: 0.135, rz: -0.04 },
      { x: 0.055, y: 0.132, h: 0.11, rz: -0.14 },
    ];
    for (const f of fingerOffsets) {
      const finger = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.017, f.h, 7), skinMat);
      finger.position.set(f.x, f.y, 0);
      finger.rotation.z = f.rz;
      hand.add(finger);
    }
    const thumb = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.02, 0.1, 7), skinMat);
    thumb.position.set(-side * 0.095, 0.03, 0.01);
    thumb.rotation.z = side * 0.68;
    hand.add(thumb);

    pivot.add(sleeve, cuff, forearm, hand);
    parent.add(root);
    return { root, pivot };
  };

  const leftRig = makeArmHand(1, 0x16a34a, 0x7c4a27);
  const rightRig = makeArmHand(-1, 0xe11d48, 0x6b3e26);
  return {
    left: leftRig.root,
    right: rightRig.root,
    leftPivot: leftRig.pivot,
    rightPivot: rightRig.pivot,
  };
}

function buildIceSplashRig(parent: THREE.Group): {
  root: THREE.Group;
  bucket: THREE.Mesh;
  reset: () => void;
  updateDroplets: (dt: number, u: number) => void;
} {
  const root = new THREE.Group();
  root.visible = false;
  const bucketMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, metalness: 0.45, roughness: 0.35 });
  const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.19, 0.34, 14), bucketMat);
  bucket.position.set(0.35, 2.25, 0);
  root.add(bucket);

  const dropMat = new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.7,
    transparent: true,
    opacity: 0.9,
  });
  const iceMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    emissive: 0xe0f2fe,
    emissiveIntensity: 0.45,
    roughness: 0.15,
  });

  const droplets: { mesh: THREE.Mesh; vx: number; vy: number; vz: number }[] = [];
  for (let i = 0; i < 24; i++) {
    const isIce = i % 4 === 0;
    const m = new THREE.Mesh(
      isIce ? new THREE.BoxGeometry(0.11, 0.11, 0.11) : new THREE.SphereGeometry(0.065, 6, 6),
      isIce ? iceMat : dropMat,
    );
    root.add(m);
    droplets.push({ mesh: m, vx: 0, vy: 0, vz: 0 });
  }

  const reset = () => {
    droplets.forEach((d, idx) => {
      const ang = (idx / droplets.length) * Math.PI * 2;
      const rad = 0.08 + (idx % 3) * 0.08;
      d.mesh.position.set(Math.cos(ang) * rad, 1.98 + (idx % 4) * 0.06, Math.sin(ang) * rad);
      d.vx = Math.cos(ang) * (0.45 + (idx % 5) * 0.25);
      d.vy = -1.2 - (idx % 3) * 0.55;
      d.vz = Math.sin(ang) * (0.45 + (idx % 5) * 0.25);
    });
  };

  const updateDroplets = (dt: number, u: number) => {
    for (const d of droplets) {
      d.vy -= 5.8 * dt;
      d.mesh.position.x += d.vx * dt;
      d.mesh.position.y = Math.max(0.08, d.mesh.position.y + d.vy * dt);
      d.mesh.position.z += d.vz * dt;
      d.mesh.rotation.x += dt * 4;
      d.mesh.rotation.y += dt * 5;
      d.mesh.scale.setScalar(u > 0.85 ? Math.max(0.1, (1 - u) / 0.15) : 1);
    }
  };

  parent.add(root);
  return { root, bucket, reset, updateDroplets };
}

// Flush door, hood & rear-panel slots coupled tightly to W166 sheet-metal panels
const SPONSOR_SLOTS: { tier: SponsorTier; w: number; h: number; x: number; y: number; z: number; rx: number; ry: number }[] = [
  { tier: 'individual', w: 0.24, h: 0.12, x: -0.865, y: 0.68, z: 0.18, rx: 0, ry: -Math.PI / 2 },
  { tier: 'individual', w: 0.24, h: 0.12, x: 0.865, y: 0.68, z: 0.18, rx: 0, ry: Math.PI / 2 },
  { tier: 'individual', w: 0.22, h: 0.11, x: -0.34, y: 0.62, z: -1.972, rx: -0.08, ry: Math.PI },
  { tier: 'individual', w: 0.22, h: 0.11, x: 0.34, y: 0.62, z: -1.972, rx: -0.08, ry: Math.PI },
  { tier: 'corporate', w: 0.48, h: 0.2, x: 0, y: 1.132, z: 1.56, rx: -1.34, ry: 0 },
  { tier: 'corporate', w: 0.56, h: 0.19, x: 0.865, y: 0.68, z: -0.22, rx: 0, ry: Math.PI / 2 },
  { tier: 'corporate', w: 0.56, h: 0.19, x: -0.865, y: 0.68, z: -0.22, rx: 0, ry: -Math.PI / 2 },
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
    new THREE.MeshStandardMaterial({ map, roughness: 0.42, transparent: true }),
  );
  mesh.position.set(slot.x, slot.y, slot.z);
  mesh.rotation.set(slot.rx, slot.ry, 0);
  group.add(mesh);
  return { ok: true };
}

/** Corporate side slots (rear doors) reused by the manifest decal so a Dev sponsor can't stack on top of it. */
const DECAL_SLOTS = [5, 6];
let decalMeshes: THREE.Mesh[] = [];

function placeDecal(group: THREE.Group, art: HTMLCanvasElement | null): void {
  for (const mesh of decalMeshes) {
    group.remove(mesh);
    mesh.geometry.dispose();
    (mesh.material as THREE.MeshStandardMaterial).map?.dispose();
    (mesh.material as THREE.Material).dispose();
  }
  decalMeshes = [];
  for (const i of DECAL_SLOTS) sponsorUsed.delete(i);
  if (!art) return;
  const map = new THREE.CanvasTexture(art);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const mat = new THREE.MeshStandardMaterial({
    map,
    roughness: 0.38,
    metalness: 0.05,
    transparent: true,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  for (const i of DECAL_SLOTS) {
    const slot = SPONSOR_SLOTS[i];
    sponsorUsed.add(i);
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(slot.w, slot.h), mat);
    mesh.position.set(slot.x, slot.y, slot.z);
    mesh.rotation.set(slot.rx, slot.ry, 0);
    mesh.name = 'ml350-decal';
    group.add(mesh);
    decalMeshes.push(mesh);
  }
}

/** Redraw hook: call after the decal canvas content changes (e.g. its image finished loading). */
export function refreshDecal(): void {
  for (const mesh of decalMeshes) {
    const map = (mesh.material as THREE.MeshStandardMaterial).map;
    if (map) map.needsUpdate = true;
  }
}

export function seedPreviewSponsors(rig: ChidimaRig): void {
  for (const sponsor of PREVIEW_SPONSORS) rig.addSponsor(sponsor.name, sponsor.tier);
}

function liveryCanvas(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const g = canvas.getContext('2d')!;
  g.fillStyle = '#d94305';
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

function buildTurboBoostEffects(parent: THREE.Group): {
  update: (intensity: number, clockSec: number) => void;
} {
  const root = new THREE.Group();
  root.visible = false;
  parent.add(root);

  const outerMat = new THREE.MeshBasicMaterial({
    color: 0xf97316,
    transparent: true,
    opacity: 0.85,
  });
  const midMat = new THREE.MeshBasicMaterial({
    color: 0xfacc15,
    transparent: true,
    opacity: 0.92,
  });
  const coreMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.95,
  });

  const jets: { outer: THREE.Mesh; mid: THREE.Mesh; core: THREE.Mesh; phase: number }[] = [];
  for (const side of [-1, 1]) {
    const pipeX = side * 0.56;
    const outerGeo = new THREE.ConeGeometry(0.11, 0.9, 10);
    outerGeo.rotateX(-Math.PI / 2);
    outerGeo.translate(0, 0, -0.45);
    const outer = new THREE.Mesh(outerGeo, outerMat);
    outer.position.set(pipeX, 0.36, -2.02);

    const midGeo = new THREE.ConeGeometry(0.072, 0.68, 10);
    midGeo.rotateX(-Math.PI / 2);
    midGeo.translate(0, 0, -0.34);
    const mid = new THREE.Mesh(midGeo, midMat);
    mid.position.set(pipeX, 0.36, -2.02);

    const coreGeo = new THREE.ConeGeometry(0.04, 0.44, 8);
    coreGeo.rotateX(-Math.PI / 2);
    coreGeo.translate(0, 0, -0.22);
    const core = new THREE.Mesh(coreGeo, coreMat);
    core.position.set(pipeX, 0.36, -2.02);

    root.add(outer, mid, core);
    jets.push({ outer, mid, core, phase: side > 0 ? 0 : 1.7 });
  }

  const tailGlow = new THREE.PointLight(0xfb923c, 1.6, 3.8);
  tailGlow.position.set(0, 0.42, -2.45);
  root.add(tailGlow);

  // Controlled supersonic speed streaks flowing smoothly past car flanks
  const streakCyanMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.56,
  });
  const streakGoldMat = new THREE.MeshBasicMaterial({
    color: 0xfde047,
    transparent: true,
    opacity: 0.45,
  });
  const streaks: { mesh: THREE.Mesh; x: number; y: number; offset: number }[] = [];
  for (let i = 0; i < 12; i++) {
    const side = i % 2 === 0 ? 1 : -1;
    const x = side * (1.18 + (i % 4) * 0.34);
    const y = 0.38 + (i % 3) * 0.44;
    const streak = new THREE.Mesh(
      new THREE.BoxGeometry(0.028, 0.028, 1.35 + (i % 3) * 0.45),
      i % 3 === 0 ? streakGoldMat : streakCyanMat,
    );
    streak.position.set(x, y, 0);
    root.add(streak);
    streaks.push({ mesh: streak, x, y, offset: (i / 12) * 5.4 });
  }

  return {
    update: (intensity, clockSec) => {
      if (intensity <= 0.01) {
        root.visible = false;
        return;
      }
      root.visible = true;
      const k = Math.max(0.25, Math.min(1.15, intensity));
      for (const jet of jets) {
        const flick = 0.86 + Math.sin(clockSec * 52 + jet.phase) * 0.18 + Math.cos(clockSec * 31) * 0.08;
        jet.outer.scale.set(1, 1, k * flick);
        jet.mid.scale.set(1, 1, k * (flick * 0.96));
        jet.core.scale.set(1, 1, k * (flick * 0.92));
      }
      tailGlow.intensity = (1.4 + Math.sin(clockSec * 40) * 0.45) * k;
      for (const s of streaks) {
        const flow = ((clockSec * 14 + s.offset) % 5.4) - 2.7;
        s.mesh.position.set(s.x, s.y, -flow);
      }
    },
  };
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
