"""Records Purna's voice: one small MP3 for each line in lines.json (scripts/voice/lines.ts), into web/public/voice.

    npm run voice             records what's missing, and takes away what nothing says any more
    npm run voice -- --all    records everything again

The voice is Kokoro (Apache 2.0), an open model that runs on this computer. Nothing is sent anywhere. README.md says how to get it.
"""
import json, os, re, subprocess, sys
from pathlib import Path

import numpy as np
from kokoro_onnx import Kokoro

HERE = Path(__file__).resolve().parent
FAMILY = HERE.parent.parent
OUT = FAMILY / "web/public/voice"
MODEL = Path(os.environ.get("KOKORO_DIR", HERE / "model"))
RATE = 24000
# Whose voice, for each language, and how fast: a little slower than usual, for someone who's tired or hears less well.
WHO = {"en": ("af_heart", "en-us", 0.9), "es": ("ef_dora", "es", 0.9), "fr": ("ff_siwis", "fr-fr", 0.9), "pt": ("pf_dora", "pt-br", 0.9), "hi": ("hf_alpha", "hi", 0.88)}
PAUSE = 0.3      # between two sentences (seconds)
LOUD = 0.105     # how loud speech is on average, the same for every line (RMS, where 1 is full scale)


def sentences(words: str) -> list[str]:
    """What the voice is given: plain quotes and spaces, one sentence at a time."""
    w = words.replace("’", "'").replace("\u202f", " ").replace("\u00a0", " ").replace("…", ".")
    parts = [p.strip() for p in re.split(r"(?<=[.?!।])\s+", w) if p.strip()]
    return [p if p[-1] in ".?!।" else p + ("।" if re.search(r"[\u0900-\u097f]", p) else ".") for p in parts]


def spoken_part(a: np.ndarray, before=0.03, after=0.09) -> np.ndarray:
    """Without the silence the model leaves at both ends."""
    level = np.abs(a)
    loud = np.where(level > 0.012)[0]
    if not len(loud):
        return a
    a = a[max(0, loud[0] - int(before * RATE)): loud[-1] + int(after * RATE)].copy()
    n = int(0.012 * RATE)
    a[:n] *= np.linspace(0, 1, n)
    a[-n:] *= np.linspace(1, 0, n)
    return a


def level(a: np.ndarray) -> np.ndarray:
    """Every line as loud as every other, and never clipped."""
    frames = a[: len(a) // 480 * 480].reshape(-1, 480)
    rms = np.sqrt((frames**2).mean(1))
    voiced = rms[rms > rms.max() * 0.15]
    a = a * (LOUD / max(1e-6, float(np.sqrt((voiced**2).mean()))))
    peak = float(np.abs(a).max())
    return a * min(1.0, 0.84 / peak)


def main() -> None:
    every = "--all" in sys.argv
    lines = json.loads((FAMILY / ".tmp/voice/lines.json").read_text(encoding="utf-8"))
    model = None
    for group in lines:
        lang, (voice, tongue, speed) = group["lang"], WHO[group["lang"]]
        folder = OUT / lang
        folder.mkdir(parents=True, exist_ok=True)
        want = {l["name"] for l in group["lines"]}
        for old in folder.glob("*.mp3"):
            if old.stem not in want:
                old.unlink()
        made = 0
        for l in group["lines"]:
            file = folder / f"{l['name']}.mp3"
            if file.exists() and not every:
                continue
            if model is None:
                names = [("kokoro-v1.0.onnx", "voices-v1.0.bin"), ("kokoro.onnx", "voices.bin")]
                onnx, voices = next((MODEL / a, MODEL / b) for a, b in names if (MODEL / a).exists())
                model = Kokoro(str(onnx), str(voices))
            parts = []
            for s in sentences(l["words"]):
                audio, rate = model.create(s, voice=voice, speed=speed, lang=tongue)
                assert rate == RATE
                parts += [spoken_part(audio), np.zeros(int(PAUSE * RATE), np.float32)]
            a = level(np.concatenate([*parts[:-1], np.zeros(int(0.1 * RATE), np.float32)])).astype(np.float32)
            subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "f32le", "-ar", str(RATE), "-ac", "1", "-i", "-", "-codec:a", "libmp3lame", "-b:a", "48k", "-map_metadata", "-1", str(file)], input=a.tobytes(), check=True)
            made += 1
        print(f"{lang}: {len(want)} lines, {made} recorded, {sum(f.stat().st_size for f in folder.glob('*.mp3')) / 1024:.0f} KB", flush=True)


main()
