import * as THREE from 'three';
import { DAKAR_Z } from '../trip/legs';
import { LANES } from './roads';
import { routePose } from './route';

export type CoinCause = 'cancer' | 'autism';

export interface BonusCoin {
  id: number;
  z: number;
  lat: number;
  worldX: number;
  worldY: number;
  worldZ: number;
  cause: CoinCause;
  high: boolean;
  collected: boolean;
  popT: number;
  mesh: THREE.Mesh;
}

function makeCoinFaceTexture(cause: CoinCause): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(52, 46, 8, 64, 64, 62);
  if (cause === 'cancer') {
    grad.addColorStop(0, '#fbcfe8');
    grad.addColorStop(0.55, '#ec4899');
    grad.addColorStop(1, '#9d174d');
  } else {
    grad.addColorStop(0, '#bae6fd');
    grad.addColorStop(0.55, '#0284c7');
    grad.addColorStop(1, '#1e3a8a');
  }
  g.fillStyle = grad;
  g.beginPath();
  g.arc(64, 64, 62, 0, Math.PI * 2);
  g.fill();

  g.strokeStyle = cause === 'cancer' ? '#fdf2f8' : '#f0f9ff';
  g.lineWidth = 6;
  g.beginPath();
  g.arc(64, 64, 54, 0, Math.PI * 2);
  g.stroke();

  // Cancer Awareness Pink Ribbon / Autism Awareness Blue Emblem
  g.fillStyle = '#ffffff';
  g.font = '900 50px system-ui, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(cause === 'cancer' ? '🎗' : '🧩', 64, 66);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createBonusCoins(scene: THREE.Scene): BonusCoin[] {
  const coins: BonusCoin[] = [];
  const pinkFace = makeCoinFaceTexture('cancer');
  const blueFace = makeCoinFaceTexture('autism');

  const pinkMaterials = [
    new THREE.MeshStandardMaterial({
      color: 0xec4899,
      emissive: 0xdb2777,
      emissiveIntensity: 0.55,
      metalness: 0.52,
      roughness: 0.22,
    }),
    new THREE.MeshStandardMaterial({
      map: pinkFace,
      emissive: 0xf472b6,
      emissiveIntensity: 0.35,
      metalness: 0.42,
      roughness: 0.24,
    }),
  ];
  const blueMaterials = [
    new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      emissive: 0x0369a1,
      emissiveIntensity: 0.55,
      metalness: 0.52,
      roughness: 0.22,
    }),
    new THREE.MeshStandardMaterial({
      map: blueFace,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.35,
      metalness: 0.42,
      roughness: 0.24,
    }),
  ];

  const coinGeo = new THREE.CylinderGeometry(0.56, 0.56, 0.14, 20);
  coinGeo.rotateX(Math.PI / 2);
  const pinkMats = [pinkMaterials[0], pinkMaterials[1], pinkMaterials[1]];
  const blueMats = [blueMaterials[0], blueMaterials[1], blueMaterials[1]];

  const laneChoices = [LANES.outbound[0], LANES.outbound[1], 0, LANES.outbound[0]];
  let id = 0;

  // Alternate Pink Cancer Care streaks & Blue Autism Support streaks every ~195m all the way to Dakar
  let groupIdx = 0;
  for (let baseZ = 75; baseZ < DAKAR_Z - 60; baseZ += 195) {
    if (Math.abs(baseZ - 1804) < 35) continue;
    const lat = laneChoices[groupIdx % laneChoices.length];
    const count = groupIdx % 3 === 0 ? 4 : 3;
    const groupCause: CoinCause = groupIdx % 2 === 0 ? 'cancer' : 'autism';
    for (let k = 0; k < count; k++) {
      const z = baseZ + k * 11;
      const high = count === 4 && (k === 1 || k === 2) && groupIdx % 6 === 0;
      const pose = routePose(z, lat, 0);
      const lift = high ? 1.85 : 0.82;
      const cause: CoinCause = count === 4 && k % 2 === 1 ? (groupCause === 'cancer' ? 'autism' : 'cancer') : groupCause;
      const mesh = new THREE.Mesh(coinGeo, cause === 'cancer' ? pinkMats : blueMats);
      mesh.position.set(pose.x, pose.y + lift, pose.z);
      mesh.visible = false;
      scene.add(mesh);
      coins.push({
        id: id++,
        z,
        lat,
        worldX: pose.x,
        worldY: pose.y + lift,
        worldZ: pose.z,
        cause,
        high,
        collected: false,
        popT: 0,
        mesh,
      });
    }
    groupIdx += 1;
  }
  return coins;
}

export function resetBonusCoins(coins: BonusCoin[]): void {
  for (const c of coins) {
    c.collected = false;
    c.popT = 0;
    c.mesh.scale.setScalar(1);
    c.mesh.position.set(c.worldX, c.worldY, c.worldZ);
  }
}

export function updateBonusCoins(
  coins: BonusCoin[],
  carS: number,
  carLat: number,
  hopY: number,
  time: number,
  dt: number,
): { cancer: number; autism: number; total: number } {
  let cancer = 0;
  let autism = 0;
  for (const c of coins) {
    if (c.collected) {
      if (c.popT > 0) {
        c.popT = Math.max(0, c.popT - dt * 2.8);
        const u = 1 - c.popT;
        c.mesh.visible = c.popT > 0.02;
        c.mesh.position.y = c.worldY + u * 1.9;
        c.mesh.rotation.y += dt * 18;
        c.mesh.scale.setScalar(Math.max(0.05, 1 + u * 0.45 - u * u * 1.3));
      } else {
        c.mesh.visible = false;
      }
      continue;
    }

    const ds = c.z - carS;
    if (ds < -35 || ds > 235) {
      c.mesh.visible = false;
      continue;
    }

    c.mesh.visible = true;
    c.mesh.rotation.y = time * 3.4 + c.id * 0.55;
    c.mesh.position.y = c.worldY + Math.sin(time * 4.2 + c.id * 0.7) * 0.08;

    // Collection check in road-space (z along route, lat across lanes)
    if (Math.abs(ds) < 2.65 && Math.abs(c.lat - carLat) < 1.65) {
      if (!c.high || hopY > 0.55) {
        c.collected = true;
        c.popT = 1;
        if (c.cause === 'cancer') cancer += 1;
        else autism += 1;
      }
    }
  }
  return { cancer, autism, total: cancer + autism };
}
