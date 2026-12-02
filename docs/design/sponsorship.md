# Sponsorship

A person types a name and picks a tier. A mock payment sticks an auto-generated wordmark on Chidima the car. There is no charge, no account, and no card form.

## Flow

1. Type a personal name or a company name.
2. Pick Individual or Corporate.
3. The name is checked against a short blocklist and a short list of marks we will not draw (including the car manufacturer).
4. Mock pay applies the sticker at once. Corporate uses the same type-name, auto-logo, stick flow as an individual. The sticker is larger and takes a premium slot: the bonnet, then a full side panel.
5. The corporate sticker is only our text, in a plain sans-serif, on a shape picked from a hash of the name. A small SAMPLE tag is drawn on it. We do not recreate a real logo, a brand font, or any artwork.

Payments stay mock until the owner approves a real provider. Every mock fee is split across the cancer and autism counters. See [charity.md](charity.md).

## Tiers

| Tier | Example amount | Sticker | Placement |
| --- | --- | --- | --- |
| Individual | $100 | Small | Doors, then the rear quarters |
| Corporate | A higher tier | Large wordmark with a SAMPLE tag | Bonnet, then either side panel |

The amounts are examples. The Dev panel shows them and does not bill anyone.

## Preview names

Individuals: Ada Okafor, Kofi M.

Corporate, as text wordmarks only: IBM, Disney World, Jurassic Park.

## Logos

`src/sponsors/logo.ts` hashes the name for a colour and a circle, rounded rectangle, or shield. The words of the name are drawn in the browser’s generic sans-serif. Nothing is downloaded.

Real brand names and logos in any public build need that company’s written agreement. An uploaded official logo would replace the generated one only after a signed sponsor deal. Until then, corporate names in this internal preview stay generated SAMPLE wordmarks.

## Moderation

The blocklist rejects obvious slurs and sexual insults. A public build still needs a person to approve names before they ship. This preview’s mock payment skips that queue so the sticker can be seen.
