import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/**
 * Static scenery batching.
 *
 * The route builders add thousands of tiny, never-moving meshes (palm fronds, curbs, sign posts...), each with
 * its own draw call. Ride Danfo stays fast by building far fewer objects; here we keep the builders unchanged and
 * merge their output afterwards: meshes that share a material and sit in the same stretch of road become one mesh.
 * Only plain meshes passed in by the caller are touched, so anything animated (people, gates, traffic) is left alone.
 */
export function batchStaticMeshes(
  scene: THREE.Scene,
  candidates: THREE.Object3D[],
  chunkLength = 200,
  exclude: ReadonlySet<THREE.Object3D> = new Set(),
): { before: number; after: number } {
  const groups = new Map<string, THREE.Mesh[]>();
  const visitedRoots = new Set<THREE.Object3D>();
  let before = 0;

  const visit = (node: THREE.Object3D): void => {
    if (exclude.has(node) || !node.visible) return;
    if ((node as THREE.Light).isLight || (node as THREE.Camera).isCamera) return;
    const mesh = node as THREE.Mesh;
    if (
      mesh.isMesh &&
      !(mesh as THREE.InstancedMesh).isInstancedMesh &&
      !(mesh as THREE.SkinnedMesh).isSkinnedMesh &&
      mesh.children.length === 0 &&
      mesh.userData?.minZ === undefined
    ) {
      const mat = mesh.material;
      const geo = mesh.geometry;
      if (
        !Array.isArray(mat) &&
        !mat.transparent &&
        mesh.frustumCulled &&
        mesh.renderOrder === 0 &&
        geo?.attributes.position &&
        Object.keys(geo.morphAttributes).length === 0
      ) {
        const wz = mesh.matrixWorld.elements[14];
        const chunk = Math.floor(wz / chunkLength);
        const hasUv = Boolean(geo.attributes.uv);
        const hasColor = Boolean(geo.attributes.color);
        const key = `${mat.uuid}|${mesh.castShadow ? 1 : 0}${mesh.receiveShadow ? 1 : 0}|${chunk}|${hasUv ? 1 : 0}${hasColor ? 1 : 0}`;
        let list = groups.get(key);
        if (!list) groups.set(key, (list = []));
        list.push(mesh);
        before++;
        return;
      }
    }
    for (const child of node.children) visit(child);
  };

  for (const obj of candidates) {
    if (exclude.has(obj)) continue;
    obj.updateMatrixWorld(true);
    visitedRoots.add(obj);
    visit(obj);
  }

  let after = before;
  for (const list of groups.values()) {
    if (list.length < 2) continue;
    const wantUv = Boolean(list[0].geometry.attributes.uv);
    const wantColor = Boolean(list[0].geometry.attributes.color);
    const geos = list.map((m) => {
      let g = m.geometry.clone();
      for (const name of Object.keys(g.attributes)) {
        const attr = g.attributes[name] as THREE.BufferAttribute | THREE.InterleavedBufferAttribute;
        if (
          (attr as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute ||
          attr.normalized ||
          !(attr.array instanceof Float32Array)
        ) {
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
      for (const k of Object.keys(g.attributes)) {
        if (k !== 'position' && k !== 'normal' && !(wantUv && k === 'uv') && !(wantColor && k === 'color')) {
          g.deleteAttribute(k);
        }
      }
      if (!g.attributes.normal) g.computeVertexNormals();
      g.applyMatrix4(m.matrixWorld);
      g.clearGroups();
      return g;
    });
    const merged = mergeGeometries(geos, false);
    for (const g of geos) g.dispose();
    if (!merged) continue;
    merged.computeBoundingSphere();
    merged.computeBoundingBox();
    const first = list[0];
    const out = new THREE.Mesh(merged, first.material);
    out.castShadow = first.castShadow;
    out.receiveShadow = first.receiveShadow;
    out.name = 'static-batch';
    out.matrixAutoUpdate = false;
    out.updateMatrix();
    if (merged.boundingBox) {
      out.userData.minZ = merged.boundingBox.min.z - 8;
      out.userData.maxZ = merged.boundingBox.max.z + 8;
    }
    for (const m of list) m.parent?.remove(m);
    scene.add(out);
    after -= list.length - 1;
  }

  // Prune empty non-excluded Group containers left behind after subtree merging
  const pruneEmpty = (node: THREE.Object3D): boolean => {
    if (exclude.has(node)) return false;
    if ((node as THREE.Mesh).isMesh || (node as THREE.Light).isLight || (node as THREE.Camera).isCamera) return false;
    for (let i = node.children.length - 1; i >= 0; i--) {
      if (pruneEmpty(node.children[i])) node.remove(node.children[i]);
    }
    return node.children.length === 0;
  };
  for (const root of visitedRoots) {
    if (pruneEmpty(root)) scene.remove(root);
  }

  return { before, after };
}

/**
 * Merge the visible, opaque meshes under `root` that share a material into one mesh per material,
 * expressed in `root`'s local space. Used on the imported ML350 GLB (about 900 tiny nodes) so the car looks
 * identical but costs a few dozen draw calls instead of hundreds. Only call this on subtrees nothing else animates.
 */
export function mergeSubtreeByMaterial(
  root: THREE.Object3D,
  exclude: ReadonlySet<THREE.Object3D> = new Set(),
): { before: number; after: number } {
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const groups = new Map<string, THREE.Mesh[]>();
  let before = 0;
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || mesh.children.length > 0) return;
    if ((mesh as THREE.InstancedMesh).isInstancedMesh || (mesh as THREE.SkinnedMesh).isSkinnedMesh) return;
    for (let a: THREE.Object3D | null = mesh; a && a !== root; a = a.parent) if (!a.visible || exclude.has(a)) return;
    const mat = mesh.material;
    if (Array.isArray(mat) || mat.transparent) return;
    const geo = mesh.geometry;
    if (!geo.attributes.position || Object.keys(geo.morphAttributes).length > 0) return;
    const attrs = Object.keys(geo.attributes)
      .sort()
      .map((k) => `${k}:${geo.attributes[k].itemSize}`)
      .join(',');
    const key = `${mat.uuid}|${mesh.castShadow ? 1 : 0}${mesh.receiveShadow ? 1 : 0}|${mesh.renderOrder}|${geo.index ? 'i' : 'n'}|${attrs}`;
    let list = groups.get(key);
    if (!list) groups.set(key, (list = []));
    list.push(mesh);
    before++;
  });
  let after = before;
  const rel = new THREE.Matrix4();
  for (const list of groups.values()) {
    if (list.length < 2) continue;
    const geos = list.map((m) => {
      const g = m.geometry.clone();
      // Some GLB nodes carry interleaved or normalised attributes; convert to plain arrays before merging.
      for (const name of Object.keys(g.attributes)) {
        const attr = g.attributes[name] as THREE.BufferAttribute | THREE.InterleavedBufferAttribute;
        if ((attr as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute || attr.normalized || !(attr.array instanceof Float32Array)) {
          const arr = new Float32Array(attr.count * attr.itemSize);
          for (let i = 0; i < attr.count; i++) {
            for (let c = 0; c < attr.itemSize; c++) arr[i * attr.itemSize + c] = attr.getComponent(i, c);
          }
          g.setAttribute(name, new THREE.BufferAttribute(arr, attr.itemSize));
        }
      }
      rel.multiplyMatrices(inv, m.matrixWorld);
      g.applyMatrix4(rel);
      g.clearGroups();
      return g;
    });
    const merged = mergeGeometries(geos, false);
    for (const g of geos) g.dispose();
    if (!merged) continue;
    merged.computeBoundingSphere();
    const first = list[0];
    const out = new THREE.Mesh(merged, first.material);
    out.castShadow = first.castShadow;
    out.receiveShadow = first.receiveShadow;
    out.renderOrder = first.renderOrder;
    out.name = 'merged-' + ((first.material as THREE.Material).name || 'mat');
    for (const m of list) m.parent?.remove(m);
    root.add(out);
    after -= list.length - 1;
  }
  return { before, after };
}
