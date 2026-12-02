import type { SteerMode } from '../core/types';
import type { DriveInput } from './physics';

interface Hold {
  gas: boolean;
  brake: boolean;
  left: boolean;
  right: boolean;
}

/**
 * Keyboard plus the touch pads. Pedals are the gas and brake buttons.
 * Steering is either those buttons, a wheel, or a slide on the view.
 */
export function createControls(view: HTMLElement): {
  setMode: (mode: SteerMode) => void;
  setPaused: (paused: boolean) => void;
  sample: () => DriveInput;
  hornEdge: () => boolean;
  attachHold: (el: HTMLElement, which: keyof Hold) => void;
  attachWheel: (el: HTMLElement) => void;
  wheelVisual: () => number;
} {
  const keys = new Set<string>();
  const hold: Hold = { gas: false, brake: false, left: false, right: false };
  let mode: SteerMode = 'pedals';
  let paused = false;
  let horn = false;
  let wheel = 0;
  let wheelHeld = false;
  let slide: { id: number; origin: number; value: number } | null = null;

  const onKey = (e: KeyboardEvent, down: boolean) => {
    if (e.repeat) return;
    keys[down ? 'add' : 'delete'](e.code);
    if (down && (e.code === 'KeyH' || e.code === 'Space') && !paused) {
      horn = true;
      if (e.code === 'Space') e.preventDefault();
    }
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  };
  window.addEventListener('keydown', (e) => onKey(e, true));
  window.addEventListener('keyup', (e) => onKey(e, false));

  view.addEventListener('pointerdown', (e) => {
    if (paused || mode !== 'slide') return;
    if ((e.target as HTMLElement).closest('button, .card, .title-card')) return;
    slide = { id: e.pointerId, origin: e.clientX, value: 0 };
    view.setPointerCapture(e.pointerId);
  });
  view.addEventListener('pointermove', (e) => {
    if (!slide || e.pointerId !== slide.id) return;
    const width = Math.max(220, view.clientWidth * 0.34);
    slide.value = clamp((e.clientX - slide.origin) / width, -1, 1);
  });
  const endSlide = (e: PointerEvent) => {
    if (slide && e.pointerId === slide.id) slide = null;
  };
  view.addEventListener('pointerup', endSlide);
  view.addEventListener('pointercancel', endSlide);

  function sample(): DriveInput {
    if (paused) return { throttle: 0, steer: 0 };
    let throttle = 0;
    if (keys.has('KeyW') || keys.has('ArrowUp') || hold.gas) throttle += 1;
    if (keys.has('KeyS') || keys.has('ArrowDown') || hold.brake) throttle -= 1;
    let steer = 0;
    if (keys.has('KeyA') || keys.has('ArrowLeft') || hold.left) steer -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight') || hold.right) steer += 1;
    if (mode === 'wheel') steer = clamp(steer + wheel, -1, 1);
    if (mode === 'slide' && slide) steer = clamp(steer + slide.value, -1, 1);
    if (mode === 'wheel' && !wheelHeld) wheel *= 0.82;
    return { throttle: clamp(throttle, -1, 1), steer: clamp(steer, -1, 1) };
  }

  return {
    setMode: (next) => {
      mode = next;
    },
    setPaused: (next) => {
      paused = next;
      if (next) slide = null;
    },
    sample,
    hornEdge: () => {
      const had = horn;
      horn = false;
      return had;
    },
    attachHold: (el, which) => {
      const set = (down: boolean, ev: Event) => {
        hold[which] = down;
        ev.preventDefault();
      };
      el.addEventListener('pointerdown', (ev) => {
        set(true, ev);
        el.setPointerCapture((ev as PointerEvent).pointerId);
      });
      el.addEventListener('pointerup', (ev) => set(false, ev));
      el.addEventListener('pointercancel', (ev) => set(false, ev));
      el.addEventListener('pointerleave', (ev) => {
        if (!(ev as PointerEvent).pressure) set(false, ev);
      });
    },
    attachWheel: (el) => {
      const update = (ev: PointerEvent) => {
        const rect = el.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        wheel = clamp((ev.clientX - cx) / (rect.width * 0.42), -1, 1);
      };
      el.addEventListener('pointerdown', (ev) => {
        wheelHeld = true;
        update(ev);
        el.setPointerCapture(ev.pointerId);
        ev.preventDefault();
      });
      el.addEventListener('pointermove', (ev) => {
        if (wheelHeld) update(ev);
      });
      const up = () => {
        wheelHeld = false;
      };
      el.addEventListener('pointerup', up);
      el.addEventListener('pointercancel', up);
    },
    wheelVisual: () => wheel,
  };
}

function clamp(n: number, a: number, b: number): number {
  return Math.min(b, Math.max(a, n));
}
