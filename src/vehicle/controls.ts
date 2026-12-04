import type { DriveMode, SteerMode } from '../core/types';
import type { DriveInput } from './physics';

export interface HoldState {
  gas: boolean;
  brake: boolean;
  left: boolean;
  right: boolean;
  rev: boolean;
}

export interface CircleStickOverlay {
  ax: number;
  ay: number;
  x: number;
  y: number;
  steer: number;
  leashPx: number;
  deadzonePx: number;
}

export interface SampledControls extends DriveInput {
  reverseHeld: boolean;
  manualActive: boolean;
  cruiseOn: boolean;
}

// =========================================================================
// EXACT TROTRO DRIVER 7-LAYER CHASING-ANCHOR THUMBSTICK & TR WHEEL CONSTANTS
// =========================================================================
const DEADZONE_PX = 7;
const SPAN_PX = 57;
const LEASH_PX = 64;
const RELEASE_DECAY_MS = 240;
const SWIPE_BRAKE_PX = 42;
const SIDE_ZONE = 0.25;

// Trotro progressive button / side-hold steering (narrow 0.42 -> full 1.0 after 0.24s)
const TR_NARROW = 0.42;
const TR_WIDE_T = 0.24;
const TR_IN_RATE = 5.8;
const TR_OUT_RATE = 8.8;
const TR_GRACE_MS = 70;
const TR_THROTTLE_RAMP_S = 0.75;

const WHEEL_R = 46;

// Trotro / Ride Danfo cubic floating-origin joystick
const JOY_R = 50;
const JOY_DEAD = 0.1;
const JOY_EXPO = 0.65;
const JOY_LEASH = 24;
const JOY_IN_RATE = 7.5;
const JOY_OUT_RATE = 11.5;

export function createControls(view: HTMLElement): {
  setModes: (steer: SteerMode, drive: DriveMode) => void;
  setMode: (mode: SteerMode) => void;
  setPaused: (paused: boolean) => void;
  resetAll: () => void;
  sample: (dt?: number) => SampledControls;
  hornEdge: () => boolean;
  hopEdge: () => boolean;
  uturnEdge: () => boolean;
  turboEdge: () => boolean;
  pickerEdge: () => boolean;
  circleOverlay: () => CircleStickOverlay | null;
  attachHold: (el: HTMLElement, which: keyof HoldState) => void;
  attachWheel: (baseEl: HTMLElement, knobEl?: HTMLElement) => void;
  attachJoystick: (
    zoneEl: HTMLElement,
    baseEl: HTMLElement,
    knobEl: HTMLElement,
    glowL: HTMLElement,
    glowR: HTMLElement,
    turnL?: SVGElement | null,
    turnR?: SVGElement | null,
  ) => void;
  attachTrotroPad: (
    trackEl: HTMLElement,
    puckEl: HTMLElement,
    leftWingEl: HTMLElement,
    rightWingEl: HTMLElement,
    leds: HTMLElement[],
  ) => void;
  attachCruiseBtn: (goEl: HTMLElement) => void;
  attachTap: (el: HTMLElement, action: 'hop' | 'horn' | 'uturn' | 'turbo') => void;
  setCruise: (on: boolean) => void;
  wheelVisual: () => number;
} {
  const keys = new Set<string>();
  const holdSets: Record<keyof HoldState, Set<number>> = {
    gas: new Set(),
    brake: new Set(),
    left: new Set(),
    right: new Set(),
    rev: new Set(),
  };
  const lastRelAt: Record<keyof HoldState, number> = {
    gas: -1e9,
    brake: -1e9,
    left: -1e9,
    right: -1e9,
    rev: -1e9,
  };
  const holdEls: { el: HTMLElement; set: Set<number> }[] = [];

  let mode: SteerMode = 'circle';
  let driveMode: DriveMode = 'auto';
  let paused = false;

  let horn = false;
  let hop = false;
  let uturn = false;
  let turbo = false;
  let picker = false;
  let cruiseOn = false;
  let cruiseGoEl: HTMLElement | null = null;

  // 7-Layer Trotro Chasing-Anchor Thumbstick (works on both 3D road & bottom-center Trotro Pad!)
  const stick = {
    down: false,
    onPad: false,
    id: -1,
    ax: 0,
    ay: 0,
    x: 0,
    y: 0,
    sx0: 0,
    roadSide: 0,
    steer: 0,
    lastHeldSteer: 0,
    lastReleaseAt: -1e9,
  };

  // Bottom-center visible Trotro One-Thumb Pad UI refs
  const trotroUi = {
    trackEl: null as HTMLElement | null,
    puckEl: null as HTMLElement | null,
    leds: [] as HTMLElement[],
    wingLeft: new Set<number>(),
    wingRight: new Set<number>(),
  };

  // Trotro progressive rate-limited wheel state
  let trWheel = 0;
  let trDir = 0;
  let trHoldT = 0;
  let trThrottle = 0.25;
  let trWasAccel = false;

  // 2D Analog wheel state
  const wheel = {
    active: false,
    id: -1,
    dx: 0,
    dy: 0,
    steer: 0,
    throttle: 0,
    brake: 0,
    knobEl: null as HTMLElement | null,
  };

  // Trotro cubic floating-origin Virtual Joystick state
  const joy = {
    down: false,
    id: -1,
    ox: 0,
    oy: 0,
    kx: 0,
    ky: 0,
    out: 0,
    live: false,
    steer: 0,
    throttle: 0,
    brake: 0,
    baseEl: null as HTMLElement | null,
    knobEl: null as HTMLElement | null,
    glowL: null as HTMLElement | null,
    glowR: null as HTMLElement | null,
    turnL: null as SVGElement | null,
    turnR: null as SVGElement | null,
  };

  function joyCurve(nx: number, dz: number): number {
    const a = Math.abs(nx);
    if (a <= dz) return 0;
    const u = Math.min(1, (a - JOY_DEAD) / (1 - JOY_DEAD));
    return Math.sign(nx) * Math.max(0, (1 - JOY_EXPO) * u + JOY_EXPO * u * u * u);
  }

  function stickSteerCalc(): number {
    if (!stick.down) return 0;
    const dx = stick.x - stick.ax;
    const adx = Math.abs(dx);
    return adx <= DEADZONE_PX ? 0 : Math.sign(dx) * Math.min(1, (adx - DEADZONE_PX) / SPAN_PX);
  }

  function stickMoveHorizontalChasing(px: number, py: number): void {
    stick.x = px;
    stick.y = py;
    // Exact Trotro horizontal chasing-anchor leash: instant direction reversal with zero slack!
    if (px - stick.ax > LEASH_PX) stick.ax = px - LEASH_PX;
    else if (stick.ax - px > LEASH_PX) stick.ax = px + LEASH_PX;
    stick.steer = stickSteerCalc();
    stick.lastHeldSteer = stick.steer;
  }

  function paintTrotroPad(liveSteer: number, braking: boolean): void {
    if (trotroUi.puckEl) {
      const maxSlide = 64;
      const tx = clamp(liveSteer * maxSlide, -maxSlide, maxSlide);
      const ty = braking ? 7 : stick.down || trotroUi.wingLeft.size > 0 || trotroUi.wingRight.size > 0 ? -2 : 0;
      trotroUi.puckEl.style.transform = `translate(${tx.toFixed(1)}px, ${ty}px)`;
      trotroUi.puckEl.classList.toggle('active', Math.abs(liveSteer) > 0.04 || stick.down);
      trotroUi.puckEl.classList.toggle('braking', braking);
    }
    if (trotroUi.leds.length === 11) {
      const absS = Math.abs(liveSteer);
      const litCount = absS <= 0.04 ? 0 : Math.min(5, Math.ceil(absS * 5));
      const signS = Math.sign(liveSteer);
      for (let i = 0; i < 11; i++) {
        const m = i - 5;
        const led = trotroUi.leds[i];
        if (m === 0) {
          led.dataset.state = braking ? 'brake' : stick.down ? 'center' : 'off';
        } else {
          const on = Math.sign(m) === signS && Math.abs(m) <= litCount;
          led.dataset.state = !on ? 'off' : Math.abs(m) >= 4 ? 'turn' : 'lane';
        }
      }
    }
  }

  function syncCruiseButton(next: boolean): void {
    cruiseOn = next && driveMode === 'cruise' && !paused;
    if (!cruiseGoEl) return;
    cruiseGoEl.classList.toggle('on', cruiseOn);
    cruiseGoEl.setAttribute('aria-pressed', cruiseOn ? 'true' : 'false');
    const ico = cruiseGoEl.querySelector('.sm-go-ico');
    const big = cruiseGoEl.querySelector('.sm-go-big');
    const sub = cruiseGoEl.querySelector('.sm-go-sub');
    if (ico) ico.textContent = cruiseOn ? '■' : '▶';
    if (big) big.textContent = cruiseOn ? 'STOP' : 'GO';
    if (sub) sub.textContent = cruiseOn ? 'CRUISE ON · tap to stop' : 'tap to cruise';
  }

  function paintJoystick(): void {
    if (!joy.knobEl || !joy.baseEl) return;
    const st = joy.steer;
    joy.knobEl.style.transform = `translate(${joy.kx.toFixed(1)}px, ${(joy.ky * 0.45).toFixed(1)}px) rotate(${(st * 18).toFixed(1)}deg)`;
    if (joy.glowL) joy.glowL.style.opacity = Math.max(0, -st).toFixed(2);
    if (joy.glowR) joy.glowR.style.opacity = Math.max(0, st).toFixed(2);
    const tl = st <= -0.68;
    const tr = st >= 0.68;
    if (joy.turnL) {
      joy.turnL.setAttribute('opacity', tl ? '1' : '0.5');
      joy.turnL.setAttribute('stroke-width', tl ? '8' : '5');
    }
    if (joy.turnR) {
      joy.turnR.setAttribute('opacity', tr ? '1' : '0.5');
      joy.turnR.setAttribute('stroke-width', tr ? '8' : '5');
    }
    joy.baseEl.classList.toggle('turning', tl || tr);
  }

  function releaseStick(): void {
    if (stick.down) stick.lastReleaseAt = performance.now();
    stick.down = false;
    stick.onPad = false;
    stick.id = -1;
    stick.roadSide = 0;
    stick.steer = 0;
  }

  function releaseJoystick(): void {
    joy.down = false;
    joy.id = -1;
    joy.kx = 0;
    joy.ky = 0;
    joy.out = 0;
    joy.live = false;
    joy.throttle = 0;
    joy.brake = 0;
    if (joy.knobEl) joy.knobEl.classList.add('spring');
    if (joy.baseEl) joy.baseEl.classList.remove('active');
    paintJoystick();
  }

  function resetAll(): void {
    keys.clear();
    for (const k of Object.keys(holdSets) as (keyof HoldState)[]) holdSets[k].clear();
    for (const item of holdEls) item.el.classList.remove('pressed', 'down');
    trotroUi.wingLeft.clear();
    trotroUi.wingRight.clear();
    releaseStick();
    releaseJoystick();
    wheel.active = false;
    wheel.id = -1;
    trWheel = 0;
    trDir = 0;
    trHoldT = 0;
    paintTrotroPad(0, false);
  }

  const onKey = (e: KeyboardEvent, down: boolean) => {
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
    if (e.repeat && down) return;

    keys[down ? 'add' : 'delete'](e.code);

    if (down && !paused) {
      if (e.code === 'KeyH') horn = true;
      if (e.code === 'Space') {
        hop = true;
        e.preventDefault();
      }
      if (e.code === 'KeyU') uturn = true;
      if (e.code === 'KeyT') turbo = true;
      if (e.code === 'KeyG' && driveMode === 'cruise') syncCruiseButton(!cruiseOn);
    }
    if (down && e.code === 'KeyC') picker = true;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
  };
  window.addEventListener('keydown', (e) => onKey(e, true));
  window.addEventListener('keyup', (e) => onKey(e, false));
  window.addEventListener('blur', resetAll);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      syncCruiseButton(false);
      resetAll();
    }
  });
  // Lift-off safety net for mobile multi-touch / system gestures
  const allFingersUp = (e: TouchEvent) => {
    if (e.touches && e.touches.length === 0) {
      releaseStick();
      releaseJoystick();
      trotroUi.wingLeft.clear();
      trotroUi.wingRight.clear();
    }
  };
  document.addEventListener('touchend', allFingersUp, { capture: true, passive: true });
  document.addEventListener('touchcancel', allFingersUp, { capture: true, passive: true });

  // Trotro One-Thumb Road Touch: always active on the 3D road canvas so touching/sliding the road ALWAYS steers smoothly!
  view.addEventListener('pointerdown', (e) => {
    if (paused) return;
    if ((e.target as HTMLElement).closest('button, .card, .title-card, .cs-panel, .trotro-pad')) return;
    if (stick.down) return;
    const rect = view.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    stick.down = true;
    stick.onPad = false;
    stick.id = e.pointerId;
    stick.ax = px;
    stick.ay = py;
    stick.x = px;
    stick.y = py;
    stick.sx0 = px;
    stick.steer = 0;
    // Trotro outer-quarter side-hold zone (tap/hold left 25% or right 25% of road to steer that way!)
    stick.roadSide =
      mode === 'slide'
        ? px < rect.width * SIDE_ZONE
          ? -1
          : px > rect.width * (1 - SIDE_ZONE)
            ? 1
            : 0
        : 0;
    try {
      view.setPointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
  });
  view.addEventListener('pointermove', (e) => {
    if (!stick.down || stick.onPad || e.pointerId !== stick.id) return;
    const rect = view.getBoundingClientRect();
    stickMoveHorizontalChasing(e.clientX - rect.left, e.clientY - rect.top);
  });
  const endRoadStick = (e: PointerEvent) => {
    if (stick.down && !stick.onPad && e.pointerId === stick.id) releaseStick();
  };
  view.addEventListener('pointerup', endRoadStick);
  view.addEventListener('pointercancel', endRoadStick);
  view.addEventListener('lostpointercapture', endRoadStick);
  view.addEventListener('contextmenu', (e) => e.preventDefault());

  function heldWithGrace(which: keyof HoldState, now: number): boolean {
    if (holdSets[which].size > 0) return true;
    if (which === 'left' || which === 'right') return now - lastRelAt[which] < TR_GRACE_MS;
    return false;
  }

  function sample(dt = 1 / 60): SampledControls {
    const now = performance.now();
    if (paused) {
      paintTrotroPad(0, false);
      return { throttle: 0, steer: 0, reverseHeld: false, manualActive: false, cruiseOn: false };
    }

    // 1. Analog Wheel update
    if (!wheel.active) {
      const k = Math.min(1, dt * 12);
      wheel.dx += (0 - wheel.dx) * k;
      wheel.dy += (0 - wheel.dy) * k;
      if (Math.abs(wheel.dx) < 0.3) wheel.dx = 0;
      if (Math.abs(wheel.dy) < 0.3) wheel.dy = 0;
    }
    const wnx = wheel.dx / WHEEL_R;
    const wny = wheel.dy / WHEEL_R;
    const wdz = 0.08;
    const wsx = Math.abs(wnx) < wdz ? 0 : (Math.sign(wnx) * (Math.abs(wnx) - wdz)) / (1 - wdz);
    wheel.steer = Math.sign(wsx) * Math.min(1, Math.abs(wsx) * (0.6 + 0.4 * Math.abs(wsx)) * 1.05);
    wheel.throttle = wny < -0.15 ? Math.min(1, (-wny - 0.15) / 0.7) : 0;
    wheel.brake = wny > 0.15 ? Math.min(1, (wny - 0.15) / 0.7) : 0;
    if (wheel.knobEl) {
      wheel.knobEl.style.transform = `translate(${wheel.dx.toFixed(1)}px, ${wheel.dy.toFixed(1)}px) rotate(${(wheel.steer * 90).toFixed(1)}deg)`;
    }

    // 2. Trotro Joystick rate-limited smooth steer-in / fast spring-back
    const joyTarget = joy.down ? joy.out : 0;
    const joyGrowing =
      joyTarget !== 0 &&
      (joy.steer === 0 || Math.sign(joyTarget) === Math.sign(joy.steer)) &&
      Math.abs(joyTarget) > Math.abs(joy.steer);
    const joyRate = joyGrowing ? JOY_IN_RATE : JOY_OUT_RATE;
    const joyDiff = joyTarget - joy.steer;
    joy.steer = Math.abs(joyDiff) <= joyRate * dt ? joyTarget : joy.steer + Math.sign(joyDiff) * joyRate * dt;
    if (mode === 'joystick') paintJoystick();

    // 3. Button & Keyboard inputs + Trotro 70ms grace on steering buttons
    const gasHeld = holdSets.gas.size > 0 || keys.has('KeyW') || keys.has('ArrowUp');
    const brakeHeld = holdSets.brake.size > 0 || keys.has('KeyS') || keys.has('ArrowDown');
    const revHeld = holdSets.rev.size > 0 || keys.has('KeyR');
    const leftBtn =
      heldWithGrace('left', now) || trotroUi.wingLeft.size > 0 || keys.has('KeyA') || keys.has('ArrowLeft');
    const rightBtn =
      heldWithGrace('right', now) || trotroUi.wingRight.size > 0 || keys.has('KeyD') || keys.has('ArrowRight');

    // 4. Trotro 7-Layer Chasing-Anchor Stick + 240ms smooth release decay
    let analogStick: number | null = null;
    let dirBtn = (rightBtn ? 1 : 0) - (leftBtn ? 1 : 0);
    if (stick.down) {
      const slid = Math.abs(stick.x - stick.sx0) > DEADZONE_PX + 2;
      if (!slid && stick.roadSide !== 0) {
        dirBtn = stick.roadSide;
      } else {
        analogStick = stick.steer;
      }
    } else {
      const decay = (now - stick.lastReleaseAt) / RELEASE_DECAY_MS;
      if (decay < 1 && Math.abs(stick.lastHeldSteer) > 0.02) {
        analogStick = stick.lastHeldSteer * (1 - decay);
      }
    }

    // 5. Trotro TR progressive wheel (narrow 0.42 -> wide 1.0 after 0.24s, IN_RATE 5.8, OUT_RATE 8.8)
    let trTarget = 0;
    if (analogStick !== null && Math.abs(analogStick) > 0.005) {
      trTarget = clamp(analogStick, -1, 1);
      trDir = 0;
      trHoldT = 0;
    } else if (dirBtn !== 0) {
      if (dirBtn !== trDir) {
        trDir = dirBtn;
        trHoldT = 0;
      }
      trHoldT += dt;
      trTarget = dirBtn * (trHoldT >= TR_WIDE_T ? 1 : TR_NARROW);
    } else {
      trDir = 0;
      trHoldT = 0;
    }
    const trGrowing =
      trTarget !== 0 &&
      (trWheel === 0 || Math.sign(trTarget) === Math.sign(trWheel)) &&
      Math.abs(trTarget) > Math.abs(trWheel);
    const trRate = trGrowing ? TR_IN_RATE : TR_OUT_RATE;
    const trDiff = trTarget - trWheel;
    trWheel = Math.abs(trDiff) <= trRate * dt ? trTarget : trWheel + Math.sign(trDiff) * trRate * dt;

    const stickPullBrake = stick.down && stick.y - stick.ay > SWIPE_BRAKE_PX;

    if (brakeHeld || revHeld || stickPullBrake) {
      if (cruiseOn) syncCruiseButton(false);
    }

    // 6. Throttle & Brake composition with Trotro smooth throttle ramp
    const trotroTouchDrive =
      (stick.down && !stickPullBrake) ||
      trotroUi.wingLeft.size > 0 ||
      trotroUi.wingRight.size > 0;

    let wantGas = gasHeld;
    if (driveMode !== 'auto' && driveMode !== 'cruise') {
      if (trotroTouchDrive) wantGas = true;
      if ((holdSets.left.size > 0 || holdSets.right.size > 0) && !brakeHeld && !revHeld) wantGas = true;
      if (mode === 'joystick' && joy.down && joy.brake === 0 && !brakeHeld && !revHeld) {
        if (joy.throttle > 0.1 || Math.abs(joy.out) > 0.12) wantGas = true;
      }
    }
    if (driveMode === 'cruise' && cruiseOn && !brakeHeld && !revHeld && !stickPullBrake) {
      wantGas = true;
    }

    if (wantGas) {
      if (!trWasAccel) trThrottle = 0.38;
      trThrottle = Math.min(1, trThrottle + dt / TR_THROTTLE_RAMP_S);
    } else {
      trThrottle = 0.35;
    }
    trWasAccel = wantGas;

    let throttle = 0;
    if (wantGas) throttle = trThrottle;
    if (mode === 'wheel' && wheel.active) {
      if (wheel.throttle > 0) throttle = Math.max(throttle, wheel.throttle);
      if (wheel.brake > 0) throttle = Math.min(throttle, -wheel.brake);
    }
    if (mode === 'joystick' && joy.down && joy.brake > 0) {
      throttle = Math.min(throttle, -joy.brake);
    }
    if (brakeHeld || revHeld || stickPullBrake) {
      throttle = -1;
    }

    // 7. Combine steering sources cleanly
    let steer = trWheel;
    if (mode === 'wheel' && wheel.active) steer = wheel.steer;
    if (mode === 'joystick' && (joy.down || Math.abs(joy.steer) > 0.01)) {
      steer = Math.abs(joy.steer) >= Math.abs(trWheel) ? joy.steer : trWheel;
    }
    steer = clamp(steer, -1, 1);

    const anyBraking =
      brakeHeld ||
      revHeld ||
      stickPullBrake ||
      (mode === 'wheel' && wheel.brake > 0.35) ||
      (mode === 'joystick' && joy.brake > 0.35);

    paintTrotroPad(steer, anyBraking);

    const manualActive =
      gasHeld ||
      brakeHeld ||
      revHeld ||
      leftBtn ||
      rightBtn ||
      stick.down ||
      wheel.active ||
      joy.down;

    return {
      throttle: clamp(throttle, -1, 1),
      steer,
      reverseHeld: anyBraking,
      manualActive,
      cruiseOn,
    };
  }

  return {
    setModes: (nextSteer, nextDrive) => {
      mode = nextSteer;
      driveMode = nextDrive;
      if (driveMode !== 'cruise') syncCruiseButton(false);
      resetAll();
    },
    setMode: (next) => {
      mode = next;
    },
    setPaused: (next) => {
      paused = next;
      if (next) {
        syncCruiseButton(false);
        resetAll();
      }
    },
    resetAll,
    sample,
    hornEdge: () => {
      const had = horn;
      horn = false;
      return had;
    },
    hopEdge: () => {
      const had = hop;
      hop = false;
      return had;
    },
    uturnEdge: () => {
      const had = uturn;
      uturn = false;
      return had;
    },
    turboEdge: () => {
      const had = turbo;
      turbo = false;
      return had;
    },
    pickerEdge: () => {
      const had = picker;
      picker = false;
      return had;
    },
    circleOverlay: () => {
      if (!stick.down || stick.onPad) return null;
      return {
        ax: stick.ax,
        ay: stick.ay,
        x: stick.x,
        y: stick.y,
        steer: stick.steer,
        leashPx: LEASH_PX,
        deadzonePx: DEADZONE_PX,
      };
    },
    attachTrotroPad: (trackEl, puckEl, leftWingEl, rightWingEl, leds) => {
      trotroUi.trackEl = trackEl;
      trotroUi.puckEl = puckEl;
      trotroUi.leds = leds;

      // Center track & puck: direct proportional Trotro thumb slider + chasing-anchor feel!
      const updateFromTrack = (clientX: number, clientY: number, isStart: boolean) => {
        const r = trackEl.getBoundingClientRect();
        const cx = r.left + r.width * 0.5;
        const cy = r.top + r.height * 0.5;
        if (isStart) {
          stick.ax = cx;
          stick.ay = cy;
          stick.sx0 = cx;
          stick.roadSide = 0;
        }
        stick.x = clientX;
        stick.y = clientY;
        const halfSpan = Math.max(44, r.width * 0.34);
        const dx = clientX - cx;
        const adx = Math.abs(dx);
        stick.steer = adx <= 5 ? 0 : Math.sign(dx) * Math.min(1, (adx - 5) / halfSpan);
        stick.lastHeldSteer = stick.steer;
      };

      trackEl.addEventListener('pointerdown', (ev) => {
        if ((ev.target as HTMLElement).closest('.tp-wing')) return;
        ev.preventDefault();
        ev.stopPropagation();
        if (paused || stick.down) return;
        stick.down = true;
        stick.onPad = true;
        stick.id = ev.pointerId;
        updateFromTrack(ev.clientX, ev.clientY, true);
        try {
          trackEl.setPointerCapture(ev.pointerId);
        } catch {
          /* ignore */
        }
      });
      trackEl.addEventListener('pointermove', (ev) => {
        if (!stick.down || !stick.onPad || ev.pointerId !== stick.id) return;
        ev.preventDefault();
        updateFromTrack(ev.clientX, ev.clientY, false);
      });
      const endTrack = (ev: PointerEvent) => {
        if (stick.down && stick.onPad && ev.pointerId === stick.id) releaseStick();
      };
      trackEl.addEventListener('pointerup', endTrack);
      trackEl.addEventListener('pointercancel', endTrack);
      trackEl.addEventListener('lostpointercapture', endTrack);
      trackEl.addEventListener('contextmenu', (ev) => ev.preventDefault());

      // Left & Right quick-lane tap/hold wings on the Trotro Pad
      const bindWing = (el: HTMLElement, set: Set<number>, which: 'left' | 'right') => {
        const sync = () => el.classList.toggle('pressed', set.size > 0);
        el.addEventListener('pointerdown', (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          if (paused) return;
          set.add(ev.pointerId);
          try {
            el.setPointerCapture(ev.pointerId);
          } catch {
            /* ignore */
          }
          sync();
        });
        const endW = (ev: PointerEvent) => {
          if (set.delete(ev.pointerId)) {
            if (set.size === 0) lastRelAt[which] = performance.now();
            sync();
          }
        };
        el.addEventListener('pointerup', endW);
        el.addEventListener('pointercancel', endW);
        el.addEventListener('lostpointercapture', endW);
        el.addEventListener('contextmenu', (ev) => ev.preventDefault());
      };
      bindWing(leftWingEl, trotroUi.wingLeft, 'left');
      bindWing(rightWingEl, trotroUi.wingRight, 'right');
    },
    attachHold: (el, which) => {
      const ptrs = new Set<number>();
      const slotId = 1000 + holdEls.length;
      holdEls.push({ el, set: ptrs });
      const sync = () => {
        if (ptrs.size > 0) holdSets[which].add(slotId);
        else {
          if (holdSets[which].delete(slotId) && holdSets[which].size === 0) {
            lastRelAt[which] = performance.now();
          }
        }
        el.classList.toggle('pressed', ptrs.size > 0);
        el.classList.toggle('down', ptrs.size > 0);
      };
      el.addEventListener('pointerdown', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        ptrs.add(ev.pointerId);
        if (which === 'brake' || which === 'rev') syncCruiseButton(false);
        try {
          el.setPointerCapture(ev.pointerId);
        } catch {
          /* ignore */
        }
        sync();
      });
      const end = (ev: PointerEvent) => {
        if (ptrs.delete(ev.pointerId)) sync();
      };
      el.addEventListener('pointerup', end);
      el.addEventListener('pointercancel', end);
      el.addEventListener('lostpointercapture', end);
      el.addEventListener('contextmenu', (ev) => ev.preventDefault());
    },
    attachWheel: (baseEl, knobEl) => {
      if (knobEl) wheel.knobEl = knobEl;
      const update = (ev: PointerEvent) => {
        const r = baseEl.getBoundingClientRect();
        let dx = ev.clientX - (r.left + r.width / 2);
        let dy = ev.clientY - (r.top + r.height / 2);
        const d = Math.hypot(dx, dy);
        if (d > WHEEL_R) {
          dx *= WHEEL_R / d;
          dy *= WHEEL_R / d;
        }
        wheel.dx = dx;
        wheel.dy = dy;
      };
      baseEl.addEventListener('pointerdown', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        if (wheel.active) return;
        wheel.active = true;
        wheel.id = ev.pointerId;
        update(ev);
        try {
          baseEl.setPointerCapture(ev.pointerId);
        } catch {
          /* ignore */
        }
      });
      baseEl.addEventListener('pointermove', (ev) => {
        if (wheel.active && ev.pointerId === wheel.id) update(ev);
      });
      const up = (ev: PointerEvent) => {
        if (ev.pointerId === wheel.id) {
          wheel.active = false;
          wheel.id = -1;
        }
      };
      baseEl.addEventListener('pointerup', up);
      baseEl.addEventListener('pointercancel', up);
      baseEl.addEventListener('lostpointercapture', up);
      baseEl.addEventListener('contextmenu', (ev) => ev.preventDefault());
    },
    attachJoystick: (zoneEl, baseEl, knobEl, glowL, glowR, turnL = null, turnR = null) => {
      joy.baseEl = baseEl;
      joy.knobEl = knobEl;
      joy.glowL = glowL;
      joy.glowR = glowR;
      joy.turnL = turnL;
      joy.turnR = turnR;

      zoneEl.addEventListener('pointerdown', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        if (mode !== 'joystick' || joy.down) return;
        joy.down = true;
        joy.id = ev.pointerId;
        // Center-relative when clicking outer ring, floating leash when dragging
        const r = baseEl.getBoundingClientRect();
        const cx = r.left + r.width * 0.5;
        const cy = r.top + r.height * 0.5;
        const initDist = Math.hypot(ev.clientX - cx, ev.clientY - cy);
        joy.ox = initDist > 16 ? cx : ev.clientX;
        joy.oy = initDist > 16 ? cy : ev.clientY;
        const dx = ev.clientX - joy.ox;
        const dy = ev.clientY - joy.oy;
        const d2 = Math.hypot(dx, dy);
        const c = d2 > JOY_R ? JOY_R / d2 : 1;
        joy.kx = dx * c;
        joy.ky = dy * c;
        joy.out = joyCurve(joy.kx / JOY_R, JOY_DEAD);
        joy.live = joy.out !== 0;
        const ny = joy.ky / JOY_R;
        joy.throttle = ny < -0.22 ? Math.min(1, (-ny - 0.22) / 0.65) : 0;
        joy.brake = ny > 0.26 ? Math.min(1, (ny - 0.26) / 0.65) : 0;
        knobEl.classList.remove('spring');
        baseEl.classList.add('active');
        paintJoystick();
        try {
          zoneEl.setPointerCapture(ev.pointerId);
        } catch {
          /* ignore */
        }
      });
      zoneEl.addEventListener('pointermove', (ev) => {
        if (!joy.down || ev.pointerId !== joy.id) return;
        ev.preventDefault();
        let dx = ev.clientX - joy.ox;
        let dy = ev.clientY - joy.oy;
        const d = Math.hypot(dx, dy);
        const lim = JOY_R + JOY_LEASH;
        if (d > lim) {
          const k = (d - lim) / d;
          joy.ox += dx * k;
          joy.oy += dy * k;
          dx = ev.clientX - joy.ox;
          dy = ev.clientY - joy.oy;
        }
        const d2 = Math.hypot(dx, dy);
        const c = d2 > JOY_R ? JOY_R / d2 : 1;
        joy.kx = dx * c;
        joy.ky = dy * c;
        const nx = joy.kx / JOY_R;
        const ny = joy.ky / JOY_R;
        const dz = joy.live ? JOY_DEAD * 0.8 : JOY_DEAD;
        joy.out = joyCurve(nx, dz);
        joy.live = joy.out !== 0;
        joy.throttle = ny < -0.22 ? Math.min(1, (-ny - 0.22) / 0.65) : 0;
        joy.brake = ny > 0.26 ? Math.min(1, (ny - 0.26) / 0.65) : 0;
      });
      const end = (ev: PointerEvent) => {
        if (ev.pointerId === joy.id) releaseJoystick();
      };
      zoneEl.addEventListener('pointerup', end);
      zoneEl.addEventListener('pointercancel', end);
      zoneEl.addEventListener('lostpointercapture', end);
      zoneEl.addEventListener('contextmenu', (ev) => ev.preventDefault());
    },
    attachCruiseBtn: (goEl) => {
      cruiseGoEl = goEl;
      goEl.addEventListener('pointerdown', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        if (driveMode !== 'cruise') return;
        syncCruiseButton(!cruiseOn);
        goEl.classList.add('tap');
        window.setTimeout(() => goEl.classList.remove('tap'), 110);
      });
      goEl.addEventListener('contextmenu', (ev) => ev.preventDefault());
    },
    attachTap: (el, action) => {
      el.addEventListener('pointerdown', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        el.classList.add('pressed');
        if (!paused) {
          if (action === 'hop') hop = true;
          if (action === 'horn') horn = true;
          if (action === 'uturn') uturn = true;
          if (action === 'turbo') turbo = true;
        }
      });
      const clear = () => el.classList.remove('pressed');
      el.addEventListener('pointerup', clear);
      el.addEventListener('pointercancel', clear);
      el.addEventListener('pointerleave', clear);
      el.addEventListener('contextmenu', (ev) => ev.preventDefault());
    },
    setCruise: (on) => syncCruiseButton(on),
    wheelVisual: () => wheel.steer,
  };
}

function clamp(n: number, a: number, b: number): number {
  return Math.min(b, Math.max(a, n));
}
