import { describe, expect, it } from 'vitest';
import homepage from '../index.html?raw';
import robots from '../public/robots.txt?raw';
import sitemap from '../public/sitemap.xml?raw';
import llms from '../public/llms.txt?raw';

const PAGES = import.meta.glob('../public/{advertise,impact,contact,terms,privacy,refund,guide,route,faq}/index.html', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

const CANONICAL_HOST = 'https://www.ridechidima.fun';
const INNER_SLUGS = ['advertise', 'impact', 'contact', 'terms', 'privacy', 'refund', 'guide', 'route', 'faq'] as const;

function jsonLdBlocks(html: string): unknown[] {
  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  return blocks.map((match) => JSON.parse(match[1]));
}

describe('Ride Chidima SEO and AEO files', () => {
  it('gives the homepage crawlable copy, metadata, and JSON-LD', () => {
    expect(homepage).toContain('<h1>Ride Chidima: drive from Lagos to Dakar</h1>');
    expect(homepage).toContain('name="description"');
    expect(homepage).toContain(`<link rel="canonical" href="${CANONICAL_HOST}/" />`);
    expect(homepage).toContain('property="og:title"');
    expect(homepage).toContain('name="twitter:card"');
    expect(homepage).toContain('How to play');
    expect(homepage).toContain('Ride Chidima FAQ');
    expect(homepage).toContain('id="seo-home"');
    expect(homepage).not.toContain('https://ridechidima.fun');

    const graph = jsonLdBlocks(homepage)[0] as { '@graph': Array<{ '@type': string }> };
    const types = graph['@graph'].map((node) => node['@type']);
    expect(types).toEqual(expect.arrayContaining(['Organization', 'WebSite', 'VideoGame', 'FAQPage']));
  });

  it('publishes robots.txt, sitemap.xml, and llms.txt for the www host', () => {
    expect(robots).toContain('Sitemap: https://www.ridechidima.fun/sitemap.xml');
    expect(robots).toContain('Disallow: /admin/');
    expect(robots).toContain('Allow: /');

    expect(sitemap).toContain(`${CANONICAL_HOST}/`);
    for (const slug of INNER_SLUGS) {
      expect(sitemap).toContain(`${CANONICAL_HOST}/${slug}`);
    }
    expect(sitemap).not.toContain('https://ridechidima.fun/');

    expect(llms).toContain('# Ride Chidima');
    expect(llms).toContain(CANONICAL_HOST);
    expect(llms).toContain('/guide');
    expect(llms).toContain('/route');
    expect(llms).toContain('Lagos');
    expect(llms).toContain('Dakar');
  });

  it('keeps every inner page on the www canonical host with share tags', () => {
    for (const slug of INNER_SLUGS) {
      const html = PAGES[`../public/${slug}/index.html`];
      expect(html, `missing ${slug}`).toBeTruthy();
      expect(html).toContain(`<link rel="canonical" href="${CANONICAL_HOST}/${slug}" />`);
      expect(html).toContain('property="og:title"');
      expect(html).toContain('name="twitter:card"');
      expect(html).toContain('<h1>');
      expect(html).not.toContain('https://ridechidima.fun');
      expect(html).toContain('href="/guide"');
      expect(html).toContain('href="/route"');
    }
  });

  it('grounds the guide, route, and FAQ pages in the Lagos to Dakar game', () => {
    const guide = PAGES['../public/guide/index.html'];
    const route = PAGES['../public/route/index.html'];
    const faq = PAGES['../public/faq/index.html'];

    expect(guide).toContain('How to play Ride Chidima');
    expect(guide).toContain('Chidima Anudu');
    expect(guide).toContain('WASD');
    expect(jsonLdBlocks(guide).length).toBeGreaterThan(0);

    for (const country of ['Nigeria', 'Benin', 'Togo', 'Burkina Faso', 'Ghana', "Côte d'Ivoire", 'Liberia', 'Guinea', 'Mali', 'The Gambia', 'Senegal']) {
      expect(route).toContain(country);
    }
    expect(route).toContain('Badagry Creek Bridge');
    expect(route).toContain('Dakar Corniche Ouest');

    expect(faq).toContain('What is Ride Chidima?');
    const faqLd = jsonLdBlocks(faq)[0] as { '@type': string };
    expect(faqLd['@type']).toBe('FAQPage');
  });
});
