# Driver swap

Two original people share Chidima the car. They are not likenesses of anyone real.

- **Chidima Anudu** is the driver the compound sends off: a West African man in his thirties or forties. Experienced, and he drives like it. After the first mention he is Chidima.
- **Uju** is the passenger: an African woman, elegant and warm. She drives when the day has been too long, and she drives more carefully than he does.
- **Chidima the car** is the orange SUV. UI that means the vehicle says “Chidima the car”, so the man and the car are not the same sentence.

Day 1 starts with Chidima in the seat and Uju beside him. Both are fresh (fatigue 100). The Lagos level stores that and will change seats. It does not yet change how the car handles.

How the load sits on Chidima the car, and how each of them would pack it later, is in [vehicle-loading.md](vehicle-loading.md). The preview only shows the packed pose. There is no packing scene yet.

## Where a swap is allowed

| Place | Cost | Outgoing driver |
| --- | --- | --- |
| Fuel station, rest stop, border queue | Free | Small fatigue recovery |
| Overnight | Free | Both return to 100 |
| Shoulder, player pressed Swap | About six minutes on the clock | A smaller recovery. The real game will also play a five-second seat change |
| Moving, in traffic, or at a checkpoint | Blocked | Nothing |

The Swap button is on the HUD now. It refuses the seat change with a line from whoever is speaking, and it performs the data change when the car is stopped and clear. There is no cutscene yet.

## Fatigue

Each driver has a fatigue value from 100 down to 0. It will drain only while that person is driving, faster at night, on a bad surface, and in heat. The passenger recovers slowly. Sleep sets both back to 100.

Planned effects, not applied to the wheel yet:

- Under 40: a little steering drift and a slower response.
- Under 15: blur at the edge of the screen, a micro-sleep wobble, and the other person asks to swap.
- At 0: a scare that can cost car health and morale, and only after a warning.

## Styles

These multipliers live on the profiles and are not layered onto the physics yet.

| | Chidima | Uju |
| --- | --- | --- |
| Top speed | Higher | Lower |
| Acceleration | Faster | Gentler |
| Rough road | Better | Ordinary |
| Fuel | About 10% more | Less |
| Police attention when speeding | Higher | Lower |
| Night fatigue | Faster | Slower |
| Steering | Ordinary | Tighter |
| Braking | Harder | Smoother |
| Pothole damage | Ordinary | Fewer hits |

Uju’s caution also means fewer checkpoint stops once that system exists. Chidima does not get that.

## Forced swaps

Some scenes will put a named person in the seat. The hooks exist as data. Nothing in the sixteen scenarios calls them yet.

- `uju-night` — after Chidima’s long day, Uju drives the night.
- `liberia-collapse` — Chidima takes the collapsed road.

## Still to build

The list in the README under “next” is the rest of this system: the cutscene, fatigue on the handling and the screen, the profiles actually driving the car, voice lines beyond the stub sentences, and the scenario hooks firing on their own.
