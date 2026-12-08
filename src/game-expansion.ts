import { COTE_BEACH_TRACKS, currentBeachTrackId } from './audio/music';
import { formatClock, formatDay } from './core/clock';
import { formatUsd, freshInventory } from './core/economy';
import type { CountryId, GameState } from './core/types';
import {
  FESTIVAL_ACHIEVEMENTS,
  FESTIVAL_POINTS,
  type FestivalProgress,
} from './festival/monrovia-festival';
import { BASSAM_MENU, type BeachSessionState } from './activities/grand-bassam-beach';
import type { TriviaSession } from './activities/jamestown-trivia';
import { OUAGA_WHEEL_SLICES, PrizeWheelManager, type WheelSpinOutcome } from './activities/ouaga-wheel';
import { CAMERA_ANGLES, type PhotoSession } from './photo/travel-camera';
import { TravelMemoryManager } from './photo/travel-memory';
import type { CardModel, ChoiceButton } from './ui/hud';
import { isValidPhotoUrl, resolveFullBody2DPhoto } from './victory/victory-sequence';
import { countryById } from './world/countries';

export function buildPhotoStudioCard(session: PhotoSession, state: GameState, progress: FestivalProgress): CardModel {
  const angleDef = CAMERA_ANGLES[session.angle];
  const countdownText =
    session.countdownSec !== null && session.countdownSec > 0
      ? `<div style="margin:6px 0;padding:8px;border-radius:10px;background:#fef3c7;border:2px solid #d97706;text-align:center;font-weight:900;font-size:16px;color:#9a3412">⏱️ STRIKE A POSE! ${session.countdownSec}...</div>`
      : '';

  const choices: ChoiceButton[] = [];
  if (session.countdownSec === null) {
    if (!session.previewDataUrl) {
      choices.push(
        { id: 'photo-shutter', label: '📸 Take Normal Photograph', hint: `Angle: ${angleDef.label}`, tone: 'go' },
        { id: 'photo-countdown', label: '⏱️ 3-2-1 Countdown Snap', hint: 'Chidima & Uju pose on cue', tone: 'alt' },
        { id: 'photo-selfie-both', label: '🤳 Selfie with Both (Chidima & Uju)', hint: 'Live camera + 3D Chidima & Uju', tone: 'go' },
        { id: 'photo-selfie-chidima', label: '🤳 Selfie with Chidima', hint: 'Live camera + 3D Chidima', tone: 'alt' },
        { id: 'photo-selfie-uju', label: '🤳 Selfie with Uju', hint: 'Live camera + 3D Uju', tone: 'alt' },
      );
    } else {
      choices.push(
        {
          id: 'photo-save',
          label: '💾 Save Photograph to Travel Memory Album (+100 ✨)',
          hint: `${countryById(session.countryId).name} · ${session.city} · Day ${state.day}`,
          tone: 'go',
        },
        { id: 'photo-retake', label: '🔁 Retake Shot', tone: 'alt' },
      );
    }
    session.allowedAngles.forEach((aId) => {
      if (aId === session.angle) return;
      choices.push({
        id: `photo-angle-${aId}`,
        label: `🎥 Switch Angle: ${CAMERA_ANGLES[aId].label}`,
        tone: 'alt',
      });
    });
    choices.push({
      id: 'photo-exit',
      label: session.returnTarget === 'drive' ? '🚙 Back to Road ▶︎' : '↩️ Back to Stop Hub',
      tone: 'alt',
    });
  } else {
    choices.push({ id: 'photo-exit', label: 'Cancel Countdown', tone: 'alt' });
  }

  return {
    kicker: `📸 Snap Photo Studio · ${countryById(session.countryId).name}`,
    title: `${session.landmark}`,
    speaker: session.previewDataUrl ? 'Saved Preview Ready' : 'Chidima & Uju Pose Ready',
    clock: `${countryById(session.countryId).name} · ${session.city} · Day ${state.day}`,
    cash: `✨ ${progress.awarenessPoints} pts`,
    sceneVisual: session.previewDataUrl
      ? {
          theme: 'rv-camp',
          landmark: session.landmark,
          livePhotoUrl: session.previewDataUrl,
        }
      : undefined,
    body:
      countdownText +
      `<b>Composition:</b> ${angleDef.label}<br/>` +
      `<b>Subjects:</b> Full-body Chidima & Uju · ${session.characters}<br/>` +
      `<small>${session.previewDataUrl ? 'Rendered via isolated 3D CGI Snap Photo Studio! Review your framed shot below, Retake anytime, or Save Photo permanently to your Travel Memory Album.' : 'Tap Snap Photo or 3-2-1 Countdown to render Chidima & Uju full-body in high resolution in front of the real destination landmark!'}</small>`,
    choices,
  };
}

export function buildOuagaHubCard(
  state: GameState,
  progress: FestivalProgress,
  wheelRotationDeg: number,
  wheelSpinning: boolean,
  wheelOutcome: WheelSpinOutcome | null,
  photoUrl: string,
): CardModel {
  const inv = state.inventory ?? freshInventory();
  const outcomeBanner = wheelOutcome
    ? `<div style="margin:6px 0;padding:7px 9px;border-radius:9px;background:#ecfdf5;border:2px solid #059669;font-size:12px"><b>🎯 Landed on: ${wheelOutcome.slice.label}</b><br/>${wheelOutcome.slice.announcement}</div>`
    : `<div style="margin:6px 0;padding:6px 8px;border-radius:9px;background:#fef3c7;border:1.5px solid #d97706;font-size:11px">10 fair entertainment slices: Cash wins ($10–$50), playful drops (never negative!), Free Gift, Food Voucher, Vehicle Supplies, Awareness Points & Mystery Reward!</div>`;

  const wheelSvg = PrizeWheelManager.renderWheelSvg(wheelRotationDeg);
  const invLine = `🎒 Inventory: 🎁 Gifts <b>${inv.freeGifts}</b> · 🍲 Food Vouchers <b>${inv.foodVouchers}</b> · 🧰 Kits <b>${inv.vehicleSupplies}</b> · ❓ Mystery <b>${inv.mysteryRewards}</b>`;

  const choices: ChoiceButton[] = wheelSpinning
    ? [{ id: 'wheel-spinning', label: '🎡 Wheel Spinning… Good luck!', tone: 'alt' }]
    : [
        {
          id: 'ouaga-spin',
          label: '🎡 Spin the Ouagadougou Lucky Wheel!',
          hint: 'Fair spin · unlocks OUAGADOUGOU LUCKY WHEEL CHAMPION',
          tone: 'go',
        },
        {
          id: 'ouaga-photo',
          label: '📸 Monument & SUV Photography Studio',
          hint: 'Normal photo or Selfie with Monument aux Héros Nationaux',
          tone: 'go',
        },
        {
          id: 'ouaga-selfie',
          label: '🤳 Take Selfie with Chidima & Uju',
          hint: 'Real camera selfie at Ouagadougou Plaza',
          tone: 'alt',
        },
        { id: 'ouaga-album', label: '🏆 View Travel Album & Inventory', tone: 'alt' },
        { id: 'ouaga-drive', label: '🚙 Continue South Toward Paga & Ghana ▶︎', tone: 'alt' },
      ];

  void OUAGA_WHEEL_SLICES;
  return {
    kicker: `🇧🇫 Ouagadougou, Burkina Faso · ${formatDay(state.day)}`,
    title: 'Monument aux Héros & Lucky Wheel',
    speaker: 'Ouaga Plaza Host',
    clock: formatClock(state.minutes),
    cash: `${formatUsd(state.cash)} · ✨ ${progress.awarenessPoints} pts`,
    sceneVisual: photoUrl
      ? {
          theme: 'heroes',
          landmark: 'Monument aux Héros Nationaux · Ouagadougou',
          livePhotoUrl: photoUrl,
        }
      : {
          theme: 'heroes',
          landmark: 'Monument aux Héros Nationaux · 55m Calabash Flame Spire',
          characterName: 'Moussa Ouédraogo',
          characterRole: 'Ouaga Plaza Marshal',
          shirtHex: '#c2410c',
          hatHex: '#fef08a',
        },
    body:
      `Chidima parks at Ouaga 2000 beneath the towering <b>Monument aux Héros Nationaux</b>! Chidima & Uju step onto the plaza beside the ceremonial spinning prize wheel.<br/>` +
      wheelSvg +
      outcomeBanner +
      `<small>${invLine}</small>`,
    choices,
  };
}

export function buildJamestownCard(
  state: GameState,
  progress: FestivalProgress,
  trivia: TriviaSession | null,
  photoUrl: string,
): CardModel {
  if (!trivia) {
    return {
      kicker: `🇬🇭 Accra, Ghana · ${formatDay(state.day)}`,
      title: 'James Fort & Jamestown Lighthouse',
      speaker: 'Kwame Boateng (Accra Host)',
      clock: formatClock(state.minutes),
      cash: `${formatUsd(state.cash)} · ✨ ${progress.awarenessPoints} pts`,
      sceneVisual: photoUrl
        ? {
            theme: 'coast-horn',
            landmark: 'James Fort (1673) & Red/White Jamestown Lighthouse (1932)',
            livePhotoUrl: photoUrl,
          }
        : {
            theme: 'coast-horn',
            landmark: 'James Fort & Jamestown Lighthouse · Ga Mashie Coast',
            characterName: 'Kwame Boateng',
            characterRole: 'Jamestown Heritage Guide',
            shirtHex: '#ca8a04',
            hatHex: '#dc2626',
          },
      body:
        `Chidima pulls onto the historic Ga Mashie cliff beside the weathered 1673 bastions of <b>James Fort</b>, the iconic <b>1932 red-and-white striped Jamestown Lighthouse</b>, and wooden fishing boats below on the Atlantic surf.<br/><br/>` +
        `<small><i>Historic note: James Fort was built in 1673 by the Royal African Company as an Accra coastal trading fort and later colonial prison—distinct from Ouidah’s coastal Door of No Return arch in Benin.</i></small>`,
      choices: [
        {
          id: 'jt-photo',
          label: '📸 Photograph Crew at James Fort & Lighthouse',
          hint: 'Normal photo or Selfie at James Fort & Lighthouse',
          tone: 'go',
        },
        {
          id: 'jt-selfie',
          label: '🤳 Take Selfie with Chidima & Uju',
          hint: 'Real camera selfie at Jamestown Accra',
          tone: 'alt',
        },
        {
          id: 'jt-trivia-history',
          label: '🏛️ Trivia A: Jamestown & Ghana History',
          hint: '4 choices · unlocks Jamestown Historian achievement',
          tone: 'go',
        },
        {
          id: 'jt-trivia-travel',
          label: '🌍 Trivia B: African Travel Questions',
          hint: '4 choices · unlocks African Travel Scholar achievement',
          tone: 'alt',
        },
        { id: 'jt-album', label: '🏆 View Travel Memory Album', tone: 'alt' },
        { id: 'jt-drive', label: '🚙 Continue West on Ghana Coast ▶︎', tone: 'alt' },
      ],
    };
  }

  if (trivia.completed) {
    return {
      kicker: `🎓 Trivia Complete · ${trivia.category === 'history' ? 'Jamestown & Ghana History' : 'African Travel'}`,
      title: 'Jamestown Trivia Score!',
      speaker: 'Kwame Boateng',
      clock: `${trivia.correctCount}/${trivia.questions.length} correct`,
      cash: `+${trivia.totalPoints} ✨ points`,
      body:
        `<b>Great teamwork, Chidima & Uju!</b> You answered <b>${trivia.correctCount} out of ${trivia.questions.length}</b> accurately and earned <b>+${trivia.totalPoints} Awareness Points</b>.<br/><br/>` +
        `<small>Achievement progress updated in your Travel Memory Album!</small>`,
      choices: [
        { id: 'jt-trivia-history', label: '🏛️ Play Jamestown History Category', tone: 'go' },
        { id: 'jt-trivia-travel', label: '🌍 Play African Travel Category', tone: 'alt' },
        { id: 'jt-hub', label: '⚓ Back to Jamestown Landmark Hub', tone: 'alt' },
      ],
    };
  }

  const q = trivia.questions[trivia.currentIndex];
  const answered = trivia.lastSelected !== null;
  const feedback = answered
    ? `<div style="margin:6px 0;padding:7px 9px;border-radius:9px;background:${trivia.lastCorrect ? '#ecfdf5' : '#fef2f2'};border:2px solid ${trivia.lastCorrect ? '#059669' : '#dc2626'};font-size:11.5px"><b>${trivia.lastCorrect ? '✅ Correct!' : '💡 Good try!'}</b> ${trivia.lastExplanation}</div>`
    : '';

  const choices: ChoiceButton[] = answered
    ? [{ id: 'trivia-next', label: trivia.currentIndex + 1 >= trivia.questions.length ? '🏆 See Final Trivia Score ▶︎' : '➡️ Next Question ▶︎', tone: 'go' }]
    : q.options.map((opt, idx) => ({
        id: `trivia-opt-${idx}`,
        label: `${String.fromCharCode(65 + idx)}. ${opt}`,
        tone: 'alt',
      }));
  choices.push({ id: 'jt-hub', label: '⚓ Back to Jamestown Hub', tone: 'alt' });

  return {
    kicker: `Question ${trivia.currentIndex + 1}/${trivia.questions.length} · ${trivia.category === 'history' ? 'Jamestown & Ghana History' : 'African Travel'}`,
    title: 'Jamestown Trivia Challenge',
    speaker: 'Kwame Boateng · Host',
    clock: `Score: ${trivia.totalPoints} ✨`,
    body: `<p style="font-weight:800;margin:0 0 6px">${q.prompt}</p>${feedback}`,
    choices,
  };
}

export function buildBassamCard(
  state: GameState,
  progress: FestivalProgress,
  beach: BeachSessionState,
  photoUrl: string,
): CardModel {
  const inv = state.inventory ?? freshInventory();
  const activeSongLabel = COTE_BEACH_TRACKS[currentBeachTrackId()].label;
  const statusPills =
    `🎵 Song: <b>${activeSongLabel}</b> · ` +
    `🌅 Sunset: <b>${beach.sunsetEnabled ? 'Golden Hour ON' : 'Daylight'}</b> · ` +
    `🐚 Collectible: <b>${inv.sunsetCollectible ? 'Earned ✓' : 'Toggle Sunset'}</b> · ` +
    `🐎 Horses: <b>${beach.horsesRidden ? 'Ridden ✓' : 'Optional Ride'}</b> · ` +
    `🍽️ Dining: <b>${beach.mealEnjoyed ?? 'Choose Dish'}</b>`;

  return {
    kicker: `🇨🇮 Grand-Bassam, Côte d’Ivoire · ${formatDay(state.day)}`,
    title: 'Assoyam Beach Holiday Hub',
    speaker: 'Mariam Koné & Oceanfront Hosts',
    clock: formatClock(state.minutes),
    cash: `${formatUsd(state.cash)} · ✨ ${progress.awarenessPoints} pts`,
    sceneVisual: photoUrl
      ? {
          theme: 'palm-lagoon',
          landmark: `Assoyam Beach, Route d'Azuretti${beach.sunsetEnabled ? ' · Golden Sunset' : ''}`,
          livePhotoUrl: photoUrl,
        }
      : {
          theme: 'palm-lagoon',
          landmark: 'Assoyam Beach Hotel, Oceanfront Dining & Horses',
          characterName: 'Mariam Koné',
          characterRole: 'Grand-Bassam Artisans',
          shirtHex: '#ea580c',
          hatHex: '#16a34a',
        },
    body:
      `${beach.lastBanner}<br/><br/>` +
      `<small>${statusPills}<br/><i>Note: Coastal horseback rides are arranged independently with local Grand-Bassam beach handlers and are completely optional.</i></small>`,
    choices: [
      {
        id: 'bassam-photo',
        label: '📸 Seaside Photography Studio (Crew, Ocean, Dining, Horses, Sunset)',
        hint: 'Normal photo or Selfie · saves to Travel Memory Album',
        tone: 'go',
      },
      {
        id: 'bassam-selfie',
        label: '🤳 Take Beach Selfie with Chidima & Uju',
        hint: 'Real camera selfie at Grand-Bassam Beach',
        tone: 'alt',
      },
      {
        id: 'bassam-sunset',
        label: beach.sunsetEnabled ? '☀️ Switch Back to Tropical Daylight' : '🌅 Turn On Golden-Hour Sunset & Collect Keepsake',
        hint: 'Warm Atlantic reflections · unlocks SUNSET MEMORIES',
        tone: 'go',
      },
      {
        id: 'bassam-song',
        label: '🎵 Switch Assoyam Beach Song (3 Coastal Tracks)',
        hint: 'Rotates Assoyam Beach Breeze · Grand-Bassam Sunset Groove · Abidjan Zouglou',
        tone: 'alt',
      },
      {
        id: 'bassam-horses',
        label: '🐎 Try Optional Beachside Horseback Ride (+160 ✨)',
        hint: 'Local Grand-Bassam handlers · unlocks HORSEBACK ADVENTURE',
        tone: 'alt',
      },
      ...BASSAM_MENU.map((m) => ({
        id: `bassam-eat-${m.id}`,
        label: `${m.name} (${inv.foodVouchers > 0 ? 'FREE w/ Voucher!' : formatUsd(m.priceUsd)})`,
        hint: `Oceanfront table dining · +${m.staminaBoost} Stamina & food photo option`,
        tone: 'alt' as const,
      })),
      { id: 'bassam-album', label: '🏆 View Travel Memory Album & Collectibles', tone: 'alt' },
      { id: 'bassam-drive', label: '🚙 Pull Back Onto Abidjan–Bassam Highway ▶︎', tone: 'alt' },
    ],
  };
}

export function buildAlbumCard(
  state: GameState,
  progress: FestivalProgress,
  raised: { cancer: number; autism: number },
  filterCountry: CountryId | 'all',
  returnTo: 'drive' | 'festival' | 'jamestown' | 'ouaga' | 'bassam' | 'dakar',
): CardModel {
  const lb = progress.leaderboard;
  const inv = state.inventory ?? freshInventory();
  const filteredMemories = TravelMemoryManager.filterByCountry(progress, filterCountry);

  const countryRows =
    Object.entries(lb.byCountry)
      .sort((a, b) => (b[1] ?? 0) - (a[1] ?? 0))
      .map(([cid, pts]) => `<li><b>${countryById(cid as CountryId).name}</b>: ${pts} ✨</li>`)
      .join('') || '<li>Drive & wave across countries to score Awareness Points!</li>';

  const achHtml = FESTIVAL_ACHIEVEMENTS.map((a) => {
    const done = progress.unlockedAchievements.includes(a.id);
    return `<li>${done ? '✅' : '⬜'} <b>${a.title}</b> — ${a.description}</li>`;
  }).join('');

  const memHtml = filteredMemories.length
    ? filteredMemories
        .map(
          (m) =>
            `<li style="margin-bottom:8px;padding:6px;border-radius:8px;background:#fffaf0;border:1.5px solid #cbd5e1">` +
            `<b>Day ${m.day} · ${m.activity ?? m.eventName}</b>${m.capturedAt ? ` <small style="opacity:.7">(${m.capturedAt})</small>` : ''}<br/>` +
            `<small>🌍 <b>${countryById(m.countryId).name}</b>${m.city ? ` (${m.city})` : ''} · 🏛️ ${m.landmark ?? m.location}</small><br/>` +
            `<i>Characters: ${m.characters}</i>${m.achievement ? ` · 🏆 <b>${m.achievement}</b>` : ''}<br/>` +
            `<small>${m.caption}</small>` +
            `${(() => {
              const src = isValidPhotoUrl(m.photoDataUrl) ? resolveFullBody2DPhoto(m, false) : '';
              return src
                ? `<img src="${src}" alt="${m.activity ?? m.eventName}" style="display:block;width:100%;max-height:280px;object-fit:contain;background:#0f172a;border-radius:6px;margin-top:5px;border:1.5px solid #14233b"/>`
                : '';
            })()}` +
            `</li>`,
        )
        .join('')
    : '<li>No photographs saved for this filter yet—open 📸 Camera at any landmark, beach, or stopover!</li>';

  const choices: ChoiceButton[] = [];
  if (inv.vehicleSupplies > 0 && state.health < 99) {
    choices.push({ id: 'album-use-supplies', label: `🧰 Use Vehicle Supply Kit (+25% repair · ${inv.vehicleSupplies} left)`, tone: 'go' });
  }
  if (inv.foodVouchers > 0) {
    choices.push({ id: 'album-use-voucher', label: `🍲 Redeem Food Voucher (+20 Stamina · ${inv.foodVouchers} left)`, tone: 'go' });
  }
  (['all', 'burkina', 'ghana', 'cote', 'liberia'] as const).forEach((fId) => {
    if (fId === filterCountry) return;
    choices.push({
      id: `album-filter-${fId}`,
      label: fId === 'all' ? '📸 Show All Countries' : `🔍 Filter: ${countryById(fId).name}`,
      tone: 'alt',
    });
  });

  const backLabel =
    returnTo === 'festival'
      ? '⛺ Return to Monrovia RV Camp'
      : returnTo === 'jamestown'
        ? '⚓ Return to Jamestown Hub'
        : returnTo === 'ouaga'
          ? '🎡 Return to Ouagadougou Plaza'
          : returnTo === 'bassam'
            ? '🏖️ Return to Grand-Bassam Beach'
            : returnTo === 'dakar'
              ? '🎉 Back to Dakar Victory'
              : '🚙 Back to Road ▶︎';
  choices.push({ id: 'album-selfie', label: '🤳 Take New Selfie with Chidima & Uju', tone: 'go' });
  choices.push({ id: 'album-close', label: backLabel, tone: 'go' });

  void FESTIVAL_POINTS;
  return {
    kicker: 'Africa’s Games & Giving · Persistent Album & Collectibles',
    title: `Travel Memory Album (${filteredMemories.length}/${progress.memories.length})`,
    body:
      `<div style="font-size:11px;line-height:1.35">` +
      `<p style="margin:0 0 6px;padding:6px;border-radius:8px;background:#fef3c7;border:1.5px solid #d97706">` +
      `<b>1. Awareness Points (Gameplay):</b> ${progress.awarenessPoints} ✨ (🪙 ${progress.coins} coins · 👋 ${progress.waves} waves)<br/>` +
      `<b>2. Game Goal Progress (SAMPLE Fictional $1M Target):</b> 🎗️ Cancer $${raised.cancer} SAMPLE · 🧩 Autism $${raised.autism} SAMPLE · Campaign $${state.campaign} SAMPLE<br/>` +
      `<b>3. Actual Real Donations:</b> $0 verified via game (strictly SAMPLE preview only)<br/>` +
      `<b>4. Inventory & Collectibles:</b> 🎁 Gifts ${inv.freeGifts} · 🍲 Food Vouchers ${inv.foodVouchers} · 🧰 Supplies ${inv.vehicleSupplies} · ❓ Mystery ${inv.mysteryRewards} · 🌅 Sunset Keepsake: ${inv.sunsetCollectible ? 'Yes ✓' : 'Not yet'}</p>` +
      `<b>🏅 Leaderboard</b> — Chidima Wins: <b>${lb.chidimaWins}</b> · Uju Wins: <b>${lb.ujuWins}</b> · Community Wins: <b>${lb.communityWins}</b>` +
      `<ul class="journey-list">${countryRows}</ul>` +
      `<b>🎖️ Achievements (${progress.unlockedAchievements.length}/${FESTIVAL_ACHIEVEMENTS.length})</b><ul class="journey-list">${achHtml}</ul>` +
      `<b>📸 Saved Travel Photographs</b><ul class="journey-list">${memHtml}</ul>` +
      `</div>`,
    choices,
  };
}
