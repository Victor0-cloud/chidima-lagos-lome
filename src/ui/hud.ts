import { speakVoice, unlockVoices } from '../audio/voice';
import { campaignLabel, formatUsd, TANK_LITRES } from '../core/economy';
import { formatClock, formatDay } from '../core/clock';
import type { DriveMode, GameState, SteerMode } from '../core/types';
import type { CircleStickOverlay } from '../vehicle/controls';
import { SCENARIOS } from '../scenarios/catalog';
import { ROAD_EVENTS } from '../scenarios/road-events';
import { FUEL_STOPS } from '../trip/legs';
import type { MinorEncounterCardData } from '../trip/roadside-encounters';
import { countryById } from '../world/countries';
import { landmarkPhotoUrl, ROAD_PHOTO_LANDMARKS } from '../world/landmark-photos';

export interface ChoiceButton {
  id: string;
  label: string;
  hint?: string;
  tone?: 'go' | 'alt' | 'warn';
}

export type CharityCause = 'cancer' | 'split' | 'autism';

export interface CardSceneVisual {
  theme: string;
  landmark: string;
  characterName?: string;
  characterRole?: string;
  shirtHex?: string;
  hatHex?: string;
  livePhotoUrl?: string;
}

export interface CardModel {
  kicker: string;
  title: string;
  speaker?: string;
  body: string;
  clock?: string;
  cash?: string;
  sceneVisual?: CardSceneVisual;
  timingMeter?: boolean;
  choices: ChoiceButton[];
}

export interface ToastAction {
  label: string;
  onClick: () => void;
}

export interface Hud {
  view: HTMLElement;
  setDriveHidden: (hidden: boolean) => void;
  setStats: (state: GameState, kmh: number, where: string) => void;
  drawMap: (z: number, goal: number, fuelZ?: number, heading?: number) => void;
  drawCircleOverlay: (stick: CircleStickOverlay | null, compass?: { label: string; angle: number } | null) => void;
  toast: (speaker: string, text: string, action?: ToastAction) => void;
  pilotNotice: (text: string, ms?: number) => void;
  showTitle: (opts: { continueSave: boolean }) => void;
  hideTitle: () => void;
  showCard: (card: CardModel) => void;
  hideCard: () => void;
  showMinorEncounter: (data: MinorEncounterCardData) => void;
  hideMinorEncounter: () => void;
  showCaption: (text: string) => void;
  showSub: (local: string, english: string, who?: 'chidima' | 'uju') => void;
  setPortraits: (faces: { chidima: string; uju: string }) => void;
  hideSub: () => void;
  setCharity: (cancer: number, autism: number, goalCancer: number, goalAutism: number) => void;
  setCoins: (coins: number, awareness: number, pulse?: boolean, pinkCoins?: number, blueCoins?: number) => void;
  setMusicTrackLabel: (label: string) => void;
  setCausePick: (cause: CharityCause) => void;
  setWaveVisible: (visible: boolean) => void;
  triggerHudWave: () => void;
  sampleTimingMeter: () => number;
  showPolaroid: (url: string, caption: string, sub: string) => void;
  setVitals: (morale: number, stamina: number, fatigue: number, stomach: number) => void;
  onPause: () => void;
  onRestart: () => void;
  burst: () => void;
  showShare: (url: string) => void;
  hideShare: () => void;
  hideCaption: () => void;
  setControlConfig: (steer: SteerMode, drive: DriveMode) => void;
  setAutoDriveVisual: (on: boolean) => void;
  setTurboVisual: (on: boolean) => void;
  setBoostMeter: (remainingSec: number, totalSec: number) => void;
  isToastBusy: () => boolean;
  showBoostReaction: (text: string) => void;
  openPadPicker: () => void;
  closePadPicker: () => void;
  isPickerOpen: () => boolean;
  openMenu: () => void;
  closeMenu: () => void;
  isMenuOpen: () => boolean;
  syncSettingsUi: (prefs: {
    musicMuted: boolean;
    musicVol: number;
    voiceMuted: boolean;
    voiceVol: number;
    sfxMuted: boolean;
    sfxVol: number;
    weatherAuto: boolean;
    graphicsQuality: 'auto' | 'smooth' | 'balanced' | 'high';
  }) => void;
  pads: {
    arrowUp: HTMLButtonElement;
    arrowDown: HTMLButtonElement;
    arrowLeft: HTMLButtonElement;
    arrowRight: HTMLButtonElement;
    footGas: HTMLButtonElement;
    footBrake: HTMLButtonElement;
    footLeft: HTMLButtonElement;
    footRight: HTMLButtonElement;
    joyZone: HTMLElement;
    joyBase: HTMLElement;
    joyKnob: HTMLElement;
    joyGlowL: HTMLElement;
    joyGlowR: HTMLElement;
    joyTurnL: SVGElement | null;
    joyTurnR: SVGElement | null;
    joyGas: HTMLButtonElement;
    joyBrake: HTMLButtonElement;
    smLeft: HTMLButtonElement;
    smRight: HTMLButtonElement;
    smBrake: HTMLButtonElement;
    smGo: HTMLButtonElement;
    wheelBase: HTMLElement;
    wheelKnob: HTMLElement;
    trotroTrack: HTMLElement;
    trotroPuck: HTMLElement;
    trotroLeft: HTMLButtonElement;
    trotroRight: HTMLButtonElement;
    trotroLeds: HTMLElement[];
    hornTop: HTMLButtonElement;
    hornPad: HTMLButtonElement;
    hop: HTMLButtonElement;
    rev: HTMLButtonElement;
    uturn: HTMLButtonElement;
    turbo: HTMLButtonElement;
    autoDrive: HTMLButtonElement;
    swap: HTMLButtonElement;
  };
  onStart: (steer: SteerMode, drive: DriveMode, fresh: boolean) => void;
  onConfigChange: (steer: SteerMode, drive: DriveMode) => void;
  onAutoDriveToggle: () => void;
  onRefuel: () => void;
  onWave: () => void;
  onCausePick: (cause: CharityCause) => void;
  onAlbumOpen: () => void;
  onCameraOpen: () => void;
  onArSelfieOpen: () => void;
  onChoice: (id: string) => void;
  onMusicToggle: () => void;
  onMusicVolChange: (vol: number) => void;
  onVoiceToggle: () => void;
  onVoiceVolChange: (vol: number) => void;
  onSfxToggle: () => void;
  onSfxVolChange: (vol: number) => void;
  onWeatherAutoToggle: () => void;
  onGraphicsQualityChange: (q: 'auto' | 'smooth' | 'balanced' | 'high') => void;
  onCoinStoreOpen: () => void;
  onCreditsOpen: () => void;
  onMenuOpenChange: (open: boolean) => void;
}

const STEER_NAMES: Record<SteerMode, string> = {
  circle: 'Trotro Pad',
  arrows: 'Arrows',
  wheel: 'Wheel',
  joystick: 'Joystick',
  slide: 'Road Slide',
  pedals: 'Foot Pedals',
};

const DRIVE_NAMES: Record<DriveMode, string> = {
  auto: 'Auto-Drive',
  hold: 'Hold to drive',
  'release-stop': 'Let go to stop',
  cruise: 'Tap to cruise',
};

const VALID_PAIRS: Record<SteerMode, DriveMode[]> = {
  circle: ['auto', 'hold'],
  arrows: ['auto', 'hold', 'release-stop', 'cruise'],
  wheel: ['auto', 'hold', 'release-stop'],
  joystick: ['auto', 'hold', 'release-stop'],
  slide: ['auto', 'hold', 'release-stop'],
  pedals: ['auto', 'hold', 'release-stop'],
};

function pairOk(st: SteerMode, dr: DriveMode): boolean {
  return (VALID_PAIRS[st] || []).includes(dr);
}

function nearestDrive(st: SteerMode, dr: DriveMode): DriveMode {
  if (pairOk(st, dr)) return dr;
  if (pairOk(st, 'auto')) return 'auto';
  if (pairOk(st, 'hold')) return 'hold';
  return VALID_PAIRS[st][0];
}

function barColor(val: number): string {
  if (val < 20) return '#dc2626';
  if (val < 45) return '#f59e0b';
  return '#16a34a';
}

let heroPortraitImg: HTMLImageElement | null = null;
const heroPortraitWaiters = new Set<() => void>();

export function portraitUrl(who: 'uju' | 'chidima'): string {
  const base = (import.meta as unknown as { env?: { BASE_URL?: string } }).env?.BASE_URL ?? '/';
  return `${base}photos/portrait-${who}.jpg`;
}

const characterPortraitCache: Partial<Record<'uju' | 'chidima', HTMLImageElement>> = {};
const characterPortraitWaiters: Record<'uju' | 'chidima', Set<() => void>> = {
  uju: new Set(),
  chidima: new Set(),
};

function ensureCharacterPortraitImage(who: 'uju' | 'chidima', onReady: () => void): HTMLImageElement | null {
  if (typeof Image === 'undefined') return null;
  let img = characterPortraitCache[who];
  if (!img) {
    img = new Image();
    characterPortraitCache[who] = img;
    img.onload = () => {
      characterPortraitWaiters[who].forEach((fn) => fn());
      characterPortraitWaiters[who].clear();
    };
    img.onerror = () => {
      if (characterPortraitCache[who] === img) delete characterPortraitCache[who];
      characterPortraitWaiters[who].clear();
    };
    img.src = portraitUrl(who);
  }
  if (img.complete && img.naturalWidth > 0) return img;
  characterPortraitWaiters[who].add(onReady);
  return null;
}

function ensureHeroPortraitImage(onReady: () => void): HTMLImageElement | null {
  if (typeof Image === 'undefined') return null;
  if (!heroPortraitImg) {
    const img = new Image();
    heroPortraitImg = img;
    img.onload = () => {
      heroPortraitWaiters.forEach((fn) => fn());
      heroPortraitWaiters.clear();
    };
    img.onerror = () => {
      if (heroPortraitImg === img) heroPortraitImg = null;
      heroPortraitWaiters.clear();
    };
    img.src = `${import.meta.env.BASE_URL}photos/ghana-jamestown-hero.jpg`;
  }
  if (heroPortraitImg.complete && heroPortraitImg.naturalWidth > 0) return heroPortraitImg;
  heroPortraitWaiters.add(onReady);
  return null;
}

function drawStyledPortrait(canvas: HTMLCanvasElement, isUju: boolean): void {
  const g = canvas.getContext('2d');
  if (!g) return;
  const w = canvas.width;
  const h = canvas.height;
  g.clearRect(0, 0, w, h);

  const who: 'uju' | 'chidima' = isUju ? 'uju' : 'chidima';
  const img = ensureCharacterPortraitImage(who, () => {
    drawStyledPortrait(canvas, isUju);
  });

  const cx = w * 0.5;
  const cy = h * 0.5;
  const rad = Math.min(w, h) * 0.46;

  g.save();
  g.beginPath();
  g.arc(cx, cy, rad, 0, Math.PI * 2);
  g.closePath();
  g.clip();

  if (img) {
    const iw = img.naturalWidth;
    const ih = img.naturalHeight;
    g.drawImage(img, 0, 0, iw, ih, cx - rad, cy - rad, rad * 2, rad * 2);
  } else {
    // Immediate vector fallback before image loads: Uju (purple bow + purple pants) vs Chidima (purple vest + rainbow braids)
    g.fillStyle = isUju ? '#7e22ce' : '#1e293b';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#ea580c';
    g.fillRect(cx - rad * 0.72, cy + rad * 0.22, rad * 1.44, rad * 0.9);
    g.fillStyle = '#9a5833';
    g.beginPath();
    g.arc(cx, cy + rad * 0.04, rad * 0.44, 0, Math.PI * 2);
    g.fill();
    const hairCols = ['#ec4899', '#f59e0b', '#22c55e', '#06b6d4', '#8b5cf6'];
    for (let i = 0; i < 7; i++) {
      g.fillStyle = hairCols[i % hairCols.length];
      g.beginPath();
      g.arc(cx - rad * 0.45 + i * rad * 0.15, cy - rad * 0.36, rad * 0.17, 0, Math.PI * 2);
      g.fill();
    }
    g.fillStyle = '#7e22ce';
    g.beginPath();
    g.arc(cx - rad * 0.16, cy + rad * 0.02, rad * 0.09, 0, Math.PI * 2);
    g.arc(cx + rad * 0.16, cy + rad * 0.02, rad * 0.09, 0, Math.PI * 2);
    g.fill();
  }
  g.restore();

  g.save();
  g.strokeStyle = isUju ? '#9333ea' : '#f97316';
  g.lineWidth = 3;
  g.beginPath();
  g.arc(cx, cy, rad - 0.5, 0, Math.PI * 2);
  g.stroke();
  g.strokeStyle = '#14233b';
  g.lineWidth = 1.6;
  g.beginPath();
  g.arc(cx, cy, rad + 1, 0, Math.PI * 2);
  g.stroke();
  g.restore();
}

function drawDuoPortrait(canvas: HTMLCanvasElement): void {
  const g = canvas.getContext('2d');
  if (!g) return;
  const w = canvas.width;
  const h = canvas.height;
  g.clearRect(0, 0, w, h);

  const img = ensureHeroPortraitImage(() => {
    drawDuoPortrait(canvas);
  });

  const cx = w * 0.5;
  const cy = h * 0.5;
  const rad = Math.min(w, h) * 0.46;

  g.save();
  g.beginPath();
  g.arc(cx, cy, rad, 0, Math.PI * 2);
  g.closePath();
  g.clip();
  if (img) {
    const iw = img.naturalWidth;
    const ih = img.naturalHeight;
    g.drawImage(img, iw * 0.18, ih * 0.09, iw * 0.64, ih * 0.36, cx - rad, cy - rad, rad * 2, rad * 2);
  } else {
    g.fillStyle = '#ea580c';
    g.fillRect(0, 0, w, h);
  }
  g.restore();

  g.save();
  g.strokeStyle = '#facc15';
  g.lineWidth = 2.8;
  g.beginPath();
  g.arc(cx, cy, rad - 0.5, 0, Math.PI * 2);
  g.stroke();
  g.restore();
}

function paintLocalNpcIcon(
  canvas: HTMLCanvasElement,
  roleText: string,
  customShirt?: string,
  customHat?: string,
): void {
  const g = canvas.getContext('2d');
  if (!g) return;
  const w = canvas.width;
  const h = canvas.height;
  g.clearRect(0, 0, w, h);

  const low = roleText.toLowerCase();
  let hatMain = customHat || '#facc15';
  let hatBand = '#111827';
  let shirt = customShirt || '#16a34a';
  if (!customShirt && (low.includes('fix') || low.includes('mechanic') || low.includes('car'))) {
    hatMain = '#2563eb';
    hatBand = '#dbeafe';
    shirt = '#1e3a8a';
  } else if (!customShirt && (low.includes('border') || low.includes('window') || low.includes('officer') || low.includes('papers'))) {
    hatMain = '#1e293b';
    hatBand = '#fbbf24';
    shirt = '#334155';
  } else if (!customShirt && (low.includes('pump') || low.includes('fuel') || low.includes('petrol'))) {
    hatMain = '#059669';
    hatBand = '#fef08a';
    shirt = '#065f46';
  } else if (!customShirt && low.includes('uncle')) {
    hatMain = '#991b1b';
    hatBand = '#fbbf24';
    shirt = '#7c2d12';
  }

  g.save();
  g.fillStyle = shirt;
  g.strokeStyle = '#14233b';
  g.lineWidth = 2.2;
  g.beginPath();
  g.roundRect(6, h - 20, w - 12, 22, 9);
  g.fill();
  g.stroke();

  g.fillStyle = '#6f4228';
  g.fillRect(w * 0.5 - 5, h - 25, 10, 8);

  g.beginPath();
  g.arc(w * 0.5, h * 0.46, 14.5, 0, Math.PI * 2);
  g.fillStyle = '#78472a';
  g.fill();
  g.stroke();

  g.fillStyle = hatMain;
  g.beginPath();
  g.arc(w * 0.5, h * 0.38, 15, Math.PI, Math.PI * 2);
  g.closePath();
  g.fill();
  g.stroke();

  g.fillStyle = hatBand;
  g.fillRect(w * 0.5 - 15, h * 0.36, 30, 4.5);

  g.fillStyle = '#ffffff';
  g.beginPath();
  g.arc(w * 0.5 - 5, h * 0.46, 3, 0, Math.PI * 2);
  g.arc(w * 0.5 + 5.5, h * 0.46, 3, 0, Math.PI * 2);
  g.fill();

  g.fillStyle = '#0f172a';
  g.beginPath();
  g.arc(w * 0.5 - 4.2, h * 0.46, 1.5, 0, Math.PI * 2);
  g.arc(w * 0.5 + 6.3, h * 0.46, 1.5, 0, Math.PI * 2);
  g.fill();

  g.fillStyle = '#ffffff';
  g.beginPath();
  g.arc(w * 0.5 + 0.5, h * 0.54, 4.8, 0.08 * Math.PI, 0.92 * Math.PI);
  g.closePath();
  g.fill();
  g.restore();
}

function paintPeekingGuy(
  canvas: HTMLCanvasElement,
  roleText: string,
  customShirt?: string,
  customHat?: string,
): void {
  const low = roleText.toLowerCase();
  const isChidima = /\bchidima\b/.test(low) && !low.includes('chidima suv') && !low.includes('car');
  const isUju = /\buju\b/.test(low);
  // Strictly restrict supplied Chidima & Uju images to Chidima and Uju only
  if (isChidima && isUju) {
    drawDuoPortrait(canvas);
    return;
  }
  if (low.includes('saved preview ready')) {
    drawDuoPortrait(canvas);
    return;
  }
  if (isUju) {
    drawStyledPortrait(canvas, true);
    return;
  }
  if (isChidima) {
    drawStyledPortrait(canvas, false);
    return;
  }
  paintLocalNpcIcon(canvas, roleText, customShirt, customHat);
}

function paintSceneVisual(canvas: HTMLCanvasElement, vis: CardSceneVisual): void {
  const g = canvas.getContext('2d');
  if (!g) return;
  const w = canvas.width;
  const h = canvas.height;
  g.clearRect(0, 0, w, h);

  const th = vis.theme;
  // Sky gradient by regional setting
  const sky = g.createLinearGradient(0, 0, 0, h * 0.65);
  if (th === 'heroes' || th === 'baobab-river') {
    sky.addColorStop(0, '#c2410c');
    sky.addColorStop(1, '#fde68a');
  } else if (th === 'border') {
    sky.addColorStop(0, '#0f172a');
    sky.addColorStop(1, '#1e3a8a');
  } else {
    sky.addColorStop(0, '#0284c7');
    sky.addColorStop(1, '#bae6fd');
  }
  g.fillStyle = sky;
  g.fillRect(0, 0, w, h);

  // Sun / moon glow
  g.fillStyle = th === 'border' ? '#fef08a' : '#fde047';
  g.beginPath();
  g.arc(w * 0.82, h * 0.24, 15, 0, Math.PI * 2);
  g.fill();

  // Horizon water or Sahel earth
  if (['beach', 'murals', 'coast-horn', 'palm-lagoon', 'monrovia', 'rv-camp', 'corniche', 'kora', 'lagoon'].includes(th)) {
    g.fillStyle = '#0369a1';
    g.fillRect(0, h * 0.52, w, h * 0.22);
    g.fillStyle = 'rgba(255,255,255,0.75)';
    g.fillRect(0, h * 0.62, w * 0.72, 2.5);
    g.fillStyle = '#f3d49b';
    g.fillRect(0, h * 0.65, w, h * 0.35);
  } else {
    g.fillStyle = '#d97706';
    g.fillRect(0, h * 0.58, w, h * 0.42);
  }

  // Regional Landmark Illustration
  if (th === 'murals') {
    // Benin's painted Mur du Patrimoine wall panels
    const cols = ['#dc2626', '#facc15', '#16a34a', '#7c3aed', '#ea580c'];
    for (let i = 0; i < 5; i++) {
      g.fillStyle = cols[i];
      g.fillRect(14 + i * 38, h * 0.34, 34, 34);
      g.strokeStyle = '#fff8ec';
      g.strokeRect(14 + i * 38, h * 0.34, 34, 34);
    }
  } else if (th === 'heroes') {
    // Ouagadougou Monument aux Héros Nationaux tower
    g.fillStyle = '#f8fafc';
    g.beginPath();
    g.moveTo(76, h * 0.62);
    g.lineTo(90, h * 0.16);
    g.lineTo(106, h * 0.16);
    g.lineTo(120, h * 0.62);
    g.fill();
    g.fillStyle = '#b45309';
    g.beginPath();
    g.ellipse(98, h * 0.22, 16, 9, 0, 0, Math.PI * 2);
    g.fill();
  } else if (th === 'rv-camp' || th === 'monrovia') {
    // Monrovia Ducor Hill / Centennial columns + White & Teal RV Campervan under festoon lights!
    g.fillStyle = '#f8fafc';
    g.fillRect(20, h * 0.42, 74, 28);
    g.fillStyle = '#0d9488';
    g.fillRect(20, h * 0.53, 74, 6);
    g.fillStyle = '#fef08a';
    for (let lx = 18; lx < 180; lx += 22) {
      g.beginPath();
      g.arc(lx, h * 0.25, 3, 0, Math.PI * 2);
      g.fill();
    }
  } else if (th === 'corniche') {
    // Dakar African Renaissance Monument + Mamelles Lighthouse on twin green hills
    g.fillStyle = '#15803d';
    g.beginPath();
    g.arc(68, h * 0.64, 42, Math.PI, 0);
    g.arc(140, h * 0.64, 36, Math.PI, 0);
    g.fill();
    g.fillStyle = '#92400e';
    g.beginPath();
    g.moveTo(58, h * 0.36);
    g.lineTo(74, h * 0.12);
    g.lineTo(84, h * 0.36);
    g.fill();
    g.fillStyle = '#f8fafc';
    g.fillRect(136, h * 0.22, 8, 22);
    g.fillStyle = '#dc2626';
    g.fillRect(135, h * 0.2, 10, 5);
  } else if (th === 'fuel') {
    g.fillStyle = '#0f766e';
    g.fillRect(24, h * 0.32, 92, 10);
    g.fillStyle = '#f8fafc';
    g.fillRect(38, h * 0.42, 8, 28);
    g.fillRect(94, h * 0.42, 8, 28);
    g.fillRect(64, h * 0.48, 14, 22);
  } else if (th === 'ice-bucket') {
    // Tipped turquoise-blue Ice Bucket overhead + icy splash droplets & cubes!
    g.fillStyle = '#0284c7';
    g.save();
    g.translate(w * 0.84, h * 0.18);
    g.rotate(-0.75);
    g.fillRect(-10, -8, 20, 16);
    g.restore();
    g.strokeStyle = '#bae6fd';
    g.lineWidth = 3;
    for (const dx of [-10, -2, 6, 13]) {
      g.beginPath();
      g.moveTo(w * 0.84 + dx * 0.4, h * 0.25);
      g.lineTo(w * 0.84 + dx, h * 0.56);
      g.stroke();
    }
    g.fillStyle = '#ffffff';
    g.fillRect(w * 0.81, h * 0.34, 5, 5);
    g.fillRect(w * 0.86, h * 0.41, 5, 5);
  } else if (th === 'border') {
    g.fillStyle = '#1e3a5f';
    g.fillRect(20, h * 0.28, 128, 10);
    g.fillStyle = '#dc2626';
    g.fillRect(32, h * 0.54, 96, 5);
  } else {
    // Tropical Coconut Palms & Pirogue
    g.strokeStyle = '#78350f';
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(54, h * 0.66);
    g.quadraticCurveTo(60, h * 0.4, 72, h * 0.28);
    g.stroke();
    g.fillStyle = '#15803d';
    g.beginPath();
    g.arc(72, h * 0.28, 16, 0, Math.PI * 2);
    g.fill();
  }

  // Highway shoulder strip + Chidima's iconic Flame-Orange SUV pulled over!
  g.fillStyle = '#334155';
  g.fillRect(0, h * 0.72, w, h * 0.28);
  g.fillStyle = '#facc15';
  g.fillRect(12, h * 0.85, 36, 3);
  g.fillRect(72, h * 0.85, 36, 3);

  // Flame-orange SUV with roof spare
  const carX = w * 0.52;
  const carY = h * 0.56;
  g.fillStyle = '#22262c';
  g.fillRect(carX + 10, carY - 5, 34, 4);
  g.fillStyle = '#facc15';
  g.fillRect(carX + 14, carY - 8, 12, 4);
  g.fillStyle = '#ff4710';
  g.strokeStyle = '#14233b';
  g.lineWidth = 2;
  g.beginPath();
  g.roundRect(carX, carY, 64, 22, 6);
  g.fill();
  g.stroke();
  g.fillStyle = '#bae6fd';
  g.fillRect(carX + 34, carY + 3, 20, 8);
  g.fillStyle = '#111827';
  g.beginPath();
  g.arc(carX + 14, carY + 22, 7, 0, Math.PI * 2);
  g.arc(carX + 50, carY + 22, 7, 0, Math.PI * 2);
  g.fill();

  // Named Local Host Character waving beside Chidima!
  const px = w * 0.84;
  const py = h * 0.54;
  g.fillStyle = vis.shirtHex || '#16a34a';
  g.beginPath();
  g.roundRect(px - 9, py + 10, 18, 20, 5);
  g.fill();
  g.stroke();
  g.fillStyle = '#78472a';
  g.beginPath();
  g.arc(px, py + 3, 8, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = vis.hatHex || '#facc15';
  g.beginPath();
  g.arc(px, py, 8.5, Math.PI, Math.PI * 2);
  g.fill();
  // Waving raised arm
  g.strokeStyle = '#78472a';
  g.lineWidth = 3.5;
  g.beginPath();
  g.moveTo(px + 8, py + 14);
  g.lineTo(px + 17, py - 2);
  g.stroke();

  // Bottom Landmark Ribbon Caption
  g.fillStyle = 'rgba(10, 21, 38, 0.82)';
  g.fillRect(0, h - 20, w, 20);
  g.fillStyle = '#fde68a';
  g.font = '800 10px system-ui, sans-serif';
  g.fillText(`📍 ${vis.landmark}`, 8, h - 6);
}

export function mountHud(root: HTMLElement): Hud {
  ensureCharacterPortraitImage('uju', () => {});
  ensureCharacterPortraitImage('chidima', () => {});
  root.innerHTML = `
    <div class="stage">
      <div class="view"></div>
      <canvas id="hud-canvas" class="hud-canvas"></canvas>
      <div class="fatigue-vignette" id="fatigue-vignette"></div>
      <div class="boost-vignette" id="boost-vignette"></div>
      <div class="hud">
        <div class="top" id="top-hud-bar">
          <div class="meters">
            <button type="button" class="pill-btn fuel-pill" id="m-fuel" title="Fill SUV up to 200 litres (F)">⛽ 80L · Fill</button>
            <div class="meter slab hud-desktop-only" id="m-cash">💰 $1,200</div>
            <div class="meter slab hud-desktop-only" id="m-health">🔧 100%</div>
            <div class="meter slab hud-desktop-only" id="m-day">DAY 1</div>
            <div class="meter slab hud-desktop-only" id="m-clock">7:30 AM</div>
            <button type="button" class="pill-btn charity-pill" id="btn-charity-pill" aria-expanded="false" aria-controls="charity" title="Show Cancer &amp; Autism SAMPLE Card">
              <span>🎗️</span><span id="charity-pill-lbl">$800 SAMPLE</span><span class="cp-caret" aria-hidden="true">▾</span>
            </button>
          </div>
          <div class="top-actions">
            <button type="button" class="pill-btn warm hud-icon-pill" id="btn-swap" aria-label="Swap driver" title="Swap driver (Chidima / Uju)">
              <span>🔄</span><span id="swap-driver-short">Chidima</span>
            </button>
            <button type="button" class="pill-btn auto-on hud-icon-pill" id="btn-autodrive" title="Toggle Auto-Drive">
              <span>🎬</span><span id="autodrive-lbl">Auto: ON</span>
            </button>
            <button type="button" class="pill-btn music-hud-btn music-on" id="btn-music-hud" aria-label="Mute background music" aria-pressed="false" title="Toggle Background Music On/Off (M)">
              <svg class="ico-music-on" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M9 18V5l12-2v13"></path>
                <circle cx="6" cy="18" r="3"></circle>
                <circle cx="18" cy="16" r="3"></circle>
              </svg>
              <svg class="ico-music-off hidden" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M9 18V5l12-2v7"></path>
                <circle cx="6" cy="18" r="3"></circle>
                <line x1="3" y1="3" x2="21" y2="21" stroke="#dc2626" stroke-width="2.8"></line>
              </svg>
              <span class="music-hud-lbl" id="music-hud-lbl">Music</span>
            </button>
            <button type="button" class="pill-btn selfie-hud-btn" id="btn-selfie-hud" aria-label="Take a Selfie with Chidima and Uju" title="Selfie with Chidima &amp; Uju">
              <span aria-hidden="true">🤳</span><span class="selfie-hud-lbl">Selfie</span>
            </button>
            <button type="button" class="pill-btn menu-hud-btn" id="btn-menu" aria-label="Open Game Menu and Settings" aria-expanded="false" aria-controls="settings-drawer" title="Menu &amp; Settings">
              <span aria-hidden="true">⚙️</span><span class="menu-hud-lbl">Menu</span>
            </button>
          </div>
        </div>

        <!-- Lightweight GPU-composited road compass (replaces per-frame 2D full-screen canvas clear) -->
        <div id="hud-compass" class="hud-compass hidden" aria-hidden="true">
          <svg id="hud-compass-arrow" class="hc-arrow" width="22" height="22" viewBox="-12 -13 24 24">
            <path d="M0 -11 L9 8 L0 4 L-9 8 Z" fill="#46d27a" stroke="#14233b" stroke-width="2.4" stroke-linejoin="round"/>
          </svg>
          <span id="hud-compass-lbl" class="hc-lbl"></span>
        </div>

        <!-- Live Cancer & Autism SAMPLE Donation Scoreboard + Pink Cancer & Blue Autism Tokens + Regional Song -->
        <div class="charity-board slab mobile-collapsed" id="charity">
          <div class="cb-head">
            <span class="cb-tag">🎗️ Cancer &amp; 🧩 Autism Card</span>
            <span class="cb-coins" id="m-coins" title="Pink Cancer Coins · Blue Autism Coins · Awareness Points">💗 0 · 💙 0 · ✨ 0</span>
          </div>
          <label><span>💗 Cancer Care</span><b id="c-cancer">$400 SAMPLE</b></label>
          <div class="bar"><span id="b-cancer"></span></div>
          <label><span>💙 Autism Support</span><b id="c-autism">$400 SAMPLE</b></label>
          <div class="bar"><span id="b-autism"></span></div>
          <div class="cb-picker" role="group" aria-label="Pick Cancer or Autism scoreboard target">
            <button type="button" class="cause-chip" data-cause="cancer" title="Route extras to Cancer Care">💗 Cancer</button>
            <button type="button" class="cause-chip on" data-cause="split" title="Split extras 50/50">⚖️ 50/50</button>
            <button type="button" class="cause-chip" data-cause="autism" title="Route extras to Autism Support">💙 Autism</button>
          </div>
          <div class="cb-music" id="cb-music">🎵 NG: Lagos Afro-House (CC-Free)</div>
        </div>

        <!-- Unified Compact Settings & Secondary Features Drawer -->
        <div id="settings-drawer" class="menu-overlay hidden" role="dialog" aria-modal="true" aria-labelledby="menu-drawer-title">
          <div class="menu-sheet slab">
            <header class="ms-head">
              <div>
                <div class="ms-kicker">RIDE CHIDIMA · LAGOS → DAKAR</div>
                <h2 id="menu-drawer-title" class="ms-title">Menu &amp; Settings</h2>
              </div>
              <button type="button" id="btn-menu-resume" class="ms-resume">Resume ▶︎</button>
            </header>

            <!-- Live Trip & Crew Status Strip -->
            <section class="ms-status" aria-label="Trip and crew status">
              <div class="ms-pills">
                <span class="ms-badge" id="ms-day-clock">DAY 1 · 7:30 AM</span>
                <span class="ms-badge" id="ms-cash-health">💰 $1,200 · 🔧 100%</span>
              </div>
              <div class="crew-slab ms-crew" id="m-crew-box">
                <div class="crew-head" id="m-crew">Chidima driving</div>
                <div class="driver-bars">
                  <div class="d-row" id="row-chidima"><span>Chidima</span><div class="bar"><i id="f-chidima"></i></div><b id="v-chidima">100</b></div>
                  <div class="d-row" id="row-uju"><span>Uju</span><div class="bar"><i id="f-uju"></i></div><b id="v-uju">100</b></div>
                </div>
              </div>
              <div class="ms-vitals-row">
                <span id="m-morale">Morale 70</span>
                <span id="m-stamina">Stamina 80</span>
                <span id="m-fatigue">Driver 100%</span>
                <span id="m-stomach">Stomach 30</span>
              </div>
              <div class="campaign compact-hide"><span id="m-camp"></span><div class="bar"><span id="m-bar"></span></div></div>
            </section>

            <!-- Secondary Game Features Grid (comfortable >=44px tap targets) -->
            <section class="ms-section">
              <h3 class="ms-sec-title">Trip Features &amp; Tools</h3>
              <div class="ms-grid">
                <button type="button" class="ms-tile amber" id="btn-pads">
                  <span class="ms-ico">🎮</span>
                  <span class="ms-lbl" id="pads-lbl">Controls</span>
                </button>
                <button type="button" class="ms-tile amber" id="btn-camera-top">
                  <span class="ms-ico">📸</span>
                  <span class="ms-lbl">Camera Studio</span>
                </button>
                <button type="button" class="ms-tile amber" id="btn-ar-selfie-top">
                  <span class="ms-ico">🤳</span>
                  <span class="ms-lbl">Selfie with Chidima &amp; Uju</span>
                </button>
                <button type="button" class="ms-tile amber" id="btn-album-top">
                  <span class="ms-ico">🏆</span>
                  <span class="ms-lbl">Memory Album</span>
                </button>
                <button type="button" class="ms-tile slate" id="btn-routes-top">
                  <span class="ms-ico">🗺️</span>
                  <span class="ms-lbl">11-Country Stops</span>
                </button>
                <button type="button" class="ms-tile gold" id="btn-menu-store">
                  <span class="ms-ico">🪙</span>
                  <span class="ms-lbl">Coin Store</span>
                </button>
                <button type="button" class="ms-tile cream" id="btn-photo">
                  <span class="ms-ico">🖼️</span>
                  <span class="ms-lbl">Save Share Card</span>
                </button>
              </div>
            </section>

            <!-- Audio Channels: Independent Music (with slider), Voices, and Engine/SFX -->
            <section class="ms-section">
              <h3 class="ms-sec-title">Sound &amp; Volume</h3>
              <div class="ms-audio-list">
                <div class="ms-audio-row">
                  <button type="button" id="set-music-toggle" class="ms-toggle on" aria-pressed="true">🎵 Music: ON</button>
                  <input type="range" id="set-music-vol" class="ms-slider" min="0" max="100" step="5" value="100" aria-label="Music volume" />
                  <span id="set-music-pct" class="ms-pct">100%</span>
                </div>
                <div class="ms-track-now" id="set-music-track">🎵 Nigeria · Lagos Afro-Pop</div>
                <div class="ms-audio-row">
                  <button type="button" id="set-voice-toggle" class="ms-toggle on" aria-pressed="true">🗣️ Voices: ON</button>
                  <input type="range" id="set-voice-vol" class="ms-slider" min="0" max="100" step="5" value="100" aria-label="Character voice volume" />
                  <span id="set-voice-pct" class="ms-pct">100%</span>
                </div>
                <div class="ms-audio-row">
                  <button type="button" id="set-sfx-toggle" class="ms-toggle on" aria-pressed="true">🔊 Engine &amp; SFX: ON</button>
                  <input type="range" id="set-sfx-vol" class="ms-slider" min="0" max="100" step="5" value="100" aria-label="Engine and sound effects volume" />
                  <span id="set-sfx-pct" class="ms-pct">100%</span>
                </div>
              </div>
            </section>

            <!-- Graphics Quality & Auto Weather -->
            <section class="ms-section">
              <h3 class="ms-sec-title">Graphics &amp; Weather</h3>
              <div class="ms-gfx-row" role="radiogroup" aria-label="Graphics quality">
                <button type="button" class="ms-seg on" data-gfx="auto">Auto</button>
                <button type="button" class="ms-seg" data-gfx="smooth">Smooth</button>
                <button type="button" class="ms-seg" data-gfx="balanced">Balanced</button>
                <button type="button" class="ms-seg" data-gfx="high">High</button>
              </div>
              <div class="ms-weather-row">
                <button type="button" id="set-weather-auto" class="ms-toggle on" aria-pressed="true">🌦️ Auto Weather: ON</button>
                <button type="button" id="btn-menu-help" class="ms-toggle">❓ Help &amp; Controls</button>
              </div>
              <div id="menu-help-box" class="ms-help hidden">
                <p><b>Driving:</b> Slide the Trotro Pad (or choose Joystick, Pedals, Wheel, or Arrows in Controls). Tap <b>🔄</b> to swap between Chidima (faster) and Uju (saves fuel) when stopped.</p>
                <p><b>Actions:</b> <b>⚡</b> Turbo · <b>📯</b> Horn · <b>🦘</b> Hop high coins · <b>▼</b> Brake/Reverse · <b>↶</b> 3-Point U-Turn · <b>👋</b> Wave to fans for +$20!</p>
                <p><b>Music Button:</b> Tap the <b>🎵</b> button on the top HUD anytime while driving to mute/unmute background music instantly without affecting engine, voices, or SFX.</p>
              </div>
            </section>

            <!-- Footer Actions: Credits, Pause, Restart (2-tap confirm), Dev -->
            <footer class="ms-foot">
              <button type="button" class="ms-foot-btn" id="btn-menu-credits">ℹ️ Credits &amp; About</button>
              <button type="button" class="ms-foot-btn" id="btn-pause">⏸️ Pause Road</button>
              <button type="button" class="ms-foot-btn warn" id="btn-restart">🔄 Restart in Lagos</button>
              <button type="button" class="ms-foot-btn" id="btn-dev" aria-label="Open the sponsor mock">🧪 Dev</button>
              <button type="button" class="hidden" id="btn-horn" aria-label="Horn (H)">📯</button>
            </footer>
          </div>
        </div>

        <!-- Pop-Up Roadside Wave Button (appears when people wave on the roadside!) -->
        <button type="button" id="btn-wave-pop" class="wave-pop-btn hidden" title="Wave hands out the SUV windows to earn $20 travel cash! (V)">
          <span>👋</span><span>Wave! (+$20)</span>
        </button>

        <!-- Camera Shutter Flash + Monrovia RV Camp Keepsake Polaroid -->
        <div id="shutter-flash" class="shutter-flash"></div>
        <div id="rv-polaroid" class="rv-polaroid hidden" title="Click to dismiss">
          <img id="rv-polaroid-img" alt="Monrovia RV Camp Fan Photo" />
          <b id="rv-polaroid-cap">📸 MONROVIA RV CAMP · LIBERIA</b>
          <small id="rv-polaroid-sub">Fan Meet &amp; Greet · Tap to close</small>
        </div>

        <!-- Bottom-Left Speedometer + Minimap Stack (Ride Danfo style) -->
        <div class="speed" id="tr-instruments">
          <div class="speed-read"><span id="m-speed">0</span><small>km/h</small></div>
          <canvas class="minimap" id="minimap" width="90" height="90"></canvas>
          <div class="where slab" id="m-where">Compound gate</div>
        </div>

        <!-- 0. Trotro Driver Signature One-Thumb Bottom-Center Control Pad + 11-LED Steer Bar -->
        <div id="trotro-pad" class="trotro-pad" aria-label="Trotro One-Thumb Control Pad">
          <div class="tp-led-bar" aria-hidden="true">
            <i class="tp-led"></i><i class="tp-led"></i><i class="tp-led"></i><i class="tp-led"></i><i class="tp-led"></i>
            <i class="tp-led center"></i>
            <i class="tp-led"></i><i class="tp-led"></i><i class="tp-led"></i><i class="tp-led"></i><i class="tp-led"></i>
          </div>
          <div id="trotro-track" class="tp-track">
            <button type="button" id="trotro-left" class="tp-wing left" aria-label="Steer left">◀</button>
            <div class="tp-groove">
              <span class="tp-rail-lbl">SLIDE TO STEER</span>
              <div id="trotro-puck" class="tp-puck"><div class="tp-grip"></div></div>
            </div>
            <button type="button" id="trotro-right" class="tp-wing right" aria-label="Steer right">▶</button>
          </div>
        </div>

        <!-- 1. Arrow-button 4-way steering pad (multi-touch) -->
        <div id="arrow-pad" class="pilot-pad hidden" aria-label="Arrow D-Pad">
          <button type="button" id="arr-up" class="pad-btn" style="grid-area:up" aria-label="Accelerate">▲</button>
          <button type="button" id="arr-left" class="pad-btn" style="grid-area:left" aria-label="Steer left">◀</button>
          <button type="button" id="arr-right" class="pad-btn" style="grid-area:right" aria-label="Steer right">▶</button>
          <button type="button" id="arr-down" class="pad-btn" style="grid-area:down" aria-label="Brake / reverse">▼</button>
        </div>

        <!-- 2. Analog Wheel / Stick (proportional steer + throttle/brake, springs back to centre) -->
        <div id="wheel-pad" class="wheel-wrap hidden">
          <div id="wheel-base" class="wheel-base" aria-label="Steering wheel">
            <div class="wheel-tag top">GAS ▲</div>
            <div class="wheel-tag bot">▼ BRAKE/REV</div>
            <div id="wheel-knob" class="wheel-knob">🛞</div>
          </div>
        </div>

        <!-- 3. Foot Pedals split buttons (Left thumb: GAS + BRAKE/REV, Right thumb: ◀ ▶ steer) -->
        <div id="tr-pedals" class="tr-pad hidden" aria-label="Foot Pedals">
          <button id="btn-accel" type="button" class="tr-btn" aria-label="Gas pedal (hold)">
            <span class="fp-ico">▲</span><span class="fp-lbl">GAS</span>
          </button>
          <button id="btn-brake" type="button" class="tr-btn" aria-label="Brake / reverse pedal (hold)">
            <span class="fp-ico">▼</span><span class="fp-lbl">BRAKE<br/>REV</span>
          </button>
        </div>
        <div id="tr-steer" class="tr-pad hidden" aria-label="Steering buttons">
          <button id="btn-left" type="button" class="tr-btn" aria-label="Steer left (hold)">◀&#xFE0E;</button>
          <button id="btn-right" type="button" class="tr-btn" aria-label="Steer right (hold)">▶&#xFE0E;</button>
        </div>

        <!-- 4. Virtual Joystick (Left brushed-metal ring + amber dome, Right treaded GAS + BRAKE/REV pedals) -->
        <div id="joy-zone" class="joy-ui hidden" aria-label="Steering joystick">
          <div id="joy-base">
            <svg viewBox="0 0 124 124" width="124" height="124" aria-hidden="true">
              <defs>
                <radialGradient id="joyBg" cx="50%" cy="45%" r="60%">
                  <stop offset="0%" stop-color="#1e3a5f" stop-opacity="0.58"/>
                  <stop offset="100%" stop-color="#0a1526" stop-opacity="0.76"/>
                </radialGradient>
              </defs>
              <circle cx="62" cy="62" r="59" fill="url(#joyBg)" stroke="#14233b" stroke-width="3"/>
              <circle cx="62" cy="62" r="52" fill="none" stroke="rgba(255,248,236,0.35)" stroke-width="1.5" stroke-dasharray="3 4"/>
              <path id="joy-turn-l" d="M 18.8 40 A 50 50 0 0 0 18.8 84" fill="none" stroke="#f59e0b" stroke-width="5" stroke-linecap="round" opacity="0.55"/>
              <path id="joy-turn-r" d="M 105.2 40 A 50 50 0 0 1 105.2 84" fill="none" stroke="#f59e0b" stroke-width="5" stroke-linecap="round" opacity="0.55"/>
              <line x1="20" y1="62" x2="104" y2="62" stroke="rgba(255,248,236,0.28)" stroke-width="2"/>
              <circle cx="62" cy="62" r="5" fill="rgba(255,248,236,0.35)" stroke="rgba(255,248,236,0.8)" stroke-width="1"/>
              <text x="8" y="66" font-size="11" font-weight="900" fill="#fff8ec">‹</text>
              <text x="110" y="66" font-size="11" font-weight="900" fill="#fff8ec">›</text>
              <text x="62" y="114" font-size="8" font-weight="900" fill="#fff8ec" text-anchor="middle" letter-spacing="1">STEER</text>
            </svg>
            <div id="joy-glow-l" class="joy-glow"></div>
            <div id="joy-glow-r" class="joy-glow"></div>
            <div id="joy-knob"><div class="joy-grip"></div></div>
          </div>
        </div>
        <div id="joy-pedals" class="joy-ui hidden" aria-label="Joystick Pedals">
          <button id="joy-brake" type="button" class="joy-pedal" aria-label="Brake / reverse (hold)">
            <span class="jp-ico">▼</span><span class="jp-lbl">BRAKE<br/>REV</span>
          </button>
          <button id="joy-gas" type="button" class="joy-pedal" aria-label="Gas (hold)">
            <span class="jp-ico">▲</span><span class="jp-lbl">GAS</span>
          </button>
        </div>

        <!-- 5. Sammy's Cruise Pad (Left ◀ ▶ steer, Right GO/STOP cruise toggle + BRAKE/REV) -->
        <div id="sm-steer" class="sm-ui hidden" aria-label="Cruise Steering">
          <button id="sm-left" type="button" class="tr-btn sm-steer-btn" aria-label="Steer left">◀&#xFE0E;</button>
          <button id="sm-right" type="button" class="tr-btn sm-steer-btn" aria-label="Steer right">▶&#xFE0E;</button>
        </div>
        <div id="sm-pedals" class="sm-ui hidden" aria-label="Cruise and brake">
          <button id="sm-brake" type="button" class="joy-pedal" aria-label="Brake / reverse (hold)">
            <span class="jp-ico">▼</span><span class="jp-lbl">BRAKE<br/>REV</span>
          </button>
          <button id="sm-go" type="button" class="sm-go" aria-pressed="false" aria-label="Cruise toggle: tap once to drive, tap again to stop">
            <span class="sm-go-ico">▶</span><span class="sm-go-big">GO</span><span class="sm-go-sub">tap to cruise</span>
          </button>
        </div>

        <!-- Bottom-Right Action Cluster (Ride Danfo: Turbo, Horn, Hop, Reverse, 3-Point U-Turn) -->
        <div id="action-cluster" class="action-cluster">
          <button id="btn-turbo" type="button" class="act-btn turbo" title="Turbo Boost (T)" aria-label="Turbo Boost">⚡</button>
          <button id="btn-horn-pad" type="button" class="act-btn horn" title="Honk Horn (H)" aria-label="Honk Horn">📯</button>
          <button id="btn-hop" type="button" class="act-btn hop" title="Hop Vehicle (Space)" aria-label="Hop">🦘</button>
          <button id="btn-rev" type="button" class="act-btn rev" title="Hold to Brake / Reverse (R)" aria-label="Hold to Reverse">▼</button>
          <button id="btn-uturn" type="button" class="act-btn uturn" title="3-Point U-Turn (U)" aria-label="3-Point U-Turn">
            <span style="display:inline-block;transform:scaleX(-1)">↶</span>
          </button>
        </div>

        <div id="pilot-chip" class="pilot-chip slab hidden"></div>
        <div id="boost-hud" class="boost-hud hidden" aria-live="polite">
          <div class="bh-icon" aria-hidden="true">🔥⚡</div>
          <div class="bh-body">
            <div class="bh-row">
              <span class="bh-title">TURBO BOOST</span>
              <span id="boost-time" class="bh-time">5.0s</span>
            </div>
            <div class="bh-track"><div id="boost-fill" class="bh-fill"></div></div>
          </div>
        </div>

        <!-- Side-Middle Corner Peeking Guy + Compact Speech Bubble (never blocks top buttons!) -->
        <div id="toast" class="peek-messenger">
          <div class="peek-avatar-wrap">
            <canvas id="peek-guy" width="48" height="58" class="peek-guy-canvas"></canvas>
            <img id="sub-face" class="peek-photo hidden" alt="" />
          </div>
          <div class="peek-bubble slab">
            <div class="who" id="toast-who">Roadside</div>
            <div id="toast-text" class="peek-text"></div>
            <button id="toast-action" type="button" class="peek-action-btn hidden"></button>
            <div class="peek-tail"></div>
          </div>
        </div>

        <div class="caption slab hidden" id="caption"></div>
        <div id="minor-encounter" class="minor-encounter-card slab hidden" aria-live="polite"></div>
        <div class="subtitle hidden" id="subtitle"><div><b></b><i></i></div></div>
        <div id="confetti" class="confetti"></div>
        <img id="share-view" class="share-view hidden" alt="Share card saved on this device" />
        <form id="dev-panel" class="dev-panel slab hidden">
          <p class="kicker">Sponsor mock · SAMPLE only</p>
          <input id="dev-name" name="sponsor" placeholder="Fictional SAMPLE name" maxlength="28" />
          <select id="dev-tier" name="tier">
            <option value="individual">Individual · $100 · small sticker</option>
            <option value="corporate">Corporate · higher tier · bonnet or side</option>
          </select>
          <button type="button" id="dev-pay">Mock pay and stick</button>
          <p id="dev-note">A mock payment sticks the generated SAMPLE wordmark. Nothing is charged.</p>
        </form>
      </div>

      <!-- Ride Danfo Control Pad Picker Modal (reopenable anytime via 🎮 Controls or C) -->
      <div id="pad-picker" class="cs-overlay hidden" role="dialog" aria-modal="true" aria-labelledby="cs-title">
        <div class="cs-panel">
          <header class="cs-head">
            <div class="cs-kicker">CHIDIMA · WEST AFRICA</div>
            <h2 id="cs-title" class="cs-title">Choose your controls</h2>
            <p id="cs-sub" class="cs-sub">Pick how you steer and how you drive. Reopen anytime with 🎮 Controls or the C key.</p>
            <button type="button" id="pp-close" class="cs-close" aria-label="Close controls">Close</button>
          </header>

          <div class="cs-cols">
            <fieldset class="cs-group">
              <legend>Steering</legend>
              <div class="cs-grid cs-grid-steer" role="radiogroup" aria-label="Steering mode">
                <button type="button" class="cs-card" role="radio" aria-checked="true" data-cs-steer="circle">
                  <span class="cs-ico">🚌</span>
                  <span class="cs-name">Trotro Pad</span>
                  <span class="cs-hint">One-thumb slider + road touch</span>
                </button>
                <button type="button" class="cs-card" role="radio" aria-checked="false" data-cs-steer="arrows">
                  <span class="cs-ico">◀▶</span>
                  <span class="cs-name">Arrows</span>
                  <span class="cs-hint">On-screen 4-way D-pad</span>
                </button>
                <button type="button" class="cs-card" role="radio" aria-checked="false" data-cs-steer="wheel">
                  <span class="cs-ico">🛞</span>
                  <span class="cs-name">Wheel</span>
                  <span class="cs-hint">Fixed analog wheel</span>
                </button>
                <button type="button" class="cs-card" role="radio" aria-checked="false" data-cs-steer="joystick">
                  <span class="cs-ico">🕹️</span>
                  <span class="cs-name">Joystick</span>
                  <span class="cs-hint">Left-thumb analog stick</span>
                </button>
                <button type="button" class="cs-card" role="radio" aria-checked="false" data-cs-steer="slide">
                  <span class="cs-ico">🛣️</span>
                  <span class="cs-name">Slide on road</span>
                  <span class="cs-hint">Hold &amp; slide to steer</span>
                </button>
                <button type="button" class="cs-card" role="radio" aria-checked="false" data-cs-steer="pedals">
                  <span class="cs-ico">🦶</span>
                  <span class="cs-name">Foot Pedals</span>
                  <span class="cs-hint">Split GAS/BRAKE + ◀ ▶</span>
                </button>
              </div>
            </fieldset>

            <fieldset class="cs-group">
              <legend>Drive Mode</legend>
              <div class="cs-grid cs-grid-drive" role="radiogroup" aria-label="Drive mode">
                <button type="button" class="cs-card" role="radio" aria-checked="true" data-cs-drive="auto">
                  <span class="cs-ico">🎬</span>
                  <span class="cs-name">Auto-Drive</span>
                  <span class="cs-hint">Car cruises; you steer</span>
                </button>
                <button type="button" class="cs-card" role="radio" aria-checked="false" data-cs-drive="hold">
                  <span class="cs-ico">▲</span>
                  <span class="cs-name">Hold to drive</span>
                  <span class="cs-hint">Hold gas; release coasts</span>
                </button>
                <button type="button" class="cs-card" role="radio" aria-checked="false" data-cs-drive="release-stop">
                  <span class="cs-ico">✋</span>
                  <span class="cs-name">Let go to stop</span>
                  <span class="cs-hint">Lift off for a firm stop</span>
                </button>
                <button type="button" class="cs-card" role="radio" aria-checked="false" data-cs-drive="cruise">
                  <span class="cs-ico">GO</span>
                  <span class="cs-name">Tap to cruise</span>
                  <span class="cs-hint">Tap GO once; tap to stop</span>
                </button>
              </div>
            </fieldset>
          </div>

          <div class="cs-presets" aria-label="Preset pads">
            <span class="cs-presets-lbl">Presets</span>
            <button type="button" class="cs-chip" data-preset="original">🚌 Trotro Pad (Recommended)</button>
            <button type="button" class="cs-chip" data-preset="steering">🛣️ Trotro Hold + Stop</button>
            <button type="button" class="cs-chip" data-preset="foot">🦶 Trotro Pedals</button>
            <button type="button" class="cs-chip" data-preset="joystick">🕹️ Joystick</button>
            <button type="button" class="cs-chip" data-preset="sammy">Sammy's Pad (GO)</button>
          </div>

          <p id="cs-pair-hint" class="cs-pair-hint" role="status" aria-live="polite"></p>
          <button type="button" id="cs-apply" class="cs-start">Apply Circle + Auto-Drive ▶︎</button>
          <p class="cs-foot">Shortcuts: Space = Hop 🦘 · R = Reverse ▼ · U = 3-Pt Turn ↶ · H = Horn 📯 · T = Turbo ⚡</p>
        </div>
      </div>

      <section class="title-card slab" id="title">
        <p class="kicker">West Africa · Lagos to Dakar</p>
        <h1>Chidima</h1>
        <p class="lede" style="font-size:11px;opacity:.78;margin-top:-2px">Working title · Shortlist: Wahala Road · 54 Borders · Red Earth Road</p>
        <p class="lede">Chidima Anudu drives fast; Uju drives steady and saves fuel. Cross eleven West African countries from Lagos to Dakar—borders, fuel pumps, and fan stops along the road.</p>
        <div class="modes" id="modes">
          <button type="button" class="mode on" data-title-preset="original">🚌 Trotro Pad<small>One-Thumb</small></button>
          <button type="button" class="mode" data-title-preset="joystick">🕹️ Joystick<small>Stick + Pedals</small></button>
          <button type="button" class="mode" data-title-preset="foot">🦶 Pedals<small>Split Buttons</small></button>
        </div>
        <button type="button" class="ghost" id="btn-title-pads" style="margin-top:0;margin-bottom:4px">🎮 All Control Pads (Wheel · Arrows · Cruise · Slide)</button>
        <button type="button" class="go" id="btn-start">Drive Lagos → Dakar ▶︎</button>
        <button type="button" class="ghost hidden" id="btn-continue">Continue Saved Trip</button>
        <button type="button" class="ghost" id="btn-journey">West Africa route &amp; 16 scenarios</button>
        <p class="lede" style="margin-top:8px;font-size:11.5px">WASD/Arrows steer · Space = Hop 🦘 · R = Reverse ▼ · U = 3-Pt Turn ↶ · H = Horn 📯 · C = Controls 🎮</p>
        <p class="lede" style="margin-top:4px;font-size:10.5px;opacity:.8">3D SUV model based on W166 2011–2015 by Merc_TV (CC BY 4.0), badges removed. Audio: royalty-free tracks.</p>
      </section>
      <section class="card slab hidden" id="card"></section>
    </div>
  `;

  const stage = root.querySelector('.stage') as HTMLElement;
  const view = root.querySelector('.view') as HTMLElement;
  const hudCanvas = root.querySelector('#hud-canvas') as HTMLCanvasElement;
  const vignette = root.querySelector('#fatigue-vignette') as HTMLElement;
  const csPicker = root.querySelector('#pad-picker') as HTMLElement;
  const csHint = root.querySelector('#cs-pair-hint') as HTMLElement;
  const csApply = root.querySelector('#cs-apply') as HTMLButtonElement;

  let steer: SteerMode = 'circle';
  let drive: DriveMode = 'auto';
  let pickerOpen = false;
  let menuOpen = false;
  let restartConfirmUntil = 0;
  let restartConfirmTimer = 0;
  let hudCanvasDirty = false;
  let lastMapZ = -1e9;
  let lastMapHeading = -1e9;
  const textMemo = new WeakMap<Element, string>();
  function setText(el: Element | null, next: string): void {
    if (!el || textMemo.get(el) === next) return;
    textMemo.set(el, next);
    el.textContent = next;
  }

  let onStart: Hud['onStart'] = () => {};
  let onConfigChange: Hud['onConfigChange'] = () => {};
  let onAutoDriveToggle: Hud['onAutoDriveToggle'] = () => {};
  let onRefuel: Hud['onRefuel'] = () => {};
  let onWave: Hud['onWave'] = () => {};
  let onCausePick: Hud['onCausePick'] = () => {};
  let onAlbumOpen: Hud['onAlbumOpen'] = () => {};
  let onCameraOpen: Hud['onCameraOpen'] = () => {};
  let onArSelfieOpen: Hud['onArSelfieOpen'] = () => {};
  let onChoice: Hud['onChoice'] = () => {};
  let onPause: Hud['onPause'] = () => {};
  let onRestart: Hud['onRestart'] = () => {};
  let onMusicToggle: Hud['onMusicToggle'] = () => {};
  let onMusicVolChange: Hud['onMusicVolChange'] = () => {};
  let onVoiceToggle: Hud['onVoiceToggle'] = () => {};
  let onVoiceVolChange: Hud['onVoiceVolChange'] = () => {};
  let onSfxToggle: Hud['onSfxToggle'] = () => {};
  let onSfxVolChange: Hud['onSfxVolChange'] = () => {};
  let onWeatherAutoToggle: Hud['onWeatherAutoToggle'] = () => {};
  let onGraphicsQualityChange: Hud['onGraphicsQualityChange'] = () => {};
  let onCoinStoreOpen: Hud['onCoinStoreOpen'] = () => {};
  let onCreditsOpen: Hud['onCreditsOpen'] = () => {};
  let onMenuOpenChange: Hud['onMenuOpenChange'] = () => {};
  let toastTimer = 0;
  let minorEncounterTimer = 0;
  let chipTimer = 0;
  let polaroidTimer = 0;
  let meterTimer = 0;
  let meterStarted = 0;
  let hudWaveUntil = 0;

  const PRESETS: Record<string, { steer: SteerMode; drive: DriveMode }> = {
    original: { steer: 'circle', drive: 'auto' },
    joystick: { steer: 'joystick', drive: 'hold' },
    sammy: { steer: 'arrows', drive: 'cruise' },
    steering: { steer: 'slide', drive: 'release-stop' },
    foot: { steer: 'pedals', drive: 'hold' },
  };

  function applyPadVisibility(): void {
    const isTrotro = steer === 'circle' || steer === 'slide';
    const isSammy = steer === 'arrows' && drive === 'cruise';
    const isArrows = steer === 'arrows' && drive !== 'cruise';
    const isWheel = steer === 'wheel';
    const isJoy = steer === 'joystick';
    const isFoot = steer === 'pedals';

    root.querySelector('#trotro-pad')!.classList.toggle('hidden', !isTrotro);
    root.querySelector('#arrow-pad')!.classList.toggle('hidden', !isArrows);
    root.querySelector('#wheel-pad')!.classList.toggle('hidden', !isWheel);
    root.querySelector('#tr-pedals')!.classList.toggle('hidden', !isFoot);
    root.querySelector('#tr-steer')!.classList.toggle('hidden', !isFoot);
    root.querySelector('#joy-zone')!.classList.toggle('hidden', !isJoy);
    root.querySelector('#joy-pedals')!.classList.toggle('hidden', !isJoy);
    root.querySelector('#sm-steer')!.classList.toggle('hidden', !isSammy);
    root.querySelector('#sm-pedals')!.classList.toggle('hidden', !isSammy);

    stage.dataset.pad = isSammy ? 'sammy' : isFoot ? 'foot' : isJoy ? 'joystick' : 'clean';
    const padsLbl = root.querySelector('#pads-lbl');
    if (padsLbl) padsLbl.textContent = `Controls: ${STEER_NAMES[steer]}`;

    // Sync title quick-mode buttons
    root.querySelectorAll<HTMLButtonElement>('[data-title-preset]').forEach((btn) => {
      const p = PRESETS[btn.dataset.titlePreset || ''];
      btn.classList.toggle('on', !!p && p.steer === steer && p.drive === drive);
    });
  }

  function syncPickerModal(): void {
    root.querySelectorAll<HTMLButtonElement>('[data-cs-steer]').forEach((b) => {
      const on = b.dataset.csSteer === steer;
      b.setAttribute('aria-checked', on ? 'true' : 'false');
    });
    root.querySelectorAll<HTMLButtonElement>('[data-cs-drive]').forEach((b) => {
      const dr = b.dataset.csDrive as DriveMode;
      const on = dr === drive;
      const valid = pairOk(steer, dr);
      b.setAttribute('aria-checked', on ? 'true' : 'false');
      b.classList.toggle('is-disabled', !valid);
    });
    root.querySelectorAll<HTMLButtonElement>('.cs-chip').forEach((chip) => {
      const p = PRESETS[chip.dataset.preset || ''];
      chip.classList.toggle('on', !!p && p.steer === steer && p.drive === drive);
    });
    csApply.textContent = `Use ${STEER_NAMES[steer]} + ${DRIVE_NAMES[drive]} ▶︎`;
  }

  root.querySelectorAll<HTMLButtonElement>('[data-title-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const p = PRESETS[btn.dataset.titlePreset || 'original'];
      if (!p) return;
      steer = p.steer;
      drive = p.drive;
      applyPadVisibility();
      onConfigChange(steer, drive);
    });
  });

  root.querySelectorAll<HTMLButtonElement>('[data-cs-steer]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = btn.dataset.csSteer as SteerMode;
      steer = next;
      if (!pairOk(steer, drive)) {
        drive = nearestDrive(steer, drive);
        csHint.textContent = `Switched Drive Mode to ${DRIVE_NAMES[drive]} for ${STEER_NAMES[steer]}.`;
      } else {
        csHint.textContent = '';
      }
      syncPickerModal();
      applyPadVisibility();
      onConfigChange(steer, drive);
    });
  });

  root.querySelectorAll<HTMLButtonElement>('[data-cs-drive]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = btn.dataset.csDrive as DriveMode;
      if (!pairOk(steer, next)) {
        if (next === 'cruise') {
          steer = 'arrows';
          drive = 'cruise';
          csHint.textContent = 'Tap to cruise uses Arrows + GO button.';
        } else {
          csHint.textContent = `${DRIVE_NAMES[next]} needs Arrows, Wheel, Joystick, Slide, or Foot Pedals.`;
          return;
        }
      } else {
        drive = next;
        csHint.textContent = '';
      }
      syncPickerModal();
      applyPadVisibility();
      onConfigChange(steer, drive);
    });
  });

  root.querySelectorAll<HTMLButtonElement>('.cs-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      const p = PRESETS[chip.dataset.preset || ''];
      if (!p) return;
      steer = p.steer;
      drive = p.drive;
      csHint.textContent = '';
      syncPickerModal();
      applyPadVisibility();
      onConfigChange(steer, drive);
    });
  });

  function openPadPicker(): void {
    pickerOpen = true;
    csHint.textContent = '';
    syncPickerModal();
    csPicker.classList.remove('hidden');
  }

  function closePadPicker(): void {
    pickerOpen = false;
    csPicker.classList.add('hidden');
  }

  csApply.addEventListener('click', () => {
    applyPadVisibility();
    onConfigChange(steer, drive);
    closePadPicker();
    if (!root.querySelector('#title')!.classList.contains('hidden')) {
      onStart(steer, drive, true);
    }
  });
  const menuDrawer = root.querySelector('#settings-drawer') as HTMLElement;
  const menuBtn = root.querySelector('#btn-menu') as HTMLButtonElement;
  const restartBtn = root.querySelector('#btn-restart') as HTMLButtonElement;

  function resetRestartConfirm(): void {
    restartConfirmUntil = 0;
    window.clearTimeout(restartConfirmTimer);
    restartBtn.textContent = '🔄 Restart in Lagos';
    restartBtn.classList.remove('confirming');
  }

  function openMenu(): void {
    if (menuOpen) return;
    menuOpen = true;
    resetRestartConfirm();
    menuDrawer.classList.remove('hidden');
    menuBtn.setAttribute('aria-expanded', 'true');
    onMenuOpenChange(true);
  }

  function closeMenu(): void {
    if (!menuOpen) return;
    menuOpen = false;
    resetRestartConfirm();
    menuDrawer.classList.add('hidden');
    menuBtn.setAttribute('aria-expanded', 'false');
    onMenuOpenChange(false);
  }

  menuBtn.addEventListener('pointerdown', (e) => e.stopPropagation());
  menuBtn.addEventListener('click', () => {
    if (menuOpen) closeMenu();
    else openMenu();
  });
  root.querySelector('#btn-menu-resume')!.addEventListener('click', () => closeMenu());
  menuDrawer.addEventListener('click', (e) => {
    if (e.target === menuDrawer) closeMenu();
  });

  // Dedicated HUD Music On/Off Toggle (instant 1-tap while driving, background music ONLY)
  const musicHudBtn = root.querySelector('#btn-music-hud') as HTMLButtonElement;
  musicHudBtn.addEventListener('pointerdown', (e) => e.stopPropagation());
  musicHudBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    onMusicToggle();
  });

  // Collapsible Charity Scoreboard pill on mobile
  const charityPill = root.querySelector('#btn-charity-pill') as HTMLButtonElement;
  const charityBoard = root.querySelector('#charity') as HTMLElement;
  charityPill.addEventListener('pointerdown', (e) => e.stopPropagation());
  charityPill.addEventListener('click', () => {
    const expanded = !charityBoard.classList.contains('mobile-expanded');
    charityBoard.classList.toggle('mobile-expanded', expanded);
    charityBoard.classList.toggle('mobile-collapsed', !expanded);
    charityPill.setAttribute('aria-expanded', expanded ? 'true' : 'false');
  });

  // Settings Drawer audio, graphics, weather, store, credits & help controls
  root.querySelector('#set-music-toggle')!.addEventListener('click', () => onMusicToggle());
  root.querySelector('#set-music-vol')!.addEventListener('input', (e) => {
    const pct = Number((e.target as HTMLInputElement).value);
    setText(root.querySelector('#set-music-pct'), `${pct}%`);
    onMusicVolChange(pct / 100);
  });
  root.querySelector('#set-voice-toggle')!.addEventListener('click', () => onVoiceToggle());
  root.querySelector('#set-voice-vol')!.addEventListener('input', (e) => {
    const pct = Number((e.target as HTMLInputElement).value);
    setText(root.querySelector('#set-voice-pct'), `${pct}%`);
    onVoiceVolChange(pct / 100);
  });
  root.querySelector('#set-sfx-toggle')!.addEventListener('click', () => onSfxToggle());
  root.querySelector('#set-sfx-vol')!.addEventListener('input', (e) => {
    const pct = Number((e.target as HTMLInputElement).value);
    setText(root.querySelector('#set-sfx-pct'), `${pct}%`);
    onSfxVolChange(pct / 100);
  });
  root.querySelectorAll<HTMLButtonElement>('[data-gfx]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const q = (btn.dataset.gfx as 'auto' | 'smooth' | 'balanced' | 'high') || 'auto';
      onGraphicsQualityChange(q);
    });
  });
  root.querySelector('#set-weather-auto')!.addEventListener('click', () => onWeatherAutoToggle());
  root.querySelector('#btn-menu-help')!.addEventListener('click', () => {
    root.querySelector('#menu-help-box')!.classList.toggle('hidden');
  });
  root.querySelector('#btn-menu-store')!.addEventListener('click', () => {
    closeMenu();
    onCoinStoreOpen();
  });
  root.querySelector('#btn-menu-credits')!.addEventListener('click', () => {
    closeMenu();
    onCreditsOpen();
  });

  root.querySelector('#pp-close')!.addEventListener('click', () => closePadPicker());
  root.querySelector('#btn-pads')!.addEventListener('click', () => {
    closeMenu();
    openPadPicker();
  });
  root.querySelector('#btn-title-pads')!.addEventListener('click', () => openPadPicker());
  root.querySelector('#btn-autodrive')!.addEventListener('click', () => onAutoDriveToggle());
  root.querySelector('#m-fuel')!.addEventListener('click', () => onRefuel());
  root.querySelector('#btn-wave-pop')!.addEventListener('click', () => onWave());
  root.querySelector('#rv-polaroid')!.addEventListener('click', () => {
    root.querySelector('#rv-polaroid')!.classList.add('hidden');
  });
  root.querySelectorAll<HTMLButtonElement>('[data-cause]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const c = (btn.dataset.cause as CharityCause) || 'split';
      root.querySelectorAll<HTMLButtonElement>('[data-cause]').forEach((b) => {
        b.classList.toggle('on', b.dataset.cause === c);
      });
      onCausePick(c);
    });
  });

  const showRoutesModal = () => {
    closeMenu();
    const coreLines = SCENARIOS.map(
      (s) => `<li><b>${s.order}. ${s.title}</b> — ${countryById(s.countryId).name} <span class="tag">${s.confidence}</span></li>`,
    ).join('');
    const westExt = ROAD_EVENTS.filter((e) => ['guinea', 'mali', 'gambia'].includes(e.countryId))
      .map((e) => `<li><b>${e.title}</b> — ${countryById(e.countryId).name} <span class="tag">${e.confidence}</span></li>`)
      .join('');
    const galleryCards = ROAD_PHOTO_LANDMARKS.map(
      (lm) =>
        `<figure class="lm-card"><img src="${landmarkPhotoUrl(lm.file)}" alt="${lm.title} in ${lm.city}, ${lm.countryName}" loading="lazy" /><figcaption><b>${lm.title}</b><span>${lm.city} · ${lm.countryName}</span></figcaption></figure>`,
    ).join('');
    showCard({
      kicker: 'Lagos to Dakar · 11 countries',
      title: 'West Africa stops',
      body: `<p style="margin:2px 0 6px;font-weight:800;font-size:12px">🏛️ Iconic Landmarks &amp; Buildings Along the Route:</p><div class="landmark-gallery" id="landmark-gallery">${galleryCards}</div><ol class="journey-list">${coreLines}</ol><p style="margin:6px 0 4px;font-weight:800;font-size:12px">Landmark &amp; Cultural Activity Hubs:</p><ul class="journey-list"><li><b>Ouagadougou Monument Plaza &amp; Lucky Wheel</b> — Burkina Faso</li><li><b>Jamestown Fort (1673), Lighthouse &amp; Trivia</b> — Accra, Ghana</li><li><b>Assoyam Beach, Dining, Horses &amp; Sunset</b> — Grand-Bassam, Côte d’Ivoire</li><li><b>Monrovia Beach RV Camp Meet-and-Greet</b> — Liberia</li>${westExt}<li><b>Dakar Atlantic Corniche Finish</b> — Senegal <span class="tag">Design extrapolation</span></li></ul>`,
      choices: [
        { id: 'visit-ouaga', label: '🎡 Visit Ouagadougou Plaza & Lucky Wheel (Burkina Faso)', tone: 'go' },
        { id: 'visit-jamestown', label: '⚓ Visit James Fort & Lighthouse + Trivia (Ghana)', tone: 'go' },
        { id: 'visit-bassam', label: '🏖️ Visit Assoyam Beach, Dining & Horses (Côte d’Ivoire)', tone: 'go' },
        { id: 'visit-monrovia', label: '⛺ Visit Monrovia Beach RV Camp Meet-and-Greet (Liberia)', tone: 'alt' },
        { id: 'close-journey', label: 'Back to road', tone: 'alt' },
      ],
    });
  };

  root.querySelector('#btn-pause')!.addEventListener('click', () => {
    closeMenu();
    onPause();
  });
  restartBtn.addEventListener('click', () => {
    const now = performance.now();
    if (now > restartConfirmUntil) {
      restartConfirmUntil = now + 3800;
      restartBtn.textContent = '⚠️ Tap again to Restart';
      restartBtn.classList.add('confirming');
      window.clearTimeout(restartConfirmTimer);
      restartConfirmTimer = window.setTimeout(() => resetRestartConfirm(), 3800);
      return;
    }
    resetRestartConfirm();
    closeMenu();
    onRestart();
  });
  root.querySelector('#btn-start')!.addEventListener('click', () => onStart(steer, drive, true));
  root.querySelector('#btn-continue')!.addEventListener('click', () => onStart(steer, drive, false));
  root.querySelector('#btn-journey')!.addEventListener('click', showRoutesModal);
  root.querySelector('#btn-routes-top')!.addEventListener('click', showRoutesModal);
  root.querySelector('#btn-camera-top')!.addEventListener('click', () => {
    closeMenu();
    onCameraOpen();
  });
  root.querySelector('#btn-ar-selfie-top')!.addEventListener('click', () => {
    closeMenu();
    onArSelfieOpen();
  });
  root.querySelector('#btn-selfie-hud')?.addEventListener('click', () => {
    closeMenu();
    onArSelfieOpen();
  });
  root.querySelector('#btn-album-top')!.addEventListener('click', () => {
    closeMenu();
    onAlbumOpen();
  });
  root.querySelector('#btn-photo')!.addEventListener('click', () => closeMenu());

  function showCard(card: CardModel): void {
    const el = root.querySelector('#card') as HTMLElement;
    const isLongList = card.choices.some(
      (c) =>
        c.id === 'close-journey' ||
        c.id === 'share-dakar' ||
        c.id === 'album-close' ||
        c.id === 'photo-save' ||
        c.id === 'photo-shutter' ||
        c.id.startsWith('wheel-') ||
        c.id.startsWith('trivia-') ||
        c.id.startsWith('bassam-') ||
        c.id.startsWith('jt-') ||
        c.id.startsWith('ouaga-'),
    );
    el.classList.toggle('card-wide', isLongList);

    const choices = card.choices
      .map((choice) => {
        const tone = choice.tone === 'warn' ? 'warn' : choice.tone === 'alt' ? 'alt' : '';
        const hint = choice.hint ? `<small class="choice-hint">${choice.hint}</small>` : '';
        return `<button type="button" class="choice ${tone}" data-choice="${choice.id}">${choice.label}${hint}</button>`;
      })
      .join('');
    const meta =
      card.clock || card.cash
        ? `<div class="clock-line"><span>${card.clock ?? ''}</span><span>${card.cash ?? ''}</span></div>`
        : '';
    const sceneBlock = card.sceneVisual
      ? card.sceneVisual.livePhotoUrl
        ? `<div class="card-scene-wrap"><img class="card-scene-img" src="${card.sceneVisual.livePhotoUrl}" alt="${card.title}" /></div>`
        : `<div class="card-scene-wrap"><canvas class="card-scene-canvas" width="280" height="104"></canvas></div>`
      : '';
    const roleSub = card.sceneVisual?.characterRole ? ` · ${card.sceneVisual.characterRole}` : '';
    const meterHtml = card.timingMeter
      ? `<div class="ice-meter-wrap"><div class="ice-meter-lbl"><span>🧊 AIM THE POUR</span><span>🎯 CENTER = BULLSEYE</span></div><div class="ice-meter-track"><div class="ice-meter-zone"></div><div id="ice-needle" class="ice-meter-needle"></div></div></div>`
      : '';
    el.innerHTML = `
      ${sceneBlock}
      <div class="card-head-row">
        <canvas class="card-peek-canvas" width="44" height="52"></canvas>
        <div class="card-head-meta">
          <p class="kicker">${card.kicker}</p>
          <h2>${card.title}</h2>
          ${card.speaker ? `<p class="speaker">🗣️ ${card.speaker}${roleSub}</p>` : ''}
        </div>
      </div>
      ${meta}
      <div class="lede">${card.body}</div>
      ${meterHtml}
      <div class="card-choices">${choices}</div>
    `;
    window.clearInterval(meterTimer);
    if (card.timingMeter) {
      meterStarted = performance.now();
      const needle = el.querySelector('#ice-needle') as HTMLElement | null;
      meterTimer = window.setInterval(() => {
        if (!needle) return;
        const pos = Math.sin(((performance.now() - meterStarted) / 1000) * 4.4) * 0.46 + 0.5;
        needle.style.left = `${(pos * 100).toFixed(1)}%`;
      }, 24);
    }
    const sceneCanvas = el.querySelector('.card-scene-canvas') as HTMLCanvasElement | null;
    if (sceneCanvas && card.sceneVisual) paintSceneVisual(sceneCanvas, card.sceneVisual);
    const peekCanvas = el.querySelector('.card-peek-canvas') as HTMLCanvasElement | null;
    if (peekCanvas) {
      paintPeekingGuy(
        peekCanvas,
        `${card.speaker ?? ''} ${card.title}`,
        card.sceneVisual?.shirtHex,
        card.sceneVisual?.hatHex,
      );
    }
    el.classList.remove('hidden');
    el.querySelectorAll<HTMLButtonElement>('[data-choice]').forEach((btn) => {
      btn.addEventListener('click', () => onChoice(btn.dataset.choice || ''));
    });
  }

  let faces: { chidima: string; uju: string } = { chidima: '', uju: '' };
  let toastActiveUntil = 0;
  let lastSubKey = '';
  let currentToastAction: (() => void) | null = null;

  const toastActionBtn = root.querySelector('#toast-action') as HTMLButtonElement;
  toastActionBtn.addEventListener('pointerdown', (e) => e.stopPropagation());
  toastActionBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const fn = currentToastAction;
    currentToastAction = null;
    toastActiveUntil = 0;
    const toastEl = root.querySelector('#toast') as HTMLElement;
    toastEl.classList.remove('show', 'has-action');
    toastActionBtn.classList.add('hidden');
    if (fn) fn();
  });

  function showPeekBubble(
    speaker: string,
    htmlOrText: string,
    isHtml: boolean,
    whoPortrait?: 'chidima' | 'uju',
    durationMs = 4200,
    action?: ToastAction,
  ): void {
    const el = root.querySelector('#toast') as HTMLElement;
    const whoEl = root.querySelector('#toast-who') as HTMLElement;
    const textEl = root.querySelector('#toast-text') as HTMLElement;
    const guyCanvas = root.querySelector('#peek-guy') as HTMLCanvasElement;
    const photoImg = root.querySelector('#sub-face') as HTMLImageElement;

    whoEl.textContent = speaker;
    if (isHtml) textEl.innerHTML = htmlOrText;
    else textEl.textContent = htmlOrText;

    if (action) {
      currentToastAction = action.onClick;
      toastActionBtn.textContent = action.label;
      toastActionBtn.classList.remove('hidden');
      el.classList.add('has-action');
    } else {
      currentToastAction = null;
      toastActionBtn.classList.add('hidden');
      el.classList.remove('has-action');
    }

    const lowSpeaker = speaker.toLowerCase();
    const portraitKey =
      whoPortrait ||
      (lowSpeaker.startsWith('chidima') && !lowSpeaker.includes('car') && !lowSpeaker.includes('suv')
        ? 'chidima'
        : lowSpeaker.startsWith('uju')
          ? 'uju'
          : undefined);

    if (portraitKey) {
      guyCanvas.classList.add('hidden');
      photoImg.classList.remove('hidden', 'portrait-uju', 'portrait-chidima');
      photoImg.classList.add(portraitKey === 'uju' ? 'portrait-uju' : 'portrait-chidima');
      photoImg.alt = portraitKey === 'uju' ? 'Uju' : 'Chidima';
      photoImg.src = portraitUrl(portraitKey);
    } else {
      photoImg.classList.add('hidden');
      photoImg.classList.remove('portrait-uju', 'portrait-chidima');
      guyCanvas.classList.remove('hidden');
      paintPeekingGuy(guyCanvas, speaker);
    }

    el.classList.add('show');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      el.classList.remove('show', 'has-action');
      toastActionBtn.classList.add('hidden');
      currentToastAction = null;
    }, durationMs);
  }

  applyPadVisibility();

  const api: Hud = {
    view,
    setDriveHidden: (hidden) => {
      stage.classList.toggle('shot', hidden);
    },
    setStats: (state, kmh, where) => {
      const dayTxt = formatDay(state.day);
      const clockTxt = formatClock(state.minutes);
      const cashTxt = `💰 ${formatUsd(state.cash)}`;
      const healthNum = Math.round(state.health);
      const healthTxt = `🔧 ${healthNum}%`;
      setText(root.querySelector('#m-day'), dayTxt);
      setText(root.querySelector('#m-clock'), clockTxt);
      setText(root.querySelector('#m-cash'), cashTxt);
      setText(root.querySelector('#m-health'), healthTxt);
      setText(root.querySelector('#ms-day-clock'), `${dayTxt} · ${clockTxt}`);
      setText(root.querySelector('#ms-cash-health'), `${cashTxt} · ${healthTxt}`);

      const fuelEl = root.querySelector('#m-fuel') as HTMLElement;
      const roundedFuel = Math.round(state.fuel);
      setText(
        fuelEl,
        roundedFuel >= TANK_LITRES
          ? `⛽ ${roundedFuel}L`
          : `⛽ ${roundedFuel}L · Fill`,
      );
      fuelEl.classList.toggle('low', state.fuel < 55 && state.fuel >= 22);
      fuelEl.classList.toggle('crit', state.fuel < 22);

      const crew = state.crew;
      const isUju = crew?.driverId === 'uju';
      const driving = isUju ? 'Uju' : 'Chidima';
      const styleHint = isUju ? 'cautious · low fuel' : 'fast · high fuel';
      const chidimaFatigue = Math.round(crew?.chidima.fatigue ?? 100);
      const ujuFatigue = Math.round(crew?.uju.fatigue ?? 100);
      const activeFatigue = isUju ? ujuFatigue : chidimaFatigue;

      setText(root.querySelector('#swap-driver-short'), driving);
      setText(root.querySelector('#m-crew'), `${driving} (${styleHint})`);
      root.querySelector('#row-chidima')!.classList.toggle('active', !isUju);
      root.querySelector('#row-uju')!.classList.toggle('active', isUju);

      if (menuOpen) {
        const fc = root.querySelector('#f-chidima') as HTMLElement;
        fc.style.width = `${chidimaFatigue}%`;
        fc.style.background = barColor(chidimaFatigue);
        setText(root.querySelector('#v-chidima'), String(chidimaFatigue));

        const fu = root.querySelector('#f-uju') as HTMLElement;
        fu.style.width = `${ujuFatigue}%`;
        fu.style.background = barColor(ujuFatigue);
        setText(root.querySelector('#v-uju'), String(ujuFatigue));

        setText(root.querySelector('#m-camp'), campaignLabel(state.campaign));
        const pct = Math.min(100, (state.campaign / 1_000_000) * 100);
        (root.querySelector('#m-bar') as HTMLElement).style.width = `${Math.max(0.7, pct)}%`;
      }

      vignette.classList.toggle('tired', activeFatigue < 15);
      setText(root.querySelector('#m-speed'), String(Math.round(kmh)));
      setText(root.querySelector('#m-where'), `${countryById(state.countryId).short} · ${where}`);
    },
    setVitals: (morale, stamina, fatigue, stomach) => {
      if (!menuOpen) return;
      setText(root.querySelector('#m-morale'), `Morale ${Math.round(morale)}`);
      setText(root.querySelector('#m-stamina'), `Stamina ${Math.round(stamina)}`);
      setText(root.querySelector('#m-fatigue'), `Driver ${Math.round(fatigue)}%`);
      setText(root.querySelector('#m-stomach'), `Stomach ${Math.round(stomach)}`);
    },
    drawMap: (z, goal, _fuelZ, heading = 0) => {
      if (Math.abs(z - lastMapZ) < 1.5 && Math.abs(heading - lastMapHeading) < 0.04) return;
      lastMapZ = z;
      lastMapHeading = heading;
      const canvas = root.querySelector('#minimap') as HTMLCanvasElement;
      const g = canvas.getContext('2d');
      if (!g) return;
      g.clearRect(0, 0, 90, 90);
      g.fillStyle = '#d5dfb8';
      g.fillRect(0, 0, 90, 90);

      // Subtle Ride Danfo road grid lines + route corridor
      g.strokeStyle = 'rgba(100,116,139,0.45)';
      g.lineWidth = 3;
      const shift = ((z * 0.4) % 22 + 22) % 22;
      for (let gy = shift - 22; gy < 92; gy += 22) {
        g.beginPath();
        g.moveTo(0, gy);
        g.lineTo(90, gy);
        g.stroke();
      }
      g.strokeStyle = '#3c4148';
      g.lineWidth = 7;
      g.beginPath();
      g.moveTo(45, 6);
      g.lineTo(45, 84);
      g.stroke();

      const mark = (zz: number, color: string, h = 3) => {
        const t = 1 - Math.min(1, Math.max(0, zz / goal));
        g.fillStyle = color;
        g.fillRect(38, 8 + t * 72, 14, h);
      };
      for (const stop of FUEL_STOPS) mark(stop.z, '#16a34a', 2.5);
      mark(goal, '#dc2626', 4);

      const carY = 8 + (1 - Math.min(1, Math.max(0, z / goal))) * 72;
      g.save();
      g.translate(45, carY);
      g.rotate(-heading);
      g.fillStyle = '#ff4d12';
      g.strokeStyle = '#14233b';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(0, -6);
      g.lineTo(5, 5);
      g.lineTo(-5, 5);
      g.closePath();
      g.fill();
      g.stroke();
      g.restore();
    },
    drawCircleOverlay: (stick, compass = null) => {
      // Update GPU-composited compass DOM node with zero synchronous layout queries or full-screen 2D canvas clears!
      const compassWrap = root.querySelector('#hud-compass') as HTMLElement | null;
      if (compassWrap) {
        const showCompass = Boolean(compass && !menuOpen);
        compassWrap.classList.toggle('hidden', !showCompass);
        if (showCompass && compass) {
          const arrow = root.querySelector('#hud-compass-arrow') as HTMLElement | null;
          if (arrow) arrow.style.transform = `rotate(${compass.angle.toFixed(3)}rad)`;
          setText(root.querySelector('#hud-compass-lbl'), compass.label);
        }
      }

      const nowMs = performance.now();
      const needCanvas = Boolean(stick) || nowMs < hudWaveUntil;
      if (!needCanvas) {
        if (hudCanvasDirty) {
          const g = hudCanvas.getContext('2d');
          g?.clearRect(0, 0, hudCanvas.width, hudCanvas.height);
          hudCanvasDirty = false;
        }
        return;
      }

      const w = view.clientWidth || window.innerWidth;
      const h = view.clientHeight || window.innerHeight;
      if (hudCanvas.width !== w || hudCanvas.height !== h) {
        hudCanvas.width = w;
        hudCanvas.height = h;
      }
      const g = hudCanvas.getContext('2d');
      if (!g) return;
      g.clearRect(0, 0, w, h);
      hudCanvasDirty = true;

      // Animated foreground waving hands emerging at left & right cabin edges when 👋 Wave! is pushed!
      if (nowMs < hudWaveUntil) {
        const rem = (hudWaveUntil - nowMs) / 1000;
        const ext = rem > 1.35 ? (1.6 - rem) / 0.25 : rem < 0.25 ? rem / 0.25 : 1;
        const swing = Math.sin(nowMs * 0.016) * 0.34;
        for (const side of [-1, 1] as const) {
          g.save();
          const hx = side < 0 ? w * 0.22 * ext : w - w * 0.22 * ext;
          const hy = h * 0.72;
          g.translate(hx, hy);
          g.rotate(side * 0.35 + swing * side);
          g.font = '44px system-ui, sans-serif';
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.fillText('👋🏾', 0, 0);
          g.restore();
        }
      }

      if (!stick) return;
      const sharp = Math.abs(stick.steer) >= 0.7;
      g.save();
      g.strokeStyle = 'rgba(255, 248, 236, 0.88)';
      g.lineWidth = 2;
      g.setLineDash([5, 4]);
      g.beginPath();
      g.arc(stick.ax, stick.ay, stick.leashPx, 0, Math.PI * 2);
      g.stroke();
      g.setLineDash([]);

      g.fillStyle = 'rgba(255, 248, 236, 0.25)';
      g.beginPath();
      g.arc(stick.ax, stick.ay, stick.deadzonePx, 0, Math.PI * 2);
      g.fill();

      g.strokeStyle = sharp ? '#f59e0b' : '#46d27a';
      g.lineWidth = 3.5;
      g.beginPath();
      g.moveTo(stick.ax, stick.ay);
      g.lineTo(stick.x, stick.ay);
      g.stroke();

      g.fillStyle = sharp ? '#f59e0b' : '#46d27a';
      g.strokeStyle = '#14233b';
      g.lineWidth = 2.5;
      g.beginPath();
      g.arc(stick.x, stick.y, 14, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      g.restore();
    },
    toast: (speaker, text, action) => {
      const ms = action ? 9000 : 4200;
      toastActiveUntil = performance.now() + ms;
      // The bubble appears the moment its voice clip starts (clips are preloaded), so text and voice stay together.
      speakVoice(speaker, text, {
        priority: true,
        onStart: () => {
          toastActiveUntil = performance.now() + ms;
          showPeekBubble(speaker, text, false, undefined, ms, action);
        },
      });
    },
    pilotNotice: (text, ms = 2000) => {
      const chip = root.querySelector('#pilot-chip') as HTMLElement;
      chip.textContent = text;
      chip.classList.remove('hidden');
      window.clearTimeout(chipTimer);
      chipTimer = window.setTimeout(() => chip.classList.add('hidden'), ms);
    },
    showTitle: ({ continueSave }) => {
      root.querySelector('#title')!.classList.remove('hidden');
      root.querySelector('#btn-continue')!.classList.toggle('hidden', !continueSave);
    },
    hideTitle: () => {
      unlockVoices();
      root.querySelector('#title')!.classList.add('hidden');
    },
    showCard,
    hideCard: () => {
      window.clearInterval(meterTimer);
      root.querySelector('#card')!.classList.add('hidden');
    },
    showMinorEncounter: (data) => {
      const box = root.querySelector('#minor-encounter') as HTMLElement | null;
      if (!box) return;
      window.clearTimeout(minorEncounterTimer);
      const photoHtml = data.photoUrl
        ? `<img class="me-photo" src="${data.photoUrl}" alt="${data.title}" />`
        : '';
      box.innerHTML = `
        <div class="me-top">
          ${photoHtml}
          <div class="me-meta">
            <div class="me-kicker">${data.kicker}</div>
            <div class="me-title">${data.title}</div>
            <span class="me-badge">${data.badge}</span>
          </div>
        </div>
        <p class="me-body">${data.body}</p>
        <div class="me-greet">👋 ${data.greetingLine}</div>
      `;
      box.classList.remove('hidden');
      box.classList.add('show');
      minorEncounterTimer = window.setTimeout(() => {
        box.classList.remove('show');
        box.classList.add('hidden');
      }, Math.max(2500, data.durationMs));
    },
    hideMinorEncounter: () => {
      window.clearTimeout(minorEncounterTimer);
      const box = root.querySelector('#minor-encounter') as HTMLElement | null;
      if (!box) return;
      box.classList.remove('show');
      box.classList.add('hidden');
    },
    showCaption: (text) => {
      const el = root.querySelector('#caption') as HTMLElement;
      el.textContent = text;
      el.classList.remove('hidden');
    },
    hideCaption: () => root.querySelector('#caption')!.classList.add('hidden'),
    showSub: (local, english, who) => {
      const key = `${local}|${english}|${who ?? ''}`;
      if (key === lastSubKey) return;
      // A toast is on screen: don't mark this line as shown, so it still plays once the toast ends (if we're still in its zone).
      if (performance.now() < toastActiveUntil) return;
      lastSubKey = key;
      const speakerLabel = who === 'uju' ? 'Uju' : who === 'chidima' ? 'Chidima' : 'Roadside';
      speakVoice(speakerLabel, local, {
        who,
        secondaryText: english,
        onStart: () => {
          if (performance.now() < toastActiveUntil) return;
          showPeekBubble(
            speakerLabel,
            `<b>${local}</b><small style="display:block;opacity:.8;margin-top:1px">${english}</small>`,
            true,
            who,
            4400,
          );
        },
      });
    },
    setPortraits: (next) => {
      faces = next;
    },
    hideSub: () => {
      lastSubKey = '';
      if (performance.now() >= toastActiveUntil) {
        root.querySelector('#toast')!.classList.remove('show');
      }
    },
    setCharity: (cancer, autism, goalCancer, goalAutism) => {
      setText(root.querySelector('#c-cancer'), `$${cancer} SAMPLE`);
      setText(root.querySelector('#c-autism'), `$${autism} SAMPLE`);
      setText(root.querySelector('#charity-pill-lbl'), `$${cancer + autism} SAMPLE`);
      (root.querySelector('#b-cancer') as HTMLElement).style.width = `${Math.min(100, (cancer / goalCancer) * 100)}%`;
      (root.querySelector('#b-autism') as HTMLElement).style.width = `${Math.min(100, (autism / goalAutism) * 100)}%`;
    },
    setCoins: (_coins, awareness, pulse = false, pinkCoins = 0, blueCoins = 0) => {
      setText(root.querySelector('#m-coins'), `💗 ${pinkCoins} · 💙 ${blueCoins} · ✨ ${awareness}`);
      if (pulse) {
        for (const sel of ['#charity', '#btn-charity-pill']) {
          const el = root.querySelector(sel) as HTMLElement | null;
          if (!el) continue;
          el.classList.remove('pulse');
          el.classList.add('pulse');
          window.setTimeout(() => el.classList.remove('pulse'), 320);
        }
      }
    },
    setMusicTrackLabel: (label) => {
      const clean = label.replace(/^♪\s*/, '');
      setText(root.querySelector('#cb-music'), `🎵 ${clean}`);
      setText(root.querySelector('#set-music-track'), `🎵 ${clean}`);
    },
    setCausePick: (cause) => {
      root.querySelectorAll<HTMLButtonElement>('[data-cause]').forEach((b) => {
        b.classList.toggle('on', b.dataset.cause === cause);
      });
    },
    setWaveVisible: (visible) => {
      root.querySelector('#btn-wave-pop')!.classList.toggle('hidden', !visible);
    },
    triggerHudWave: () => {
      hudWaveUntil = performance.now() + 1600;
    },
    sampleTimingMeter: () => {
      return Math.sin(((performance.now() - meterStarted) / 1000) * 4.4) * 0.46 + 0.5;
    },
    showPolaroid: (url, caption, sub) => {
      const flash = root.querySelector('#shutter-flash') as HTMLElement;
      flash.classList.add('on');
      window.setTimeout(() => flash.classList.remove('on'), 110);
      const wrap = root.querySelector('#rv-polaroid') as HTMLElement;
      const pImg = root.querySelector('#rv-polaroid-img') as HTMLImageElement;
      pImg.src = url;
      pImg.alt = caption;
      root.querySelector('#rv-polaroid-cap')!.textContent = caption;
      root.querySelector('#rv-polaroid-sub')!.textContent = sub;
      wrap.classList.remove('hidden');
      window.clearTimeout(polaroidTimer);
      polaroidTimer = window.setTimeout(() => wrap.classList.add('hidden'), 7000);
    },
    burst: () => {
      const box = root.querySelector('#confetti') as HTMLElement;
      box.innerHTML = '';
      for (let i = 0; i < 28; i++) {
        const bit = document.createElement('i');
        bit.style.left = `${(i * 37) % 100}%`;
        bit.style.background = i % 2 ? '#f472b6' : '#f5d90a';
        bit.style.animationDelay = `${(i % 6) * 0.05}s`;
        box.appendChild(bit);
      }
      box.classList.add('on');
      window.setTimeout(() => box.classList.remove('on'), 6400);
    },
    showShare: (url) => {
      const img = root.querySelector('#share-view') as HTMLImageElement;
      img.src = url;
      img.classList.remove('hidden');
    },
    hideShare: () => root.querySelector('#share-view')!.classList.add('hidden'),
    setControlConfig: (nextSteer, nextDrive) => {
      steer = nextSteer;
      drive = pairOk(nextSteer, nextDrive) ? nextDrive : nearestDrive(nextSteer, nextDrive);
      applyPadVisibility();
    },
    setAutoDriveVisual: (on) => {
      const btn = root.querySelector('#btn-autodrive') as HTMLButtonElement;
      const lbl = root.querySelector('#autodrive-lbl') as HTMLElement;
      setText(lbl, `Auto: ${on ? 'ON' : 'OFF'}`);
      btn.classList.toggle('auto-on', on);
    },
    setTurboVisual: (on) => {
      const btn = root.querySelector('#btn-turbo') as HTMLButtonElement;
      btn.classList.toggle('active-turbo', on);
    },
    setBoostMeter: (remainingSec, totalSec) => {
      const box = root.querySelector('#boost-hud') as HTMLElement;
      const fill = root.querySelector('#boost-fill') as HTMLElement;
      const label = root.querySelector('#boost-time') as HTMLElement;
      const active = remainingSec > 0.01;
      stage.classList.toggle('boost-active', active);
      box.classList.toggle('hidden', !active);
      if (!active) return;
      const pct = Math.max(0, Math.min(100, (remainingSec / Math.max(0.1, totalSec)) * 100));
      fill.style.width = `${pct.toFixed(1)}%`;
      label.textContent = `${remainingSec.toFixed(1)}s`;
    },
    isToastBusy: () => performance.now() < toastActiveUntil,
    showBoostReaction: (text) => {
      if (performance.now() < toastActiveUntil) return;
      showPeekBubble('Uju', text, false, 'uju', 2500);
    },
    openPadPicker,
    closePadPicker,
    isPickerOpen: () => pickerOpen,
    openMenu,
    closeMenu,
    isMenuOpen: () => menuOpen,
    syncSettingsUi: (prefs) => {
      const musicOn = !prefs.musicMuted;
      musicHudBtn.classList.toggle('music-on', musicOn);
      musicHudBtn.classList.toggle('music-off', !musicOn);
      musicHudBtn.setAttribute('aria-pressed', prefs.musicMuted ? 'true' : 'false');
      musicHudBtn.setAttribute('aria-label', musicOn ? 'Mute background music' : 'Turn background music on');
      musicHudBtn.querySelector('.ico-music-on')?.classList.toggle('hidden', !musicOn);
      musicHudBtn.querySelector('.ico-music-off')?.classList.toggle('hidden', musicOn);
      setText(root.querySelector('#music-hud-lbl'), musicOn ? 'Music' : 'Muted');

      const setMusicBtn = root.querySelector('#set-music-toggle') as HTMLButtonElement;
      setMusicBtn.classList.toggle('on', musicOn);
      setMusicBtn.setAttribute('aria-pressed', musicOn ? 'true' : 'false');
      setText(setMusicBtn, `🎵 Music: ${musicOn ? 'ON' : 'OFF'}`);
      const mPct = Math.round(prefs.musicVol * 100);
      (root.querySelector('#set-music-vol') as HTMLInputElement).value = String(mPct);
      setText(root.querySelector('#set-music-pct'), `${mPct}%`);

      const voiceOn = !prefs.voiceMuted;
      const setVoiceBtn = root.querySelector('#set-voice-toggle') as HTMLButtonElement;
      setVoiceBtn.classList.toggle('on', voiceOn);
      setVoiceBtn.setAttribute('aria-pressed', voiceOn ? 'true' : 'false');
      setText(setVoiceBtn, `🗣️ Voices: ${voiceOn ? 'ON' : 'OFF'}`);
      const vPct = Math.round(prefs.voiceVol * 100);
      (root.querySelector('#set-voice-vol') as HTMLInputElement).value = String(vPct);
      setText(root.querySelector('#set-voice-pct'), `${vPct}%`);

      const sfxOn = !prefs.sfxMuted;
      const setSfxBtn = root.querySelector('#set-sfx-toggle') as HTMLButtonElement;
      setSfxBtn.classList.toggle('on', sfxOn);
      setSfxBtn.setAttribute('aria-pressed', sfxOn ? 'true' : 'false');
      setText(setSfxBtn, `🔊 Engine & SFX: ${sfxOn ? 'ON' : 'OFF'}`);
      const sPct = Math.round(prefs.sfxVol * 100);
      (root.querySelector('#set-sfx-vol') as HTMLInputElement).value = String(sPct);
      setText(root.querySelector('#set-sfx-pct'), `${sPct}%`);

      const wxBtn = root.querySelector('#set-weather-auto') as HTMLButtonElement;
      wxBtn.classList.toggle('on', prefs.weatherAuto);
      wxBtn.setAttribute('aria-pressed', prefs.weatherAuto ? 'true' : 'false');
      setText(wxBtn, `🌦️ Auto Weather: ${prefs.weatherAuto ? 'ON' : 'OFF'}`);

      root.querySelectorAll<HTMLButtonElement>('[data-gfx]').forEach((b) => {
        b.classList.toggle('on', b.dataset.gfx === prefs.graphicsQuality);
      });
    },
    pads: {
      arrowUp: root.querySelector('#arr-up') as HTMLButtonElement,
      arrowDown: root.querySelector('#arr-down') as HTMLButtonElement,
      arrowLeft: root.querySelector('#arr-left') as HTMLButtonElement,
      arrowRight: root.querySelector('#arr-right') as HTMLButtonElement,
      footGas: root.querySelector('#btn-accel') as HTMLButtonElement,
      footBrake: root.querySelector('#btn-brake') as HTMLButtonElement,
      footLeft: root.querySelector('#btn-left') as HTMLButtonElement,
      footRight: root.querySelector('#btn-right') as HTMLButtonElement,
      joyZone: root.querySelector('#joy-zone') as HTMLElement,
      joyBase: root.querySelector('#joy-base') as HTMLElement,
      joyKnob: root.querySelector('#joy-knob') as HTMLElement,
      joyGlowL: root.querySelector('#joy-glow-l') as HTMLElement,
      joyGlowR: root.querySelector('#joy-glow-r') as HTMLElement,
      joyTurnL: root.querySelector('#joy-turn-l') as SVGElement | null,
      joyTurnR: root.querySelector('#joy-turn-r') as SVGElement | null,
      joyGas: root.querySelector('#joy-gas') as HTMLButtonElement,
      joyBrake: root.querySelector('#joy-brake') as HTMLButtonElement,
      smLeft: root.querySelector('#sm-left') as HTMLButtonElement,
      smRight: root.querySelector('#sm-right') as HTMLButtonElement,
      smBrake: root.querySelector('#sm-brake') as HTMLButtonElement,
      smGo: root.querySelector('#sm-go') as HTMLButtonElement,
      wheelBase: root.querySelector('#wheel-base') as HTMLElement,
      wheelKnob: root.querySelector('#wheel-knob') as HTMLElement,
      trotroTrack: root.querySelector('#trotro-track') as HTMLElement,
      trotroPuck: root.querySelector('#trotro-puck') as HTMLElement,
      trotroLeft: root.querySelector('#trotro-left') as HTMLButtonElement,
      trotroRight: root.querySelector('#trotro-right') as HTMLButtonElement,
      trotroLeds: Array.from(root.querySelectorAll<HTMLElement>('#trotro-pad .tp-led')),
      hornTop: root.querySelector('#btn-horn') as HTMLButtonElement,
      hornPad: root.querySelector('#btn-horn-pad') as HTMLButtonElement,
      hop: root.querySelector('#btn-hop') as HTMLButtonElement,
      rev: root.querySelector('#btn-rev') as HTMLButtonElement,
      uturn: root.querySelector('#btn-uturn') as HTMLButtonElement,
      turbo: root.querySelector('#btn-turbo') as HTMLButtonElement,
      autoDrive: root.querySelector('#btn-autodrive') as HTMLButtonElement,
      swap: root.querySelector('#btn-swap') as HTMLButtonElement,
    },
    set onStart(fn) {
      onStart = fn;
    },
    get onStart() {
      return onStart;
    },
    set onConfigChange(fn) {
      onConfigChange = fn;
    },
    get onConfigChange() {
      return onConfigChange;
    },
    set onAutoDriveToggle(fn) {
      onAutoDriveToggle = fn;
    },
    get onAutoDriveToggle() {
      return onAutoDriveToggle;
    },
    set onRefuel(fn) {
      onRefuel = fn;
    },
    get onRefuel() {
      return onRefuel;
    },
    set onWave(fn) {
      onWave = fn;
    },
    get onWave() {
      return onWave;
    },
    set onCausePick(fn) {
      onCausePick = fn;
    },
    get onCausePick() {
      return onCausePick;
    },
    set onAlbumOpen(fn) {
      onAlbumOpen = fn;
    },
    get onAlbumOpen() {
      return onAlbumOpen;
    },
    set onCameraOpen(fn) {
      onCameraOpen = fn;
    },
    get onCameraOpen() {
      return onCameraOpen;
    },
    set onArSelfieOpen(fn) {
      onArSelfieOpen = fn;
    },
    get onArSelfieOpen() {
      return onArSelfieOpen;
    },
    set onChoice(fn) {
      onChoice = fn;
    },
    get onChoice() {
      return onChoice;
    },
    set onPause(fn) {
      onPause = fn;
    },
    get onPause() {
      return onPause;
    },
    set onRestart(fn) {
      onRestart = fn;
    },
    get onRestart() {
      return onRestart;
    },
    set onMusicToggle(fn) {
      onMusicToggle = fn;
    },
    get onMusicToggle() {
      return onMusicToggle;
    },
    set onMusicVolChange(fn) {
      onMusicVolChange = fn;
    },
    get onMusicVolChange() {
      return onMusicVolChange;
    },
    set onVoiceToggle(fn) {
      onVoiceToggle = fn;
    },
    get onVoiceToggle() {
      return onVoiceToggle;
    },
    set onVoiceVolChange(fn) {
      onVoiceVolChange = fn;
    },
    get onVoiceVolChange() {
      return onVoiceVolChange;
    },
    set onSfxToggle(fn) {
      onSfxToggle = fn;
    },
    get onSfxToggle() {
      return onSfxToggle;
    },
    set onSfxVolChange(fn) {
      onSfxVolChange = fn;
    },
    get onSfxVolChange() {
      return onSfxVolChange;
    },
    set onWeatherAutoToggle(fn) {
      onWeatherAutoToggle = fn;
    },
    get onWeatherAutoToggle() {
      return onWeatherAutoToggle;
    },
    set onGraphicsQualityChange(fn) {
      onGraphicsQualityChange = fn;
    },
    get onGraphicsQualityChange() {
      return onGraphicsQualityChange;
    },
    set onCoinStoreOpen(fn) {
      onCoinStoreOpen = fn;
    },
    get onCoinStoreOpen() {
      return onCoinStoreOpen;
    },
    set onCreditsOpen(fn) {
      onCreditsOpen = fn;
    },
    get onCreditsOpen() {
      return onCreditsOpen;
    },
    set onMenuOpenChange(fn) {
      onMenuOpenChange = fn;
    },
    get onMenuOpenChange() {
      return onMenuOpenChange;
    },
  };
  return api;
}
