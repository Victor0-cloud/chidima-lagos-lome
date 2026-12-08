import './fundraising.css';
import { COIN_PACKS, FACTORY_PAINT, STORE_ITEMS, type CoinPack, type StoreItem } from '../store/catalog';
import { plannedGiving, receiptLine, usd } from '../store/giving';
import { COMING_SOON, type PaymentProvider } from '../store/payments';
import type { Wallet, WalletOrder } from '../store/wallet';

export interface CoinStoreOptions {
  wallet: Wallet;
  provider: PaymentProvider;
  testMode: boolean;
  /** Apply a bought item in the game. Return ok=false (with a reason) to refuse before coins are taken. */
  canUse: (item: StoreItem) => { ok: boolean; reason?: string };
  use: (item: StoreItem) => void;
  onOpen?: () => void;
  onClose?: () => void;
  openCredits: () => void;
  /** Where a hosted checkout goes (default: this tab). Overridable for tests. */
  navigate?: (url: string) => void;
}

export interface CoinStore {
  open: () => void;
  close: () => void;
  isOpen: () => boolean;
  /** QA hook: show the receipt for a pack as if it was just bought. */
  showReceipt: (order: WalletOrder) => void;
  /** Open the store and show a plain status line (used after returning from checkout). */
  announce: (text: string, tone?: 'info' | 'warn' | 'ok') => void;
}

const coinSvg = (size = 22) =>
  `<svg class="fx-coin" width="${size}" height="${size}" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="17" fill="#facc15" stroke="#92400e" stroke-width="3"/><circle cx="20" cy="20" r="12" fill="none" stroke="#fde68a" stroke-width="2"/><text x="20" y="26.5" text-anchor="middle" font-size="17" font-weight="900" fill="#92400e" font-family="system-ui,sans-serif">C</text></svg>`;

function stack(n: number): string {
  const coins: string[] = [];
  const layout: [number, number][] = [
    [0, 0], [-18, 4], [18, 4], [-9, -12], [9, -12], [0, 10], [-27, -6], [27, -6], [0, -22],
  ];
  for (let i = 0; i < n; i++) {
    const [x, y] = layout[i];
    coins.push(`<g transform="translate(${50 + x} ${40 + y})"><circle r="13" fill="#facc15" stroke="#92400e" stroke-width="2.4"/><circle r="9" fill="none" stroke="#fde68a" stroke-width="1.6"/><text y="5" text-anchor="middle" font-size="13" font-weight="900" fill="#92400e" font-family="system-ui,sans-serif">C</text></g>`);
  }
  return `<svg class="fx-stack" viewBox="0 0 100 70" aria-hidden="true">${coins.reverse().join('')}</svg>`;
}

const ribbonSvg = `<svg width="30" height="34" viewBox="-34 -20 68 90" aria-hidden="true"><g fill="none" stroke-linecap="round"><path d="M0 52 C-30 14 -12 -14 0 -2 C12 -14 30 14 0 52" stroke="#ec4899" stroke-width="11"/><path d="M-14 30 L-26 62 M14 30 L26 62" stroke="#ec4899" stroke-width="11"/></g></svg>`;
const infinitySvg = `<svg width="38" height="22" viewBox="-56 -28 112 56" aria-hidden="true"><path d="M0 0 C-14 -22 -46 -22 -46 0 C-46 22 -14 22 0 0 C14 -22 46 -22 46 0 C46 22 14 22 0 0Z" fill="none" stroke="#3b82f6" stroke-width="10"/></svg>`;

const ITEM_ICON: Record<string, string> = { fuel: '⛽', boost: '⚡' };

export function mountCoinStore(stage: HTMLElement, opts: CoinStoreOptions): CoinStore {
  const { wallet, provider, testMode } = opts;
  const el = document.createElement('div');
  el.className = 'fx-overlay hidden';
  el.id = 'coin-store';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-labelledby', 'cstore-title');
  const packs = COIN_PACKS.map(
    (p, i) => `
      <button type="button" class="cs-pack${p.tag ? ' tagged' : ''}" data-pack="${p.id}" aria-label="${p.name}: ${p.coins} coins for ${usd(p.priceUsd)}">
        ${p.tag ? `<span class="cs-tag">${p.tag}</span>` : ''}
        <span class="cs-pack-name">${p.name}</span>
        ${stack(Math.min(9, [1, 3, 5, 7, 9][i] ?? 9))}
        <span class="cs-pack-coins">${p.coins.toLocaleString('en-US')} coins</span>
        <span class="cs-price">${usd(p.priceUsd)}</span>
      </button>`,
  ).join('');
  el.innerHTML = `
    <div class="fx-panel cstore">
      <header class="fx-head">
        <div>
          <h2 id="cstore-title">COIN STORE</h2>
          <small>Chidima &amp; Uju · Lagos to Dakar</small>
        </div>
        <div class="fx-wallet" title="Your coins (this device)">${coinSvg(26)}<b id="cs-balance">0</b><span>coins</span></div>
        <button type="button" class="fx-close" data-close aria-label="Close coin store">✕</button>
      </header>
      <div class="fx-body">
        <div class="fx-banner ${testMode ? 'test' : ''}">
          ${testMode ? '🧪 <b>TEST MODE</b> · no real payment · coins are granted on this device only' : provider.id === 'polar' ? '💳 <b>Secure checkout by Polar</b> · prices in US dollars · tax and receipt handled by Polar' : `💳 <b>${COMING_SOON}</b> · prices in US dollars · nothing is charged today`}
          ${testMode ? '<button type="button" class="fx-mini" id="cs-qa-grant">+1,000 QA coins</button>' : ''}
        </div>
        <div class="cs-packs">${packs}</div>
        <div class="fx-notice hidden" id="cs-notice" role="status" aria-live="polite"></div>
        <div class="fx-receipt hidden" id="cs-receipt" role="status" aria-live="polite"></div>
        <h3 class="fx-h3">What coins buy</h3>
        <div class="cs-chips">
          <span class="chip purple">ML350 paint &amp; wraps</span><span class="chip amber">Boosts &amp; Nitro</span><span class="chip green">Fuel top-ups</span><span class="chip blue">Cosmetics &amp; photo frames · soon</span>
        </div>
        <div class="cs-items" id="cs-items"></div>
        <p class="fx-fine">No driving advantage you cannot also earn on the road: fuel and Nitro are out there too, and paint is cosmetic. Coins have no cash value. Prices in USD; your bank or wallet shows the local-currency amount at checkout. Half of net proceeds is planned for cancer &amp; autism support in Nigeria.</p>
      </div>
      <footer class="fx-foot">
        <a href="/impact" target="_blank" rel="noopener">How giving works</a>
        <a href="/advertise" target="_blank" rel="noopener">Advertise</a>
        <button type="button" class="fx-link" data-credits>Credits</button>
        <a href="/terms" target="_blank" rel="noopener">Terms</a>
        <a href="/privacy" target="_blank" rel="noopener">Privacy</a>
        <a href="/refund" target="_blank" rel="noopener">Refunds</a>
      </footer>
    </div>`;
  stage.appendChild(el);

  const $ = <T extends HTMLElement>(sel: string) => el.querySelector(sel) as T;
  const balance = $('#cs-balance');
  const notice = $('#cs-notice');
  const receipt = $('#cs-receipt');
  const itemsEl = $('#cs-items');

  function renderItems(): void {
    const d = wallet.data;
    const paintCards = [
      `<div class="cs-item"><span class="cs-swatch" style="background:${FACTORY_PAINT.swatch}"></span><span class="cs-item-text"><b>${FACTORY_PAINT.name}</b><small>Factory paint · free</small></span>
        <button type="button" class="cs-buy ${d.paint === null ? 'in-use' : 'owned'}" data-paint="factory">${d.paint === null ? 'In use' : 'Use'}</button></div>`,
    ];
    const cards = STORE_ITEMS.map((it) => {
      const owned = it.permanent && wallet.owns(it.id);
      const inUse = it.kind === 'paint' && d.paint === it.id;
      const icon = it.kind === 'paint' ? `<span class="cs-swatch" style="background:${it.swatch}"></span>` : `<span class="cs-icon">${ITEM_ICON[it.kind]}</span>`;
      const label = inUse ? 'In use' : owned ? 'Use' : `${coinSvg(16)} ${it.coins}`;
      return `<div class="cs-item">${icon}<span class="cs-item-text"><b>${it.name}</b><small>${it.blurb}</small></span>
        <button type="button" class="cs-buy ${inUse ? 'in-use' : owned ? 'owned' : ''}" data-item="${it.id}">${label}</button></div>`;
    });
    itemsEl.innerHTML = [...paintCards, ...cards].join('');
  }

  function render(): void {
    balance.textContent = wallet.data.balance.toLocaleString('en-US');
    renderItems();
  }
  wallet.onChange(render);
  render();

  function say(text: string, tone: 'info' | 'warn' | 'ok' = 'info'): void {
    notice.className = `fx-notice ${tone}`;
    notice.innerHTML = text;
  }

  function showReceipt(order: WalletOrder): void {
    const pack = COIN_PACKS.find((p) => p.id === order.packId);
    const g = plannedGiving(order.priceUsd);
    receipt.classList.remove('hidden');
    receipt.innerHTML = `
      <div class="rc-icons">${ribbonSvg}${infinitySvg}</div>
      <div class="rc-text">
        <b class="rc-title">Thank you! ${pack ? pack.name : 'Coin pack'} · +${order.coins.toLocaleString('en-US')} coins</b>
        <span class="rc-line">${receiptLine(order.priceUsd)}.</span>
        <small>${usd(order.priceUsd)} · est. ${usd(g.netUsd)} after fees &amp; tax · half to the causes: cancer care ${usd(g.cancerUsd)}, autism support ${usd(g.autismUsd)}.
        Order ${order.orderId}${order.test ? ' · <b>TEST, no money moved</b>' : ''}. <a href="/impact" target="_blank" rel="noopener">How we report it</a></small>
      </div>
      <button type="button" class="fx-close sm" data-receipt-close aria-label="Close receipt">✕</button>`;
    notice.classList.add('hidden');
  }

  async function buyPack(pack: CoinPack): Promise<void> {
    receipt.classList.add('hidden');
    if (!provider.live) {
      say(`💳 <b>${COMING_SOON}.</b> ${pack.name} (${pack.coins.toLocaleString('en-US')} coins) will be ${usd(pack.priceUsd)}. Nothing was charged. Meanwhile you earn coins by picking up 💗 and 💙 coins on the road.`, 'info');
      return;
    }
    say('Opening secure checkout…');
    const res = await provider.checkout(pack);
    if (res.status === 'redirect') {
      say('Taking you to secure checkout. You will come straight back to the game after paying.');
      (opts.navigate ?? ((u: string) => window.location.assign(u)))(res.url);
    } else if (res.status === 'paid') {
      const order = wallet.credit(res.pack, res.orderId, res.test);
      showReceipt(order);
    } else if (res.status === 'unavailable' || res.status === 'error') say(res.message, 'warn');
    else say('Checkout closed. Nothing was charged.');
  }

  function useItem(item: StoreItem): void {
    receipt.classList.add('hidden');
    const owned = item.permanent && wallet.owns(item.id);
    if (!owned) {
      const check = opts.canUse(item);
      if (!check.ok) return say(check.reason ?? 'Not right now.', 'warn');
      const spent = wallet.spend(item);
      if (!spent.ok) return say(`${spent.reason} Pick up coins on the road${testMode ? ' or use the QA grant' : ''}.`, 'warn');
    }
    if (item.kind === 'paint') wallet.setPaint(item.id);
    opts.use(item);
    say(item.kind === 'paint' ? `🎨 ${item.name} is on the ML350.` : item.kind === 'fuel' ? '⛽ +60 litres in the tank.' : '⚡ Nitro ready: close the store and go!', 'ok');
  }

  el.addEventListener('click', (ev) => {
    const t = ev.target as HTMLElement;
    if (t === el || t.closest('[data-close]')) return close();
    if (t.closest('[data-receipt-close]')) return receipt.classList.add('hidden');
    if (t.closest('[data-credits]')) return opts.openCredits();
    if (t.closest('#cs-qa-grant')) {
      wallet.grantTest(1000);
      return say('🧪 +1,000 QA coins added on this device.', 'ok');
    }
    const packBtn = t.closest('[data-pack]') as HTMLElement | null;
    if (packBtn) {
      const pack = COIN_PACKS.find((p) => p.id === packBtn.dataset.pack);
      if (pack) void buyPack(pack);
      return;
    }
    const paintBtn = t.closest('[data-paint]') as HTMLElement | null;
    if (paintBtn) {
      wallet.setPaint(null);
      opts.use({ id: 'paint-factory', kind: 'paint', name: FACTORY_PAINT.name, blurb: '', coins: 0, permanent: true });
      return say(`🎨 ${FACTORY_PAINT.name} is back on the ML350.`, 'ok');
    }
    const itemBtn = t.closest('[data-item]') as HTMLElement | null;
    if (itemBtn) {
      const item = STORE_ITEMS.find((i) => i.id === itemBtn.dataset.item);
      if (item) useItem(item);
    }
  });
  el.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape') {
      ev.stopPropagation();
      close();
    }
  });

  let isOpen = false;
  function open(): void {
    if (isOpen) return;
    isOpen = true;
    render();
    notice.classList.add('hidden');
    el.classList.remove('hidden');
    opts.onOpen?.();
    ($('.fx-close') as HTMLButtonElement).focus({ preventScroll: true });
  }
  function close(): void {
    if (!isOpen) return;
    isOpen = false;
    el.classList.add('hidden');
    opts.onClose?.();
  }
  function announce(text: string, tone: 'info' | 'warn' | 'ok' = 'info'): void {
    open();
    say(text, tone);
  }
  return { open, close, isOpen: () => isOpen, showReceipt, announce };
}
