import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export interface Person {
  group: THREE.Group;
  arm: THREE.Object3D;
  armL?: THREE.Object3D;
  phase: number;
  waver?: boolean;
  baseY?: number;
  excitedUntil?: number;
}

const PERSON_VC_MAT = new THREE.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.6,
  side: THREE.DoubleSide,
});

function bakeVertexColoredSubtree(container: THREE.Object3D, exclude: ReadonlySet<THREE.Object3D> = new Set()): void {
  container.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(container.matrixWorld).invert();
  const rel = new THREE.Matrix4();
  const toMerge: THREE.Mesh[] = [];
  const geos: THREE.BufferGeometry[] = [];
  const col = new THREE.Color();

  const walk = (node: THREE.Object3D): void => {
    if (exclude.has(node)) return;
    const mesh = node as THREE.Mesh;
    if (mesh.isMesh && mesh.children.length === 0) {
      const mat = mesh.material as THREE.MeshStandardMaterial;
      if (
        mat &&
        !Array.isArray(mat) &&
        !mat.map &&
        !mat.transparent &&
        (!mat.emissive || (mat.emissive.r === 0 && mat.emissive.g === 0 && mat.emissive.b === 0) || mat.emissiveIntensity === 0)
      ) {
        let g = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
        for (const k of Object.keys(g.attributes)) {
          if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
        }
        if (!g.attributes.normal) g.computeVertexNormals();
        rel.multiplyMatrices(inv, mesh.matrixWorld);
        g.applyMatrix4(rel);
        col.copy(mat.color);
        const count = g.attributes.position.count;
        const colors = new Float32Array(count * 3);
        for (let i = 0; i < count; i++) {
          colors[i * 3] = col.r;
          colors[i * 3 + 1] = col.g;
          colors[i * 3 + 2] = col.b;
        }
        g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
        g.clearGroups();
        geos.push(g);
        toMerge.push(mesh);
        return;
      }
    }
    for (const child of node.children) walk(child);
  };

  for (const child of [...container.children]) walk(child);
  if (geos.length < 2) {
    for (const g of geos) g.dispose();
    return;
  }
  const merged = mergeGeometries(geos, false);
  for (const g of geos) g.dispose();
  if (!merged) return;
  merged.computeBoundingSphere();
  for (const m of toMerge) m.parent?.remove(m);
  const out = new THREE.Mesh(merged, PERSON_VC_MAT);
  out.castShadow = true;
  out.receiveShadow = true;
  container.add(out);
}

const SKIN = [0x8d5524, 0x6b3e26, 0xb6763c, 0x4a312c, 0x9f6234, 0x744225];
const KENTE_ACCENT = [0xfacc15, 0xef4444, 0x10b981, 0x3b82f6, 0xf97316, 0xa855f7];
const TROUSER_TONES = [0x1e293b, 0x292524, 0x1e3a5f, 0x374151, 0x451a03];

const P_GEO = {
  shoe: new THREE.BoxGeometry(0.13, 0.08, 0.21),
  leg: new THREE.CylinderGeometry(0.068, 0.056, 0.68, 8),
  skirt: new THREE.CylinderGeometry(0.19, 0.25, 0.56, 12),
  torso: new THREE.CapsuleGeometry(0.165, 0.28, 6, 12),
  sash: new THREE.BoxGeometry(0.36, 0.08, 0.25),
  trim: new THREE.BoxGeometry(0.36, 0.055, 0.255),
  neck: new THREE.CylinderGeometry(0.062, 0.072, 0.1, 8),
  head: new THREE.SphereGeometry(0.168, 14, 12),
  sclera: new THREE.SphereGeometry(0.026, 8, 6),
  pupil: new THREE.SphereGeometry(0.015, 6, 6),
  smile: new THREE.TorusGeometry(0.045, 0.011, 6, 10, Math.PI),
  ear: new THREE.SphereGeometry(0.032, 6, 6),
  hairCap: new THREE.SphereGeometry(0.174, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.56),
  kufi: new THREE.CylinderGeometry(0.165, 0.172, 0.09, 12),
  geleMain: new THREE.TorusGeometry(0.155, 0.058, 8, 14),
  geleTop: new THREE.TorusGeometry(0.125, 0.045, 7, 12),
  sleeve: new THREE.CylinderGeometry(0.062, 0.054, 0.18, 8),
  forearm: new THREE.CylinderGeometry(0.046, 0.04, 0.36, 8),
  palm: new THREE.SphereGeometry(0.054, 8, 8),
  phone: new THREE.BoxGeometry(0.14, 0.09, 0.028),
  pole: new THREE.CylinderGeometry(0.014, 0.014, 0.42, 6),
  flag: new THREE.PlaneGeometry(0.26, 0.17),
};

const MAT_SCLERA = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 });
const MAT_PUPIL = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.2 });
const MAT_SMILE = new THREE.MeshStandardMaterial({ color: 0xfff8ec, roughness: 0.3 });
const MAT_HAIR = new THREE.MeshStandardMaterial({ color: 0x171414, roughness: 0.85 });
const MAT_SHOE = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.65 });
const MAT_SOLE = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7 });
const MAT_POLE = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.5, roughness: 0.4 });
const MAT_PHONE = new THREE.MeshStandardMaterial({ color: 0x0f172a, emissive: 0xbae6fd, emissiveIntensity: 0.9 });

let sharedWaveBadgeMat: THREE.MeshStandardMaterial | null = null;
function getWaveBadgeMat(): THREE.MeshStandardMaterial {
  if (sharedWaveBadgeMat) return sharedWaveBadgeMat;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 64;
  const g = c.getContext('2d')!;
  g.fillStyle = '#fef08a';
  g.beginPath();
  g.roundRect(4, 4, 120, 56, 26);
  g.fill();
  g.lineWidth = 4;
  g.strokeStyle = '#14233b';
  g.stroke();
  g.fillStyle = '#14233b';
  g.font = '900 30px system-ui, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('👋 HEY!', 64, 34);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  sharedWaveBadgeMat = new THREE.MeshStandardMaterial({
    map: tex,
    emissive: 0xfef08a,
    emissiveIntensity: 0.22,
    transparent: true,
    side: THREE.DoubleSide,
  });
  return sharedWaveBadgeMat;
}

export function makePerson(
  shirt: number,
  headwrap: boolean,
  phase: number,
  opts?: { showWaveTag?: boolean; holdingCamera?: boolean },
): Person {
  const group = new THREE.Group();
  const skin = new THREE.MeshStandardMaterial({ color: SKIN[phase % SKIN.length], roughness: 0.64 });
  const cloth = new THREE.MeshStandardMaterial({ color: shirt, roughness: 0.58 });
  const accentHex = KENTE_ACCENT[(phase * 3 + 1) % KENTE_ACCENT.length];
  const accent = new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.5 });
  const dark = new THREE.MeshStandardMaterial({ color: TROUSER_TONES[phase % TROUSER_TONES.length], roughness: 0.68 });

  // Complete shoes & proportioned legs (+ traditional ankara wrap skirt on some spectators)
  const wearsSkirt = headwrap && phase % 2 === 0;
  for (const side of [-1, 1]) {
    const lx = side * 0.105;
    const leg = new THREE.Mesh(P_GEO.leg, wearsSkirt ? skin : dark);
    leg.position.set(lx, 0.39, 0);
    const shoe = new THREE.Mesh(P_GEO.shoe, MAT_SHOE);
    shoe.position.set(lx, 0.055, 0.035);
    const sole = new THREE.Mesh(P_GEO.shoe, MAT_SOLE);
    sole.scale.set(1.03, 0.35, 1.03);
    sole.position.set(lx, 0.02, 0.035);
    group.add(leg, shoe, sole);
  }
  if (wearsSkirt) {
    const skirtMat = new THREE.MeshStandardMaterial({ color: shirt, roughness: 0.58 });
    const skirt = new THREE.Mesh(P_GEO.skirt, skirtMat);
    skirt.position.y = 0.52;
    const hemTrim = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.255, 0.07, 12), accent);
    hemTrim.position.y = 0.27;
    group.add(skirt, hemTrim);
  }

  // Sculpted upper torso + African kente/dashiki collar & waist sash
  const torso = new THREE.Mesh(P_GEO.torso, cloth);
  torso.scale.set(1.18, 1.0, 0.72);
  torso.position.y = 0.99;
  const sash = new THREE.Mesh(P_GEO.sash, accent);
  sash.position.y = 0.76;
  const collarTrim = new THREE.Mesh(P_GEO.trim, accent);
  collarTrim.position.set(0, 1.15, 0);
  const neck = new THREE.Mesh(P_GEO.neck, skin);
  neck.position.y = 1.29;
  group.add(torso, sash, collarTrim, neck);

  // Expressive face: warm eyes, joyful smile & ears
  const head = new THREE.Mesh(P_GEO.head, skin);
  head.position.y = 1.46;
  group.add(head);

  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(P_GEO.ear, skin);
    ear.position.set(side * 0.165, 1.45, 0);
    const sclera = new THREE.Mesh(P_GEO.sclera, MAT_SCLERA);
    sclera.position.set(side * 0.056, 1.485, 0.145);
    const pupil = new THREE.Mesh(P_GEO.pupil, MAT_PUPIL);
    pupil.position.set(side * 0.056, 1.485, 0.165);
    group.add(ear, sclera, pupil);
  }
  const smile = new THREE.Mesh(P_GEO.smile, MAT_SMILE);
  smile.position.set(0, 1.415, 0.155);
  smile.rotation.x = Math.PI;
  group.add(smile);

  if (headwrap) {
    const geleMat = new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.5 });
    const gele1 = new THREE.Mesh(P_GEO.geleMain, geleMat);
    gele1.rotation.x = Math.PI / 2;
    gele1.position.y = 1.56;
    const gele2 = new THREE.Mesh(P_GEO.geleTop, cloth);
    gele2.rotation.x = Math.PI / 2;
    gele2.rotation.y = 0.25;
    gele2.position.y = 1.63;
    group.add(gele1, gele2);
  } else {
    const hair = new THREE.Mesh(P_GEO.hairCap, MAT_HAIR);
    hair.position.y = 1.475;
    group.add(hair);
    if (phase % 3 === 0) {
      const kufi = new THREE.Mesh(P_GEO.kufi, accent);
      kufi.position.y = 1.61;
      group.add(kufi);
    }
  }

  // Left arm: holds camera/smartphone, mini festival flag, or raises to clap/cheer
  const armL = new THREE.Group();
  armL.position.set(-0.26, 1.2, 0);
  const sleeveL = new THREE.Mesh(P_GEO.sleeve, cloth);
  sleeveL.position.y = 0.07;
  const forearmL = new THREE.Mesh(P_GEO.forearm, skin);
  forearmL.position.y = 0.28;
  const palmL = new THREE.Mesh(P_GEO.palm, skin);
  palmL.scale.set(1.05, 1.2, 0.72);
  palmL.position.y = 0.48;
  armL.add(sleeveL, forearmL, palmL);
  if (opts?.holdingCamera) {
    const phone = new THREE.Mesh(P_GEO.phone, MAT_PHONE);
    phone.position.set(0.05, 0.51, 0.07);
    armL.add(phone);
    armL.rotation.z = 0.32;
    armL.rotation.x = 0.35;
  } else if (phase % 4 === 1) {
    const pole = new THREE.Mesh(P_GEO.pole, MAT_POLE);
    pole.position.set(-0.02, 0.64, 0.03);
    const flagMat = new THREE.MeshStandardMaterial({ color: accentHex, side: THREE.DoubleSide, roughness: 0.45 });
    const flag = new THREE.Mesh(P_GEO.flag, flagMat);
    flag.position.set(0.11, 0.74, 0.03);
    armL.add(pole, flag);
    armL.rotation.z = 0.35;
  } else {
    armL.rotation.z = 2.68;
  }

  // Right arm: articulated waving arm with sleeve, forearm & open palm
  const arm = new THREE.Group();
  arm.position.set(0.26, 1.2, 0);
  const sleeve = new THREE.Mesh(P_GEO.sleeve, cloth);
  sleeve.position.y = 0.07;
  const forearm = new THREE.Mesh(P_GEO.forearm, skin);
  forearm.position.y = 0.28;
  const palm = new THREE.Mesh(P_GEO.palm, skin);
  palm.scale.set(1.15, 1.25, 0.72);
  palm.position.y = 0.49;
  arm.add(sleeve, forearm, palm);

  group.add(armL, arm);
  const bodyExcludes = new Set<THREE.Object3D>([armL, arm]);
  if (opts?.showWaveTag) {
    const tag = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.34), getWaveBadgeMat());
    tag.position.set(0, 2.04, 0);
    group.add(tag);
    bodyExcludes.add(tag);
  }
  bakeVertexColoredSubtree(armL);
  bakeVertexColoredSubtree(arm);
  bakeVertexColoredSubtree(group, bodyExcludes);
  group.traverse((obj: THREE.Object3D) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.isMesh) {
      mesh.castShadow = true;
      mesh.receiveShadow = true;
    }
  });
  return { group, arm, armL, phase, waver: true };
}

export function wavePeople(people: Person[], time: number, focusZ?: number, viewRadius = 240): void {
  const cullByZ = focusZ !== undefined;
  const minZ = cullByZ ? focusZ - 110 : -Infinity;
  const maxZ = cullByZ ? focusZ + viewRadius + 55 : Infinity;
  for (const person of people) {
    if (cullByZ) {
      const wz = person.group.position.z;
      const inRange = wz >= minZ && wz <= maxZ;
      if (person.group.visible !== inRange) person.group.visible = inRange;
      if (!inRange) continue;
    }
    if (person.waver) {
      if (person.baseY === undefined) person.baseY = person.group.position.y;
      const excited = (person.excitedUntil ?? 0) > time;
      const speed = excited ? 11.5 : 4.8;
      const amp = excited ? 0.58 : 0.4;
      person.arm.rotation.z = -0.24 + Math.sin(time * speed + person.phase) * amp;
      person.arm.rotation.x = Math.cos(time * (speed * 0.5) + person.phase) * 0.16;
      person.group.rotation.z = Math.sin(time * (speed * 0.45) + person.phase) * (excited ? 0.065 : 0.025);
      if (person.armL) {
        if (excited) {
          person.armL.rotation.z = 0.26 - Math.sin(time * speed + person.phase) * amp;
          person.armL.rotation.x = Math.sin(time * (speed * 0.5) + person.phase) * 0.18;
        } else if (person.armL.rotation.z < 1.5) {
          // Gently sway flag / camera hand in idle cheer
          person.armL.rotation.z = 0.34 + Math.sin(time * 2.8 + person.phase) * 0.1;
        }
      }
      person.group.position.y =
        person.baseY + (excited ? Math.abs(Math.sin(time * 9.5 + person.phase)) * 0.22 : Math.abs(Math.sin(time * 2.4 + person.phase)) * 0.025);
    } else {
      person.arm.rotation.x = Math.sin(time * 3 + person.phase) * 0.7 - 0.4;
    }
  }
}

export function hasWavingPeopleNear(people: Person[], wx: number, wz: number): boolean {
  for (const p of people) {
    if (!p.waver) continue;
    const dz = p.group.position.z - wz;
    const dx = p.group.position.x - wx;
    if (dz > -24 && dz < 92 && Math.abs(dx) < 32) return true;
  }
  return false;
}

export function exciteNearbyPeople(people: Person[], wx: number, wz: number, time: number): number {
  let count = 0;
  for (const p of people) {
    const dx = p.group.position.x - wx;
    const dz = p.group.position.z - wz;
    if (dx * dx + dz * dz < 115 * 115) {
      p.excitedUntil = time + 3.4;
      if (p.waver) count += 1;
    }
  }
  return count;
}

function officerBadgeTexture(label: string, bg: string, fg: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const g = c.getContext('2d')!;
  g.fillStyle = bg;
  g.fillRect(0, 0, 256, 64);
  g.strokeStyle = fg;
  g.lineWidth = 4;
  g.strokeRect(2, 2, 252, 60);
  g.fillStyle = fg;
  g.font = '900 28px system-ui, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(label, 128, 33);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const officerTagMatCache = new Map<string, THREE.MeshStandardMaterial>();
function getOfficerTagMat(role: 'customs' | 'immigration' | 'guard'): THREE.MeshStandardMaterial {
  let m = officerTagMatCache.get(role);
  if (m) return m;
  const tagText = role === 'customs' ? '👮 CUSTOMS' : role === 'immigration' ? '🛂 IMMIGRATION' : '🛑 BORDER';
  const tagTex = officerBadgeTexture(
    tagText,
    role === 'customs' ? '#0f172a' : role === 'immigration' ? '#064e3b' : '#7c2d12',
    '#fde047',
  );
  m = new THREE.MeshStandardMaterial({
    map: tagTex,
    emissive: 0xffffff,
    emissiveMap: tagTex,
    emissiveIntensity: 0.45,
    side: THREE.FrontSide,
  });
  officerTagMatCache.set(role, m);
  return m;
}
export function makeCustomsOfficer(
  role: 'customs' | 'immigration' | 'guard',
  phase: number,
): Person {
  const group = new THREE.Group();
  const skin = new THREE.MeshStandardMaterial({ color: SKIN[phase % SKIN.length], roughness: 0.65 });
  const tunicHex = role === 'customs' ? 0x1e3a5f : role === 'immigration' ? 0x14532d : 0x3b2f20;
  const capHex = role === 'customs' ? 0x0f172a : role === 'immigration' ? 0x064e3b : 0x7c2d12;
  const tunic = new THREE.MeshStandardMaterial({ color: tunicHex, roughness: 0.52 });
  const trousers = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.65 });
  const gold = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xb45309,
    emissiveIntensity: 0.35,
    metalness: 0.6,
    roughness: 0.3,
  });
  const sashMat = new THREE.MeshStandardMaterial({
    color: role === 'customs' ? 0xa3e635 : 0xfbbf24,
    emissive: role === 'customs' ? 0x4d7c0f : 0x92400e,
    emissiveIntensity: 0.45,
    roughness: 0.35,
  });

  const legL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.74, 0.16), trousers);
  legL.position.set(-0.11, 0.37, 0);
  const legR = legL.clone();
  legR.position.x = 0.11;

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.6, 0.25), tunic);
  torso.position.y = 1.02;

  // Hi-vis reflective chest band & gold shoulder epaulettes so officers stand out day & night
  const chestBand = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.09, 0.27), sashMat);
  chestBand.position.y = 1.04;
  for (const sx of [-0.2, 0.2]) {
    const ep = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.04, 0.16), gold);
    ep.position.set(sx, 1.33, 0);
    group.add(ep);
  }
  const chestBadge = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.02, 8), gold);
  chestBadge.rotation.x = Math.PI / 2;
  chestBadge.position.set(-0.12, 1.17, 0.135);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.175, 14, 12), skin);
  head.position.y = 1.48;

  // Peaked Customs Officer Cap + Gold Crest + Black Visor
  const capCrown = new THREE.Mesh(
    new THREE.CylinderGeometry(0.21, 0.18, 0.12, 14),
    new THREE.MeshStandardMaterial({ color: capHex, roughness: 0.45 }),
  );
  capCrown.position.y = 1.63;
  const capBand = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.185, 0.04, 14), gold);
  capBand.position.y = 1.58;
  const visor = new THREE.Mesh(
    new THREE.BoxGeometry(0.26, 0.025, 0.16),
    new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.25 }),
  );
  visor.position.set(0, 1.565, 0.14);

  // Left arm holding official clipboard & Yellow-Fever card
  const armL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.46, 0.12), tunic);
  armL.position.set(-0.31, 1.02, 0.1);
  armL.rotation.x = -0.55;
  const clipboard = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.28, 0.025),
    new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xca8a04, emissiveIntensity: 0.3 }),
  );
  clipboard.position.set(-0.31, 0.92, 0.28);
  clipboard.rotation.x = -0.45;

  // Right arm (animated wave / stop signal)
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.48, 0.12), tunic);
  arm.position.set(0.32, 1.24, 0);
  arm.geometry.translate(0, -0.2, 0);

  // Overhead two-sided readable tag ("CUSTOMS" / "IMMIGRATION" / "BORDER")
  const tagMat = getOfficerTagMat(role);
  const tagGroup = new THREE.Group();
  tagGroup.position.y = 2.02;
  const tagFront = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 0.3), tagMat);
  tagFront.position.z = 0.012;
  const tagBack = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 0.3), tagMat);
  tagBack.position.z = -0.012;
  tagBack.rotation.y = Math.PI;
  tagGroup.add(tagFront, tagBack);

  group.add(
    legL,
    legR,
    torso,
    chestBand,
    chestBadge,
    head,
    capCrown,
    capBand,
    visor,
    armL,
    clipboard,
    arm,
    tagGroup,
  );
  bakeVertexColoredSubtree(group, new Set<THREE.Object3D>([arm, tagGroup]));
  group.traverse((obj: THREE.Object3D) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.isMesh) {
      mesh.castShadow = true;
      mesh.receiveShadow = true;
    }
  });
  return { group, arm, phase };
}
