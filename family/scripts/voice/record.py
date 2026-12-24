"""Records Purna's voice: one small MP3 for each line in lines.json (scripts/voice/lines.ts), into web/public/voice.

    npm run voice             records what's missing, and takes away what nothing says any more
    npm run voice -- --all    records everything again
    npm run voice -- gu       one language, or a few

The voice is Kokoro (Apache 2.0), and in Gujarati, which Kokoro doesn't speak, AI4Bharat's Indic-TTS (MIT, indic.py). Both are
open models that run on this computer. Nothing is sent anywhere. README.md says how to get them.
"""
import json, os, re, subprocess, sys
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
FAMILY = HERE.parent.parent
OUT = FAMILY / "web/public/voice"
MODEL = Path(os.environ.get("KOKORO_DIR", HERE / "model"))
INDIC = Path(os.environ.get("INDIC_DIR", HERE / "model-gu"))
RATE = 24000
# Whose voice, for each language, and how fast: a little slower than usual, for someone who's tired or hears less well.
WHO = {"en": ("af_heart", "en-us", 0.9), "es": ("ef_dora", "es", 0.9), "fr": ("ff_siwis", "fr-fr", 0.9), "pt": ("pf_dora", "pt-br", 0.9), "hi": ("hf_alpha", "hi", 0.88), "gu": ("female", "gu", 1.06)}
PAUSE = 0.3      # between two sentences (seconds)
LOUD = 0.105     # how loud speech is on average, the same for every line (RMS, where 1 is full scale)


# Gujarati's voice reads letters only, so a number is given as its word. A side of the table never holds more than these.
GUJARATI = "શૂન્ય એક બે ત્રણ ચાર પાંચ છ સાત આઠ નવ દસ અગિયાર બાર તેર ચૌદ પંદર સોળ સત્તર અઢાર ઓગણીસ વીસ એકવીસ બાવીસ ત્રેવીસ ચોવીસ".split()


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


def kokoro():
    from kokoro_onnx import Kokoro
    names = [("kokoro-v1.0.onnx", "voices-v1.0.bin"), ("kokoro.onnx", "voices.bin")]
    onnx, voices = next((MODEL / a, MODEL / b) for a, b in names if (MODEL / a).exists())
    model = Kokoro(str(onnx), str(voices))

    def say(words: str, voice: str, tongue: str, speed: float) -> np.ndarray:
        audio, rate = model.create(words, voice=voice, speed=speed, lang=tongue)
        assert rate == RATE
        return audio
    return say


def indic():
    import indic as it
    who: dict[str, it.Speaker] = {}

    def say(words: str, voice: str, _tongue: str, speed: float) -> np.ndarray:
        if voice not in who:
            who[voice] = it.Speaker(INDIC, voice)
        w = re.sub(r"\d+", lambda m: GUJARATI[int(m[0])], re.sub(r"[“”()]", " ", words))
        a = who[voice].create(re.sub(r"\s+", " ", w).replace(" ,", ",").strip(), 1 / speed)
        n = round(len(a) * RATE / it.RATE)
        return (np.fft.irfft(np.fft.rfft(a), n) * n / len(a)).astype(np.float32)      # from the model's 22,050 Hz to ours
    return say


def main() -> None:
    every, only = "--all" in sys.argv, [a for a in sys.argv[1:] if not a.startswith("-")]
    lines = json.loads((FAMILY / ".tmp/voice/lines.json").read_text(encoding="utf-8"))
    model = {}
    for group in lines:
        lang, (voice, tongue, speed) = group["lang"], WHO[group["lang"]]
        if only and lang not in only:
            continue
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
            make = indic if lang == "gu" else kokoro
            say = model.get(make) or model.setdefault(make, make())
            parts = []
            for s in sentences(l["words"]):
                parts += [spoken_part(say(s, voice, tongue, speed)), np.zeros(int(PAUSE * RATE), np.float32)]
            a = level(np.concatenate([*parts[:-1], np.zeros(int(0.1 * RATE), np.float32)])).astype(np.float32)
            subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "f32le", "-ar", str(RATE), "-ac", "1", "-i", "-", "-codec:a", "libmp3lame", "-b:a", "48k", "-map_metadata", "-1", str(file)], input=a.tobytes(), check=True)
            made += 1
        print(f"{lang}: {len(want)} lines, {made} recorded, {sum(f.stat().st_size for f in folder.glob('*.mp3')) / 1024:.0f} KB", flush=True)


if __name__ == "__main__":
    main()
