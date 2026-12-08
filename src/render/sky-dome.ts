import * as THREE from 'three';
import type { SkySample } from './sky';

/** Weather inputs for the sky dome (all 0..1). Omitted = clear sky, exactly as before. */
export interface SkyWeather {
  cloud: number;
  storm: number;
  dust: number;
  flash: number;
}

export interface SkyRig {
  group: THREE.Group;
  update: (sky: SkySample, x: number, y: number, z: number, time: number, dt: number, weather?: SkyWeather) => void;
}

interface CloudPuff {
  sprite: THREE.Sprite;
  baseAngle: number;
  dist: number;
  alt: number;
  speed: number;
  driftX: number;
  driftZ: number;
  scaleW: number;
  scaleH: number;
}

const SKY_VERT = /* glsl */ `
  varying vec3 vWorldDir;
  void main() {
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vWorldDir = normalize(position);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const SKY_FRAG = /* glsl */ `
  precision highp float;
  varying vec3 vWorldDir;

  uniform vec3 uZenith;
  uniform vec3 uMid;
  uniform vec3 uHorizon;
  uniform vec3 uSunColor;
  uniform vec3 uSunDir;
  uniform float uNight;
  uniform float uTime;
  uniform float uCloud;
  uniform float uStorm;
  uniform float uDust;
  uniform float uFlash;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.52;
    mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 5; i++) {
      v += a * noise(p);
      p = rot * p * 2.06 + vec2(13.7, 7.3);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 dir = normalize(vWorldDir);
    float up = clamp(dir.y, -0.25, 1.0);

    // Multi-band West African atmospheric sky gradient
    float hBand = smoothstep(-0.04, 0.22, up);
    float zBand = smoothstep(0.14, 0.88, up);
    vec3 skyCol = mix(uHorizon, uMid, hBand);
    skyCol = mix(skyCol, uZenith, zBand);

    // Warm Harmattan / coastal horizon glow & below-horizon earth bounce
    float horizonBand = exp(-abs(up) * 9.5);
    skyCol = mix(skyCol, uHorizon * 1.04, horizonBand * 0.45 * (1.0 - uNight * 0.7));
    if (up < 0.0) {
      vec3 earthBounce = mix(uHorizon * 0.82, vec3(0.06, 0.08, 0.13), uNight);
      skyCol = mix(uHorizon, earthBounce, clamp(-up * 5.0, 0.0, 1.0));
    }

    // Solar disc & Mie forward-scatter halo
    vec3 sDir = normalize(uSunDir);
    float sunAmt = max(dot(dir, sDir), 0.0);
    float mie = pow(sunAmt, 7.0) * 0.34 + pow(sunAmt, 48.0) * 0.48;
    float disc = smoothstep(0.9986, 0.9995, sunAmt);
    float dayVis = clamp(1.0 - uNight * 1.1, 0.0, 1.0) * (1.0 - uCloud * 0.85) * (1.0 - uDust * 0.55);
    skyCol += uSunColor * (mie * dayVis + disc * 1.6 * dayVis);

    // Procedural drifting tropical cumulus & trade-wind cloud deck above horizon
    if (up > 0.015) {
      vec2 skyUv = dir.xz / (up + 0.16);
      vec2 wind = vec2(uTime * 0.018, uTime * 0.009);
      float baseShape = fbm(skyUv * 0.85 + wind);
      float detail = fbm(skyUv * 2.35 + wind * 1.65 - vec2(baseShape * 0.45));
      float billow = baseShape * 0.68 + detail * 0.32;
      float density = smoothstep(0.47 - uCloud * 0.42, 0.78 - uCloud * 0.3, billow);
      // Fade clouds gently toward the lowest horizon haze
      float horizonFade = smoothstep(0.02, 0.19, up);
      density *= horizonFade;

      // Directional sunlight gradient inside the cloud puffs (bright top, warm-cool shadow base)
      float sampleLit = fbm((skyUv + sDir.xz * 0.08) * 1.35 + wind * 1.2);
      float topLight = clamp(0.55 + (billow - sampleLit) * 2.4 + up * 0.25, 0.0, 1.0);
      vec3 cloudBright = mix(vec3(1.0, 0.985, 0.955), uSunColor * 1.06, clamp(uNight * 0.5 + 0.18, 0.0, 0.7));
      vec3 cloudShadow = mix(vec3(0.73, 0.79, 0.88), uHorizon * 0.78, 0.38);
      // Dusk & night cloud tinting
      cloudBright = mix(cloudBright, vec3(0.16, 0.21, 0.34), smoothstep(0.55, 0.95, uNight));
      cloudShadow = mix(cloudShadow, vec3(0.07, 0.10, 0.19), smoothstep(0.50, 0.95, uNight));

      // Rain & thunderstorm decks: heavy slate-grey undersides
      cloudBright = mix(cloudBright, vec3(0.62, 0.66, 0.72) * (1.0 - uNight * 0.7), uStorm);
      cloudShadow = mix(cloudShadow, vec3(0.26, 0.29, 0.35) * (1.0 - uNight * 0.6), uStorm);
      vec3 cloudCol = mix(cloudShadow, cloudBright, topLight);
      // Silver lining near sun
      cloudCol += uSunColor * pow(sunAmt, 10.0) * 0.32 * dayVis * (1.0 - density * 0.45);
      skyCol = mix(skyCol, cloudCol, density * mix(0.88, 0.97, uCloud));
    }
    // Harmattan: dusty veil washes the whole dome toward the horizon colour
    skyCol = mix(skyCol, uHorizon, uDust * 0.55 * smoothstep(-0.1, 0.9, 1.0 - up));
    // Lightning illuminates the cloud deck
    skyCol += vec3(0.85, 0.9, 1.0) * uFlash * (0.55 + 0.45 * up);

    // Subtle night stars
    if (uNight > 0.55 && up > 0.08 && uCloud < 0.85) {
      vec2 starGrid = floor(dir.xz / (up + 0.35) * 190.0);
      float starVal = hash(starGrid);
      if (starVal > 0.9965) {
        float twinkle = 0.65 + 0.35 * sin(uTime * 2.4 + starVal * 90.0);
        float starVis = smoothstep(0.55, 0.92, uNight) * smoothstep(0.08, 0.3, up);
        skyCol += vec3(0.88, 0.93, 1.0) * twinkle * starVis * 0.85;
      }
    }

    gl_FragColor = vec4(skyCol, 1.0);
  }
`;

export function createSkyEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const envScene = new THREE.Scene();
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: {
      uZenith: { value: new THREE.Color(0x1b62b5) },
      uMid: { value: new THREE.Color(0x52a6ec) },
      uHorizon: { value: new THREE.Color(0xf6dfc2) },
      uSunColor: { value: new THREE.Color(0xfff4dc) },
      uSunDir: { value: new THREE.Vector3(0.45, 0.76, 0.46).normalize() },
      uNight: { value: 0.02 },
      uTime: { value: 4.0 },
      uCloud: { value: 0 },
      uStorm: { value: 0 },
      uDust: { value: 0 },
      uFlash: { value: 0 },
    },
    vertexShader: SKY_VERT,
    fragmentShader: SKY_FRAG,
  });
  envScene.add(new THREE.Mesh(new THREE.SphereGeometry(60, 32, 20), mat));
  // Soft warm ground reflector so lower doors & wheel rims catch warm African road bounce
  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(58, 32),
    new THREE.MeshBasicMaterial({ color: 0xc98c58 }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -4;
  envScene.add(ground);

  const rt = pmrem.fromScene(envScene, 0.03);
  pmrem.dispose();
  mat.dispose();
  return rt.texture;
}

export function createSkyRig(): SkyRig {
  const group = new THREE.Group();
  group.name = 'west-africa-sky';

  const uniforms = {
    uZenith: { value: new THREE.Color(0x1b62b5) },
    uMid: { value: new THREE.Color(0x4da0e8) },
    uHorizon: { value: new THREE.Color(0xf4dfc4) },
    uSunColor: { value: new THREE.Color(0xfff0d2) },
    uSunDir: { value: new THREE.Vector3(0.42, 0.75, 0.5).normalize() },
    uNight: { value: 0.04 },
    uTime: { value: 0 },
    uCloud: { value: 0 },
    uStorm: { value: 0 },
    uDust: { value: 0 },
    uFlash: { value: 0 },
  };

  const domeMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms,
    vertexShader: SKY_VERT,
    fragmentShader: SKY_FRAG,
  });

  const dome = new THREE.Mesh(new THREE.SphereGeometry(460, 48, 32), domeMat);
  dome.renderOrder = -20;
  dome.frustumCulled = false;
  group.add(dome);

  // Foreground / mid-altitude 3D drifting cumulus billows around full 360° horizon
  const textures = [makeCumulusTexture(11), makeCumulusTexture(29), makeCumulusTexture(47)];
  const puffs: CloudPuff[] = [];
  const count = 20;
  for (let i = 0; i < count; i++) {
    const tex = textures[i % textures.length];
    const mat = new THREE.SpriteMaterial({
      map: tex,
      transparent: true,
      depthWrite: false,
      fog: false,
      opacity: 0.86,
    });
    const sprite = new THREE.Sprite(mat);
    sprite.renderOrder = -10;
    const baseAngle = (i / count) * Math.PI * 2 + (i % 3) * 0.14;
    const dist = 115 + (i % 5) * 38;
    const alt = 34 + (i % 4) * 14;
    const scaleW = 58 + (i % 4) * 20;
    const scaleH = scaleW * (0.42 + (i % 3) * 0.05);
    sprite.scale.set(scaleW, scaleH, 1);
    const x = Math.sin(baseAngle) * dist;
    const z = Math.cos(baseAngle) * dist;
    sprite.position.set(x, alt, z);
    group.add(sprite);
    puffs.push({
      sprite,
      baseAngle,
      dist,
      alt,
      speed: 2.2 + (i % 4) * 0.85,
      driftX: x,
      driftZ: z,
      scaleW,
      scaleH,
    });
  }

  const sunTint = new THREE.Color();
  const nightTint = new THREE.Color(0x283655);
  const white = new THREE.Color(0xffffff);
  const stormTint = new THREE.Color(0x5b6573);
  const dustTint = new THREE.Color(0xe2c79d);

  return {
    group,
    update: (sky, x, y, z, time, dt, weather) => {
      const wCloud = weather?.cloud ?? 0;
      const wStorm = weather?.storm ?? 0;
      const wDust = weather?.dust ?? 0;
      const wFlash = weather?.flash ?? 0;
      uniforms.uCloud.value = wCloud;
      uniforms.uStorm.value = wStorm;
      uniforms.uDust.value = wDust;
      uniforms.uFlash.value = wFlash;
      group.position.set(x, y, z);
      uniforms.uZenith.value.setHex(sky.zenith);
      uniforms.uMid.value.setHex(sky.sky);
      uniforms.uHorizon.value.setHex(sky.horizon);
      uniforms.uSunColor.value.setHex(sky.sun);
      uniforms.uNight.value = sky.night;
      uniforms.uTime.value = time;
      uniforms.uSunDir.value.set(22, Math.max(-14, sky.sunHeight + 18), 26).normalize();

      sunTint.setHex(sky.sun).lerp(white, 0.55);
      if (sky.night > 0.35) {
        sunTint.lerp(nightTint, Math.min(1, (sky.night - 0.35) / 0.6));
      }
      if (wStorm > 0) sunTint.lerp(stormTint, wStorm * 0.8);
      if (wDust > 0) sunTint.lerp(dustTint, wDust * 0.6);
      if (wFlash > 0) sunTint.lerp(white, wFlash);
      const alpha = Math.min(0.95, (sky.night > 0.7 ? 0.38 : 0.84) + wCloud * 0.1) * (1 - wDust * 0.55);

      for (let i = 0; i < puffs.length; i++) {
        const p = puffs[i];
        p.driftX += p.speed * dt;
        p.driftZ += p.speed * 0.42 * dt;
        if (p.driftX > 280) p.driftX -= 560;
        if (p.driftZ > 280) p.driftZ -= 560;
        const bob = Math.sin(time * 0.35 + i * 1.3) * 1.1;
        p.sprite.position.set(p.driftX, p.alt + bob, p.driftZ);
        p.sprite.material.color.copy(sunTint);
        p.sprite.material.opacity = alpha;
      }
    },
  };
}

/** Multi-puff soft radial-gradient cumulus texture with sunlit crown and shaded base. */
function makeCumulusTexture(seed: number): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const g = canvas.getContext('2d')!;
  g.clearRect(0, 0, w, h);

  const rand = (n: number) => {
    const v = Math.sin(seed * 91.7 + n * 127.1) * 43758.5453;
    return v - Math.floor(v);
  };

  // Soft shadowed base puffs first
  for (let i = 0; i < 16; i++) {
    const cx = 95 + rand(i * 3 + 1) * 322;
    const cy = 132 + rand(i * 3 + 2) * 44;
    const r = 44 + rand(i * 3 + 3) * 46;
    const grad = g.createRadialGradient(cx, cy + 8, r * 0.08, cx, cy, r);
    grad.addColorStop(0, 'rgba(196, 208, 226, 0.52)');
    grad.addColorStop(0.55, 'rgba(206, 216, 232, 0.24)');
    grad.addColorStop(1, 'rgba(206, 216, 232, 0)');
    g.fillStyle = grad;
    g.beginPath();
    g.arc(cx, cy, r, 0, Math.PI * 2);
    g.fill();
  }

  // Sunlit fluffy upper cumulus domes
  for (let i = 0; i < 22; i++) {
    const u = i / 21;
    const arch = Math.sin(u * Math.PI);
    const cx = 82 + u * 348 + (rand(i * 5 + 10) - 0.5) * 28;
    const cy = 136 - arch * 54 + (rand(i * 5 + 11) - 0.5) * 22;
    const r = 36 + arch * 44 + rand(i * 5 + 12) * 20;
    const grad = g.createRadialGradient(cx - r * 0.14, cy - r * 0.22, r * 0.05, cx, cy, r);
    grad.addColorStop(0, 'rgba(255, 253, 248, 0.72)');
    grad.addColorStop(0.45, 'rgba(252, 250, 245, 0.42)');
    grad.addColorStop(0.78, 'rgba(235, 240, 248, 0.12)');
    grad.addColorStop(1, 'rgba(235, 240, 248, 0)');
    g.fillStyle = grad;
    g.beginPath();
    g.arc(cx, cy, r, 0, Math.PI * 2);
    g.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
