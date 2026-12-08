export type PortraitMode = 'cartoon' | 'group';
export type PortraitCompanion = 'both' | 'chidima' | 'uju';
export type PortraitComposition = 'standing' | 'selfie' | 'celebration' | 'travel';

export interface PortraitPromptParams {
  mode: PortraitMode;
  companion: PortraitCompanion;
  composition: PortraitComposition;
}

declare const process:
  | {
      env?: Record<string, string | undefined>;
    }
  | undefined;

const COMP_TEXT: Record<PortraitComposition, string> = {
  standing: 'standing confidently side by side in a relaxed hero pose facing the camera',
  selfie: 'leaning in close together for an upbeat front-facing road-trip selfie',
  celebration: 'cheering and smiling with joyful celebratory energy and raised hands',
  travel: 'posing in a vibrant sunny West African coastal highway travel setting with palm trees and warm golden light',
};

export function buildPortraitConversionPrompt(params: PortraitPromptParams): string {
  const identityRule =
    'Transform the real person in the first attached photograph into a polished, high-detail 2D cartoon illustration (modern animated film character art style with clean expressive lines and warm shading). ' +
    'Strictly preserve the person’s recognizable facial features, eye shape, nose, smile, skin tone, hairstyle, facial hair, glasses, and personal characteristics. ' +
    'Keep the person from the first photograph as the clear main foreground subject. Do not draw any text, logos, or watermarks inside the image.';

  if (params.mode === 'cartoon') {
    return (
      `${identityRule} ` +
      `Pose the illustrated character ${COMP_TEXT[params.composition]} against a clean, colorful West African sunset coastal backdrop.`
    );
  }

  const companionDesc =
    params.companion === 'chidima'
      ? 'alongside the 2D illustrated character Chidima from the second reference image (young Black man with rainbow-accented locs/braids, orange hoodie under a purple varsity vest, and neck headphones)'
      : params.companion === 'uju'
        ? 'alongside the 2D illustrated character Uju from the second reference image (young Black woman with vibrant rainbow locs, a purple bow, orange hoodie, and purple heart headphones)'
        : 'alongside BOTH 2D illustrated characters Chidima (second reference image: young Black man with rainbow-accented locs/braids, orange hoodie under purple varsity vest, neck headphones) and Uju (third reference image: young Black woman with rainbow locs, purple bow, orange hoodie, purple headphones)';

  return (
    `${identityRule} ` +
    `Place the player’s 2D illustrated character in the center-foreground ${companionDesc}, matching their exact 2D cartoon art style so all characters look cohesive in one illustration. ` +
    `Composition: ${COMP_TEXT[params.composition]}.`
  );
}

interface ReqLike {
  method?: string;
  headers?: Record<string, string | string[] | undefined>;
  body?: unknown;
}

interface ResLike {
  status: (code: number) => ResLike;
  json: (payload: unknown) => void;
}

function parseDataUrl(dataUrl: string): { mime: string; bytes: Uint8Array } | null {
  const match = /^data:(image\/(?:jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=]+)$/i.exec(dataUrl.trim());
  if (!match) return null;
  const mime = match[1].toLowerCase() === 'image/jpg' ? 'image/jpeg' : match[1].toLowerCase();
  const bin = atob(match[2]);
  if (bin.length === 0 || bin.length > 4_500_000) return null;
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return { mime, bytes };
}

async function fetchCharacterRef(hostHeader: string | string[] | undefined, filename: string): Promise<Blob | null> {
  const host = Array.isArray(hostHeader) ? hostHeader[0] : hostHeader;
  if (!host) return null;
  const proto = host.startsWith('localhost') || host.startsWith('127.') ? 'http' : 'https';
  try {
    const resp = await fetch(`${proto}://${host}/photos/${filename}`);
    if (!resp.ok) return null;
    return await resp.blob();
  } catch {
    return null;
  }
}

export default async function handler(req: ReqLike, res: ResLike): Promise<void> {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const apiKey = typeof process !== 'undefined' ? process?.env?.OPENAI_API_KEY : undefined;
  if (!apiKey) {
    res.status(503).json({
      code: 'MISSING_API_KEY',
      error: 'OPENAI_API_KEY is not configured in Vercel environment variables yet.',
    });
    return;
  }

  const body = (typeof req.body === 'string' ? JSON.parse(req.body) : req.body) as {
    imageDataUrl?: string;
    mode?: PortraitMode;
    companion?: PortraitCompanion;
    composition?: PortraitComposition;
  } | null;

  if (!body?.imageDataUrl) {
    res.status(400).json({ error: 'Missing imageDataUrl' });
    return;
  }

  const parsed = parseDataUrl(body.imageDataUrl);
  if (!parsed) {
    res.status(400).json({ error: 'Invalid or oversized image (max 4.5 MB JPEG/PNG/WebP).' });
    return;
  }

  const mode: PortraitMode = body.mode === 'group' ? 'group' : 'cartoon';
  const companion: PortraitCompanion =
    body.companion === 'chidima' || body.companion === 'uju' ? body.companion : 'both';
  const composition: PortraitComposition =
    body.composition === 'selfie' || body.composition === 'celebration' || body.composition === 'travel'
      ? body.composition
      : 'standing';

  const prompt = buildPortraitConversionPrompt({ mode, companion, composition });

  try {
    const form = new FormData();
    form.append('model', 'gpt-image-1');
    form.append('prompt', prompt);
    form.append('size', '1024x1024');
    form.append('quality', 'medium');
    form.append('image[]', new Blob([parsed.bytes as unknown as BlobPart], { type: parsed.mime }), 'player.jpg');

    if (mode === 'group') {
      const host = req.headers?.host;
      if (companion === 'both' || companion === 'chidima') {
        const chidimaRef = await fetchCharacterRef(host, 'portrait-chidima.jpg');
        if (chidimaRef) form.append('image[]', chidimaRef, 'chidima.jpg');
      }
      if (companion === 'both' || companion === 'uju') {
        const ujuRef = await fetchCharacterRef(host, 'portrait-uju.jpg');
        if (ujuRef) form.append('image[]', ujuRef, 'uju.jpg');
      }
    }

    const apiResp = await fetch('https://api.openai.com/v1/images/edits', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
      },
      body: form,
    });

    const data = (await apiResp.json()) as {
      data?: Array<{ b64_json?: string; url?: string }>;
      error?: { message?: string };
    };

    if (!apiResp.ok) {
      res.status(apiResp.status).json({
        error: data?.error?.message || 'OpenAI portrait conversion failed.',
      });
      return;
    }

    const b64 = data?.data?.[0]?.b64_json;
    if (!b64) {
      res.status(502).json({ error: 'No portrait image returned by OpenAI.' });
      return;
    }

    res.status(200).json({
      imageDataUrl: `data:image/png;base64,${b64}`,
    });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Unexpected conversion error',
    });
  }
}
