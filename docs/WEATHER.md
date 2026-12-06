# Auto weather

Six states blend smoothly (20–40 s) and change every 2.5–5 minutes of driving:
clear, partly cloudy, overcast, tropical rain, thunderstorm, Harmattan haze.

- **Picking** (`src/weather/weather.ts`, pure): weighted by climate band.
  Coastal Nigeria → Guinea favours rain/storms; inland Burkina Faso and Mali favour clear sky and Harmattan;
  The Gambia and Senegal (Atlantic Sahel) are mostly dry with some showers. A fresh trip always opens sunny or
  partly cloudy in Lagos. Picks are a hash of `(seed, segment index)`, and the weather clock (seed, index,
  blend progress, road wetness) is saved in the trip snapshot, so Continue resumes the same sky.
  The clock only runs while driving.
- **Visuals** (`src/weather/weather-fx.ts`, `src/render/sky-dome.ts`): sky/fog recolour, cloud cover and storm
  decks in the sky shader, one-draw-call instanced rain wrapped around the camera in the vertex shader,
  wet asphalt (lower roughness, darker, stronger reflections) with shader puddle glints, DOM colour grade
  (cool for storms, warm for Harmattan) and lightning flashes. Rain is capped at 7000 drops on desktop and
  2600 on touch devices, scaled down with the adaptive pixel ratio.
- **Audio** (`src/audio/weather-audio.ts`): synthesized WebAudio rain loop and thunder (no audio files).
  Silent when music or voice is muted, ducked to 40% while a character voice line plays.
- **Gameplay**: grip 0.90 in rain, 0.84 in a storm (≈92% acceleration, 84% braking, 94% steering at worst);
  Harmattan thickens fog for lower visibility. HUD pill next to the clock and a short notice on each change.
- **Settings**: Pause → "Auto weather" (default ON; OFF = always sunny), saved as `weatherAuto`.
- **Dev**: `?dev=1` shows an override picker bottom-left; `?dev=1&weather=rain` starts in that state.
  `window.__chidima.setWeather(kind | null, instant)` and `strikeLightning()` for QA.
