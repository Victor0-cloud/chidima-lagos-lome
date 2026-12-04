export type WheelSliceKind =
  | 'win10'
  | 'win20'
  | 'win50'
  | 'lose10'
  | 'lose20'
  | 'gift'
  | 'voucher'
  | 'supplies'
  | 'awareness'
  | 'mystery';

export interface WheelSliceDef {
  id: WheelSliceKind;
  label: string;
  shortLabel: string;
  color: string;
  cashDelta: number;
  awarenessDelta: number;
  healthDelta?: number;
  inventoryKey?: 'freeGifts' | 'foodVouchers' | 'vehicleSupplies' | 'mysteryRewards';
  announcement: string;
}

export const OUAGA_WHEEL_SLICES: WheelSliceDef[] = [
  {
    id: 'win10',
    label: 'Win $10',
    shortLabel: '+$10',
    color: '#16a34a',
    cashDelta: 10,
    awarenessDelta: 20,
    announcement: 'Nice spin! +$10 added to your travel purse.',
  },
  {
    id: 'win20',
    label: 'Win $20',
    shortLabel: '+$20',
    color: '#0284c7',
    cashDelta: 20,
    awarenessDelta: 30,
    announcement: 'Great luck! +$20 travel cash credited cleanly.',
  },
  {
    id: 'win50',
    label: 'Win $50',
    shortLabel: '+$50',
    color: '#eab308',
    cashDelta: 50,
    awarenessDelta: 60,
    announcement: 'JACKPOT SLICE! +$50 travel boost and cheering Ouagadougou crowd!',
  },
  {
    id: 'lose10',
    label: 'Lose $10',
    shortLabel: '-$10',
    color: '#ef4444',
    cashDelta: -10,
    awarenessDelta: 15,
    announcement: 'Playful toll penalty (-$10, floored at $0)—crowd still awards +15 Awareness Points!',
  },
  {
    id: 'lose20',
    label: 'Lose $20',
    shortLabel: '-$20',
    color: '#b91c1c',
    cashDelta: -20,
    awarenessDelta: 25,
    announcement: 'Playful detour fee (-$20, floored at $0)—Chidima and Uju laugh it off!',
  },
  {
    id: 'gift',
    label: 'Free gift',
    shortLabel: '🎁 Gift',
    color: '#ec4899',
    cashDelta: 0,
    awarenessDelta: 80,
    inventoryKey: 'freeGifts',
    announcement: 'Earned a handcrafted Burkina brass Free Gift in your Inventory!',
  },
  {
    id: 'voucher',
    label: 'Food voucher',
    shortLabel: '🍲 Food',
    color: '#f97316',
    cashDelta: 0,
    awarenessDelta: 90,
    inventoryKey: 'foodVouchers',
    announcement: 'Earned a Riz Gras Food Voucher stored in your Inventory!',
  },
  {
    id: 'supplies',
    label: 'Vehicle supplies',
    shortLabel: '🧰 Kit',
    color: '#0d9488',
    cashDelta: 0,
    awarenessDelta: 70,
    healthDelta: 25,
    inventoryKey: 'vehicleSupplies',
    announcement: 'Vehicle Supplies added to Inventory and Chidima tuned +25% health!',
  },
  {
    id: 'awareness',
    label: 'Bonus awareness points',
    shortLabel: '+220 ✨',
    color: '#6366f1',
    cashDelta: 0,
    awarenessDelta: 220,
    announcement: 'Spotlight Bonus! +220 Awareness Points for Cancer & Autism visibility!',
  },
  {
    id: 'mystery',
    label: 'Mystery reward',
    shortLabel: '❓ Mystery',
    color: '#9333ea',
    cashDelta: 30,
    awarenessDelta: 150,
    inventoryKey: 'mysteryRewards',
    announcement: 'MYSTERY REWARD UNLOCKED! Golden Calabash pin +$30 and +150 Awareness Points!',
  },
];

export interface WheelSpinOutcome {
  sliceIndex: number;
  slice: WheelSliceDef;
  targetRotationDeg: number;
  nextCash: number;
}

export class PrizeWheelManager {
  static pickFairIndex(deterministicIndex?: number): number {
    const count = OUAGA_WHEEL_SLICES.length;
    if (deterministicIndex !== undefined) {
      return ((Math.floor(deterministicIndex) % count) + count) % count;
    }
    if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
      const buf = new Uint32Array(1);
      crypto.getRandomValues(buf);
      return buf[0] % count;
    }
    return Math.floor(Math.random() * count);
  }

  static spin(currentCash: number, priorRotationDeg = 0, deterministicIndex?: number): WheelSpinOutcome {
    const idx = this.pickFairIndex(deterministicIndex);
    const slice = OUAGA_WHEEL_SLICES[idx];
    const sliceDeg = 360 / OUAGA_WHEEL_SLICES.length;
    // Top pointer sits at 0 deg; align slice center straight under the top pointer after 4-5 full spins
    const centerDeg = idx * sliceDeg + sliceDeg / 2;
    const baseTurns = Math.floor(priorRotationDeg / 360) * 360 + 1800;
    const targetRotationDeg = baseTurns + (360 - centerDeg);
    const nextCash = Math.max(0, Math.round((currentCash + slice.cashDelta) * 100) / 100);
    return {
      sliceIndex: idx,
      slice,
      targetRotationDeg,
      nextCash,
    };
  }

  static renderWheelSvg(rotationDeg: number): string {
    const count = OUAGA_WHEEL_SLICES.length;
    const step = 360 / count;
    const r = 96;
    const cx = 104;
    const cy = 104;
    const paths = OUAGA_WHEEL_SLICES.map((s, i) => {
      const a0 = ((i * step - 90) * Math.PI) / 180;
      const a1 = (((i + 1) * step - 90) * Math.PI) / 180;
      const x0 = cx + r * Math.cos(a0);
      const y0 = cy + r * Math.sin(a0);
      const x1 = cx + r * Math.cos(a1);
      const y1 = cy + r * Math.sin(a1);
      const mid = (((i + 0.5) * step - 90) * Math.PI) / 180;
      const tx = cx + r * 0.66 * Math.cos(mid);
      const ty = cy + r * 0.66 * Math.sin(mid);
      const rot = (i + 0.5) * step - 90;
      return (
        `<path d="M${cx},${cy} L${x0.toFixed(1)},${y0.toFixed(1)} A${r},${r} 0 0,1 ${x1.toFixed(1)},${y1.toFixed(1)} Z" fill="${s.color}" stroke="#14233b" stroke-width="2"/>` +
        `<text x="${tx.toFixed(1)}" y="${ty.toFixed(1)}" fill="#fff" font-size="9" font-weight="900" text-anchor="middle" dominant-baseline="middle" transform="rotate(${rot.toFixed(1)} ${tx.toFixed(1)} ${ty.toFixed(1)})">${s.shortLabel}</text>`
      );
    }).join('');
    return (
      `<div style="position:relative;width:214px;height:224px;margin:4px auto 8px;display:flex;align-items:center;justify-content:center">` +
      `<div style="position:absolute;top:0;left:50%;transform:translateX(-50%);width:0;height:0;border-left:11px solid transparent;border-right:11px solid transparent;border-top:18px solid #14233b;z-index:3"></div>` +
      `<svg id="ouaga-wheel-svg" width="208" height="208" viewBox="0 0 208 208" style="transform:rotate(${rotationDeg.toFixed(1)}deg);transition:transform 2.6s cubic-bezier(0.14, 0.85, 0.22, 1);filter:drop-shadow(0 4px 10px rgba(0,0,0,.22));will-change:transform">` +
      `<circle cx="${cx}" cy="${cy}" r="${r + 3}" fill="#14233b"/>` +
      paths +
      `<circle cx="${cx}" cy="${cy}" r="20" fill="#fef3c7" stroke="#14233b" stroke-width="3"/>` +
      `</svg>` +
      `<button type="button" data-choice="ouaga-spin" aria-label="Spin the Prize Wheel" style="position:absolute;left:50%;top:50%;transform:translate(-50%,-46%);width:42px;height:42px;border-radius:999px;border:2.5px solid #14233b;background:#fef08a;color:#14233b;font:900 11px/1 system-ui,sans-serif;cursor:pointer;z-index:4;box-shadow:0 2px 6px rgba(0,0,0,.25)">SPIN</button>` +
      `</div>`
    );
  }
}
