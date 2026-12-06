import * as THREE from 'three';
import { mergeSubtreeByMaterial } from '../render/static-batch';
import { LANES, ROAD_END_Z } from './roads';
import { groundVehiclePose } from './route';

export interface TrafficCar {
  mesh: THREE.Group;
  wheels: THREE.Object3D[];
  brakeLamps: THREE.Mesh[];
  wheelRadius: number;
  halfWheelbase: number;
  width: number;
  x: number;
  z: number;
  dir: 1 | -1;
  baseSpeed: number;
  speed: number;
  length: number;
}

const ROAD_SURFACE_Y = 0.024;

function createRoundedBox(w: number, h: number, d: number, radius = 0.14, smoothness = 4): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const eps = 0.00001;
  const r = Math.min(radius, w * 0.45, h * 0.45, d * 0.45) - eps;
  const hw = w * 0.5 - radius;
  const hh = h * 0.5 - radius;
  shape.absarc(-hw, -hh, r, -Math.PI, -Math.PI * 0.5, true);
  shape.absarc(hw, -hh, r, -Math.PI * 0.5, 0, true);
  shape.absarc(hw, hh, r, 0, Math.PI * 0.5, true);
  shape.absarc(-hw, hh, r, Math.PI * 0.5, Math.PI, true);
  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.01, d - radius * 2),
    bevelEnabled: true,
    bevelSegments: smoothness,
    steps: 1,
    bevelSize: r,
    bevelThickness: radius,
    curveSegments: smoothness,
  });
  geom.center();
  return geom;
}

const MAT = {
  glass: new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.08, metalness: 0.85 }),
  chrome: new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.18, metalness: 0.92 }),
  darkSteel: new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55, metalness: 0.5 }),
  tire: new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.85, metalness: 0.05 }),
  headlight: new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xfffbeb,
    emissiveIntensity: 1.4,
    roughness: 0.1,
  }),
  brakeOn: new THREE.MeshStandardMaterial({
    color: 0xff1e1e,
    emissive: 0xff0000,
    emissiveIntensity: 1.8,
    roughness: 0.2,
  }),
  brakeOff: new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.4 }),
  sack: new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.85 }),
  redCase: new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45 }),
  blueBag: new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.5 }),
};

const wheelTireGeom = new THREE.CylinderGeometry(0.38, 0.38, 0.28, 20);
wheelTireGeom.rotateZ(Math.PI * 0.5);
const wheelRimGeom = new THREE.CylinderGeometry(0.23, 0.23, 0.3, 14);
wheelRimGeom.rotateZ(Math.PI * 0.5);
const wheelHubGeom = new THREE.CylinderGeometry(0.09, 0.09, 0.32, 10);
wheelHubGeom.rotateZ(Math.PI * 0.5);

function createWheel3D(): THREE.Group {
  const wg = new THREE.Group();
  const tire = new THREE.Mesh(wheelTireGeom, MAT.tire);
  tire.castShadow = true;
  const rim = new THREE.Mesh(wheelRimGeom, MAT.chrome);
  const hub = new THREE.Mesh(wheelHubGeom, MAT.darkSteel);
  wg.add(tire, rim, hub);
  return wg;
}

const liveryCache = new Map<string, THREE.CanvasTexture>();

function createBusLiveryTexture(
  bodyHex: string,
  stripeHex: string,
  routeText: string,
  flagCode: 'NG' | 'GH' | 'SN',
): THREE.CanvasTexture {
  const key = `${bodyHex}|${stripeHex}|${routeText}|${flagCode}`;
  const cached = liveryCache.get(key);
  if (cached) return cached;

  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const g = c.getContext('2d')!;
  g.fillStyle = bodyHex;
  g.fillRect(0, 0, 512, 256);

  if (flagCode === 'GH') {
    // Exact Ghana Tro-Tro Red-Gold-Green Band + Black Star
    g.fillStyle = '#dc2626';
    g.fillRect(0, 126, 512, 18);
    g.fillStyle = '#facc15';
    g.fillRect(0, 144, 512, 22);
    g.fillStyle = '#15803d';
    g.fillRect(0, 166, 512, 18);
    g.fillStyle = '#111827';
    g.font = '900 18px system-ui, sans-serif';
    g.textAlign = 'center';
    g.fillText(`★  ${routeText}  ★`, 256, 161);
  } else if (flagCode === 'SN') {
    // Francophone / Dakar Car Rapide Blue-Gold-Green Stripe
    g.fillStyle = '#1d4ed8';
    g.fillRect(0, 128, 512, 20);
    g.fillStyle = '#facc15';
    g.fillRect(0, 148, 512, 22);
    g.fillStyle = '#15803d';
    g.fillRect(0, 170, 512, 16);
    g.fillStyle = '#111827';
    g.font = '900 16px system-ui, sans-serif';
    g.textAlign = 'center';
    g.fillText(`★  ${routeText}  ★`, 256, 165);
  } else {
    // Classic Nigeria Yellow Danfo Black Stripes + Green-White-Green Flag Decal
    g.fillStyle = stripeHex;
    g.fillRect(0, 134, 512, 30);
    g.fillRect(0, 174, 512, 14);
    g.fillStyle = '#facc15';
    g.font = '900 15px system-ui, sans-serif';
    g.textAlign = 'center';
    g.fillText(routeText, 256, 155);
    g.fillStyle = '#15803d';
    g.fillRect(36, 76, 18, 30);
    g.fillStyle = '#ffffff';
    g.fillRect(54, 76, 18, 30);
    g.fillStyle = '#15803d';
    g.fillRect(72, 76, 18, 30);
  }

  // Sliding door outline & handle
  g.strokeStyle = 'rgba(15, 23, 42, 0.45)';
  g.lineWidth = 4;
  g.strokeRect(180, 18, 145, 222);
  g.fillStyle = '#e2e8f0';
  g.fillRect(305, 120, 14, 6);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  liveryCache.set(key, tex);
  return tex;
}

interface BuiltVehicle {
  group: THREE.Group;
  wheels: THREE.Object3D[];
  brakeLamps: THREE.Mesh[];
  wheelRadius: number;
}

/**
 * Exact 3D Danfo / Tro-Tro Minibus matching Ride Danfo 3D:
 * Rounded lower & upper body, yellow/cream roof cap, chrome roof rack, brown/red/blue cargo bags + spare tyre,
 * side mirrors, chrome bumpers, crimson rear brake lamps, and the 11-LED rear indicator bar!
 */
function makeExactDanfoMinibus(variant: 'NG' | 'GH' | 'SN'): BuiltVehicle {
  const root = new THREE.Group();
  // In Ride Danfo, -Z is front and +Z is rear; rotating bodyShell by PI aligns +Z front and -Z rear in Chidima!
  const bodyTilt = new THREE.Group();
  bodyTilt.rotation.y = Math.PI;
  root.add(bodyTilt);

  const spec =
    variant === 'GH'
      ? {
          body: '#f8fafc',
          upper: 0xf8fafc,
          roof: 0xfacc15,
          stripe: '#dc2626',
          text: 'GR 2468-26 • GOD IS KING • TRO TRO - ACCRA',
        }
      : variant === 'SN'
        ? {
            body: '#facc15',
            upper: 0xfacc15,
            roof: 0x16a34a,
            stripe: '#1d4ed8',
            text: 'DK-718-AA • ALHAMDOULILLAH • DAKAR',
          }
        : {
            body: '#facc15',
            upper: 0xfacc15,
            roof: 0xfef08a,
            stripe: '#111827',
            text: 'LSD-402YR • NO FOOD FOR LAZY MAN • GOD DEY',
          };

  const basePaintMat = new THREE.MeshStandardMaterial({
    color: spec.body,
    roughness: 0.28,
    metalness: 0.15,
  });
  const liveryMat = new THREE.MeshStandardMaterial({
    map: createBusLiveryTexture(spec.body, spec.stripe, spec.text, variant),
    roughness: 0.28,
    metalness: 0.15,
    side: THREE.FrontSide,
  });
  const upperMat = new THREE.MeshStandardMaterial({ color: spec.upper, roughness: 0.26, metalness: 0.15 });
  const roofMat = new THREE.MeshStandardMaterial({ color: spec.roof, roughness: 0.32, metalness: 0.1 });

  const lowerMesh = new THREE.Mesh(createRoundedBox(2.08, 1.04, 4.55, 0.16, 4), basePaintMat);
  lowerMesh.position.y = 0.88;
  lowerMesh.castShadow = true;
  lowerMesh.receiveShadow = true;
  bodyTilt.add(lowerMesh);

  // Flush outward-facing livery panels on left, right, and rear so bus route text is NEVER mirrored on any side!
  const sidePanelL = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 0.92), liveryMat);
  sidePanelL.position.set(-1.045, 0.88, 0);
  sidePanelL.rotation.y = -Math.PI * 0.5;
  const sidePanelR = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 0.92), liveryMat);
  sidePanelR.position.set(1.045, 0.88, 0);
  sidePanelR.rotation.y = Math.PI * 0.5;
  const rearPanel = new THREE.Mesh(new THREE.PlaneGeometry(1.78, 0.9), liveryMat);
  rearPanel.position.set(0, 0.88, 4.55 * 0.5 + 0.005);
  bodyTilt.add(sidePanelL, sidePanelR, rearPanel);

  const cabinMesh = new THREE.Mesh(createRoundedBox(1.94, 0.78, 4.18, 0.18, 4), upperMat);
  cabinMesh.position.set(0, 1.66, 0.04);
  cabinMesh.castShadow = true;
  bodyTilt.add(cabinMesh);

  const roofCap = new THREE.Mesh(createRoundedBox(1.82, 0.18, 3.95, 0.08, 3), roofMat);
  roofCap.position.set(0, 2.08, 0.04);
  roofCap.castShadow = true;
  bodyTilt.add(roofCap);

  const windFront = new THREE.Mesh(createRoundedBox(1.74, 0.54, 0.12, 0.04, 2), MAT.glass);
  windFront.position.set(0, 1.68, -2.02);
  windFront.rotation.x = 0.12;
  bodyTilt.add(windFront);

  const windRear = new THREE.Mesh(createRoundedBox(1.66, 0.5, 0.1, 0.04, 2), MAT.glass);
  windRear.position.set(0, 1.68, 2.088);
  bodyTilt.add(windRear);

  const sideGlass = new THREE.Mesh(createRoundedBox(1.98, 0.48, 3.55, 0.05, 2), MAT.glass);
  sideGlass.position.set(0, 1.68, 0.06);
  bodyTilt.add(sideGlass);

  const grille = new THREE.Mesh(createRoundedBox(1.72, 0.34, 0.08, 0.04, 2), MAT.tire);
  grille.position.set(0, 0.88, -2.26);
  bodyTilt.add(grille);

  const hlGeom = new THREE.CylinderGeometry(0.14, 0.14, 0.08, 16);
  hlGeom.rotateX(Math.PI * 0.5);
  for (const sx of [-0.66, 0.66]) {
    const hl = new THREE.Mesh(hlGeom, MAT.headlight);
    hl.position.set(sx, 0.88, -2.28);
    bodyTilt.add(hl);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.05, 0.05), MAT.darkSteel);
    arm.position.set(sx * 1.56, 1.48, -1.75);
    const mirrorHead = new THREE.Mesh(createRoundedBox(0.1, 0.24, 0.14, 0.03, 2), MAT.chrome);
    mirrorHead.position.set(sx * 1.68, 1.48, -1.75);
    bodyTilt.add(arm, mirrorHead);
  }

  const frontBumper = new THREE.Mesh(createRoundedBox(2.16, 0.18, 0.22, 0.06, 3), MAT.chrome);
  frontBumper.position.set(0, 0.44, -2.24);
  const rearFace = 4.55 * 0.5;
  const rearBumper = new THREE.Mesh(createRoundedBox(1.8, 0.18, 0.22, 0.06, 3), MAT.chrome);
  rearBumper.position.set(0, 0.44, rearFace - 0.07);
  bodyTilt.add(frontBumper, rearBumper);

  const tailGeom = createRoundedBox(0.34, 0.22, 0.08, 0.04, 2);
  const brakeLampL = new THREE.Mesh(tailGeom, MAT.brakeOff);
  brakeLampL.position.set(-0.62, 0.9, rearFace - 0.032);
  const brakeLampR = new THREE.Mesh(tailGeom, MAT.brakeOff);
  brakeLampR.position.set(0.62, 0.9, rearFace - 0.032);
  bodyTilt.add(brakeLampL, brakeLampR);

  // Chrome tubular roof rack + vertical mounting feet bolted solidly into the roof cap
  const rackGroup = new THREE.Group();
  const railL = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 3.2, 8), MAT.chrome);
  railL.rotation.x = Math.PI * 0.5;
  railL.position.set(-0.78, 2.2, 0.1);
  const railR = railL.clone();
  railR.position.x = 0.78;
  rackGroup.add(railL, railR);
  for (let z = -1.3; z <= 1.5; z += 0.7) {
    const cross = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.56, 8), MAT.chrome);
    cross.rotation.z = Math.PI * 0.5;
    cross.position.set(0, 2.2, z);
    rackGroup.add(cross);
    for (const sx of [-0.78, 0.78]) {
      const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.034, 0.09, 8), MAT.darkSteel);
      foot.position.set(sx, 2.155, z);
      rackGroup.add(foot);
    }
  }
  bodyTilt.add(rackGroup);

  const cargoGroup = new THREE.Group();
  const sack1 = new THREE.Mesh(createRoundedBox(0.68, 0.36, 0.92, 0.12, 3), MAT.sack);
  sack1.position.set(-0.36, 2.38, 0.35);
  const case1 = new THREE.Mesh(createRoundedBox(0.62, 0.32, 0.78, 0.06, 3), MAT.redCase);
  case1.position.set(0.38, 2.36, -0.25);
  const bag1 = new THREE.Mesh(createRoundedBox(0.55, 0.3, 0.65, 0.1, 3), MAT.blueBag);
  bag1.position.set(0.28, 2.35, 0.65);
  const spareWheel = createWheel3D();
  spareWheel.rotation.z = Math.PI * 0.5;
  spareWheel.position.set(-0.32, 2.34, -0.65);
  cargoGroup.add(sack1, case1, bag1, spareWheel);
  bodyTilt.add(cargoGroup);

  // Signature 11-LED rear indicator bar right above the rear bumper
  const steerBarGroup = new THREE.Group();
  steerBarGroup.position.set(0, 0.58, rearFace - 0.034);
  const barHousing = new THREE.Mesh(createRoundedBox(1.42, 0.16, 0.08, 0.03, 2), MAT.tire);
  steerBarGroup.add(barHousing);

  const ledGeom = new THREE.BoxGeometry(0.095, 0.095, 0.04);
  for (let i = 0; i < 11; i++) {
    // Match exact lit LED pattern: mint-green indicators, crisp white centre, warm amber outer
    let color = 0x1e293b;
    let emissive = 0x000000;
    if (i === 1 || i === 2) {
      color = 0x86efac;
      emissive = 0x4ade80;
    } else if (i >= 5 && i <= 7) {
      color = 0xffffff;
      emissive = 0xf8fafc;
    } else if (i === 8 || i === 9) {
      color = 0xfde047;
      emissive = 0xf59e0b;
    }
    const ledMat = new THREE.MeshStandardMaterial({
      color,
      emissive,
      emissiveIntensity: emissive ? 1.15 : 0,
      roughness: 0.2,
    });
    const led = new THREE.Mesh(ledGeom, ledMat);
    led.position.set((i - 5) * 0.118, 0, 0.014);
    steerBarGroup.add(led);
  }
  bodyTilt.add(steerBarGroup);

  const wheels: THREE.Object3D[] = [];
  for (const [wx, wz] of [
    [-0.98, 1.38],
    [0.98, 1.38],
    [-0.98, -1.38],
    [0.98, -1.38],
  ] as const) {
    const wMesh = createWheel3D();
    wMesh.position.set(wx, 0.38, wz);
    root.add(wMesh);
    wheels.push(wMesh);
  }

  return { group: root, wheels, brakeLamps: [brakeLampL, brakeLampR], wheelRadius: 0.38 };
}

/** Realistic Rounded-Box Heavy Truck (cab, chrome grille/bumper, vertical chrome exhaust & ribbed cargo/tanker). */
function makeHeavyTruck(seed: number): BuiltVehicle {
  const root = new THREE.Group();
  const shell = new THREE.Group();
  shell.rotation.y = Math.PI;
  root.add(shell);

  const cabColors = [0xdc2626, 0x1d4ed8, 0x0f766e, 0xd97706];
  const boxColors = [0xf8fafc, 0xfde047, 0xe2e8f0, 0xbae6fd];
  const paintMat = new THREE.MeshStandardMaterial({
    color: cabColors[seed % cabColors.length],
    roughness: 0.24,
    metalness: 0.35,
  });
  const boxMat = new THREE.MeshStandardMaterial({
    color: boxColors[seed % boxColors.length],
    roughness: 0.3,
    metalness: 0.22,
  });

  const chassis = new THREE.Mesh(createRoundedBox(2.05, 0.32, 6.2, 0.06, 2), MAT.darkSteel);
  chassis.position.set(0, 0.48, 0.25);
  const cab = new THREE.Mesh(createRoundedBox(2.16, 1.78, 1.95, 0.14, 3), paintMat);
  cab.position.set(0, 1.38, -1.78);
  cab.castShadow = true;
  const wind = new THREE.Mesh(createRoundedBox(1.94, 0.68, 0.12, 0.04, 2), MAT.glass);
  wind.position.set(0, 1.72, -2.74);
  const grille = new THREE.Mesh(createRoundedBox(1.25, 0.56, 0.1, 0.03, 2), MAT.chrome);
  grille.position.set(0, 1.02, -2.74);
  const bumper = new THREE.Mesh(createRoundedBox(2.26, 0.24, 0.22, 0.05, 2), MAT.chrome);
  bumper.position.set(0, 0.54, -2.78);
  const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 2.35, 8), MAT.chrome);
  exhaust.position.set(1.06, 1.75, -0.78);

  const box = new THREE.Mesh(createRoundedBox(2.34, 2.48, 3.95, 0.08, 2), boxMat);
  box.position.set(0, 1.78, 1.25);
  box.castShadow = true;
  for (const rz of [-0.2, 0.8, 1.8, 2.8]) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(2.38, 2.42, 0.08), MAT.darkSteel);
    rib.position.set(0, 1.78, rz);
    shell.add(rib);
  }
  for (const sx of [-1.14, 1.14]) {
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.28, 0.14), MAT.darkSteel);
    mirror.position.set(sx, 1.65, -2.35);
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.2, 0.08), MAT.headlight);
    hl.position.set(sx * 0.72, 0.88, -2.76);
    shell.add(mirror, hl);
  }
  const bL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.06), MAT.brakeOff);
  bL.position.set(-0.74, 0.68, 3.26);
  const bR = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.06), MAT.brakeOff);
  bR.position.set(0.74, 0.68, 3.26);
  shell.add(chassis, cab, wind, grille, bumper, exhaust, box, bL, bR);

  const wheels: THREE.Object3D[] = [];
  for (const [wx, wz] of [
    [-0.98, 1.85],
    [0.98, 1.85],
    [-0.98, -1.85],
    [0.98, -1.85],
  ] as const) {
    const w = createWheel3D();
    w.position.set(wx, 0.38, wz);
    root.add(w);
    wheels.push(w);
  }
  return { group: root, wheels, brakeLamps: [bL, bR], wheelRadius: 0.38 };
}

/** Realistic Korope Compact Minibus (Lagos / Ogun / Cotonou shuttle). */
function makeKorope(seed: number): BuiltVehicle {
  const root = new THREE.Group();
  const shell = new THREE.Group();
  shell.rotation.y = Math.PI;
  root.add(shell);

  const bodyColors = [0xf8fafc, 0xfacc15, 0x38bdf8];
  const stripeColors = [0x1d4ed8, 0xb91c1c, 0x15803d];
  const paintMat = new THREE.MeshStandardMaterial({
    color: bodyColors[seed % bodyColors.length],
    roughness: 0.24,
    metalness: 0.25,
  });
  const stripeMat = new THREE.MeshStandardMaterial({
    color: stripeColors[seed % stripeColors.length],
    roughness: 0.32,
  });

  const body = new THREE.Mesh(createRoundedBox(1.88, 1.52, 3.95, 0.18, 4), paintMat);
  body.position.set(0, 1.05, 0);
  body.castShadow = true;
  const stripe = new THREE.Mesh(createRoundedBox(1.91, 0.28, 3.85, 0.05, 2), stripeMat);
  stripe.position.set(0, 0.92, 0);
  const glass = new THREE.Mesh(createRoundedBox(1.9, 0.48, 3.45, 0.06, 2), MAT.glass);
  glass.position.set(0, 1.42, 0);
  const bumper = new THREE.Mesh(createRoundedBox(1.92, 0.2, 0.18, 0.04, 2), MAT.darkSteel);
  bumper.position.set(0, 0.42, -1.96);
  const rBumper = new THREE.Mesh(createRoundedBox(1.92, 0.2, 0.18, 0.04, 2), MAT.darkSteel);
  rBumper.position.set(0, 0.42, 1.96);
  for (const sx of [-0.68, 0.68]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.08), MAT.headlight);
    hl.position.set(sx, 0.76, -1.97);
    shell.add(hl);
  }
  const bL = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.18, 0.06), MAT.brakeOff);
  bL.position.set(-0.64, 0.76, 1.99);
  const bR = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.18, 0.06), MAT.brakeOff);
  bR.position.set(0.64, 0.76, 1.99);
  shell.add(body, stripe, glass, bumper, rBumper, bL, bR);

  const wheels: THREE.Object3D[] = [];
  for (const [wx, wz] of [
    [-0.88, 1.26],
    [0.88, 1.26],
    [-0.88, -1.26],
    [0.88, -1.26],
  ] as const) {
    const w = createWheel3D();
    w.scale.setScalar(0.86);
    w.position.set(wx, 0.33, wz);
    root.add(w);
    wheels.push(w);
  }
  return { group: root, wheels, brakeLamps: [bL, bR], wheelRadius: 0.33 };
}

/** Realistic Rounded-Box Sedan & West African Taxi (with glowing roof sign). */
function makeSedanOrTaxi(seed: number): BuiltVehicle {
  const root = new THREE.Group();
  const shell = new THREE.Group();
  shell.rotation.y = Math.PI;
  root.add(shell);

  const isTaxi = seed % 3 === 0;
  const palette = [0x10b981, 0x2563eb, 0xdc2626, 0xf59e0b, 0xe2e8f0, 0x334155, 0x0d9488];
  const paintMat = new THREE.MeshStandardMaterial({
    color: isTaxi ? 0xfacc15 : palette[seed % palette.length],
    roughness: 0.22,
    metalness: 0.35,
  });

  const lower = new THREE.Mesh(createRoundedBox(1.86, 0.68, 4.15, 0.14, 4), paintMat);
  lower.position.set(0, 0.64, 0);
  lower.castShadow = true;
  const upper = new THREE.Mesh(createRoundedBox(1.64, 0.56, 2.15, 0.16, 4), paintMat);
  upper.position.set(0, 1.18, 0.12);
  upper.castShadow = true;
  const glass = new THREE.Mesh(createRoundedBox(1.66, 0.44, 2.22, 0.1, 3), MAT.glass);
  glass.position.set(0, 1.18, 0.12);
  const grille = new THREE.Mesh(createRoundedBox(0.92, 0.24, 0.08, 0.03, 2), MAT.chrome);
  grille.position.set(0, 0.62, -2.07);
  const bumper = new THREE.Mesh(createRoundedBox(1.88, 0.18, 0.18, 0.04, 2), MAT.darkSteel);
  bumper.position.set(0, 0.38, -2.06);
  const rBumper = new THREE.Mesh(createRoundedBox(1.88, 0.18, 0.18, 0.04, 2), MAT.darkSteel);
  rBumper.position.set(0, 0.38, 2.06);

  for (const sx of [-0.66, 0.66]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.15, 0.08), MAT.headlight);
    hl.position.set(sx, 0.68, -2.07);
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.16), paintMat);
    mirror.position.set(sx * 1.44, 1.02, -0.58);
    shell.add(hl, mirror);
  }
  if (isTaxi) {
    const sign = new THREE.Mesh(createRoundedBox(0.55, 0.18, 0.24, 0.04, 2), MAT.headlight);
    sign.position.set(0, 1.54, 0.05);
    shell.add(sign);
  }
  const bL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.06), MAT.brakeOff);
  bL.position.set(-0.62, 0.68, 2.09);
  const bR = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.06), MAT.brakeOff);
  bR.position.set(0.62, 0.68, 2.09);
  shell.add(lower, upper, glass, grille, bumper, rBumper, bL, bR);

  const wheels: THREE.Object3D[] = [];
  for (const [wx, wz] of [
    [-0.88, 1.28],
    [0.88, 1.28],
    [-0.88, -1.28],
    [0.88, -1.28],
  ] as const) {
    const w = createWheel3D();
    w.scale.setScalar(0.85);
    w.position.set(wx, 0.32, wz);
    root.add(w);
    wheels.push(w);
  }
  return { group: root, wheels, brakeLamps: [bL, bR], wheelRadius: 0.32 };
}

/** Realistic Intercity Coaster Coach Bus. */
function makeCoasterCoach(seed: number): BuiltVehicle {
  const root = new THREE.Group();
  const shell = new THREE.Group();
  shell.rotation.y = Math.PI;
  root.add(shell);

  const white = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.26, metalness: 0.15 });
  const bands = [0x0f766e, 0x1d4ed8, 0xb91c1c];
  const bandMat = new THREE.MeshStandardMaterial({ color: bands[seed % bands.length], roughness: 0.34 });

  const body = new THREE.Mesh(createRoundedBox(2.22, 2.02, 6.3, 0.18, 4), white);
  body.position.set(0, 1.44, 0);
  body.castShadow = true;
  const band = new THREE.Mesh(createRoundedBox(2.26, 0.34, 6.32, 0.06, 2), bandMat);
  band.position.set(0, 0.94, 0);
  const windows = new THREE.Mesh(createRoundedBox(2.26, 0.68, 5.65, 0.08, 2), MAT.glass);
  windows.position.set(0, 1.76, 0.08);
  const frontGlass = new THREE.Mesh(createRoundedBox(1.98, 0.78, 0.12, 0.04, 2), MAT.glass);
  frontGlass.position.set(0, 1.72, -3.12);
  const acPod = new THREE.Mesh(createRoundedBox(1.32, 0.24, 2.2, 0.08, 2), white);
  acPod.position.set(0, 2.55, 0.2);
  const fBump = new THREE.Mesh(createRoundedBox(2.28, 0.24, 0.22, 0.06, 2), MAT.chrome);
  fBump.position.set(0, 0.48, -3.14);
  const rBump = new THREE.Mesh(createRoundedBox(2.24, 0.24, 0.22, 0.06, 2), MAT.chrome);
  rBump.position.set(0, 0.48, 3.14);

  for (const sx of [-0.78, 0.78]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.18, 0.08), MAT.headlight);
    hl.position.set(sx, 0.76, -3.16);
    shell.add(hl);
  }
  const bL = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.24, 0.08), MAT.brakeOff);
  bL.position.set(-0.82, 0.88, 3.16);
  const bR = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.24, 0.08), MAT.brakeOff);
  bR.position.set(0.82, 0.88, 3.16);
  shell.add(body, band, windows, frontGlass, acPod, fBump, rBump, bL, bR);

  const wheels: THREE.Object3D[] = [];
  for (const [wx, wz] of [
    [-1.0, 2.02],
    [1.0, 2.02],
    [-1.0, -1.96],
    [1.0, -1.96],
  ] as const) {
    const w = createWheel3D();
    w.scale.setScalar(1.06);
    w.position.set(wx, 0.4, wz);
    root.add(w);
    wheels.push(w);
  }
  return { group: root, wheels, brakeLamps: [bL, bR], wheelRadius: 0.4 };
}

/** Rugged 4x4 Double-Cab Pickup Truck. */
function makePickup4x4(seed: number): BuiltVehicle {
  const root = new THREE.Group();
  const shell = new THREE.Group();
  shell.rotation.y = Math.PI;
  root.add(shell);

  const colors = [0xf8fafc, 0x475569, 0x15803d, 0x9a3412];
  const paint = new THREE.MeshStandardMaterial({
    color: colors[seed % colors.length],
    roughness: 0.24,
    metalness: 0.3,
  });

  const lower = new THREE.Mesh(createRoundedBox(1.94, 0.66, 4.9, 0.14, 4), paint);
  lower.position.set(0, 0.76, 0);
  lower.castShadow = true;
  const cab = new THREE.Mesh(createRoundedBox(1.74, 0.62, 2.15, 0.14, 3), paint);
  cab.position.set(0, 1.36, -0.45);
  cab.castShadow = true;
  const glass = new THREE.Mesh(createRoundedBox(1.77, 0.46, 2.2, 0.08, 2), MAT.glass);
  glass.position.set(0, 1.38, -0.45);
  const rollbar = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.045, 8, 16, Math.PI), MAT.darkSteel);
  rollbar.position.set(0, 1.08, 0.68);
  const bullbar = new THREE.Mesh(createRoundedBox(1.98, 0.24, 0.2, 0.05, 2), MAT.chrome);
  bullbar.position.set(0, 0.5, -2.44);
  const rBump = new THREE.Mesh(createRoundedBox(1.94, 0.2, 0.18, 0.05, 2), MAT.darkSteel);
  rBump.position.set(0, 0.48, 2.44);

  for (const sx of [-0.7, 0.7]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.16, 0.08), MAT.headlight);
    hl.position.set(sx, 0.86, -2.46);
    shell.add(hl);
  }
  const bL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.32, 0.08), MAT.brakeOff);
  bL.position.set(-0.84, 0.84, 2.46);
  const bR = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.32, 0.08), MAT.brakeOff);
  bR.position.set(0.84, 0.84, 2.46);
  shell.add(lower, cab, glass, rollbar, bullbar, rBump, bL, bR);

  const wheels: THREE.Object3D[] = [];
  for (const [wx, wz] of [
    [-0.9, 1.54],
    [0.9, 1.54],
    [-0.9, -1.52],
    [0.9, -1.52],
  ] as const) {
    const w = createWheel3D();
    w.position.set(wx, 0.38, wz);
    root.add(w);
    wheels.push(w);
  }
  return { group: root, wheels, brakeLamps: [bL, bR], wheelRadius: 0.38 };
}

/** Yellow Keke Napep Auto-Rickshaw. */
function makeKeke(): BuiltVehicle {
  const g = new THREE.Group();
  const yellow = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.34 });
  const canopy = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.75 });

  const tub = new THREE.Mesh(createRoundedBox(1.34, 0.68, 2.2, 0.12, 3), yellow);
  tub.position.set(0, 0.58, -0.15);
  tub.castShadow = true;
  const nose = new THREE.Mesh(
    new THREE.CylinderGeometry(0.34, 0.46, 0.72, 12, 1, false, -Math.PI / 2, Math.PI),
    yellow,
  );
  nose.position.set(0, 0.62, 0.95);
  const screen = new THREE.Mesh(createRoundedBox(1.06, 0.56, 0.06, 0.03, 2), MAT.glass);
  screen.position.set(0, 1.18, 0.84);
  screen.rotation.x = -0.2;
  const roof = new THREE.Mesh(createRoundedBox(1.38, 0.14, 2.18, 0.05, 2), canopy);
  roof.position.set(0, 1.58, -0.1);

  const bL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.05), MAT.brakeOff);
  bL.position.set(-0.48, 0.56, -1.26);
  const bR = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.05), MAT.brakeOff);
  bR.position.set(0.48, 0.56, -1.26);

  for (const side of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.68, 6), canopy);
    post.position.set(side * 0.6, 1.24, 0.78);
    const rPost = post.clone();
    rPost.position.set(side * 0.6, 1.24, -1.05);
    g.add(post, rPost);
  }
  const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.06, 14), MAT.headlight);
  hl.rotation.x = Math.PI / 2;
  hl.position.set(0, 0.72, 1.32);

  g.add(tub, nose, screen, roof, hl, bL, bR);
  const wheels: THREE.Object3D[] = [];
  for (const [wx, wz] of [
    [0, 1.05],
    [-0.58, -0.88],
    [0.58, -0.88],
  ] as const) {
    const w = createWheel3D();
    w.scale.setScalar(0.68);
    w.position.set(wx, 0.26, wz);
    g.add(w);
    wheels.push(w);
  }
  return { group: g, wheels, brakeLamps: [bL, bR], wheelRadius: 0.26 };
}

/**
 * Ride Danfo-style highway traffic mix (models ported from Ride Danfo's createDanfoMinibus / createTrafficMesh):
 * yellow Lagos danfos, Ghana tro-tros, Dakar car rapide-style buses, korope minibuses, sedans, yellow taxis,
 * 4x4 pickups, an intercity coaster and the odd lorry.
 */
export const TRAFFIC_MIX: { make: (seed: number) => BuiltVehicle; speed: number; length: number; width: number; hwb: number }[] = [
  { make: () => makeExactDanfoMinibus('NG'), speed: 11.4, length: 4.65, width: 2.08, hwb: 1.38 },
  { make: (i) => makeSedanOrTaxi(i), speed: 13.8, length: 4.25, width: 1.88, hwb: 1.28 },
  { make: () => makeExactDanfoMinibus('GH'), speed: 11.8, length: 4.65, width: 2.08, hwb: 1.38 },
  { make: (i) => makeKorope(i), speed: 12.4, length: 3.95, width: 1.9, hwb: 1.26 },
  { make: (i) => makeSedanOrTaxi(i), speed: 14.2, length: 4.25, width: 1.88, hwb: 1.28 },
  { make: (i) => makePickup4x4(i), speed: 13.2, length: 5.0, width: 1.96, hwb: 1.52 },
  { make: () => makeExactDanfoMinibus('SN'), speed: 11.6, length: 4.65, width: 2.08, hwb: 1.38 },
  { make: (i) => makeCoasterCoach(i), speed: 12.6, length: 6.3, width: 2.26, hwb: 2.0 },
  { make: (i) => makeSedanOrTaxi(i), speed: 13.4, length: 4.25, width: 1.88, hwb: 1.28 },
  { make: (i) => makeHeavyTruck(i), speed: 10.6, length: 6.9, width: 2.34, hwb: 1.85 },
  { make: (i) => makeKorope(i), speed: 12.0, length: 3.95, width: 1.9, hwb: 1.26 },
  { make: () => makeExactDanfoMinibus('NG'), speed: 11.2, length: 4.65, width: 2.08, hwb: 1.38 },
];

/** Vehicles on the road at once. Was 4 (one every 240 m); now 12, one every ~95 m, so the highway feels lived-in. */
export const TRAFFIC_COUNT = 12;

export function createTraffic(count = TRAFFIC_COUNT): TrafficCar[] {
  const cars: TrafficCar[] = [];
  for (let i = 0; i < count; i++) {
    const outbound = i % 2 === 0;
    const dir: 1 | -1 = outbound ? 1 : -1;
    const lanes = outbound ? LANES.outbound : LANES.inbound;
    const x = lanes[Math.floor(i / 2) % lanes.length];
    const z = 140 + i * 95;

    const spec = TRAFFIC_MIX[i % TRAFFIC_MIX.length];
    const built = spec.make(i + 3);
    // Same look, fewer draw calls: merge each body's static parts per material (wheels & brake lamps stay live).
    mergeSubtreeByMaterial(built.group, new Set<THREE.Object3D>([...built.wheels, ...built.brakeLamps]));
    const baseSpeed = spec.speed;
    const length = spec.length;
    const width = spec.width;
    const halfWheelbase = spec.hwb;

    const gp = groundVehiclePose(z, x, dir === 1 ? 0 : Math.PI, halfWheelbase, width * 0.44);
    built.group.position.set(gp.x, gp.y + ROAD_SURFACE_Y, gp.z);
    built.group.rotation.order = 'YXZ';
    built.group.rotation.y = gp.rotY;
    built.group.rotation.x = gp.rotX;
    built.group.rotation.z = gp.rotZ;

    cars.push({
      mesh: built.group,
      wheels: built.wheels,
      brakeLamps: built.brakeLamps,
      wheelRadius: built.wheelRadius,
      halfWheelbase,
      width,
      x,
      z,
      dir,
      baseSpeed,
      speed: baseSpeed,
      length,
    });
  }
  return cars;
}

const BORDER_CLEAR_Z = [1804, 3200, 4480, 5800, 7500, 8900, 10400, 11460, 12600, 13640];

function inBorderPlazaZone(z: number): boolean {
  for (const bz of BORDER_CLEAR_Z) {
    if (z > bz - 58 && z < bz + 85) return true;
  }
  return false;
}

function isClearSpawn(
  candZ: number,
  laneX: number,
  selfIdx: number,
  cars: TrafficCar[],
  playerX: number,
  playerZ: number,
): boolean {
  if (candZ < 60 || candZ > ROAD_END_Z - 60) return false;
  // Keep every border plaza completely clear so stopped traffic NEVER blocks or freezes the player before a border!
  if (inBorderPlazaZone(candZ)) return false;
  if (Math.abs(candZ - playerZ) < 42 && Math.abs(laneX - playerX) < 3.2) return false;

  for (let j = 0; j < cars.length; j++) {
    if (j === selfIdx) continue;
    const other = cars[j];
    if (Math.abs(other.x - laneX) < 2.6 && Math.abs(other.z - candZ) < 48) {
      return false;
    }
  }
  return true;
}

export function updateTraffic(
  cars: TrafficCar[],
  playerZ: number,
  dt: number,
  paused: boolean,
  playerX = 2.15,
  playerSpeed = 0,
): void {
  if (paused) return;

  for (let i = 0; i < cars.length; i++) {
    const car = cars[i];
    let targetSpeed = car.baseSpeed;
    let braking = false;

    // 1. Yield & brake smoothly behind same-lane traffic ahead
    for (let j = 0; j < cars.length; j++) {
      if (i === j) continue;
      const other = cars[j];
      if (Math.abs(other.x - car.x) > (car.width + other.width) * 0.5 + 0.45) continue;
      const gap = (other.z - car.z) * car.dir;
      const minGap = (car.length + other.length) * 0.5 + 5.5;
      if (gap > 0 && gap < minGap + 14) {
        targetSpeed = Math.min(targetSpeed, gap <= minGap ? 0 : Math.max(0, other.speed * 0.85));
        braking = true;
      }
    }

    // 2. Yield & brake smoothly behind the player's SUV (Chidima) so traffic NEVER rear-ends or passes through the player
    if (Math.abs(car.x - playerX) < car.width * 0.5 + 1.25) {
      const pGap = (playerZ - car.z) * car.dir;
      const pMin = car.length * 0.5 + 5.2;
      if (pGap > 0 && pGap < pMin + 16) {
        const matchSpeed = Math.max(0, playerSpeed * car.dir - 1.2);
        targetSpeed = Math.min(targetSpeed, pGap <= pMin ? 0 : matchSpeed);
        braking = true;
      }
    }

    car.speed += (targetSpeed - car.speed) * Math.min(1, dt * 5.2);
    car.z += car.dir * car.speed * dt;

    // Recycle any car entering a border plaza zone so it never parks in the lane or blocks the border gate
    if (inBorderPlazaZone(car.z)) {
      const lanes = car.dir === 1 ? LANES.outbound : LANES.inbound;
      for (let attempt = 0; attempt < 12; attempt++) {
        const candLane = lanes[attempt % lanes.length];
        const candZ = playerZ + car.dir * (145 + attempt * 38);
        if (isClearSpawn(candZ, candLane, i, cars, playerX, playerZ)) {
          car.x = candLane;
          car.z = candZ;
          car.speed = car.baseSpeed;
          break;
        }
      }
    }

    // Hard stop behind player if player stopped or reversed
    if (Math.abs(car.x - playerX) < car.width * 0.5 + 1.15) {
      const pGap = (playerZ - car.z) * car.dir;
      const hardMin = car.length * 0.5 + 3.6;
      if (pGap > -1.5 && pGap < hardMin) {
        car.z = playerZ - car.dir * hardMin;
        car.speed = 0;
        braking = true;
      }
    }

    const lampMat = braking || car.speed < 1.2 ? MAT.brakeOn : MAT.brakeOff;
    for (const lamp of car.brakeLamps) lamp.material = lampMat;

    // Recycle far-away vehicles ONLY into verified empty road slots
    const ahead = car.z - playerZ;
    const needRecycle =
      car.z < 52 ||
      car.z > ROAD_END_Z - 45 ||
      (car.dir === 1 && (ahead > 360 || ahead < -95)) ||
      (car.dir === -1 && (ahead < -95 || ahead > 360));

    if (needRecycle) {
      for (let attempt = 0; attempt < 10; attempt++) {
        const dist = car.dir === 1 ? 190 + ((i * 83 + attempt * 68) % 250) : 370 - ((i * 67 + attempt * 58) % 190);
        const candZ = playerZ + dist;
        if (isClearSpawn(candZ, car.x, i, cars, playerX, playerZ)) {
          car.z = candZ;
          car.speed = car.baseSpeed * 0.85;
          break;
        }
      }
    }
  }

  // 3. Unconditional physical AABB separation pass between all pairs of traffic vehicles (zero overlap ever!)
  for (let i = 0; i < cars.length; i++) {
    const a = cars[i];
    for (let j = i + 1; j < cars.length; j++) {
      const b = cars[j];
      const latLimit = (a.width + b.width) * 0.5 + 0.4;
      if (Math.abs(a.x - b.x) >= latLimit) continue;
      const minSep = (a.length + b.length) * 0.5 + 4.0;
      const dz = b.z - a.z;
      if (Math.abs(dz) < minSep) {
        const push = minSep - Math.abs(dz);
        if (a.dir === b.dir) {
          // Push the trailing vehicle backward and clamp its speed
          if (dz * a.dir >= 0) {
            a.z -= a.dir * push;
            a.speed = Math.min(a.speed, b.speed);
          } else {
            b.z -= b.dir * push;
            b.speed = Math.min(b.speed, a.speed);
          }
        } else {
          // Opposite directions accidentally in same lane: snap each back to its rightful directional lane
          a.x = a.dir === 1 ? LANES.outbound[0] : LANES.inbound[0];
          b.x = b.dir === 1 ? LANES.outbound[0] : LANES.inbound[0];
        }
      }
    }
  }

  // 4. Apply exact 4-wheel road-contact pose & wheel spin
  for (let i = 0; i < cars.length; i++) {
    const car = cars[i];
    const spin = (car.speed * dt) / car.wheelRadius;
    for (const w of car.wheels) w.rotation.x += spin;

    const gp = groundVehiclePose(car.z, car.x, car.dir === 1 ? 0 : Math.PI, car.halfWheelbase, car.width * 0.44);
    car.mesh.position.set(gp.x, gp.y + ROAD_SURFACE_Y, gp.z);
    car.mesh.rotation.order = 'YXZ';
    car.mesh.rotation.y = gp.rotY;
    car.mesh.rotation.x = gp.rotX;
    car.mesh.rotation.z = gp.rotZ;
  }
}
