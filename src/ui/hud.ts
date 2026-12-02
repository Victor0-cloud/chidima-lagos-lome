import { campaignLabel, formatUsd } from '../core/economy';
import { formatClock, formatDay } from '../core/clock';
import type { GameState, SteerMode } from '../core/types';
import { SCENARIOS } from '../scenarios/catalog';
import { countryById } from '../world/countries';

export interface ChoiceButton {
  id: string;
  label: string;
  hint?: string;
  tone?: 'go' | 'alt' | 'warn';
}

export interface CardModel {
  kicker: string;
  title: string;
  speaker?: string;
  body: string;
  clock?: string;
  cash?: string;
  choices: ChoiceButton[];
}

export interface Hud {
  view: HTMLElement;
  setDriveHidden: (hidden: boolean) => void;
  setStats: (state: GameState, kmh: number, where: string) => void;
  drawMap: (z: number, goal: number, fuelZ: number) => void;
  toast: (speaker: string, text: string) => void;
  showTitle: (opts: { continueSave: boolean }) => void;
  hideTitle: () => void;
  showCard: (card: CardModel) => void;
  hideCard: () => void;
  showCaption: (text: string) => void;
  showSub: (local: string, english: string, who?: 'chidima' | 'uju') => void;
  setPortraits: (faces: { chidima: string; uju: string }) => void;
  hideSub: () => void;
  setCharity: (cancer: number, autism: number, goalCancer: number, goalAutism: number) => void;
  setVitals: (morale: number, stamina: number, fatigue: number, stomach: number) => void;
  onPause: () => void;
  onRestart: () => void;
  burst: () => void;
  showShare: (url: string) => void;
  hideShare: () => void;
  hideCaption: () => void;
  setSteerMode: (mode: SteerMode) => void;
  pads: {
    left: HTMLButtonElement;
    right: HTMLButtonElement;
    gas: HTMLButtonElement;
    brake: HTMLButtonElement;
    wheel: HTMLElement;
    horn: HTMLButtonElement;
    swap: HTMLButtonElement;
  };
  onStart: (mode: SteerMode, fresh: boolean) => void;
  onChoice: (id: string) => void;
  knob: HTMLElement;
}

export function mountHud(root: HTMLElement): Hud {
  root.innerHTML = `
    <div class="stage">
      <div class="view"></div>
      <div class="hud">
        <div class="top">
          <div class="meters">
            <div class="meter slab" id="m-day">DAY 1</div>
            <div class="meter slab" id="m-clock">7:30 AM</div>
            <div class="meter slab" id="m-cash">$1,200</div>
            <div class="meter slab" id="m-fuel">26 L</div>
            <div class="meter slab" id="m-health">100</div>
            <div class="meter slab" id="m-crew">Chidima driving</div>
            <div class="meter slab" id="m-morale">Morale 70</div>
            <div class="meter slab" id="m-stamina">Stamina 80</div>
            <div class="meter slab" id="m-fatigue">Fatigue 100</div>
            <div class="meter slab" id="m-stomach">Stomach 40</div>
            <div class="campaign slab"><span id="m-camp"></span><div class="bar"><span id="m-bar"></span></div></div>
            <div class="charity slab" id="charity">
              <p>SAMPLE · not a real donation</p>
              <label>Cancer <b id="c-cancer">$400</b></label>
              <div class="bar"><span id="b-cancer"></span></div>
              <label>Autism <b id="c-autism">$400</b></label>
              <div class="bar"><span id="b-autism"></span></div>
            </div>
          </div>
          <div class="top-actions">
            <button type="button" class="icon-btn slab" id="btn-swap" aria-label="Swap driver">Swap</button>
            <button type="button" class="icon-btn slab" id="btn-horn" aria-label="Horn">Horn</button>
            <button type="button" class="icon-btn slab" id="btn-dev" aria-label="Open the sponsor mock">Dev</button>
            <button type="button" class="icon-btn slab" id="btn-photo" aria-label="Save a share card on this device">Photo</button>
            <button type="button" class="icon-btn slab" id="btn-pause" aria-label="Pause">Pause</button>
            <button type="button" class="icon-btn slab" id="btn-restart" aria-label="Restart">Restart</button>
          </div>
        </div>
        <div class="speed">
          <div class="speed-read"><span id="m-speed">0</span><small>km/h</small></div>
          <canvas class="minimap" id="minimap" width="86" height="86"></canvas>
          <div class="where slab" id="m-where">Compound gate</div>
        </div>
        <div class="pads-left" id="pads-left">
          <button type="button" class="pad" id="btn-left" aria-label="Steer left">◀</button>
          <button type="button" class="pad" id="btn-right" aria-label="Steer right">▶</button>
          <div class="wheel-pad hidden" id="wheel" aria-label="Steering wheel"><div class="wheel-knob" id="knob"></div></div>
        </div>
        <div class="pads-right">
          <button type="button" class="pedal" id="btn-brake" aria-label="Brake">▼<span>BRAKE</span></button>
          <button type="button" class="pedal" id="btn-gas" aria-label="Gas">▲<span>GAS</span></button>
        </div>
        <div class="toast slab" id="toast"><div class="who" id="toast-who"></div><div id="toast-text"></div></div>
        <div class="caption slab hidden" id="caption"></div>
        <div class="subtitle hidden" id="subtitle"><img id="sub-face" alt="" /><div><b></b><i></i></div></div>
        <div id="confetti" class="confetti"></div>
        <img id="share-view" class="share-view hidden" alt="Share card saved on this device" />
        <form id="dev-panel" class="dev-panel slab hidden">
          <p class="kicker">Sponsor mock · no payment</p>
          <input id="dev-name" name="sponsor" placeholder="Fictional name" maxlength="28" />
          <select id="dev-tier" name="tier">
            <option value="individual">Individual · $100 · small sticker</option>
            <option value="corporate">Corporate · higher tier · bonnet or side</option>
          </select>
          <button type="button" id="dev-pay">Mock pay and stick</button>
          <p id="dev-note">A mock payment sticks the generated wordmark. Nothing is charged.</p>
        </form>
      </div>
      <section class="title-card slab" id="title">
        <p class="kicker">Day 1 · Lagos</p>
        <h1>Chidima</h1>
        <p class="lede">Chidima Anudu drives. Uju rides. Lagos to Seme, the Benin coast, then Hillacondji and Lomé. Wave at a fan stop, or pull over.</p>
        <div class="modes" id="modes">
          <button type="button" class="mode on" data-steer="pedals">Pedals<small>Buttons</small></button>
          <button type="button" class="mode" data-steer="wheel">Wheel<small>Drag</small></button>
          <button type="button" class="mode" data-steer="slide">Slide<small>On the road</small></button>
        </div>
        <button type="button" class="go" id="btn-start">Drive</button>
        <button type="button" class="ghost hidden" id="btn-continue">Continue</button>
        <button type="button" class="ghost" id="btn-journey">The sixteen stops</button>
        <p class="lede" style="margin-top:8px;font-size:12px">Desktop: WASD or arrows. H for the horn. P pauses. The campaign figure is a goal, not money in the glove box.</p>
        <p class="lede" style="margin-top:8px;font-size:12px">Car: Mercedes-Benz ML (W166) 2011-2015 by Merc_TV, CC BY. Badges removed. Design rights need checking before any public release.</p>
      </section>
      <section class="card slab hidden" id="card"></section>
    </div>
  `;

  const stage = root.querySelector('.stage') as HTMLElement;
  const view = root.querySelector('.view') as HTMLElement;
  let steer: SteerMode = 'pedals';
  let onStart: Hud['onStart'] = () => {};
  let onChoice: Hud['onChoice'] = () => {};
  let onPause: Hud['onPause'] = () => {};
  let onRestart: Hud['onRestart'] = () => {};
  let toastTimer = 0;

  const modes = root.querySelectorAll<HTMLButtonElement>('.mode');
  modes.forEach((btn) => {
    btn.addEventListener('click', () => {
      steer = btn.dataset.steer as SteerMode;
      modes.forEach((other) => other.classList.toggle('on', other === btn));
      applySteerVisibility(steer);
    });
  });

  root.querySelector('#btn-pause')!.addEventListener('click', () => onPause());
  root.querySelector('#btn-restart')!.addEventListener('click', () => onRestart());
  root.querySelector('#btn-start')!.addEventListener('click', () => onStart(steer, true));
  root.querySelector('#btn-continue')!.addEventListener('click', () => onStart(steer, false));
  root.querySelector('#btn-journey')!.addEventListener('click', () => {
    const lines = SCENARIOS.map(
      (s) => `<li><b>${s.order}. ${s.title}</b> — ${countryById(s.countryId).name} <span class="tag">${s.confidence}</span></li>`,
    ).join('');
    showCard({
      kicker: 'Lagos to Monrovia',
      title: 'Sixteen stops',
      body: `<ol class="journey-list">${lines}</ol><p>This build drives the first one: the eight windows at Seme.</p>`,
      choices: [{ id: 'close-journey', label: 'Back', tone: 'alt' }],
    });
  });

  function applySteerVisibility(mode: SteerMode): void {
    root.querySelector('#btn-left')!.classList.toggle('hidden', mode !== 'pedals');
    root.querySelector('#btn-right')!.classList.toggle('hidden', mode !== 'pedals');
    root.querySelector('#wheel')!.classList.toggle('hidden', mode !== 'wheel');
  }

  function showCard(card: CardModel): void {
    const el = root.querySelector('#card') as HTMLElement;
    const choices = card.choices
      .map((choice) => {
        const tone = choice.tone === 'warn' ? 'warn' : choice.tone === 'alt' ? 'alt' : '';
        const hint = choice.hint ? `<small style="display:block;font-weight:700;opacity:.7">${choice.hint}</small>` : '';
        return `<button type="button" class="choice ${tone}" data-choice="${choice.id}">${choice.label}${hint}</button>`;
      })
      .join('');
    const meta =
      card.clock || card.cash
        ? `<div class="clock-line"><span>${card.clock ?? ''}</span><span>${card.cash ?? ''}</span></div>`
        : '';
    el.innerHTML = `
      <p class="kicker">${card.kicker}</p>
      <h2>${card.title}</h2>
      ${card.speaker ? `<p class="speaker">${card.speaker}</p>` : ''}
      ${meta}
      <div class="lede">${card.body}</div>
      ${choices}
    `;
    el.classList.remove('hidden');
    el.querySelectorAll<HTMLButtonElement>('[data-choice]').forEach((btn) => {
      btn.addEventListener('click', () => onChoice(btn.dataset.choice || ''));
    });
  }

  let faces: { chidima: string; uju: string } = { chidima: '', uju: '' };

  const api: Hud = {
    view,
    setDriveHidden: (hidden) => {
      stage.classList.toggle('shot', hidden);
    },
    setStats: (state, kmh, where) => {
      root.querySelector('#m-day')!.textContent = formatDay(state.day);
      root.querySelector('#m-clock')!.textContent = formatClock(state.minutes);
      root.querySelector('#m-cash')!.textContent = formatUsd(state.cash);
      root.querySelector('#m-fuel')!.textContent = `${state.fuel.toFixed(0)} L`;
      const health = root.querySelector('#m-health')!;
      health.textContent = `Health ${Math.round(state.health)}`;
      const crew = state.crew;
      const driving = crew?.driverId === 'uju' ? 'Uju' : 'Chidima';
      const chidimaFatigue = Math.round(crew?.chidima.fatigue ?? 100);
      const ujuFatigue = Math.round(crew?.uju.fatigue ?? 100);
      root.querySelector('#m-crew')!.textContent = `${driving} driving · ${chidimaFatigue}/${ujuFatigue}`;
      root.querySelector('#m-camp')!.textContent = campaignLabel(state.campaign);
      const pct = Math.min(100, (state.campaign / 1_000_000) * 100);
      (root.querySelector('#m-bar') as HTMLElement).style.width = `${Math.max(0.7, pct)}%`;
      root.querySelector('#m-speed')!.textContent = String(Math.round(kmh));
      root.querySelector('#m-where')!.textContent = where;
    },
    setVitals: (morale, stamina, fatigue, stomach) => {
      root.querySelector('#m-morale')!.textContent = `Morale ${Math.round(morale)}`;
      root.querySelector('#m-stamina')!.textContent = `Stamina ${Math.round(stamina)}`;
      root.querySelector('#m-fatigue')!.textContent = `Fatigue ${Math.round(fatigue)}`;
      root.querySelector('#m-stomach')!.textContent = `Stomach ${Math.round(stomach)}`;
    },
    drawMap: (z, goal, fuelZ) => {
      const canvas = root.querySelector('#minimap') as HTMLCanvasElement;
      const g = canvas.getContext('2d');
      if (!g) return;
      g.clearRect(0, 0, 86, 86);
      g.fillStyle = '#d5dfb8';
      g.fillRect(0, 0, 86, 86);
      g.strokeStyle = '#3c4148';
      g.lineWidth = 6;
      g.beginPath();
      g.moveTo(43, 8);
      g.lineTo(43, 78);
      g.stroke();
      const mark = (zz: number, color: string) => {
        const t = 1 - Math.min(1, Math.max(0, zz / goal));
        g.fillStyle = color;
        g.fillRect(36, 8 + t * 70, 14, 4);
      };
      mark(fuelZ, '#16a34a');
      mark(goal, '#b91c1c');
      const carT = 1 - Math.min(1, Math.max(0, z / goal));
      g.fillStyle = '#ff4d12';
      g.beginPath();
      g.arc(43, 8 + carT * 70, 5, 0, Math.PI * 2);
      g.fill();
    },
    toast: (speaker, text) => {
      const el = root.querySelector('#toast') as HTMLElement;
      root.querySelector('#toast-who')!.textContent = speaker;
      root.querySelector('#toast-text')!.textContent = text;
      el.classList.add('show');
      window.clearTimeout(toastTimer);
      toastTimer = window.setTimeout(() => el.classList.remove('show'), 4200);
    },
    showTitle: ({ continueSave }) => {
      root.querySelector('#title')!.classList.remove('hidden');
      root.querySelector('#btn-continue')!.classList.toggle('hidden', !continueSave);
    },
    hideTitle: () => root.querySelector('#title')!.classList.add('hidden'),
    showCard,
    hideCard: () => root.querySelector('#card')!.classList.add('hidden'),
    showCaption: (text) => {
      const el = root.querySelector('#caption') as HTMLElement;
      el.textContent = text;
      el.classList.remove('hidden');
    },
    hideCaption: () => root.querySelector('#caption')!.classList.add('hidden'),
    showSub: (local, english, who) => {
      const el = root.querySelector('#subtitle') as HTMLElement;
      const face = root.querySelector('#sub-face') as HTMLImageElement;
      const text = el.querySelector('div') as HTMLElement;
      text.innerHTML = `<b>${local}</b><i>${english}</i>`;
      if (who && faces[who]) {
        face.src = faces[who];
        face.classList.remove('hidden');
      } else face.classList.add('hidden');
      el.classList.remove('hidden');
    },
    setPortraits: (next) => {
      faces = next;
    },
    hideSub: () => root.querySelector('#subtitle')!.classList.add('hidden'),
    setCharity: (cancer, autism, goalCancer, goalAutism) => {
      root.querySelector('#c-cancer')!.textContent = `$${cancer} SAMPLE`;
      root.querySelector('#c-autism')!.textContent = `$${autism} SAMPLE`;
      (root.querySelector('#b-cancer') as HTMLElement).style.width = `${Math.min(100, (cancer / goalCancer) * 100)}%`;
      (root.querySelector('#b-autism') as HTMLElement).style.width = `${Math.min(100, (autism / goalAutism) * 100)}%`;
    },
    burst: () => {
      const box = root.querySelector('#confetti') as HTMLElement;
      box.innerHTML = '';
      for (let i = 0; i < 28; i++) {
        const bit = document.createElement('i');
        bit.style.left = `${(i * 37) % 100}%`;
        bit.style.background = i % 2 ? '#f472b6' : '#f5d90a';
        bit.style.animationDelay = `${(i % 6) * 0.05}s`;
        box.appendChild(bit);
      }
      box.classList.add('on');
      window.setTimeout(() => box.classList.remove('on'), 6400);
    },
    showShare: (url) => {
      const img = root.querySelector('#share-view') as HTMLImageElement;
      img.src = url;
      img.classList.remove('hidden');
    },
    hideShare: () => root.querySelector('#share-view')!.classList.add('hidden'),
    setSteerMode: (mode) => {
      steer = mode;
      modes.forEach((btn) => btn.classList.toggle('on', btn.dataset.steer === mode));
      applySteerVisibility(mode);
    },
    pads: {
      left: root.querySelector('#btn-left') as HTMLButtonElement,
      right: root.querySelector('#btn-right') as HTMLButtonElement,
      gas: root.querySelector('#btn-gas') as HTMLButtonElement,
      brake: root.querySelector('#btn-brake') as HTMLButtonElement,
      wheel: root.querySelector('#wheel') as HTMLElement,
      horn: root.querySelector('#btn-horn') as HTMLButtonElement,
      swap: root.querySelector('#btn-swap') as HTMLButtonElement,
    },
    set onStart(fn) {
      onStart = fn;
    },
    get onStart() {
      return onStart;
    },
    set onChoice(fn) {
      onChoice = fn;
    },
    get onChoice() {
      return onChoice;
    },
    set onPause(fn) {
      onPause = fn;
    },
    get onPause() {
      return onPause;
    },
    set onRestart(fn) {
      onRestart = fn;
    },
    get onRestart() {
      return onRestart;
    },
    knob: root.querySelector('#knob') as HTMLElement,
  };
  return api;
}
