import { describe, expect, it } from 'vitest';

const LEGAL_PAGES = import.meta.glob('../public/{terms,privacy,refund,contact,advertise,impact}/index.html', {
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
    });
  }

  const all = Object.entries(LEGAL_PAGES);

  it('names Polar (not Paddle) as merchant of record for coin packs and never mentions Paddle', () => {
    expect(all).toHaveLength(6);
    for (const [key, html] of all) expect(html, key).not.toMatch(/paddle/i);
    for (const slug of ['terms', 'privacy']) {
      const html = LEGAL_PAGES[`../public/${slug}/index.html`];
      expect(html).toContain('Polar Software, Inc.');
      expect(html).toContain('merchant of record');
    }
    expect(LEGAL_PAGES['../public/refund/index.html']).toContain('14 days of purchase');
    expect(LEGAL_PAGES['../public/refund/index.html']).toContain('Polar');
  });

  it('says ads and design are booked by email and invoiced separately, not through Polar', () => {
    expect(LEGAL_PAGES['../public/advertise/index.html']).toContain('not sold through Polar');
    expect(LEGAL_PAGES['../public/terms/index.html']).toContain('not</b> sold through Polar');
    expect(LEGAL_PAGES['../public/advertise/index.html']).not.toMatch(/at checkout/i);
  });

  it('frames the 50% giving as the sellers own commitment, not a donation by buyers', () => {
    for (const slug of ['terms', 'impact', 'advertise']) {
      expect(LEGAL_PAGES[`../public/${slug}/index.html`], slug).toMatch(/own commitment/);
      expect(LEGAL_PAGES[`../public/${slug}/index.html`], slug).toMatch(/not a donation|is not a donation/);
    }
  });
});
