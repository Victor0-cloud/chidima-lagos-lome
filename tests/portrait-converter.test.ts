import { describe, expect, it } from 'vitest';
import handler, { buildPortraitConversionPrompt } from '../api/portrait-convert';

declare const process: { env: Record<string, string | undefined> };

function createMockRes() {
  const out = { statusCode: 200, body: null as unknown };
  const res = {
    status(code: number) {
      out.statusCode = code;
      return res;
    },
    json(payload: unknown) {
      out.body = payload;
    },
  };
  return { res, out };
}

describe('2D Portrait Conversion Engine (OpenAI gpt-image-1)', () => {
  it('builds identity-preserving prompts for solo 2D cartoon and group portraits with Chidima & Uju', () => {
    const solo = buildPortraitConversionPrompt({
      mode: 'cartoon',
      companion: 'both',
      composition: 'travel',
    });
    expect(solo).toContain('2D cartoon illustration');
    expect(solo).toContain('skin tone');
    expect(solo).toContain('hairstyle');
    expect(solo).toContain('West African');
    expect(solo).not.toMatch(/lom[eé]/i);

    const groupBoth = buildPortraitConversionPrompt({
      mode: 'group',
      companion: 'both',
      composition: 'celebration',
    });
    expect(groupBoth).toContain('Chidima');
    expect(groupBoth).toContain('Uju');
    expect(groupBoth).toContain('rainbow');

    const groupUju = buildPortraitConversionPrompt({
      mode: 'group',
      companion: 'uju',
      composition: 'selfie',
    });
    expect(groupUju).toContain('Uju');
    expect(groupUju).not.toContain('Chidima');
  });

  it('validates HTTP method, missing API key, and invalid payloads safely without crashing', async () => {
    const prevKey = process.env.OPENAI_API_KEY;
    const prevGem = process.env.GEMINI_API_KEY;
    try {
      const m1 = createMockRes();
      await handler({ method: 'GET' }, m1.res);
      expect(m1.out.statusCode).toBe(405);

      delete process.env.OPENAI_API_KEY;
      delete process.env.GEMINI_API_KEY;
      const m2 = createMockRes();
      await handler({ method: 'POST', body: { imageDataUrl: 'data:image/jpeg;base64,AAAA' } }, m2.res);
      expect(m2.out.statusCode).toBe(503);
      expect((m2.out.body as { code?: string }).code).toBe('MISSING_API_KEY');

      process.env.OPENAI_API_KEY = 'sk-test-placeholder';
      const m3 = createMockRes();
      await handler({ method: 'POST', body: { imageDataUrl: 'not-a-valid-image' } }, m3.res);
      expect(m3.out.statusCode).toBe(400);
    } finally {
      if (prevKey !== undefined) process.env.OPENAI_API_KEY = prevKey;
      else delete process.env.OPENAI_API_KEY;
      if (prevGem !== undefined) process.env.GEMINI_API_KEY = prevGem;
      else delete process.env.GEMINI_API_KEY;
    }
  });
});
