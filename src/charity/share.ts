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
  drawFace(g, info.chidima, 860, 760);
  drawFace(g, info.uju, 960, 760);
  return canvas.toDataURL('image/png');
}

function drawFace(g: CanvasRenderingContext2D, url: string | undefined, x: number, y: number): void {
  if (!url) return;
  const image = new Image();
  image.src = url;
  if (image.complete && image.width > 0) g.drawImage(image, x, y, 84, 84);
}
