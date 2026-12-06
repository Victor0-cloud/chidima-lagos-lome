"""Original 'Chidima Highway Highlife' — synthesized from scratch (no samples, no third-party audio).
Karplus-Strong guitars, synth bass, organ pad, gankogui-style bell, shaker, kick, rimshot. 116 BPM, G major."""
import numpy as np, sys
SR = 44100
BPM = 116
BEAT = 60 / BPM
STEP = BEAT / 4
rng = np.random.default_rng(7)

def note_hz(n):  # MIDI
    return 440.0 * 2 ** ((n - 69) / 12)

def ks_pluck(freq, dur, bright=0.5, decay=0.996):
    n = int(SR * dur)
    period = max(2, int(SR / freq))
    buf = rng.uniform(-1, 1, period)
    # soften initial excitation
    buf = np.convolve(buf, np.ones(3) / 3, mode='same') * (0.6 + 0.4 * bright)
    out = np.empty(n)
    idx = 0
    for i in range(n):
        out[i] = buf[idx]
        nxt = (idx + 1) % period
        buf[idx] = decay * (0.5 * (buf[idx] + buf[nxt]) * (1 - bright * 0.1) + buf[idx] * bright * 0.05)
        idx = nxt
    env = np.minimum(1, np.arange(n) / (0.002 * SR))
    return out * env

def ks_fast(freq, dur, decay=0.995):
    # vectorised-ish KS via block processing for speed
    n = int(SR * dur)
    period = max(2, int(round(SR / freq)))
    buf = rng.uniform(-1, 1, period)
    buf = np.convolve(buf, np.ones(4) / 4, mode='same')
    out = np.zeros(n)
    pos = 0
    while pos < n:
        m = min(period, n - pos)
        out[pos:pos + m] = buf[:m]
        nb = decay * 0.5 * (buf + np.roll(buf, -1))
        buf = nb
        pos += period
    env = np.minimum(1, np.arange(n) / (0.002 * SR))
    return out * env

def bass_note(freq, dur):
    n = int(SR * dur)
    t = np.arange(n) / SR
    s = np.sin(2 * np.pi * freq * t) + 0.35 * np.sin(4 * np.pi * freq * t) + 0.12 * np.sin(6 * np.pi * freq * t)
    env = np.exp(-t * 3.2) * np.minimum(1, t / 0.006)
    return s * env

def organ(freqs, dur):
    n = int(SR * dur)
    t = np.arange(n) / SR
    s = np.zeros(n)
    for f in freqs:
        s += np.sin(2 * np.pi * f * t) + 0.4 * np.sin(4 * np.pi * f * t) + 0.15 * np.sin(8 * np.pi * f * t)
    trem = 1 + 0.08 * np.sin(2 * np.pi * 5.5 * t)
    env = np.minimum(1, t / 0.08) * np.minimum(1, (dur - t) / 0.12)
    return s * env * trem / len(freqs)

def bell(freq, dur=0.35):
    n = int(SR * dur)
    t = np.arange(n) / SR
    s = np.sin(2 * np.pi * freq * t) + 0.5 * np.sin(2 * np.pi * freq * 2.76 * t) + 0.25 * np.sin(2 * np.pi * freq * 5.4 * t)
    return s * np.exp(-t * 14)

def shaker(dur=0.06, amp=1.0):
    n = int(SR * dur)
    x = rng.normal(0, 1, n)
    x = x - np.concatenate([[0], x[:-1]])  # crude high-pass
    t = np.arange(n) / SR
    return x * np.exp(-t * 60) * amp

def kick(dur=0.3):
    n = int(SR * dur)
    t = np.arange(n) / SR
    f = 50 + 70 * np.exp(-t * 30)
    ph = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(ph) * np.exp(-t * 9)

def rim(dur=0.08):
    n = int(SR * dur)
    t = np.arange(n) / SR
    return (np.sin(2 * np.pi * 1700 * t) * 0.7 + rng.normal(0, 0.15, n)) * np.exp(-t * 70)

# chords in G major (midi roots)
G, C, D, Em, Am = 55, 48, 50, 52, 57
TRIADS = {
    'G': [55, 59, 62], 'C': [48, 52, 55], 'D': [50, 54, 57], 'Em': [52, 55, 59], 'Am': [45, 48, 52],
}
A_PROG = ['G', 'C', 'D', 'G'] * 2
B_PROG = ['Em', 'C', 'G', 'D', 'Em', 'Am', 'D', 'D']
structure = [('intro', ['G', 'C', 'D', 'G'])] + [('A', A_PROG)] * 2 + [('B', B_PROG)] + [('A', A_PROG)] * 2 + [('outro', ['G', 'C', 'D', 'G'])]

bars = sum(len(p) for _, p in structure)
total = int(SR * (bars * 4 * BEAT + 2))
L = np.zeros(total)
R = np.zeros(total)

def place(sig, t0, gl, gr):
    i = int(t0 * SR)
    j = min(total, i + len(sig))
    L[i:j] += sig[:j - i] * gl
    R[i:j] += sig[:j - i] * gr

BELL_PAT = [1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 0, 1, 1, 0, 1, 0]
# Highlife guitar 1 (high, interlocking 16ths): chord tone index per step, None = rest
GTR1 = [2, None, 1, 2, None, 0, 1, None, 2, None, 1, 2, None, 1, 0, None]
GTR2 = [None, 0, None, None, 1, None, None, 0, None, 1, None, None, 0, None, None, 2]
BASS = [(0, 0), (3, 0), (6, 7), (8, 0), (11, 7), (14, 5)]  # (step, semitone offset)
PENTA = [67, 69, 71, 74, 76, 79, 81]
MELODY = [  # (step within 2 bars, penta index, length steps)
    (0, 4, 3), (4, 3, 2), (6, 2, 2), (8, 3, 4), (14, 4, 2), (16, 5, 3), (20, 4, 2), (22, 3, 2), (24, 2, 6),
]

t = 0.0
bar_i = 0
for section, prog in structure:
    for k, ch in enumerate(prog):
        tri = TRIADS[ch]
        bar_t = t
        full = section in ('A', 'B')
        for s in range(16):
            st = bar_t + s * STEP
            swing = STEP * 0.12 if s % 2 else 0
            st += swing
            if BELL_PAT[s]:
                place(bell(1046 if s % 4 == 0 else 880) * 0.10, st, 0.75, 0.45)
            place(shaker(amp=0.5 if s % 4 == 2 else 0.3) * 0.05, st, 0.4, 0.7)
            if section != 'intro' or k >= 2:
                if GTR1[s] is not None:
                    f = note_hz(tri[GTR1[s]] + 12)
                    place(ks_fast(f, STEP * 3, 0.993) * 0.22, st, 0.45, 0.85)
            if full and GTR2[s] is not None:
                f = note_hz(tri[GTR2[s]])
                place(ks_fast(f, STEP * 4, 0.994) * 0.2, st, 0.85, 0.45)
            if section != 'intro':
                if s in (0, 8):
                    place(kick() * 0.45, st, 0.7, 0.7)
                if s in (4, 12):
                    place(rim() * 0.25, st, 0.6, 0.6)
        if section != 'intro':
            root = tri[0] - 12
            for step, off in BASS:
                place(bass_note(note_hz(root + off), STEP * 2.6) * 0.32, bar_t + step * STEP, 0.7, 0.7)
            place(organ([note_hz(n) for n in tri], 4 * BEAT) * 0.10, bar_t, 0.6, 0.6)
        if section == 'B' or (section == 'A' and bar_i % 16 >= 8):
            if k % 2 == 0:
                for step, pi, ln in MELODY:
                    f = note_hz(PENTA[pi])
                    place(ks_fast(f, STEP * (ln + 2), 0.997) * 0.24, bar_t + step * STEP, 0.6, 0.6)
        t += 4 * BEAT
        bar_i += 1

from scipy.signal import butter, sosfilt
sos = butter(4, 8500, 'low', fs=SR, output='sos')
L = sosfilt(sos, L); R = sosfilt(sos, R)
mix = np.stack([L, R], axis=1)
# gentle soft clip + normalise
mix = np.tanh(mix * 1.4) / np.tanh(1.4)
mix /= np.max(np.abs(mix)) * 1.12
fade = int(SR * 1.5)
mix[-fade:] *= np.linspace(1, 0, fade)[:, None]
import wave
out = sys.argv[1]
with wave.open(out, 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((mix * 32767).astype('<i2').tobytes())
print('seconds', len(mix) / SR)
