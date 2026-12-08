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
      ? 'alongside the 2D illustrated character Chidima (young Black man with rainbow-accented locs/braids, orange hoodie under a purple varsity vest, and neck headphones)'
      : params.companion === 'uju'
        ? 'alongside the 2D illustrated character Uju (young Black woman with vibrant rainbow locs, a purple bow, orange hoodie, and purple heart headphones)'
        : 'alongside BOTH 2D illustrated characters Chidima (young Black man with rainbow-accented locs/braids, orange hoodie under purple varsity vest, neck headphones) and Uju (young Black woman with rainbow locs, purple bow, orange hoodie, purple headphones)';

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
    const ct = (resp.headers.get('content-type') || '').toLowerCase();
    // Guard against Vercel Authentication returning HTML login pages
    if (!resp.ok || !ct.startsWith('image/')) return null;
    const blob = await resp.blob();
    return blob.type.startsWith('image/') ? blob : null;
  } catch {
    return null;
  }
}

async function tryImageEditModel(
  apiKey: string,
  model: string,
  prompt: string,
  playerBlob: Blob,
  refBlobs: Array<{ blob: Blob; name: string }>,
): Promise<{ ok: true; b64: string } | { ok: false; status: number; message: string; modelUnavailable: boolean }> {
  const form = new FormData();
  form.append('model', model);
  form.append('prompt', prompt);
  form.append('size', '1024x1024');
  form.append('quality', 'medium');
  form.append('image[]', playerBlob, 'player.jpg');
  for (const r of refBlobs) {
    form.append('image[]', r.blob, r.name);
  }

  const apiResp = await fetch('https://api.openai.com/v1/images/edits', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}` },
    body: form,
  });

  const data = (await apiResp.json()) as {
    data?: Array<{ b64_json?: string }>;
    error?: { message?: string; code?: string };
  };

  if (!apiResp.ok) {
    const msg = data?.error?.message || `OpenAI ${model} failed.`;
    const unavailable =
      apiResp.status === 404 ||
      apiResp.status === 403 ||
      /does not exist|not verified|must be verified|model_not_found/i.test(msg);
    return { ok: false, status: apiResp.status, message: msg, modelUnavailable: unavailable };
  }

  const b64 = data?.data?.[0]?.b64_json;
  if (!b64) {
    return { ok: false, status: 502, message: 'No portrait returned.', modelUnavailable: false };
  }
  return { ok: true, b64 };
}

async function fallbackVisionPlusDallE3(
  apiKey: string,
  imageDataUrl: string,
  params: PortraitPromptParams,
): Promise<{ ok: true; b64: string } | { ok: false; status: number; message: string }> {
  // Step 1: Extract exact visual identity traits using gpt-4o-mini vision
  const visionResp = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      max_tokens: 220,
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'text',
              text:
                'Describe the main person in this photo concisely for a 2D cartoon character portrait artist: ' +
                'gender/age group, exact skin tone, face shape, hairstyle/hair length/color, facial hair, glasses if any, expression, and shirt/top color. No names, no text.',
            },
            { type: 'image_url', image_url: { url: imageDataUrl } },
          ],
        },
      ],
    }),
  });

  const visionData = (await visionResp.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
    error?: { message?: string };
  };
  const traits =
    visionResp.ok && visionData.choices?.[0]?.message?.content
      ? visionData.choices[0].message.content.trim()
      : 'warm smiling person';

  // Step 2: Generate cohesive 2D cartoon portrait or group illustration with dall-e-3 or dall-e-2
  const basePrompt = buildPortraitConversionPrompt(params);
  const fullPrompt =
    `Polished 2D animated-film cartoon illustration. Main character description: ${traits}. ` +
    `${basePrompt}`;

  for (const genModel of ['dall-e-3', 'dall-e-2'] as const) {
    const genResp = await fetch('https://api.openai.com/v1/images/generations', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: genModel,
        prompt: fullPrompt.slice(0, genModel === 'dall-e-2' ? 950 : 3800),
        n: 1,
        size: '1024x1024',
      }),
    });

    const genData = (await genResp.json()) as {
      data?: Array<{ b64_json?: string; url?: string }>;
      error?: { message?: string };
    };

    if (!genResp.ok) {
      const msg = genData?.error?.message || `OpenAI ${genModel} failed.`;
      if (/does not exist|model_not_found|not verified/i.test(msg) && genModel === 'dall-e-3') {
        continue;
      }
      return { ok: false, status: genResp.status, message: msg };
    }

    const item = genData?.data?.[0];
    if (item?.b64_json) return { ok: true, b64: item.b64_json };
    if (item?.url) {
      const imgResp = await fetch(item.url);
      if (!imgResp.ok) return { ok: false, status: 502, message: 'Failed to download generated portrait.' };
      const buf = new Uint8Array(await imgResp.arrayBuffer());
      let bin = '';
      for (let i = 0; i < buf.length; i++) bin += String.fromCharCode(buf[i]);
      return { ok: true, b64: btoa(bin) };
    }
  }

  return { ok: false, status: 502, message: 'No image generation model enabled on this OpenAI key.' };
}

function bytesToBase64(bytes: Uint8Array): string {
  let bin = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(bin);
}

async function blobToBase64(blob: Blob): Promise<{ mime: string; b64: string }> {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  return {
    mime: blob.type || 'image/jpeg',
    b64: bytesToBase64(bytes),
  };
}

async function convertWithGemini(
  geminiKey: string,
  playerMime: string,
  playerBytes: Uint8Array,
  prompt: string,
  refBlobs: Array<{ blob: Blob; name: string }>,
): Promise<{ ok: true; dataUrl: string } | { ok: false; status: number; message: string }> {
  const parts: Array<{ text?: string; inlineData?: { mimeType: string; data: string } }> = [
    { text: prompt },
    { inlineData: { mimeType: playerMime, data: bytesToBase64(playerBytes) } },
  ];
  for (const r of refBlobs) {
    const encoded = await blobToBase64(r.blob);
    parts.push({ inlineData: { mimeType: encoded.mime, data: encoded.b64 } });
  }

  let lastStatus = 502;
  let lastMsg = 'Gemini portrait generation failed.';

  for (const model of ['gemini-2.5-flash-image', 'gemini-2.0-flash-exp-image-generation'] as const) {
    const resp = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(geminiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts }],
          generationConfig: { responseModalities: ['TEXT', 'IMAGE'] },
        }),
      },
    );

    const json = (await resp.json()) as {
      candidates?: Array<{
        content?: {
          parts?: Array<{ inlineData?: { mimeType?: string; data?: string } }>;
        };
      }>;
      error?: { message?: string };
    };

    if (!resp.ok) {
      lastStatus = resp.status;
      lastMsg = json?.error?.message || `Gemini ${model} failed.`;
      if (resp.status === 404 || /not found|not supported/i.test(lastMsg)) continue;
      return { ok: false, status: resp.status, message: lastMsg };
    }

    const imgPart = json?.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data);
    if (imgPart?.inlineData?.data) {
      const mime = imgPart.inlineData.mimeType || 'image/png';
      return { ok: true, dataUrl: `data:${mime};base64,${imgPart.inlineData.data}` };
    }
  }

  return { ok: false, status: lastStatus, message: lastMsg };
}

export default async function handler(req: ReqLike, res: ResLike): Promise<void> {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const geminiKey = typeof process !== 'undefined' ? process?.env?.GEMINI_API_KEY : undefined;
  const apiKey = typeof process !== 'undefined' ? process?.env?.OPENAI_API_KEY : undefined;
  if (!geminiKey && !apiKey) {
    res.status(503).json({
      code: 'MISSING_API_KEY',
      error: 'Add GEMINI_API_KEY or OPENAI_API_KEY in Vercel environment variables.',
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
  const playerBlob = new Blob([parsed.bytes as unknown as BlobPart], { type: parsed.mime });

  const refBlobs: Array<{ blob: Blob; name: string }> = [];
  if (mode === 'group') {
    const host = req.headers?.host;
    if (companion === 'both' || companion === 'chidima') {
      const chidimaRef = await fetchCharacterRef(host, 'portrait-chidima.jpg');
      if (chidimaRef) refBlobs.push({ blob: chidimaRef, name: 'chidima.jpg' });
    }
    if (companion === 'both' || companion === 'uju') {
      const ujuRef = await fetchCharacterRef(host, 'portrait-uju.jpg');
      if (ujuRef) refBlobs.push({ blob: ujuRef, name: 'uju.jpg' });
    }
  }

  try {
    // 0. Prefer Gemini image-to-image if GEMINI_API_KEY is configured
    if (geminiKey) {
      const gRes = await convertWithGemini(geminiKey, parsed.mime, parsed.bytes, prompt, refBlobs);
      if (gRes.ok) {
        res.status(200).json({ imageDataUrl: gRes.dataUrl });
        return;
      }
      if (!apiKey) {
        res.status(gRes.status).json({ error: gRes.message });
        return;
      }
    }

    if (!apiKey) {
      res.status(503).json({ code: 'MISSING_API_KEY', error: 'No portrait API key available.' });
      return;
    }

    // 1. Try OpenAI image-edit models (newest gpt-image-2.x / gpt-image-2 first, then 1.x)
    let lastUnavailableStatus = 503;
    let lastUnavailableMsg = 'Image generation model unavailable.';
    for (const editModel of [
      'gpt-image-2',
      'gpt-image-2.5-sunburst',
      'gpt-image-2.6-sunburst',
      'gpt-image-2.5-flare',
      'gpt-image-1.5',
      'gpt-image-1',
      'gpt-image-1-mini',
    ]) {
      const r = await tryImageEditModel(apiKey, editModel, prompt, playerBlob, refBlobs);
      if (r.ok) {
        res.status(200).json({ imageDataUrl: `data:image/png;base64,${r.b64}` });
        return;
      }
      if (!r.modelUnavailable) {
        res.status(r.status).json({ error: r.message });
        return;
      }
      lastUnavailableStatus = r.status;
      lastUnavailableMsg = r.message;
    }

    // 2. Fallback to gpt-4o-mini Vision + dall-e-3 / dall-e-2
    const r3 = await fallbackVisionPlusDallE3(apiKey, body.imageDataUrl, {
      mode,
      companion,
      composition,
    });
    if (r3.ok) {
      res.status(200).json({ imageDataUrl: `data:image/png;base64,${r3.b64}` });
      return;
    }

    // Check which image models exist on this OpenAI key for clear guidance
    let availableImgModels = '';
    try {
      const mResp = await fetch('https://api.openai.com/v1/models', {
        headers: { Authorization: `Bearer ${apiKey}` },
      });
      if (mResp.ok) {
        const mJson = (await mResp.json()) as { data?: Array<{ id: string }> };
        const imgIds = (mJson.data || [])
          .map((m) => m.id)
          .filter((id) => /image|dall-e/i.test(id))
          .slice(0, 8);
        if (imgIds.length > 0) availableImgModels = ` Available image models on key: ${imgIds.join(', ')}.`;
        else availableImgModels = ' Your OpenAI Project currently has 0 image models enabled — enable gpt-image-1 or dall-e-3 in OpenAI Platform → Project → Limits.';
      }
    } catch {
      // ignore
    }

    res.status(r3.status || lastUnavailableStatus).json({
      error: `${r3.message || lastUnavailableMsg}${availableImgModels}`,
    });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Unexpected conversion error',
    });
  }
}
