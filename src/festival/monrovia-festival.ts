import type { CharacterId } from '../characters/types';
import type { CountryId } from '../core/types';

export type RpsMove = 'rock' | 'paper' | 'scissors';
export type RpsMode = 'vs-companion' | 'team-vs-community';
export type RpsFormat = 'single' | 'bo3' | 'bo5' | 'auto';
export type IceParticipant = 'chidima' | 'uju' | 'fan';
export type IceBucketKind = 'lagoon' | 'jumbo' | 'surf';

export const FESTIVAL_POINTS = {
  rockPaperScissors: 100,
  iceBucket: 250,
  meetAndGreet: 500,
  fanPhoto: 100,
  roadCoin: 15,
  roadWave: 50,
} as const;

export const BUCKET_OPTIONS: { id: IceBucketKind; label: string; chillLabel: string; splashBoost: number }[] = [
  { id: 'lagoon', label: '🪣 Chilled Lagoon Bucket', chillLabel: 'Crisp & brisk!', splashBoost: 0 },
  { id: 'jumbo', label: '🧊 Jumbo Ice-Block Drum', chillLabel: 'Arctic-level chill!', splashBoost: 40 },
  { id: 'surf', label: '🌊 Atlantic Surf Pail', chillLabel: 'Ocean-salty splash!', splashBoost: 20 },
];

export const AWARENESS_FACTS = {
  cancer:
    'Early cancer screening and equitable radiotherapy access save lives—across West Africa, community awareness campaigns help families seek checkups sooner.',
  autism:
    'Autism acceptance starts with patience, sensory-friendly classrooms, and community support so neurodivergent children thrive alongside their peers.',
} as const;

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
}

export const FESTIVAL_ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'first-community-challenge',
    title: 'First Community Challenge',
    description: 'Complete a Best-of-3 Rock, Paper, Scissors match at a community stop.',
  },
  {
    id: 'festival-champion',
    title: 'Festival Champion',
    description: 'Win a Best-of-3 Rock, Paper, Scissors match at the Monrovia Meet-and-Greet.',
  },
  {
    id: 'friendship-builder',
    title: 'Friendship Builder',
    description: 'Manage the fan queue with clean links at a Meet-and-Greet.',
  },
  {
    id: 'photography-master',
    title: 'Photography Master',
    description: 'Capture fan & landmark keepsakes in the Travel Memory Album.',
  },
  {
    id: 'cultural-explorer',
    title: 'Cultural Explorer',
    description: 'Pull over to connect with local hosts along the West African coast.',
  },
  {
    id: 'awareness-ambassador',
    title: 'Awareness Ambassador',
    description: 'Reach 500+ Awareness Points for Cancer & Autism visibility.',
  },
  {
    id: 'ice-bucket-hero',
    title: 'Ice Bucket Splash Hero',
    description: 'Brave the optional Ice Bucket Challenge with the crew or a fan for awareness.',
  },
  {
    id: 'jamestown-historian',
    title: 'Jamestown Historian',
    description: 'Answer Jamestown Fort & Ghana history trivia accurately in Accra.',
  },
  {
    id: 'african-travel-scholar',
    title: 'African Travel Scholar',
    description: 'Score points on West & pan-African travel trivia in Ghana.',
  },
  {
    id: 'ouaga-wheel-champion',
    title: 'OUAGADOUGOU LUCKY WHEEL CHAMPION',
    description: 'Spin the Ouagadougou Plaza Prize Wheel at Monument aux Héros Nationaux.',
  },
  {
    id: 'beach-explorer',
    title: 'BEACH EXPLORER',
    description: 'Explore Assoyam Beach, seaside dining, and the Grand-Bassam coast.',
  },
  {
    id: 'seaside-photographer',
    title: 'SEASIDE PHOTOGRAPHER',
    description: 'Capture coastal photographs with Chidima & Uju at Grand-Bassam Beach.',
  },
  {
    id: 'horseback-adventure',
    title: 'HORSEBACK ADVENTURE',
    description: 'Try optional beachside horseback riding along Grand-Bassam’s shoreline.',
  },
  {
    id: 'sunset-memories',
    title: 'SUNSET MEMORIES',
    description: 'Capture golden-hour sunset reflections and collect the Sunset Keepsake.',
  },
];

export interface TravelMemory {
  id: string;
  countryId: CountryId;
  city?: string;
  landmark?: string;
  activity?: string;
  location: string;
  eventName: string;
  characters: string;
  photoDataUrl?: string;
  achievement?: string;
  day: number;
  capturedAt?: string;
  caption: string;
}

export interface LeaderboardState {
  chidimaWins: number;
  ujuWins: number;
  communityWins: number;
  matchesPlayed: number;
  iceBucketRuns: number;
  byCountry: Partial<Record<CountryId, number>>;
}

export interface IceBucketState {
  countryId: CountryId;
  locationName: string;
  participant: IceParticipant;
  bucket: IceBucketKind;
  phase: 'setup' | 'countdown' | 'done';
  accuracyScore: number;
  pointsAwarded: number;
  reaction: string;
}

export interface RpsMatchState {
  mode: RpsMode;
  format?: RpsFormat;
  targetWins?: number | null;
  activeFighter: CharacterId;
  opponentName: string;
  round: number;
  draws?: number;
  playerScore: number;
  opponentScore: number;
  lastPlayerMove: RpsMove | null;
  lastOpponentMove: RpsMove | null;
  lastOutcome?: 'win' | 'lose' | 'draw' | null;
  lastReaction: string;
  winner: 'player' | 'opponent' | null;
  rewardGranted?: boolean;
}

export interface FestivalProgress {
  awarenessPoints: number;
  coins: number;
  pinkCoins: number;
  blueCoins: number;
  waves: number;
  unlockedAchievements: string[];
  memories: TravelMemory[];
  leaderboard: LeaderboardState;
}

export function createFestivalProgress(): FestivalProgress {
  return {
    awarenessPoints: 0,
    coins: 0,
    pinkCoins: 0,
    blueCoins: 0,
    waves: 0,
    unlockedAchievements: [],
    memories: [],
    leaderboard: {
      chidimaWins: 0,
      ujuWins: 0,
      communityWins: 0,
      matchesPlayed: 0,
      iceBucketRuns: 0,
      byCountry: {},
    },
  };
}

export function startIceBucket(
  countryId: CountryId,
  locationName: string,
  participant: IceParticipant = 'chidima',
): IceBucketState {
  return {
    countryId,
    locationName,
    participant,
    bucket: 'lagoon',
    phase: 'setup',
    accuracyScore: 0,
    pointsAwarded: 0,
    reaction: 'Pick who braves the water, pick your bucket, then time the pour!',
  };
}

export function iceParticipantLabel(p: IceParticipant, fanName = 'Local Fan Champion'): string {
  if (p === 'chidima') return 'Chidima Anudu';
  if (p === 'uju') return 'Uju';
  return fanName;
}

/**
 * Resolves the Ice Bucket timing reaction (`timing01` in `[0..1]`, where `0.5` is dead-center Bullseye).
 * Respectful, optional, humorous, and awards configurable Awareness Points (`FESTIVAL_POINTS.iceBucket`).
 */
export function resolveIceBucketPour(
  state: IceBucketState,
  timing01: number,
  fanName = 'Local Fan Champion',
): IceBucketState {
  const distFromCenter = Math.min(0.5, Math.abs(Math.max(0, Math.min(1, timing01)) - 0.5));
  const accuracy = Math.round((1 - distFromCenter * 2) * 100);
  const bucketDef = BUCKET_OPTIONS.find((b) => b.id === state.bucket) ?? BUCKET_OPTIONS[0];
  const bonus = accuracy >= 75 ? 50 : accuracy >= 40 ? 20 : 0;
  const totalPts = FESTIVAL_POINTS.iceBucket + bucketDef.splashBoost + bonus;
  const name = iceParticipantLabel(state.participant, fanName);

  let reaction = '';
  if (state.participant === 'chidima') {
    reaction =
      accuracy >= 75
        ? `BULLSEYE POUR (${accuracy}%)! ${bucketDef.chillLabel} Chidima yells "Eiiih! Cold pass Abuja Harmattan!", shakes out his braids, and laughs with Uju while nominating Dakar friends!`
        : `SPLASH SOAK (${accuracy}%)! Chidima gasps "My shirt don freeze!" while fans howl with laughter—all in great spirit for Cancer & Autism awareness!`;
  } else if (state.participant === 'uju') {
    reaction =
      accuracy >= 75
        ? `PERFECT AIM (${accuracy}%)! Uju squeals at the first ice cube, then hits a triumphant victory spin with Chidima holding the empty bucket high!`
        : `ICE DRENCH (${accuracy}%)! Uju yells "Zero warning, Chidima?!" before bursting into laughter and giving high-fives down the front row!`;
  } else {
    reaction =
      accuracy >= 75
        ? `COMMUNITY CHEER (${accuracy}%)! ${name} takes the full splash with arms wide open as Chidima and Uju clap and film the celebration!`
        : `BIG LAUGH (${accuracy}%)! Half the splash hits ${name}'s boots and half hits the tripod—everybody joins in cheering!`;
  }

  return {
    ...state,
    phase: 'done',
    accuracyScore: accuracy,
    pointsAwarded: totalPts,
    reaction,
  };
}

export function targetWinsForFormat(format: RpsFormat): number | null {
  if (format === 'single') return 1;
  if (format === 'bo3') return 2;
  if (format === 'bo5') return 3;
  return null;
}

export function startRpsMatch(
  mode: RpsMode,
  activeFighter: CharacterId,
  opponentName?: string,
  format: RpsFormat = 'bo3',
): RpsMatchState {
  const defaultOpp =
    mode === 'vs-companion'
      ? activeFighter === 'chidima'
        ? 'Uju'
        : 'Chidima Anudu'
      : opponentName || 'Monrovia Champion (Korpo)';
  const formatDesc =
    format === 'single'
      ? 'Single Round duel!'
      : format === 'bo5'
        ? 'Best of 5—first to 3 wins!'
        : format === 'auto'
          ? 'Auto Play—continuous hands until you tap Stop!'
          : 'Best of 3—first to 2 wins!';
  return {
    mode,
    format,
    targetWins: targetWinsForFormat(format),
    activeFighter,
    opponentName: defaultOpp,
    round: 1,
    draws: 0,
    playerScore: 0,
    opponentScore: 0,
    lastPlayerMove: null,
    lastOpponentMove: null,
    lastOutcome: null,
    lastReaction:
      mode === 'vs-companion'
        ? `Chidima and Uju step out beside the RV Camp awning—${formatDesc}`
        : `Crowds gather around the orange SUV in Monrovia—${formatDesc}`,
    winner: null,
    rewardGranted: false,
  };
}

const MOVES: RpsMove[] = ['rock', 'paper', 'scissors'];

/**
 * Generates an unbiased, independent Rock/Paper/Scissors gesture.
 * Uses crypto.getRandomValues when available (and no custom rng is provided).
 */
export function generateFairRpsMove(rng?: () => number): RpsMove {
  if (!rng && typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const buf = new Uint32Array(1);
    const limit = Math.floor(0xffffffff / 3) * 3;
    let val = 0xffffffff;
    do {
      crypto.getRandomValues(buf);
      val = buf[0];
    } while (val >= limit);
    return MOVES[val % 3];
  }
  const r = (rng ?? Math.random)();
  const idx = Math.min(2, Math.max(0, Math.floor(r * 3)));
  return MOVES[idx];
}

export function rpsBeats(a: RpsMove, b: RpsMove): 1 | -1 | 0 {
  if (a === b) return 0;
  if (
    (a === 'rock' && b === 'scissors') ||
    (a === 'paper' && b === 'rock') ||
    (a === 'scissors' && b === 'paper')
  ) {
    return 1;
  }
  return -1;
}

export function moveEmoji(m: RpsMove): string {
  return m === 'rock' ? '✊ Rock' : m === 'paper' ? '✋ Paper' : '✌️ Scissors';
}

export function playRpsRound(
  match: RpsMatchState,
  playerMove: RpsMove,
  deterministicSeed?: number,
): RpsMatchState {
  if (match.winner) return match;
  const idx =
    deterministicSeed !== undefined
      ? Math.abs(Math.floor(deterministicSeed)) % 3
      : Math.floor(Math.random() * 3);
  const oppMove = MOVES[idx];
  return resolveRpsMoves(match, playerMove, oppMove);
}

/**
 * Automated 2-hand round: generates Left and Right hand gestures independently
 * and reveals both simultaneously.
 */
export function playAutoRpsRound(
  match: RpsMatchState,
  leftRng?: () => number,
  rightRng?: () => number,
): RpsMatchState {
  if (match.winner) return match;
  const leftMove = generateFairRpsMove(leftRng);
  const rightMove = generateFairRpsMove(rightRng);
  return resolveRpsMoves(match, leftMove, rightMove);
}

export function resolveRpsMoves(
  match: RpsMatchState,
  playerMove: RpsMove,
  oppMove: RpsMove,
): RpsMatchState {
  if (match.winner) return match;
  const res = rpsBeats(playerMove, oppMove);
  const format = match.format ?? 'bo3';
  const targetWins = match.targetWins !== undefined ? match.targetWins : targetWinsForFormat(format);

  const playerScore = match.playerScore + (res === 1 ? 1 : 0);
  const opponentScore = match.opponentScore + (res === -1 ? 1 : 0);
  const draws = (match.draws ?? 0) + (res === 0 ? 1 : 0);
  const fighterName = match.activeFighter === 'uju' ? 'Uju' : 'Chidima';
  const partnerName = match.activeFighter === 'uju' ? 'Chidima' : 'Uju';
  const lastOutcome: 'win' | 'lose' | 'draw' = res === 1 ? 'win' : res === -1 ? 'lose' : 'draw';

  let winner: 'player' | 'opponent' | null = null;
  if (targetWins !== null) {
    if (playerScore >= targetWins) winner = 'player';
    else if (opponentScore >= targetWins) winner = 'opponent';
  }

  let reaction = '';
  if (winner === 'player') {
    reaction = `${fighterName} wins ${playerScore}–${opponentScore}! ${fighterName} and ${partnerName} hit a celebratory high-five while Monrovia fans cheer!`;
  } else if (winner === 'opponent') {
    reaction = `${match.opponentName} takes it ${opponentScore}–${playerScore}! ${fighterName} laughs, shakes hands, and demands a rematch!`;
  } else if (res === 1) {
    reaction = `${moveEmoji(playerMove)} beats ${moveEmoji(oppMove)}! ${fighterName} takes the round!`;
  } else if (res === -1) {
    reaction = `${moveEmoji(oppMove)} beats ${moveEmoji(playerMove)}! ${match.opponentName} takes the round!`;
  } else {
    reaction = `Both threw ${moveEmoji(playerMove)}! DRAW — hands are tied!`;
  }

  return {
    ...match,
    round: match.round + 1,
    draws,
    playerScore,
    opponentScore,
    lastPlayerMove: playerMove,
    lastOpponentMove: oppMove,
    lastOutcome,
    lastReaction: reaction,
    winner,
  };
}

export function awardAwareness(
  progress: FestivalProgress,
  points: number,
  countryId: CountryId,
): string[] {
  progress.awarenessPoints += Math.max(0, Math.round(points));
  progress.leaderboard.byCountry[countryId] =
    (progress.leaderboard.byCountry[countryId] ?? 0) + Math.max(0, Math.round(points));
  if (progress.awarenessPoints >= 500) {
    return unlockAchievement(progress, 'awareness-ambassador');
  }
  return [];
}

export function unlockAchievement(progress: FestivalProgress, id: string): string[] {
  if (progress.unlockedAchievements.includes(id)) return [];
  progress.unlockedAchievements.push(id);
  return [id];
}

export function addTravelMemory(progress: FestivalProgress, memory: TravelMemory): void {
  if (progress.memories.some((m) => m.id === memory.id)) return;
  progress.memories.unshift(memory);
}
