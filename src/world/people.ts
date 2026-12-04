import * as THREE from 'three';

export interface Person {
  group: THREE.Group;
  arm: THREE.Object3D;
  armL?: THREE.Object3D;
  phase: number;
  waver?: boolean;
  baseY?: number;
  excitedUntil?: number;
}

const SKIN = [0x8d5524, 0x6b3e26, 0xc68642, 0x4a312c, 0xa56b3c];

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
  const skin = new THREE.MeshStandardMaterial({ color: SKIN[phase % SKIN.length], roughness: 0.7 });
  const cloth = new THREE.MeshStandardMaterial({ color: shirt, roughness: 0.65 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x22252b, roughness: 0.7 });

  const legL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.7, 0.14), dark);
  legL.position.set(-0.1, 0.35, 0);
  const legR = legL.clone();
  legR.position.x = 0.1;
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.55, 0.22), cloth);
  torso.position.y = 0.95;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), skin);
  head.position.y = 1.4;

  // Left arm (either waving along when excited or holding up a phone/camera for photos!)
  const armL = new THREE.Group();
  armL.position.set(-0.27, 1.18, 0);
  const armLMesh = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.44, 0.1), skin);
  armLMesh.position.y = 0.18;
  armL.add(armLMesh);
  if (opts?.holdingCamera) {
    const phone = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.09, 0.03),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, emissive: 0xbae6fd, emissiveIntensity: 0.9 }),
    );
    phone.position.set(0.06, 0.42, 0.08);
    armL.add(phone);
    armL.rotation.z = 0.35;
    armL.rotation.x = 0.35;
  } else {
    armL.rotation.z = 2.65;
  }

  // Right arm raised HIGH overhead with open hand so roadside waving is unmistakably visible from the highway!
  const arm = new THREE.Group();
  arm.position.set(0.27, 1.2, 0);
  const sleeve = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.16, 0.12), cloth);
  sleeve.position.y = 0.06;
  const forearm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.42, 0.1), skin);
  forearm.position.y = 0.26;
  const palm = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.16, 0.05), skin);
  palm.position.y = 0.52;
  arm.add(sleeve, forearm, palm);

  group.add(legL, legR, torso, head, armL, arm);
  if (headwrap) {
    const wrap = new THREE.Mesh(
      new THREE.TorusGeometry(0.15, 0.05, 6, 12),
      new THREE.MeshStandardMaterial({ color: shirt, roughness: 0.6 }),
    );
    wrap.rotation.x = Math.PI / 2;
    wrap.position.y = 1.5;
    group.add(wrap);
  }
  if (opts?.showWaveTag) {
    const tag = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.34), getWaveBadgeMat());
    tag.position.set(0, 1.98, 0);
    group.add(tag);
  }
  group.traverse((obj: THREE.Object3D) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.isMesh) {
      mesh.castShadow = true;
      mesh.receiveShadow = true;
    }
  });
  return { group, arm, armL, phase, waver: true };
}

export function wavePeople(people: Person[], time: number): void {
  for (const person of people) {
    if (person.waver) {
      if (person.baseY === undefined) person.baseY = person.group.position.y;
      const excited = (person.excitedUntil ?? 0) > time;
      const speed = excited ? 11.5 : 4.6;
      const amp = excited ? 0.56 : 0.38;
      person.arm.rotation.z = -0.26 + Math.sin(time * speed + person.phase) * amp;
      person.arm.rotation.x = Math.cos(time * (speed * 0.5) + person.phase) * 0.14;
      if (person.armL && excited) {
        person.armL.rotation.z = 0.26 - Math.sin(time * speed + person.phase) * amp;
      }
      person.group.position.y =
        person.baseY + (excited ? Math.abs(Math.sin(time * 9.5 + person.phase)) * 0.2 : 0);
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

/** Uniformed 3D West African Customs, Immigration, or Border Guard Officer with peaked cap, gold badge, hi-vis sash, clipboard, and two-sided overhead role tag. */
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
  const tagText = role === 'customs' ? '👮 CUSTOMS' : role === 'immigration' ? '🛂 IMMIGRATION' : '🛑 BORDER';
  const tagTex = officerBadgeTexture(
    tagText,
    role === 'customs' ? '#0f172a' : role === 'immigration' ? '#064e3b' : '#7c2d12',
    '#fde047',
  );
  const tagMat = new THREE.MeshStandardMaterial({
    map: tagTex,
    emissive: 0xffffff,
    emissiveMap: tagTex,
    emissiveIntensity: 0.45,
    side: THREE.FrontSide,
  });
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
  group.traverse((obj: THREE.Object3D) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.isMesh) {
      mesh.castShadow = true;
      mesh.receiveShadow = true;
    }
  });
  return { group, arm, phase };
}
