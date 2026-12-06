# Audio credits

The driving music is from Ride Danfo, Say's own game, royalty-free. These are copies of the audio only. The Ride Danfo project is not edited.

| File | Where it plays |
| --- | --- |
| `public/audio/music/nigeria-afro-house.ogg` | Lagos and the Nigeria leg, including the run into Seme |
| `public/audio/music/ghana-hot-amapiano.ogg` | The winding road |
| `public/audio/music/ghana-afrobeat.ogg` | Ghana alternate. Add `?music=afrobeat` to use it on the winding road instead of the amapiano track |

The player crossfades when the car leaves Lagos for the hills, and again when the road straightens for the border.

The horn beep in `src/audio/horn.ts` is an original tone, not a recording.

## Visual-upgrade highway playlist (feat/visual-upgrade)

On the open highway the game now plays a rotating playlist, the way Ride Danfo does, opened by Chidima's own signature tune. Short regional loops (under 40 s) play twice before the playlist moves on. Côte beach picks still loop.

| File | Title / licence | Source |
| --- | --- | --- |
| `public/audio/music/chidima-highway-highlife.ogg` | Chidima Highway Highlife, original | Synthesised from scratch by `tools/chidima_highlife.py` (Karplus-Strong guitars, bass, percussion); no samples, no copyrighted material |
| `public/audio/music/nigeria-tidal-atlas.ogg` | Tidal Atlas, Kaino (CC0) | Copied from Ride Danfo `music/nigeria_tidal_atlas.ogg` |
| `public/audio/music/nigeria-wandering-orbit.ogg` | Wandering Orbit, Kaino (CC0) | Copied from Ride Danfo `music/nigeria_wandering_orbit.ogg` |
| `public/audio/music/nigeria-afro-house.ogg` | Afro House, Alex Morgan (CC BY) | Already in Chidima (from Ride Danfo) |
| `public/audio/music/ghana-hot-amapiano.ogg` | Hot Amapiano Beats, Alex Morgan (CC BY) | Already in Chidima (from Ride Danfo) |
| `public/audio/music/nigeria-silver-prism.ogg` | Silver Prism, Kaino (CC0) | Already in Chidima (from Ride Danfo) |

CC BY tracks need the credit line "Music: Alex Morgan (CC BY)" in the game's credits or store listing.

Traffic buses and cars are ports of Ride Danfo's `play.html` vehicle models (already in `src/world/traffic.ts`); no new third-party art.

## MP3 twins (fix/audio)

Every `.ogg` above also ships as an `.mp3` of the same name (ffmpeg libmp3lame, 128 kbps, same licences/credits). The game uses the `.mp3` only when the browser cannot decode Ogg Vorbis.

## Uju's Turbo/Nitro cheer clips

`public/audio/voices/{33cffb918efd,c2ad7b7b560c,3e72a7101ff9,50c69327f4b2}.mp3` are Uju's four boost lines, generated with Microsoft Edge neural TTS (`en-NG-EzinneNeural`, the same voice as Uju's other clips) by `tools/gen_uju_boost_voice.py`, and mapped in `src/audio/voice-map-extra.ts`.
