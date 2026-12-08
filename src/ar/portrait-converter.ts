import type {
  PortraitCompanion,
  PortraitComposition,
  PortraitMode,
} from '../../api/portrait-convert';
import { renderBrandedTravelPoster } from './ar-selfie';

export type { PortraitCompanion, PortraitComposition, PortraitMode };

export interface ConvertPortraitRequest {
  sourceDataUrl: string;
  mode: PortraitMode;
  companion: PortraitCompanion;
  composition: PortraitComposition;
  locationLabel?: string;
}

export interface ConvertPortraitResult {
  rawIllustratedUrl: string;
  brandedPosterUrl: string;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to load image for portrait conversion'));
    img.src = src;
  });
}

async function downscaleForUpload(dataUrl: string, maxSide = 1024): Promise<string> {
  const img = await loadImage(dataUrl);
  const scale = Math.min(1, maxSide / Math.max(img.width || 1, img.height || 1));
  const w = Math.max(2, Math.round(img.width * scale));
  const h = Math.max(2, Math.round(img.height * scale));
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.drawImage(img, 0, 0, w, h);
  return c.toDataURL('image/jpeg', 0.86);
}

/**
 * Sends the player's consented photograph to `/api/portrait-convert` (OpenAI gpt-image-1)
 * and wraps the resulting 2D illustrated portrait in the Ride Chima Lagos to Dakar poster.
 */
export async function convertPlayerPortrait(
  req: ConvertPortraitRequest,
): Promise<ConvertPortraitResult> {
  const uploadUrl = await downscaleForUpload(req.sourceDataUrl, 1024);

  const resp = await fetch('/api/portrait-convert', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      imageDataUrl: uploadUrl,
      mode: req.mode,
      companion: req.companion,
      composition: req.composition,
    }),
  });

  const payload = (await resp.json().catch(() => ({}))) as {
    imageDataUrl?: string;
    error?: string;
    code?: string;
  };

  if (!resp.ok || !payload.imageDataUrl) {
    throw new Error(
      payload.error || '2D portrait conversion is unavailable right now. Your original photo is safe!',
    );
  }

  const artImg = await loadImage(payload.imageDataUrl);
  const artCanvas = document.createElement('canvas');
  artCanvas.width = artImg.width;
  artCanvas.height = artImg.height;
  artCanvas.getContext('2d')!.drawImage(artImg, 0, 0);

  const posterCanvas = renderBrandedTravelPoster(artCanvas, {
    locationLabel: req.locationLabel,
  });

  return {
    rawIllustratedUrl: payload.imageDataUrl,
    brandedPosterUrl: posterCanvas.toDataURL('image/jpeg', 0.9),
  };
}
