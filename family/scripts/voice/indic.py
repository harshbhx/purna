"""A Gujarati voice for record.py: AI4Bharat's open Indic-TTS (MIT, 2023, https://github.com/AI4Bharat/Indic-TTS).

Kokoro doesn't speak Gujarati. This one does. It's two networks: FastPitch turns letters into a picture of sound, and HiFi-GAN
turns that into sound. Only what speaking needs is written out here, so none of the training code has to be installed: torch
and numpy are enough. README.md says how to get the weights.
"""
import json
import math
import re

import numpy as np
import torch
from torch import nn
from torch.nn import functional as F

RATE = 22050


class Block(nn.Module):
    """One layer of FastPitch: every sound looks at every other, then at its neighbours."""

    def __init__(self, c: int, wide: int):
        super().__init__()
        self.self_attn = nn.MultiheadAttention(c, 1)
        self.conv1, self.conv2 = nn.Conv1d(c, wide, 3, padding=1), nn.Conv1d(wide, c, 3, padding=1)
        self.norm1, self.norm2 = nn.LayerNorm(c), nn.LayerNorm(c)

    def forward(self, x):
        x = x.permute(2, 0, 1)
        a = self.self_attn(x, x, x, need_weights=False)[0]
        x = self.norm1(x + a + a).permute(1, 2, 0)      # twice, as it was trained
        x = x + self.conv2(F.relu(self.conv1(x)))
        return self.norm2(x.transpose(1, 2)).transpose(1, 2)


class Blocks(nn.Module):
    def __init__(self, c: int, wide: int, n: int):
        super().__init__()
        self.fft_layers = nn.ModuleList(Block(c, wide) for _ in range(n))

    def forward(self, x):
        for layer in self.fft_layers:
            x = layer(x)
        return x


class Norm(nn.Module):
    def __init__(self, c: int):
        super().__init__()
        self.gamma, self.beta = nn.Parameter(torch.ones(1, c, 1)), nn.Parameter(torch.zeros(1, c, 1))

    def forward(self, x):
        d = x - x.mean(1, keepdim=True)
        return d * torch.rsqrt((d**2).mean(1, keepdim=True) + 1e-4) * self.gamma + self.beta


class Guess(nn.Module):
    """One number for each sound: how long it lasts, or how high it is."""

    def __init__(self, c: int, wide: int):
        super().__init__()
        self.conv_1, self.norm_1 = nn.Conv1d(c, wide, 3, padding=1), Norm(wide)
        self.conv_2, self.norm_2 = nn.Conv1d(wide, wide, 3, padding=1), Norm(wide)
        self.proj = nn.Conv1d(wide, 1, 1)

    def forward(self, x):
        return self.proj(self.norm_2(torch.relu(self.conv_2(self.norm_1(torch.relu(self.conv_1(x)))))))


class Letters(nn.Module):
    """FastPitch, from letters to 80 bands of sound."""

    def __init__(self, chars: int, voices: int, c=512, wide=1024, n=6):
        super().__init__()
        self.emb, self.emb_g = nn.Embedding(chars, c), nn.Embedding(voices, c)
        self.encoder, self.decoder = Blocks(c, wide, n), Blocks(c, wide, n)
        self.postnet = nn.Conv1d(c, 80, 1)
        self.duration_predictor, self.pitch_predictor = Guess(c, 256), Guess(c, 256)
        self.pitch_emb = nn.Conv1d(1, c, 3, padding=1)
        self.register_buffer("pe", torch.zeros(1, c, 5000))

    def forward(self, ids, voice: int, slow: float):
        x = self.encoder(self.emb(ids).transpose(1, 2)) + self.emb_g(torch.tensor([voice]))[..., None]
        lasts = torch.round(((torch.exp(self.duration_predictor(x)) - 1) * slow).clamp(min=1))[0, 0].long()
        x = x + self.pitch_emb(self.pitch_predictor(x))
        x = torch.repeat_interleave(x, lasts, dim=2)
        return self.postnet(self.decoder(x * math.sqrt(x.shape[1]) + self.pe[:, :, : x.shape[2]]))


class Res(nn.Module):
    def __init__(self, c: int, k: int, steps):
        super().__init__()
        self.convs1 = nn.ModuleList(nn.Conv1d(c, c, k, dilation=d, padding=(k * d - d) // 2) for d in steps)
        self.convs2 = nn.ModuleList(nn.Conv1d(c, c, k, padding=(k - 1) // 2) for _ in steps)

    def forward(self, x):
        for a, b in zip(self.convs1, self.convs2):
            x = x + b(F.leaky_relu(a(F.leaky_relu(x, 0.1)), 0.1))
        return x


class Sound(nn.Module):
    """HiFi-GAN, from 80 bands to a wave."""

    def __init__(self, up=(8, 8, 2, 2), kernels=(16, 16, 4, 4), c=512, sizes=(3, 7, 11), steps=(1, 3, 5)):
        super().__init__()
        self.conv_pre = nn.Conv1d(80, c, 7, padding=3)
        self.ups = nn.ModuleList(nn.ConvTranspose1d(c >> i, c >> (i + 1), k, u, padding=(k - u) // 2) for i, (u, k) in enumerate(zip(up, kernels)))
        self.resblocks = nn.ModuleList(Res(c >> (i + 1), k, steps) for i in range(len(up)) for k in sizes)
        self.conv_post, self.n = nn.Conv1d(c >> len(up), 1, 7, padding=3), len(sizes)

    def forward(self, x):
        x = self.conv_pre(F.pad(x, (5, 5), "replicate"))
        for i, up in enumerate(self.ups):
            x = up(F.leaky_relu(x, 0.1))
            x = sum(r(x) for r in self.resblocks[i * self.n: (i + 1) * self.n]) / self.n
        return torch.tanh(self.conv_post(F.leaky_relu(x)))


def plain(weights: dict) -> dict:
    """Weights kept as a length and a direction (weight norm), multiplied out."""
    out = {}
    for k, v in weights.items():
        if k.endswith("weight_g"):
            d = weights[k[:-1] + "v"]
            out[k[: -len("_g")]] = d * (v / d.flatten(1).norm(dim=1).view(-1, *[1] * (d.dim() - 1)))
        elif not k.endswith("weight_v"):
            out[k] = v
    return out


class Speaker:
    """`folder` holds what the release's zip has for one language: fastpitch/ and hifigan/."""

    def __init__(self, folder, voice: str):
        config = json.loads((folder / "fastpitch/config.json").read_text(encoding="utf-8"))["characters"]
        self.chars = {c: i for i, c in enumerate([config["pad"], *config["punctuations"], *config["characters"], config["blank"]])}
        self.voice = torch.load(folder / "fastpitch/speakers.pth")[voice]
        w = torch.load(folder / "fastpitch/best_model.pth", map_location="cpu", weights_only=False)
        w = w.get("model", w)
        self.letters, self.sound = Letters(w["emb.weight"].shape[0], w["emb_g.weight"].shape[0]).eval(), Sound().eval()
        ours = {re.sub(r"^encoder\.encoder\.|^decoder\.decoder\.transformer_block\.|^decoder\.decoder\.(?=postnet)|^pos_encoder\.", lambda m: {"e": "encoder.", "d": "decoder." if "block" in m[0] else "", "p": ""}[m[0][0]], k): v for k, v in w.items() if not k.startswith("aligner")}
        self.letters.load_state_dict(ours)
        g = torch.load(folder / "hifigan/best_model.pth", map_location="cpu", weights_only=False)
        g = g.get("model", g)
        self.sound.load_state_dict(plain({k[len("model_g."):]: v for k, v in g.items() if k.startswith("model_g.")}))

    @torch.no_grad()
    def create(self, words: str, slow=1.0) -> np.ndarray:
        unknown = {c for c in words.lower() if c not in self.chars}
        if unknown:
            raise ValueError(f"it can't read {''.join(sorted(unknown))!r} in: {words}")
        ids = torch.tensor([[self.chars[c] for c in words.lower()]])
        return self.sound(self.letters(ids, self.voice, slow))[0, 0].numpy()
