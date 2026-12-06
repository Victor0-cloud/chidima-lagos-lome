"""Generates the voice clips added by the voice audit (fix/voices-audit) and prints src/audio/voice-map-extra.ts.

Voices match the existing clips (verified by pitch + duration against the shipped files):
  Uju / female fans  -> en-NG-EzinneNeural (median f0 ~190 Hz)      Chidima / male fans / Bayo -> en-NG-AbeoNeural (~115 Hz)
Run: python tools/gen_voice_fixes.py  (needs `pip install edge-tts`, ffmpeg).  Writes mp3s into public/audio/voices.
"""
import asyncio, hashlib, re, subprocess, sys, unicodedata
import edge_tts

OUT = sys.argv[1] if len(sys.argv) > 1 else 'public/audio/voices'
F, M = 'en-NG-EzinneNeural', 'en-NG-AbeoNeural'

def norm(raw: str) -> str:  # mirrors normalizeSpeechKey() in src/audio/voice.ts
    t = re.sub(r'<[^>]+>', ' ', raw)
    t = re.sub(r'^(chidima(\s+anudu)?|uju)\s*:\s*', '', t, flags=re.I)
    t = re.sub(r'\s+\u2014\s+[A-Z][^\u2014]{1,28}$', '', t)
    t = re.sub(r'(\d),(\d)', r'\1\2', t)
    t = re.sub(r'(\d+)\s*/\s*(\d+)\s*L\b', r'\1 of \2 litres', t, flags=re.I)
    t = re.sub(r'(\d+)\s*L\b', r'\1 litres', t, flags=re.I)
    t = unicodedata.normalize('NFD', t)
    t = re.sub(r'[\u0300-\u036f]', '', t)
    t = re.sub(r"[\u2018\u2019']", '', t)
    t = t.lower()
    t = re.sub(r'[^a-z0-9]+', ' ', t).strip()
    return t

# (cast, voice, key text as shown on screen, text to speak, why)
WHEEL = [("Win $10", "Nice spin! +$10 added to your travel purse."), ("Win $20", "Great luck! +$20 travel cash credited cleanly."),
 ("Win $50", "JACKPOT SLICE! +$50 travel boost and cheering Ouagadougou crowd!"),
 ("Lose $10", "Playful toll penalty (-$10, floored at $0)\u2014crowd still awards +15 Awareness Points!"),
 ("Lose $20", "Playful detour fee (-$20, floored at $0)\u2014Chidima and Uju laugh it off!"),
 ("Free gift", "Earned a handcrafted Burkina brass Free Gift in your Inventory!"),
 ("Food voucher", "Earned a Riz Gras Food Voucher stored in your Inventory!"),
 ("Vehicle supplies", "Vehicle Supplies added to Inventory and Chidima tuned +25% health!"),
 ("Bonus awareness points", "Spotlight Bonus! +220 Awareness Points for Cancer & Autism visibility!"),
 ("Mystery reward", "MYSTERY REWARD UNLOCKED! Golden Calabash pin +$30 and +150 Awareness Points!")]
BEACH = ["\u266a C\u00f4te d'Ivoire \u00b7 Assoyam Beach Breeze", "\u266a C\u00f4te d'Ivoire \u00b7 Grand-Bassam Sunset Groove", "\u266a C\u00f4te d'Ivoire \u00b7 Abidjan Zouglou"]

LINES = [
 ('uju', F, "Woooohoooo! Let's go!", None), ('uju', F, "Yeah! More speed!", None), ('uju', F, "Chidima, faster!", None), ('uju', F, "That was amazing!", None),  # (already shipped in 37abfc9)
 ('chidima', M, "Welcome! The road to Ouagadougou. \u2014 Mooré", "Welcome! The road to Ouagadougou."),
 ('chidima', M, "Photo saved permanently to your Travel Memory Album!", None),
 ('chidima', M, "Photo captured in session (local storage is full).", None),
 ('chidima', M, "Vehicle supply kit fitted! Repair +25% applied cleanly.", None),
 ('uju', F, "Food voucher redeemed! +20 Stamina for the road!", None),
 ('uju', F, "Morning. Both of us slept. Chidima the car is still the car.", None),
 ('chidima', M, "Chidima Anudu: Every name on this car is for them.", "Every name on this car is for them."),
 ('chidima', M, "Said as the ribbon wrap comes on.", "Every name on this car is for them."),
]
for label, ann in WHEEL: LINES.append(('friend_m', M, f"{label}! {ann}", None))
for b in BEACH: LINES.append(('friend_f', F, f"Playing {b} at Assoyam Beach!", f"Playing {b.replace(chr(0x266a), '').strip().replace(chr(0xb7), ',')} at Assoyam Beach!"))

async def main():
    entries = {}
    cache = {}
    for cast, voice, shown, spoken in LINES:
        spoken = spoken or shown
        if (voice, spoken) in cache: entries[f"{cast}|{norm(shown)}"] = cache[(voice, spoken)]; continue
        h = hashlib.sha1(f"audit|{voice}|{spoken}".encode()).hexdigest()[:12]
        if shown in ("Woooohoooo! Let's go!", "Yeah! More speed!", "Chidima, faster!", "That was amazing!"):
            h = {"Woooohoooo! Let's go!": "33cffb918efd", "Yeah! More speed!": "c2ad7b7b560c", "Chidima, faster!": "3e72a7101ff9", "That was amazing!": "50c69327f4b2"}[shown]
        else:
            tmp = f"/tmp/{h}.raw.mp3"
            for _ in range(4):
                try: await edge_tts.Communicate(spoken, voice).save(tmp); break
                except Exception as e: print('retry', e); await asyncio.sleep(2)
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", tmp, "-ac", "1", "-ar", "24000", "-b:a", "96k", f"{OUT}/{h}.mp3"], check=True)
        cache[(voice, spoken)] = f"{h}.mp3"
        entries[f"{cast}|{norm(shown)}"] = f"{h}.mp3"
    print("export const VOICE_MANIFEST_EXTRA: Record<string, string | string[]> = {")
    for k, v in entries.items(): print(f"  {k!r}: {v!r},")
    print("};")
asyncio.run(main())
