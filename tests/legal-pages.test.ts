import { describe, expect, it } from 'vitest';

const LEGAL_PAGES = import.meta.glob('../public/{terms,privacy,refund,contact}/index.html', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

describe('Coin Store legal & support static pages', () => {
  const pages = [
    { slug: 'terms', mustContain: ['Terms', 'Ride Chidima', 'SAMPLE'] },
    { slug: 'privacy', mustContain: ['Privacy', 'localStorage', 'Dtechx944@gmail.com'] },
    { slug: 'refund', mustContain: ['Refund', 'coin', 'Dtechx944@gmail.com'] },
    { slug: 'contact', mustContain: ['Contact', 'Dtechx944@gmail.com', 'Ride Chidima'] },
  ];

  for (const page of pages) {
    it(`serves /${page.slug}/index.html with complete legal/support content`, () => {
      const key = `../public/${page.slug}/index.html`;
      const html = LEGAL_PAGES[key];
      expect(html, `missing ${key}`).toBeTruthy();
      expect(html.toLowerCase()).toContain('<!doctype html>');
      for (const snippet of page.mustContain) {
        expect(html).toContain(snippet);
      }
      expect(html).toContain('href="/"');
      expect(html).toContain(`href="https://www.ridechidima.fun/${page.slug}"`);
    });
  }
});
