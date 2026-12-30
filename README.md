# Chidima

A mobile- and desktop-friendly 3D West African road-trip driving game (Three.js + Vite + TypeScript).
Working title: **Chidima** (title shortlist: *Wahala Road*, *54 Borders*, *Red Earth Road*).

Day 1 starts in a Lagos compound. **Chidima Anudu** drives fast and aggressive (higher fuel burn, better rough-road speed) and **Uju** drives cautious and precise (tighter steering, lower fuel use, fewer pothole hits). Together in **Chidima the car**—an orange SUV fitted with roof rails, a yellow-rim spare, packed boot luggage, solar panel, and unbranded cabin terminal—they cross eleven West African countries from **Lagos to Dakar**:

`Nigeria → Benin → Togo → Burkina Faso → Ghana → Côte d'Ivoire → Liberia → Guinea → Mali → The Gambia → Senegal (Dakar)`

## Run

```bash
npm install
npm run dev
```

Open http://127.0.0.1:4317

Public pages: `/` (game), `/guide`, `/route`, `/faq`, `/advertise`, `/impact`, `/contact`, `/terms`, `/privacy`, `/refund`. Crawler files: `/robots.txt`, `/sitemap.xml`, `/llms.txt`. Canonical host: `https://www.ridechidima.fun`.

```bash
npm test
npm run build
```

## Controls & Camera Shots

- **Desktop:** `WASD` or Arrow keys to drive, `H` for the horn, `P` or `Esc` to pause, HUD **Swap** button to change drivers when stopped (6 min on the open shoulder; **free** with +15 fatigue recovery at fuel pumps, borders, and fan stops).
- **Touch:** **Pedals** (steer pads + gas/brake), **Wheel** (drag steering disc), or **Slide** (drag on the road).
- **Inspection / close-up shots:** `?shot=front`, `?shot=front34`, `?shot=side`, `?shot=rear`, `?shot=street`, `?shot=border`, `?shot=night`, `?shot=cabin`, `?shot=load`, and `?shot=stickers`.

## Layout

| Path | What it is |
| --- | --- |
| `src/characters` | Chidima Anudu and Uju: 3D figures, portraits, per-driver fatigue bars, driving profiles, and seat swap |
| `src/core` | Loop, multi-day clock, USD purse, fuel consumption, car health, campaign meter, save |
| `src/vehicle` | Chidima SUV rig (all four radial tyres & twin-5-spoke black alloys, unbranded grille, clearcoat orange), physics, controls |
| `src/render` | West African atmospheric sky dome shader, PMREM reflections, drifting cumulus clouds, road & facade textures |
| `src/world` | Eleven West African countries & pump prices, Lagos–Dakar highway spline, regional scenery, fuel canopies, traffic |
| `src/scenarios` | Sixteen core scenarios, West Africa route checkpoints, small-event pool, pure scenario runner |
| `src/trip` | Lagos-to-Dakar leg milestones, eleven country fan stops, fuel stations, and local-language subtitles (Pidgin, Yoruba, Fon, Ewe, Mooré, Twi, Dioula, Koloqua, Pular, Bambara, Mandinka, Wolof, French) |
| `src/ui` | Slab HUD, dual driver fatigue bars, title card, scenario/fan-stop cards, share card |
| `tests` | Vitest suite for runner, catalog & brand-safety rules, crew swap & profiles, economy, roads, and trip legs |

## Credits & Guardrails

- **3D SUV base:** Simplified from *Mercedes-Benz ML (W166) 2011-2015* by Merc_TV (CC BY 4.0), with all manufacturer stars, badges, and wordmarks removed. Fallback model: Kenney Car Kit SUV (CC0). Check design rights before any commercial release.
- **Audio:** Royalty-free tracks only (`docs/audio-credits.md`), crossfading across West African regions, plus procedural horn synthesis.
- **Sample notices:** All charity and sponsor figures on the HUD and share cards are clearly marked `SAMPLE`.
