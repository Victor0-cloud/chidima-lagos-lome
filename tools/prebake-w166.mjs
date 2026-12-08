import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, extname } from 'node:path';
import { createServer } from 'node:http';

const REPO = 'C:\\Users\\USER\\.gemini\\antigravity\\scratch\\chidima-mobile-perf';
const BACKUP_DIR = 'C:\\Users\\USER\\.gemini\\antigravity\\scratch\\chidima-model-backups';
const SRC_GLB = join(REPO, 'public', 'models', 'ml-w166.glb');
const OUT_GLB = join(REPO, 'public', 'models', 'ml-w166-baked.glb');
const PLAYWRIGHT_PATH = 'C:\\Users\\USER\\Projects\\sayword\\node_modules\\playwright\\index.mjs';
const CHROME_EXE = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

function sha256(buf) {
  return createHash('sha256').update(buf).digest('hex');
}

mkdirSync(BACKUP_DIR, { recursive: true });
const bakPath = join(BACKUP_DIR, 'ml-w166.glb');
copyFileSync(SRC_GLB, bakPath);
if (sha256(readFileSync(SRC_GLB)) !== sha256(readFileSync(bakPath))) {
  throw new Error('GLB backup SHA256 mismatch!');
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.glb': 'model/gltf-binary',
  '.png': 'image/png',
};

const HTML = `<!doctype html>
<html>
<head>
<script type="importmap">
{
  "imports": {
    "three": "/node_modules/three/build/three.module.js",
    "three/addons/": "/node_modules/three/examples/jsm/"
  }
}
</script>
</head>
<body>
<script type="module">
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { deinterleaveGeometry, mergeGeometries, mergeVertices, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';

window.bakeW166 = async () => {
  const t0 = performance.now();
  const ML_BODY_LIFT = 0.21;

  function smoothPaintGeometry(geo) {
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

  function flattenRearDoorDent(mesh) {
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

  function smoothAllBodyNormalsInWorldSpace(bodyMeshes) {
    const hashScale = 140;
    const creaseDot = Math.cos(Math.PI / 3.4);
    const hashMap = new Map();
    const prepared = [];
    const tempA = new THREE.Vector3();
    const tempB = new THREE.Vector3();
    const tempC = new THREE.Vector3();

    for (const mesh of bodyMeshes) {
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

      const pos = nonIdx.attributes.position;
      const triCount = Math.floor(pos.count / 3);
      const faceNormals = [];
      const worldPts = [];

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
          const key = \`\${Math.round(p.x * hashScale)},\${Math.round(p.y * hashScale)},\${Math.round(p.z * hashScale)}\`;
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
                const list = hashMap.get(\`\${kx + dx},\${ky + dy},\${kz + dz}\`);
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

  function buildCurvedBumperBridge(bodyPaint) {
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
    bridge.position.set(0, 0.642 - ML_BODY_LIFT, 2.306);
    bridge.rotation.x = -0.14;
    bridge.castShadow = true;
    bridge.receiveShadow = false;
    return bridge;
  }

  // Slot materials with exact semantic names so runtime binds its live MeshPhysicalMaterial / dynamic lamp materials in O(1)!
  const slot = (name, color = 0xffffff, transparent = false, opacity = 1) => {
    const m = new THREE.MeshStandardMaterial({ color, transparent, opacity });
    m.name = name;
    return m;
  };
  const mats = {
    mlBodyPaint: slot('w166_mlBodyPaint', 0xd94305),
    chromeMat: slot('w166_chromeMat', 0xeef3f8),
    pianoBlackMat: slot('w166_pianoBlackMat', 0x111419),
    matteTrimMat: slot('w166_matteTrimMat', 0x1e2228),
    rubberBlackMat: slot('w166_rubberBlackMat', 0x16191e),
    glassMat: slot('w166_glassMat', 0x0a131c, true, 0.44),
    interiorLeatherMat: slot('w166_interiorLeatherMat', 0x1b1e24),
    headGlassMat: slot('w166_headGlassMat', 0xf8fcff, true, 0.08),
    headMat: slot('w166_headMat', 0xffffff),
    drlMat: slot('w166_drlMat', 0xf8fbff),
    tailOuterLensMat: slot('w166_tailOuterLensMat', 0x8f0b0b, true, 0.62),
    tailHousingMat: slot('w166_tailHousingMat', 0x6b0808),
    brakeMat: slot('w166_brakeMat', 0xe11d1d),
    reverseLensMat: slot('w166_reverseLensMat', 0xe2e8f0),
    amberLedMat: slot('w166_amberLedMat', 0xf59e0b),
  };

  const hiddenRawNames = new Set([
    'Object_40','Object_141','Object_241','Object_245','Object_247','Object_254','Object_260','Object_399','Object_437','Object_498',
    'Object_592','Object_606','Object_614','Object_741','Object_743','Object_764','Object_768','Object_796','Object_902','Object_908',
    'Object_914','Object_920','Object_926','Object_932','Object_938','Object_944','Object_999','Object_1003','Object_1130','Object_1220',
    'Object_1228','Object_1332','Object_1336','Object_1342','Object_1346','Object_1496','Object_1498','Object_1506','Object_1528',
    'Object_1714','Object_1737','Object_1741','Object_1745','Object_1749','Object_1775','Object_1888','Object_2035','Object_2038',
    'Object_2041','Object_2044','Object_2047','Object_2050','Object_2053','Object_2084','Object_2092','Object_2131','Object_2151','Object_2345',
  ]);
  const interiorLeatherNames = new Set([
    'Object_634','Object_636','Object_1181','Object_1183','Object_1480','Object_1596','Object_1605','Object_1609','Object_1614',
    'Object_1631','Object_1633','Object_1635','Object_1647','Object_1649','Object_1651','Object_1657','Object_1659','Object_1950',
    'Object_1952','Object_1954','Object_2088',
  ]);
  const rearRubberTrimNames = new Set([
    'Object_284','Object_354','Object_425','Object_582','Object_987','Object_991','Object_1310','Object_1316','Object_1318',
    'Object_1322','Object_1324','Object_1326','Object_1328','Object_1510','Object_1514','Object_1516',
  ]);
  const tintedGlassPaneNames = new Set([
    'Object_900','Object_906','Object_912','Object_918','Object_924','Object_930','Object_936','Object_942','Object_1175',
  ]);
  const headBulbNames = new Set(['Object_302','Object_324','Object_326','Object_328','Object_342','Object_344','Object_346']);
  const headReflectorBowlNames = new Set(['Object_298','Object_306','Object_322','Object_336','Object_338','Object_340','Object_348']);
  const headShroudNames = new Set(['Object_318','Object_330']);

  const loader = new GLTFLoader();
  const gltf = await new Promise((res, rej) => loader.load('/public/models/ml-w166.glb', res, undefined, rej));
  const root = gltf.scene;
  root.position.y = ML_BODY_LIFT;

  let rawMeshCount = 0;
  const mirrorCaps = [];
  const bodyMeshes = [];
  root.updateMatrixWorld(true);

  root.traverse((obj) => {
    if (!obj.isMesh) return;
    rawMeshCount++;
    const mesh = obj;
    mesh.castShadow = true;
    mesh.receiveShadow = true;

    if (hiddenRawNames.has(mesh.name)) {
      mesh.visible = false;
      return;
    }
    if (mesh.name === 'Object_1703' || mesh.name === 'Object_1295' || mesh.name === 'Object_1705') {
      mesh.material = mats.mlBodyPaint;
      mesh.receiveShadow = false;
      bodyMeshes.push(mesh);
      return;
    }
    if (mesh.name === 'Object_284' || mesh.name === 'Object_987') {
      mesh.scale.x *= 0.98;
      mesh.material = mats.rubberBlackMat;
      return;
    }
    if (rearRubberTrimNames.has(mesh.name)) {
      mesh.material = mats.rubberBlackMat;
      return;
    }
    if (mesh.name === 'Object_1716') {
      mesh.visible = false;
      return;
    }

    const source = mesh.material;
    const matName = source?.name ?? '';
    if (['3043_24', '3043_25', '3043_5', '3043_6'].includes(matName)) {
      mesh.visible = false;
      return;
    }

    const box = new THREE.Box3().setFromObject(mesh);
    const ctr = new THREE.Vector3();
    const size = new THREE.Vector3();
    box.getCenter(ctr);
    box.getSize(size);

    if (box.min.y > 1.62 && Math.abs(ctr.x) < 0.65 && ctr.z > -0.5 && ctr.z < 0.25) {
      mesh.visible = false;
      return;
    }
    if (Math.abs(ctr.x) < 0.16 && ctr.y > 0.92 && ctr.y < 1.15 && ctr.z > 2.05 && size.x < 0.35) {
      mesh.material = mats.mlBodyPaint;
      mesh.receiveShadow = false;
      bodyMeshes.push(mesh);
      return;
    }
    if (mesh.name === 'Object_1526') {
      mesh.visible = false;
      return;
    }
    if (tintedGlassPaneNames.has(mesh.name)) {
      mesh.material = mats.glassMat;
      mesh.renderOrder = 2;
      return;
    }
    if (interiorLeatherNames.has(mesh.name)) {
      mesh.material = mats.interiorLeatherMat;
      return;
    }
    if (matName === '3043_17' || mesh.name === 'Object_292' || mesh.name === 'Object_316' || mesh.name === 'Object_334' || matName === '3043_20') {
      mesh.material = mats.headGlassMat;
      return;
    }
    if (
      matName === '3043_18' ||
      mesh.name === 'Object_294' ||
      mesh.name === 'Object_514' ||
      headShroudNames.has(mesh.name) ||
      headReflectorBowlNames.has(mesh.name) ||
      (matName === '3043_2' && Math.abs(ctr.x) > 0.47 && ctr.y > 0.72 && ctr.z > 1.82 && box.max.z < 2.22)
    ) {
      mesh.material = mats.pianoBlackMat;
      return;
    }
    if (headBulbNames.has(mesh.name)) {
      mesh.material = mats.headMat;
      return;
    }
    if (mesh.name === 'Object_596' || mesh.name === 'Object_610') {
      mesh.material = mats.drlMat;
      return;
    }
    if (matName === '3043_28') {
      mesh.material = mats.tailOuterLensMat;
      return;
    }
    if (matName === '3043_13') {
      mesh.material = mats.tailHousingMat;
      return;
    }
    if (['3043_14', '3043_29', '3043_30'].includes(matName)) {
      mesh.material = mats.brakeMat;
      return;
    }
    if (matName === '3043_12') {
      mesh.material = mats.reverseLensMat;
      return;
    }
    if (['Object_530', 'Object_532', 'Object_1122', 'Object_1490'].includes(mesh.name)) {
      mesh.material = mats.chromeMat;
      return;
    }
    if (['Object_1124', 'Object_1492', 'Object_1747'].includes(mesh.name)) {
      mesh.material = mats.matteTrimMat;
      return;
    }
    if (mesh.name === 'Object_2139') {
      mesh.material = mats.chromeMat;
      return;
    }
    if (mesh.name === 'Object_608') {
      mesh.material = mats.matteTrimMat;
      return;
    }
    if (['Object_278', 'Object_411', 'Object_417', 'Object_692', 'Object_698', 'Object_716', 'Object_722'].includes(mesh.name)) {
      mesh.material = mats.chromeMat;
      return;
    }
    if (ctr.z < -1.8 && box.min.y > 1.07 && box.max.y < 1.15 && Math.abs(ctr.x) > 0.25 && size.y < 0.06 && size.x < 0.25) {
      mesh.visible = false;
      return;
    }
    if (matName === '3043_2' && ctr.z > 1.25 && ctr.z < 2.29 && Math.abs(ctr.x) < 0.56 && box.min.y < 0.88) {
      mesh.material = mats.matteTrimMat;
      return;
    }
    if (source?.color) {
      const isOrangePanel = source.color.r > 0.7 && source.color.g < 0.45 && source.color.b < 0.25;
      if (isOrangePanel) {
        mesh.material = mats.mlBodyPaint;
        mesh.receiveShadow = false;
        bodyMeshes.push(mesh);
        if (Math.abs(ctr.x) > 0.85 && ctr.y > 1.02 && ctr.y < 1.36 && size.x < 0.32 && size.y < 0.26) {
          mirrorCaps.push(box);
        }
      } else if (matName === '3043_2') {
        mesh.material = mats.chromeMat;
      } else if (source.transparent || source.opacity < 0.9 || matName === '3043_23') {
        const isHeadlampGlass = Math.abs(ctr.x) > 0.46 && ctr.y < 0.94 && ctr.z > 1.74;
        mesh.material = isHeadlampGlass ? mats.headGlassMat : mats.glassMat;
      } else if (matName === '3043_0' || matName === '3043_1' || matName === '3043_7' || matName === '3043_8') {
        mesh.material = mats.matteTrimMat;
      } else if (matName === '3043_21' || matName === '3043_22') {
        mesh.material = mats.pianoBlackMat;
      }
    }
  });

  // Add frontBridge + rear-door inner patches inside root (offset by -ML_BODY_LIFT so world space matches group space!)
  const frontBridge = buildCurvedBumperBridge(mats.mlBodyPaint);
  root.add(frontBridge);
  bodyMeshes.push(frontBridge);

  for (const side of [-1, 1]) {
    const patchGeo = new THREE.PlaneGeometry(0.18, 0.13, 6, 4);
    patchGeo.rotateY(side > 0 ? Math.PI / 2 : -Math.PI / 2);
    const pPos = patchGeo.attributes.position;
    for (let i = 0; i < pPos.count; i++) {
      const y = pPos.getY(i);
      const zLocal = pPos.getZ(i);
      const curveX = 0.838 + 0.002 * (1 - (y / 0.065) * (y / 0.065)) - 0.002 * Math.pow(zLocal / 0.09, 2);
      pPos.setXYZ(i, side * curveX, 0.775 - ML_BODY_LIFT + y, -0.58 + zLocal);
    }
    const doorPatch = new THREE.Mesh(patchGeo, mats.mlBodyPaint);
    doorPatch.castShadow = true;
    doorPatch.receiveShadow = false;
    root.add(doorPatch);
    bodyMeshes.push(doorPatch);
  }

  smoothAllBodyNormalsInWorldSpace(bodyMeshes);

  const mountedMirrorSides = new Set();
  for (const box of mirrorCaps) {
    const ctr = new THREE.Vector3();
    box.getCenter(ctr);
    const side = Math.sign(ctr.x) || 1;
    if (mountedMirrorSides.has(side)) continue;
    mountedMirrorSides.add(side);
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.014, 0.018), mats.amberLedMat);
    strip.position.set(ctr.x, ctr.y - ML_BODY_LIFT, box.max.z - 0.008);
    strip.rotation.y = side * -0.25;
    root.add(strip);
  }

  // Build clean baked scene with ONLY merged visible meshes in root's local space (position.y = ML_BODY_LIFT preserved at runtime)
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const rel = new THREE.Matrix4();
  const groups = new Map();

  root.traverse((obj) => {
    if (!obj.isMesh || obj.children.length > 0) return;
    for (let a = obj; a && a !== root; a = a.parent) {
      if (!a.visible) return;
    }
    const mat = obj.material;
    if (Array.isArray(mat)) return;
    const geo = obj.geometry;
    if (!geo.attributes.position) return;

    // Normalize geometry to non-indexed plain Float32 position + normal (+ uv if non-body material has map)
    let g = geo.clone();
    for (const name of Object.keys(g.attributes)) {
      const attr = g.attributes[name];
      if (attr.isInterleavedBufferAttribute || attr.normalized || !(attr.array instanceof Float32Array)) {
        const arr = new Float32Array(attr.count * attr.itemSize);
        for (let i = 0; i < attr.count; i++) {
          for (let c = 0; c < attr.itemSize; c++) arr[i * attr.itemSize + c] = attr.getComponent(i, c);
        }
        g.setAttribute(name, new THREE.BufferAttribute(arr, attr.itemSize));
      }
    }
    if (g.index) {
      const ni = g.toNonIndexed();
      g.dispose();
      g = ni;
    }
    // Keep only position, normal, and (when material uses a texture map) uv so all meshes of the same material merge cleanly!
    const keepUv = Boolean(mat.map && g.attributes.uv);
    for (const k of Object.keys(g.attributes)) {
      if (k !== 'position' && k !== 'normal' && !(keepUv && k === 'uv')) {
        g.deleteAttribute(k);
      }
    }
    if (!g.attributes.normal) g.computeVertexNormals();
    rel.multiplyMatrices(inv, obj.matrixWorld);
    g.applyMatrix4(rel);
    g.clearGroups();

    const key = \`\${mat.uuid}|\${obj.renderOrder || 0}|\${keepUv ? 'uv' : 'nouv'}\`;
    let entry = groups.get(key);
    if (!entry) {
      entry = { mat, renderOrder: obj.renderOrder || 0, castShadow: obj.castShadow, receiveShadow: obj.receiveShadow, geos: [] };
      groups.set(key, entry);
    }
    entry.geos.push(g);
  });

  const bakedRoot = new THREE.Group();
  bakedRoot.name = 'w166-prebaked-root';
  const marker = new THREE.Object3D();
  marker.name = 'w166-prebaked-marker';
  bakedRoot.add(marker);

  let bakedMeshCount = 0;
  let totalTriangles = 0;
  const slotSummary = [];
  for (const entry of groups.values()) {
    const rawMerged = entry.geos.length === 1 ? entry.geos[0] : mergeGeometries(entry.geos, false);
    if (!rawMerged) continue;
    const merged = mergeVertices(rawMerged, 1e-4);
    if (merged !== rawMerged) rawMerged.dispose();
    merged.computeBoundingBox();
    merged.computeBoundingSphere();
    const out = new THREE.Mesh(merged, entry.mat);
    const matLabel = entry.mat.name || 'raw';
    out.name = \`baked_\${matLabel}_ro\${entry.renderOrder}_\${bakedMeshCount}\`;
    out.castShadow = entry.castShadow;
    out.receiveShadow = entry.receiveShadow;
    out.renderOrder = entry.renderOrder;
    bakedRoot.add(out);
    bakedMeshCount++;
    const tris = merged.index ? Math.floor(merged.index.count / 3) : Math.floor(merged.attributes.position.count / 3);
    totalTriangles += tris;
    slotSummary.push({ mesh: out.name, material: matLabel, triangles: tris });
  }

  const exporter = new GLTFExporter();
  const arrayBuf = await new Promise((res, rej) =>
    exporter.parse(bakedRoot, res, rej, { binary: true }),
  );

  // Test loading the baked GLB right back with GLTFLoader to time runtime parse!
  const blob = new Blob([arrayBuf], { type: 'model/gltf-binary' });
  const blobUrl = URL.createObjectURL(blob);
  const tLoad0 = performance.now();
  const reloaded = await new Promise((res, rej) => loader.load(blobUrl, res, undefined, rej));
  const reloadMs = performance.now() - tLoad0;
  URL.revokeObjectURL(blobUrl);

  let reloadedMeshes = 0;
  reloaded.scene.traverse((o) => { if (o.isMesh) reloadedMeshes++; });

  const bytes = new Uint8Array(arrayBuf);
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }

  return {
    bakeMs: Math.round(performance.now() - t0),
    reloadMs: Number(reloadMs.toFixed(1)),
    rawMeshCount,
    bakedMeshCount,
    reloadedMeshes,
    totalTriangles,
    byteLength: bytes.byteLength,
    slotSummary,
    base64: btoa(binary),
  };
};
</script>
</body>
</html>`;

const server = createServer((req, res) => {
  const clean = decodeURIComponent((req.url || '/').split('?')[0]);
  if (clean === '/') {
    res.writeHead(200, { 'Content-Type': MIME['.html'] });
    res.end(HTML);
    return;
  }
  const fp = join(REPO, clean.replace(/^\/+/, ''));
  if (!existsSync(fp) || statSync(fp).isDirectory()) {
    res.writeHead(404);
    res.end('Not found: ' + clean);
    return;
  }
  res.writeHead(200, { 'Content-Type': MIME[extname(fp)] || 'application/octet-stream' });
  res.end(readFileSync(fp));
});

await new Promise((r) => server.listen(0, '127.0.0.1', r));
const port = server.address().port;

const { chromium } = await import(`file:///${PLAYWRIGHT_PATH.replace(/\\/g, '/')}`);
const browser = await chromium.launch({ executablePath: CHROME_EXE, headless: true });
const page = await browser.newPage();
page.on('pageerror', (e) => console.error('PAGEERROR:', e));
await page.goto(`http://127.0.0.1:${port}/`);
const res = await page.evaluate(() => window.bakeW166());
await browser.close();
server.close();

const outBuf = Buffer.from(res.base64, 'base64');
writeFileSync(OUT_GLB, outBuf);
delete res.base64;
res.srcBytes = statSync(SRC_GLB).size;
res.outBytes = statSync(OUT_GLB).size;
console.log(JSON.stringify(res, null, 2));
