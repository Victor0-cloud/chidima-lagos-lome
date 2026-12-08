import * as THREE from 'three';
import type { WeatherLook } from './weather';

/**
 * GPU-side weather visuals:
 *  - rain streaks: one instanced draw call, positions wrapped around the camera entirely in the vertex shader
 *    (zero per-frame CPU work besides a few uniforms);
 *  - wet road sheen + puddle glints on materials tagged `userData.wetSurface`;
 *  - DOM colour-grade + lightning flash overlays (compositor-only, no extra render pass).
 */

const RAIN_VERT = /* glsl */ `
  attribute vec4 aSeed;
  uniform vec3 uCam;
  uniform vec3 uBox;
  uniform float uTime;
  uniform float uSpeed;
  uniform vec2 uWind;
  uniform float uLen;
  uniform float uWidth;
  varying float vAlpha;
  varying float vV;
  void main() {
    float spd = uSpeed * (0.82 + 0.36 * aSeed.w);
    vec3 p = aSeed.xyz * uBox;
    p.y -= uTime * spd;
    p.xz += uWind * uTime;
    vec3 lo = uCam - uBox * 0.5;
    p = mod(p - lo, uBox) + lo;
    vec3 dir = normalize(vec3(uWind.x, -spd, uWind.y));
    vec3 toCam = normalize(cameraPosition - p);
    vec3 side = normalize(cross(dir, toCam));
    float len = uLen * (0.75 + 0.5 * aSeed.w);
    vec3 world = p + side * position.x * uWidth - dir * position.y * len;
    float d = distance(p, cameraPosition);
    // Fade drops that are very close (avoid huge smears) or far (blend into fog)
    vAlpha = smoothstep(0.6, 2.4, d) * (1.0 - smoothstep(uBox.x * 0.32, uBox.x * 0.5, d));
    vV = position.y;
    gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.0);
  }
`;

const RAIN_FRAG = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  varying float vAlpha;
  varying float vV;
  void main() {
    float taper = sin(vV * 3.14159);
    gl_FragColor = vec4(uColor, uOpacity * vAlpha * taper);
  }
`;

interface WetMat {
  mat: THREE.MeshStandardMaterial;
  kind: 'road' | 'ground';
  baseRough: number;
  baseColor: THREE.Color;
  baseEnv: number;
}

export interface WeatherFx {
  update: (opts: {
    look: WeatherLook;
    wet: number;
    camera: THREE.Camera;
    time: number;
    dt: number;
    night: number;
    pixelRatio: number;
    maxPixelRatio: number;
    flash: number;
  }) => void;
  /** Number of rain drops drawn last frame (for perf notes / dev panel). */
  drawnDrops: () => number;
  /** Rescan scene for newly added wet surfaces (cheap, call after world builds). */
  collectSurfaces: () => void;
}

export function createWeatherFx(scene: THREE.Scene, overlayHost: HTMLElement, mobile: boolean): WeatherFx {
  const maxDrops = mobile ? 2600 : 7000;
  const quad = new THREE.InstancedBufferGeometry();
  quad.setAttribute(
    'position',
    new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3),
  );
  quad.setIndex([0, 1, 2, 0, 2, 3]);
  const seeds = new Float32Array(maxDrops * 4);
  // Deterministic layout so screenshots are stable.
  let s = 1234567;
  const rnd = () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
  for (let i = 0; i < maxDrops * 4; i++) seeds[i] = rnd();
  quad.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seeds, 4));
  quad.instanceCount = 0;

  const uniforms = {
    uCam: { value: new THREE.Vector3() },
    uBox: { value: new THREE.Vector3(44, 26, 44) },
    uTime: { value: 0 },
    uSpeed: { value: 17 },
    uWind: { value: new THREE.Vector2(1.6, 0.6) },
    uLen: { value: 0.9 },
    uWidth: { value: 0.03 },
    uColor: { value: new THREE.Color(0xdbe7f5) },
    uOpacity: { value: 0.0 },
  };
  const rainMat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: RAIN_VERT,
    fragmentShader: RAIN_FRAG,
    transparent: true,
    depthWrite: false,
    fog: false,
    // Streak winding depends on the billboard basis, so never cull either face.
    side: THREE.DoubleSide,
  });
  const rain = new THREE.Mesh(quad, rainMat);
  rain.frustumCulled = false;
  rain.renderOrder = 5;
  rain.name = 'weather-rain';
  rain.visible = false;
  scene.add(rain);

  // ---------- wet surfaces ----------
  const wetUniform = { value: 0 };
  const wetMats: WetMat[] = [];
  const seen = new Set<THREE.Material>();
  function collectSurfaces(): void {
    scene.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of mats) {
        if (!m || seen.has(m)) continue;
        seen.add(m);
        const tag = m.userData?.wetSurface as 'road' | 'ground' | undefined;
        if (!tag || !(m as THREE.MeshStandardMaterial).isMeshStandardMaterial) continue;
        const sm = m as THREE.MeshStandardMaterial;
        wetMats.push({ mat: sm, kind: tag, baseRough: sm.roughness, baseColor: sm.color.clone(), baseEnv: sm.envMapIntensity });
        if (tag === 'road' && sm.map) installPuddles(sm, wetUniform);
      }
    });
  }
  collectSurfaces();

  // ---------- DOM overlays ----------
  const grade = document.createElement('div');
  grade.className = 'wx-grade';
  const flashEl = document.createElement('div');
  flashEl.className = 'wx-flash';
  // Sit directly above the WebGL view and below the HUD.
  overlayHost.after(grade, flashEl);

  let drawn = 0;
  let lastWet = -1;
  let lastGrade = '';

  return {
    collectSurfaces,
    drawnDrops: () => drawn,
    update: ({ look, wet, camera, time, night, pixelRatio, maxPixelRatio, flash }) => {
      // Rain: cap by device class, scale with adaptive resolution, then by intensity.
      const prScale = Math.max(0.5, Math.min(1, pixelRatio / Math.max(1, maxPixelRatio)));
      drawn = Math.round(maxDrops * prScale * Math.min(1, look.rain));
      rain.visible = drawn > 8;
      quad.instanceCount = drawn;
      if (rain.visible) {
        uniforms.uCam.value.copy(camera.position);
        uniforms.uTime.value = time;
        uniforms.uSpeed.value = 15 + look.rain * 6;
        uniforms.uWind.value.set(1.2 + look.storm * 3.2, 0.5 + look.storm * 1.2);
        uniforms.uLen.value = 0.7 + look.rain * 0.55;
        uniforms.uOpacity.value = (0.26 + look.rain * 0.24) * (1 - night * 0.45) + flash * 0.35;
        uniforms.uColor.value.setHex(night > 0.6 ? 0x9fb3cf : 0xdbe7f5);
      }

      // Wet sheen (only touch materials when wetness actually moved).
      if (Math.abs(wet - lastWet) > 0.004) {
        lastWet = wet;
        wetUniform.value = wet;
        for (const w of wetMats) {
          if (w.kind === 'road') {
            w.mat.roughness = w.baseRough + (0.36 - w.baseRough) * wet;
            w.mat.color.copy(w.baseColor).multiplyScalar(1 - 0.3 * wet);
            w.mat.envMapIntensity = w.baseEnv * (1 + 0.9 * wet);
          } else {
            w.mat.roughness = w.baseRough + (0.78 - w.baseRough) * wet;
            w.mat.color.copy(w.baseColor).multiplyScalar(1 - 0.16 * wet);
          }
        }
      }

      // Colour grade: cool blue-grey for rain/storm, warm amber for Harmattan dust.
      const coolA = (look.storm * 0.16 + look.rain * 0.05) * (1 - night * 0.5);
      const warmA = look.dust * 0.24;
      const g = `${coolA.toFixed(3)}|${warmA.toFixed(3)}`;
      if (g !== lastGrade) {
        lastGrade = g;
        grade.style.background =
          warmA > coolA
            ? `rgba(214, 160, 92, ${warmA.toFixed(3)})`
            : `rgba(60, 80, 112, ${coolA.toFixed(3)})`;
        grade.style.mixBlendMode = warmA > coolA ? 'soft-light' : 'multiply';
        grade.style.opacity = warmA > 0.002 || coolA > 0.002 ? '1' : '0';
      }
      flashEl.style.opacity = flash > 0.01 ? (flash * 0.42).toFixed(3) : '0';
    },
  };
}

/** Adds cheap mirror-like puddle patches to a road material (one noise lookup in the fragment shader). */
function installPuddles(mat: THREE.MeshStandardMaterial, wet: { value: number }): void {
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uWet = wet;
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uWet;
        float wxHash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 45758.5453); }
        float wxNoise(vec2 p) {
          vec2 i = floor(p); vec2 f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(mix(wxHash(i), wxHash(i + vec2(1.0, 0.0)), u.x), mix(wxHash(i + vec2(0.0, 1.0)), wxHash(i + vec2(1.0, 1.0)), u.x), u.y);
        }`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        #ifdef USE_MAP
          float wxP = wxNoise(vec2(vMapUv.x * 4.0, vMapUv.y * 1.3)) * 0.65 + wxNoise(vec2(vMapUv.x * 11.0, vMapUv.y * 3.7)) * 0.35;
          float wxPuddle = smoothstep(0.6, 0.68, wxP) * smoothstep(0.35, 0.9, uWet);
          roughnessFactor = mix(roughnessFactor, 0.06, wxPuddle);
          diffuseColor.rgb *= 1.0 - 0.35 * wxPuddle;
        #endif`,
      );
  };
  mat.customProgramCacheKey = () => 'wx-puddles';
  mat.needsUpdate = true;
}
