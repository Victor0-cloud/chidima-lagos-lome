# Chidima the car: loading and gear

Design notes for the launch build of Chidima (West African road-trip, three.js, a separate project). This is inspiration from public footage of Michael Ohazurume / YouTube [@michaelspyder](https://www.youtube.com/@michaelspyder) packing an orange ML 350 for a Lagos-across-Africa trip. It is not a copy of his likeness, his name, his channel branding, sponsor decals, or the real vehicle's personal name.

**Hard rules**

- Do not modify Ride Danfo code or files. Do not deploy or publish.
- In-game vehicle name: **Chidima the car**. Driver: **Chidima Anudu**. Passenger: **Uju**. Never use the real vehicle's personal name.
- No Mercedes logo until permission is granted. No face, channel logo, stickers, or sponsor names (including wrap-house and battery-sponsor marks seen on the real car).
- Satellite internet appears in-game as a generic, unbranded cabin terminal / kit. Do not use a real satellite-internet brand name or logo on the model, UI, or box art.
- Launch scope only: Lagos departure plus the original 16 scenarios, seven countries (Nigeria, Benin, Togo, Burkina Faso, Ghana, Côte d'Ivoire, Liberia). No deferred-country content.
- Details marked **not confirmed** were not clearly visible or audible in the sources below. Do not treat them as footage-accurate.

Footage on the box was already present from earlier research (low-resolution shorts plus some 360 files, plus contact sheets in `/workspace/chidima-footage/sheets/` and picks in `/workspace/chidima-footage/pick/`). No new videos were downloaded for this pass. Web checks were used only to keep the public URLs.



**Preview note.** The hanging dish inside the cabin is a stylised choice. The footage reviewed for this note did not show a dish mounted in the cabin. The preview still hangs a plain unbranded rectangle under the headliner because that is the look asked for. The travelling pose also shows the rear-roof spare, the solar panel, and a packed boot. The packing scene and the inventory system are later build steps, not part of this preview.

---

## 1. Footage-grounded reference notes

### Confirmed

| What | Where it was seen or said | Source |
| --- | --- | --- |
| A full-size spare tyre rides on the **rear roof** of the orange SUV, on a mount the driver points to as “this thing that's holding my tire here.” | Walkaround, especially ~0:52–1:12; also the opening and mid shots of the Paga Day 5 short; Togo search side/front views ~3:04 and ~3:44. | [tUAtmdKS2Dg](https://youtu.be/tUAtmdKS2Dg) (“Thanks to all my sponsors”; on-screen title “Meet My Sponsors”); [FYWGQ9njVic](https://youtu.be/FYWGQ9njVic) (Day 5); [tio5cixGeA8](https://youtu.be/tio5cixGeA8) (Togo border). |
| **Black longitudinal roof rails** run front to back. A carrier or platform at the rear of the roof holds the spare. Exact rack brand, basket-versus-wheel-clamp type, and how the tyre is strapped were not readable. | Day 9 on-road roof-rail shot ~1:08; Togo side view ~3:44; sponsor and Paga exteriors. | [fG_MsGxSGAY](https://youtu.be/fG_MsGxSGAY); [tio5cixGeA8](https://youtu.be/tio5cixGeA8); [tUAtmdKS2Dg](https://youtu.be/tUAtmdKS2Dg). |
| The spare has a **bright yellow / gold painted rim** (black tyre, decorative rim). During the Paga immigration search it is taken down and stands on the ground beside a rectangular **solar panel** and a **black equipment case**. | Day 5, ~0:24–0:28, after earlier shots that still show the spare on the roof. Visual breakdown already logged this. | [FYWGQ9njVic](https://youtu.be/FYWGQ9njVic). Sheet: `sheets/FYWGQ9njVic_00.jpg`. |
| A portable **solar** setup is used on the trip. At the first border the driver tells an official he has “a solar that I'm using to travel.” | Day 1 audio at a Benin-side stop. The panel itself is seen later at Paga (above). | [ZyKb03ksixE](https://youtu.be/ZyKb03ksixE); [FYWGQ9njVic](https://youtu.be/FYWGQ9njVic). |
| A portable **battery / power station** (a real-trip sponsor, named in the walkaround) “powers my Starlink, charge my laptop, charge my cameras.” He used that battery when camped after getting stuck in Côte d'Ivoire. The same name appears as text on the lower rear of the real car during the Togo search. **Do not use that name or mark in the game.** | Sponsor walkaround ~1:20–1:30; Togo bumper/hatch lettering ~1:52–2:00. | [tUAtmdKS2Dg](https://youtu.be/tUAtmdKS2Dg); [tio5cixGeA8](https://youtu.be/tio5cixGeA8). |
| A **STARLINK cardboard box** is among the luggage in the Togo border search, along with hard-shell suitcases, a red holdall or crate, a laptop inside an open case, a woodland-camo duffel, a black clamshell equipment case, a black plastic crate, and a cardboard insert or tray. Officers unpack the boot and some cabin-adjacent bags; the bonnet also goes up for an engine / VIN check. | tio5cixGeA8 search, especially ~1:16–5:20. Box is clearly lettered at ~3:40 and again on the ground ~4:16. Visual breakdown already logged the box. | [tio5cixGeA8](https://youtu.be/tio5cixGeA8). Sheets: `tio5cixGeA8_02.jpg` through `_05.jpg`. Pick: `pick/togo_search.jpg`. |
| **Starlink does not work / is restricted** in Togo and in Burkina Faso. In Togo he buys a local weekly SIM (audio: 4,000 CFA, unlimited for one week) because he cannot rely on the satellite link. | Togo recap ~5:40; Day 4 short; 360° Burkina trip ~54:29–54:46. | [tio5cixGeA8](https://youtu.be/tio5cixGeA8); [Xk6vp4BWX1M](https://youtu.be/Xk6vp4BWX1M); [3fU6Tu_czzk](https://youtu.be/3fU6Tu_czzk). |
| The cabin is **beige / cream**, with a **sunroof**. Laterite roads are sometimes filmed through the open sunroof. Two **round auxiliary driving lights** sit in the lower front bumper. | Interior driving shots in the Togo short ~0:24–0:44 and ~3:20–3:24; lost-on-the-border footage notes in the visual breakdown; front-end stills. | [tio5cixGeA8](https://youtu.be/tio5cixGeA8); [IfxBWPEAFpI](https://youtu.be/IfxBWPEAFpI); [FYWGQ9njVic](https://youtu.be/FYWGQ9njVic); [ejosPQZL4Vk](https://youtu.be/ejosPQZL4Vk). |
| Packing is a real activity, not just a static load. On Day 9 they buy “two new boxes, two bigger boxes,” pack the boot at night (“all our stuffs have entered”), and ask “Have you loaded everything?” before rolling to the Ghana–Côte d'Ivoire border. | Day 9 short, packing ~0:08–0:16 and close-up of the hatch ~0:24–1:28. | [fG_MsGxSGAY](https://youtu.be/fG_MsGxSGAY). |
| Later searches also open the boot or unload gear: Tint Permit wait-out (a searcher goes through the boot); Liberia deposit (luggage opened on a tiled floor); Paga (spare and solar on the ground). | Visual breakdown: tint, deposit, ghana-laissez. | [qdQ1oVWf3As](https://youtu.be/qdQ1oVWf3As); [IdqcSqbiq_0](https://youtu.be/IdqcSqbiq_0); [FYWGQ9njVic](https://youtu.be/FYWGQ9njVic). |

The line “data prices here are over the roof” on Day 4 is only an idiom. It is **not** a description of roof cargo.

### Not confirmed

Mark these as design choices or open questions, not as copies of the footage:

- **Exact rack type** (full basket, platform, or a dedicated spare-wheel clamp) and **how the tyre is tied** (straps, bolts, wheel clamp). The mount is visible as a dark carrier under the tyre; hardware and strap pattern are not readable on the low-resolution stills.
- **Other cargo riding on the roof** beside the spare (jerrycans, soft bags, a tarp). None of these were clearly visible on the roof in the stills reviewed. The solar panel and black case appear on the ground *with* the dismounted spare at Paga, so they may travel on the roof or simply come out of the rear; **roof versus boot for the panel and case is not confirmed.**
- **A Starlink (or similar) dish hanging or suction-mounted inside the cabin.** The owner asked for this, and the car does have a sunroof, a Starlink box in the luggage, and a battery that powers the terminal. In the cabin and 360 stills reviewed here, including Togo interiors that show the sunroof, a hanging dish was **not** clearly visible. Treat an in-cabin mount as a requested game feature, not as a footage-accurate copy.
- **Jerrycans on the roof.** Not seen. Jerrycans already exist in the launch **fuel** design; they belong in a boot or dedicated can slot unless later footage shows otherwise.
- **“Luggage on the seat” as an offence in Côte d'Ivoire.** Earlier scenario research logged this as a verified event from [l2Ftyf9G3b8](https://youtu.be/l2Ftyf9G3b8) (“Day 11: police said luggage on the seat was an offence…”). That file is **not** in the local footage set, and this pass did not re-open the video. Use it as a checkpoint *rule* in launch, and mark the visual as **not re-confirmed here**.

---

## 2. Loaded vehicle visual spec (in-game)

Chidima the car is an orange ML 350-style SUV (W166-like silhouette), already specified on the launch plan: cancer-awareness ribbon on the rear window, **no Mercedes logo**, no sponsor wrap. The loaded look below is the default travelling state from the Lagos send-off onward.

**Roof**

- Black factory-style longitudinal roof rails.
- A simple, unbranded dark metal carrier or platform over the rear roof, holding a full-size spare tyre with a **warm yellow-painted rim** (a game-original paint; do not copy any rim logo from the footage).
- The spare is the only roof item that must always be modelled in the travelling pose.
- Optional, removable roof props, shown only when packed there: a folded or flat portable solar panel, and at most one small soft bag. Do not add a footage-claimed tarp, jerry stack, or branded rack.
- Straps or a wheel clamp should read as generic webbing / a simple clamp, tight by default. When tightness drops, the spare can sit slightly crooked.

**Exterior details that support the load (already in footage, keep unbranded)**

- Two round auxiliary driving lights in the lower front bumper.
- Tinted glass, dark alloys, roof rails.
- Do not model the real plate, the real wrap lettering, or the three-pointed star.

**Boot (cargo area)**

- Beige surround, hatch-up pose for packing and inspections.
- Default kit: two hard-shell suitcases, a soft duffel, a red holdall or shallow crate, one or two cardboard boxes (Day 9 “bigger boxes”), a generic unbranded satellite-kit carton (plain brown box, no brand type), a generic portable power station (dark case, no sponsor name), and a laptop or document bag.
- A woodland-pattern duffel may appear as a story prop in The Camouflage Scare; treat it as an in-game bag, not a copied personal item.

**Cabin**

- Beige-grey headliner, beige seats, left-hand drive, **sunroof**.
- Power station and loose charging leads can sit behind the seats or in the boot, not on the dash as clutter.
- **Cabin terminal (requested, not confirmed hanging in footage):** a generic, unbranded rectangular satellite dish / router. Default stow is in the boot kit. When deployed, it may be set on a rest-stop surface or mounted unobtrusively under or beside the sunroof so the glass can see the sky. Do not badge it. If the mount would block the sunroof camera used in Lost, Out of Petrol, hide or stow it for that shot.

**What never appears**

- Mercedes logo, channel marks, sponsor decals, the real battery-sponsor name, a Starlink logo or wordmark, and any likeness or real-vehicle personal name.

---

## 3. Loading mechanic

### Cargo slots and weight

Use a simple slot-and-weight model, not a full inventory sim.

| Zone | Slots (launch) | Notes |
| --- | --- | --- |
| Roof carrier | 1 required (spare) + 1 optional (solar or a small bag) | High centre of gravity. The spare must be present at departure unless the player has already used it. |
| Boot | 5–6 slots | Preferred legal / tidy zone. Power station, satellite kit, cases, boxes, clothes. |
| Cabin / seats | 2 optional overflow slots | Faster to pack, risky at checkpoints. |
| Fuel cans | 1–2 jerrycan slots (from the fuel system) | Boot or a side can mount. Not a footage-confirmed roof item. |

Suggested **game** mass budget (not measured from footage; label it as a game budget): about 80–100 kg useful roof limit, with the spare taking a large share; a heavier total load (roof + boot + cans + passengers) scales the handling and fuel modifiers below. Show weight as a percentage of a soft limit, then a hard “overloaded” state.

### Pre-departure loading scene (Lagos)

This is part of the Lagos departure, before the drive to the Seme border and scenario 1.

1. Morning send-off staging: Chidima the car is parked, hatch open, spare already on the roof carrier but not yet strapped.
2. The player (or a short directed sequence) fills boot slots first, then optional cabin overflow, then straps the spare.
3. **Uju** nudges a boot-first, tight-strap pack and will remark if something is left on a seat.
4. **Chidima Anudu** can rush the pack: fewer steps, a looser strap, and a higher chance of seat overflow. He is ready to leave sooner.
5. Confirm with a “loaded?” beat (inspired by the Day 9 line “Have you loaded everything?”), then the fuel stop and the road to Seme.

The packed state persists for the whole launch journey, with unpack/repack at inspections, shops, and the orphanage supplies run.

### Weight and handling

Apply modifiers from total mass and from how much of that mass sits on the roof.

- **Fuel use:** higher with a heavier load (stacks with Chidima Anudu’s existing “about 10% more fuel” driving style).
- **Acceleration and top speed:** slightly worse when heavy; more obvious with a roof load.
- **Braking:** longer stopping distance when heavy.
- **Pothole and laterite damage:** a heavy or high load bangs the suspension harder; more health loss on bad surfaces (ties to the curvy-road builder).
- **Rollover / tip risk:** raised by roof load on sharp curves, cambered laterite, and emergency swerves. This should be a scare and a time or health cost, not a frequent total write-off.

### Roof-cargo shifting and straps

- A **strap tightness** value (0–100) starts high after a careful pack, lower after a rushed pack.
- Tightness falls on bad roads, hard braking, and high speed. **Chidima Anudu’s aggressive style** drains tightness faster, especially at night and on laterite. **Uju’s cautious style** drains it slowly and she asks to pull over when it gets low.
- Below about 40: the spare sits visibly crooked; steering gets a slight wobble. Below about 15: Uju (or Chidima, if she is driving) insists on a shoulder stop to re-tie. At 0, on a bad bump, the roof item can shift enough to force a stop or, if ignored, be lost.
- Re-tying uses the same shoulder-stop idea as a driver swap: not while moving, in traffic, or at a checkpoint.

### Checkpoints and customs

Inspections are already in the 16 scenarios. Loading feeds them:

- Officers can ask the hatch open, bags on the ground, and sometimes the spare and solar taken down (Paga pattern) or the bonnet up (Togo pattern).
- **Seat cargo** raises the chance of an extra question or a delay (Côte d'Ivoire packing rule, not re-confirmed in local files).
- Story-sensitive items (the woodland duffel in Togo, the satellite kit carton, undeclared extras) can add a question, a fee, or a time cost. Keep this to the existing scenarios; do not invent new countries.
- After a search, the player must reload and re-strap, or leave with a looser, incomplete load.

### Spare tyre and flats

- The roof spare is the only full-size spare.
- A **flat-tyre event** can trigger on bad laterite, debris, or as a scare after a hard pothole (Liberia roads are the natural place; it can also fire as a rare roadside event in Ghana or Côte d'Ivoire).
- If the spare is present, the fix costs time and leaves the carrier empty until the punctured tyre is repaired at a shop or the next town.
- If the spare is missing (used, left behind after a search, or lost), the player is stuck until a tow, a help contact, or a bought tyre — cash and time.

### Satellite kit, power, and charging

In-game name ideas: “cabin terminal,” “satellite kit,” “dish.” Never a real brand.

- The kit **powers the map, calls, and contacts** when it has a clear sky, a working region, and battery.
- **Restricted or down** in Togo and Burkina Faso (confirmed). In those countries the player must buy a **local SIM / data credit** to keep map updates, calls, and any livestream or donation bonus. That matches the existing “data drought” rule from the Togo research.
- In other launch countries the kit works when deployed and powered, and can fail under trees, in rain, or in a dense city street (soft failures, not a new scenario).
- **Power station** in the boot: drains while the terminal, phones, or a laptop-style map kit are in use. At 0, the terminal drops until charged.
- **Solar panel:** charges the power station when unpacked in daylight at a rest stop, fuel station, or overnight. A slow trickle while driving *if* the panel is on the roof is a game convenience only — **not confirmed** in footage, so keep it modest or omit it for launch.
- Deploy / stow the terminal at stops. A hanging or sunroof mount is allowed as the owner-requested cabin look, with the “not confirmed in footage” note above.

---

## 4. Chidima Anudu versus Uju

These stack on the already designed driver-swap styles (Chidima: faster, thirstier, more police attention, tires faster at night; Uju: precise, cheaper on fuel, less pothole damage, fewer checkpoint stops, slower).

| | Chidima Anudu | Uju |
| --- | --- | --- |
| Packing | Fast, will use seat overflow, looser default straps. | Boot-first, tight straps, refuses to leave if the spare is obviously loose. |
| On the road | Aggressive driving shifts and loosens roof cargo more. | Cautious driving keeps tightness up; she calls out a crooked spare. |
| Inspections | More likely to be searched already; a messy cabin makes it worse. | Tidy boot packing shortens some searches. |
| Voice | “Leave it, we should go.” | “Boot first. If it sits on the seat they will ask.” |

Either character can re-strap, change a tyre, or deploy the terminal. Animations should follow whoever is currently the active driver, with the other helping.

---

## 5. UI / HUD additions

Keep the launch HUD small. Show these as compact icons unless the player opens the kit panel at a stop:

- **Load** — weight as a short bar or “light / loaded / heavy.”
- **Straps** — only appears when tightness is mid or low (warn, then alert).
- **Spare** — present or used.
- **Power** — power-station charge.
- **Link** — satellite / local SIM / offline. Offline greys map live-updates and blocks call-style contact actions until a SIM is bought or the terminal is back.
- At fuel stations, rest stops, border queues and overnight (the same places as free driver swaps): a **Load** panel to move items between boot, cabin, and optional roof, deploy or stow the terminal, and re-strap.

Do not add a clutch, or any Mercedes or satellite-brand marks, to the HUD.

---

## 6. Which of the 16 launch scenarios it touches

The Lagos departure (not one of the 16, but in the launch) is the packing tutorial.

| # | Scenario | How loading appears |
| --- | --- | --- |
| 1 | Eight-Point Border Toll (Benin) | First official looks at the loaded car; optional line about travelling with solar. |
| 2 | The Camouflage Scare (Togo) | Full boot unpack; satellite-kit carton and duffel as search props; reload and re-strap afterwards. Terminal is down in Togo. |
| 3 | Ouagadougou: Rumour vs Road (Burkina Faso) | Terminal restricted; local data is expensive; the car should still look roof-loaded on the savanna road. |
| 4 | The 500-Cedi Laissez-Passer (Ghana) | Spare and solar (and the case) can be taken down for the Paga search. |
| 5 | Crack-Crack: The Octane Mystery (Ghana) | Light touch only (bonnet-up already exists). A heavy load can be a small extra strain, not the point of the scene. |
| 6 | Sticker Shakedown (Ghana) | Possible vehicle / cargo glance at a checkpoint. |
| 7 | Street Food Roulette (Ghana) | Visual only; the parked car stays loaded. |
| 8 | Convoy for Cancer Awareness (Ghana) | Visual: the loaded orange SUV in the convoy. |
| 9 | Solidarity Haircut and a Survivor's Story (Ghana) | Visual only. |
| 10 | The Wrong Colour on the Papers (Côte d'Ivoire) | Papers first; a messy cabin or seat cargo can add delay. |
| 11 | Tint Permit Wait-Out (Côte d'Ivoire) | Boot search already in the footage; seat-cargo rule can fire here if that load is present. |
| 12 | Lost, Out of Petrol, Nearly Dark (Liberia) | Jerrycans and fuel matter; a working map link would have helped and is already down or weak in the bush; sunroof shot should still work. Strong place for a flat or a loose-strap scare on laterite. |
| 13 | The $1,500 Deposit (Liberia) | Customs; luggage opened on a floor, then reloaded. |
| 14 | Monrovia Meet-and-Greet and Sponsor Board (Liberia) | The parked car is on show: roof spare and rails should read clearly in the lot (inspired by the sponsor walkaround, without any real marks). |
| 15 | Orphanage Supplies Run (Liberia) | A second packing beat: add supply bags or sacks to the boot (and only to the cabin if the boot is full). Weight goes up for the return drive. |
| 16 | The Abandoned Hotel Africa (Liberia) | Visual: 3/4 view of the loaded car on the grass. |

No new scenarios and no deferred countries.

---

## 7. Build-sequence placement

The launch plan’s eight steps stay as they are. Loading is not a ninth step. Place it like this:

| Step | What to build for loading |
| --- | --- |
| **1. Foundation and Lagos departure** (primary visual) | Model Chidima the car in its loaded travelling pose (rails, rear-roof spare with yellow rim, packed boot hatch-open pose). Ship the Lagos pre-departure packing scene and persist the load state. |
| **2. Curvy road builder and terrain** | Hook weight and roof load into pothole damage, laterite bump, and rollover / tip risk. Strap tightness drains on bad surfaces. |
| **3. Characters in the car** | Packing, re-strap, tyre-change, and terminal-deploy lines and gestures for Chidima Anudu and Uju. |
| **4. Driver swap and fatigue** | Aggressive versus cautious drain on straps; either character can re-strap or change a tyre at a legal stop. |
| **5. Full fuel system** | Weight modifier on consumption; jerrycan slots share the cargo budget. |
| **6. Scenario engine** (primary systems) | Cargo inventory, checkpoint inspections, spare-used flag, satellite / SIM / offline connectivity, power and solar charging, map and contacts gating. |
| **7. Countries in journey order** | Per-scenario search props and the Togo / Burkina terminal restriction. |
| **8. Launch polish** | Permissions pass: no Mercedes star, no real brand or sponsor marks, no likeness, generic terminal naming, no real-vehicle personal name. |

**Recommendation:** build the loaded-car model and the Lagos packing scene in **step 1** so every later screenshot already shows the roof spare; implement inventory, inspections, the spare, and the terminal in **step 6**; hang the handling hooks in **steps 2, 4 and 5** as those systems come online.

---

## Source list (public links only)

Best references for art and design, in order:

1. [https://youtu.be/tUAtmdKS2Dg](https://youtu.be/tUAtmdKS2Dg) — sponsor walkaround; roof-mounted spare and the tyre mount; battery that powers the satellite terminal, laptop and cameras.
2. [https://youtu.be/FYWGQ9njVic](https://youtu.be/FYWGQ9njVic) — Day 5, Paga: spare on the roof, then yellow-rim spare, solar panel and black case on the ground for a search.
3. [https://youtu.be/tio5cixGeA8](https://youtu.be/tio5cixGeA8) — Togo border search: boot luggage, STARLINK carton, sunroof, roof rails and roof spare, bonnet-up check; audio that the terminal is down in Togo.
4. [https://youtu.be/fG_MsGxSGAY](https://youtu.be/fG_MsGxSGAY) — Day 9 packing the boot with larger boxes; “Have you loaded everything?”; roof rails on the road.

Supporting:

- [https://youtu.be/ZyKb03ksixE](https://youtu.be/ZyKb03ksixE) — Day 1, “a solar that I'm using to travel.”
- [https://youtu.be/Xk6vp4BWX1M](https://youtu.be/Xk6vp4BWX1M) and [https://youtu.be/3fU6Tu_czzk](https://youtu.be/3fU6Tu_czzk) — terminal restricted in Burkina Faso / Togo.
- [https://youtu.be/qdQ1oVWf3As](https://youtu.be/qdQ1oVWf3As), [https://youtu.be/IdqcSqbiq_0](https://youtu.be/IdqcSqbiq_0) — later boot / luggage searches.
- [https://youtu.be/l2Ftyf9G3b8](https://youtu.be/l2Ftyf9G3b8) — earlier research only (seat cargo in Côte d'Ivoire); not re-opened in this pass.
- Channel: [https://www.youtube.com/@michaelspyder](https://www.youtube.com/@michaelspyder)

Local stills used: `/workspace/chidima-footage/sheets/tUAtmdKS2Dg_*.jpg`, `FYWGQ9njVic_00.jpg`, `fG_MsGxSGAY_*.jpg`, `tio5cixGeA8_00.jpg`–`_05.jpg`, and `/workspace/chidima-handoff/visual-breakdown.txt`.
