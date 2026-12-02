import * as THREE from 'three';

const SKIN = 0x8d5a3c;
const SKIN_UJU = 0xa56b45;

export function makeChidima(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'chidima-anudu';
  const skin = new THREE.MeshStandardMaterial({ color: SKIN, roughness: 0.62 });
  const khaki = new THREE.MeshStandardMaterial({ color: 0xc6a36a, roughness: 0.7 });
  const tee = new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.6 });
  const capMat = new THREE.MeshStandardMaterial({ color: 0x3d6b3a, roughness: 0.55 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xd4a017, metalness: 0.6, roughness: 0.35 });
  const beard = new THREE.MeshStandardMaterial({ color: 0x3a2418, roughness: 0.8 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.4 });

  body(g, khaki, skin);
  addBox(g, 0.16, 0.06, 0.04, tee, 0, 0.48, 0.08);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 14), skin);
  head.scale.set(0.92, 1.05, 0.96);
  head.position.set(0, 0.66, 0.02);
  g.add(head);
  const jaw = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 10), beard);
  jaw.scale.set(1, 0.7, 0.8);
  jaw.position.set(0, 0.56, 0.06);
  g.add(jaw);
  eyes(g, 0.66);
  const crown = new THREE.Mesh(new THREE.SphereGeometry(0.135, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), capMat);
  crown.position.set(0, 0.7, 0);
  g.add(crown);
  const brim = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.015, 0.1), capMat);
  brim.position.set(0, 0.7, 0.12);
  g.add(brim);
  const shades = new THREE.Group();
  shades.position.set(0, 0.74, 0.1);
  for (const x of [-0.045, 0.045]) {
    const lens = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), dark);
    lens.scale.set(1.3, 0.7, 0.3);
    lens.position.set(x, 0, 0);
    shades.add(lens);
  }
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.012, 0.012), gold);
  shades.add(bridge);
  g.add(shades);
  const watch = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.02, 8), new THREE.MeshStandardMaterial({ color: 0xcfd4da, metalness: 0.7, roughness: 0.3 }));
  watch.rotation.z = Math.PI / 2;
  watch.position.set(-0.2, 0.28, 0.12);
  const beads = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.008, 6, 10), dark);
  beads.rotation.y = Math.PI / 2;
  beads.position.set(0.2, 0.28, 0.12);
  g.add(watch, beads);
  return g;
}

export function makeUju(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'uju';
  const skin = new THREE.MeshStandardMaterial({ color: SKIN_UJU, roughness: 0.6 });
  const cream = new THREE.MeshStandardMaterial({ color: 0xf3e6d0, roughness: 0.65 });
  const rust = new THREE.MeshStandardMaterial({ color: 0xc4623a, roughness: 0.7 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x2a160f, roughness: 0.75 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xe0b040, metalness: 0.65, roughness: 0.3 });
  const shell = new THREE.MeshStandardMaterial({ color: 0x8a5a32, roughness: 0.4 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x1a120c, roughness: 0.25 });

  body(g, cream, skin);
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.03, 6, 12), rust);
  scarf.rotation.x = Math.PI / 2.4;
  scarf.position.set(0, 0.5, 0.04);
  g.add(scarf);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.125, 16, 14), skin);
  head.scale.set(0.9, 1.05, 0.95);
  head.position.set(0, 0.66, 0.02);
  g.add(head);
  eyes(g, 0.66);
  for (let i = 0; i < 14; i++) {
    const curl = new THREE.Mesh(new THREE.SphereGeometry(0.045 + (i % 3) * 0.01, 8, 6), hairMat);
    const a = (i / 14) * Math.PI * 2;
    const lift = i % 2 ? 0.08 : 0.02;
    curl.position.set(Math.cos(a) * 0.12, 0.7 + lift, Math.sin(a) * 0.1);
    g.add(curl);
  }
  const glasses = new THREE.Group();
  glasses.position.set(0, 0.66, 0.1);
  for (const x of [-0.05, 0.05]) {
    const frame = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.008, 6, 10), shell);
    frame.position.set(x, 0, 0);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.032, 10), dark);
    lens.position.set(x, 0, 0.01);
    glasses.add(frame, lens);
  }
  g.add(glasses);
  for (const x of [-0.13, 0.13]) {
    const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.006, 6, 12), gold);
    hoop.position.set(x, 0.58, 0.04);
    g.add(hoop);
  }
  const bangle = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.007, 6, 12), gold);
  bangle.rotation.y = Math.PI / 2;
  bangle.position.set(0.22, 0.22, 0.1);
  g.add(bangle);
  return g;
}

function body(g: THREE.Group, shirt: THREE.Material, skin: THREE.Material): void {
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.22, 4, 8), shirt);
  torso.position.set(0, 0.32, 0);
  g.add(torso);
  for (const x of [-0.16, 0.16]) {
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.18, 3, 6), shirt);
    arm.position.set(x, 0.3, 0.04);
    arm.rotation.z = x > 0 ? -0.4 : 0.4;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), skin);
    hand.position.set(x * 1.35, 0.16, 0.1);
    g.add(arm, hand);
  }
}

function eyes(g: THREE.Group, y: number): void {
  const white = new THREE.MeshStandardMaterial({ color: 0xf8fafc });
  const dark = new THREE.MeshStandardMaterial({ color: 0x1a120c });
  for (const x of [-0.045, 0.045]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), white);
    eye.position.set(x, y, 0.11);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.009, 6, 6), dark);
    pupil.position.set(x, y, 0.124);
    g.add(eye, pupil);
  }
}

function addBox(
  parent: THREE.Object3D,
  w: number,
  h: number,
  d: number,
  material: THREE.Material,
  x: number,
  y: number,
  z: number,
): void {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.position.set(x, y, z);
  parent.add(mesh);
}

export function renderPortraits(renderer: THREE.WebGLRenderer): { chidima: string; uju: string } {
  return {
    chidima: shoot(renderer, makeChidima()),
    uju: shoot(renderer, makeUju()),
  };
}

function shoot(renderer: THREE.WebGLRenderer, figure: THREE.Group): string {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xf6efe2);
  scene.add(new THREE.HemisphereLight(0xfff1d8, 0x8a5a32, 0.7));
  const sun = new THREE.DirectionalLight(0xffe0b0, 1.4);
  sun.position.set(2, 3, 2);
  scene.add(sun);
  figure.position.set(0, -0.35, 0);
  scene.add(figure);
  const camera = new THREE.PerspectiveCamera(28, 1, 0.05, 10);
  camera.position.set(0.05, 0.42, 1.15);
  camera.lookAt(0, 0.32, 0);
  const rt = new THREE.WebGLRenderTarget(256, 256);
  const prev = renderer.getRenderTarget();
  renderer.setRenderTarget(rt);
  renderer.render(scene, camera);
  const pixels = new Uint8Array(256 * 256 * 4);
  renderer.readRenderTargetPixels(rt, 0, 0, 256, 256, pixels);
  renderer.setRenderTarget(prev);
  rt.dispose();
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const image = ctx.createImageData(256, 256);
  for (let y = 0; y < 256; y++) {
    const src = (255 - y) * 256 * 4;
    image.data.set(pixels.subarray(src, src + 256 * 4), y * 256 * 4);
  }
  ctx.putImageData(image, 0, 0);
  return canvas.toDataURL('image/png');
}
