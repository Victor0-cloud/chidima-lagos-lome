import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { createChidimaW166Preview } from './chidima-w166-v2';

function createAutomotiveStudioEnv(renderer: THREE.WebGLRenderer): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x1f2937);

  // Neutral dark floor + soft diffused automotive softbox strips (no harsh white hotspot glare)
  const ceilingBox = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 24),
    new THREE.MeshBasicMaterial({ color: 0xcbd5e1, side: THREE.DoubleSide }),
  );
  ceilingBox.rotation.x = Math.PI / 2;
  ceilingBox.position.set(0, 10, 0);

  const leftStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(22, 4.5),
    new THREE.MeshBasicMaterial({ color: 0xdbeafe, side: THREE.DoubleSide }),
  );
  leftStrip.rotation.y = Math.PI / 2;
  leftStrip.position.set(-12, 4.5, 0);

  const rightStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(22, 4.5),
    new THREE.MeshBasicMaterial({ color: 0xdbeafe, side: THREE.DoubleSide }),
  );
  rightStrip.rotation.y = -Math.PI / 2;
  rightStrip.position.set(12, 4.5, 0);

  const frontKeyStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 4.5),
    new THREE.MeshBasicMaterial({ color: 0xf1f5f9, side: THREE.DoubleSide }),
  );
  frontKeyStrip.position.set(0, 5.2, 12);

  const rearKeyStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 4.5),
    new THREE.MeshBasicMaterial({ color: 0xe2e8f0, side: THREE.DoubleSide }),
  );
  rearKeyStrip.position.set(0, 5.2, -12);

  envScene.add(ceilingBox, leftStrip, rightStrip, frontKeyStrip, rearKeyStrip);
  const rt = pmrem.fromScene(envScene, 0.04);
  pmrem.dispose();
  return rt.texture;
}

export interface PreviewAnglePreset {
  id: string;
  label: string;
  eye: [number, number, number];
  look: [number, number, number];
  fov?: number;
}

export const W166_PREVIEW_ANGLES: PreviewAnglePreset[] = [
  { id: 'front', label: '1. Direct Front', eye: [0, 1.12, 5.2], look: [0, 0.88, 0.15], fov: 42 },
  { id: 'front-left', label: '2. Front-Left ¾', eye: [-3.95, 1.38, 4.25], look: [0, 0.88, 0.15], fov: 44 },
  { id: 'left', label: '3. Left Side', eye: [-5.65, 1.18, 0.15], look: [0, 0.88, 0.15], fov: 42 },
  { id: 'rear-left', label: '4. Rear-Left ¾', eye: [-3.95, 1.42, -4.2], look: [0, 0.88, 0.05], fov: 44 },
  { id: 'rear', label: '5. Direct Rear', eye: [0, 1.2, -5.1], look: [0, 0.88, 0.0], fov: 42 },
  { id: 'rear-right', label: '6. Rear-Right ¾', eye: [3.95, 1.42, -4.2], look: [0, 0.88, 0.05], fov: 44 },
  { id: 'right', label: '7. Right Side', eye: [5.65, 1.18, 0.15], look: [0, 0.88, 0.15], fov: 42 },
  { id: 'front-right', label: '8. Front-Right ¾', eye: [3.95, 1.38, 4.25], look: [0, 0.88, 0.15], fov: 44 },
  { id: 'top', label: '9. Top View', eye: [0.0, 6.85, 0.02], look: [0, 0.85, 0.15], fov: 40 },
  { id: 'interior', label: '10. Interior Driver', eye: [-0.36, 1.35, 0.15], look: [-0.18, 1.15, 1.55], fov: 58 },
];

function createStudioSkyTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 16;
  c.height = 256;
  const g = c.getContext('2d')!;
  const grad = g.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, '#1e4e8c');
  grad.addColorStop(0.45, '#5ca0d8');
  grad.addColorStop(0.68, '#f0d8bd');
  grad.addColorStop(1.0, '#4a5568');
  g.fillStyle = grad;
  g.fillRect(0, 0, 16, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function mountW166PreviewStudio(root: HTMLElement): void {
  root.innerHTML = '';
  root.style.position = 'relative';
  root.style.width = '100vw';
  root.style.height = '100vh';
  root.style.overflow = 'hidden';

  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  root.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = createStudioSkyTexture();
  scene.environment = createAutomotiveStudioEnv(renderer);
  scene.environmentIntensity = 0.92;
  scene.fog = new THREE.FogExp2(0x475569, 0.008);

  const camera = new THREE.PerspectiveCamera(44, window.innerWidth / window.innerHeight, 0.08, 200);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.maxPolarAngle = Math.PI * 0.495;
  controls.minDistance = 0.5;
  controls.maxDistance = 12;

  // Clean neutral automotive studio key + fill + rim lighting for uniform metallic orange paint
  const hemi = new THREE.HemisphereLight(0xf8fafc, 0x2b3442, 0.88);
  const sun = new THREE.DirectionalLight(0xfff8ef, 1.72);
  sun.position.set(7.0, 10.5, 8.0);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 32;
  sun.shadow.camera.left = -5;
  sun.shadow.camera.right = 5;
  sun.shadow.camera.top = 5;
  sun.shadow.camera.bottom = -5;
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.032;
  const rim = new THREE.DirectionalLight(0xdbeafe, 0.95);
  rim.position.set(-7, 5.5, -6.5);
  const frontFill = new THREE.DirectionalLight(0xf8fafc, 0.55);
  frontFill.position.set(0, 2.2, 8.0);
  const rearFill = new THREE.DirectionalLight(0xf1f5f9, 0.85);
  rearFill.position.set(0, 2.0, -8.5);
  const cabinFill = new THREE.PointLight(0xfff5e4, 0.85, 3.8);
  cabinFill.position.set(0, 1.48, 0.2);
  scene.add(hemi, sun, rim, frontFill, rearFill, cabinFill);

  // Clean sunlit coastal asphalt turntable pad (pushed down lightly inside UI-free frame)
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(28, 64),
    new THREE.MeshStandardMaterial({ color: 0x3b424d, roughness: 0.78, metalness: 0.08 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  const pad = new THREE.Mesh(
    new THREE.CylinderGeometry(3.45, 3.5, 0.03, 64),
    new THREE.MeshStandardMaterial({ color: 0x262b33, roughness: 0.62, metalness: 0.16 }),
  );
  pad.position.y = -0.015;
  pad.receiveShadow = true;
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(3.42, 0.018, 8, 72),
    new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xea580c, emissiveIntensity: 0.4 }),
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.002;
  scene.add(floor, pad, ring);

  const rig = createChidimaW166Preview();
  scene.add(rig.group);

  let spinWheels = false;
  let steerDemo = false;
  let autoRotate = false;
  let lightsOn = true;
  let activeAngle = W166_PREVIEW_ANGLES[1];

  const applyPreset = (preset: PreviewAnglePreset) => {
    activeAngle = preset;
    camera.fov = preset.fov ?? 44;
    camera.updateProjectionMatrix();
    camera.position.set(...preset.eye);
    controls.target.set(...preset.look);
    controls.update();
    if (preset.id === 'interior') {
      autoRotate = false;
      controls.autoRotate = false;
      btn360.textContent = '🔄 360° Turntable: OFF';
    }
    dock.querySelectorAll<HTMLButtonElement>('[data-angle]').forEach((b) => {
      b.style.background = b.dataset.angle === preset.id ? '#ea580c' : 'rgba(15, 23, 42, 0.88)';
    });
  };

  // Compact bottom dock so 100% of the SUV remains unobstructed across all 10 views
  const topBar = document.createElement('div');
  topBar.style.cssText =
    'position:fixed;top:10px;left:12px;right:12px;display:flex;align-items:center;justify-content:space-between;' +
    'padding:8px 14px;border-radius:12px;background:rgba(15,23,42,0.82);border:1px solid rgba(251,146,60,0.45);' +
    'color:#f8fafc;font-family:system-ui,-apple-system,sans-serif;z-index:20;';
  topBar.innerHTML = `
    <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
      <span style="font-size:11px;font-weight:800;letter-spacing:.08em;color:#fb923c">PHASE 3 · 3D PREVIEW</span>
      <span style="font-size:14px;font-weight:800">CHIDIMA — Mercedes-Benz ML 350 4MATIC (W166)</span>
      <span id="w166-status" style="font-size:11px;color:#86efac">Loading GLB…</span>
    </div>
    <div style="display:flex;align-items:center;gap:8px">
      <button id="btn-360" style="padding:6px 10px;border-radius:8px;border:1px solid #475569;background:#1e293b;color:#fff;font-weight:700;font-size:11px;cursor:pointer">🔄 360° Turntable: OFF</button>
      <button id="btn-wheels" style="padding:6px 10px;border-radius:8px;border:1px solid #475569;background:#1e293b;color:#fff;font-weight:700;font-size:11px;cursor:pointer">🛞 Spin & Steer: OFF</button>
      <button id="btn-lamps" style="padding:6px 10px;border-radius:8px;border:1px solid #475569;background:#1e293b;color:#fff;font-weight:700;font-size:11px;cursor:pointer">💡 Lights: ON</button>
      <a href="./" style="padding:6px 10px;border-radius:8px;border:1px solid #fb923c;background:rgba(234,88,12,0.22);color:#fed7aa;font-weight:700;text-decoration:none;font-size:11px">← Back to Game</a>
    </div>
  `;
  root.appendChild(topBar);

  const dock = document.createElement('div');
  dock.style.cssText =
    'position:fixed;bottom:10px;left:12px;right:12px;display:flex;flex-wrap:wrap;justify-content:center;gap:6px;' +
    'padding:8px 10px;border-radius:12px;background:rgba(15,23,42,0.84);border:1px solid rgba(148,163,184,0.35);' +
    'font-family:system-ui,-apple-system,sans-serif;z-index:20;';
  root.appendChild(dock);

  for (const preset of W166_PREVIEW_ANGLES) {
    const btn = document.createElement('button');
    btn.dataset.angle = preset.id;
    btn.textContent = preset.label;
    btn.style.cssText =
      'padding:6px 10px;border-radius:8px;border:1px solid rgba(148,163,184,0.35);' +
      'background:rgba(15,23,42,0.88);color:#f8fafc;font-size:11px;font-weight:700;cursor:pointer;';
    btn.addEventListener('click', () => applyPreset(preset));
    dock.appendChild(btn);
  }

  const btn360 = topBar.querySelector('#btn-360') as HTMLButtonElement;
  btn360.addEventListener('click', () => {
    autoRotate = !autoRotate;
    controls.autoRotate = autoRotate;
    controls.autoRotateSpeed = 2.2;
    btn360.textContent = `🔄 360° Turntable: ${autoRotate ? 'ON' : 'OFF'}`;
  });

  const btnWheels = topBar.querySelector('#btn-wheels') as HTMLButtonElement;
  btnWheels.addEventListener('click', () => {
    spinWheels = !spinWheels;
    steerDemo = spinWheels;
    btnWheels.textContent = `🛞 Spin & Steer: ${spinWheels ? 'ON' : 'OFF'}`;
  });

  const btnLamps = topBar.querySelector('#btn-lamps') as HTMLButtonElement;
  btnLamps.addEventListener('click', () => {
    lightsOn = !lightsOn;
    rig.setLamps(lightsOn, lightsOn);
    btnLamps.textContent = `💡 Lights: ${lightsOn ? 'ON' : 'OFF'}`;
  });

  const params = new URLSearchParams(location.search);
  const startId = params.get('view') || 'front-left';
  applyPreset(W166_PREVIEW_ANGLES.find((p) => p.id === startId) ?? activeAngle);
  if (params.get('spin') === '1') {
    autoRotate = true;
    controls.autoRotate = true;
    btn360.textContent = '🔄 360° Turntable: ON';
  }

  rig.ready.then(() => {
    const statusEl = topBar.querySelector('#w166-status');
    if (statusEl) statusEl.textContent = 'Ready ✓';
    rig.setLamps(lightsOn, lightsOn);
    rig.beams.forEach((b) => {
      b.visible = false;
    });
  });

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  let prev = performance.now();
  let tAccum = 0;
  const loop = (now: number) => {
    const dt = Math.min(0.05, (now - prev) / 1000);
    prev = now;
    tAccum += dt;
    if (spinWheels) {
      rig.setRoll(11, dt);
      rig.setSteer(steerDemo ? Math.sin(tAccum * 1.4) * 0.65 : 0);
    } else {
      const staticSteer = activeAngle.id === 'front-left' ? -0.22 : activeAngle.id === 'front-right' ? 0.22 : 0;
      rig.setSteer(staticSteer);
    }
    rig.beams.forEach((b) => {
      b.visible = false;
    });
    controls.update();
    renderer.render(scene, camera);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
