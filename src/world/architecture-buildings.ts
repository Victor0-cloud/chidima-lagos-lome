import * as THREE from 'three';
import { facadeAtlasEntry, remapGeometryUvsToTile, wallColor, type FacadeAtlasTile } from '../render/facades';
import { ROAD_HALF } from './roads';
import { routePose } from './route';

function makeGlassTowerTexture(tintHex: string, accentHex: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const g = c.getContext('2d')!;

  g.fillStyle = tintHex;
  g.fillRect(0, 0, 256, 512);

  // Horizontal brushed concrete spandrel bands + glossy glass curtain grid
  for (let row = 0; row < 10; row++) {
    const y = row * 50;
    g.fillStyle = accentHex;
    g.fillRect(0, y, 256, 10);
    for (let col = 0; col < 5; col++) {
      const x = 10 + col * 48;
      const pane = g.createLinearGradient(x, y + 12, x + 40, y + 48);
      pane.addColorStop(0, '#0f172a');
      pane.addColorStop(0.45, '#1d4ed8');
      pane.addColorStop(1, '#38bdf8');
      g.fillStyle = pane;
      g.fillRect(x, y + 12, 40, 35);
      g.fillStyle = 'rgba(255,255,255,0.22)';
      g.fillRect(x + 3, y + 14, 10, 28);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function addTower(
  scene: THREE.Scene,
  z: number,
  lat: number,
  w: number,
  h: number,
  d: number,
  matOrTile: THREE.Material | FacadeAtlasTile,
  trimMat: THREE.Material,
  withCrown = true,
): void {
  const pose = routePose(z, lat, 0);
  const g = new THREE.Group();

  const isTile = !(matOrTile as THREE.Material).isMaterial;
  const boxGeo = new THREE.BoxGeometry(w, h, d);
  const mat = isTile ? (matOrTile as FacadeAtlasTile).mat : (matOrTile as THREE.Material);
  if (isTile) remapGeometryUvsToTile(boxGeo, matOrTile as FacadeAtlasTile);
  const main = new THREE.Mesh(boxGeo, mat);
  main.position.y = h / 2;
  main.castShadow = true;
  main.receiveShadow = true;
  g.add(main);

  const roofCap = new THREE.Mesh(new THREE.BoxGeometry(w + 0.7, 0.75, d + 0.7), trimMat);
  roofCap.position.y = h + 0.36;
  g.add(roofCap);

  if (withCrown) {
    const penthouse = new THREE.Mesh(new THREE.BoxGeometry(w * 0.62, 2.2, d * 0.62), trimMat);
    penthouse.position.y = h + 1.8;
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.16, 3.6, 8), trimMat);
    spire.position.y = h + 4.4;
    g.add(penthouse, spire);
  }

  g.position.set(pose.x, pose.y - 0.1, pose.z);
  g.rotation.y = pose.heading;
  scene.add(g);
}

/**
 * Populates rich layered urban high-rises and multi-storey regional city buildings across West Africa,
 * standing cleanly outside driving shoulders behind streetfront shops without billboards or road overlap.
 */
export function buildCitySkylineCluster(scene: THREE.Scene): void {
  const glassNavy = new THREE.MeshStandardMaterial({
    map: makeGlassTowerTexture('#1e293b', '#94a3b8'),
    roughness: 0.28,
    metalness: 0.48,
  });
  const glassTeal = new THREE.MeshStandardMaterial({
    map: makeGlassTowerTexture('#0f172a', '#cbd5e1'),
    roughness: 0.3,
    metalness: 0.45,
  });
  const concreteTrim = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.6 });
  const terracottaTrim = new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.65 });

  // 1. Lagos Skyline Layer (visible towering cleanly above Surulere & Badagry shops from z = 4 onward)
  const lagosSkyline: { z: number; side: -1 | 1; w: number; h: number; d: number; glass: boolean; shop: string }[] = [
    { z: 118, side: -1, w: 12, h: 21, d: 13, glass: true, shop: 'LAGOS FINTECH TOWER' },
    { z: 145, side: 1, w: 13, h: 24, d: 14, glass: true, shop: 'VICTORIA PLAZA' },
    { z: 262, side: 1, w: 11, h: 18, d: 12, glass: false, shop: 'MARINA HOUSE' },
    { z: 305, side: -1, w: 13, h: 22, d: 13, glass: true, shop: 'EKO SKYLINE CENTRE' },
    { z: 358, side: 1, w: 12, h: 20, d: 13, glass: false, shop: 'IKOYI HEIGHTS' },
    { z: 438, side: -1, w: 14, h: 25, d: 14, glass: true, shop: 'WEST AFRICA EXCHANGE' },
    { z: 486, side: 1, w: 11, h: 17, d: 12, glass: false, shop: 'SURULERE CHAMBERS' },
    { z: 598, side: -1, w: 13, h: 23, d: 13, glass: true, shop: 'ATLANTIC TOWERS' },
  ];
  for (let i = 0; i < lagosSkyline.length; i++) {
    const t = lagosSkyline[i];
    const mat = t.glass
      ? i % 2 === 0
        ? glassNavy
        : glassTeal
      : facadeAtlasEntry(wallColor(i + 2), t.shop);
    addTower(scene, t.z, t.side * (ROAD_HALF + 25.5), t.w, t.h, t.d, mat, t.glass ? concreteTrim : terracottaTrim, true);
  }

  // 2. Regional Multi-Storey Buildings Across All Route Countries (keeping Atlantic +X beaches open in Benin/Togo)
  const regionalDistricts: { zList: number[]; sides: (-1 | 1)[]; shopPrefix: string; tall: boolean }[] = [
    { zList: [2220, 2295, 2365, 2490], sides: [-1], shopPrefix: 'COTONOU', tall: true },
    { zList: [3745, 3810, 3885, 3960], sides: [-1], shopPrefix: 'LOME', tall: true },
    { zList: [4840, 4910, 4990, 5140], sides: [-1, 1], shopPrefix: 'OUAGA', tall: false },
    { zList: [6440, 6510, 6585, 6655], sides: [-1], shopPrefix: 'ACCRA', tall: true },
    { zList: [7920, 7995, 8070, 8145], sides: [-1], shopPrefix: 'ABIDJAN', tall: true },
    { zList: [9490, 9565, 9640, 9715], sides: [-1, 1], shopPrefix: 'MONROVIA', tall: false },
    { zList: [11015, 11085, 11160, 11235], sides: [-1, 1], shopPrefix: 'CONAKRY', tall: true },
    { zList: [12095, 12170, 12245, 12320], sides: [-1, 1], shopPrefix: 'BAMAKO', tall: false },
    { zList: [13195, 13265, 13340], sides: [-1, 1], shopPrefix: 'BANJUL', tall: false },
    { zList: [14260, 14335, 14415, 14490], sides: [-1, 1], shopPrefix: 'DAKAR', tall: true },
  ];

  let idx = 0;
  for (const dist of regionalDistricts) {
    for (const z of dist.zList) {
      for (const side of dist.sides) {
        const useGlass = dist.tall && idx % 2 === 0;
        const h = dist.tall ? 13 + (idx % 4) * 3.5 : 8.5 + (idx % 3) * 2.8;
        const w = 11.5;
        const d = 14.5;
        const mat = useGlass
          ? idx % 4 === 0
            ? glassNavy
            : glassTeal
          : facadeAtlasEntry(wallColor(idx), `${dist.shopPrefix} PLAZA`);
        addTower(
          scene,
          z,
          side * (ROAD_HALF + 14.2 + (idx % 2) * 3.2),
          w,
          h,
          d,
          mat,
          useGlass ? concreteTrim : terracottaTrim,
          dist.tall,
        );
        idx += 1;
      }
    }
  }
}

/**
 * Builds distinct 3D architectural West African monuments & landmark structures (no flat billboards)
 * across all 11 route countries.
 */
export function buildNationalLandmarksArchitecture(scene: THREE.Scene): void {
  const stoneWhite = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.65 });
  const warmStone = new THREE.MeshStandardMaterial({ color: 0xe7dcc8, roughness: 0.78 });
  const darkGlass = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.18, metalness: 0.65 });
  const azureGlass = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.2, metalness: 0.6 });
  const bronze = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.42, metalness: 0.65 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.25, metalness: 0.78 });
  const adobeMud = new THREE.MeshStandardMaterial({ color: 0xc29b6c, roughness: 0.92 });
  const timber = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.88 });
  const turquoise = new THREE.MeshStandardMaterial({ color: 0x0d9488, roughness: 0.45 });
  const cableWhite = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });
  const terracotta = new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.75 });

  // 1. NIGERIA — National Arts Theatre, Lagos (z = 246 overlooking open cross-street plaza, -X side: flared drum rotunda)
  {
    const pose = routePose(246, -(ROAD_HALF + 17.2), 0);
    const g = new THREE.Group();
    const podium = new THREE.Mesh(new THREE.CylinderGeometry(10.8, 11.6, 2.4, 24), warmStone);
    podium.position.y = 1.2;
    const drumGlass = new THREE.Mesh(new THREE.CylinderGeometry(8.8, 6.5, 8.2, 24), darkGlass);
    drumGlass.position.y = 6.5;
    const upperCrown = new THREE.Mesh(new THREE.CylinderGeometry(10.2, 9.1, 1.5, 24), stoneWhite);
    upperCrown.position.y = 11.2;
    const roofDish = new THREE.Mesh(new THREE.CylinderGeometry(6.9, 9.2, 1.2, 24), bronze);
    roofDish.position.y = 12.3;
    const portico = new THREE.Mesh(new THREE.BoxGeometry(5.0, 3.4, 4.8), stoneWhite);
    portico.position.set(8.8, 1.9, 0);
    g.add(podium, drumGlass, upperCrown, roofDish, portico);

    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.45, 8.8, 1.05), stoneWhite);
      fin.position.set(Math.cos(a) * 7.8, 6.7, Math.sin(a) * 7.8);
      fin.rotation.y = -a + Math.PI / 2;
      fin.rotation.x = 0.24;
      g.add(fin);
    }
    g.position.set(pose.x, pose.y - 0.1, pose.z);
    g.rotation.y = pose.heading;
    scene.add(g);
  }

  // 2. NIGERIA — Lekki-Ikoyi Cable-Stayed Arch Pylon Tower (z = 660, +X side)
  {
    const pose = routePose(660, ROAD_HALF + 20.5, 0);
    const g = new THREE.Group();
    const deck = new THREE.Mesh(new THREE.BoxGeometry(6.5, 1.4, 34), warmStone);
    deck.position.y = 2.8;
    const pylonL = new THREE.Mesh(new THREE.BoxGeometry(1.1, 24, 1.4), stoneWhite);
    pylonL.position.set(-2.4, 12.2, 0);
    pylonL.rotation.z = -0.1;
    const pylonR = new THREE.Mesh(new THREE.BoxGeometry(1.1, 24, 1.4), stoneWhite);
    pylonR.position.set(2.4, 12.2, 0);
    pylonR.rotation.z = 0.1;
    const crossBar = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.2, 1.5), stoneWhite);
    crossBar.position.y = 17.5;
    g.add(deck, pylonL, pylonR, crossBar);
    for (const zOff of [-12, -8.5, -5, 5, 8.5, 12]) {
      const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 17, 6), cableWhite);
      cable.position.set(0, 11.5, zOff * 0.55);
      cable.rotation.x = Math.atan2(zOff, 14);
      g.add(cable);
    }
    g.position.set(pose.x, pose.y - 0.1, pose.z);
    g.rotation.y = pose.heading;
    scene.add(g);
  }

  // 3. BENIN — Monument Amazone (z = 2150, -X side) & Porte du Non-Retour (z = 2780, +X coastal)
  {
    const pose = routePose(2150, -(ROAD_HALF + 16), 0);
    const g = new THREE.Group();
    const stepBase = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 5.4, 2.8, 12), warmStone);
    stepBase.position.y = 1.4;
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.2, 4.2, 12), terracotta);
    plinth.position.y = 4.9;
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.25, 6.2, 12), bronze);
    torso.position.y = 10.0;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.72, 12, 10), bronze);
    head.position.y = 13.8;
    const spear = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 9.5, 8), bronze);
    spear.position.set(1.3, 11.4, 0.2);
    g.add(stepBase, plinth, torso, head, spear);
    g.position.set(pose.x, pose.y - 0.1, pose.z);
    g.rotation.y = pose.heading;
    scene.add(g);
  }
  {
    const pose = routePose(2780, ROAD_HALF + 14.5, 0);
    const g = new THREE.Group();
    const pierL = new THREE.Mesh(new THREE.BoxGeometry(2.2, 7.6, 2.2), stoneWhite);
    pierL.position.set(0, 3.8, -3.4);
    const pierR = new THREE.Mesh(new THREE.BoxGeometry(2.2, 7.6, 2.2), stoneWhite);
    pierR.position.set(0, 3.8, 3.4);
    const frieze = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.8, 10.4), terracotta);
    frieze.position.set(0, 8.8, 0);
    const roofTrim = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.5, 11.0), stoneWhite);
    roofTrim.position.set(0, 10.4, 0);
    g.add(pierL, pierR, frieze, roofTrim);
    g.position.set(pose.x, pose.y - 0.1, pose.z);
    g.rotation.y = pose.heading;
    scene.add(g);
  }

  // 4. TOGO — Monument de l'Indépendance, Lomé (z = 3680, -X side)
  {
    const pose = routePose(3680, -(ROAD_HALF + 16), 0);
    const g = new THREE.Group();
    const terrace = new THREE.Mesh(new THREE.BoxGeometry(11, 1.2, 12), warmStone);
    terrace.position.y = 0.6;
    for (const s of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(1.4, 11.5, 4.4), warmStone);
      wing.position.set(s * 2.6, 6.2, s * 1.4);
      wing.rotation.y = s * 0.26;
      g.add(wing);
    }
    const statuePedestal = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.6, 5.2, 10), bronze);
    statuePedestal.position.y = 3.8;
    const flameBowl = new THREE.Mesh(new THREE.ConeGeometry(0.85, 1.8, 8), gold);
    flameBowl.position.y = 7.2;
    g.add(terrace, statuePedestal, flameBowl);
    g.position.set(pose.x, pose.y - 0.1, pose.z);
    g.rotation.y = pose.heading;
    scene.add(g);
  }

  // 5. GHANA — Independence / Black Star Arch, Accra (z = 6380, -X side)
  {
    const pose = routePose(6380, -(ROAD_HALF + 16.5), 0);
    const g = new THREE.Group();
    const legL = new THREE.Mesh(new THREE.BoxGeometry(2.6, 8.2, 2.8), stoneWhite);
    legL.position.set(0, 4.1, -3.5);
    const legR = new THREE.Mesh(new THREE.BoxGeometry(2.6, 8.2, 2.8), stoneWhite);
    legR.position.set(0, 4.1, 3.5);
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.6, 10.6), stoneWhite);
    lintel.position.set(0, 9.2, 0);
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(1.25, 0), gold);
    star.scale.set(0.35, 1, 1);
    star.position.set(0, 11.5, 0);
    g.add(legL, legR, lintel, star);
    g.position.set(pose.x, pose.y - 0.1, pose.z);
    g.rotation.y = pose.heading;
    scene.add(g);
  }

  // 6. CÔTE D'IVOIRE — Abidjan Plateau Skyscraper & Pyramide Building (z = 7860, -X side)
  {
    const pose = routePose(7860, -(ROAD_HALF + 18), 0);
    const g = new THREE.Group();
    for (let t = 0; t < 4; t++) {
      const span = 10 - t * 2.1;
      const tier = new THREE.Mesh(new THREE.BoxGeometry(span, 4.2, span), t % 2 === 0 ? warmStone : darkGlass);
      tier.position.y = 2.1 + t * 4.2;
      g.add(tier);
    }
    const nextTower = new THREE.Mesh(new THREE.BoxGeometry(7.5, 22, 7.5), azureGlass);
    nextTower.position.set(-5.5, 11, 12);
    g.add(nextTower);
    g.position.set(pose.x, pose.y - 0.1, pose.z);
    g.rotation.y = pose.heading;
    scene.add(g);
  }

  // 7. LIBERIA — Ducor Hilltop Modernist Hotel, Monrovia (z = 9420, +X side)
  {
    const pose = routePose(9420, ROAD_HALF + 18.5, 0);
    const g = new THREE.Group();
    const hill = new THREE.Mesh(new THREE.CylinderGeometry(9.5, 12.5, 3.2, 12), warmStone);
    hill.position.y = 1.6;
    const hotelWing = new THREE.Mesh(new THREE.BoxGeometry(7.2, 12.5, 18.0), stoneWhite);
    hotelWing.position.y = 9.2;
    g.add(hill, hotelWing);
    for (let f = 0; f < 4; f++) {
      const balcony = new THREE.Mesh(new THREE.BoxGeometry(8.0, 0.45, 18.6), terracotta);
      balcony.position.y = 4.6 + f * 2.7;
      g.add(balcony);
    }
    g.position.set(pose.x, pose.y - 0.1, pose.z);
    g.rotation.y = pose.heading;
    scene.add(g);
  }

  // 8. GUINEA — Grand Mosque of Conakry (z = 10940, -X side: turquoise & gold domes + 4 minarets)
  {
    const pose = routePose(10940, -(ROAD_HALF + 20), 0);
    const g = new THREE.Group();
    const hall = new THREE.Mesh(new THREE.BoxGeometry(13.5, 7.2, 16.5), stoneWhite);
    hall.position.y = 3.6;
    const mainDome = new THREE.Mesh(new THREE.SphereGeometry(3.4, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.6), gold);
    mainDome.position.y = 7.4;
    g.add(hall, mainDome);
    for (const [mx, mz] of [
      [-6.2, -7.8],
      [6.2, -7.8],
      [-6.2, 7.8],
      [6.2, 7.8],
    ]) {
      const minaret = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.9, 16.5, 10), stoneWhite);
      minaret.position.set(mx, 8.2, mz);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.95, 2.8, 10), turquoise);
      cap.position.set(mx, 17.6, mz);
      g.add(minaret, cap);
    }
    g.position.set(pose.x, pose.y - 0.1, pose.z);
    g.rotation.y = pose.heading;
    scene.add(g);
  }

  // 9. MALI — Great Mosque of Djenné (z = 12020, +X side: Sudano-Sahelian adobe buttresses & toron)
  {
    const pose = routePose(12020, ROAD_HALF + 19, 0);
    const g = new THREE.Group();
    const wall = new THREE.Mesh(new THREE.BoxGeometry(9.0, 7.4, 17.0), adobeMud);
    wall.position.y = 3.7;
    g.add(wall);
    for (const tz of [-5.8, 0, 5.8]) {
      const h = tz === 0 ? 12.2 : 10.0;
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.8, h, 8), adobeMud);
      tower.position.set(-3.6, h / 2, tz);
      const pinnacle = new THREE.Mesh(new THREE.ConeGeometry(0.65, 1.6, 8), gold);
      pinnacle.position.set(-3.6, h + 0.8, tz);
      g.add(tower, pinnacle);
    }
    for (let row = 0; row < 3; row++) {
      for (let k = -6; k <= 6; k += 2.4) {
        const beam = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.22, 0.22), timber);
        beam.position.set(-4.6, 2.2 + row * 1.9, k);
        g.add(beam);
      }
    }
    g.position.set(pose.x, pose.y - 0.1, pose.z);
    g.rotation.y = pose.heading;
    scene.add(g);
  }

  // 10. THE GAMBIA — Arch 22, Banjul (z = 13120, -X side: 4-column cream arch & pediment gallery)
  {
    const pose = routePose(13120, -(ROAD_HALF + 16), 0);
    const g = new THREE.Group();
    for (const pz of [-4.4, -2.5, 2.5, 4.4]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.78, 7.6, 12), warmStone);
      col.position.set(0, 3.8, pz);
      g.add(col);
    }
    const gallery = new THREE.Mesh(new THREE.BoxGeometry(3.4, 3.6, 11.4), warmStone);
    gallery.position.set(0, 9.2, 0);
    const pediment = new THREE.Mesh(new THREE.ConeGeometry(6.8, 3.2, 4), warmStone);
    pediment.rotation.y = Math.PI / 4;
    pediment.scale.set(0.45, 1, 1.35);
    pediment.position.set(0, 12.2, 0);
    g.add(gallery, pediment);
    g.position.set(pose.x, pose.y - 0.1, pose.z);
    g.rotation.y = pose.heading;
    scene.add(g);
  }

  // 11. SENEGAL — African Renaissance Monument, Dakar (z = 14180, +X side: hill mound + towering bronze statue)
  {
    const pose = routePose(14180, ROAD_HALF + 21, 0);
    const g = new THREE.Group();
    const hill = new THREE.Mesh(new THREE.ConeGeometry(12.5, 6.2, 16), warmStone);
    hill.position.y = 3.1;
    const basePlinth = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 4.2, 3.5, 10), bronze);
    basePlinth.position.y = 6.8;
    const statueMain = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 2.1, 11.0, 10), bronze);
    statueMain.position.y = 13.8;
    const reachArm = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.1, 1.1), bronze);
    reachArm.position.set(-2.0, 18.2, 0);
    reachArm.rotation.z = -0.38;
    g.add(hill, basePlinth, statueMain, reachArm);
    g.position.set(pose.x, pose.y - 0.1, pose.z);
    g.rotation.y = pose.heading;
    scene.add(g);
  }
}
