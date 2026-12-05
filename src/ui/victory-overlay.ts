import { shutterSound, ujuJoyScream, victoryFanfareSound } from '../audio/horn';
import { isVoiceMuted } from '../audio/voice';
import type { VictoryReelSlide } from '../victory/victory-sequence';

export type VictoryStage = 'reel' | 'arrival' | 'celebration' | 'collage' | 'group-photo';

export interface VictoryOverlayOptions {
  slides: VictoryReelSlide[];
  collageSlides?: VictoryReelSlide[];
  arrivalUrl: string;
  celebrationUrl: string;
  groupPhotoUrl: string;
  statsSummary: string;
  onOpenAlbum: () => void;
  onShareCard: () => void;
  onReplay: () => void;
}

export interface VictoryOverlay {
  start: (opts: VictoryOverlayOptions) => void;
  hide: () => void;
  getStage: () => VictoryStage | null;
}

export function mountVictoryOverlay(container: HTMLElement): VictoryOverlay {
  const wrap = document.createElement('div');
  wrap.id = 'victory-overlay';
  wrap.className = 'victory-overlay hidden';
  wrap.setAttribute('role', 'dialog');
  wrap.setAttribute('aria-modal', 'true');
  wrap.setAttribute('aria-label', 'Lagos to Dakar Victory Movie');
  wrap.innerHTML = `
    <div class="vc-flash" id="vc-flash"></div>
    <div class="vc-confetti-layer" id="vc-confetti" aria-hidden="true"></div>
    <div class="vc-card slab">
      <div class="vc-head">
        <span class="vc-kicker" id="vc-kicker">🎬 SCENE 1 · THE JOURNEY REMEMBERED</span>
        <div class="vc-head-actions">
          <button type="button" id="vc-skip" class="pill-btn amber">Skip ⏭</button>
        </div>
      </div>
      <h2 class="vc-title" id="vc-title">From Lagos to Dakar — Memories Along the Road</h2>
      <div class="vc-frame" id="vc-frame">
        <img id="vc-img" class="vc-img" alt="Lagos to Dakar Victory Movie" />
        <div class="vc-collage hidden" id="vc-collage"></div>
        <div class="vc-badge hidden" id="vc-badge">📸 Saved to Journey Memories</div>
        <div class="vc-dots hidden" id="vc-dots"></div>
      </div>
      <p class="vc-caption" id="vc-caption"></p>
      <p class="vc-stats hidden" id="vc-stats"></p>
      <div class="vc-footer" id="vc-footer">
        <button type="button" id="vc-next-stage" class="pill-btn auto-on">Scene 2: Final Arrival ▶</button>
      </div>
      <div class="vc-final-actions hidden" id="vc-final-actions">
        <button type="button" id="vc-album" class="pill-btn amber">🏆 Open Journey Memories</button>
        <button type="button" id="vc-share" class="pill-btn cream">🖼️ View Share Card</button>
        <button type="button" id="vc-replay" class="pill-btn auto-on">🚙 Drive Lagos to Dakar Again</button>
      </div>
    </div>
  `;
  container.appendChild(wrap);

  const kickerEl = wrap.querySelector('#vc-kicker') as HTMLElement;
  const titleEl = wrap.querySelector('#vc-title') as HTMLElement;
  const imgEl = wrap.querySelector('#vc-img') as HTMLImageElement;
  const collageEl = wrap.querySelector('#vc-collage') as HTMLElement;
  const captionEl = wrap.querySelector('#vc-caption') as HTMLElement;
  const statsEl = wrap.querySelector('#vc-stats') as HTMLElement;
  const badgeEl = wrap.querySelector('#vc-badge') as HTMLElement;
  const dotsEl = wrap.querySelector('#vc-dots') as HTMLElement;
  const footerEl = wrap.querySelector('#vc-footer') as HTMLElement;
  const finalActionsEl = wrap.querySelector('#vc-final-actions') as HTMLElement;
  const confettiEl = wrap.querySelector('#vc-confetti') as HTMLElement;
  const flashEl = wrap.querySelector('#vc-flash') as HTMLElement;
  const skipBtn = wrap.querySelector('#vc-skip') as HTMLButtonElement;
  const nextBtn = wrap.querySelector('#vc-next-stage') as HTMLButtonElement;
  const albumBtn = wrap.querySelector('#vc-album') as HTMLButtonElement;
  const shareBtn = wrap.querySelector('#vc-share') as HTMLButtonElement;
  const replayBtn = wrap.querySelector('#vc-replay') as HTMLButtonElement;

  let timer: number | undefined;
  let activeOpts: VictoryOverlayOptions | null = null;
  let stage: VictoryStage | null = null;
  let slideIdx = 0;

  function clearStepTimer(): void {
    if (timer !== undefined) {
      window.clearTimeout(timer);
      timer = undefined;
    }
  }

  function spawnConfetti(active: boolean): void {
    confettiEl.innerHTML = '';
    if (!active) return;
    const colors = ['#f97316', '#facc15', '#22c55e', '#38bdf8', '#a855f7', '#ffffff'];
    for (let i = 0; i < 36; i++) {
      const piece = document.createElement('i');
      piece.className = 'vc-confetto';
      piece.style.left = `${(i * 17 + 7) % 100}%`;
      piece.style.background = colors[i % colors.length];
      piece.style.animationDelay = `${((i * 0.13) % 1.4).toFixed(2)}s`;
      piece.style.animationDuration = `${(2.1 + (i % 5) * 0.35).toFixed(2)}s`;
      confettiEl.appendChild(piece);
    }
  }

  function showSlide(index: number): void {
    if (!activeOpts) return;
    clearStepTimer();
    const slides = activeOpts.slides;
    if (index >= slides.length) {
      enterArrival();
      return;
    }
    stage = 'reel';
    slideIdx = index;
    const slide = slides[index];
    wrap.dataset.stage = 'reel';
    kickerEl.textContent = `🎬 SCENE 1 · THE JOURNEY REMEMBERED (${index + 1}/${slides.length})`;
    titleEl.textContent = slide.meta;
    collageEl.classList.add('hidden');
    imgEl.classList.remove('hidden');
    imgEl.className = 'vc-img vc-kenburns';
    imgEl.src = slide.url;
    captionEl.textContent = slide.caption;
    statsEl.classList.add('hidden');
    badgeEl.classList.add('hidden');
    footerEl.classList.remove('hidden');
    finalActionsEl.classList.add('hidden');
    skipBtn.classList.remove('hidden');
    nextBtn.textContent = index + 1 < slides.length ? 'Next Memory ▶' : 'Scene 2: Final Arrival ▶';

    dotsEl.classList.remove('hidden');
    dotsEl.innerHTML = slides
      .map((_, i) => `<i class="vc-dot${i === index ? ' active' : ''}"></i>`)
      .join('');

    timer = window.setTimeout(() => showSlide(index + 1), 2200);
  }

  function enterArrival(): void {
    if (!activeOpts) return;
    clearStepTimer();
    stage = 'arrival';
    wrap.dataset.stage = 'arrival';
    kickerEl.textContent = '🚗 SCENE 2 · THE FINAL ARRIVAL · DAKAR';
    titleEl.textContent = 'Ijeoma Arrives on the Atlantic Corniche!';
    collageEl.classList.add('hidden');
    imgEl.classList.remove('hidden');
    imgEl.className = 'vc-img vc-kenburns-arrival';
    imgEl.src = activeOpts.arrivalUrl;
    captionEl.textContent =
      'Cheering crowds line the palms as Chidima and Uju roll into Dakar in their orange Mercedes ML 350!';
    dotsEl.classList.add('hidden');
    badgeEl.classList.add('hidden');
    statsEl.classList.add('hidden');
    footerEl.classList.remove('hidden');
    finalActionsEl.classList.add('hidden');
    skipBtn.classList.remove('hidden');
    nextBtn.textContent = 'Scene 3: Champion Victory ▶';

    spawnConfetti(true);
    victoryFanfareSound();

    timer = window.setTimeout(() => enterCelebration(), 4000);
  }

  function enterCelebration(): void {
    if (!activeOpts) return;
    clearStepTimer();
    stage = 'celebration';
    wrap.dataset.stage = 'celebration';
    kickerEl.textContent = '🏆 SCENE 3 · THE VICTORY · ATLANTIC CORNICHE';
    titleEl.textContent = 'Chidima Champion Celebration!';
    collageEl.classList.add('hidden');
    imgEl.classList.remove('hidden');
    imgEl.className = 'vc-img vc-kenburns-hero';
    imgEl.src = activeOpts.celebrationUrl;
    captionEl.textContent =
      'Supporters hoist Chidima shoulder-high like a champion while Uju laughs & celebrates beside Ijeoma!';
    dotsEl.classList.add('hidden');
    badgeEl.classList.add('hidden');
    statsEl.classList.add('hidden');
    footerEl.classList.remove('hidden');
    finalActionsEl.classList.add('hidden');
    skipBtn.classList.remove('hidden');
    nextBtn.textContent = 'Scene 4: Memory Scrapbook ▶';

    spawnConfetti(true);
    if (!isVoiceMuted()) ujuJoyScream();

    timer = window.setTimeout(() => enterCollage(), 4400);
  }

  function enterCollage(): void {
    if (!activeOpts) return;
    clearStepTimer();
    stage = 'collage';
    wrap.dataset.stage = 'collage';
    kickerEl.textContent = '📒 SCENE 4 · THE FINAL SELFIES';
    titleEl.textContent = 'Every Country Gave Us a Memory';
    imgEl.classList.add('hidden');
    collageEl.classList.remove('hidden');
    const pics = (activeOpts.collageSlides && activeOpts.collageSlides.length > 0
      ? activeOpts.collageSlides
      : activeOpts.slides
    ).slice(0, 6);
    collageEl.innerHTML = pics
      .map(
        (p, i) => `
      <figure class="vc-polaroid" style="animation-delay:${(i * 0.11).toFixed(2)}s">
        <img src="${p.url}" alt="${p.meta}" />
        <figcaption>${p.meta}</figcaption>
      </figure>`,
      )
      .join('');
    captionEl.textContent =
      'From Lagos highways to Jamestown Fortress, Bassam surf, and Sahel milestones — every frame saved.';
    dotsEl.classList.add('hidden');
    badgeEl.classList.add('hidden');
    statsEl.classList.add('hidden');
    footerEl.classList.remove('hidden');
    finalActionsEl.classList.add('hidden');
    skipBtn.classList.remove('hidden');
    nextBtn.textContent = 'Scene 5: Snap Keepsake Group Photo 📸';

    timer = window.setTimeout(() => enterGroupPhoto(), 4200);
  }

  function enterGroupPhoto(): void {
    if (!activeOpts) return;
    clearStepTimer();
    stage = 'group-photo';
    wrap.dataset.stage = 'group-photo';

    shutterSound();
    flashEl.classList.remove('active');
    void flashEl.offsetWidth;
    flashEl.classList.add('active');

    kickerEl.textContent = '🎉 SCENE 5 · OFFICIAL DAKAR KEEPSAKE';
    titleEl.textContent = 'From Lagos to Dakar — What an incredible journey!';
    collageEl.classList.add('hidden');
    imgEl.classList.remove('hidden');
    imgEl.className = 'vc-img vc-photo-settle';
    imgEl.src = activeOpts.groupPhotoUrl;
    captionEl.textContent =
      'Every road told a story. Every country gave us a memory. Every challenge brought us closer. Congratulations, Chidima and Uju!';
    statsEl.textContent = activeOpts.statsSummary;
    statsEl.classList.remove('hidden');
    badgeEl.classList.remove('hidden');
    dotsEl.classList.add('hidden');
    footerEl.classList.add('hidden');
    finalActionsEl.classList.remove('hidden');
    skipBtn.classList.add('hidden');
    spawnConfetti(true);
  }

  skipBtn.addEventListener('click', () => {
    if (stage && stage !== 'group-photo') enterGroupPhoto();
  });

  nextBtn.addEventListener('click', () => {
    if (stage === 'reel') {
      if (activeOpts && slideIdx + 1 < activeOpts.slides.length) showSlide(slideIdx + 1);
      else enterArrival();
    } else if (stage === 'arrival') {
      enterCelebration();
    } else if (stage === 'celebration') {
      enterCollage();
    } else if (stage === 'collage') {
      enterGroupPhoto();
    }
  });

  albumBtn.addEventListener('click', () => activeOpts?.onOpenAlbum());
  shareBtn.addEventListener('click', () => activeOpts?.onShareCard());
  replayBtn.addEventListener('click', () => activeOpts?.onReplay());

  return {
    start: (opts) => {
      activeOpts = opts;
      wrap.classList.remove('hidden');
      spawnConfetti(false);
      if (opts.slides.length > 0) showSlide(0);
      else enterArrival();
    },
    hide: () => {
      clearStepTimer();
      stage = null;
      activeOpts = null;
      spawnConfetti(false);
      wrap.classList.add('hidden');
    },
    getStage: () => stage,
  };
}
