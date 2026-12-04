import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { CharacterId } from '../characters/types';
import { makeChidima, makeUju } from '../characters/figures';
import { createSnapChidima, createSnapUju } from '../photo/snap-characters';
import { logoCanvas, PREVIEW_SPONSORS, reviewName, type SponsorTier } from '../sponsors/logo';
import { CAR_FALLBACK_URL, CAR_MODEL_URL } from './car-config';

/** Kenney SUV Luxury is about 2.86 m long. Scale it to a mid-size SUV. */
const KENNEY_SCALE = 1.68;
/** Vertical lift for ml-w166.glb so its wheel-arch centres sit at y = 0.38 m and tyres rest flush on y = 0. */
const ML_BODY_LIFT = 0.21;
const WHEEL_RADIUS = 0.38;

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
  addDonor: (name: string) => void;
  addSponsor: (name: string, tier: SponsorTier) => { ok: boolean; reason?: string };
  setCharityLivery: () => void;
}

interface WheelAssembly {
  pivot: THREE.Object3D;
  spin: THREE.Object3D;
  steer: boolean;
}

export function createChidima(): ChidimaRig {
  sponsorUsed.clear();
  const group = new THREE.Group();
  group.name = 'chidima';

  const wheels: WheelAssembly[] = [];
  const kenneyWheels: WheelAssembly[] = [];
  let usingFallback = false;

  // Vivid reference-matched flame orange clearcoat for Chidima the car
  const mlBodyPaint = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(0xff4710),
    roughness: 0.2,
    metalness: 0.09,
    clearcoat: 1.0,
    clearcoatRoughness: 0.07,
    envMapIntensity: 0.62,
    sheen: 0.12,
    sheenColor: new THREE.Color(0xff9248),
  });

  const kenneyPaint = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.22,
    metalness: 0.08,
    clearcoat: 0.9,
    clearcoatRoughness: 0.1,
  });

  const black = new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.45, metalness: 0.35 });

  // Always-present 4 tyres + twin-5-spoke alloy wheels + wheel-well liners + clean unbranded grille & hood cap
  const mlWheelGroup = new THREE.Group();
  mlWheelGroup.name = 'chidima-wheels';
  const archLinerGroup = new THREE.Group();
  archLinerGroup.name = 'chidima-arch-liners';
  const grilleFillGroup = buildGrilleAndHoodFill(mlBodyPaint);

  const builtWheels = buildMlWheels(mlWheelGroup, archLinerGroup);
  wheels.push(...builtWheels);
  group.add(mlWheelGroup, archLinerGroup, grilleFillGroup);

  const cargo = new THREE.Group();
  cargo.name = 'cargo';
  cargo.position.y = 0;
  group.add(cargo);

  const lamps = addLampRig(group);

  const loader = new GLTFLoader();
  const base = import.meta.env.BASE_URL;

  const mount = (gltf: { scene: THREE.Group }, scale: number, kenney: boolean) => {
    const root = gltf.scene;
    root.scale.setScalar(scale);
    if (!kenney) {
      root.position.y = ML_BODY_LIFT;
    } else {
      usingFallback = true;
      mlWheelGroup.visible = false;
      archLinerGroup.visible = false;
      grilleFillGroup.visible = false;
    }

    root.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = true;
      mesh.receiveShadow = true;

      // Hide stray rear tow-spike sliver (Object_2345 at z=-2.4) so rear silhouette is crisp
      if (!kenney && mesh.name === 'Object_2345') {
        mesh.visible = false;
        return;
      }

      // Paint hood-ornament socket & sunroof frame seamlessly in body orange
      if (!kenney && (mesh.name === 'Object_1703' || mesh.name === 'Object_1175')) {
        mesh.material = mlBodyPaint;
        return;
      }

      const source = mesh.material as THREE.MeshStandardMaterial;
      const matName = source?.name ?? '';

      // Wire sculpted 3D taillamp lenses (3043_13 & 3043_14) directly to glowing ruby LED brakeMat!
      if (!kenney && (matName === '3043_13' || matName === '3043_14')) {
        mesh.material = lamps.brakeMat;
        return;
      }

      // Brighten sculpted 3D front headlamp projector bowls (Object_298..336) so lights are never dark/out
      if (
        !kenney &&
        ['Object_298', 'Object_306', 'Object_318', 'Object_330', 'Object_336'].includes(mesh.name)
      ) {
        mesh.material = lamps.headMat;
        return;
      }

      if (kenney && source?.map && !`${mesh.name} ${mesh.parent?.name ?? ''}`.includes('wheel')) {
        source.map.colorSpace = THREE.SRGBColorSpace;
        kenneyPaint.map = source.map;
        mesh.material = kenneyPaint;
      } else if (!kenney && source?.color) {
        if (source.color.r > 0.7 && source.color.g < 0.45 && source.color.b < 0.25) {
          mesh.material = mlBodyPaint;
        } else if (source.transparent || source.opacity < 0.9) {
          mesh.material = new THREE.MeshPhysicalMaterial({
            color: 0x1a2836,
            roughness: 0.06,
            metalness: 0.12,
            transparent: true,
            opacity: 0.34,
            clearcoat: 0.95,
          });
        }
      }
    });

    if (kenney) {
      root.traverse((obj) => {
        const pivot = obj.name.startsWith('wheel-') && !obj.parent?.name.startsWith('wheel-');
        if (!pivot) return;
        kenneyWheels.push({ pivot: obj, spin: obj, steer: obj.name.startsWith('wheel-front') });
      });
    }

    group.add(root);
  };

  loader.load(
    `${base}${CAR_MODEL_URL}`,
    (gltf) => mount(gltf, 1, false),
    undefined,
    () => loader.load(`${base}${CAR_FALLBACK_URL}`, (gltf) => mount(gltf, KENNEY_SCALE, true)),
  );

  addRoofLoad(cargo, black);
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
  let waveRemain = 0;
  let waveClock = 0;
  let iceRemain = 0;
  let iceTargetX = 1.52;
  let iceTargetZ = 0.65;

  // Flush-mounted Lagos CHD 350 plates coupled directly to the front bumper (z=2.338) & rear tailgate recess (z=-1.988)
  const plate = plateTexture();
  const plateMat = new THREE.MeshStandardMaterial({ map: plate, roughness: 0.48 });
  addBox(group, 0.42, 0.105, 0.014, plateMat, 0, 0.465, 2.338);
  const rearPlate = addBox(group, 0.4, 0.105, 0.014, plateMat, 0, 0.72, -1.988);
  rearPlate.rotation.x = -0.1;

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
    0.36,
    0.13,
    0.01,
    new THREE.MeshStandardMaterial({ map: donorMap, transparent: true, depthWrite: false }),
    -0.36,
    0.72,
    -1.978,
  );
  donorPlaque.rotation.x = -0.1;
  paintDonor(donorCanvas, []);
  donorMap.needsUpdate = true;
  const names: string[] = [];

  let crewExited = false;
  return {
    group,
    setSteer: (steer) => {
      const angle = -steer * 0.44;
      const active = usingFallback ? kenneyWheels : wheels;
      for (const wheel of active) {
        if (wheel.steer) wheel.pivot.rotation.y = angle;
      }
    },
    setRoll: (speed, dt) => {
      const spin = (speed * dt) / WHEEL_RADIUS;
      const active = usingFallback ? kenneyWheels : wheels;
      for (const wheel of active) {
        wheel.spin.rotation.x += spin;
      }
    },
    setLamps: (night, braking) => {
      const headOn = night > 0.32;
      lamps.headMat.emissiveIntensity = headOn ? 3.1 : 1.45;
      for (const beam of lamps.beams) {
        beam.visible = headOn;
        (beam.material as THREE.MeshBasicMaterial).opacity = Math.min(0.28, Math.max(0, (night - 0.3) * 0.42));
      }
      lamps.brakeMat.emissiveIntensity = braking ? 3.4 : headOn ? 1.55 : 1.05;
    },
    setDriver: (driverId) => {
      if (crewExited) return;
      outsideFigs.chidima.visible = false;
      outsideFigs.uju.visible = false;
      crewFigs.chidima.visible = true;
      crewFigs.uju.visible = true;
      if (driverId === 'uju') {
        crewFigs.uju.position.set(-0.36, 0.94, 0.05);
        crewFigs.chidima.position.set(0.36, 0.94, 0.02);
      } else {
        crewFigs.chidima.position.set(-0.36, 0.94, 0.05);
        crewFigs.uju.position.set(0.36, 0.94, 0.02);
      }
      crewFigs.chidima.scale.setScalar(0.92);
      crewFigs.uju.scale.setScalar(0.9);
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
      // Full-body stylized Uju (left, purple pants) & Chidima (right, purple vest) standing cleanly side-by-side beside the SUV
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
        // Screen-left = Uju (-X), Screen-right = Chidima (+X) facing front camera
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

      // Left (+X = screen left) & Right (-X = screen right) 3D arms + 5-finger hands slide out the SUV windows and wave!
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

function buildMlWheels(wheelRoot: THREE.Group, linerRoot: THREE.Group): WheelAssembly[] {
  const assemblies: WheelAssembly[] = [];
  const treadMap = tyreTreadTexture();

  const rubberMat = new THREE.MeshStandardMaterial({
    color: 0x1b1d20,
    map: treadMap,
    bumpMap: treadMap,
    bumpScale: 0.012,
    roughness: 0.8,
    metalness: 0.06,
  });

  const alloyMat = new THREE.MeshPhysicalMaterial({
    color: 0x16181c,
    roughness: 0.26,
    metalness: 0.72,
    clearcoat: 0.55,
    clearcoatRoughness: 0.18,
  });

  const rimLipMat = new THREE.MeshStandardMaterial({
    color: 0xd4dae2,
    roughness: 0.2,
    metalness: 0.9,
  });

  const rotorMat = new THREE.MeshStandardMaterial({
    color: 0x8f96a0,
    roughness: 0.34,
    metalness: 0.82,
  });

  const caliperMat = new THREE.MeshStandardMaterial({
    color: 0x2b3038,
    roughness: 0.42,
    metalness: 0.55,
  });

  const linerMat = new THREE.MeshStandardMaterial({
    color: 0x0b0c0f,
    roughness: 0.96,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });

  const halfW = 0.132;
  const rOuter = WHEEL_RADIUS;
  const rRim = 0.246;
  const profile = [
    new THREE.Vector2(rRim, -halfW * 0.86),
    new THREE.Vector2(rRim + 0.022, -halfW * 0.96),
    new THREE.Vector2(rOuter - 0.055, -halfW),
    new THREE.Vector2(rOuter - 0.014, -halfW * 0.9),
    new THREE.Vector2(rOuter, -halfW * 0.68),
    new THREE.Vector2(rOuter + 0.002, 0),
    new THREE.Vector2(rOuter, halfW * 0.68),
    new THREE.Vector2(rOuter - 0.014, halfW * 0.9),
    new THREE.Vector2(rOuter - 0.055, halfW),
    new THREE.Vector2(rRim + 0.022, halfW * 0.96),
    new THREE.Vector2(rRim, halfW * 0.86),
  ];
  const tyreGeo = new THREE.LatheGeometry(profile, 36);
  tyreGeo.rotateZ(-Math.PI / 2);

  const barrelGeo = new THREE.CylinderGeometry(rRim - 0.008, rRim - 0.008, halfW * 1.68, 32, 1, true);
  barrelGeo.rotateZ(Math.PI / 2);

  const specs: { name: string; x: number; z: number; steer: boolean; side: -1 | 1 }[] = [
    { name: 'wheel-front-left', x: -0.8, z: 1.51, steer: true, side: -1 },
    { name: 'wheel-front-right', x: 0.8, z: 1.51, steer: true, side: 1 },
    { name: 'wheel-back-left', x: -0.8, z: -1.11, steer: false, side: -1 },
    { name: 'wheel-back-right', x: 0.8, z: -1.11, steer: false, side: 1 },
  ];

  for (const spec of specs) {
    const pivot = new THREE.Group();
    pivot.name = spec.name;
    pivot.position.set(spec.x, WHEEL_RADIUS, spec.z);

    const rotor = new THREE.Mesh(new THREE.CylinderGeometry(0.172, 0.172, 0.024, 24), rotorMat);
    rotor.rotation.z = Math.PI / 2;
    rotor.position.x = spec.side * 0.03;
    const caliper = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.115, 0.078), caliperMat);
    caliper.position.set(spec.side * 0.032, 0.055, spec.z > 0 ? -0.115 : 0.115);
    pivot.add(rotor, caliper);

    const spin = new THREE.Group();
    spin.name = `${spec.name}-spin`;

    const tyre = new THREE.Mesh(tyreGeo, rubberMat);
    tyre.castShadow = true;
    tyre.receiveShadow = true;
    spin.add(tyre);

    const barrel = new THREE.Mesh(barrelGeo, alloyMat);
    spin.add(barrel);

    const outerX = spec.side * (halfW * 0.84);
    const lip = new THREE.Mesh(new THREE.TorusGeometry(rRim - 0.002, 0.0085, 10, 36), rimLipMat);
    lip.rotation.y = Math.PI / 2;
    lip.position.x = outerX;
    spin.add(lip);

    const flange = new THREE.Mesh(new THREE.TorusGeometry(rRim - 0.016, 0.013, 10, 36), alloyMat);
    flange.rotation.y = Math.PI / 2;
    flange.position.x = spec.side * (halfW * 0.78);
    spin.add(flange);

    const spokeLen = rRim - 0.052;
    const spokeMidR = 0.048 + spokeLen * 0.5;
    for (let i = 0; i < 5; i++) {
      const baseAngle = (i / 5) * Math.PI * 2;
      for (const offset of [-0.145, 0.145]) {
        const a = baseAngle + offset;
        const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.022, spokeLen, 0.021), alloyMat);
        spoke.position.set(spec.side * (halfW * 0.71), Math.sin(a) * spokeMidR, Math.cos(a) * spokeMidR);
        spoke.rotation.x = -a;
        spoke.rotation.z = spec.side * -0.07;
        spoke.castShadow = true;
        spin.add(spoke);
      }

      const lugAngle = baseAngle + Math.PI / 5;
      const lug = new THREE.Mesh(new THREE.CylinderGeometry(0.0065, 0.0065, 0.014, 8), rimLipMat);
      lug.rotation.z = Math.PI / 2;
      lug.position.set(spec.side * (halfW * 0.69), Math.sin(lugAngle) * 0.033, Math.cos(lugAngle) * 0.033);
      spin.add(lug);
    }

    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.056, 0.024, 24), alloyMat);
    hub.rotation.z = Math.PI / 2;
    hub.position.x = spec.side * (halfW * 0.66);
    const capRing = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.003, 8, 20), rimLipMat);
    capRing.rotation.y = Math.PI / 2;
    capRing.position.x = spec.side * (halfW * 0.76);
    spin.add(hub, capRing);

    pivot.add(spin);
    wheelRoot.add(pivot);
    assemblies.push({ pivot, spin, steer: spec.steer });

    const archDrum = new THREE.Mesh(
      new THREE.CylinderGeometry(0.4, 0.4, 0.28, 24, 1, false, -Math.PI * 0.08, Math.PI * 1.16),
      linerMat,
    );
    archDrum.rotation.z = Math.PI / 2;
    archDrum.rotation.x = -Math.PI / 2;
    archDrum.position.set(spec.side * 0.74, WHEEL_RADIUS + 0.01, spec.z);
    const innerBack = new THREE.Mesh(new THREE.CircleGeometry(0.4, 24), linerMat);
    innerBack.rotation.y = spec.side * (Math.PI / 2);
    innerBack.position.set(spec.side * 0.61, WHEEL_RADIUS + 0.01, spec.z);
    linerRoot.add(archDrum, innerBack);
  }

  return assemblies;
}

/**
 * Clean unbranded horizontal chrome/gloss-black grille assembly + flush orange hood cap
 * sealing the removed-star grille hole and hood socket with zero logos/marks.
 */
function buildGrilleAndHoodFill(bodyPaint: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  g.name = 'grille-unbranded-insert';

  const meshBack = new THREE.MeshStandardMaterial({ color: 0x0f1318, roughness: 0.72, metalness: 0.3 });
  const glossBlack = new THREE.MeshStandardMaterial({ color: 0x161a20, roughness: 0.22, metalness: 0.65 });
  const chrome = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.16, metalness: 0.92 });
  const glassRoof = new THREE.MeshPhysicalMaterial({
    color: 0x111827,
    roughness: 0.08,
    metalness: 0.25,
    clearcoat: 1.0,
  });

  // 1. Full-width recessed radiator grille backing sealing the center grille hole completely
  const panel = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.24, 0.065), meshBack);
  panel.position.set(0, 0.785, 2.248);
  panel.rotation.x = -0.14;
  g.add(panel);

  // Three clean continuous horizontal chrome-trimmed louvers across the grille opening
  for (const [y, z, w] of [
    [0.848, 2.275, 0.84],
    [0.792, 2.288, 0.82],
    [0.738, 2.298, 0.78],
  ] as const) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(w, 0.028, 0.036), glossBlack);
    slat.position.set(0, y, z);
    const trim = new THREE.Mesh(new THREE.BoxGeometry(w, 0.012, 0.04), chrome);
    trim.position.set(0, y + 0.004, z + 0.004);
    g.add(slat, trim);
  }

  // Smooth body-coloured flush cap over the hood ornament recess
  const hoodCap = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.04, 0.014, 20), bodyPaint);
  hoodCap.rotation.x = 0.18;
  hoodCap.position.set(0, 0.944, 2.193);
  g.add(hoodCap);

  // 2. Seal middle roof / sunroof opening flush with body-orange frame + panoramic dark glass
  const roofSeal = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.032, 0.68), bodyPaint);
  roofSeal.position.set(0, 1.606, 0.08);
  const sunroofGlass = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.018, 0.48), glassRoof);
  sunroofGlass.position.set(0, 1.618, 0.1);
  g.add(roofSeal, sunroofGlass);

  // 3. Seal rear tailgate center badge hole + crisp horizontal chrome tailgate garnish
  const rearSeal = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.22, 0.045), bodyPaint);
  rearSeal.position.set(0, 0.91, -1.915);
  rearSeal.rotation.x = -0.18;
  const rearChromeBar = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.026, 0.028), chrome);
  rearChromeBar.position.set(0, 0.825, -1.968);
  g.add(rearSeal, rearChromeBar);

  return g;
}

function addLampRig(group: THREE.Group): {
  headMat: THREE.MeshStandardMaterial;
  brakeMat: THREE.MeshStandardMaterial;
  beams: THREE.Mesh[];
} {
  const headMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xfff4d6,
    emissiveIntensity: 1.45,
    roughness: 0.12,
  });
  const brakeMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    emissive: 0xff1e1e,
    emissiveIntensity: 1.05,
    roughness: 0.18,
  });
  const beams: THREE.Mesh[] = [];
  for (const side of [-1, 1]) {
    // Flush Xenon Projector Headlamp Lens + LED DRL Eyebrow coupled directly into the front headlamp housing (z=2.175)
    const projector = new THREE.Mesh(new THREE.SphereGeometry(0.058, 14, 12), headMat);
    projector.scale.set(1.15, 0.85, 0.55);
    projector.position.set(side * 0.635, 0.815, 2.165);
    const drlStrip = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.022, 0.03), headMat);
    drlStrip.position.set(side * 0.63, 0.885, 2.145);
    drlStrip.rotation.y = side * -0.26;
    const fogLed = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.024, 0.025), headMat);
    fogLed.position.set(side * 0.64, 0.455, 2.245);
    fogLed.rotation.y = side * -0.2;
    group.add(projector, drlStrip, fogLed);

    const beamMat = new THREE.MeshBasicMaterial({
      color: 0xfff3d1,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const beam = new THREE.Mesh(new THREE.ConeGeometry(1.1, 7.5, 16, 1, true), beamMat);
    beam.rotation.x = -Math.PI / 2 + 0.1;
    beam.position.set(side * 0.64, 0.62, 6.0);
    beam.visible = false;
    group.add(beam);
    beams.push(beam);

    // Flush wrap-around LED Taillamp bar coupled directly into the sculpted rear lamp cluster (y=0.955, z=-1.875)
    const tailLed = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.085, 0.04), brakeMat);
    tailLed.position.set(side * 0.54, 0.955, -1.868);
    tailLed.rotation.y = side * 0.24;
    group.add(tailLed);
  }
  return { headMat, brakeMat, beams };
}

function tyreTreadTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d')!;
  g.fillStyle = '#24272b';
  g.fillRect(0, 0, 256, 256);

  g.fillStyle = '#111316';
  for (const x of [76, 112, 144, 180]) {
    g.fillRect(x, 0, 7, 256);
  }

  g.strokeStyle = '#15171b';
  g.lineWidth = 4;
  for (let y = 0; y < 256; y += 16) {
    g.beginPath();
    g.moveTo(42, y);
    g.lineTo(124, y + 7);
    g.moveTo(214, y);
    g.lineTo(132, y + 7);
    g.stroke();
  }

  g.fillStyle = 'rgba(255,255,255,0.06)';
  for (let y = 4; y < 256; y += 16) {
    g.fillRect(85, y, 22, 6);
    g.fillRect(152, y, 22, 6);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 3);
  return tex;
}

function addCrew(group: THREE.Group): { chidima: THREE.Group; uju: THREE.Group } {
  const driver = makeChidima();
  driver.position.set(-0.36, 0.94, 0.05);
  driver.scale.setScalar(0.92);
  const rider = makeUju();
  rider.position.set(0.36, 0.94, 0.02);
  rider.scale.setScalar(0.9);
  group.add(driver, rider);
  return { chidima: driver, uju: rider };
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

    // 4 splayed fingers + angled thumb so open waving hands read clearly against the road & sky!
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

function addRoofLoad(group: THREE.Group, black: THREE.Material): void {
  const carrier = new THREE.MeshStandardMaterial({ color: 0x22262c, roughness: 0.48, metalness: 0.5 });
  const yellowRim = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.28, metalness: 0.45 });

  // Roof of ml-w166.glb sits at y = 1.59..1.62. Plant 6 solid stanchion feet directly into the roof at x = ±0.50!
  for (const sx of [-0.5, 0.5]) {
    addBox(group, 0.055, 0.04, 1.72, black, sx, 1.635, -0.42);
    for (const sz of [-1.18, -0.42, 0.34]) {
      addBox(group, 0.065, 0.09, 0.11, carrier, sx, 1.59, sz);
    }
  }
  // Crossbars bolted directly across the roof rails (zero floating air gap!)
  for (const sz of [-1.16, -0.68, -0.18, 0.28]) {
    addBox(group, 1.04, 0.028, 0.055, carrier, 0, 1.652, sz);
  }
  addBox(group, 0.74, 0.032, 0.72, carrier, 0, 1.668, -0.92);

  // Full-size roof spare with warm yellow painted rim strapped flush onto the rear rack tray
  const tyre = new THREE.Mesh(
    new THREE.TorusGeometry(0.28, 0.082, 14, 28),
    new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.88 }),
  );
  tyre.rotation.x = Math.PI / 2;
  tyre.position.set(0, 1.755, -0.92);
  const rimDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.085, 24), yellowRim);
  rimDisc.position.set(0, 1.76, -0.92);
  const rimLip = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.018, 10, 24), yellowRim);
  rimLip.rotation.x = Math.PI / 2;
  rimLip.position.set(0, 1.805, -0.92);
  group.add(tyre, rimDisc, rimLip);

  // Flush rooftop expedition solar panel resting directly on the front crossbars
  const panel = addBox(
    group,
    0.72,
    0.028,
    0.46,
    new THREE.MeshStandardMaterial({ color: 0x1e3a4c, roughness: 0.24, metalness: 0.45 }),
    0,
    1.674,
    -0.08,
  );
  panel.rotation.x = 0.015;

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

// Flush door & rear-panel slots coupled tightly to painted sheet-metal (never floating behind the car!)
const SPONSOR_SLOTS: { tier: SponsorTier; w: number; h: number; x: number; y: number; z: number; rx: number; ry: number }[] = [
  { tier: 'individual', w: 0.24, h: 0.12, x: -0.885, y: 0.68, z: 0.18, rx: 0, ry: -Math.PI / 2 },
  { tier: 'individual', w: 0.24, h: 0.12, x: 0.885, y: 0.68, z: 0.18, rx: 0, ry: Math.PI / 2 },
  { tier: 'individual', w: 0.22, h: 0.11, x: -0.34, y: 0.62, z: -1.978, rx: -0.08, ry: Math.PI },
  { tier: 'individual', w: 0.22, h: 0.11, x: 0.34, y: 0.62, z: -1.978, rx: -0.08, ry: Math.PI },
  { tier: 'corporate', w: 0.48, h: 0.2, x: 0, y: 0.985, z: 1.54, rx: -1.38, ry: 0 },
  { tier: 'corporate', w: 0.56, h: 0.19, x: 0.885, y: 0.68, z: -0.22, rx: 0, ry: Math.PI / 2 },
  { tier: 'corporate', w: 0.56, h: 0.19, x: -0.885, y: 0.68, z: -0.22, rx: 0, ry: -Math.PI / 2 },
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

export function seedPreviewSponsors(rig: ChidimaRig): void {
  for (const sponsor of PREVIEW_SPONSORS) rig.addSponsor(sponsor.name, sponsor.tier);
}

function liveryCanvas(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const g = canvas.getContext('2d')!;
  g.fillStyle = '#ff4710';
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
