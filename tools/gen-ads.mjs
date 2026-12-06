// Generates the house and SAMPLE ad creatives in public/ads/ (run: node tools/gen-ads.mjs).
// All art is drawn here from plain shapes and text: no third-party logos. Sample brands are fictional.
import { writeFileSync, mkdirSync } from 'node:fs';
const OUT = new URL('../public/ads/', import.meta.url);
mkdirSync(OUT, { recursive: true });
const FONT = "'Avenir Next','Segoe UI','Helvetica Neue',Arial,sans-serif";
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

const ribbon = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})" fill="none" stroke-linecap="round" stroke-linejoin="round">
  <path d="M0 52 C-30 14 -12 -14 0 -2 C12 -14 30 14 0 52" stroke="#f472b6" stroke-width="12"/>
  <path d="M-14 30 L-26 62 M14 30 L26 62" stroke="#f472b6" stroke-width="12"/>
  <path d="M0 52 C-30 14 -12 -14 0 -2 C12 -14 30 14 0 52" stroke="#fde68a" stroke-width="3"/></g>`;
const infinity = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})" fill="none" stroke="#38bdf8" stroke-width="11" stroke-linecap="round">
  <path d="M0 0 C-14 -22 -46 -22 -46 0 C-46 22 -14 22 0 0 C14 -22 46 -22 46 0 C46 22 14 22 0 0Z"/></g>`;
const coin = (x, y, r) => `<g transform="translate(${x} ${y})"><circle r="${r}" fill="#facc15" stroke="#92400e" stroke-width="${r * 0.14}"/><circle r="${r * 0.72}" fill="none" stroke="#fde68a" stroke-width="${r * 0.08}"/><text y="${r * 0.36}" text-anchor="middle" font-family="${FONT}" font-weight="900" font-size="${r * 1.05}" fill="#92400e">C</text></g>`;
const sampleTag = (w, h) => `<g><rect x="${w - 400}" y="${h - 58}" width="380" height="40" rx="20" fill="#0b1220" fill-opacity="0.78" stroke="#fde68a" stroke-width="3"/><text x="${w - 210}" y="${h - 31}" text-anchor="middle" font-family="${FONT}" font-weight="800" font-size="20" fill="#fde68a" textLength="340" lengthAdjust="spacingAndGlyphs">SAMPLE AD · FICTIONAL BRAND</text></g>`;
const svg = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>\n`;
const write = (name, s) => writeFileSync(new URL(name, OUT), s);

// --- House ads (2:1, 1024x512) -------------------------------------------------------------------
const houseBg = (a = '#14233b', b = '#0a1526') => `<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>
<linearGradient id="amb" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffb020"/><stop offset="1" stop-color="#ff6a13"/></linearGradient></defs>
<rect width="1024" height="512" fill="url(#bg)"/>
<path d="M0 420 L1024 340 L1024 512 L0 512Z" fill="#ff4d12" opacity="0.16"/>
<path d="M0 455 L1024 395 L1024 420 L0 480Z" fill="#facc15" opacity="0.35"/>
<rect x="14" y="14" width="996" height="484" rx="26" fill="none" stroke="#f59e0b" stroke-width="6"/>`;

write('house-your-ad.svg', svg(1024, 512, `${houseBg()}
<text x="70" y="120" font-family="${FONT}" font-weight="800" font-size="34" fill="#fde68a" letter-spacing="6">RIDE CHIDIMA · LAGOS → DAKAR</text>
<text x="66" y="250" font-family="${FONT}" font-weight="900" font-size="128" fill="url(#amb)" textLength="560" lengthAdjust="spacingAndGlyphs">YOUR AD</text>
<text x="70" y="342" font-family="${FONT}" font-weight="900" font-size="78" fill="#fff8ec">HERE</text>
<rect x="66" y="388" width="560" height="64" rx="32" fill="#fff8ec"/>
<text x="346" y="432" text-anchor="middle" font-family="${FONT}" font-weight="900" font-size="34" fill="#14233b" textLength="480" lengthAdjust="spacingAndGlyphs">ridechidima.fun/advertise</text>
${ribbon(820, 150, 1.7)}${infinity(830, 330, 1.5)}
<text x="830" y="430" text-anchor="middle" font-family="${FONT}" font-weight="800" font-size="24" fill="#fde68a">Ads help fund cancer</text>
<text x="830" y="460" text-anchor="middle" font-family="${FONT}" font-weight="800" font-size="24" fill="#fde68a">&amp; autism support (planned)</text>`));

write('house-we-design.svg', svg(1024, 512, `${houseBg('#3b0764', '#14233b')}
<text x="70" y="118" font-family="${FONT}" font-weight="800" font-size="34" fill="#f9a8d4" letter-spacing="6">NO LOGO? NO WAHALA.</text>
<text x="66" y="236" font-family="${FONT}" font-weight="900" font-size="104" fill="#fff8ec" textLength="560" lengthAdjust="spacingAndGlyphs">We design</text>
<text x="66" y="338" font-family="${FONT}" font-weight="900" font-size="104" fill="url(#amb)">your ad.</text>
<text x="70" y="404" font-family="${FONT}" font-weight="700" font-size="32" fill="#e9d5ff">Billboards · Buildings · the ML350</text>
<text x="70" y="452" font-family="${FONT}" font-weight="900" font-size="34" fill="#fde68a">ridechidima.fun/advertise</text>
<g transform="translate(800 250)"><rect x="-130" y="-130" width="260" height="260" rx="40" fill="#fff8ec" stroke="#f59e0b" stroke-width="8"/>
<path d="M-70 60 L-70 -40 L0 -80 L70 -40 L70 60Z" fill="#ff4d12"/><circle cx="0" cy="0" r="34" fill="#facc15"/><path d="M-90 92 H90" stroke="#14233b" stroke-width="12" stroke-linecap="round"/>
<path d="M60 -110 l30 -30 l26 26 l-30 30z" fill="#38bdf8" stroke="#14233b" stroke-width="5"/></g>`));

write('house-impact.svg', svg(1024, 512, `${houseBg('#831843', '#14233b')}
<text x="70" y="118" font-family="${FONT}" font-weight="800" font-size="34" fill="#fbcfe8" letter-spacing="6">RIDE FOR A CAUSE</text>
<text x="66" y="230" font-family="${FONT}" font-weight="900" font-size="80" fill="#fff8ec" textLength="690" lengthAdjust="spacingAndGlyphs">Half of net proceeds</text>
<text x="66" y="318" font-family="${FONT}" font-weight="900" font-size="64" fill="url(#amb)" textLength="640" lengthAdjust="spacingAndGlyphs">for cancer &amp; autism</text>
<text x="70" y="378" font-family="${FONT}" font-weight="800" font-size="34" fill="#fbcfe8">support in Nigeria · planned</text>
<text x="70" y="452" font-family="${FONT}" font-weight="900" font-size="34" fill="#fde68a" textLength="620" lengthAdjust="spacingAndGlyphs">See the plan: ridechidima.fun/impact</text>
${ribbon(870, 170, 1.5)}${infinity(880, 340, 1.3)}`));

for (const [id, city, line] of [
  ['lagos', 'LAGOS', 'Sponsor the Lagos leg'],
  ['accra', 'ACCRA', 'Your brand on the Accra road'],
  ['dakar', 'DAKAR', 'Be at the Dakar finish line'],
]) {
  write(`house-${id}.svg`, svg(1024, 512, `${houseBg('#0f3d2e', '#14233b')}
<text x="70" y="128" font-family="${FONT}" font-weight="900" font-size="150" fill="#fff8ec" fill-opacity="0.1">${city}</text>
<text x="70" y="120" font-family="${FONT}" font-weight="800" font-size="34" fill="#86efac" letter-spacing="6">${city} · RIDE CHIDIMA</text>
<text x="66" y="250" font-family="${FONT}" font-weight="900" font-size="72" fill="#fff8ec" textLength="${Math.min(660, line.length * 33)}" lengthAdjust="spacingAndGlyphs">${esc(line)}</text>
<text x="70" y="330" font-family="${FONT}" font-weight="800" font-size="32" fill="#fde68a" textLength="640" lengthAdjust="spacingAndGlyphs">LED billboards · building banners · ML350 decal</text>
<rect x="66" y="380" width="560" height="64" rx="32" fill="url(#amb)"/>
<text x="346" y="424" text-anchor="middle" font-family="${FONT}" font-weight="900" font-size="34" fill="#14233b" textLength="480" lengthAdjust="spacingAndGlyphs">ridechidima.fun/advertise</text>
${coin(860, 330, 70)}`));
}

// --- Fictional SAMPLE brands (2:1) ---------------------------------------------------------------
write('sample-sunbird-solar.svg', svg(1024, 512, `<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fde047"/><stop offset="1" stop-color="#f97316"/></linearGradient></defs>
<rect width="1024" height="512" fill="url(#s)"/>
<circle cx="830" cy="210" r="120" fill="#fff7d6"/>
${Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return `<path d="M${830 + Math.cos(a) * 140} ${210 + Math.sin(a) * 140} L${830 + Math.cos(a) * 190} ${210 + Math.sin(a) * 190}" stroke="#fff7d6" stroke-width="14" stroke-linecap="round"/>`; }).join('')}
<path d="M760 250 q70 -90 140 0 q-70 40 -140 0z" fill="#0f766e"/><circle cx="880" cy="232" r="9" fill="#14233b"/>
<text x="60" y="170" font-family="${FONT}" font-weight="900" font-size="110" fill="#14233b">Sunbird</text>
<text x="64" y="250" font-family="${FONT}" font-weight="800" font-size="62" fill="#7c2d12" textLength="440" lengthAdjust="spacingAndGlyphs">Solar Lanterns</text>
<text x="64" y="330" font-family="${FONT}" font-weight="700" font-size="38" fill="#14233b" textLength="560" lengthAdjust="spacingAndGlyphs">Light all night. Charge all day.</text>
${sampleTag(1024, 512)}`));

write('sample-mama-zobo.svg', svg(1024, 512, `<rect width="1024" height="512" fill="#7f1d1d"/>
<path d="M0 0 H1024 V120 Q512 200 0 120Z" fill="#991b1b"/>
<g transform="translate(830 280)"><rect x="-70" y="-150" width="140" height="280" rx="30" fill="#be123c" stroke="#fff8ec" stroke-width="8"/><rect x="-40" y="-190" width="80" height="50" rx="10" fill="#fff8ec"/>
<rect x="-70" y="-40" width="140" height="70" fill="#fff8ec"/><text y="8" text-anchor="middle" font-family="${FONT}" font-weight="900" font-size="34" fill="#be123c">ZOBO</text>
<circle cx="-130" cy="90" r="22" fill="#16a34a"/><circle cx="130" cy="-60" r="16" fill="#facc15"/></g>
<text x="60" y="180" font-family="${FONT}" font-weight="900" font-size="92" fill="#fff8ec" textLength="620" lengthAdjust="spacingAndGlyphs">Mama Ngozi's</text>
<text x="64" y="285" font-family="${FONT}" font-weight="900" font-size="120" fill="#fda4af">Zobo</text>
<text x="64" y="350" font-family="${FONT}" font-weight="700" font-size="36" fill="#fff8ec">Cold hibiscus drink · ginger kick</text>
${sampleTag(1024, 512)}`));

write('sample-harmattan-cool.svg', svg(1024, 512, `<defs><linearGradient id="h" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e0f2fe"/><stop offset="1" stop-color="#38bdf8"/></linearGradient></defs>
<rect width="1024" height="512" fill="url(#h)"/>
${[0, 1, 2].map((i) => `<path d="M640 ${110 + i * 56} q80 -40 160 0 t160 0" fill="none" stroke="#fff" stroke-width="14" stroke-linecap="round" opacity="${0.9 - i * 0.2}"/>`).join('')}
<g transform="translate(860 360)"><circle r="80" fill="#0c4a6e"/><circle r="18" fill="#e0f2fe"/>${[0, 1, 2].map((i) => `<path d="M0 0 C${30} ${-70} ${70} ${-50} ${60} ${-10}Z" fill="#7dd3fc" transform="rotate(${i * 120})"/>`).join('')}</g>
<text x="60" y="190" font-family="${FONT}" font-weight="900" font-size="100" fill="#0c4a6e" textLength="540" lengthAdjust="spacingAndGlyphs">Harmattan</text>
<text x="64" y="280" font-family="${FONT}" font-weight="800" font-size="70" fill="#0369a1">Cool Fans</text>
<text x="64" y="350" font-family="${FONT}" font-weight="700" font-size="36" fill="#0c4a6e">Quiet breeze for hot afternoons</text>
${sampleTag(1024, 512)}`));

// --- Tall building banners (1:2, 512x1024) -------------------------------------------------------
const tallTag = `<g><rect x="36" y="952" width="440" height="44" rx="22" fill="#0b1220" fill-opacity="0.8" stroke="#fde68a" stroke-width="3"/><text x="256" y="982" text-anchor="middle" font-family="${FONT}" font-weight="800" font-size="20" fill="#fde68a" textLength="360" lengthAdjust="spacingAndGlyphs">SAMPLE AD · FICTIONAL BRAND</text></g>`;
write('house-your-ad-tall.svg', svg(512, 1024, `<defs><linearGradient id="t" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#14233b"/><stop offset="1" stop-color="#0a1526"/></linearGradient></defs>
<rect width="512" height="1024" fill="url(#t)"/><rect x="14" y="14" width="484" height="996" rx="26" fill="none" stroke="#f59e0b" stroke-width="6"/>
<text x="256" y="120" text-anchor="middle" font-family="${FONT}" font-weight="800" font-size="28" fill="#fde68a" letter-spacing="4">RIDE CHIDIMA</text>
<text x="256" y="330" text-anchor="middle" font-family="${FONT}" font-weight="900" font-size="120" fill="#ffb020">YOUR</text>
<text x="256" y="460" text-anchor="middle" font-family="${FONT}" font-weight="900" font-size="150" fill="#ff6a13">AD</text>
<text x="256" y="570" text-anchor="middle" font-family="${FONT}" font-weight="900" font-size="90" fill="#fff8ec">HERE</text>
${ribbon(180, 690, 1.3)}${infinity(340, 730, 1.1)}
<rect x="40" y="860" width="432" height="70" rx="35" fill="#fff8ec"/><text x="256" y="905" text-anchor="middle" font-family="${FONT}" font-weight="900" font-size="25" fill="#14233b" textLength="370" lengthAdjust="spacingAndGlyphs">ridechidima.fun/advertise</text>`));
write('house-we-design-tall.svg', svg(512, 1024, `<rect width="512" height="1024" fill="#3b0764"/><rect x="14" y="14" width="484" height="996" rx="26" fill="none" stroke="#f472b6" stroke-width="6"/>
<text x="256" y="150" text-anchor="middle" font-family="${FONT}" font-weight="800" font-size="30" fill="#f9a8d4" letter-spacing="3">NO LOGO?</text>
<text x="256" y="330" text-anchor="middle" font-family="${FONT}" font-weight="900" font-size="104" fill="#fff8ec">We</text>
<text x="256" y="450" text-anchor="middle" font-family="${FONT}" font-weight="900" font-size="104" fill="#fff8ec">design</text>
<text x="256" y="570" text-anchor="middle" font-family="${FONT}" font-weight="900" font-size="104" fill="#ffb020">it.</text>
<text x="256" y="680" text-anchor="middle" font-family="${FONT}" font-weight="700" font-size="32" fill="#e9d5ff">for businesses</text><text x="256" y="725" text-anchor="middle" font-family="${FONT}" font-weight="700" font-size="32" fill="#e9d5ff">&amp; individuals</text>
<rect x="40" y="860" width="432" height="70" rx="35" fill="#fff8ec"/><text x="256" y="905" text-anchor="middle" font-family="${FONT}" font-weight="900" font-size="25" fill="#3b0764" textLength="370" lengthAdjust="spacingAndGlyphs">ridechidima.fun/advertise</text>`));
write('sample-sunbird-solar-tall.svg', svg(512, 1024, `<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fde047"/><stop offset="1" stop-color="#f97316"/></linearGradient></defs>
<rect width="512" height="1024" fill="url(#s)"/><circle cx="256" cy="300" r="140" fill="#fff7d6"/>
<path d="M176 340 q80 -100 160 0 q-80 46 -160 0z" fill="#0f766e"/>
<text x="256" y="590" text-anchor="middle" font-family="${FONT}" font-weight="900" font-size="100" fill="#14233b">Sunbird</text>
<text x="256" y="670" text-anchor="middle" font-family="${FONT}" font-weight="800" font-size="54" fill="#7c2d12">Solar Lanterns</text>
<text x="256" y="760" text-anchor="middle" font-family="${FONT}" font-weight="700" font-size="34" fill="#14233b">Light all night.</text>${tallTag}`));
write('sample-mama-zobo-tall.svg', svg(512, 1024, `<rect width="512" height="1024" fill="#7f1d1d"/>
<g transform="translate(256 330)"><rect x="-80" y="-170" width="160" height="320" rx="34" fill="#be123c" stroke="#fff8ec" stroke-width="8"/><rect x="-46" y="-214" width="92" height="56" rx="10" fill="#fff8ec"/><rect x="-80" y="-40" width="160" height="78" fill="#fff8ec"/><text y="14" text-anchor="middle" font-family="${FONT}" font-weight="900" font-size="38" fill="#be123c">ZOBO</text></g>
<text x="256" y="640" text-anchor="middle" font-family="${FONT}" font-weight="900" font-size="66" fill="#fff8ec" textLength="420" lengthAdjust="spacingAndGlyphs">Mama Ngozi's</text>
<text x="256" y="760" text-anchor="middle" font-family="${FONT}" font-weight="900" font-size="130" fill="#fda4af">Zobo</text>${tallTag}`));

// --- ML350 decal (3:1, transparent) --------------------------------------------------------------
write('decal-ride-chidima.svg', svg(768, 256, `<rect x="6" y="30" width="756" height="196" rx="98" fill="#14233b" fill-opacity="0.9" stroke="#fff8ec" stroke-width="8"/>
${ribbon(120, 92, 1.35)}
<text x="404" y="138" text-anchor="middle" font-family="${FONT}" font-weight="900" font-size="66" fill="#fff8ec" textLength="380" lengthAdjust="spacingAndGlyphs">RIDE CHIDIMA</text>
<text x="404" y="190" text-anchor="middle" font-family="${FONT}" font-weight="800" font-size="30" fill="#fde68a" letter-spacing="4">LAGOS → DAKAR</text>
${infinity(686, 128, 0.95)}`));
console.log('ads written');
