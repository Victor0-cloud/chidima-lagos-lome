import * as THREE from 'three';

export interface Person {
  group: THREE.Group;
  arm: THREE.Object3D;
  phase: number;
}

const SKIN = [0x8d5524, 0x6b3e26, 0xc68642, 0x4a312c, 0xa56b3c];

export function makePerson(shirt: number, headwrap: boolean, phase: number): Person {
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
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.46, 0.1), skin);
  arm.position.set(0.28, 1.05, 0);
  arm.geometry.translate(0, -0.18, 0);
  group.add(legL, legR, torso, head, arm);
  if (headwrap) {
    const wrap = new THREE.Mesh(
      new THREE.TorusGeometry(0.15, 0.05, 6, 12),
      new THREE.MeshStandardMaterial({ color: shirt, roughness: 0.6 }),
    );
    wrap.rotation.x = Math.PI / 2;
    wrap.position.y = 1.5;
    group.add(wrap);
  }
  group.traverse((obj: THREE.Object3D) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.isMesh) {
      mesh.castShadow = true;
      mesh.receiveShadow = true;
    }
  });
  return { group, arm, phase };
}

export function wavePeople(people: Person[], time: number): void {
  for (const person of people) {
    person.arm.rotation.x = Math.sin(time * 3 + person.phase) * 0.7 - 0.4;
  }
}
