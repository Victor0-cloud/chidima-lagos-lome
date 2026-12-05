import * as THREE from 'three';
import { ROAD_HALF } from './roads';
import { routePose } from './route';
import { makePerson, type Person } from './people';
import { buildCitySkylineCluster, buildNationalLandmarksArchitecture } from './architecture-buildings';

function signBanner(text: string, bg: string, fg: string, border = '#14233b'): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 112;
  const g = c.getContext('2d')!;
  g.fillStyle = bg;
  g.fillRect(0, 0, c.width, c.height);
  g.strokeStyle = border;
  g.lineWidth = 8;
  g.strokeRect(4, 4, c.width - 8, c.height - 8);
  g.fillStyle = fg;
  g.font = '900 32px system-ui, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, 256, 58);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function weatheredStoneTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const g = c.getContext('2d')!;
  g.fillStyle = '#c8b393';
  g.fillRect(0, 0, 256, 128);
  for (let y = 0; y < 128; y += 16) {
    g.strokeStyle = 'rgba(85, 65, 45, 0.35)';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(256, y);
    g.stroke();
    const off = (y / 16) % 2 === 0 ? 0 : 16;
    for (let x = off; x < 256; x += 32) {
      g.fillStyle = `rgba(${150 + ((x + y) % 35)}, ${130 + ((x * 2) % 30)}, ${105 + (y % 25)}, 0.4)`;
      g.fillRect(x + 1, y + 1, 30, 14);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function stripedLighthouseTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 512;
  const g = c.getContext('2d')!;
  const bands = 8;
  const h = c.height / bands;
  for (let i = 0; i < bands; i++) {
    g.fillStyle = i % 2 === 0 ? '#dc2626' : '#f8fafc';
    g.fillRect(0, i * h, 128, h);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function luckyWheelBoardTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d')!;
  const colors = ['#16a34a', '#0284c7', '#eab308', '#ef4444', '#b91c1c', '#ec4899', '#f97316', '#0d9488', '#6366f1', '#9333ea'];
  const cx = 128;
  const cy = 128;
  const step = (Math.PI * 2) / colors.length;
  colors.forEach((col, i) => {
    g.beginPath();
    g.moveTo(cx, cy);
    g.arc(cx, cy, 118, i * step, (i + 1) * step);
    g.closePath();
    g.fillStyle = col;
    g.fill();
    g.strokeStyle = '#14233b';
    g.lineWidth = 3;
    g.stroke();
  });
  g.beginPath();
  g.arc(cx, cy, 24, 0, Math.PI * 2);
  g.fillStyle = '#fef08a';
  g.fill();
  g.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildCoastalHorse(coatHex: number, hasRider: boolean, shirtHex: number): THREE.Group {
  const grp = new THREE.Group();
  const coat = new THREE.MeshStandardMaterial({ color: coatHex, roughness: 0.72 });
  const mane = new THREE.MeshStandardMaterial({ color: 0x1e1b18, roughness: 0.85 });
  const saddle = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.78 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.62, 1.58), coat);
  body.position.y = 1.05;
  const neck = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.72, 0.36), coat);
  neck.position.set(0, 1.48, 0.68);
  neck.rotation.x = 0.45;
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.56), coat);
  head.position.set(0, 1.72, 0.96);
  head.rotation.x = 0.28;
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.64, 0.14), mane);
  tail.position.set(0, 0.94, -0.84);
  tail.rotation.x = -0.25;
  const saddleMesh = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.12, 0.55), saddle);
  saddleMesh.position.set(0, 1.38, -0.05);
  grp.add(body, neck, head, tail, saddleMesh);

  for (const [lx, lz] of [
    [-0.22, 0.54],
    [0.22, 0.54],
    [-0.22, -0.56],
    [0.22, -0.56],
  ]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.85, 0.15), coat);
    leg.position.set(lx, 0.42, lz);
    grp.add(leg);
  }

  if (hasRider) {
    const riderShirt = new THREE.MeshStandardMaterial({ color: shirtHex, roughness: 0.7 });
    const riderSkin = new THREE.MeshStandardMaterial({ color: 0x6b3e26, roughness: 0.7 });
    const hatMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.75 });
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.52, 0.24), riderShirt);
    torso.position.set(0, 1.7, -0.04);
    const rHead = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), riderSkin);
    rHead.position.set(0, 2.1, -0.04);
    const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.3, 0.08, 12), hatMat);
    hat.position.set(0, 2.22, -0.04);
    grp.add(torso, rHead, hat);
  }
  return grp;
}

/**
 * Adds rich expansion landmarks & pull-aside activity hubs without touching Benin/Togo/Monrovia/Dakar:
 * 1. Ouagadougou Monument aux Héros Nationaux Plaza & Lucky Wheel Stage (z = 5090, -X)
 * 2. Accra James Fort (1673) + Jamestown Red/White Striped Lighthouse (1932) + Ga Mashie Fishing Cove (z = 6740, +X ocean)
 * 3. Grand-Bassam Assoyam Beachfront Hotel, Oceanfront Dining, Palm Umbrellas & Coastal Horses (z = 8270, +X ocean)
 */
export function buildExpansionLandmarks(scene: THREE.Scene, people: Person[]): void {
  const laterite = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.9 });
  const plazaStone = new THREE.MeshStandardMaterial({ color: 0xe7dcc8, roughness: 0.85 });
  const sandMat = new THREE.MeshStandardMaterial({ color: 0xf1d69c, roughness: 0.92 });
  const timber = new THREE.MeshStandardMaterial({ color: 0x6b3f1d, roughness: 0.85 });

  // -------------------------------------------------------------------------
  // 1. OUAGADOUGOU PRIZE WHEEL & MONUMENT PLAZA ENHANCEMENT (z = 5090, -X side)
  // -------------------------------------------------------------------------
  {
    const pose = routePose(5090, -(ROAD_HALF + 8.6), 0);
    const grp = new THREE.Group();

    const apron = new THREE.Mesh(new THREE.BoxGeometry(16, 0.14, 34), plazaStone);
    apron.position.y = 0.05;
    grp.add(apron);

    // Ceremonial Lucky Wheel Carnival Kiosk right beside the monument plaza
    const deck = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.38, 6.4), timber);
    deck.position.set(-2.5, 0.24, 3.2);
    const kioskRoof = new THREE.Mesh(
      new THREE.BoxGeometry(6.2, 0.24, 6.8),
      new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.7 }),
    );
    kioskRoof.position.set(-2.5, 3.4, 3.2);
    for (const [px, pz] of [
      [-5.1, 0.2],
      [0.1, 0.2],
      [-5.1, 6.2],
      [0.1, 6.2],
    ]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.1, 6), timber);
      post.position.set(px, 1.75, pz);
      grp.add(post);
    }
    const wheelDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(1.45, 1.45, 0.16, 24),
      new THREE.MeshStandardMaterial({ map: luckyWheelBoardTexture(), roughness: 0.55 }),
    );
    wheelDisc.rotation.z = Math.PI / 2;
    wheelDisc.position.set(0.35, 2.0, 3.2);

    const signMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(5.4, 1.05),
      new THREE.MeshStandardMaterial({
        map: signBanner('OUAGADOUGOU PLAZA · PRIZE WHEEL', '#14532d', '#fef08a', '#facc15'),
      }),
    );
    signMesh.rotation.y = Math.PI / 2;
    signMesh.position.set(0.65, 3.25, 3.2);
    grp.add(deck, kioskRoof, wheelDisc, signMesh);

    // Local Ouaga plaza hosts waving drivers in
    [
      [1.8, -4.5, 0xef4444, false],
      [1.9, -1.2, 0x16a34a, true],
      [1.6, 7.5, 0xf59e0b, false],
    ].forEach(([dx, dz, col, wrap], idx) => {
      const p = makePerson(col as number, wrap as boolean, idx + 4, {
        showWaveTag: idx === 0,
        holdingCamera: idx === 1,
      });
      p.group.position.set(dx as number, 0.1, dz as number);
      p.group.rotation.y = Math.PI * 0.45;
      grp.add(p.group);
      people.push(p);
    });

    grp.position.set(pose.x, pose.y - 0.05, pose.z);
    grp.rotation.y = pose.heading;
    scene.add(grp);
  }

  // -------------------------------------------------------------------------
  // 2. GHANA — JAMES FORT (1673) & JAMESTOWN LIGHTHOUSE (1932), ACCRA (z = 6740, +X)
  // -------------------------------------------------------------------------
  {
    const pose = routePose(6740, ROAD_HALF + 8.5, 0);
    const grp = new THREE.Group();
    const stoneMat = new THREE.MeshStandardMaterial({ map: weatheredStoneTexture(), roughness: 0.92 });
    const creamWash = new THREE.MeshStandardMaterial({ color: 0xe9dec9, roughness: 0.86 });
    const terracotta = new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.85 });
    const lighthouseMat = new THREE.MeshStandardMaterial({ map: stripedLighthouseTexture(), roughness: 0.65 });
    const beaconMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xfacc15,
      emissiveIntensity: 1.8,
      roughness: 0.2,
    });

    // Paved Ga Mashie coastal bluff + sandy surf margin leading to Atlantic ocean (+X)
    const bluffPad = new THREE.Mesh(new THREE.BoxGeometry(19, 0.2, 46), plazaStone);
    bluffPad.position.set(3.5, 0.04, 0);
    grp.add(bluffPad);

    // JAMESTOWN LIGHTHOUSE (1932, tapered cylindrical red & white horizontal stripes + keeper's house)
    const lhBase = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.0, 2.2, 16), creamWash);
    lhBase.position.set(6.8, 1.1, -6.5);
    const lhShaft = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 2.25, 13.5, 20), lighthouseMat);
    lhShaft.position.set(6.8, 8.95, -6.5);
    const lhBalcony = new THREE.Mesh(
      new THREE.CylinderGeometry(2.2, 2.0, 0.5, 16),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 }),
    );
    lhBalcony.position.set(6.8, 15.8, -6.5);
    const lhBeacon = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 1.8, 14), beaconMat);
    lhBeacon.position.set(6.8, 16.95, -6.5);
    const lhCap = new THREE.Mesh(
      new THREE.ConeGeometry(1.4, 1.3, 14),
      new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.6 }),
    );
    lhCap.position.set(6.8, 18.4, -6.5);

    const keeperHouse = new THREE.Mesh(new THREE.BoxGeometry(5.6, 3.2, 6.4), creamWash);
    keeperHouse.position.set(3.4, 1.65, -6.5);
    const keeperRoof = new THREE.Mesh(new THREE.BoxGeometry(6.1, 0.45, 6.8), terracotta);
    keeperRoof.position.set(3.4, 3.45, -6.5);
    grp.add(lhBase, lhShaft, lhBalcony, lhBeacon, lhCap, keeperHouse, keeperRoof);

    // JAMES FORT (1673 Royal African Company fortified limestone/earth trading post — rectangular bastion walls & courtyard)
    const fortZ = 10.5;
    const fortX = 6.2;
    const fortFront = new THREE.Mesh(new THREE.BoxGeometry(1.4, 4.4, 14.5), stoneMat);
    fortFront.position.set(fortX - 4.2, 2.2, fortZ);
    const fortBack = new THREE.Mesh(new THREE.BoxGeometry(1.4, 4.4, 14.5), stoneMat);
    fortBack.position.set(fortX + 4.2, 2.2, fortZ);
    const fortNorth = new THREE.Mesh(new THREE.BoxGeometry(8.8, 4.4, 1.4), stoneMat);
    fortNorth.position.set(fortX, 2.2, fortZ - 6.8);
    const fortSouth = new THREE.Mesh(new THREE.BoxGeometry(8.8, 4.4, 1.4), stoneMat);
    fortSouth.position.set(fortX, 2.2, fortZ + 6.8);
    grp.add(fortFront, fortBack, fortNorth, fortSouth);

    // Four angled corner bastions characteristic of 17th-century Gold Coast forts
    for (const [bx, bz] of [
      [-4.6, -7.2],
      [4.6, -7.2],
      [-4.6, 7.2],
      [4.6, 7.2],
    ]) {
      const bastion = new THREE.Mesh(new THREE.BoxGeometry(2.6, 4.9, 2.6), stoneMat);
      bastion.position.set(fortX + bx, 2.45, fortZ + bz);
      bastion.rotation.y = Math.PI / 4;
      grp.add(bastion);
    }

    // Main arched fort entrance facing coastal road + banner
    const gatePediment = new THREE.Mesh(new THREE.BoxGeometry(1.9, 5.4, 4.2), creamWash);
    gatePediment.position.set(fortX - 4.4, 2.7, fortZ);
    const jtSign = new THREE.Mesh(
      new THREE.PlaneGeometry(7.2, 1.4),
      new THREE.MeshStandardMaterial({
        map: signBanner('JAMES FORT (1673) & LIGHTHOUSE · ACCRA', '#991b1b', '#fef08a', '#facc15'),
      }),
    );
    jtSign.rotation.y = -Math.PI / 2;
    jtSign.position.set(-1.6, 4.4, 1.5);
    grp.add(gatePediment, jtSign);

    // Artisanal Ga Mashie fishing pirogues resting below the lighthouse cliff
    [0x0284c7, 0xdc2626, 0xca8a04].forEach((cHex, i) => {
      const hull = new THREE.Mesh(
        new THREE.BoxGeometry(0.95, 0.42, 4.4),
        new THREE.MeshStandardMaterial({ color: cHex, roughness: 0.72 }),
      );
      hull.position.set(11.4, 0.2, -12 + i * 7.2);
      hull.rotation.y = 0.28 + i * 0.12;
      grp.add(hull);
    });

    // Welcoming Jamestown residents
    [
      [-1.4, -3.5, 0xca8a04, true],
      [-1.2, 2.4, 0x16a34a, false],
      [-1.3, 6.2, 0xdc2626, true],
    ].forEach(([dx, dz, col, wrap], idx) => {
      const p = makePerson(col as number, wrap as boolean, idx + 8, {
        showWaveTag: idx === 1,
        holdingCamera: idx === 0,
      });
      p.group.position.set(dx as number, 0.1, dz as number);
      p.group.rotation.y = -Math.PI * 0.45;
      grp.add(p.group);
      people.push(p);
    });

    grp.position.set(pose.x, pose.y - 0.05, pose.z);
    grp.rotation.y = pose.heading;
    scene.add(grp);
  }

  // -------------------------------------------------------------------------
  // 3. CÔTE D'IVOIRE — ASSOYAM BEACH, GRAND-BASSAM (z = 8270, +X Atlantic coast)
  // -------------------------------------------------------------------------
  {
    const pose = routePose(8270, ROAD_HALF + 8.2, 0);
    const grp = new THREE.Group();
    const stucco = new THREE.MeshStandardMaterial({ color: 0xfef7ed, roughness: 0.8 });
    const poolMat = new THREE.MeshStandardMaterial({ color: 0x06b6d4, roughness: 0.22, metalness: 0.1 });
    const palmTrunk = new THREE.MeshStandardMaterial({ color: 0x5c3d2e, roughness: 0.9 });
    const palmLeaf = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.75 });

    // Golden beach apron reaching oceanward (+X)
    const beachApron = new THREE.Mesh(new THREE.BoxGeometry(24, 0.18, 52), sandMat);
    beachApron.position.set(5.2, 0.04, 0);
    grp.add(beachApron);

    // Boutique Hotel pavilion & oceanfront saltwater pool & terrace restaurant (-Z side)
    const hotelBody = new THREE.Mesh(new THREE.BoxGeometry(6.8, 3.6, 13.5), stucco);
    hotelBody.position.set(2.2, 1.85, -13.5);
    const hotelRoof = new THREE.Mesh(
      new THREE.BoxGeometry(7.6, 0.55, 14.3),
      new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.85 }),
    );
    hotelRoof.position.set(2.2, 3.85, -13.5);
    const pool = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.12, 8.5), poolMat);
    pool.position.set(8.8, 0.14, -13.5);
    const hotelSign = new THREE.Mesh(
      new THREE.PlaneGeometry(7.2, 1.35),
      new THREE.MeshStandardMaterial({
        map: signBanner('ASSOYAM BEACH · GRAND-BASSAM', '#0f766e', '#fef9c3', '#f59e0b'),
      }),
    );
    hotelSign.rotation.y = -Math.PI / 2;
    hotelSign.position.set(-1.35, 3.1, -13.5);
    grp.add(hotelBody, hotelRoof, pool, hotelSign);

    // Outdoor oceanfront restaurant terrace + dining tables
    const deck = new THREE.Mesh(new THREE.BoxGeometry(7.4, 0.24, 10.5), timber);
    deck.position.set(3.2, 0.18, -0.5);
    grp.add(deck);
    for (const tz of [-3.5, 0, 3.2]) {
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.85, 8), timber);
      ped.position.set(3.2, 0.72, tz);
      const top = new THREE.Mesh(
        new THREE.CylinderGeometry(0.88, 0.88, 0.09, 12),
        new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.5 }),
      );
      top.position.set(3.2, 1.15, tz);
      const plate = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.2, 0.08, 10),
        new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.45 }),
      );
      plate.position.set(3.2, 1.24, tz);
      grp.add(ped, top, plate);
    }

    // Tropical beach umbrellas & wooden loungers along golden sand
    const umbrellaColors = [0xf97316, 0x0ea5e9, 0xec4899, 0xeab308];
    [-4, 4, 11, 18].forEach((uz, idx) => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.8, 6), timber);
      pole.position.set(9.4, 1.4, uz);
      const canopy = new THREE.Mesh(
        new THREE.ConeGeometry(1.75, 0.72, 12),
        new THREE.MeshStandardMaterial({ color: umbrellaColors[idx % umbrellaColors.length], roughness: 0.65 }),
      );
      canopy.position.set(9.4, 2.85, uz);
      const lounger = new THREE.Mesh(
        new THREE.BoxGeometry(1.75, 0.24, 0.75),
        new THREE.MeshStandardMaterial({ color: 0xfdf2f8, roughness: 0.7 }),
      );
      lounger.position.set(9.4, 0.26, uz + 0.9);
      grp.add(pole, canopy, lounger);
    });

    // Coconut palms along the beach walk
    [-18, -6, 6, 16, 23].forEach((pz) => {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.26, 6.2, 8), palmTrunk);
      trunk.position.set(12.2, 3.0, pz);
      trunk.rotation.z = -0.14;
      const crown = new THREE.Mesh(new THREE.ConeGeometry(1.9, 1.1, 7), palmLeaf);
      crown.position.set(12.6, 6.0, pz);
      grp.add(trunk, crown);
    });

    // Gentle beachside horses & local coastal riders walking beside the surf (+Z side)
    const horseSpecs: [number, number, number, boolean, number][] = [
      [6.4, 9.5, 0x78350f, true, 0xf59e0b],
      [7.8, 13.8, 0x3b2416, true, 0x0284c7],
      [5.4, 16.5, 0xe7e5e4, false, 0x16a34a],
    ];
    horseSpecs.forEach(([hx, hz, coatHex, hasRider, shirt]) => {
      const horse = buildCoastalHorse(coatHex, hasRider, shirt);
      horse.position.set(hx, 0.06, hz);
      horse.rotation.y = Math.PI * 0.15;
      grp.add(horse);
    });

    // Beach visitors & Oceanfront hospitality team
    [
      [1.2, -7.2, 0x0284c7, false],
      [4.5, -1.6, 0xec4899, true],
      [7.2, 5.4, 0xfacc15, false],
    ].forEach(([dx, dz, col, wrap], idx) => {
      const p = makePerson(col as number, wrap as boolean, idx + 12, {
        showWaveTag: idx === 0,
        holdingCamera: idx === 1,
      });
      p.group.position.set(dx as number, 0.12, dz as number);
      p.group.rotation.y = -Math.PI * 0.4;
      grp.add(p.group);
      people.push(p);
    });

    grp.position.set(pose.x, pose.y - 0.05, pose.z);
    grp.rotation.y = pose.heading;
    scene.add(grp);
  }

  buildCitySkylineCluster(scene);
  buildNationalLandmarksArchitecture(scene);

  void laterite;
}
