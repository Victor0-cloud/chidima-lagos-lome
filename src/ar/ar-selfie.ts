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

  // Optional Ride Chidima keepsake watermark
  if (opts.includeWatermark !== false) {
    const stamp = opts.locationLabel ? `Ride Chidima · ${opts.locationLabel}` : 'Ride Chidima';
    ctx.save();
    const fontSize = Math.max(13, Math.round(Math.min(w, h) * 0.026));
    ctx.font = `700 ${fontSize}px system-ui, -apple-system, sans-serif`;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'bottom';
    ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
    ctx.fillText(stamp, w - 16 + 1, h - 14 + 1);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
    ctx.fillText(stamp, w - 16, h - 14);
    ctx.restore();
  }

  return out;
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
  private lastCapturedFullUrl = '';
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
            <button type="button" id="ar-btn-close" class="ar-close-btn" aria-label="Close AR Selfie">✕ Close</button>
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
            <img id="ar-preview-img" alt="AR Selfie preview with Chidima and Uju" />
            <div class="ar-preview-actions">
              <button type="button" id="ar-btn-retake" class="ar-btn ghost">🔄 Retake</button>
              <button type="button" id="ar-btn-save" class="ar-btn amber">🏆 Save to Album</button>
              <button type="button" id="ar-btn-download" class="ar-btn slate">⬇️ Download</button>
              <button type="button" id="ar-btn-share" class="ar-btn primary">📤 Share</button>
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
    const outCanvas = composeSelfieFrame({
      video: this.videoEl,
      videoWidth: this.videoEl.videoWidth,
      videoHeight: this.videoEl.videoHeight,
      webglCanvas: this.renderer.domElement,
      width: rect.width || window.innerWidth,
      height: rect.height || window.innerHeight,
      mirrorVideo: this.facingMode === 'user',
      locationLabel: this.opts.locationLabel || this.opts.countryName,
      includeWatermark: this.includeWatermark,
    });

    this.lastCapturedFullUrl = outCanvas.toDataURL('image/jpeg', 0.88);
    this.savedCurrentShot = false;
    this.saveBtn.disabled = false;
    this.saveBtn.textContent = '🏆 Save to Album';

    this.previewImg.src = this.lastCapturedFullUrl;
    this.previewPanel.classList.remove('hidden');
    this.controlsDock.classList.add('hidden');
  }

  private async saveToAlbum(): Promise<void> {
    if (!this.lastCapturedFullUrl || this.savedCurrentShot) return;
    this.savedCurrentShot = true;
    this.saveBtn.disabled = true;
    this.saveBtn.textContent = '⏳ Saving...';
    const compact = await scaleDataUrlForMemory(this.lastCapturedFullUrl, 540, 0.78);
    this.opts.onSaveToAlbum(compact);
    this.saveBtn.textContent = '✅ Saved!';
  }

  private downloadShot(): void {
    if (!this.lastCapturedFullUrl) return;
    const a = document.createElement('a');
    a.href = this.lastCapturedFullUrl;
    a.download = `ride-chidima-selfie-${Date.now()}.jpg`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  private async shareShot(): Promise<void> {
    if (!this.lastCapturedFullUrl) return;
    try {
      const res = await fetch(this.lastCapturedFullUrl);
      const blob = await res.blob();
      const file = new File([blob], 'ride-chidima-ar-selfie.jpg', { type: 'image/jpeg' });
      const nav = navigator as Navigator & {
        canShare?: (data: ShareData) => boolean;
      };
      if (nav.share && (!nav.canShare || nav.canShare({ files: [file] }))) {
        await nav.share({
          title: 'Ride Chidima AR Selfie',
          text: `Selfie with Chidima & Uju at ${this.opts.locationLabel || this.opts.countryName}!`,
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
    this.overlay.querySelector('#ar-btn-err-close')?.addEventListener('click', () => this.close());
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
