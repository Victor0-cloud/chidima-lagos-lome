export type BassamMealId = 'attieke' | 'kedjenou' | 'alloco';

export interface BassamMealDef {
  id: BassamMealId;
  name: string;
  priceUsd: number;
  staminaBoost: number;
  moraleBoost: number;
  stomachBoost: number;
  reaction: string;
}

export const BASSAM_MENU: BassamMealDef[] = [
  {
    id: 'attieke',
    name: '🍽️ Grilled Sea Fish & Attiéké',
    priceUsd: 18,
    staminaBoost: 24,
    moraleBoost: 16,
    stomachBoost: 38,
    reaction: 'Chidima & Uju toast oceanfront waves over fresh attiéké, tomato-onion condiment, and grilled snapper!',
  },
  {
    id: 'kedjenou',
    name: '🥘 Ivorian Kedjenou & Mango Juice',
    priceUsd: 22,
    staminaBoost: 28,
    moraleBoost: 20,
    stomachBoost: 45,
    reaction: 'Slow-simmered spiced claypot kedjenou hits the spot while sea breeze cools the umbrella terrace!',
  },
  {
    id: 'alloco',
    name: '🍌 Crispy Alloco & Chilled Coconut',
    priceUsd: 12,
    staminaBoost: 16,
    moraleBoost: 14,
    stomachBoost: 26,
    reaction: 'Sweet golden fried plantains and fresh cracked Atlantic coconuts get high-fives at the beach table!',
  },
];

export interface BeachSessionState {
  sunsetEnabled: boolean;
  sunsetCollectibleClaimed: boolean;
  horsesRidden: boolean;
  mealEnjoyed: BassamMealId | null;
  lastBanner: string;
}

export class BeachActivityManager {
  static create(alreadyHasSunsetCollectible = false): BeachSessionState {
    return {
      sunsetEnabled: false,
      sunsetCollectibleClaimed: alreadyHasSunsetCollectible,
      horsesRidden: false,
      mealEnjoyed: null,
      lastBanner:
        'Welcome to Assoyam Beach, Route d’Azuretti, Grand-Bassam! Golden sand, palms, hotel umbrellas, oceanfront restaurant, and local beach horseback riders welcome the crew.',
    };
  }

  static rideHorses(state: BeachSessionState): { next: BeachSessionState; awareness: number; morale: number } {
    return {
      next: {
        ...state,
        horsesRidden: true,
        lastBanner:
          'Optional shoreline ride complete! Local coastal handlers walk gentle beach horses beside the foamy Atlantic tide while Chidima & Uju grin ear to ear.',
      },
      awareness: 160,
      morale: 14,
    };
  }

  static toggleSunset(state: BeachSessionState): { next: BeachSessionState; grantedCollectible: boolean; awareness: number } {
    const enabled = !state.sunsetEnabled;
    const firstSunset = enabled && !state.sunsetCollectibleClaimed;
    return {
      next: {
        ...state,
        sunsetEnabled: enabled,
        sunsetCollectibleClaimed: state.sunsetCollectibleClaimed || enabled,
        lastBanner: enabled
          ? 'Golden-hour sunlight washes across Assoyam Beach and the Atlantic surf! Snap a sunset keepsake & claim the Sunset Collectible.'
          : 'Returned to bright tropical afternoon lighting along Grand-Bassam coast.',
      },
      grantedCollectible: firstSunset,
      awareness: firstSunset ? 180 : 0,
    };
  }
}
