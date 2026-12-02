# Architecture

Chidima is a Vite + TypeScript + three.js game. Ride Danfo, the reference, ships as one HTML file. That shape cannot hold a tested scenario catalog, so this project splits the same ideas into modules: a slab HUD, split pedals, a steering-mode picker, a terrain height function, and a check that keeps scenery off the asphalt.

```
src/core        loop, clock, purse, fuel, health, campaign meter, save
src/vehicle     procedural SUV, arcade drive, keyboard and touch
src/world       countries and fuel prices, Lagos–Seme road, traffic, crowd
src/scenarios   16 labelled scenarios, the small-event pool, one runner
src/ui          HUD, title, choice cards
src/render      sky clock, facade and road textures
```

The runner is pure. It does not import three.js. A station choice changes cash, the clock, and a clean/costly/stall flag. The Lagos scene asks the runner to open a checkpoint (the man in the vest), a breakdown (health at zero), and the border (eight windows).

The drive clock moves from 7:30 AM at the compound to 5:00 PM at the stop line, from the car's distance. The border event then owns the clock, starting at 5:00 PM.

`roadHeight` stays at grade on the asphalt, including the creek bridge. `groundHeight` drops the land beside that bridge. `rpClearRoads` is the test the scenery uses before it sits down. `rpInBlock` pushes a footprint back inside a block.
