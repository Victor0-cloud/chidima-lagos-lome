/**
 * Planned giving maths for receipts (pure).
 *
 * Plan (Victor, Dec 2026): 50% of NET proceeds goes to cancer and autism support in Nigeria, split equally.
 * Net = price minus payment fees and sales tax/VAT. Until real Paddle payouts exist we estimate fees+tax at 11%
 * (the concept's example: $4.99 -> $4.44 net -> $2.22 to the causes). Receipts always say "planned".
 */

export const EST_FEES_AND_TAX = 0.11;
export const CAUSES_SHARE_OF_NET = 0.5;

const cents = (n: number) => Math.round(n * 100) / 100;

export interface GivingBreakdown {
  priceUsd: number;
  netUsd: number;
  causesUsd: number;
  cancerUsd: number;
  autismUsd: number;
}

export function plannedGiving(priceUsd: number): GivingBreakdown {
  const price = Math.max(0, priceUsd);
  const net = cents(price * (1 - EST_FEES_AND_TAX));
  const causes = cents(net * CAUSES_SHARE_OF_NET);
  const cancer = cents(causes / 2);
  return { priceUsd: cents(price), netUsd: net, causesUsd: causes, cancerUsd: cancer, autismUsd: cents(causes - cancer) };
}

export function usd(n: number): string {
  return `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

/** The one-line receipt promise, worded as planned (no money has been given yet). */
export function receiptLine(priceUsd: number): string {
  return `${usd(plannedGiving(priceUsd).causesUsd)} of this goes to cancer & autism support (planned)`;
}
