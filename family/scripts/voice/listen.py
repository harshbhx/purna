"""Listens to the recordings and checks that they say their words, with a speech recogniser that has never seen them.

    python3 scripts/voice/listen.py [en es ...]      WHISPER=large-v3-turbo for a slower, better ear
    EAR_DIR=~/omnilingual python3 scripts/voice/listen.py gu

It joins about a dozen lines at a time, in a mixed order, writes down what it hears (Whisper, on this computer), and prints
the lines where what it heard and what was meant are far apart. A person still has to listen to those: the recogniser gets
short words wrong too. README.md says how to get it.
"""
import difflib, json, os, random, re, subprocess, sys, unicodedata
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
FAMILY = HERE.parent.parent
RATE, LONG, GAP = 16000, 27.0, 0.8
NUMBERS = {
    "en": "zero one two three four five six seven eight nine ten", "es": "cero uno dos tres cuatro cinco seis siete ocho nueve diez",
    "fr": "zéro un deux trois quatre cinq six sept huit neuf dix", "pt": "zero um dois três quatro cinco seis sete oito nove dez",
    "hi": "शून्य एक दो तीन चार पांच छह सात आठ नौ दस", "gu": "શૂન્ય એક બે ત્રણ ચાર પાંચ છ સાત આઠ નવ દસ",
}
# Gujarati letters that sound nearly the same to a recogniser that wasn't told the language, and signs it leaves out.
SAME = str.maketrans("ીૂૉૅણળઈઊશષૈઍ", "િુોેનલઇઉસસેએ", "ઁં઼")


def plain(words: str, lang: str) -> list[str]:
    """Words only, small letters, numbers as digits, and the spellings that sound the same written one way."""
    w = unicodedata.normalize("NFC", words.lower().replace("’", "'"))
    if lang == "gu":         # by the letter: it writes some Gujarati in Devanagari, which stands in the same order
        w = re.sub(r"\d+", lambda m: NUMBERS["gu"].split()[int(m[0])], w)
        w = "".join(chr(ord(c) + 0x180) if 0x900 <= ord(c) <= 0x97F else c for c in w).translate(SAME)
        return re.findall(r"[\u0a80-\u0aff]", w)
    w = w.replace("ज़", "ज").replace("फ़", "फ").replace("क़", "क").replace("ख़", "ख").replace("ढ़", "ढ").replace("ड़", "ड").replace("़", "").replace("ँ", "ं").replace("ये", "ए")
    out = re.sub(r"[^\w\s\u0900-\u097f']|[।_]", " ", w).split()
    for i, n in enumerate(NUMBERS[lang].split()):
        out = [str(i) if x == n else x for x in out]
    return out


def whisper():
    from faster_whisper import WhisperModel
    ear = WhisperModel(os.environ.get("WHISPER", "small"), device="cpu", compute_type="int8", cpu_threads=os.cpu_count() or 2)
    return lambda audio, lang: " ".join(x.text for x in ear.transcribe(audio, language=lang, beam_size=3, condition_on_previous_text=False)[0])


def omnilingual():
    import sherpa_onnx
    at = Path(os.environ.get("EAR_DIR", HERE / "ear"))
    ear = sherpa_onnx.OfflineRecognizer.from_omnilingual_asr_ctc(model=str(at / "model.int8.onnx"), tokens=str(at / "tokens.txt"), num_threads=os.cpu_count() or 2)

    def hear(audio, _lang):
        s = ear.create_stream()
        s.accept_waveform(RATE, audio)
        ear.decode_stream(s)
        return s.result.text
    return hear


def main() -> None:
    lines = json.loads((FAMILY / ".tmp/voice/lines.json").read_text(encoding="utf-8"))
    only = [a for a in sys.argv[1:] if not a.startswith("-")]
    far, ears = 0, {}
    for g in lines:
        lang = g["lang"]
        if only and lang not in only:
            continue
        make = omnilingual if lang == "gu" else whisper
        hear = ears.get(make) or ears.setdefault(make, make())
        batches, batch, length = [], [], 0.0
        for l in random.Random(7).sample(g["lines"], len(g["lines"])):      # twenty "3 of 8"s in a row send it to sleep
            f = FAMILY / f"web/public/voice/{lang}/{l['name']}.mp3"
            raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", str(f), "-f", "f32le", "-ar", str(RATE), "-ac", "1", "-"], capture_output=True, check=True).stdout
            a = np.frombuffer(raw, np.float32)
            if batch and length + len(a) / RATE + GAP > LONG:
                batches.append(batch); batch, length = [], 0.0
            batch.append((l["words"], a)); length += len(a) / RATE + GAP
        batches.append(batch)
        meant_all = heard_all = same_all = 0
        for b in batches:
            audio = np.concatenate([np.concatenate([a, np.zeros(int(GAP * RATE), np.float32)]) for _, a in b])
            heard = plain(hear(audio, lang), lang)
            meant, owner = [], []
            for i, (w, _) in enumerate(b):
                p = plain(w, lang); meant += p; owner += [i] * len(p)
            m = difflib.SequenceMatcher(None, meant, heard, autojunk=False)
            hit = [False] * len(meant)
            for x in m.get_matching_blocks():
                for k in range(x.size): hit[x.a + k] = True
            meant_all += len(meant); heard_all += len(heard); same_all += sum(hit)
            for i, (w, _) in enumerate(b):
                mine = [hit[k] for k in range(len(meant)) if owner[k] == i]
                if mine and sum(mine) / len(mine) < 0.7:
                    far += 1
                    at = [k for k in range(len(meant)) if owner[k] == i]
                    lo = max([x.b + x.size for x in m.get_matching_blocks() if x.size and x.a + x.size <= at[0]] or [0])
                    hi = min([x.b for x in m.get_matching_blocks() if x.size and x.a > at[-1]] or [len(heard)])
                    print(f"  {lang}  meant: {w}\n      heard: {('' if lang == 'gu' else ' ').join(heard[lo:hi])}", flush=True)
        print(f"{lang}: {same_all} of {meant_all} {'letters' if lang == 'gu' else 'words'} heard as meant ({100 * same_all / meant_all:.1f}%)", flush=True)
    print(f"{far} lines to listen to")


if __name__ == "__main__":
    main()
