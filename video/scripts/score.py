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

import sys; sys.path.insert(0, str(Path(__file__).resolve().parent))
from script import load
_cfg, research = load(); scenes = _cfg["scenes"]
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
def catch(m):
    """A wick catching: a short breath of flame, and under it one soft note, so a row of lamps lighting is a phrase."""
    n = int(1.1 * SR)
    x = lp(hp(rng.standard_normal(n), 300), 2400) * env(n, 0.004, 0.07) * 0.5
    x += (tone(hz(m), n) + 0.35 * tone(hz(m) * 2.0, n) + 0.12 * tone(hz(m) * 3.01, n)) * env(n, 0.003, 0.28) * 0.5
    return x
def bell():
    n = int(4 * SR); f0 = hz(81)
    return sum(tone(f0 * r, n) * g * env(n, 0.002, d) for r, g, d in ((1, 1, 1.4), (2.76, 0.5, 0.7), (5.4, 0.25, 0.35), (0.5, 0.35, 1.8)))
def tick(m=86):
    n = int(0.5 * SR); return tone(hz(m), n) * env(n, 0.001, 0.08) + 0.4 * tone(hz(m) * 2.4, n) * env(n, 0.001, 0.04)
def whoosh(d=0.8):
    n = int(d * SR); a = np.arange(n) / n
    return lp(hp(rng.standard_normal(n), 400), 2600) * np.sin(np.pi * a) ** 2
def scratch():
    n = int(0.11 * SR); a = np.arange(n) / n
    return lp(hp(rng.standard_normal(n), 1800), 5200) * np.sin(np.pi * a) ** 1.5
def swell(notes, d=5.0):
    """A warm chord that opens slowly and rings out: for the name, and for the table made whole."""
    n = int(d * SR); a = np.arange(n) / SR
    e = np.minimum(1, a / 0.9) * np.exp(-np.maximum(0, a - 0.9) / (d * 0.32))
    x = sum(tone(hz(m) * k, n, rng.random() * 6) * (0.5 if m < 55 else 0.32) for m in notes for k in (0.998, 1.002))
    return lp(x * e, 1500)
S = lambda scene, sec: start[scene] + sec      # a scene's own clock, as the scene files use it
local = lambda scene, absolute: absolute - start[scene]

# the light dips between chapters (each scene's "into" in src/script.json): a low breath across the dark
for sc in scenes[1:]:
    if sc.get("into", "cut") != "dip": continue
    w = lp(whoosh(1.1), 700); put(fx, start[sc["id"]] - 0.55, w, 0.07)

# hook: the right-hand lamps catch one by one (src/scenes/Hook.tsx)
t_num = local("hook", at("hook", 0, "about four"))
for k, x in enumerate([0.15, t_num - 0.2, t_num + 0.5, t_num + 1.2, t_num + 1.9, t_num + 2.5]):
    put(fx, S("hook", x), catch(PENTA[k % 5]), 0.07, pan=0.25 + 0.1 * k)
# title: one flame, then the name (src/scenes/Title.tsx)
put(fx, S("title", 0.3), flame(), 0.12, pan=-0.4)
put(music, S("title", 0.8), swell([38, 50, 57, 62, 66]), 0.03)
# paper: the pencil crosses out the right half of the sheet (src/scenes/Paper.tsx)
marks = json.loads((ROOT / "src/stage/meta/paper.json").read_text())["paper"]["marks"]
crosses = sum(1 for u, v, whole in marks if whole == 1 and u > 0.52)
l1 = local("paper", cue("paper", 1))
for k in range(crosses):
    put(fx, S("paper", 1.0 + (k / crosses) * (l1 - 1.6)), scratch(), 0.035, pan=0.35)
# lift: the points of light land as lamps, left to right (src/scenes/Lift.tsx)
hero = json.loads((ROOT / "src/stage/meta/hero.json").read_text())
n_lamps = len(hero["lamps"]) + len(hero["chipped"])
put(fx, S("lift", 1.2), lp(whoosh(1.3), 1400), 0.05)
for k in range(n_lamps):
    put(fx, S("lift", 2.3 + (k / n_lamps) * 1.5), tick(74 + (k * 5) % 12), 0.022, pan=-0.8 + 1.6 * k / max(1, n_lamps - 1))
# task: each circle lands with a soft tick; the lit lamp gets the catch (src/scenes/Task.tsx)
put(fx, at("task", 1, "This one") + 0.25, catch(PENTA[2]), 0.07, pan=0.1)
put(fx, at("task", 1, "pinch") + 0.25, tick(81), 0.03, pan=-0.1)
put(fx, at("task", 2, "broken") + 0.25, tick(77), 0.035, pan=-0.05)
put(fx, at("task", 2, "See") + 0.2, tick(84), 0.03, pan=0.5)
# why: a tick as each reason appears (src/scenes/Why.tsx)
for k, x in enumerate([cue("why", 1), cue("why", 2), cue("why", 3) + 0.3, at("why", 3, "a bell")]):
    put(fx, x, tick(79 + k * 2), 0.028, pan=-0.4 + 0.3 * k)
# hint: the bell rings from the left
put(fx, at("hint", 0, "a soft bell"), bell(), 0.10, pan=-0.95)
# report: the ring steps to each tile as it is named (src/scenes/Report.tsx)
for k, word in enumerate(["left and right", "chipped lamps", "search order", "head turn"]):
    put(fx, at("report", 0, word) - 0.1, tick(79 + k * 2), 0.028, pan=0.35)
# glasses: three reasons, three notes
for k, x in enumerate([cue("glasses", 0) + 0.7, cue("glasses", 1), cue("glasses", 2)]):
    put(fx, x, tick(81 + k * 2), 0.03, pan=-0.5 + 0.5 * k)
# asked: one lamp per reply (src/scenes/Asked.tsx), counted from src/research.json
r = len(research["people"])
for k in range(r):
    put(fx, cue("asked", 2) + (k / r) * 1.3, tick(86 + (k % 3) * 3), 0.045, pan=0.8 - 1.6 * k / max(1, r - 1))
# changed: each card lights as it is named, the rest as the count is spoken (changeTimes in src/scenes/Changed.tsx)
said, l2, late = text["changed"][1], cue("changed", 2), 0
for c in research["changes"]:
    key = c["text"][:13]
    if key in said: x = at("changed", 1, key) + 0.1
    else: x = l2 + 0.05 + (late / max(1, len(research["changes"]))) * 0.9; late += 1
    put(fx, x, tick(93), 0.03)
# research: a lamp by each theme of the reading (src/scenes/Research.tsx), when that scene is in the cut
groups = research["sources"]["groups"] if "research" in start else []
for k in range(len(groups)):
    put(fx, S("research", 1.1 + k * min(0.55, 3.6 / max(1, len(groups)))), tick(81 + (k % 3) * 2), 0.03, pan=0.3 + 0.08 * k)
# thanks: research, feedback and engineering meet in one lamp, then a lamp lights by each name (src/scenes/Thanks.tsx)
put(fx, cue("thanks", 0) + 1.6, catch(PENTA[0]), 0.08, pan=0.35)
t_cr = cue("thanks", 1) + 0.5
for k in range(r):
    put(fx, t_cr + k * min(0.28, 3.4 / r), tick(84 + (k % 4) * 2), 0.035, pan=-0.6 + (k % 3) * 0.6)
# built: the site alone, then the shared engine and everything on it (src/scenes/Built.tsx)
put(fx, cue("built", 1) + 0.2, tick(88), 0.035, pan=0.4)
put(fx, at("built", 1, "Change the engine"), catch(PENTA[0] - 12), 0.07, pan=0.4)
# try: the six clicks in the recording of the site (TRY_CLICKS in src/scenes/Try.tsx)
for k, f in enumerate([29, 46, 63, 80, 97, 114]):
    put(fx, S("try", 0.4 + f / 30), tick(88), 0.05, pan=0.55 - k * 0.07)
# close: every lamp, the right side first, then the left; the phrase climbs and lands on the tonic (src/scenes/Close.tsx)
l1 = lines["close"][0][1] + 0.1                       # the end of "Purna means whole", as in Close.tsx
for k in range(6): put(fx, S("close", 0.2 + k * 0.13), catch(PENTA[k % 5]), 0.06, pan=0.3 + 0.08 * k)
for k in range(6): put(fx, S("close", l1 - 0.15 + k * 0.2), catch(PENTA[3 + k]), 0.07, pan=-0.3 - 0.08 * k)
put(music, S("close", l1 + 0.9), swell([38, 45, 50, 57, 62, 66, 69], 5.0), 0.034)
put(fx, S("close", TOTAL - start["close"] - 1.75), catch(PENTA[0]), 0.05)   # the last card: who made it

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
        i0, i1 = int((start[s] + a - 0.15) * SR), int((start[s] + b + 0.25) * SR); duck[max(0, i0):i1] = 0.38
duck = np.convolve(duck, np.ones(int(0.25 * SR)) / int(0.25 * SR), mode="same")
fade = np.ones(N); e = int(TOTAL * SR); k_ = int(1.3 * SR); fade[e:] = 0; fade[e - k_:e] = np.linspace(1, 0, k_) ** 1.5
mix = (music * duck[:, None] + fx) * fade[:, None] + np.stack([vo, vo], axis=1) * 0.9
mix = mix[: int((TOTAL + 0.05) * SR)]
# Loud enough for the web (about -15 LUFS): lift everything, and hold the few peaks that would clip with a
# limiter that looks 5 ms ahead, so no word is ever cut off square.
from scipy.ndimage import minimum_filter1d, uniform_filter1d
mix *= 0.89 / max(1e-9, np.abs(mix).max()) * 10 ** (5.0 / 20)
peak = np.abs(mix).max(axis=1); CEIL = 0.84
g = np.minimum(1.0, CEIL / np.maximum(peak, 1e-9))
w = int(0.005 * SR)
g = uniform_filter1d(minimum_filter1d(g, 2 * w + 1), w)            # the gain is already down when the peak arrives
rel = np.exp(-1 / (0.12 * SR))
for i in range(1, len(g)):                                         # and comes back up slowly
    if g[i] > g[i - 1]: g[i] = min(g[i], g[i - 1] * rel + (1 - rel))
mix *= g[:, None]
mix = np.clip(mix, -CEIL, CEIL)
sf.write(ROOT / "public/mix.wav", mix.astype(np.float32), SR, subtype="PCM_16")
print(f"mix.wav {TOTAL:.2f} s")
