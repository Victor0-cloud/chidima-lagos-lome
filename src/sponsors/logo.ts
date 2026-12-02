export type SponsorTier = 'individual' | 'corporate';

const BLOCKED = ['fuck', 'shit', 'bitch', 'nigger', 'faggot', 'slut', 'cunt'];
const MARKS = ['mercedes', 'benz', 'toyota', 'honda', 'nike', 'adidas', 'coca-cola', 'cocacola', 'apple', 'google', 'samsung'];

export interface NameReview {
  ok: boolean;
  reason?: string;
}

export function reviewName(raw: string): NameReview {
  const name = raw.trim().replace(/\s+/g, ' ');
  if (name.length < 2) return { ok: false, reason: 'Type a name.' };
  if (name.length > 28) return { ok: false, reason: 'Keep it under 28 characters.' };
  const folded = name.toLowerCase();
  if (BLOCKED.some((word) => folded.includes(word))) return { ok: false, reason: 'That name is blocked.' };
  if (MARKS.some((word) => folded.includes(word))) return { ok: false, reason: 'No real trademarks. Use a fictional name.' };
  return { ok: true };
}

export function logoCanvas(name: string, tier: SponsorTier = 'individual'): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const g = canvas.getContext('2d')!;
  const h = hash(name);
  g.clearRect(0, 0, 512, 256);
  g.fillStyle = `hsl(${h % 360} 58% 40%)`;
  const shape = h % 3;
  if (shape === 0) {
    g.beginPath();
    g.ellipse(256, 128, 230, 110, 0, 0, Math.PI * 2);
    g.fill();
  } else if (shape === 1) {
    roundRect(g, 24, 36, 464, 184, 28);
    g.fill();
  } else {
    g.beginPath();
    g.moveTo(256, 16);
    g.lineTo(488, 64);
    g.lineTo(456, 232);
    g.lineTo(56, 232);
    g.lineTo(24, 64);
    g.closePath();
    g.fill();
  }
  g.fillStyle = '#fff8ec';
  g.font = 'bold 54px sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const lines = wrapMark(name);
  lines.forEach((line, i) => g.fillText(line, 256, 118 + (i - (lines.length - 1) / 2) * 52));
  drawRibbon(g, 78, 48);
  drawInfinity(g, 420, 56);
  if (tier === 'corporate') {
    g.font = 'bold 26px sans-serif';
    g.fillText('SAMPLE', 256, 228);
  }
  return canvas;
}

export const PREVIEW_SPONSORS: { name: string; tier: SponsorTier }[] = [
  { name: 'Ada Okafor', tier: 'individual' },
  { name: 'Kofi M.', tier: 'individual' },
  { name: 'IBM', tier: 'corporate' },
  { name: 'Disney World', tier: 'corporate' },
  { name: 'Jurassic Park', tier: 'corporate' },
];

function wrapMark(name: string): string[] {
  const clean = name.trim();
  if (clean.length <= 12) return [clean];
  const parts = clean.split(/\s+/);
  if (parts.length < 2) return [clean];
  const mid = Math.ceil(parts.length / 2);
  return [parts.slice(0, mid).join(' '), parts.slice(mid).join(' ')];
}

function drawRibbon(g: CanvasRenderingContext2D, x: number, y: number): void {
  g.strokeStyle = '#f472b6';
  g.lineWidth = 7;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(x, y + 36);
  g.quadraticCurveTo(x - 22, y + 8, x - 8, y - 8);
  g.quadraticCurveTo(x, y - 22, x, y - 4);
  g.quadraticCurveTo(x, y - 22, x + 8, y - 8);
  g.quadraticCurveTo(x + 22, y + 8, x, y + 36);
  g.stroke();
  g.strokeStyle = '#f5d90a';
  g.lineWidth = 3;
  g.stroke();
}

function drawInfinity(g: CanvasRenderingContext2D, x: number, y: number): void {
  g.strokeStyle = '#38bdf8';
  g.lineWidth = 6;
  g.beginPath();
  g.arc(x - 12, y, 12, 0.4, Math.PI * 2 - 0.2);
  g.stroke();
  g.beginPath();
  g.arc(x + 12, y, 12, Math.PI + 0.4, Math.PI * 3 - 0.2);
  g.stroke();
}

function hash(text: string): number {
  let h = 0;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

function roundRect(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}
