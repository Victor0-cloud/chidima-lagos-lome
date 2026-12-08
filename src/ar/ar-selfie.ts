import * as THREE from 'three';
import { createSnapChidima, createSnapUju } from '../photo/snap-characters';

export type ArCharacterMode = 'both' | 'chidima' | 'uju';
export type ArPoseId = 'wave' | 'peace' | 'cheer' | 'hero';
export type ArQualityTier = 'auto' | 'smooth' | 'balanced' | 'high';

export interface ArSelfieOptions {
  locationLabel: string;
  countryName: string;
  qualityTier: ArQualityTier;
  initialMode?: ArCharacterMode;
  initialWatermark?: boolean;
  onShutterSound?: () => void;
  onSaveToAlbum: (compactDataUrl: string) => void;
  onClose: () => void;
}

export interface CoverCropRect {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
}

/**
 * Computes source crop rectangle matching CSS `object-fit: cover` so video frames
 * never stretch or squish faces across portrait and landscape viewports.
 */
export function computeCoverCrop(
  srcW: number,
  srcH: number,
  dstW: number,
  dstH: number,
): CoverCropRect {
  const safeSrcW = Math.max(1, srcW);
  const safeSrcH = Math.max(1, srcH);
  const safeDstW = Math.max(1, dstW);
  const safeDstH = Math.max(1, dstH);

  const srcAspect = safeSrcW / safeSrcH;
  const dstAspect = safeDstW / safeDstH;

  if (srcAspect > dstAspect) {
    const sw = safeSrcH * dstAspect;
    const sx = (safeSrcW - sw) * 0.5;
    return { sx, sy: 0, sw, sh: safeSrcH };
  }

  const sh = safeSrcW / dstAspect;
  const sy = (safeSrcH - sh) * 0.5;
  return { sx: 0, sy, sw: safeSrcW, sh };
}

/**
 * Returns guaranteed non-overlapping X offsets for Chidima and Uju inside the AR rig.
 */
export function computeJointPlacementOffset(mode: ArCharacterMode): {
  chidimaX: number;
  ujuX: number;
  minGap: number;
} {
  if (mode === 'both') {
    return { chidimaX: -0.46, ujuX: 0.46, minGap: 0.92 };
  }
  return { chidimaX: 0, ujuX: 0, minGap: 0 };
}

/**
 * Composites the live camera frame (with object-fit: cover crop and optional front-camera
 * horizontal mirror) together with the synchronously rendered transparent WebGL canvas.
 */
export function composeSelfieFrame(opts: {
  video: CanvasImageSource;
  videoWidth: number;
  videoHeight: number;
  webglCanvas: HTMLCanvasElement;
  width: number;
  height: number;
  mirrorVideo: boolean;
  locationLabel?: string;
  includeWatermark?: boolean;
}): HTMLCanvasElement {
  const w = Math.max(2, Math.round(opts.width));
  const h = Math.max(2, Math.round(opts.height));
  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  const ctx = out.getContext('2d')!;

  const crop = computeCoverCrop(opts.videoWidth, opts.videoHeight, w, h);

  ctx.save();
  if (opts.mirrorVideo) {
    ctx.translate(w, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(opts.video, crop.sx, crop.sy, crop.sw, crop.sh, 0, 0, w, h);
  ctx.restore();

  // Draw the 3D characters over the real-world camera image (not mirrored so poses/hands stay natural)
  ctx.drawImage(opts.webglCanvas, 0, 0, w, h);

  // Optional subtle corner watermark only if requested for single-canvas calls
  if (opts.includeWatermark) {
    const cleanLoc = opts.locationLabel && !/lom[eé]/i.test(opts.locationLabel) ? opts.locationLabel : '';
    const stamp = cleanLoc ? `RIDE CHIMA · ${cleanLoc}` : 'RIDE CHIMA · LAGOS TO DAKAR';
    ctx.save();
    const fontSize = Math.max(13, Math.round(Math.min(w, h) * 0.025));
    ctx.font = `800 ${fontSize}px system-ui, -apple-system, sans-serif`;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'bottom';
    ctx.fillStyle = 'rgba(15, 23, 42, 0.58)';
    ctx.fillText(stamp, w - 16 + 1, h - 14 + 1);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
    ctx.fillText(stamp, w - 16, h - 14);
    ctx.restore();
  }

  return out;
}

/**
 * Renders the branded RIDE CHIMA · LAGOS TO DAKAR travel-poster photograph.
 * Places decorative borders, vehicle badge, and Cancer & Autism Awareness banners
 * in outer poster bands so the player's face, characters, and scenery are never covered.
 */
export function renderBrandedTravelPoster(
  baseCanvas: HTMLCanvasElement,
  opts: { locationLabel?: string } = {},
): HTMLCanvasElement {
  const srcW = Math.max(2, baseCanvas.width);
  const srcH = Math.max(2, baseCanvas.height);
  const minSide = Math.min(srcW, srcH);

  const sidePad = Math.max(16, Math.round(minSide * 0.04));
  const topBand = Math.max(66, Math.round(minSide * 0.145));
  const bottomBand = Math.max(82, Math.round(minSide * 0.175));

  const outW = srcW + sidePad * 2;
  const outH = srcH + topBand + bottomBand;

  const poster = document.createElement('canvas');
  poster.width = outW;
  poster.height = outH;
  const ctx = poster.getContext('2d')!;

  // 1. Travel-poster midnight-navy background + double gold border
  const bgGrad = ctx.createLinearGradient(0, 0, 0, outH);
  bgGrad.addColorStop(0, '#0a1526');
  bgGrad.addColorStop(0.5, '#132746');
  bgGrad.addColorStop(1, '#091120');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, outW, outH);

  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = Math.max(4, Math.round(minSide * 0.008));
  ctx.strokeRect(8, 8, outW - 16, outH - 16);

  ctx.strokeStyle = 'rgba(253, 224, 71, 0.45)';
  ctx.lineWidth = 2;
  ctx.strokeRect(15, 15, outW - 30, outH - 30);

  // 2. Top Header: RIDE CHIMA + LAGOS TO DAKAR + Stylized SUV Badge
  const titleSize = Math.max(20, Math.round(topBand * 0.37));
  const subSize = Math.max(12, Math.round(topBand * 0.21));
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#fde047';
  ctx.font = `900 ${titleSize}px system-ui, -apple-system, sans-serif`;
  ctx.fillText('RIDE CHIMA', sidePad + 4, 18);

  ctx.fillStyle = '#ffffff';
  ctx.font = `800 ${subSize}px system-ui, -apple-system, sans-serif`;
  ctx.fillText('LAGOS TO DAKAR – WEST AFRICA EXPEDITION', sidePad + 5, 18 + titleSize + 3);

  // Stylized Ride Chima Orange SUV badge on top-right
  const carW = Math.max(54, Math.round(topBand * 0.85));
  const carH = Math.round(carW * 0.46);
  const carX = outW - sidePad - carW - 4;
  const carY = Math.round((topBand - carH) * 0.5) + 4;
  ctx.save();
  ctx.fillStyle = '#f97316';
  ctx.strokeStyle = '#fde047';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(carX, carY + carH * 0.34, carW, carH * 0.46, 6);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.roundRect(carX + carW * 0.16, carY, carW * 0.62, carH * 0.42, 6);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#bae6fd';
  ctx.fillRect(carX + carW * 0.22, carY + 3, carW * 0.48, carH * 0.26);
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(carX + carW * 0.24, carY + carH * 0.84, carH * 0.18, 0, Math.PI * 2);
  ctx.arc(carX + carW * 0.76, carY + carH * 0.84, carH * 0.18, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 3. Center Photograph (completely unobstructed!)
  ctx.drawImage(baseCanvas, sidePad, topBand, srcW, srcH);
  ctx.strokeStyle = '#fde68a';
  ctx.lineWidth = 3;
  ctx.strokeRect(sidePad - 1.5, topBand - 1.5, srcW + 3, srcH + 3);

  // 4. Bottom Footer: SUPPORT CANCER AWARENESS & SUPPORT AUTISM AWARENESS
  const footTop = topBand + srcH + 10;
  const pillH = Math.max(26, Math.round(bottomBand * 0.36));
  const pillGap = 10;
  const pillW = Math.floor((srcW - pillGap) / 2);
  const pillFont = Math.max(10, Math.round(pillH * 0.4));

  // Cancer pill (Pink)
  ctx.fillStyle = '#fce7f3';
  ctx.strokeStyle = '#ec4899';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(sidePad, footTop, pillW, pillH, 999);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#9d174d';
  ctx.font = `900 ${pillFont}px system-ui, -apple-system, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('🎗️ SUPPORT CANCER AWARENESS', sidePad + pillW / 2, footTop + pillH / 2);

  // Autism pill (Blue)
  const rightX = sidePad + pillW + pillGap;
  ctx.fillStyle = '#e0f2fe';
  ctx.strokeStyle = '#0284c7';
  ctx.beginPath();
  ctx.roundRect(rightX, footTop, pillW, pillH, 999);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#075985';
  ctx.fillText('🧩 SUPPORT AUTISM AWARENESS', rightX + pillW / 2, footTop + pillH / 2);

  // Optional clean location line (strictly never Lomé)
  const rawLoc = (opts.locationLabel || '').trim();
  const safeLoc = rawLoc && !/lom[eé]/i.test(rawLoc) ? `📍 ${rawLoc} · ` : '';
  ctx.fillStyle = '#fde68a';
  ctx.font = `700 ${Math.max(10, Math.round(bottomBand * 0.18))}px system-ui, -apple-system, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText(
    `${safeLoc}RIDE CHIMA · LAGOS TO DAKAR`,
    outW / 2,
    footTop + pillH + Math.max(6, Math.round(bottomBand * 0.08)),
  );

  return poster;
}

/**
 * Downscales a full-resolution JPEG data URL to a storage-friendly size for TravelMemoryManager
 * so localStorage remains well within mobile quota limits.
 */
export function scaleDataUrlForMemory(
  dataUrl: string,
  maxSide = 540,
  quality = 0.78,
): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxSide / Math.max(img.width || 1, img.height || 1));
      const tw = Math.max(1, Math.round(img.width * scale));
      const th = Math.max(1, Math.round(img.height * scale));
      const c = document.createElement('canvas');
      c.width = tw;
      c.height = th;
      const ctx = c.getContext('2d');
      if (!ctx) {
        resolve(dataUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, tw, th);
      resolve(c.toDataURL('image/jpeg', quality));
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

function disposeObject3D(root: THREE.Object3D): void {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) mesh.geometry.dispose();
    if (!mesh.material) return;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const m of mats) {
      if (!m) continue;
      const std = m as THREE.MeshStandardMaterial;
      if (std.map) std.map.dispose();
      m.dispose();
    }
  });
}

export class ArSelfieController {
  private opts: ArSelfieOptions;
  private overlay: HTMLDivElement;
  private stageEl: HTMLDivElement;
  private videoEl: HTMLVideoElement;
  private canvasEl: HTMLCanvasElement;
  private previewPanel: HTMLDivElement;
  private previewImg: HTMLImageElement;
  private errorPanel: HTMLDivElement;
  private errorMsgEl: HTMLParagraphElement;
  private livePill: HTMLSpanElement;
  private flipBtn: HTMLButtonElement;
  private saveBtn: HTMLButtonElement;
  private shareBtn: HTMLButtonElement;
  private controlsDock: HTMLDivElement;

  private stream: MediaStream | null = null;
  private facingMode: 'user' | 'environment' = 'user';
  private videoDevices: MediaDeviceInfo[] = [];
  private activeDeviceIndex = -1;

  private renderer: THREE.WebGLRenderer | null = null;
  private scene: THREE.Scene | null = null;
  private camera: THREE.PerspectiveCamera | null = null;
  private rigGroup: THREE.Group | null = null;
  private chidimaGroup: THREE.Group | null = null;
  private ujuGroup: THREE.Group | null = null;

  private charMode: ArCharacterMode = 'both';
  private includeWatermark = true;
  private poseId: ArPoseId = 'wave';
  private rigOffsetX = 0;
  private rigOffsetY = -0.82;
  private rigScale = 1.0;
  private rigRotY = 0;

  private rafId = 0;
  private disposed = false;
  private startTime = performance.now();
  private lastBrandedUrl = '';
  private lastOriginalUrl = '';
  private lastCleanCameraUrl = '';
  private lastCartoonUrl = '';
  private lastGroupUrl = '';
  private exportMode: 'branded' | 'original' | 'cartoon' | 'group' = 'branded';
  private aiCompanion: 'both' | 'chidima' | 'uju' = 'both';
  private aiComposition: 'standing' | 'selfie' | 'celebration' | 'travel' = 'standing';
  private aiConsentGiven = false;
  private aiConverting = false;
  private savedCurrentShot = false;

  // Pointer drag & pinch state
  private activePointers = new Map<number, { x: number; y: number }>();
  private lastSinglePointer: { x: number; y: number } | null = null;
  private lastPinchDist = 0;

  private sizeSlider!: HTMLInputElement;
  private rotSlider!: HTMLInputElement;

  constructor(opts: ArSelfieOptions) {
    this.opts = opts;
    this.charMode = opts.initialMode ?? 'both';
    this.includeWatermark = opts.initialWatermark ?? true;
    this.overlay = this.buildOverlay();
    this.stageEl = this.overlay.querySelector('#ar-stage')!;
    this.videoEl = this.overlay.querySelector('#ar-video')!;
    this.canvasEl = this.overlay.querySelector('#ar-canvas')!;
    this.previewPanel = this.overlay.querySelector('#ar-preview-panel')!;
    this.previewImg = this.overlay.querySelector('#ar-preview-img')!;
    this.errorPanel = this.overlay.querySelector('#ar-error-panel')!;
    this.errorMsgEl = this.overlay.querySelector('#ar-error-msg')!;
    this.livePill = this.overlay.querySelector('#ar-live-pill')!;
    this.flipBtn = this.overlay.querySelector('#ar-btn-flip')!;
    this.saveBtn = this.overlay.querySelector('#ar-btn-save')!;
    this.shareBtn = this.overlay.querySelector('#ar-btn-share')!;
    this.controlsDock = this.overlay.querySelector('#ar-controls-dock')!;
    this.sizeSlider = this.overlay.querySelector('#ar-size-slider')!;
    this.rotSlider = this.overlay.querySelector('#ar-rot-slider')!;

    document.body.appendChild(this.overlay);
    this.bindEvents();
    this.initThreeScene();
    this.handleResize();
    void this.startCamera();
    this.startLoop();
  }

  private buildOverlay(): HTMLDivElement {
    const el = document.createElement('div');
    el.id = 'ar-selfie-overlay';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-label', 'Real-Life AR Selfie with Chidima and Uju');
    el.innerHTML = `
      <div id="ar-stage" class="ar-stage">
        <video id="ar-video" class="ar-video mirror" playsinline autoplay muted></video>
        <canvas id="ar-canvas" class="ar-canvas"></canvas>

        <div class="ar-top-bar">
          <div class="ar-top-left">
            <span id="ar-live-pill" class="ar-live-pill">● STARTING CAMERA</span>
            <span class="ar-loc-pill">📍 ${this.opts.locationLabel || this.opts.countryName}</span>
          </div>
          <div class="ar-top-right">
            <button type="button" id="ar-btn-flip" class="ar-icon-btn" title="Switch camera" aria-label="Switch camera">🔄</button>
            <button type="button" id="ar-btn-close" class="ar-close-btn" aria-label="Back to Game">← BACK TO GAME</button>
          </div>
        </div>

        <div id="ar-error-panel" class="ar-error-panel hidden">
          <div class="ar-error-card">
            <h3>📷 Camera Access Needed</h3>
            <p id="ar-error-msg">Please allow camera access to take a real-life selfie with Chidima &amp; Uju.</p>
            <div class="ar-error-actions">
              <button type="button" id="ar-btn-retry" class="ar-btn primary">Try Camera Again</button>
              <button type="button" id="ar-btn-err-close" class="ar-btn ghost">Back to Game</button>
            </div>
          </div>
        </div>

        <div id="ar-controls-dock" class="ar-controls-dock">
          <div class="ar-hint">Drag characters to move · Pinch or use sliders to resize &amp; rotate</div>

          <div class="ar-pill-row">
            <div class="ar-seg-group" role="group" aria-label="Character selection">
              <button type="button" class="ar-seg${this.charMode === 'both' ? ' on' : ''}" data-char="both">Both</button>
              <button type="button" class="ar-seg${this.charMode === 'chidima' ? ' on' : ''}" data-char="chidima">Chidima</button>
              <button type="button" class="ar-seg${this.charMode === 'uju' ? ' on' : ''}" data-char="uju">Uju</button>
            </div>
            <div class="ar-seg-group" role="group" aria-label="Character pose">
              <button type="button" class="ar-seg on" data-pose="wave">👋 Wave</button>
              <button type="button" class="ar-seg" data-pose="peace">✌️ Peace</button>
              <button type="button" class="ar-seg" data-pose="cheer">🎉 Cheer</button>
              <button type="button" class="ar-seg" data-pose="hero">⭐ Hero</button>
            </div>
            <button type="button" id="ar-btn-watermark" class="ar-mini-btn" aria-pressed="${this.includeWatermark ? 'true' : 'false'}">🏷️ Watermark: ${this.includeWatermark ? 'ON' : 'OFF'}</button>
          </div>

          <div class="ar-sliders-row">
            <label class="ar-slider-item">
              <span>Size</span>
              <input type="range" id="ar-size-slider" min="50" max="185" step="5" value="100" aria-label="Resize characters" />
            </label>
            <label class="ar-slider-item">
              <span>Rotate</span>
              <input type="range" id="ar-rot-slider" min="-180" max="180" step="5" value="0" aria-label="Rotate characters" />
            </label>
            <button type="button" id="ar-btn-reset" class="ar-mini-btn" title="Reset position">↺ Reset</button>
          </div>

          <div class="ar-shutter-row">
            <button type="button" id="ar-btn-shutter" class="ar-shutter-btn" aria-label="Take AR Selfie photo">
              <span class="ar-shutter-inner"></span>
            </button>
          </div>
        </div>

        <div id="ar-preview-panel" class="ar-preview-panel hidden">
          <div class="ar-preview-card">
            <div class="ar-preview-top">
              <span class="ar-preview-title">📸 Selfie Studio Preview</span>
              <button type="button" id="ar-btn-preview-back" class="ar-close-btn">← BACK TO GAME</button>
            </div>
            <div class="ar-export-tabs four" role="group" aria-label="Photo export style">
              <button type="button" class="ar-export-tab on" data-export="branded">🎨 Branded Photo</button>
              <button type="button" class="ar-export-tab" data-export="original">📷 Original Photo</button>
              <button type="button" class="ar-export-tab" data-export="cartoon">✨ 2D Portrait</button>
              <button type="button" class="ar-export-tab" data-export="group">🤝 2D Group</button>
            </div>

            <div id="ar-ai-panel" class="ar-ai-panel hidden">
              <div class="ar-ai-row" id="ar-ai-comp-row">
                <button type="button" class="ar-mini-btn on" data-comp="standing">Standing</button>
                <button type="button" class="ar-mini-btn" data-comp="selfie">Selfie</button>
                <button type="button" class="ar-mini-btn" data-comp="celebration">Celebrate</button>
                <button type="button" class="ar-mini-btn" data-comp="travel">Travel</button>
              </div>
              <div class="ar-ai-row hidden" id="ar-ai-companion-row">
                <button type="button" class="ar-mini-btn on" data-ai-char="both">With Both</button>
                <button type="button" class="ar-mini-btn" data-ai-char="chidima">Chidima</button>
                <button type="button" class="ar-mini-btn" data-ai-char="uju">Uju</button>
              </div>
              <div id="ar-ai-consent" class="ar-ai-consent hidden">
                <span>🔒 Convert your photo once with AI? Original photo stays safe and is never stored.</span>
                <button type="button" id="ar-btn-ai-consent" class="ar-btn primary">✅ Allow &amp; Convert</button>
              </div>
              <div id="ar-ai-status" class="ar-ai-status hidden"></div>
              <button type="button" id="ar-btn-ai-regen" class="ar-mini-btn hidden">🔁 Regenerate 2D Illustration</button>
            </div>

            <img id="ar-preview-img" alt="AR Selfie preview with Chidima and Uju" />
            <div class="ar-preview-actions">
              <button type="button" id="ar-btn-retake" class="ar-btn ghost">🔄 RETAKE PHOTO</button>
              <button type="button" id="ar-btn-save" class="ar-btn amber">💾 SAVE PHOTO</button>
              <button type="button" id="ar-btn-download" class="ar-btn slate">⬇️ DOWNLOAD</button>
              <button type="button" id="ar-btn-share" class="ar-btn primary">📤 SHARE PHOTO</button>
            </div>
          </div>
        </div>
      </div>
    `;
    return el;
  }

  private initThreeScene(): void {
    const dprCap =
      this.opts.qualityTier === 'smooth'
        ? 1.1
        : this.opts.qualityTier === 'balanced'
          ? 1.4
          : Math.min(2, window.devicePixelRatio || 1);

    const renderer = new THREE.WebGLRenderer({
      canvas: this.canvasEl,
      alpha: true,
      antialias: this.opts.qualityTier !== 'smooth',
      preserveDrawingBuffer: false,
      powerPreference: 'high-performance',
    });
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(dprCap);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer = renderer;

    const scene = new THREE.Scene();
    this.scene = scene;

    const cam = new THREE.PerspectiveCamera(42, 1, 0.1, 40);
    cam.position.set(0, 0.15, 3.7);
    cam.lookAt(0, 0, 0);
    this.camera = cam;

    // Natural outdoor/studio fill lighting so character edges blend smoothly over camera feed
    const hemi = new THREE.HemisphereLight(0xf8fafc, 0x92400e, 1.25);
    const key = new THREE.DirectionalLight(0xfffbeb, 1.55);
    key.position.set(2.8, 4.8, 4.6);
    const rim = new THREE.DirectionalLight(0xfef08a, 0.75);
    rim.position.set(-3.2, 3.0, -3.5);
    scene.add(hemi, key, rim);

    const rig = new THREE.Group();
    this.rigGroup = rig;

    const chidima = createSnapChidima();
    const uju = createSnapUju();
    this.chidimaGroup = chidima;
    this.ujuGroup = uju;
    rig.add(chidima, uju);
    scene.add(rig);

    this.applyCharacterLayout();
  }

  private applyCharacterLayout(): void {
    if (!this.rigGroup || !this.chidimaGroup || !this.ujuGroup) return;
    const offsets = computeJointPlacementOffset(this.charMode);

    this.chidimaGroup.visible = this.charMode === 'both' || this.charMode === 'chidima';
    this.ujuGroup.visible = this.charMode === 'both' || this.charMode === 'uju';

    this.chidimaGroup.position.set(offsets.chidimaX, 0, 0);
    this.chidimaGroup.rotation.y = this.charMode === 'both' ? 0.12 : 0;

    this.ujuGroup.position.set(offsets.ujuX, 0, this.charMode === 'both' ? 0.04 : 0);
    this.ujuGroup.rotation.y = this.charMode === 'both' ? -0.12 : 0;

    this.rigGroup.position.set(this.rigOffsetX, this.rigOffsetY, 0);
    this.rigGroup.scale.setScalar(this.rigScale);
    this.rigGroup.rotation.y = this.rigRotY;
  }

  private updateCharacterPose(elapsedSec: number): void {
    const breathe = Math.sin(elapsedSec * 2.4) * 0.02;
    const waveCycle = Math.sin(elapsedSec * 4.5);

    if (this.ujuGroup?.visible) {
      const head = this.ujuGroup.getObjectByName('head-pivot');
      const armWave = this.ujuGroup.getObjectByName('arm-wave');
      const armPeace = this.ujuGroup.getObjectByName('arm-peace');

      if (head) {
        head.rotation.z = this.poseId === 'cheer' ? 0.08 + breathe : 0.04 + breathe * 0.6;
        head.rotation.y = this.poseId === 'peace' ? -0.08 : 0.03 * Math.sin(elapsedSec * 1.4);
      }
      if (armWave) {
        armWave.rotation.z =
          this.poseId === 'wave'
            ? -0.95 + waveCycle * 0.22
            : this.poseId === 'cheer'
              ? -2.2 + waveCycle * 0.14
              : -0.55;
      }
      if (armPeace) {
        armPeace.rotation.z = this.poseId === 'peace' ? 0.08 : this.poseId === 'hero' ? -0.12 : 0;
        armPeace.rotation.x = this.poseId === 'cheer' ? -0.35 : 0;
      }
    }

    if (this.chidimaGroup?.visible) {
      const head = this.chidimaGroup.getObjectByName('head-pivot');
      const armLeft = this.chidimaGroup.getObjectByName('arm-left');
      const armThumb = this.chidimaGroup.getObjectByName('arm-thumb');

      if (head) {
        head.rotation.z = this.poseId === 'cheer' ? -0.08 - breathe : -0.04 - breathe * 0.6;
        head.rotation.y = this.poseId === 'peace' ? 0.08 : -0.03 * Math.sin(elapsedSec * 1.4);
      }
      if (armLeft) {
        armLeft.rotation.z =
          this.poseId === 'cheer'
            ? -1.9 + waveCycle * 0.14
            : this.poseId === 'wave'
              ? -0.45 + waveCycle * 0.15
              : -0.25;
      }
      if (armThumb) {
        armThumb.rotation.z = this.poseId === 'hero' ? -0.1 : 0.05 * Math.sin(elapsedSec * 2);
      }
    }
  }

  private async startCamera(deviceId?: string): Promise<void> {
    this.errorPanel.classList.add('hidden');
    this.livePill.textContent = '● STARTING CAMERA';
    this.livePill.classList.remove('live', 'err');

    if (!window.isSecureContext) {
      this.showCameraError('Camera access requires an HTTPS connection (such as the production or Vercel Preview URL).');
      return;
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      this.showCameraError('This browser does not support camera access (getUserMedia). Try Google Chrome on Android or desktop.');
      return;
    }

    this.stopCameraTracks();

    const videoConstraints: MediaTrackConstraints = deviceId
      ? { deviceId: { exact: deviceId }, width: { ideal: 1280 }, height: { ideal: 720 } }
      : { facingMode: { ideal: this.facingMode }, width: { ideal: 1280 }, height: { ideal: 720 } };

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: videoConstraints,
        audio: false,
      });
      if (this.disposed) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      this.stream = stream;
      this.videoEl.srcObject = stream;
      await this.videoEl.play().catch(() => {});

      const track = stream.getVideoTracks()[0];
      const settings = track?.getSettings?.();
      if (settings?.facingMode === 'environment') {
        this.facingMode = 'environment';
      } else if (settings?.facingMode === 'user') {
        this.facingMode = 'user';
      }
      this.updateVideoMirror();

      this.livePill.textContent = '● CAMERA LIVE';
      this.livePill.classList.add('live');

      await this.refreshCameraList(settings?.deviceId);
    } catch (err) {
      this.showCameraError(this.describeCameraError(err));
    }
  }

  private async refreshCameraList(activeDeviceId?: string): Promise<void> {
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      this.videoDevices = devices.filter((d) => d.kind === 'videoinput');
      if (activeDeviceId) {
        const idx = this.videoDevices.findIndex((d) => d.deviceId === activeDeviceId);
        if (idx >= 0) this.activeDeviceIndex = idx;
      }
      const canFlip = this.videoDevices.length > 1 || /Android|iPhone|iPad/i.test(navigator.userAgent);
      this.flipBtn.style.display = canFlip ? 'inline-flex' : 'none';
    } catch {
      this.flipBtn.style.display = 'inline-flex';
    }
  }

  private describeCameraError(err: unknown): string {
    const name = (err as { name?: string })?.name || '';
    if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
      return 'Camera permission was denied. Please allow camera access in your browser site settings and tap "Try Camera Again".';
    }
    if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
      return 'No camera was detected on this device. Connect a webcam or try on a mobile phone.';
    }
    if (name === 'NotReadableError' || name === 'TrackStartError') {
      return 'Your camera is currently busy in another app. Close the other app and try again.';
    }
    return 'Unable to start the camera on this browser. Please check permissions and try again.';
  }

  private showCameraError(msg: string): void {
    this.livePill.textContent = '● CAMERA OFF';
    this.livePill.classList.remove('live');
    this.livePill.classList.add('err');
    this.errorMsgEl.textContent = msg;
    this.errorPanel.classList.remove('hidden');
  }

  private updateVideoMirror(): void {
    if (this.facingMode === 'user') {
      this.videoEl.classList.add('mirror');
    } else {
      this.videoEl.classList.remove('mirror');
    }
  }

  private stopCameraTracks(): void {
    if (this.stream) {
      this.stream.getTracks().forEach((t) => {
        try {
          t.stop();
        } catch {
          // ignore
        }
      });
      this.stream = null;
    }
    this.videoEl.srcObject = null;
  }

  private async switchCamera(): Promise<void> {
    if (this.videoDevices.length > 1) {
      this.activeDeviceIndex = (this.activeDeviceIndex + 1) % this.videoDevices.length;
      const next = this.videoDevices[this.activeDeviceIndex];
      const lbl = (next.label || '').toLowerCase();
      this.facingMode = lbl.includes('back') || lbl.includes('rear') || lbl.includes('environment')
        ? 'environment'
        : this.facingMode === 'user'
          ? 'environment'
          : 'user';
      await this.startCamera(next.deviceId);
    } else {
      this.facingMode = this.facingMode === 'user' ? 'environment' : 'user';
      await this.startCamera();
    }
  }

  private startLoop(): void {
    const tick = () => {
      if (this.disposed) return;
      const elapsed = (performance.now() - this.startTime) / 1000;
      this.updateCharacterPose(elapsed);
      if (this.renderer && this.scene && this.camera) {
        this.renderer.render(this.scene, this.camera);
      }
      this.rafId = window.requestAnimationFrame(tick);
    };
    this.rafId = window.requestAnimationFrame(tick);
  }

  private handleResize = (): void => {
    if (!this.renderer || !this.camera || this.disposed) return;
    const rect = this.stageEl.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width || window.innerWidth));
    const h = Math.max(1, Math.round(rect.height || window.innerHeight));
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  };

  private handleVisibilityChange = (): void => {
    if (document.hidden) {
      this.videoEl.pause();
    } else if (!this.disposed && this.stream) {
      void this.videoEl.play().catch(() => {});
    }
  };

  private captureSelfie(): void {
    if (!this.renderer || !this.scene || !this.camera) return;
    if (this.videoEl.readyState < 2 || !this.videoEl.videoWidth) {
      this.showCameraError('Camera feed is not ready yet. Please allow camera access first.');
      return;
    }

    this.opts.onShutterSound?.();

    // Flash feedback
    this.stageEl.classList.add('flash');
    window.setTimeout(() => this.stageEl.classList.remove('flash'), 180);

    // Synchronous render right before compositing guarantees no blank/black WebGL frame
    this.renderer.render(this.scene, this.camera);

    const rect = this.stageEl.getBoundingClientRect();
    const originalCanvas = composeSelfieFrame({
      video: this.videoEl,
      videoWidth: this.videoEl.videoWidth,
      videoHeight: this.videoEl.videoHeight,
      webglCanvas: this.renderer.domElement,
      width: rect.width || window.innerWidth,
      height: rect.height || window.innerHeight,
      mirrorVideo: this.facingMode === 'user',
      locationLabel: this.opts.locationLabel || this.opts.countryName,
      includeWatermark: false,
    });

    const brandedCanvas = renderBrandedTravelPoster(originalCanvas, {
      locationLabel: this.opts.locationLabel || this.opts.countryName,
    });

    // Clean camera-only snapshot (no 3D overlay) so AI 2D conversion reads the real player clearly
    const cleanBlankWebgl = document.createElement('canvas');
    cleanBlankWebgl.width = 2;
    cleanBlankWebgl.height = 2;
    const cleanCameraCanvas = composeSelfieFrame({
      video: this.videoEl,
      videoWidth: this.videoEl.videoWidth,
      videoHeight: this.videoEl.videoHeight,
      webglCanvas: cleanBlankWebgl,
      width: rect.width || window.innerWidth,
      height: rect.height || window.innerHeight,
      mirrorVideo: this.facingMode === 'user',
      includeWatermark: false,
    });

    this.lastOriginalUrl = originalCanvas.toDataURL('image/jpeg', 0.9);
    this.lastBrandedUrl = brandedCanvas.toDataURL('image/jpeg', 0.9);
    this.lastCleanCameraUrl = cleanCameraCanvas.toDataURL('image/jpeg', 0.9);
    this.lastCartoonUrl = '';
    this.lastGroupUrl = '';
    this.exportMode = this.includeWatermark ? 'branded' : 'original';
    this.savedCurrentShot = false;
    this.saveBtn.disabled = false;
    this.saveBtn.textContent = '💾 SAVE PHOTO';

    this.syncExportPreview();
    this.previewPanel.classList.remove('hidden');
    this.controlsDock.classList.add('hidden');
  }

  private activeExportUrl(): string {
    if (this.exportMode === 'original') return this.lastOriginalUrl;
    if (this.exportMode === 'cartoon') return this.lastCartoonUrl || this.lastBrandedUrl;
    if (this.exportMode === 'group') return this.lastGroupUrl || this.lastBrandedUrl;
    return this.lastBrandedUrl;
  }

  private syncExportPreview(): void {
    this.previewImg.src = this.activeExportUrl();
    this.overlay.querySelectorAll<HTMLButtonElement>('[data-export]').forEach((b) => {
      b.classList.toggle('on', b.dataset.export === this.exportMode);
    });

    const aiPanel = this.overlay.querySelector('#ar-ai-panel');
    const compRow = this.overlay.querySelector('#ar-ai-companion-row');
    const consentEl = this.overlay.querySelector('#ar-ai-consent');
    const statusEl = this.overlay.querySelector('#ar-ai-status');
    const regenBtn = this.overlay.querySelector('#ar-btn-ai-regen');

    const isAi = this.exportMode === 'cartoon' || this.exportMode === 'group';
    aiPanel?.classList.toggle('hidden', !isAi);
    compRow?.classList.toggle('hidden', this.exportMode !== 'group');

    if (isAi) {
      const hasResult = this.exportMode === 'cartoon' ? !!this.lastCartoonUrl : !!this.lastGroupUrl;
      consentEl?.classList.toggle('hidden', this.aiConsentGiven || this.aiConverting);
      regenBtn?.classList.toggle('hidden', !hasResult || this.aiConverting);
      if (!this.aiConverting && hasResult) {
        statusEl?.classList.add('hidden');
      }
    }
  }

  private async runAiPortraitConversion(force = false): Promise<void> {
    if (this.aiConverting || !this.lastCleanCameraUrl) return;
    if (!this.aiConsentGiven) {
      this.syncExportPreview();
      return;
    }
    const aiMode = this.exportMode === 'group' ? 'group' : 'cartoon';
    if (!force && ((aiMode === 'cartoon' && this.lastCartoonUrl) || (aiMode === 'group' && this.lastGroupUrl))) {
      this.syncExportPreview();
      return;
    }

    const statusEl = this.overlay.querySelector('#ar-ai-status') as HTMLElement | null;
    this.aiConverting = true;
    this.syncExportPreview();
    if (statusEl) {
      statusEl.className = 'ar-ai-status loading';
      statusEl.textContent =
        aiMode === 'group'
          ? '⏳ Illustrating you alongside Chidima & Uju (6–12s)...'
          : '⏳ Converting your photo into a 2D cartoon portrait...';
      statusEl.classList.remove('hidden');
    }

    try {
      const { convertPlayerPortrait } = await import('./portrait-converter');
      const res = await convertPlayerPortrait({
        sourceDataUrl: this.lastCleanCameraUrl,
        mode: aiMode,
        companion: this.aiCompanion,
        composition: this.aiComposition,
        locationLabel: this.opts.locationLabel || this.opts.countryName,
      });
      if (aiMode === 'group') this.lastGroupUrl = res.brandedPosterUrl;
      else this.lastCartoonUrl = res.brandedPosterUrl;
      if (statusEl) statusEl.classList.add('hidden');
    } catch (err) {
      if (statusEl) {
        statusEl.className = 'ar-ai-status err';
        statusEl.textContent =
          err instanceof Error
            ? `${err.message} (Your Original & Branded photos remain ready.)`
            : 'Conversion failed. Original & Branded photos remain ready.';
        statusEl.classList.remove('hidden');
      }
    } finally {
      this.aiConverting = false;
      this.savedCurrentShot = false;
      this.saveBtn.disabled = false;
      this.saveBtn.textContent = '💾 SAVE PHOTO';
      this.syncExportPreview();
    }
  }

  private async saveToAlbum(): Promise<void> {
    const url = this.activeExportUrl();
    if (!url || this.savedCurrentShot) return;
    this.savedCurrentShot = true;
    this.saveBtn.disabled = true;
    this.saveBtn.textContent = '⏳ Saving...';
    const compact = await scaleDataUrlForMemory(url, 580, 0.8);
    this.opts.onSaveToAlbum(compact);
    this.saveBtn.textContent = '✅ SAVED!';
  }

  private downloadShot(): void {
    const url = this.activeExportUrl();
    if (!url) return;
    const a = document.createElement('a');
    a.href = url;
    a.download = `ride-chima-${this.exportMode}-${Date.now()}.jpg`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  private async shareShot(): Promise<void> {
    const url = this.activeExportUrl();
    if (!url) return;
    try {
      const res = await fetch(url);
      const blob = await res.blob();
      const file = new File([blob], `ride-chima-${this.exportMode}.jpg`, { type: 'image/jpeg' });
      const nav = navigator as Navigator & {
        canShare?: (data: ShareData) => boolean;
      };
      if (nav.share && (!nav.canShare || nav.canShare({ files: [file] }))) {
        await nav.share({
          title: 'RIDE CHIMA · LAGOS TO DAKAR',
          text: 'RIDE CHIMA — Lagos to Dakar! Support Cancer & Autism Awareness.',
          files: [file],
        });
        return;
      }
    } catch (err) {
      if ((err as { name?: string })?.name === 'AbortError') return;
    }
    this.downloadShot();
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('orientationchange', this.handleResize);
    document.addEventListener('visibilitychange', this.handleVisibilityChange);

    this.overlay.querySelector('#ar-btn-close')?.addEventListener('click', () => this.close());
    this.overlay.querySelector('#ar-btn-preview-back')?.addEventListener('click', () => this.close());
    this.overlay.querySelector('#ar-btn-err-close')?.addEventListener('click', () => this.close());

    this.overlay.querySelectorAll<HTMLButtonElement>('[data-export]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextMode = btn.dataset.export;
        this.exportMode =
          nextMode === 'original' || nextMode === 'cartoon' || nextMode === 'group' ? nextMode : 'branded';
        this.savedCurrentShot = false;
        this.saveBtn.disabled = false;
        this.saveBtn.textContent = '💾 SAVE PHOTO';
        this.syncExportPreview();
        if ((this.exportMode === 'cartoon' || this.exportMode === 'group') && this.aiConsentGiven) {
          void this.runAiPortraitConversion(false);
        }
      });
    });

    this.overlay.querySelector('#ar-btn-ai-consent')?.addEventListener('click', () => {
      this.aiConsentGiven = true;
      void this.runAiPortraitConversion(true);
    });

    this.overlay.querySelector('#ar-btn-ai-regen')?.addEventListener('click', () => {
      void this.runAiPortraitConversion(true);
    });

    this.overlay.querySelectorAll<HTMLButtonElement>('[data-comp]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const c = btn.dataset.comp;
        this.aiComposition =
          c === 'selfie' || c === 'celebration' || c === 'travel' ? c : 'standing';
        this.overlay.querySelectorAll('[data-comp]').forEach((b) => b.classList.toggle('on', b === btn));
      });
    });

    this.overlay.querySelectorAll<HTMLButtonElement>('[data-ai-char]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const ch = btn.dataset.aiChar;
        this.aiCompanion = ch === 'chidima' || ch === 'uju' ? ch : 'both';
        this.overlay.querySelectorAll('[data-ai-char]').forEach((b) => b.classList.toggle('on', b === btn));
      });
    });
    this.overlay.querySelector('#ar-btn-retry')?.addEventListener('click', () => void this.startCamera());
    this.flipBtn.addEventListener('click', () => void this.switchCamera());
    this.overlay.querySelector('#ar-btn-shutter')?.addEventListener('click', () => this.captureSelfie());

    this.overlay.querySelector('#ar-btn-retake')?.addEventListener('click', () => {
      this.previewPanel.classList.add('hidden');
      this.controlsDock.classList.remove('hidden');
    });
    this.saveBtn.addEventListener('click', () => void this.saveToAlbum());
    this.overlay.querySelector('#ar-btn-download')?.addEventListener('click', () => this.downloadShot());
    this.shareBtn.addEventListener('click', () => void this.shareShot());

    // Optional Ride Chidima watermark toggle
    const wmBtn = this.overlay.querySelector<HTMLButtonElement>('#ar-btn-watermark');
    wmBtn?.addEventListener('click', () => {
      this.includeWatermark = !this.includeWatermark;
      wmBtn.textContent = `🏷️ Watermark: ${this.includeWatermark ? 'ON' : 'OFF'}`;
      wmBtn.setAttribute('aria-pressed', this.includeWatermark ? 'true' : 'false');
    });

    // Character selector
    this.overlay.querySelectorAll<HTMLButtonElement>('[data-char]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.charMode = (btn.dataset.char as ArCharacterMode) || 'both';
        this.overlay.querySelectorAll('[data-char]').forEach((b) => b.classList.toggle('on', b === btn));
        this.applyCharacterLayout();
      });
    });

    // Pose selector
    this.overlay.querySelectorAll<HTMLButtonElement>('[data-pose]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.poseId = (btn.dataset.pose as ArPoseId) || 'wave';
        this.overlay.querySelectorAll('[data-pose]').forEach((b) => b.classList.toggle('on', b === btn));
      });
    });

    // Size & Rotate sliders + Reset
    this.sizeSlider.addEventListener('input', () => {
      this.rigScale = Number(this.sizeSlider.value) / 100;
      this.applyCharacterLayout();
    });
    this.rotSlider.addEventListener('input', () => {
      this.rigRotY = (Number(this.rotSlider.value) * Math.PI) / 180;
      this.applyCharacterLayout();
    });
    this.overlay.querySelector('#ar-btn-reset')?.addEventListener('click', () => {
      this.rigOffsetX = 0;
      this.rigOffsetY = -0.82;
      this.rigScale = 1.0;
      this.rigRotY = 0;
      this.sizeSlider.value = '100';
      this.rotSlider.value = '0';
      this.applyCharacterLayout();
    });

    // Pointer drag & two-finger pinch-to-zoom on AR canvas
    this.canvasEl.addEventListener('pointerdown', (e) => {
      this.canvasEl.setPointerCapture(e.pointerId);
      this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.activePointers.size === 1) {
        this.lastSinglePointer = { x: e.clientX, y: e.clientY };
      } else if (this.activePointers.size === 2) {
        const pts = [...this.activePointers.values()];
        this.lastPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        this.lastSinglePointer = null;
      }
    });

    this.canvasEl.addEventListener('pointermove', (e) => {
      if (!this.activePointers.has(e.pointerId)) return;
      this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (this.activePointers.size === 1 && this.lastSinglePointer) {
        const dx = e.clientX - this.lastSinglePointer.x;
        const dy = e.clientY - this.lastSinglePointer.y;
        this.lastSinglePointer = { x: e.clientX, y: e.clientY };

        const h = Math.max(240, this.stageEl.clientHeight || window.innerHeight);
        const worldPerPx = 2.9 / h;
        this.rigOffsetX = THREE.MathUtils.clamp(this.rigOffsetX + dx * worldPerPx, -1.65, 1.65);
        this.rigOffsetY = THREE.MathUtils.clamp(this.rigOffsetY - dy * worldPerPx, -1.55, 0.95);
        this.applyCharacterLayout();
      } else if (this.activePointers.size === 2) {
        const pts = [...this.activePointers.values()];
        const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        if (this.lastPinchDist > 10 && dist > 10) {
          const factor = dist / this.lastPinchDist;
          this.rigScale = THREE.MathUtils.clamp(this.rigScale * factor, 0.5, 1.85);
          this.sizeSlider.value = String(Math.round(this.rigScale * 100));
          this.applyCharacterLayout();
        }
        this.lastPinchDist = dist;
      }
    });

    const releasePointer = (e: PointerEvent) => {
      this.activePointers.delete(e.pointerId);
      if (this.activePointers.size === 1) {
        const remaining = [...this.activePointers.values()][0];
        this.lastSinglePointer = { x: remaining.x, y: remaining.y };
      } else {
        this.lastSinglePointer = null;
      }
      this.lastPinchDist = 0;
    };
    this.canvasEl.addEventListener('pointerup', releasePointer);
    this.canvasEl.addEventListener('pointercancel', releasePointer);
  }

  public close(): void {
    if (this.disposed) return;
    this.disposed = true;
    window.cancelAnimationFrame(this.rafId);

    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('orientationchange', this.handleResize);
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);

    this.stopCameraTracks();

    if (this.scene) {
      disposeObject3D(this.scene);
      this.scene.clear();
      this.scene = null;
    }
    if (this.renderer) {
      this.renderer.dispose();
      this.renderer.forceContextLoss();
      this.renderer = null;
    }

    this.overlay.remove();
    this.opts.onClose();
  }
}
