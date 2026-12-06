import { FALLBACK_MANIFEST, adsFor, imageFor, parseManifest, type AdManifest } from './manifest';

export * from './manifest';
export { buildAdWorld, planBoards, planBanners, type AdWorld, type BoardSpot, type BannerSpot } from './led-billboards';
export { ImpressionTracker, type ImpressionBatch, type ImpressionReporter } from './impressions';

/** Fetch public/ads/ads.json. Falls back to the built-in house ads on any error. */
export async function loadManifest(baseUrl: string): Promise<AdManifest> {
  try {
    const res = await fetch(`${baseUrl}ads/ads.json`, { cache: 'no-cache' });
    if (!res.ok) throw new Error(String(res.status));
    const parsed = parseManifest(await res.json());
    if (parsed.rejected.length && import.meta.env.DEV) console.warn('[ads] rejected entries', parsed.rejected);
    return parsed.ads.length ? parsed : FALLBACK_MANIFEST;
  } catch (err) {
    if (import.meta.env.DEV) console.warn('[ads] manifest load failed, using house ads', err);
    return FALLBACK_MANIFEST;
  }
}

/**
 * The ML350 decal artwork (3:1) for the first active `ml350-decal` creative. Draws a Ride Chidima ribbon logo at once,
 * then swaps in the manifest image when it loads and calls `onUpdate`.
 */
export function decalArt(manifest: AdManifest, baseUrl: string, onUpdate: () => void, now = new Date()): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 256;
  const g = canvas.getContext('2d')!;
  drawRibbonDecal(g);
  const ad = adsFor(manifest, 'ml350-decal', 'lagos', now, 1)[0];
  if (ad) {
    const img = new Image();
    const src = imageFor(ad, 'ml350-decal');
    if (/^https:/.test(src)) img.crossOrigin = 'anonymous';
    img.onload = () => {
      g.clearRect(0, 0, 768, 256);
      g.drawImage(img, 0, 0, 768, 256);
      onUpdate();
    };
    img.src = /^https:/.test(src) ? src : baseUrl + src;
  }
  return canvas;
}

/** Fallback decal drawn in code: navy pill, pink ribbon, RIDE CHIDIMA wordmark, blue infinity loop. */
function drawRibbonDecal(g: CanvasRenderingContext2D): void {
  g.clearRect(0, 0, 768, 256);
  g.fillStyle = 'rgba(20,35,59,0.9)';
  g.strokeStyle = '#fff8ec';
  g.lineWidth = 8;
  g.beginPath();
  g.roundRect(6, 30, 756, 196, 98);
  g.fill();
  g.stroke();
  g.strokeStyle = '#f472b6';
  g.lineWidth = 14;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(120, 160);
  g.bezierCurveTo(80, 110, 104, 70, 120, 88);
  g.bezierCurveTo(136, 70, 160, 110, 120, 160);
  g.stroke();
  g.fillStyle = '#fff8ec';
  g.font = '900 66px sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('RIDE CHIDIMA', 404, 118);
  g.fillStyle = '#fde68a';
  g.font = '800 30px sans-serif';
  g.fillText('LAGOS → DAKAR', 404, 182);
}
