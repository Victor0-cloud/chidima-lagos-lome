import { isSfxMuted, sfxDestination, sharedAudioContext } from '../audio/horn';
import {
  playAutoRpsRound,
  playRpsRound,
  startRpsMatch,
  type RpsFormat,
  type RpsMatchState,
  type RpsMove,
} from '../festival/monrovia-festival';

type CharacterId = RpsMatchState['activeFighter'];

export interface AutoRpsArenaOptions {
  initialMatch: RpsMatchState;
  fighterLabel: string;
  onMatchUpdate: (match: RpsMatchState) => void;
  onMatchComplete: (match: RpsMatchState) => void;
  onSwapFighter: (nextFighter: CharacterId) => RpsMatchState;
  onTakePhoto?: () => void;
  onClose: () => void;
}

/**
 * Crisp custom SVG hand illustrations for Rock (closed fist), Paper (open 5-finger hand),
 * and Scissors (index + middle fingers extended).
 */
export function renderHandSvg(move: RpsMove): string {
  if (move === 'rock') {
    return `<svg viewBox="0 0 120 120" class="rps-hand-svg" aria-label="Rock closed fist">
      <g fill="#f59e0b" stroke="#14233b" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
        <rect x="26" y="42" width="68" height="54" rx="22" fill="#f6b36b"/>
        <rect x="26" y="28" width="17" height="32" rx="8" fill="#f6b36b"/>
        <rect x="43" y="24" width="17" height="34" rx="8" fill="#f6b36b"/>
        <rect x="60" y="26" width="17" height="32" rx="8" fill="#f6b36b"/>
        <rect x="77" y="32" width="16" height="28" rx="8" fill="#f6b36b"/>
        <path d="M26 62 C36 52, 62 52, 68 64 C62 72, 40 72, 26 68 Z" fill="#e89a50"/>
      </g>
    </svg>`;
  }
  if (move === 'paper') {
    return `<svg viewBox="0 0 120 120" class="rps-hand-svg" aria-label="Paper open hand">
      <g stroke="#14233b" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
        <rect x="30" y="50" width="58" height="52" rx="18" fill="#f6b36b"/>
        <rect x="29" y="18" width="13" height="40" rx="6.5" fill="#f6b36b"/>
        <rect x="44" y="10" width="13" height="46" rx="6.5" fill="#f6b36b"/>
        <rect x="59" y="13" width="13" height="44" rx="6.5" fill="#f6b36b"/>
        <rect x="74" y="23" width="12" height="36" rx="6" fill="#f6b36b"/>
        <path d="M29 70 L14 55 C10 50, 17 42, 23 47 L34 60 Z" fill="#f6b36b"/>
      </g>
    </svg>`;
  }
  return `<svg viewBox="0 0 120 120" class="rps-hand-svg" aria-label="Scissors V-sign hand">
    <g stroke="#14233b" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
      <rect x="30" y="50" width="58" height="50" rx="20" fill="#f6b36b"/>
      <rect x="33" y="12" width="14" height="48" rx="7" transform="rotate(-14 40 36)" fill="#f6b36b"/>
      <rect x="56" y="12" width="14" height="48" rx="7" transform="rotate(14 63 36)" fill="#f6b36b"/>
      <rect x="64" y="45" width="14" height="22" rx="7" fill="#e89a50"/>
      <rect x="77" y="49" width="12" height="20" rx="6" fill="#e89a50"/>
      <path d="M28 66 C38 56, 56 58, 59 69 C52 75, 36 75, 28 71 Z" fill="#e89a50"/>
    </g>
  </svg>`;
}

function playRpsTone(freq: number, durationSec: number, type: OscillatorType = 'triangle', gainPeak = 0.14): void {
  if (isSfxMuted()) return;
  try {
    const ctx = sharedAudioContext();
    if (!ctx) return;
    const dest = sfxDestination(ctx);
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  } catch {
    // AudioContext may be suspended or unavailable in headless tests
  }
}

export class AutoRpsArena {
  private opts: AutoRpsArenaOptions;
  private match: RpsMatchState;
  private fighterLabel: string;
  private overlay: HTMLDivElement;

  private roundRunning = false;
  private autoPlayActive = false;
  private disposed = false;
  private timers: number[] = [];

  private leftHandEl!: HTMLDivElement;
  private rightHandEl!: HTMLDivElement;
  private bannerEl!: HTMLDivElement;
  private scoreEl!: HTMLDivElement;
  private roundBadgeEl!: HTMLSpanElement;
  private reactionEl!: HTMLParagraphElement;
  private playBtn!: HTMLButtonElement;
  private stopBtn!: HTMLButtonElement;

  constructor(opts: AutoRpsArenaOptions) {
    this.opts = opts;
    this.match = opts.initialMatch;
    this.fighterLabel = opts.fighterLabel;
    this.overlay = this.buildDom();
    document.body.appendChild(this.overlay);
    this.bindEvents();
    this.renderState('idle');
  }

  private buildDom(): HTMLDivElement {
    const el = document.createElement('div');
    el.id = 'auto-rps-overlay';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-label', 'Automatic Rock Paper Scissors Arena');
    el.innerHTML = `
      <div class="rps-card">
        <div class="rps-head">
          <div>
            <div class="rps-kicker">MONROVIA RV CAMP ARENA</div>
            <h2 class="rps-title">✊✋✌️ Auto Rock Paper Scissors</h2>
          </div>
          <button type="button" id="rps-arena-close" class="rps-close-btn" aria-label="Close Arena">✕ Back</button>
        </div>

        <div class="rps-mode-row" role="group" aria-label="Game format">
          <button type="button" class="rps-fmt" data-fmt="single">Single Round</button>
          <button type="button" class="rps-fmt on" data-fmt="bo3">Best of 3</button>
          <button type="button" class="rps-fmt" data-fmt="bo5">Best of 5</button>
          <button type="button" class="rps-fmt auto" data-fmt="auto">🤖 Auto Play</button>
        </div>

        <div class="rps-scoreboard">
          <div id="rps-score-text" class="rps-score-text"></div>
          <span id="rps-round-badge" class="rps-round-badge">Round 1</span>
        </div>

        <div class="rps-stage">
          <div class="rps-corner">
            <div id="rps-left-name" class="rps-player-tag">${this.fighterLabel}</div>
            <div id="rps-hand-left" class="rps-hand left">${renderHandSvg('rock')}</div>
            <div id="rps-left-move" class="rps-move-lbl">Ready</div>
          </div>

          <div id="rps-center-banner" class="rps-banner">READY</div>

          <div class="rps-corner">
            <div id="rps-right-name" class="rps-player-tag">${this.match.opponentName}</div>
            <div id="rps-hand-right" class="rps-hand right">${renderHandSvg('rock')}</div>
            <div id="rps-right-move" class="rps-move-lbl">Ready</div>
          </div>
        </div>

        <p id="rps-reaction" class="rps-reaction"></p>

        <div class="rps-controls">
          <button type="button" id="rps-btn-play" class="rps-btn primary">▶ Play Auto Round</button>
          <button type="button" id="rps-btn-stop" class="rps-btn warn hidden">⏹️ Stop Auto Play</button>
          <button type="button" id="rps-btn-swap" class="rps-btn ghost">🔄 Switch Fighter</button>
          ${this.opts.onTakePhoto ? '<button type="button" id="rps-btn-photo" class="rps-btn amber">📸 Photo</button>' : ''}
        </div>

        <div class="rps-manual-row" aria-label="Optional manual throw">
          <span class="rps-manual-lbl">Or pick manually:</span>
          <button type="button" class="rps-pick" data-move="rock">✊ Rock</button>
          <button type="button" class="rps-pick" data-move="paper">✋ Paper</button>
          <button type="button" class="rps-pick" data-move="scissors">✌️ Scissors</button>
        </div>
      </div>
    `;

    this.leftHandEl = el.querySelector('#rps-hand-left')!;
    this.rightHandEl = el.querySelector('#rps-hand-right')!;
    this.bannerEl = el.querySelector('#rps-center-banner')!;
    this.scoreEl = el.querySelector('#rps-score-text')!;
    this.roundBadgeEl = el.querySelector('#rps-round-badge')!;
    this.reactionEl = el.querySelector('#rps-reaction')!;
    this.playBtn = el.querySelector('#rps-btn-play')!;
    this.stopBtn = el.querySelector('#rps-btn-stop')!;

    return el;
  }

  private clearTimers(): void {
    for (const t of this.timers) window.clearTimeout(t);
    this.timers = [];
  }

  private schedule(ms: number, fn: () => void): void {
    const id = window.setTimeout(() => {
      if (!this.disposed) fn();
    }, ms);
    this.timers.push(id);
  }

  private setFormat(fmt: RpsFormat): void {
    this.stopAutoPlay();
    this.match = startRpsMatch(this.match.mode, this.match.activeFighter, this.match.opponentName, fmt);
    this.opts.onMatchUpdate(this.match);

    this.overlay.querySelectorAll<HTMLButtonElement>('[data-fmt]').forEach((b) => {
      b.classList.toggle('on', b.dataset.fmt === fmt);
    });

    if (fmt === 'auto') {
      this.startAutoPlay();
    } else {
      this.renderState('idle');
    }
  }

  public startAutoPlay(): void {
    if (this.disposed) return;
    this.autoPlayActive = true;
    this.stopBtn.classList.remove('hidden');
    if (!this.roundRunning) {
      this.runAnimatedRound();
    }
  }

  public stopAutoPlay(): void {
    this.autoPlayActive = false;
    this.roundRunning = false;
    this.clearTimers();
    this.stopBtn.classList.add('hidden');
    this.leftHandEl.classList.remove('pumping', 'win', 'lose', 'draw');
    this.rightHandEl.classList.remove('pumping', 'win', 'lose', 'draw');
    this.renderState('idle');
  }

  private runAnimatedRound(manualPlayerMove?: RpsMove): void {
    if (this.roundRunning || this.disposed) return;
    if (this.match.winner) {
      this.match = startRpsMatch(
        this.match.mode,
        this.match.activeFighter,
        this.match.opponentName,
        this.match.format ?? 'bo3',
      );
      this.opts.onMatchUpdate(this.match);
    }

    this.roundRunning = true;
    this.playBtn.disabled = true;

    this.leftHandEl.innerHTML = renderHandSvg('rock');
    this.rightHandEl.innerHTML = renderHandSvg('rock');
    this.leftHandEl.className = 'rps-hand left pumping';
    this.rightHandEl.className = 'rps-hand right pumping';
    this.overlay.querySelector('#rps-left-move')!.textContent = '...';
    this.overlay.querySelector('#rps-right-move')!.textContent = '...';

    // Synchronized countdown: Rock -> Paper -> Scissors -> Simultaneous Reveal
    this.bannerEl.className = 'rps-banner counting';
    this.bannerEl.textContent = 'ROCK!';
    playRpsTone(330, 0.09);

    this.schedule(340, () => {
      this.bannerEl.textContent = 'PAPER!';
      playRpsTone(392, 0.09);
    });

    this.schedule(680, () => {
      this.bannerEl.textContent = 'SCISSORS!';
      playRpsTone(440, 0.09);
    });

    this.schedule(1040, () => {
      this.leftHandEl.classList.remove('pumping');
      this.rightHandEl.classList.remove('pumping');

      this.match = manualPlayerMove
        ? playRpsRound(this.match, manualPlayerMove)
        : playAutoRpsRound(this.match);

      this.roundRunning = false;
      this.playBtn.disabled = false;

      // Simultaneous reveal of both gestures
      const lMove = this.match.lastPlayerMove ?? 'rock';
      const rMove = this.match.lastOpponentMove ?? 'rock';
      this.leftHandEl.innerHTML = renderHandSvg(lMove);
      this.rightHandEl.innerHTML = renderHandSvg(rMove);
      this.overlay.querySelector('#rps-left-move')!.textContent = lMove.toUpperCase();
      this.overlay.querySelector('#rps-right-move')!.textContent = rMove.toUpperCase();

      const outcome = this.match.lastOutcome;
      if (outcome === 'win') {
        this.leftHandEl.classList.add('win');
        this.rightHandEl.classList.add('lose');
        playRpsTone(587, 0.14, 'triangle', 0.16);
        this.schedule(110, () => playRpsTone(784, 0.22, 'triangle', 0.16));
      } else if (outcome === 'lose') {
        this.leftHandEl.classList.add('lose');
        this.rightHandEl.classList.add('win');
        playRpsTone(262, 0.16, 'sawtooth', 0.09);
        this.schedule(120, () => playRpsTone(220, 0.22, 'sawtooth', 0.09));
      } else {
        this.leftHandEl.classList.add('draw');
        this.rightHandEl.classList.add('draw');
        playRpsTone(440, 0.15, 'sine', 0.12);
      }

      this.opts.onMatchUpdate(this.match);
      if (this.match.winner && !this.match.rewardGranted) {
        this.match.rewardGranted = true;
        this.opts.onMatchComplete(this.match);
      }

      this.renderState('revealed');

      // Continue automatically in Auto Play mode until stopped
      if (this.autoPlayActive && !this.disposed) {
        this.schedule(1250, () => {
          if (this.autoPlayActive && !this.roundRunning) {
            this.runAnimatedRound();
          }
        });
      }
    });
  }

  private renderState(phase: 'idle' | 'revealed'): void {
    const draws = this.match.draws ?? 0;
    this.scoreEl.innerHTML = `<b>${this.fighterLabel}</b> ${this.match.playerScore} — ${this.match.opponentScore} <b>${this.match.opponentName}</b> <small>(Draws: ${draws})</small>`;
    const fmt = this.match.format ?? 'bo3';
    const fmtLabel = fmt === 'single' ? 'Single' : fmt === 'bo5' ? 'Best of 5' : fmt === 'auto' ? 'Auto Play' : 'Best of 3';
    this.roundBadgeEl.textContent = `Round ${this.match.round} · ${fmtLabel}`;
    this.reactionEl.textContent = this.match.lastReaction;

    if (phase === 'revealed') {
      if (this.match.lastOutcome === 'win') {
        this.bannerEl.className = 'rps-banner win';
        this.bannerEl.textContent = this.match.winner === 'player' ? '🏆 MATCH WIN!' : 'WIN!';
      } else if (this.match.lastOutcome === 'lose') {
        this.bannerEl.className = 'rps-banner lose';
        this.bannerEl.textContent = this.match.winner === 'opponent' ? 'MATCH LOST' : 'LOSE';
      } else {
        this.bannerEl.className = 'rps-banner draw';
        this.bannerEl.textContent = 'DRAW!';
      }
    } else {
      this.bannerEl.className = 'rps-banner';
      this.bannerEl.textContent = this.autoPlayActive ? 'AUTO' : 'READY';
    }

    if (this.match.winner) {
      this.playBtn.textContent = '🔁 Rematch';
    } else if (fmt === 'auto') {
      this.playBtn.textContent = this.autoPlayActive ? '⏳ Auto Running...' : '🤖 Start Auto Play';
    } else {
      this.playBtn.textContent = '▶ Play Auto Round';
    }
  }

  private bindEvents(): void {
    this.overlay.querySelector('#rps-arena-close')?.addEventListener('click', () => this.close());
    this.playBtn.addEventListener('click', () => {
      if ((this.match.format ?? 'bo3') === 'auto') {
        this.startAutoPlay();
      } else {
        this.runAnimatedRound();
      }
    });
    this.stopBtn.addEventListener('click', () => this.stopAutoPlay());

    this.overlay.querySelectorAll<HTMLButtonElement>('[data-fmt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const fmt = (btn.dataset.fmt as RpsFormat) || 'bo3';
        this.setFormat(fmt);
      });
    });

    this.overlay.querySelectorAll<HTMLButtonElement>('[data-move]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (this.autoPlayActive) this.stopAutoPlay();
        const move = btn.dataset.move as RpsMove;
        this.runAnimatedRound(move);
      });
    });

    this.overlay.querySelector('#rps-btn-swap')?.addEventListener('click', () => {
      this.stopAutoPlay();
      const next: CharacterId = this.match.activeFighter === 'chidima' ? 'uju' : 'chidima';
      this.match = this.opts.onSwapFighter(next);
      this.fighterLabel = next === 'uju' ? 'Uju' : 'Chidima Anudu';
      this.overlay.querySelector('#rps-left-name')!.textContent = this.fighterLabel;
      this.overlay.querySelector('#rps-right-name')!.textContent = this.match.opponentName;
      this.renderState('idle');
    });

    this.overlay.querySelector('#rps-btn-photo')?.addEventListener('click', () => {
      this.close();
      this.opts.onTakePhoto?.();
    });
  }

  public close(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.clearTimers();
    this.overlay.remove();
    this.opts.onClose();
  }
}
