import './fundraising.css';

/** Credits & About: the CC BY attributions the licences require, plus what the game is and how giving is planned. */

export const MUSIC_CREDIT_LINE = 'Music: Alex Morgan (CC BY)';

export const MUSIC_CREDITS: { title: string; artist: string; licence: string; note?: string }[] = [
  { title: 'Chidima Highway Highlife', artist: 'Ride Chidima (original)', licence: 'Original', note: 'Synthesised for this game' },
  { title: 'Afro House', artist: 'Alex Morgan', licence: 'CC BY' },
  { title: 'Hot Amapiano Beats', artist: 'Alex Morgan', licence: 'CC BY' },
  { title: 'Afrobeat', artist: 'Alex Morgan', licence: 'CC BY' },
  { title: 'Tidal Atlas', artist: 'Kaino', licence: 'CC0' },
  { title: 'Wandering Orbit', artist: 'Kaino', licence: 'CC0' },
  { title: 'Silver Prism', artist: 'Kaino', licence: 'CC0' },
];

export interface Credits {
  open: () => void;
  close: () => void;
  isOpen: () => boolean;
}

export function mountCredits(stage: HTMLElement, hooks: { onOpen?: () => void; onClose?: () => void } = {}): Credits {
  const el = document.createElement('div');
  el.className = 'fx-overlay hidden';
  el.id = 'credits';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-labelledby', 'credits-title');
  const rows = MUSIC_CREDITS.map((m) => `<tr><td><b>${m.title}</b></td><td>${m.artist}</td><td><span class="lic ${m.licence === 'CC BY' ? 'by' : ''}">${m.licence}</span></td></tr>`).join('');
  el.innerHTML = `
    <div class="fx-panel credits">
      <header class="fx-head navy">
        <div><h2 id="credits-title">CREDITS &amp; ABOUT</h2><small>Ride Chidima · Lagos to Dakar</small></div>
        <button type="button" class="fx-close" data-close aria-label="Close credits">✕</button>
      </header>
      <div class="fx-body">
        <p class="cr-lead">A 3D road trip across eleven West African countries with Chidima Anudu and Uju in Chidima, the orange ML350. A sibling of Ride Danfo and Ride Sarki.</p>
        <h3 class="fx-h3">Music</h3>
        <p class="cr-credit">🎵 <b>${MUSIC_CREDIT_LINE}</b></p>
        <table class="cr-table"><thead><tr><th>Track</th><th>Artist</th><th>Licence</th></tr></thead><tbody>${rows}</tbody></table>
        <p class="fx-fine">CC BY = Creative Commons Attribution. CC0 = public domain. Short regional route loops (kora, balafon, mbalax and others) ship with the game.</p>
        <h3 class="fx-h3">3D &amp; art</h3>
        <ul class="cr-list">
          <li>SUV model based on <b>Mercedes-Benz ML (W166) 2011–2015</b> by <b>Merc_TV</b>, CC BY 4.0. Badges, stars and lettering removed.</li>
          <li>Fallback SUV: Kenney Car Kit (CC0).</li>
          <li>Landmark photographs: Wikimedia Commons contributors (open licences).</li>
          <li>Billboard and banner ads: house ads and fictional SAMPLE brands drawn for this game.</li>
        </ul>
        <h3 class="fx-h3">Voices</h3>
        <ul class="cr-list"><li>Character lines use neural text-to-speech voices, including Microsoft Edge neural TTS (en-NG) for Uju.</li></ul>
        <h3 class="fx-h3">Giving plan</h3>
        <p>We plan to give half of net proceeds from coins and ads to cancer and autism support in Nigeria. Nothing has been collected yet; in-game cause counters are SAMPLE figures. <a href="/impact" target="_blank" rel="noopener">See the impact page</a>.</p>
        <p class="fx-fine">Feedback and support: <a href="mailto:Dtechx944@gmail.com">Dtechx944@gmail.com</a></p>
      </div>
      <footer class="fx-foot">
        <a href="/advertise" target="_blank" rel="noopener">Advertise</a>
        <a href="/impact" target="_blank" rel="noopener">Impact</a>
        <a href="/terms" target="_blank" rel="noopener">Terms</a>
        <a href="/privacy" target="_blank" rel="noopener">Privacy</a>
        <a href="/refund" target="_blank" rel="noopener">Refunds</a>
        <a href="/contact" target="_blank" rel="noopener">Contact</a>
      </footer>
    </div>`;
  stage.appendChild(el);
  let open = false;
  el.addEventListener('click', (ev) => {
    const t = ev.target as HTMLElement;
    if (t === el || t.closest('[data-close]')) close();
  });
  function show(): void {
    if (open) return;
    open = true;
    el.classList.remove('hidden');
    hooks.onOpen?.();
  }
  function close(): void {
    if (!open) return;
    open = false;
    el.classList.add('hidden');
    hooks.onClose?.();
  }
  return { open: show, close, isOpen: () => open };
}
