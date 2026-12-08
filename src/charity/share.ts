const faceCache = new Map<string, HTMLImageElement>();

function warmFace(url: string): HTMLImageElement | null {
  if (typeof Image === 'undefined' || !url) return null;
  let img = faceCache.get(url);
  if (!img) {
    img = new Image();
    img.decoding = 'async';
    img.src = url;
    faceCache.set(url, img);
  }
  return img.complete && img.naturalWidth > 0 ? img : null;
}

export function preloadSharePortraits(baseUrl = '/'): void {
  warmFace(`${baseUrl}photos/portrait-chidima.jpg`);
  warmFace(`${baseUrl}photos/portrait-uju.jpg`);
}

export function shareCard(
  gl: HTMLCanvasElement,
  info: { cancer: number; autism: number; goalCancer: number; goalAutism: number; place: string; livery: boolean; chidima?: string; uju?: string },
): string {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1080;
  const g = canvas.getContext('2d')!;
  g.fillStyle = '#14233b';
  g.fillRect(0, 0, 1080, 1080);
  g.drawImage(gl, 60, 40, 960, 640);
  g.fillStyle = '#fff8ec';
  g.font = 'bold 42px sans-serif';
  g.fillText('Chidima the car', 60, 740);
  g.font = '28px sans-serif';
  g.fillText(info.place, 60, 786);
  g.fillText(info.livery ? 'Charity livery · SAMPLE' : 'Orange wrap · SAMPLE', 60, 826);
  g.font = 'bold 32px sans-serif';
  g.fillText(`Cancer $${info.cancer} / $${info.goalCancer} SAMPLE`, 60, 900);
  g.fillText(`Autism $${info.autism} / $${info.goalAutism} SAMPLE`, 60, 948);
  g.font = '24px sans-serif';
  g.fillText('SAMPLE totals. Not a real donation. Saved on this device only.', 60, 1010);
  drawFace(g, info.chidima, 860, 760, '#f97316');
  drawFace(g, info.uju, 960, 760, '#9333ea');
  return canvas.toDataURL('image/png');
}

function drawFace(g: CanvasRenderingContext2D, url: string | undefined, x: number, y: number, ring = '#fff8ec'): void {
  if (!url) return;
  const image = warmFace(url);
  if (!image) return;
  g.save();
  g.beginPath();
  g.arc(x + 42, y + 42, 42, 0, Math.PI * 2);
  g.closePath();
  g.clip();
  g.drawImage(image, x, y, 84, 84);
  g.restore();
  g.save();
  g.strokeStyle = ring;
  g.lineWidth = 4;
  g.beginPath();
  g.arc(x + 42, y + 42, 42, 0, Math.PI * 2);
  g.stroke();
  g.restore();
}
