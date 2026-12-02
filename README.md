# Chidima

A mobile-friendly 3D browser driving game. Day 1 starts in a Lagos compound. Chidima Anudu drives and Uju rides. The orange SUV is Chidima the car. They go through traffic to the Seme border, fill the tank on the Badagry road, and face eight windows. The campaign meter is a fiction sitting next to a real purse.

This is a new game. Ride Danfo was the reference for the slab HUD, the split pedals, the steering picker, and the idea that a road has a height and that scenery stays off it. None of that project lives in this repo.

## Why Vite, not one HTML file

Ride Danfo ships as a single page, which is a good way to publish a finished route. Chidima's first build is a catalog of 16 scenarios, a pure event runner, and tests around the purse. Vite + TypeScript + three.js keeps those pieces importable. `npm test` never boots a renderer.

## Run

```bash
npm install
npm run dev
```

Open http://127.0.0.1:4317

```bash
npm test
npm run build
```

Desktop: WASD or the arrow keys. H is the horn. Touch: Pedals (steer buttons plus gas and brake), Wheel (drag the disc), or Slide (drag the road). Pick the mode on the title card. The choice is saved in the browser.

`?shot=front`, `?shot=side`, `?shot=rear`, `?shot=street`, `?shot=border`, and `?shot=night` frame the car with the HUD hidden. `night` is the Seme carriageway over the bonnet.

## What you can play

- Lagos traffic to the Seme stop-and-go, then the Benin coast, Hillacondji, and Lomé.
- One fan stop in each country. Pull over for music, a dance, or a local plate, or wave and drive on.
- Pause with P or the Pause button. Restart from the HUD. Lomé shows the day, the meters, the charity sample, and Replay.
- Desktop: WASD or arrows. P pauses. H is the horn. Touch uses the on-screen pedals.

The car is a simplified Mercedes-Benz ML (W166) by Merc_TV, CC BY, painted orange, with the badges removed and the travelling load fitted. The Kenney SUV is the fallback. Change `CAR_MODEL_URL` in `src/vehicle/car-config.ts` to swap the model. Design rights need checking before any public release.

## Layout

| Path | What it is |
| --- | --- |
| `src/characters` | Chidima and Uju: seats, fatigue fields, swap rules (not yet on the wheel) |
| `src/core` | Loop, clock, purse, fuel, health, campaign, save |
| `src/vehicle` | The SUV, arcade driving, keyboard and touch |
| `src/world` | Countries and pump prices, the Lagos–Seme road, traffic, the crowd |
| `src/scenarios` | All 16 scenarios, the small-event pool, the runner |
| `src/ui` | HUD, title, choice cards |
| `tests` | Runner, purse, road clearance, the name check |
| `docs` | Architecture, the vehicle, and `docs/design/driver-swap.md` |

Confidence labels (`Verified`, `Partly verified`, `Design extrapolation`) stay on the scenario data. Real-moment lines are paraphrased. The game does not use a real person's name or face.

Pump prices: 905 CFA/L in Côte d'Ivoire and $5.58 per gallon in Liberia are the verified figures. Benin is the cheap pump and Burkina Faso the dear one, as an ordering. The other local numbers are design extrapolation so a pump has something to print. See `src/world/countries.ts`.

## Done, and next

Done: the project skeleton, the purse and the meter, all 16 scenarios as data, a runner that can finish a border, a checkpoint, and a breakdown, the Lagos departure, and the Seme win and fail.

Not done: the drive after the barrier. Benin, Togo, Burkina Faso, Ghana, Côte d'Ivoire, and Liberia are priced and written, and they are not roads yet.

The seat change is only a stub. Swap works when the car is stopped and clear, and sleeping at the Seme line restores both fatigue values. The wheel does not yet care who is driving. The mechanic is written in `docs/design/driver-swap.md`.

Still to build for the two drivers:

- Per-character state beyond the fields already saved: fatigue that actually drains and recovers, morale
- Swap controller and the five-second shoulder cutscene
- Fatigue on the handling and on the screen (drift under 40, blur and wobble under 15, a warned scare at 0)
- Each driver’s profile layered onto the vehicle
- HUD treatment of both bars, past the single crew chip
- Scenario hooks that force Uju onto a night road and Chidima onto the collapsed Liberia road
- Swap and fatigue lines in the voices, past the one sentence the button says

Recommended next build for the road: the Benin leg. From the lifted barrier, a driveable road to the Togo line, using the runner for scenario 2 (the bag search: open everything yourself) and the first pool events (a man with no badge, a 400 CFA village toll). The Lagos scene already shows the pattern: one corridor, one height function, cards for the desks.
