/** Say decides the real split. This default is a placeholder. */
export const CHARITY_SPLIT = { cancer: 0.5, autism: 0.5 };

export const CHARITY_GOAL = { cancer: 1000, autism: 1000 };

/** Preview figures only. Not money received. */
export const SAMPLE_RAISED = { cancer: 400, autism: 400 };

export const TIER_FEE = { individual: 100, corporate: 500 };

export function splitFee(usd: number): { cancer: number; autism: number } {
  return {
    cancer: Math.round(usd * CHARITY_SPLIT.cancer),
    autism: Math.round(usd * CHARITY_SPLIT.autism),
  };
}

/** Every cause/campaign dollar figure in the game is an illustrative token counter: always render it through here so it says TOKEN. */
export function sampleUsd(amount: number): string {
  const n = Math.max(0, Math.round(amount));
  return `$${n.toLocaleString('en-US')} TOKEN`;
}
