import * as THREE from 'three';
import { LANES } from './roads';
import { routePose } from './route';

export interface TrafficCar {
  mesh: THREE.Group;
  x: number;
  z: number;
  dir: 1 | -1;
  speed: number;
  length: number;
}

export function createTraffic(count = 16): TrafficCar[] {
  const cars: TrafficCar[] = [];
  for (let i = 0; i < count; i++) {
    const outbound = i % 2 === 0;
    const dir: 1 | -1 = outbound ? 1 : -1;
    const lanes = outbound ? LANES.outbound : LANES.inbound;
    const x = lanes[i % lanes.length];
    const z = 80 + ((i * 97) % 1500);
    const danfo = i % 3 === 0;
    const bike = i % 5 === 4;
    const mesh = bike ? makeBike(i) : danfo ? makeDanfo() : makeCar(i);
    mesh.position.set(x, 0, z);
    mesh.rotation.y = dir === 1 ? 0 : Math.PI;
    cars.push({
      mesh,
      x,
      z,
      dir,
      speed: (bike ? 14 : danfo ? 9 : 13) + (i % 4),
      length: bike ? 2.1 : danfo ? 5.2 : 4.2,
    });
  }
  return cars;
}

export function updateTraffic(cars: TrafficCar[], playerZ: number, dt: number, paused: boolean): void {
  if (paused) return;
  for (const car of cars) {
    car.z += car.dir * car.speed * dt;
    const ahead = car.z - playerZ;
    if (car.dir === 1 && (ahead > 220 || ahead < -40)) {
      car.z = playerZ + 30 + Math.random() * 160;
    }
    if (car.dir === -1 && (ahead < -30 || ahead > 200)) {
      car.z = playerZ + 180 - Math.random() * 40;
    }
    const pose = routePose(car.z, car.x, car.dir === 1 ? 0 : Math.PI);
    car.mesh.position.set(pose.x, pose.y, pose.z);
    car.mesh.rotation.y = pose.heading;
  }
}

function makeDanfo(): THREE.Group {
  const g = new THREE.Group();
  const yellow = new THREE.MeshStandardMaterial({ color: 0xf5c400, roughness: 0.45 });
  const black = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.5 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(2.05, 2.1, 5.1), yellow);
  body.position.y = 1.35;
  body.castShadow = true;
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.28, 5.12), black);
  stripe.position.y = 1.15;
  const glass = new THREE.Mesh(
    new THREE.BoxGeometry(1.7, 0.7, 2.2),
    new THREE.MeshStandardMaterial({ color: 0x203040, roughness: 0.2, metalness: 0.2 }),
  );
  glass.position.set(0, 2.05, 0.6);
  g.add(body, stripe, glass);
  addWheels(g, 1.7);
  return g;
}

function makeCar(i: number): THREE.Group {
  const g = new THREE.Group();
  const colors = [0xf8fafc, 0x2563eb, 0x15803d, 0xbe123c, 0x0f172a];
  const paint = new THREE.MeshStandardMaterial({ color: colors[i % colors.length], roughness: 0.4 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.05, 4.1), paint);
  body.position.y = 0.85;
  body.castShadow = true;
  const cab = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.7, 2.0), paint);
  cab.position.set(0, 1.55, -0.2);
  g.add(body, cab);
  addWheels(g, 1.35);
  return g;
}

function makeBike(i: number): THREE.Group {
  const g = new THREE.Group();
  const paint = new THREE.MeshStandardMaterial({ color: i % 2 ? 0xec4899 : 0x111827, roughness: 0.4 });
  const tank = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.35, 1.1), paint);
  tank.position.set(0, 0.85, 0);
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.9 });
  for (const z of [-0.7, 0.7]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.08, 12), wheelMat);
    w.rotation.z = Math.PI / 2;
    w.position.set(0, 0.32, z);
    g.add(w);
  }
  const tail = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 0.08, 0.06),
    new THREE.MeshStandardMaterial({ color: 0xff2a2a, emissive: 0xff1a1a, emissiveIntensity: 1.2 }),
  );
  tail.position.set(0, 0.7, -0.85);
  g.add(tank, tail);
  return g;
}

function addWheels(g: THREE.Group, z: number): void {
  const mat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.9 });
  for (const [x, zz] of [
    [-0.8, z],
    [0.8, z],
    [-0.8, -z],
    [0.8, -z],
  ] as const) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.22, 12), mat);
    w.rotation.z = Math.PI / 2;
    w.position.set(x, 0.32, zz);
    g.add(w);
  }
}
