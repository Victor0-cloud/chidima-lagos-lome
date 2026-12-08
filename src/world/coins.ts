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
  rotY: number;
  instPool?: CoinInstancedPool;
}

interface CoinInstancedPool {
  pink: THREE.InstancedMesh;
  blue: THREE.InstancedMesh;
}

function makeCoinFaceTexture(cause: CoinCause): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d')!;
  // Fill full canvas with rim tone so cylinder side-wall UVs sample rich metallic pink/blue cleanly
  g.fillStyle = cause === 'cancer' ? '#ec4899' : '#0284c7';
  g.fillRect(0, 0, 128, 128);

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

function makeSingleMaterialCoinGeo(): THREE.BufferGeometry {
  const geo = new THREE.CylinderGeometry(0.56, 0.56, 0.14, 18);
  geo.rotateX(Math.PI / 2);
  // Group 0 in CylinderGeometry is the side wall; pin its UVs to (0.04, 0.04) solid metallic rim corner
  const sideGroup = geo.groups[0];
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  const idx = geo.index;
  if (sideGroup && uv && idx) {
    const sideVerts = new Set<number>();
    for (let i = sideGroup.start; i < sideGroup.start + sideGroup.count; i++) {
      sideVerts.add(idx.getX(i));
    }
    for (const vi of sideVerts) {
      uv.setXY(vi, 0.04, 0.04);
    }
    uv.needsUpdate = true;
  }
  geo.clearGroups();
  return geo;
}

export function createBonusCoins(scene: THREE.Scene): BonusCoin[] {
  const coins: BonusCoin[] = [];
  const pinkFace = makeCoinFaceTexture('cancer');
  const blueFace = makeCoinFaceTexture('autism');

  const pinkMat = new THREE.MeshStandardMaterial({
    map: pinkFace,
    emissive: 0xf472b6,
    emissiveIntensity: 0.38,
    metalness: 0.45,
    roughness: 0.23,
  });
  const blueMat = new THREE.MeshStandardMaterial({
    map: blueFace,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.38,
    metalness: 0.45,
    roughness: 0.23,
  });

  const coinGeo = makeSingleMaterialCoinGeo();
  const laneChoices = [LANES.outbound[0], LANES.outbound[1], 0, LANES.outbound[0]];
  let id = 0;
  let pinkMax = 0;
  let blueMax = 0;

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
      if (cause === 'cancer') pinkMax++;
      else blueMax++;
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
        rotY: 0,
      });
    }
    groupIdx += 1;
  }

  const pink = new THREE.InstancedMesh(coinGeo, pinkMat, Math.max(1, pinkMax));
  const blue = new THREE.InstancedMesh(coinGeo, blueMat, Math.max(1, blueMax));
  pink.count = 0;
  blue.count = 0;
  pink.visible = false;
  blue.visible = false;
  pink.frustumCulled = false;
  blue.frustumCulled = false;
  pink.name = 'coins-pink-instanced';
  blue.name = 'coins-blue-instanced';
  scene.add(pink, blue);

  const pool: CoinInstancedPool = { pink, blue };
  if (coins.length > 0) coins[0].instPool = pool;
  return coins;
}

export function resetBonusCoins(coins: BonusCoin[]): void {
  for (const c of coins) {
    c.collected = false;
    c.popT = 0;
    c.rotY = 0;
  }
  const pool = coins[0]?.instPool;
  if (pool) {
    pool.pink.count = 0;
    pool.blue.count = 0;
    pool.pink.visible = false;
    pool.blue.visible = false;
  }
}

const _mat = new THREE.Matrix4();
const _pos = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);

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
  let pinkIdx = 0;
  let blueIdx = 0;
  const pool = coins[0]?.instPool;

  for (const c of coins) {
    if (c.collected) {
      if (c.popT > 0) {
        c.popT = Math.max(0, c.popT - dt * 2.8);
        if (c.popT > 0.02 && pool) {
          const u = 1 - c.popT;
          c.rotY += dt * 18;
          const sc = Math.max(0.05, 1 + u * 0.45 - u * u * 1.3);
          _pos.set(c.worldX, c.worldY + u * 1.9, c.worldZ);
          _quat.setFromAxisAngle(_up, c.rotY);
          _scale.setScalar(sc);
          _mat.compose(_pos, _quat, _scale);
          if (c.cause === 'cancer') pool.pink.setMatrixAt(pinkIdx++, _mat);
          else pool.blue.setMatrixAt(blueIdx++, _mat);
        }
      }
      continue;
    }

    const ds = c.z - carS;
    if (ds < -35 || ds > 235) continue;

    c.rotY = time * 3.4 + c.id * 0.55;
    const y = c.worldY + Math.sin(time * 4.2 + c.id * 0.7) * 0.08;

    // Collection check in road-space (z along route, lat across lanes)
    if (Math.abs(ds) < 2.65 && Math.abs(c.lat - carLat) < 1.65) {
      if (!c.high || hopY > 0.55) {
        c.collected = true;
        c.popT = 1;
        if (c.cause === 'cancer') cancer += 1;
        else autism += 1;
      }
    }

    if (pool) {
      _pos.set(c.worldX, y, c.worldZ);
      _quat.setFromAxisAngle(_up, c.rotY);
      _scale.setScalar(1);
      _mat.compose(_pos, _quat, _scale);
      if (c.cause === 'cancer') pool.pink.setMatrixAt(pinkIdx++, _mat);
      else pool.blue.setMatrixAt(blueIdx++, _mat);
    }
  }

  if (pool) {
    pool.pink.count = pinkIdx;
    pool.pink.visible = pinkIdx > 0;
    if (pinkIdx > 0) pool.pink.instanceMatrix.needsUpdate = true;

    pool.blue.count = blueIdx;
    pool.blue.visible = blueIdx > 0;
    if (blueIdx > 0) pool.blue.instanceMatrix.needsUpdate = true;
  }

  return { cancer, autism, total: cancer + autism };
}
