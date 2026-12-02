"""The narration with the research numbers filled in: voice.py, score.py and captions.py all read it here,
so the voice, the sound cues and the captions say the same thing as the pictures (src/research.ts)."""
import json, re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def load():
    cfg = json.loads((ROOT / "src/script.json").read_text())
    r = json.loads((ROOT / "src/research.json").read_text())
    tokens = {"emails": r["emails"], "countries": len(r["countries"]), "repliers": len(r["people"]), "changes": len(r["changes"]), "tests": r["tests"]["total"], "sources": sum(n for _, n in r["sources"]["groups"])}
    for sc in cfg["scenes"]:
        sc["vo"] = [re.sub(r"\{(\w+)\}", lambda m: str(tokens.get(m.group(1), m.group(0))), t) for t in sc["vo"]]
    return cfg, r
