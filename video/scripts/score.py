"""The film's sound, written from the same timings as the pictures: python3 scripts/score.py

Nothing is sampled or licensed. A tanpura-like drone on D, a soft pad, sparse santoor-like plucks, and
Purna's own sounds (the flame, the bell from the LEFT channel, a tick when a lamp lights), all made
here with numpy, plus the narration from public/vo. The music dips under every spoken line.
Writes public/mix.wav (48 kHz stereo), which the film plays and scripts/build.mjs muxes in.
"""
import json
from pathlib import Path
import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt, resample_poly

ROOT = Path(__file__).resolve().parent.parent
SR, FPS = 48000, 30
LEAD, GAP, PAD = 0.3, 0.22, 0.45  # the same numbers as src/lib.ts
rng = np.random.default_rng(11)

scenes = json.loads((ROOT / "src/script.json").read_text())["scenes"]
voice = json.loads((ROOT / "src/voice.json").read_text())

# --- the timeline, exactly as the film computes it ---
start, lines, t = {}, {}, 0.0
for sc in scenes:
    rows, x = [], LEAD
    for d in voice[sc["id"]]["lines"]:
        rows.append((x, x + d)); x += d + GAP
    dur = np.ceil(max(sc["min"], rows[-1][1] + PAD) * FPS) / FPS
    start[sc["id"]], lines[sc["id"]] = t, rows
    t += dur
TOTAL = t
N = int((TOTAL + 2.5) * SR)
text = {sc["id"]: sc["vo"] for sc in scenes}
def cue(s, i, f=0.0): a, b = lines[s][i]; return start[s] + a + (b - a) * f
def at(s, i, phrase):
    a, b = lines[s][i]; tx = text[s][i]; return start[s] + a + (b - a) * max(0, tx.find(phrase)) / len(tx)

def lp(x, hz, o=2): return sosfilt(butter(o, hz, "low", fs=SR, output="sos"), x)
def hp(x, hz, o=2): return sosfilt(butter(o, hz, "high", fs=SR, output="sos"), x)
def env(n, a, r):
    e = np.exp(-np.arange(n) / (r * SR)); k = max(int(a * SR), 1); e[:k] *= np.linspace(0, 1, k); return e
def tone(hz, n, ph=0.0): return np.sin(2 * np.pi * hz * np.arange(n) / SR + ph)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
music = np.zeros((N, 2)); fx = np.zeros((N, 2))
def put(buf, at_s, x, gain=1.0, pan=0.0):
    i = int(at_s * SR)
    if i < 0 or i >= len(buf): return
    x = x[: len(buf) - i]
    l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
    buf[i:i + len(x), 0] += x * gain * l * 1.414; buf[i:i + len(x), 1] += x * gain * r * 1.414

# --- tanpura: Pa, Sa', Sa', Sa plucked in a slow cycle; each string buzzes as it rings (jawari) ---
def string(m, d=4.5):
    n = int(d * SR); a = np.arange(n) / SR; x = np.zeros(n)
    for h in range(1, 14):
        buzz = np.clip(a * 1.2, 0, 1) * (0.6 if h > 4 else 0.25)
        x += tone(hz(m) * h * (1 + 0.0004 * h), n, rng.random() * 6) * (1 / h ** 1.1) * (0.4 + buzz)
    return lp(x * env(n, 0.01, 1.6), 3200)
CYCLE = [45, 50, 50, 38]  # A2, D3, D3, D2
k, tt = 0, 0.0
strings = {m: string(m) for m in set(CYCLE)}
while tt < TOTAL + 1:
    put(music, tt, strings[CYCLE[k % 4]], 0.028, pan=[-0.3, 0.2, 0.35, -0.1][k % 4])
    tt += 1.05 if k % 4 != 3 else 1.6; k += 1

# --- pad: four warm chords over D (D, Bm, G, A), each a soft stack of detuned sines ---
BAR = 6.4
CH = [[50, 57, 62, 66], [47, 54, 59, 62], [43, 55, 59, 62], [45, 52, 57, 61]]
for b in range(int(TOTAL / BAR) + 1):
    n = int((BAR + 2) * SR); a = np.arange(n) / SR
    e = np.minimum(1, a / 2) * np.minimum(1, (BAR + 2 - a) / 2)
    x = sum(tone(hz(m) * d, n) * (0.5 if m < 50 else 0.3) for m in CH[b % 4] for d in (0.997, 1.003))
    put(music, b * BAR, lp(x * e, 1100), 0.022)

# --- santoor-like plucks: sparse in the opening, fuller through the Lens and the achievements ---
def pluck(m, v=1.0):
    n = int(1.6 * SR); f = hz(m)
    x = tone(f, n) + 0.5 * tone(f * 2.01, n) + 0.2 * tone(f * 3.02, n) + 0.12 * tone(f * 4.1, n)
    x += 0.6 * tone(f * 1.003, n)  # the doubled string
    return x * env(n, 0.002, 0.35) * v
PENTA = [62, 64, 66, 69, 71, 74, 76, 78, 81]
busy = [(start["task"], start["glasses"]), (start["asked"], start["try"])]
step = 60 / 84 / 2
for i in range(int(start["title"] / step), int((start["close"] - 0.4) / step)):
    tt = i * step
    dense = any(a <= tt < b for a, b in busy)
    if i % 8 in ((0, 3, 5) if dense else (0, 5)):
        put(music, tt, pluck(PENTA[(i * 5 + i // 8) % len(PENTA)], 0.9 if i % 8 == 0 else 0.6), 0.03, pan=0.3 * np.sin(i))

# --- a soft heartbeat under the hook ---
def thump():
    n = int(0.45 * SR); f = 46 + 60 * np.exp(-np.arange(n) / (0.03 * SR))
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 0.003, 0.13)
for i in range(1, int(start["title"] / 0.8)):
    if i % 2 == 0: put(music, i * 0.8, thump(), 0.16)

# --- Purna's own sounds ---
def flame():
    n = int(1.2 * SR); a = np.arange(n) / n
    x = lp(hp(rng.standard_normal(n), 120), 900) * np.sin(np.pi * a) ** 2 * 0.6 + tone(110, n) * env(n, 0.05, 0.4) * 0.5
    return x
def bell():
    n = int(4 * SR); f0 = hz(81)
    return sum(tone(f0 * r, n) * g * env(n, 0.002, d) for r, g, d in ((1, 1, 1.4), (2.76, 0.5, 0.7), (5.4, 0.25, 0.35), (0.5, 0.35, 1.8)))
def tick(m=86):
    n = int(0.5 * SR); return tone(hz(m), n) * env(n, 0.001, 0.08) + 0.4 * tone(hz(m) * 2.4, n) * env(n, 0.001, 0.04)
def whoosh(d=0.8):
    n = int(d * SR); a = np.arange(n) / n
    return lp(hp(rng.standard_normal(n), 400), 2600) * np.sin(np.pi * a) ** 2
# every scene change has its own sound, centred on the cut (each scene's "into" in src/script.json)
for sc in scenes[1:]:
    k, t0 = sc.get("into", "cut"), start[sc["id"]]
    if k == "cut": continue
    w = whoosh(0.9); m = len(w); i = int((t0 - 0.45) * SR)
    if k == "sweep":   # right to left, as the light travels
        fx[i:i + m, 0] += w * np.linspace(0.2, 1, m) * 0.05; fx[i:i + m, 1] += w * np.linspace(1, 0.2, m) * 0.05
    elif k == "seam":  # the halves meet in the middle, then part
        fx[i:i + m, 0] += w * 0.04; fx[i:i + m, 1] += w * 0.04
    elif k == "iris":  # the frame closes on a flame
        put(fx, t0 - 0.2, flame(), 0.07)
    elif k == "lift":  # the page lies down
        put(fx, t0 - 0.45, lp(w, 900), 0.06)
for i in range(9):  # a lamp lights by each name in the credits
    put(fx, start["thanks"] + 0.95 + i * 0.32 + 0.1, tick(84 + (i % 4) * 2), 0.035, pan=-0.6 + (i % 3) * 0.6)
put(fx, start["title"] + 0.25, flame(), 0.12)
put(fx, start["close"] + 0.2, flame(), 0.12)
put(fx, at("hint", 0, "a soft bell"), bell(), 0.10, pan=-0.95)  # the bell rings from the left
for i in range(9):  # nine lamps light as the replies are counted
    put(fx, cue("asked", 2) - 0.2 + (i + 0.5) * 1.6 / 9, tick(86 + (i % 3) * 3), 0.05, pan=0.8 - i * 0.2)
T0, STEP = start["try"] + 1.3, 0.42
for i in range(6): put(fx, T0 + i * STEP + 0.21, tick(88), 0.05, pan=0.5 - i * 0.18)
for i in range(9): put(fx, start["changed"] + cue("changed", 1) - start["changed"] - 0.3 + i * ((cue("changed", 2) + 0.6 - cue("changed", 1) + 0.3) / 9), tick(93), 0.03)

# --- the narration, and the music dipping under it ---
vo = np.zeros(N)
for sc in scenes:
    x, sr = sf.read(ROOT / f"public/vo/{sc['id']}.wav", dtype="float32")
    if x.ndim > 1: x = x.mean(axis=1)
    if sr != SR: x = resample_poly(x, SR, sr)
    i = int(start[sc["id"]] * SR); vo[i:i + len(x)] += x[: N - i]
duck = np.ones(N)
for s in lines:
    for a, b in lines[s]:
        i0, i1 = int((start[s] + a - 0.15) * SR), int((start[s] + b + 0.25) * SR); duck[max(0, i0):i1] = 0.45
duck = np.convolve(duck, np.ones(int(0.25 * SR)) / int(0.25 * SR), mode="same")
fade = np.ones(N); e = int(TOTAL * SR); fade[e:] = 0; fade[e - int(2.5 * SR):e] = np.linspace(1, 0.35, int(2.5 * SR))
mix = (music * duck[:, None] * fade[:, None]) + fx + np.stack([vo, vo], axis=1) * 0.9
mix = mix[: int((TOTAL + 0.05) * SR)]
mix /= max(1e-9, np.abs(mix).max()) / 0.89
sf.write(ROOT / "public/mix.wav", mix.astype(np.float32), SR, subtype="PCM_16")
print(f"mix.wav {TOTAL:.2f} s")
