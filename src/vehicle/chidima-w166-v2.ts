import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { mergeSubtreeByMaterial } from '../render/static-batch';
import { deinterleaveGeometry, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { CAR_FALLBACK_URL, CAR_MODEL_URL } from './car-config';

/** Vertical lift for ml-w166.glb so its wheel-arch centres sit at y = 0.38 m and tyres rest flush on y = 0. */
const ML_BODY_LIFT = 0.21;
const WHEEL_RADIUS = 0.38;

/** Strip vertex-color noise and compute smooth creased automotive normals within a single mesh fallback. */
function smoothPaintGeometry(geo: THREE.BufferGeometry): THREE.BufferGeometry {
  try {
    const clean = geo.clone();
    deinterleaveGeometry(clean);
    clean.deleteAttribute('uv1');
    clean.deleteAttribute('color');
    clean.deleteAttribute('tangent');
    clean.deleteAttribute('normal');
    return toCreasedNormals(clean, Math.PI / 3.4);
  } catch {
    return geo;
  }
}

/** Gently restore the known pinched inward vertices on the raw GLB rear door wheel-arch seam out to flush door skin. */
function flattenRearDoorDent(mesh: THREE.Mesh): void {
  if (mesh.name !== 'wheel-back-left' && mesh.name !== 'wheel-back-right') return;
  const pos = mesh.geometry.attributes.position;
  if (!pos) return;
  mesh.updateMatrixWorld(true);
  const invWorld = new THREE.Matrix4().copy(mesh.matrixWorld).invert();
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
    if (Math.abs(v.x) > 0.69 && Math.abs(v.x) < 0.844 && v.y > 0.69 && v.y < 0.86 && v.z > -0.76 && v.z < -0.45) {
      v.x = Math.sign(v.x) * 0.845;
      v.applyMatrix4(invWorld);
      pos.setXYZ(i, v.x, v.y, v.z);
    }
  }
  pos.needsUpdate = true;
}

/**
 * Unify surface normals across adjacent split body sub-meshes in shared world space (`creaseAngle = 53°`),
 * eliminating stepped seams between fenders, doors, quarters, and bumpers.
 */
function smoothAllBodyNormalsInWorldSpace(bodyMeshes: THREE.Mesh[]): void {
  const hashScale = 140; // ~7 mm cell size in world meters
  const creaseDot = Math.cos(Math.PI / 3.4);
  const hashMap = new Map<string, THREE.Vector3[]>();

  interface PreparedMesh {
    mesh: THREE.Mesh;
    pos: THREE.BufferAttribute;
    faceNormals: THREE.Vector3[];
    worldPts: THREE.Vector3[];
    invNormalMat: THREE.Matrix3;
  }
  const prepared: PreparedMesh[] = [];
  const tempA = new THREE.Vector3();
  const tempB = new THREE.Vector3();
  const tempC = new THREE.Vector3();

  for (const mesh of bodyMeshes) {
    try {
      flattenRearDoorDent(mesh);
      const clean = mesh.geometry.clone();
      deinterleaveGeometry(clean);
      clean.deleteAttribute('uv');
      clean.deleteAttribute('uv1');
      clean.deleteAttribute('color');
      clean.deleteAttribute('tangent');
      const nonIdx = clean.index ? clean.toNonIndexed() : clean;
      if (nonIdx !== clean) clean.dispose();
      mesh.geometry = nonIdx;
      mesh.updateMatrixWorld(true);

      const pos = nonIdx.attributes.position as THREE.BufferAttribute;
      const triCount = Math.floor(pos.count / 3);
      const faceNormals: THREE.Vector3[] = [];
      const worldPts: THREE.Vector3[] = [];

      for (let t = 0; t < triCount; t++) {
        const i0 = t * 3;
        const a = new THREE.Vector3().fromBufferAttribute(pos, i0).applyMatrix4(mesh.matrixWorld);
        const b = new THREE.Vector3().fromBufferAttribute(pos, i0 + 1).applyMatrix4(mesh.matrixWorld);
        const c = new THREE.Vector3().fromBufferAttribute(pos, i0 + 2).applyMatrix4(mesh.matrixWorld);
        tempA.subVectors(c, b);
        tempB.subVectors(a, b);
        const fn = new THREE.Vector3().crossVectors(tempA, tempB);
        if (fn.lengthSq() > 1e-12) fn.normalize();
        else fn.set(0, 1, 0);
        faceNormals.push(fn);

        for (const p of [a, b, c]) {
          worldPts.push(p);
          const key = `${Math.round(p.x * hashScale)},${Math.round(p.y * hashScale)},${Math.round(p.z * hashScale)}`;
          let bucket = hashMap.get(key);
          if (!bucket) {
            bucket = [];
            hashMap.set(key, bucket);
          }
          bucket.push(fn);
        }
      }

      const normalMat = new THREE.Matrix3().getNormalMatrix(mesh.matrixWorld);
      const invNormalMat = normalMat.clone().invert();
      prepared.push({ mesh, pos, faceNormals, worldPts, invNormalMat });
    } catch {
      mesh.geometry = smoothPaintGeometry(mesh.geometry);
    }
  }

  for (const item of prepared) {
    const triCount = item.faceNormals.length;
    const normArr = new Float32Array(item.pos.count * 3);
    for (let t = 0; t < triCount; t++) {
      const fn = item.faceNormals[t];
      for (let corner = 0; corner < 3; corner++) {
        const vi = t * 3 + corner;
        const p = item.worldPts[vi];
        const kx = Math.round(p.x * hashScale);
        const ky = Math.round(p.y * hashScale);
        const kz = Math.round(p.z * hashScale);
        tempC.set(0, 0, 0);
        for (let dx = -1; dx <= 1; dx++) {
          for (let dy = -1; dy <= 1; dy++) {
            for (let dz = -1; dz <= 1; dz++) {
              const list = hashMap.get(`${kx + dx},${ky + dy},${kz + dz}`);
              if (!list) continue;
              for (const n of list) {
                if (fn.dot(n) > creaseDot) tempC.add(n);
              }
            }
          }
        }
        if (tempC.lengthSq() > 1e-10) tempC.normalize();
        else tempC.copy(fn);
        tempC.applyMatrix3(item.invNormalMat).normalize();
        normArr[vi * 3] = tempC.x;
        normArr[vi * 3 + 1] = tempC.y;
        normArr[vi * 3 + 2] = tempC.z;
      }
    }
    item.mesh.geometry.setAttribute('normal', new THREE.BufferAttribute(normArr, 3));
    item.mesh.geometry.computeBoundingBox();
    item.mesh.geometry.computeBoundingSphere();
  }
}

export interface PreviewWheelAssembly {
  pivot: THREE.Object3D;
  spin: THREE.Object3D;
  steer: boolean;
}

export interface W166PreviewRig {
  group: THREE.Group;
  wheels: PreviewWheelAssembly[];
  headMat: THREE.MeshStandardMaterial;
  drlMat: THREE.MeshStandardMaterial;
  brakeMat: THREE.MeshStandardMaterial;
  beams: THREE.Mesh[];
  ready: Promise<void>;
  setSteer: (steer: number) => void;
  setRoll: (speed: number, dt: number) => void;
  setLamps: (headOn: boolean, braking: boolean) => void;
}

export interface W166CoreRig extends W166PreviewRig {
  mlBodyPaint: THREE.MeshPhysicalMaterial;
  kenneyPaint: THREE.MeshPhysicalMaterial;
  kenneyWheels: PreviewWheelAssembly[];
  isFallbackActive: () => boolean;
}

export interface W166CoreOptions {
  groupName?: string;
  paintEnvIntensity?: number;
  paintMetalness?: number;
  glassOpacity?: number;
  includeInteriorCabin?: boolean;
}

/**
 * Shared upgraded Mercedes-Benz ML 350 4MATIC (`W166` "CHIDIMA") vehicle assembly used by both
 * the isolated Phase-3 turnaround studio and live gameplay (`createChidima`).
 */
export function buildW166Core(options: W166CoreOptions = {}): W166CoreRig {
  const group = new THREE.Group();
  group.name = options.groupName ?? 'chidima-w166-v2-preview';

  // Rich glossy metallic burnt-orange automotive paint with global welded normals
  const mlBodyPaint = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(0xd94305),
    roughness: 0.22,
    metalness: options.paintMetalness ?? 0.36,
    clearcoat: 0.82,
    clearcoatRoughness: 0.12,
    reflectivity: 0.9,
    envMapIntensity: options.paintEnvIntensity ?? 0.85,
    side: THREE.DoubleSide,
  });

  const kenneyPaint = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.22,
    metalness: 0.08,
    clearcoat: 0.9,
    clearcoatRoughness: 0.1,
  });

  const hoodPatchPaint = mlBodyPaint;

  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xeef3f8,
    roughness: 0.12,
    metalness: 0.94,
    envMapIntensity: 1.4,
  });

  const brushedSilverMat = new THREE.MeshStandardMaterial({
    color: 0xd0d7e0,
    roughness: 0.24,
    metalness: 0.8,
    envMapIntensity: 1.15,
  });

  const pianoBlackMat = new THREE.MeshPhysicalMaterial({
    color: 0x111419,
    roughness: 0.14,
    metalness: 0.35,
    clearcoat: 0.85,
    clearcoatRoughness: 0.08,
  });

  const matteTrimMat = new THREE.MeshStandardMaterial({
    color: 0x1e2228,
    roughness: 0.65,
    metalness: 0.08,
    side: THREE.DoubleSide,
  });

  const rubberBlackMat = new THREE.MeshStandardMaterial({
    color: 0x16191e,
    roughness: 0.78,
    metalness: 0.05,
    side: THREE.DoubleSide,
  });

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0a131c,
    roughness: 0.04,
    metalness: 0.14,
    transparent: true,
    opacity: options.glassOpacity ?? 0.44,
    depthWrite: false,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    reflectivity: 0.94,
    envMapIntensity: 1.35,
  });

  const interiorLeatherMat = new THREE.MeshStandardMaterial({
    color: 0x1b1e24,
    roughness: 0.72,
    metalness: 0.06,
    side: THREE.DoubleSide,
  });

  const headGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0xf8fcff,
    roughness: 0.03,
    metalness: 0.05,
    transparent: true,
    opacity: 0.08,
    depthWrite: false,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
  });

  const headMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xeaf4ff,
    emissiveIntensity: 2.0,
    roughness: 0.08,
  });

  const drlMat = new THREE.MeshStandardMaterial({
    color: 0xf8fbff,
    emissive: 0xdbeeff,
    emissiveIntensity: 1.9,
    roughness: 0.12,
  });

  const tailOuterLensMat = new THREE.MeshPhysicalMaterial({
    color: 0x8f0b0b,
    emissive: 0x260202,
    emissiveIntensity: 0.28,
    roughness: 0.06,
    metalness: 0.05,
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
  });

  const tailHousingMat = new THREE.MeshStandardMaterial({
    color: 0x6b0808,
    emissive: 0x450404,
    emissiveIntensity: 0.55,
    roughness: 0.16,
    metalness: 0.2,
  });

  const brakeMat = new THREE.MeshStandardMaterial({
    color: 0xe11d1d,
    emissive: 0xff1e1e,
    emissiveIntensity: 1.95,
    roughness: 0.14,
  });

  const reverseLensMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    emissive: 0xf1f5f9,
    emissiveIntensity: 0.28,
    roughness: 0.18,
    metalness: 0.1,
  });

  const amberLedMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.4,
    roughness: 0.2,
  });

  const wheels: PreviewWheelAssembly[] = [];
  const kenneyWheels: PreviewWheelAssembly[] = [];
  let usingFallback = false;
  const wheelRoot = new THREE.Group();
  wheelRoot.name = 'w166-silver-wheels';
  const linerRoot = new THREE.Group();
  linerRoot.name = 'w166-arch-liners';
  wheels.push(...buildSilverFiveSpokeWheels(wheelRoot, linerRoot, chromeMat, brushedSilverMat, matteTrimMat));
  group.add(wheelRoot, linerRoot);

  const frontAssembly = buildFrontW166Details(
    mlBodyPaint,
    hoodPatchPaint,
    chromeMat,
    brushedSilverMat,
    pianoBlackMat,
    matteTrimMat,
    headMat,
    drlMat,
  );
  const rearAssembly = buildRearW166Details(hoodPatchPaint, chromeMat, brakeMat, rubberBlackMat);
  const sideAssembly = buildSideW166Details(brushedSilverMat, matteTrimMat);
  const roofAssembly = buildRoofBoxW166(mlBodyPaint, brushedSilverMat, pianoBlackMat, chromeMat, matteTrimMat);
  const beams = addLightBeams(group);

  let steeringWheelPivot: THREE.Object3D | undefined;
  mergeSubtreeByMaterial(rearAssembly);
  mergeSubtreeByMaterial(sideAssembly);
  mergeSubtreeByMaterial(roofAssembly);
  group.add(frontAssembly, rearAssembly, sideAssembly, roofAssembly);
  if (options.includeInteriorCabin !== false) {
    const interiorAssembly = buildW166Interior(chromeMat, brushedSilverMat, matteTrimMat);
    steeringWheelPivot = interiorAssembly.getObjectByName('w166-steering-wheel');
    if (steeringWheelPivot) {
      mergeSubtreeByMaterial(interiorAssembly, new Set([steeringWheelPivot]));
    }
    group.add(interiorAssembly);
  }

  // Flush CHIDIMA ML 350 4MATIC plates (Nigerian green-white-green flag badges) seated directly in pockets
  const plateTex = chidimaPlateTexture();
  const plateMat = new THREE.MeshStandardMaterial({ map: plateTex, roughness: 0.38, metalness: 0.05 });

  const frontPlateBacking = new THREE.Mesh(new THREE.BoxGeometry(0.464, 0.106, 0.012), pianoBlackMat);
  frontPlateBacking.position.set(0, 0.443, 2.288);
  const frontPlate = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.094, 0.012), plateMat);
  frontPlate.position.set(0, 0.443, 2.293);

  const rearPlateBacking = new THREE.Mesh(new THREE.BoxGeometry(0.422, 0.106, 0.008), pianoBlackMat);
  rearPlateBacking.position.set(0, 0.885, -1.911);
  const rearPlate = new THREE.Mesh(new THREE.BoxGeometry(0.412, 0.098, 0.008), plateMat);
  rearPlate.position.set(0, 0.885, -1.915);
  group.add(frontPlateBacking, frontPlate, rearPlateBacking, rearPlate);

  const loader = new GLTFLoader();
  const base = import.meta.env.BASE_URL;

  const hiddenRawNames = new Set([
    'Object_40', // small front hood cutout tab poking behind emblem seam
    'Object_141', // raw front plate bracket (replaced by CHIDIMA plate)
    'Object_241',
    'Object_245',
    'Object_247',
    'Object_254', // jagged lower-front bumper slats & protruding center prongs
    'Object_260',
    'Object_399',
    'Object_437',
    'Object_498',
    'Object_592', // duplicate inner front bumper shells z-fighting Object_1504
    'Object_606',
    'Object_614',
    'Object_741',
    'Object_743',
    'Object_764',
    'Object_768',
    'Object_796',
    'Object_902', // duplicate chrome/orange layers on windshield & side/rear windows
    'Object_908',
    'Object_914',
    'Object_920',
    'Object_926',
    'Object_932',
    'Object_938',
    'Object_944',
    'Object_999',
    'Object_1003',
    'Object_1130',
    'Object_1220', // deformed rear tailgate recess shelf below plate
    'Object_1228',
    'Object_1332', // protruding broken lower-front skirt / X-bars replaced by contoured W166 silver skid guard
    'Object_1336',
    'Object_1342',
    'Object_1346',
    'Object_1496',
    'Object_1498',
    'Object_1506',
    'Object_1528',
    'Object_1714', // duplicate rear bumper shell z-fighting Object_1512
    'Object_1737',
    'Object_1741', // diagonal orange legs slicing across front grille opening
    'Object_1745',
    'Object_1749',
    'Object_1775',
    'Object_1888', // duplicate orange paint planes covering cabin glass
    'Object_2035',
    'Object_2038',
    'Object_2041',
    'Object_2044',
    'Object_2047',
    'Object_2050',
    'Object_2053',
    'Object_2084', // duplicate inner body shells
    'Object_2092',
    'Object_2131', // deformed rear plate-well pocket
    'Object_2151',
    'Object_2345', // trailing GLB sub-part behind bumper
  ]);

  const interiorLeatherNames = new Set([
    'Object_634',
    'Object_636',
    'Object_1181',
    'Object_1183',
    'Object_1480',
    'Object_1596',
    'Object_1605',
    'Object_1609',
    'Object_1614',
    'Object_1631',
    'Object_1633',
    'Object_1635',
    'Object_1647',
    'Object_1649',
    'Object_1651',
    'Object_1657',
    'Object_1659',
    'Object_1950',
    'Object_1952',
    'Object_1954',
    'Object_2088',
  ]);

  const rearRubberTrimNames = new Set([
    'Object_284',
    'Object_354',
    'Object_425',
    'Object_582',
    'Object_987',
    'Object_991',
    'Object_1310',
    'Object_1316',
    'Object_1318',
    'Object_1322',
    'Object_1324',
    'Object_1326',
    'Object_1328',
    'Object_1510',
    'Object_1514',
    'Object_1516',
  ]);

  const tintedGlassPaneNames = new Set([
    'Object_900',
    'Object_906',
    'Object_912',
    'Object_918',
    'Object_924',
    'Object_930',
    'Object_936',
    'Object_942',
    'Object_1175',
  ]);

  const headBulbNames = new Set([
    'Object_302',
    'Object_324',
    'Object_326',
    'Object_328',
    'Object_342',
    'Object_344',
    'Object_346',
  ]);
  const headReflectorBowlNames = new Set([
    'Object_298',
    'Object_306',
    'Object_322',
    'Object_336',
    'Object_338',
    'Object_340',
    'Object_348',
  ]);
  const headShroudNames = new Set(['Object_318', 'Object_330']);

  const ready = new Promise<void>((resolve) => {
    const mount = (gltf: { scene: THREE.Group }, scale: number, isFallback: boolean) => {
      const root = gltf.scene;
      root.scale.setScalar(scale);
      if (!isFallback) {
        root.position.y = ML_BODY_LIFT;
      } else {
        usingFallback = true;
        wheelRoot.visible = false;
        linerRoot.visible = false;
        frontAssembly.visible = false;
        rearAssembly.visible = false;
        sideAssembly.visible = false;
        roofAssembly.visible = false;
        frontPlateBacking.visible = false;
        frontPlate.visible = false;
        rearPlateBacking.visible = false;
        rearPlate.visible = false;
      }

      const prebakedSlots: Record<string, THREE.Material> = {
        w166_mlBodyPaint: mlBodyPaint,
        w166_chromeMat: chromeMat,
        w166_pianoBlackMat: pianoBlackMat,
        w166_matteTrimMat: matteTrimMat,
        w166_rubberBlackMat: rubberBlackMat,
        w166_glassMat: glassMat,
        w166_interiorLeatherMat: interiorLeatherMat,
        w166_headGlassMat: headGlassMat,
        w166_headMat: headMat,
        w166_drlMat: drlMat,
        w166_tailOuterLensMat: tailOuterLensMat,
        w166_tailHousingMat: tailHousingMat,
        w166_brakeMat: brakeMat,
        w166_reverseLensMat: reverseLensMat,
        w166_amberLedMat: amberLedMat,
      };

      if (!isFallback && root.getObjectByName('w166-prebaked-marker')) {
        const frontBridge = frontAssembly.getObjectByName('w166-front-bumper-bridge');
        if (frontBridge) frontBridge.visible = false;
        mergeSubtreeByMaterial(frontAssembly);
        root.traverse((obj) => {
          const mesh = obj as THREE.Mesh;
          if (!mesh.isMesh) return;
          const srcMat = mesh.material as THREE.Material | undefined;
          const matKey = srcMat?.name ?? '';
          const bound = prebakedSlots[matKey];
          if (bound) mesh.material = bound;
          const isBody = matKey === 'w166_mlBodyPaint';
          const isGlass = matKey === 'w166_glassMat' || matKey === 'w166_headGlassMat' || matKey === 'w166_tailOuterLensMat';
          mesh.castShadow = !isGlass;
          mesh.receiveShadow = !isBody && !isGlass;
          if (mesh.name.includes('_ro2_')) mesh.renderOrder = 2;
        });
        group.add(root);
        resolve();
        return;
      }

      const mirrorCaps: THREE.Box3[] = [];
      const bodyMeshes: THREE.Mesh[] = [];
      root.updateMatrixWorld(true);

      root.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (!mesh.isMesh) return;
        mesh.castShadow = true;
        mesh.receiveShadow = true;

        if (!isFallback && hiddenRawNames.has(mesh.name)) {
          mesh.visible = false;
          return;
        }
        if (!isFallback && (mesh.name === 'Object_1703' || mesh.name === 'Object_1295' || mesh.name === 'Object_1705')) {
          mesh.material = mlBodyPaint;
          mesh.receiveShadow = false;
          bodyMeshes.push(mesh);
          return;
        }
        // Preserve corner continuity on rear bumper lower rubber trim while clearing wheel arches cleanly
        if (!isFallback && (mesh.name === 'Object_284' || mesh.name === 'Object_987')) {
          mesh.scale.x *= 0.98;
          mesh.material = rubberBlackMat;
          return;
        }
        if (!isFallback && rearRubberTrimNames.has(mesh.name)) {
          mesh.material = rubberBlackMat;
          return;
        }
        // Hide fragmented rear bumper step insert that slices through the continuous black rubber upper sill
        if (!isFallback && mesh.name === 'Object_1716') {
          mesh.visible = false;
          return;
        }

        const source = mesh.material as THREE.MeshStandardMaterial;
        const matName = source?.name ?? '';

        // Hide leftover emergency blue/red strobe caps from the raw Sketchfab GLB
        if (!isFallback && ['3043_24', '3043_25', '3043_5', '3043_6'].includes(matName)) {
          mesh.visible = false;
          return;
        }

        // Compute world bounds once so we can target exact W166 sub-parts cleanly
        const box = new THREE.Box3().setFromObject(mesh);
        const ctr = new THREE.Vector3();
        const size = new THREE.Vector3();
        box.getCenter(ctr);
        box.getSize(size);

        // Hide roof lightbar assembly sitting above the roof line (y > 1.62 between pillars)
        if (!isFallback && box.min.y > 1.62 && Math.abs(ctr.x) < 0.65 && ctr.z > -0.5 && ctr.z < 0.25) {
          mesh.visible = false;
          return;
        }

        // Paint small recessed hood-badge cutout flush with metallic body orange
        if (!isFallback && Math.abs(ctr.x) < 0.16 && ctr.y > 0.92 && ctr.y < 1.15 && ctr.z > 2.05 && size.x < 0.35) {
          mesh.material = mlBodyPaint;
          mesh.receiveShadow = false;
          bodyMeshes.push(mesh);
          return;
        }

        // Keep wide internal hood under-tray tucked cleanly below hood bridge
        if (!isFallback && mesh.name === 'Object_1526') {
          mesh.visible = false;
          return;
        }

        // True clear-smoked automotive cabin glass panes (keeping interior driver sightline open & glossy reflections outside)
        if (!isFallback && tintedGlassPaneNames.has(mesh.name)) {
          mesh.material = glassMat;
          mesh.renderOrder = 2;
          return;
        }

        // Interior seats, console, dash, door cards & rearview mirror in dark charcoal leather
        if (!isFallback && interiorLeatherNames.has(mesh.name)) {
          mesh.material = interiorLeatherMat;
          return;
        }

        // Clear outer headlamp glass shells (3043_17 & front outer lenses Object_316/334) so projectors & DRLs shine through
        if (
          !isFallback &&
          (matName === '3043_17' ||
            mesh.name === 'Object_292' ||
            mesh.name === 'Object_316' ||
            mesh.name === 'Object_334' ||
            matName === '3043_20')
        ) {
          mesh.material = headGlassMat;
          return;
        }
        // Headlight internal bezels & bowls (deep gloss black housing so chrome projector rings & DRL stand out cleanly)
        if (
          !isFallback &&
          (matName === '3043_18' ||
            mesh.name === 'Object_294' ||
            mesh.name === 'Object_514' ||
            headShroudNames.has(mesh.name) ||
            headReflectorBowlNames.has(mesh.name) ||
            (matName === '3043_2' && Math.abs(ctr.x) > 0.47 && ctr.y > 0.72 && ctr.z > 1.82 && box.max.z < 2.22))
        ) {
          mesh.material = pianoBlackMat;
          return;
        }
        if (!isFallback && headBulbNames.has(mesh.name)) {
          mesh.material = headMat;
          return;
        }

        // Front bumper pocket LED DRL strips
        if (!isFallback && (mesh.name === 'Object_596' || mesh.name === 'Object_610')) {
          mesh.material = drlMat;
          return;
        }

        // Rear taillight material separation: glossy translucent ruby outer shell + deep ruby housing + bright LED tubes
        if (!isFallback && matName === '3043_28') {
          mesh.material = tailOuterLensMat;
          return;
        }
        if (!isFallback && matName === '3043_13') {
          mesh.material = tailHousingMat;
          return;
        }
        if (!isFallback && ['3043_14', '3043_29', '3043_30'].includes(matName)) {
          mesh.material = brakeMat;
          return;
        }
        if (!isFallback && matName === '3043_12') {
          mesh.material = reverseLensMat;
          return;
        }

        // Native GLB front grille chrome louvers/surround & dark honeycomb + front/rear chrome trim bars & exhaust tips
        if (!isFallback && ['Object_530', 'Object_532', 'Object_1122', 'Object_1490'].includes(mesh.name)) {
          mesh.material = chromeMat;
          return;
        }
        if (!isFallback && ['Object_1124', 'Object_1492', 'Object_1747'].includes(mesh.name)) {
          mesh.material = matteTrimMat;
          return;
        }
        if (!isFallback && mesh.name === 'Object_2139') {
          mesh.material = chromeMat;
          return;
        }
        if (!isFallback && mesh.name === 'Object_608') {
          mesh.material = matteTrimMat;
          return;
        }
        if (!isFallback && ['Object_278', 'Object_411', 'Object_417', 'Object_692', 'Object_698', 'Object_716', 'Object_722'].includes(mesh.name)) {
          mesh.material = chromeMat;
          return;
        }
        // Hide overlapping garbled GLB tailgate text so crisp ML 350 / 4MATIC chrome badges render cleanly
        if (
          !isFallback &&
          ctr.z < -1.8 &&
          box.min.y > 1.07 &&
          box.max.y < 1.15 &&
          Math.abs(ctr.x) > 0.25 &&
          size.y < 0.06 &&
          size.x < 0.25
        ) {
          mesh.visible = false;
          return;
        }

        // Prevent internal radiator / engine-bay chrome meshes behind grille from flashing tan/silver
        if (
          !isFallback &&
          matName === '3043_2' &&
          ctr.z > 1.25 &&
          ctr.z < 2.29 &&
          Math.abs(ctr.x) < 0.56 &&
          box.min.y < 0.88
        ) {
          mesh.material = matteTrimMat;
          return;
        }

        if (!isFallback && source?.color) {
          const isOrangePanel = source.color.r > 0.7 && source.color.g < 0.45 && source.color.b < 0.25;
          if (isOrangePanel) {
            mesh.material = mlBodyPaint;
            mesh.receiveShadow = false;
            bodyMeshes.push(mesh);
            if (Math.abs(ctr.x) > 0.85 && ctr.y > 1.02 && ctr.y < 1.36 && size.x < 0.32 && size.y < 0.26) {
              mirrorCaps.push(box);
            }
          } else if (matName === '3043_2') {
            mesh.material = chromeMat;
          } else if (source.transparent || source.opacity < 0.9 || matName === '3043_23') {
            const isHeadlampGlass = Math.abs(ctr.x) > 0.46 && ctr.y < 0.94 && ctr.z > 1.74;
            mesh.material = isHeadlampGlass ? headGlassMat : glassMat;
          } else if (matName === '3043_0' || matName === '3043_1' || matName === '3043_7' || matName === '3043_8') {
            mesh.material = matteTrimMat;
          } else if (matName === '3043_21' || matName === '3043_22') {
            mesh.material = pianoBlackMat;
          }
        }
      });

      // Tucked rear-door inner patches sealing missing raw GLB triangle gap, plus amber LED turn-signal bar on mirrors
      if (!isFallback) {
        const frontBridge = frontAssembly.getObjectByName('w166-front-bumper-bridge') as THREE.Mesh | undefined;
        if (frontBridge) bodyMeshes.push(frontBridge);
        for (const side of [-1, 1]) {
          const patchGeo = new THREE.PlaneGeometry(0.18, 0.13, 6, 4);
          patchGeo.rotateY(side > 0 ? Math.PI / 2 : -Math.PI / 2);
          const pPos = patchGeo.attributes.position;
          for (let i = 0; i < pPos.count; i++) {
            const y = pPos.getY(i);
            const zLocal = pPos.getZ(i);
            const curveX = 0.838 + 0.002 * (1 - (y / 0.065) * (y / 0.065)) - 0.002 * Math.pow(zLocal / 0.09, 2);
            pPos.setXYZ(i, side * curveX, 0.775 + y, -0.58 + zLocal);
          }
          const doorPatch = new THREE.Mesh(patchGeo, mlBodyPaint);
          doorPatch.receiveShadow = false;
          group.add(doorPatch);
          bodyMeshes.push(doorPatch);
        }
        smoothAllBodyNormalsInWorldSpace(bodyMeshes);
        const mountedMirrorSides = new Set<number>();
        for (const box of mirrorCaps) {
          const ctr = new THREE.Vector3();
          box.getCenter(ctr);
          const side = Math.sign(ctr.x) || 1;
          if (mountedMirrorSides.has(side)) continue;
          mountedMirrorSides.add(side);
          const strip = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.014, 0.018), amberLedMat);
          strip.position.set(ctr.x, ctr.y, box.max.z - 0.008);
          strip.rotation.y = side * -0.25;
          group.add(strip);
        }
      }

      if (isFallback) {
        root.traverse((obj) => {
          const pivot = obj.name.startsWith('wheel-') && !obj.parent?.name.startsWith('wheel-');
          if (pivot) kenneyWheels.push({ pivot: obj, spin: obj, steer: obj.name.startsWith('wheel-front') });
          const mesh = obj as THREE.Mesh;
          if (mesh.isMesh) {
            const src = mesh.material as THREE.MeshStandardMaterial;
            if (src?.map && !`${mesh.name} ${mesh.parent?.name ?? ''}`.includes('wheel')) {
              src.map.colorSpace = THREE.SRGBColorSpace;
              kenneyPaint.map = src.map;
              mesh.material = kenneyPaint;
            }
          }
        });
      }

      // Same look, far fewer draw calls: fold the GLB's ~900 static nodes into one mesh per material.
      if (!isFallback) mergeSubtreeByMaterial(root);
      group.add(root);
      resolve();
    };

    loader.load(
      `${base}${CAR_MODEL_URL}`,
      (gltf) => mount(gltf, 1, false),
      undefined,
      () => loader.load(`${base}${CAR_FALLBACK_URL}`, (gltf) => mount(gltf, 1.68, true)),
    );
  });

  return {
    group,
    wheels,
    kenneyWheels,
    headMat,
    drlMat,
    brakeMat,
    beams,
    mlBodyPaint,
    kenneyPaint,
    isFallbackActive: () => usingFallback,
    ready,
    setSteer: (steer) => {
      const angle = -steer * 0.44;
      const active = usingFallback ? kenneyWheels : wheels;
      for (const w of active) {
        if (w.steer) w.pivot.rotation.y = angle;
      }
      if (steeringWheelPivot) steeringWheelPivot.rotation.z = -steer * 1.4;
    },
    setRoll: (speed, dt) => {
      const spin = (speed * dt) / WHEEL_RADIUS;
      const active = usingFallback ? kenneyWheels : wheels;
      for (const w of active) {
        w.spin.rotation.x += spin;
      }
    },
    setLamps: (headOn, braking) => {
      headMat.emissiveIntensity = headOn ? 2.6 : 1.1;
      drlMat.emissiveIntensity = headOn ? 2.2 : 1.35;
      brakeMat.emissiveIntensity = braking ? 2.8 : headOn ? 1.55 : 0.9;
      for (const b of beams) {
        b.visible = headOn;
        (b.material as THREE.MeshBasicMaterial).opacity = headOn ? 0.14 : 0;
      }
    },
  };
}

/** Isolated Phase-3 preview studio entry preserved intact for `?preview_ml=1`. */
export function createChidimaW166Preview(): W166PreviewRig {
  return buildW166Core();
}

function buildSilverFiveSpokeWheels(
  wheelRoot: THREE.Group,
  linerRoot: THREE.Group,
  chromeMat: THREE.Material,
  silverMat: THREE.Material,
  darkMat: THREE.Material,
): PreviewWheelAssembly[] {
  const assemblies: PreviewWheelAssembly[] = [];
  const treadMap = tyreTreadTexture();

  const rubberMat = new THREE.MeshStandardMaterial({
    color: 0x181a1d,
    map: treadMap,
    bumpMap: treadMap,
    bumpScale: 0.014,
    roughness: 0.82,
    metalness: 0.04,
  });

  const innerBarrelMat = new THREE.MeshStandardMaterial({
    color: 0x3b4048,
    roughness: 0.36,
    metalness: 0.72,
  });

  const rotorMat = new THREE.MeshStandardMaterial({
    color: 0x9aa3ae,
    roughness: 0.3,
    metalness: 0.86,
  });

  const caliperMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    roughness: 0.38,
    metalness: 0.65,
  });

  const halfW = 0.132;
  const rOuter = WHEEL_RADIUS;
  const rRim = 0.252;
  const profile = [
    new THREE.Vector2(rRim, -halfW * 0.86),
    new THREE.Vector2(rRim + 0.022, -halfW * 0.96),
    new THREE.Vector2(rOuter - 0.052, -halfW),
    new THREE.Vector2(rOuter - 0.012, -halfW * 0.9),
    new THREE.Vector2(rOuter, -halfW * 0.66),
    new THREE.Vector2(rOuter + 0.002, 0),
    new THREE.Vector2(rOuter, halfW * 0.66),
    new THREE.Vector2(rOuter - 0.012, halfW * 0.9),
    new THREE.Vector2(rOuter - 0.052, halfW),
    new THREE.Vector2(rRim + 0.022, halfW * 0.96),
    new THREE.Vector2(rRim, halfW * 0.86),
  ];
  const tyreGeo = new THREE.LatheGeometry(profile, 40);
  tyreGeo.rotateZ(-Math.PI / 2);

  const barrelGeo = new THREE.CylinderGeometry(rRim - 0.008, rRim - 0.008, halfW * 1.66, 36, 1, true);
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

    const rotor = new THREE.Mesh(new THREE.CylinderGeometry(0.178, 0.178, 0.024, 28), rotorMat);
    rotor.rotation.z = Math.PI / 2;
    rotor.position.x = spec.side * 0.024;
    const caliper = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.115, 0.078), caliperMat);
    caliper.position.set(spec.side * 0.028, 0.055, spec.z > 0 ? -0.118 : 0.118);
    pivot.add(rotor, caliper);

    const spin = new THREE.Group();
    spin.name = `${spec.name}-spin`;

    const tyre = new THREE.Mesh(tyreGeo, rubberMat);
    tyre.castShadow = true;
    tyre.receiveShadow = true;
    spin.add(tyre);

    const barrel = new THREE.Mesh(barrelGeo, innerBarrelMat);
    spin.add(barrel);

    const outerX = spec.side * (halfW * 0.84);
    const rimLip = new THREE.Mesh(new THREE.TorusGeometry(rRim - 0.004, 0.012, 12, 40), chromeMat);
    rimLip.rotation.y = Math.PI / 2;
    rimLip.position.x = outerX;
    spin.add(rimLip);

    // Sculpted 5-spoke bright machined silver ML 350 alloy wheel
    const spokeLen = rRim - 0.052;
    const spokeMidR = 0.052 + spokeLen * 0.5;
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const spokeGroup = new THREE.Group();
      spokeGroup.rotation.x = -a;

      const primarySpoke = new THREE.Mesh(new THREE.BoxGeometry(0.022, spokeLen, 0.044), silverMat);
      primarySpoke.position.set(spec.side * (halfW * 0.72), spokeMidR, 0);
      primarySpoke.rotation.z = spec.side * -0.06;
      primarySpoke.castShadow = true;

      const splitAccent = new THREE.Mesh(new THREE.BoxGeometry(0.012, spokeLen * 0.94, 0.018), chromeMat);
      splitAccent.position.set(spec.side * (halfW * 0.745), spokeMidR, 0);
      splitAccent.rotation.z = spec.side * -0.06;
      spokeGroup.add(primarySpoke, splitAccent);
      spin.add(spokeGroup);

      const lugAngle = a + Math.PI / 5;
      const lug = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.016, 8), chromeMat);
      lug.rotation.z = Math.PI / 2;
      lug.position.set(spec.side * (halfW * 0.7), Math.sin(lugAngle) * 0.036, Math.cos(lugAngle) * 0.036);
      spin.add(lug);
    }

    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.062, 0.028, 28), silverMat);
    hub.rotation.z = Math.PI / 2;
    hub.position.x = spec.side * (halfW * 0.68);
    const centerCap = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.014, 24), darkMat);
    centerCap.rotation.z = Math.PI / 2;
    centerCap.position.x = spec.side * (halfW * 0.76);
    const starCap = buildThreePointStar(0.021, 0.005, chromeMat);
    starCap.rotation.y = spec.side * (Math.PI / 2);
    starCap.position.x = spec.side * (halfW * 0.82);
    spin.add(hub, centerCap, starCap);

    pivot.add(spin);
    wheelRoot.add(pivot);
    assemblies.push({ pivot, spin, steer: spec.steer });

    const archDrum = new THREE.Mesh(
      new THREE.CylinderGeometry(0.405, 0.405, 0.28, 24, 1, false, -Math.PI * 0.08, Math.PI * 1.16),
      darkMat,
    );
    archDrum.rotation.z = Math.PI / 2;
    archDrum.rotation.x = -Math.PI / 2;
    archDrum.position.set(spec.side * 0.74, WHEEL_RADIUS + 0.01, spec.z);
    const innerBack = new THREE.Mesh(new THREE.CircleGeometry(0.405, 24), darkMat);
    innerBack.rotation.y = spec.side * (Math.PI / 2);
    innerBack.position.set(spec.side * 0.61, WHEEL_RADIUS + 0.01, spec.z);
    linerRoot.add(archDrum, innerBack);
  }

  return assemblies;
}

function buildThreePointStar(radius: number, depth: number, mat: THREE.Material): THREE.Group {
  const star = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(radius, radius * 0.095, 10, 32), mat);
  star.add(ring);
  for (let i = 0; i < 3; i++) {
    const arm = new THREE.Mesh(new THREE.ConeGeometry(radius * 0.16, radius * 0.94, 4), mat);
    const angle = (i * Math.PI * 2) / 3;
    arm.position.set(-Math.sin(angle) * (radius * 0.45), Math.cos(angle) * (radius * 0.45), depth * 0.25);
    arm.rotation.z = angle;
    arm.scale.set(1.0, 1.0, 0.45);
    star.add(arm);
  }
  const hub = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.12, 10, 8), mat);
  hub.position.z = depth * 0.35;
  star.add(hub);
  return star;
}

function badgePlateTexture(label: string, align: 'left' | 'right'): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 52;
  const g = c.getContext('2d')!;
  g.clearRect(0, 0, c.width, c.height);
  g.font = 'bold 28px "Segoe UI", sans-serif';
  g.textAlign = align;
  g.textBaseline = 'middle';
  g.fillStyle = '#0f172a';
  g.fillText(label, align === 'left' ? 8 : c.width - 8, 28);
  g.fillStyle = '#f1f5f9';
  g.fillText(label, align === 'left' ? 7 : c.width - 9, 26);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildHoodCenterBridge(bodyPaint: THREE.Material): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(0.4, 0.79, 14, 18);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const v = pos.getY(i) / 0.79 + 0.5; // 0 (back @ z=1.40)..1 (front @ z=2.19)
    const z = 1.4 + v * (2.19 - 1.4);
    // Smooth convex crown across entire center-hood opening down cleanly under hood badge
    const yCenter = 1.142 - v * (1.142 - 0.946) + Math.sin(v * Math.PI) * 0.028;
    const edgeDrop = Math.pow(Math.abs(x) / 0.2, 2) * 0.008;
    const y = yCenter - edgeDrop;
    pos.setXYZ(i, x, y, z);
  }
  const cleanGeo = smoothPaintGeometry(geo);
  geo.dispose();
  const patch = new THREE.Mesh(cleanGeo, bodyPaint);
  patch.castShadow = false;
  patch.receiveShadow = false;
  return patch;
}

function buildCurvedBumperBridge(bodyPaint: THREE.Material): THREE.Mesh {
  const geo = new THREE.BoxGeometry(0.6, 0.068, 0.028, 20, 3, 1);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const ax = Math.min(1, Math.abs(x) / 0.3);
    const y = pos.getY(i) * (1 - 0.22 * ax * ax);
    const z = pos.getZ(i) - 0.22 * x * x;
    pos.setXYZ(i, x, y, z);
  }
  const cleanGeo = smoothPaintGeometry(geo);
  geo.dispose();
  const bridge = new THREE.Mesh(cleanGeo, bodyPaint);
  bridge.name = 'w166-front-bumper-bridge';
  bridge.position.set(0, 0.642, 2.306);
  bridge.rotation.x = -0.14;
  bridge.castShadow = false;
  bridge.receiveShadow = false;
  return bridge;
}

function honeycombGrilleTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const g = c.getContext('2d')!;
  g.fillStyle = '#181c22';
  g.fillRect(0, 0, 256, 128);
  g.fillStyle = '#0d1014';
  for (let row = 0; row < 16; row++) {
    const y = row * 8 + 2;
    const xOff = (row % 2) * 8;
    for (let x = -8; x < 264; x += 16) {
      g.fillRect(x + xOff, y, 10, 4);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildFrontW166Details(
  bodyPaint: THREE.Material,
  doubleSidePaint: THREE.Material,
  chromeMat: THREE.Material,
  silverMat: THREE.Material,
  pianoBlack: THREE.Material,
  matteBlack: THREE.Material,
  headMat: THREE.Material,
  drlMat: THREE.Material,
): THREE.Group {
  const g = new THREE.Group();
  g.name = 'w166-front-facelift';

  // Deep recessed radiator matte seal strictly behind native GLB grille & lower air-dam honeycomb
  const upperRadiatorSeal = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.22, 0.025), matteBlack);
  upperRadiatorSeal.position.set(0, 0.77, 2.135);
  const lowerRadiatorSeal = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.24, 0.025), matteBlack);
  lowerRadiatorSeal.position.set(0, 0.47, 1.98);

  // Subtle textured contoured lower grille honeycomb recessed cleanly behind cheeks & front plate
  const grilleMeshGeo = new THREE.PlaneGeometry(0.6, 0.24, 14, 4);
  const gmPos = grilleMeshGeo.attributes.position;
  for (let i = 0; i < gmPos.count; i++) {
    const x = gmPos.getX(i);
    gmPos.setZ(i, -0.22 * x * x);
  }
  grilleMeshGeo.computeVertexNormals();
  const grilleMeshMat = new THREE.MeshStandardMaterial({
    map: honeycombGrilleTexture(),
    roughness: 0.72,
    metalness: 0.14,
  });
  const lowerIntakeMesh = new THREE.Mesh(grilleMeshGeo, grilleMeshMat);
  lowerIntakeMesh.position.set(0, 0.485, 2.266);
  g.add(lowerIntakeMesh);

  // Smooth contoured brushed-silver W166 front lower skid plate & chin apron (replaces choppy raw lower slats)
  const skidArchGeo = new THREE.BoxGeometry(1.06, 0.088, 0.056, 28, 4, 2);
  const sPos = skidArchGeo.attributes.position;
  for (let i = 0; i < sPos.count; i++) {
    const x = sPos.getX(i);
    const y = sPos.getY(i);
    const z = sPos.getZ(i);
    const ax = Math.min(1, Math.abs(x) / 0.53);
    // Arch subtly higher in the outer shoulders (W166 trapezoidal skid guard silhouette) and curve into cheeks
    const wingRaise = Math.pow(ax, 2.4) * 0.042;
    const chinTaper = y > 0 ? 1 - 0.14 * Math.pow(ax, 2) : 1;
    sPos.setXYZ(i, x, y * chinTaper + wingRaise, z - 0.44 * x * x);
  }
  const cleanSkidGeo = smoothPaintGeometry(skidArchGeo);
  skidArchGeo.dispose();
  const lowerSkidLip = new THREE.Mesh(cleanSkidGeo, silverMat);
  lowerSkidLip.position.set(0, 0.308, 2.256);
  lowerSkidLip.rotation.x = 0.18;

  // Center brushed-silver chin recess dark slot (authentic W166 skid-plate intake detail)
  const skidSlotGeo = new THREE.BoxGeometry(0.56, 0.024, 0.016, 14, 1, 1);
  const ssPos = skidSlotGeo.attributes.position;
  for (let i = 0; i < ssPos.count; i++) {
    const x = ssPos.getX(i);
    ssPos.setZ(i, ssPos.getZ(i) - 0.44 * x * x);
  }
  skidSlotGeo.computeVertexNormals();
  const lowerSkidSlot = new THREE.Mesh(skidSlotGeo, matteBlack);
  lowerSkidSlot.position.set(0, 0.298, 2.282);
  lowerSkidSlot.rotation.x = 0.18;
  g.add(lowerSkidLip, lowerSkidSlot);

  // Inner connecting chrome bar segments seated cleanly inside the native GLB slats right behind the center star
  for (const yBar of [0.785, 0.742]) {
    const innerConnect = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.016, 0.018), chromeMat);
    innerConnect.position.set(0, yBar, 2.27);
    g.add(innerConnect);
  }

  // Smoothly curved orange bumper bridge connecting left & right cheeks seamlessly below grille
  const bumperBridge = buildCurvedBumperBridge(bodyPaint);

  // Flush Mercedes Three-Pointed-Star emblem centered natively inside the GLB grille opening
  const starHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.094, 0.094, 0.022, 28), pianoBlack);
  starHousing.rotation.x = Math.PI / 2 - 0.14;
  starHousing.position.set(0, 0.794, 2.274);
  const grilleStar = buildThreePointStar(0.09, 0.014, chromeMat);
  grilleStar.position.set(0, 0.794, 2.288);
  grilleStar.rotation.x = -0.14;

  // Seamless curved hood center bridge sealing the raw GLB center-hood cutout
  const hoodBridge = buildHoodCenterBridge(doubleSidePaint);

  // Flush body-colored hood emblem mount + round laurel crest covering raw GLB socket seam cleanly
  const hoodMount = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.046, 0.014, 22), bodyPaint);
  hoodMount.rotation.x = 0.18;
  hoodMount.position.set(0, 0.944, 2.193);
  const hoodBadge = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.016, 20), chromeMat);
  hoodBadge.rotation.x = 0.18;
  hoodBadge.position.set(0, 0.946, 2.194);
  g.add(upperRadiatorSeal, lowerRadiatorSeal, bumperBridge, starHousing, grilleStar, hoodBridge, hoodMount, hoodBadge);

  // Swept-back projector optics & LED C-bar DRL seated forward of dark bowl and just behind outer clear glass
  for (const side of [-1, 1]) {
    const outerRing = new THREE.Mesh(new THREE.TorusGeometry(0.034, 0.005, 10, 20), chromeMat);
    outerRing.position.set(side * 0.676, 0.835, 2.068);
    outerRing.rotation.y = side * -0.44;
    const outerProj = new THREE.Mesh(new THREE.SphereGeometry(0.03, 16, 12), headMat);
    outerProj.scale.set(1.0, 0.92, 0.52);
    outerProj.position.set(side * 0.676, 0.835, 2.065);
    outerProj.rotation.y = side * -0.44;

    const innerRing = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.0045, 8, 16), chromeMat);
    innerRing.position.set(side * 0.576, 0.819, 2.108);
    innerRing.rotation.y = side * -0.32;
    const innerProj = new THREE.Mesh(new THREE.SphereGeometry(0.025, 14, 10), headMat);
    innerProj.scale.set(1.0, 0.92, 0.5);
    innerProj.position.set(side * 0.576, 0.819, 2.105);
    innerProj.rotation.y = side * -0.32;

    // Curved W166 lower/outer fiber-optic LED eyebrow inside housing (forward of dark reflector surface)
    const drlCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.506, 0.77, 2.182),
      new THREE.Vector3(side * 0.582, 0.754, 2.138),
      new THREE.Vector3(side * 0.695, 0.782, 2.036),
      new THREE.Vector3(side * 0.752, 0.844, 1.932),
    ]);
    const drlTube = new THREE.Mesh(new THREE.TubeGeometry(drlCurve, 20, 0.0075, 8, false), drlMat);

    // Flush dark fog-pocket backing & horizontal white LED DRL strip inside each W166 corner pocket
    const pocketBack = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.17, 0.016), matteBlack);
    pocketBack.position.set(side * 0.635, 0.49, 2.125);
    pocketBack.rotation.y = side * -0.32;

    const bumperDrl = new THREE.Mesh(new THREE.BoxGeometry(0.136, 0.018, 0.018), drlMat);
    bumperDrl.position.set(side * 0.642, 0.572, 2.176);
    bumperDrl.rotation.y = side * -0.28;

    g.add(outerRing, outerProj, innerRing, innerProj, drlTube, pocketBack, bumperDrl);
  }

  return g;
}

function buildRearW166Details(
  bodyPaint: THREE.Material,
  chromeMat: THREE.Material,
  brakeMat: THREE.Material,
  matteBlack: THREE.Material,
): THREE.Group {
  const g = new THREE.Group();
  g.name = 'w166-rear-facelift';

  // Outward (-Z) facing continuous tailgate center skin with subtle plate recess pocket (y=0.692..1.124)
  const recessHeight = 0.432;
  const recessGeo = new THREE.PlaneGeometry(0.62, recessHeight, 18, 12);
  recessGeo.rotateY(Math.PI);
  const rPos = recessGeo.attributes.position;
  for (let i = 0; i < rPos.count; i++) {
    const x = rPos.getX(i);
    const v = rPos.getY(i) / recessHeight + 0.5;
    const y = 0.692 + v * recessHeight;
    // Slight inward recess around plate center (y=0.77..1.00) while tucking edges behind Object_2135 cheeks
    const plateWell = Math.abs(x) < 0.24 && y > 0.76 && y < 1.01 ? 0.008 : 0;
    const zCrown = -1.915 - Math.sin(v * Math.PI) * 0.004 + plateWell;
    const edgeTuck = Math.abs(x) > 0.225 ? Math.pow((Math.abs(x) - 0.225) / 0.085, 2) * 0.02 : 0;
    rPos.setXYZ(i, x, y, zCrown + edgeTuck);
  }
  const cleanRecess = new THREE.Mesh(smoothPaintGeometry(recessGeo), bodyPaint);
  recessGeo.dispose();
  cleanRecess.castShadow = false;
  cleanRecess.receiveShadow = false;

  // Continuous chrome tailgate garnish handle bar connecting left/right Object_2139 ends cleanly above rear plate
  const garnishGeo = new THREE.BoxGeometry(0.7, 0.016, 0.018, 12, 1, 1);
  const gPos = garnishGeo.attributes.position;
  for (let i = 0; i < gPos.count; i++) {
    const x = gPos.getX(i);
    gPos.setZ(i, gPos.getZ(i) + 0.14 * x * x);
  }
  garnishGeo.computeVertexNormals();
  const rearChromeGarnish = new THREE.Mesh(garnishGeo, chromeMat);
  rearChromeGarnish.position.set(0, 1.016, -1.918);

  // Continuous black rubber upper rear bumper load sill spanning seamlessly across the tailgate-bumper step
  const bumperSillGeo = new THREE.BoxGeometry(1.06, 0.026, 0.046, 20, 1, 1);
  const sillPos = bumperSillGeo.attributes.position;
  for (let i = 0; i < sillPos.count; i++) {
    const x = sillPos.getX(i);
    sillPos.setZ(i, sillPos.getZ(i) + 0.24 * x * x);
  }
  bumperSillGeo.computeVertexNormals();
  const rearBumperSill = new THREE.Mesh(bumperSillGeo, matteBlack);
  rearBumperSill.position.set(0, 0.668, -2.015);

  // Continuous contoured black rubber lower rear diffuser skirt wrapping smoothly around corners & framing exhausts
  const diffuserSkirtGeo = new THREE.BoxGeometry(1.56, 0.056, 0.048, 28, 2, 1);
  const dfPos = diffuserSkirtGeo.attributes.position;
  for (let i = 0; i < dfPos.count; i++) {
    const x = dfPos.getX(i);
    dfPos.setZ(i, dfPos.getZ(i) + 0.36 * x * x);
  }
  diffuserSkirtGeo.computeVertexNormals();
  const lowerRearDiffuserTrim = new THREE.Mesh(diffuserSkirtGeo, matteBlack);
  lowerRearDiffuserTrim.position.set(0, 0.375, -2.012);

  // Curved orange bumper center fill sealing the rear hitch pocket cleanly up to the sill
  const rearCenterGeo = new THREE.BoxGeometry(0.5, 0.175, 0.034, 12, 2, 1);
  const bPos = rearCenterGeo.attributes.position;
  for (let i = 0; i < bPos.count; i++) {
    const x = bPos.getX(i);
    bPos.setZ(i, bPos.getZ(i) + 0.32 * x * x);
  }
  const rearBumperCenter = new THREE.Mesh(smoothPaintGeometry(rearCenterGeo), bodyPaint);
  rearCenterGeo.dispose();
  rearBumperCenter.position.set(0, 0.59, -1.968);
  rearBumperCenter.rotation.x = 0.09;
  rearBumperCenter.receiveShadow = false;

  const rearStar = buildThreePointStar(0.048, 0.01, chromeMat);
  rearStar.position.set(0, 1.088, -1.924);
  rearStar.rotation.y = Math.PI;
  rearStar.rotation.x = 0.06;
  g.add(cleanRecess, rearChromeGarnish, rearBumperSill, lowerRearDiffuserTrim, rearBumperCenter, rearStar);

  // Crisp ML 350 (screen-left = +X) & 4MATIC (screen-right = -X) chrome tailgate badges
  const mlBadge = new THREE.Mesh(
    new THREE.PlaneGeometry(0.18, 0.036),
    new THREE.MeshBasicMaterial({ map: badgePlateTexture('ML 350', 'left'), transparent: true }),
  );
  mlBadge.position.set(0.44, 1.105, -1.874);
  mlBadge.rotation.y = Math.PI;
  mlBadge.rotation.x = 0.14;

  const awdBadge = new THREE.Mesh(
    new THREE.PlaneGeometry(0.19, 0.036),
    new THREE.MeshBasicMaterial({ map: badgePlateTexture('4MATIC', 'right'), transparent: true }),
  );
  awdBadge.position.set(-0.44, 1.105, -1.874);
  awdBadge.rotation.y = Math.PI;
  awdBadge.rotation.x = 0.14;
  g.add(mlBadge, awdBadge);

  // Twin curved horizontal W166 LED fiber-optic light bars spanning cleanly across tailgate & quarter lenses
  for (const side of [-1, 1]) {
    for (const [yIn, yOut] of [
      [0.992, 1.006],
      [0.938, 0.948],
    ] as const) {
      const barCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.425, yIn, -1.884),
        new THREE.Vector3(side * 0.595, (yIn + yOut) * 0.5, -1.862),
        new THREE.Vector3(side * 0.765, yOut, -1.735),
      ]);
      const ledBar = new THREE.Mesh(new THREE.TubeGeometry(barCurve, 18, 0.007, 8, false), brakeMat);
      g.add(ledBar);
    }
  }

  return g;
}

function buildSideW166Details(silverMat: THREE.Material, darkMat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  g.name = 'w166-side-running-boards';

  // Brushed aluminum ML 350 side running boards tucked cleanly between wheel arches
  for (const side of [-1, 1]) {
    const board = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.032, 1.56), silverMat);
    board.position.set(side * 0.88, 0.245, 0.19);
    board.castShadow = true;
    board.receiveShadow = true;
    g.add(board);

    for (let i = -5; i <= 5; i++) {
      const stud = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.008, 0.055), darkMat);
      stud.position.set(side * 0.898, 0.263, 0.19 + i * 0.128);
      g.add(stud);
    }
  }
  return g;
}

function buildRoofBoxW166(
  bodyPaint: THREE.Material,
  silverMat: THREE.Material,
  pianoBlack: THREE.Material,
  chromeMat: THREE.Material,
  matteBlack: THREE.Material,
): THREE.Group {
  const g = new THREE.Group();
  g.name = 'w166-roof-cargo-box';

  const glassRoof = new THREE.MeshPhysicalMaterial({
    color: 0x101720,
    roughness: 0.06,
    metalness: 0.25,
    clearcoat: 1.0,
  });

  const sunroofGlass = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.018, 0.48), glassRoof);
  sunroofGlass.position.set(0, 1.616, 0.1);
  g.add(sunroofGlass);

  // Reference brushed silver roof rails anchored low & flush into roof channels via 6 mounting feet
  for (const sx of [-0.5, 0.5]) {
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 1.54, 12), silverMat);
    rail.rotation.x = Math.PI / 2;
    rail.position.set(sx, 1.622, -0.32);
    g.add(rail);
    for (const sz of [-1.04, -0.32, 0.4]) {
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.058, 0.088), pianoBlack);
      foot.position.set(sx, 1.592, sz);
      g.add(foot);
    }
  }

  // Dark anodized crossbars tucked cleanly under cargo box (eliminates stray floating silver bar in Direct Rear)
  for (const sz of [-0.6, 0.12]) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.024, 0.048), matteBlack);
    bar.position.set(0, 1.636, sz);
    g.add(bar);
    for (const sx of [-0.48, 0.48]) {
      const clamp = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.034, 0.068), pianoBlack);
      clamp.position.set(sx, 1.632, sz);
      g.add(clamp);
    }
  }

  // Sleek gloss-black aerodynamic rooftop cargo box centered at x=0 with snug contoured orange straps
  const boxLower = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.86, 12, 20), pianoBlack);
  boxLower.rotation.x = Math.PI / 2;
  boxLower.scale.set(1.42, 0.92, 0.46);
  boxLower.position.set(0, 1.744, -0.24);
  boxLower.castShadow = true;
  g.add(boxLower);

  const boxLid = new THREE.Mesh(new THREE.CapsuleGeometry(0.228, 0.82, 12, 20), pianoBlack);
  boxLid.rotation.x = Math.PI / 2;
  boxLid.scale.set(1.38, 0.88, 0.38);
  boxLid.position.set(0, 1.782, -0.24);
  boxLid.castShadow = true;
  g.add(boxLid);

  // Contoured capsule strap bands hugging the cargo box curvature without protruding corners
  for (const sz of [-0.52, 0.04]) {
    const strapShell = new THREE.Mesh(new THREE.CapsuleGeometry(0.234, 0.038, 10, 20), bodyPaint);
    strapShell.rotation.x = Math.PI / 2;
    strapShell.scale.set(1.41, 1.0, 0.42);
    strapShell.position.set(0, 1.768, sz);
    const sideClipL = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.03, 0.048), chromeMat);
    sideClipL.position.set(-0.33, 1.746, sz);
    const sideClipR = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.03, 0.048), chromeMat);
    sideClipR.position.set(0.33, 1.746, sz);
    g.add(strapShell, sideClipL, sideClipR);
  }

  return g;
}

function buildW166Interior(
  chromeMat: THREE.Material,
  silverMat: THREE.Material,
  darkMat: THREE.Material,
): THREE.Group {
  const g = new THREE.Group();
  g.name = 'w166-interior-cockpit';

  const leatherMat = new THREE.MeshStandardMaterial({ color: 0x17191e, roughness: 0.72, metalness: 0.06 });
  const woodMat = new THREE.MeshPhysicalMaterial({ color: 0x452512, roughness: 0.24, clearcoat: 0.7 });

  const dashUpper = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.14, 0.42), leatherMat);
  dashUpper.position.set(0, 1.09, 0.76);
  const dashTrim = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.048, 0.04), woodMat);
  dashTrim.position.set(0, 1.045, 0.56);
  const dashSilverLine = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.016, 0.044), silverMat);
  dashSilverLine.position.set(0, 1.02, 0.558);
  g.add(dashUpper, dashTrim, dashSilverLine);

  // Backlit Dual-Tube Silver Gauge Cluster directly behind LHD steering wheel (x = +0.36 = car left)
  const clusterBinnacle = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.112, 0.12), darkMat);
  clusterBinnacle.position.set(0.36, 1.164, 0.65);
  const gaugeTex = gaugeClusterTexture();
  const gaugePlane = new THREE.Mesh(
    new THREE.PlaneGeometry(0.3, 0.1),
    new THREE.MeshBasicMaterial({ map: gaugeTex }),
  );
  gaugePlane.position.set(0.36, 1.164, 0.586);
  gaugePlane.rotation.y = Math.PI;
  g.add(clusterBinnacle, gaugePlane);

  for (const gx of [0.285, 0.435]) {
    const tube = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.005, 8, 20), chromeMat);
    tube.position.set(gx, 1.164, 0.582);
    g.add(tube);
  }

  // Illuminated Central W166 COMAND Navigation Screen
  const screenFrame = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.145, 0.03), darkMat);
  screenFrame.position.set(0, 1.15, 0.64);
  const navTex = comandScreenTexture();
  const navScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.24, 0.122),
    new THREE.MeshBasicMaterial({ map: navTex }),
  );
  navScreen.position.set(0, 1.15, 0.623);
  navScreen.rotation.y = Math.PI;
  g.add(screenFrame, navScreen);

  const consoleBase = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.36, 0.85), leatherMat);
  consoleBase.position.set(0, 0.78, 0.25);
  const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.028, 0.025, 16), chromeMat);
  dial.position.set(0, 0.968, 0.34);
  g.add(consoleBase, dial);

  // LHD W166 4-Spoke Steering Wheel with chrome accent & center star emblem
  const wheelPivot = new THREE.Group();
  wheelPivot.name = 'w166-steering-wheel';
  wheelPivot.position.set(0.36, 1.075, 0.44);
  wheelPivot.rotation.x = -0.34;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.018, 12, 28), leatherMat);
  const wheelHub = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.062, 0.045, 20), leatherMat);
  wheelHub.rotation.x = Math.PI / 2;
  const wheelStar = buildThreePointStar(0.028, 0.006, chromeMat);
  wheelStar.position.z = -0.025;
  wheelStar.rotation.y = Math.PI;
  wheelPivot.add(rim, wheelHub, wheelStar);
  for (const ang of [-0.35, 0.35, Math.PI - 0.35, Math.PI + 0.35]) {
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.024, 0.018), silverMat);
    spoke.position.set(Math.cos(ang) * 0.095, Math.sin(ang) * 0.095, -0.004);
    spoke.rotation.z = ang;
    wheelPivot.add(spoke);
  }
  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.04, 0.22, 12), darkMat);
  col.rotation.x = Math.PI / 2;
  col.position.z = 0.11;
  wheelPivot.add(col);
  g.add(wheelPivot);

  // Bolstered front seats inside cabin (slightly reclined so crew headroom & bows stay unobstructed)
  for (const sx of [-0.36, 0.36]) {
    const seatBack = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.56, 0.12), leatherMat);
    seatBack.position.set(sx, 1.09, -0.16);
    seatBack.rotation.x = -0.18;
    const headrest = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.15, 0.1), leatherMat);
    headrest.position.set(sx, 1.38, -0.2);
    const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.12, 0.44), leatherMat);
    cushion.position.set(sx, 0.81, 0.06);
    g.add(seatBack, headrest, cushion);
  }

  return g;
}

function addLightBeams(group: THREE.Group): THREE.Mesh[] {
  const beams: THREE.Mesh[] = [];
  for (const side of [-1, 1]) {
    const mat = new THREE.MeshBasicMaterial({
      color: 0xeaf4ff,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const beam = new THREE.Mesh(new THREE.ConeGeometry(1.0, 7.0, 16, 1, true), mat);
    beam.rotation.x = -Math.PI / 2 + 0.1;
    beam.position.set(side * 0.61, 0.62, 5.8);
    beam.visible = false;
    group.add(beam);
    beams.push(beam);
  }
  return beams;
}

function chidimaPlateTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 160;
  const g = c.getContext('2d')!;
  g.fillStyle = '#f8fafc';
  g.fillRect(0, 0, 512, 160);
  g.strokeStyle = '#1e293b';
  g.lineWidth = 6;
  g.strokeRect(4, 4, 504, 152);

  for (const fx of [24, 434]) {
    g.fillStyle = '#15803d';
    g.fillRect(fx, 26, 18, 48);
    g.fillStyle = '#ffffff';
    g.fillRect(fx + 18, 26, 18, 48);
    g.fillStyle = '#15803d';
    g.fillRect(fx + 36, 26, 18, 48);
  }

  g.fillStyle = '#0f172a';
  g.font = 'bold 58px sans-serif';
  g.textAlign = 'center';
  g.fillText('CHIDIMA', 256, 72);
  g.fillStyle = '#1e293b';
  g.font = 'bold 34px sans-serif';
  g.fillText('ML 350 4MATIC', 256, 130);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function gaugeClusterTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 96;
  const g = c.getContext('2d')!;
  g.fillStyle = '#05080d';
  g.fillRect(0, 0, 256, 96);
  for (const [cx, label] of [
    [62, 'RPM'],
    [194, 'km/h'],
  ] as const) {
    g.strokeStyle = '#94a3b8';
    g.lineWidth = 3;
    g.beginPath();
    g.arc(cx, 48, 36, Math.PI * 0.75, Math.PI * 2.25);
    g.stroke();
    g.strokeStyle = '#f97316';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(cx, 48);
    g.lineTo(cx + 18, 26);
    g.stroke();
    g.fillStyle = '#e2e8f0';
    g.font = 'bold 11px sans-serif';
    g.textAlign = 'center';
    g.fillText(label, cx, 72);
  }
  g.fillStyle = '#38bdf8';
  g.fillRect(108, 22, 40, 52);
  g.fillStyle = '#0f172a';
  g.font = 'bold 12px sans-serif';
  g.textAlign = 'center';
  g.fillText('112', 128, 44);
  g.fillText('4M', 128, 62);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function comandScreenTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 144;
  const g = c.getContext('2d')!;
  g.fillStyle = '#0c1b2e';
  g.fillRect(0, 0, 256, 144);
  g.strokeStyle = '#1e3a5f';
  g.lineWidth = 2;
  for (let x = 24; x < 256; x += 36) {
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x, 144);
    g.stroke();
  }
  g.strokeStyle = '#f97316';
  g.lineWidth = 5;
  g.beginPath();
  g.moveTo(26, 118);
  g.quadraticCurveTo(118, 86, 224, 34);
  g.stroke();
  g.fillStyle = '#facc15';
  g.beginPath();
  g.arc(146, 72, 7, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#f8fafc';
  g.font = 'bold 15px sans-serif';
  g.fillText('CHIDIMA · W166', 14, 24);
  g.font = '12px sans-serif';
  g.fillStyle = '#93c5fd';
  g.fillText('LAGOS → DAKAR · ML 350 4MATIC', 14, 134);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function tyreTreadTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d')!;
  g.fillStyle = '#1f2227';
  g.fillRect(0, 0, 256, 256);
  g.fillStyle = '#0e1013';
  for (const x of [76, 112, 144, 180]) g.fillRect(x, 0, 7, 256);
  g.strokeStyle = '#121417';
  g.lineWidth = 4;
  for (let y = 0; y < 256; y += 16) {
    g.beginPath();
    g.moveTo(42, y);
    g.lineTo(124, y + 7);
    g.moveTo(214, y);
    g.lineTo(132, y + 7);
    g.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 3);
  return tex;
}
