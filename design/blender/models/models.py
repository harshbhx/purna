"""Purna's things on the table as real 3D models, made by code: a clay lamp, a daisy, a teacup, an apple, a biscuit, a felt mat.

    PY=python
    $PY models.py                       # all GLBs, for the web and for Snap, and models.json (some minutes, no Blender needed)
    $PY models.py --only lamp,daisy     # some of them
    $PY models.py --only lamp --quick   # half a minute, a little rougher: for judging a change (--draft: seconds, no light, into work/draft)
    $PY models.py --look lamp   # Blender (scenes.py): pictures of the finished GLBs, into look/
    $PY models.py --table wide  # Blender (scenes.py): "Next, on your own table"
    $PY models.py --room        # Blender (scenes.py): the evening room, for people who do not want to see their own

How a thing is made. Its shape is a formula from a place in the texture to a place in space. For every texel the formula gives the
surface with all its small things, its colour, and the light that would reach it under an even white sky (traced, with the colour
that bounces from wall to wall). The same formula, sampled at a few thousand points, is the mesh the headset draws; the normal map
holds exactly what the mesh lacks. The broken ones are the whole one with a piece cut out: every vertex that is left, its colour
and its shade are the same bytes, and the piece missing on the right is the mirror image of the one missing on the left.

In this file 1 is 1 cm, x is right, y is away from the person, z is up. The GLBs are in metres, Y up, -Z away from the person.
Beside the script, in py/: manifold3d (cuts) and embreex (rays), from PyPI. scipy comes with the picture kit.
"""
import copy, io, json, math, os, struct, sys, time
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path[:0] = [str(HERE / "py"), str(HERE.parent / "kit" / "py")]
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage
from scipy.spatial import Delaunay, cKDTree

WEB, SNAP, LOOK, WORK = HERE / "web", HERE / "snap", HERE / "look", HERE / "work"
for d in (WEB, SNAP, LOOK, WORK): d.mkdir(exist_ok=True)
def arg(name, default=None): return sys.argv[sys.argv.index(name) + 1] if name in sys.argv and sys.argv.index(name) + 1 < len(sys.argv) else default
DRAFT = "--draft" in sys.argv; QUICK = DRAFT or "--quick" in sys.argv
if DRAFT: WEB, SNAP = WORK / "draft" / "web", WORK / "draft" / "snap"; [d.mkdir(parents=True, exist_ok=True) for d in (WEB, SNAP)]
T = 1024                                                   # texture size
FINE = 1 if QUICK else 2                                   # every texel is worked out this many times across, then averaged
RAYS = 64 if QUICK else 384                                # rays for each place the ambient light is worked out at (every second texel)
R, PI = math.radians, np.pi
TOWARD = 20.0                                              # damage sits on the left or the right, turned this far toward the person, as in the browser version
WAY = 180.0 + TOWARD                                       # the direction of damage on the left, counted from the right through "away"
MIRROR = np.diag([-1.0, 1, 1])                             # left to right


# ====================================================================================================================
# colour and noise
def s2l(c):
    """sRGB ("#hex", 0..255 or 0..1) to linear."""
    if isinstance(c, str): c = [int(c.lstrip("#")[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    c = np.asarray(c, np.float64); c = c / 255 if c.max() > 1.0 else c
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
def l2s(x): x = np.clip(x, 0, 1); return np.where(x <= 0.0031308, x * 12.92, 1.055 * x ** (1 / 2.4) - 0.055)
def col(c): return s2l(c) if isinstance(c, str) else np.asarray(c, float)
def mix(a, b, f): a, b = col(a), col(b); return a + (b - a) * np.clip(np.asarray(f, float), 0, 1)[..., None]
def ramp(x, stops): p = [q[0] for q in stops]; c = np.array([col(q[1]) for q in stops]); return np.stack([np.interp(x, p, c[:, k]) for k in range(3)], -1)

def ss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)      # 0 at a, 1 at b, smooth between; a may be the larger
def bell(x, w): return np.exp(-(x / w) ** 2)
def unit(v): return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)
def xyz(*a): return np.stack(np.broadcast_arrays(*a), -1)
def back(th): return th - PI / 2                           # angle from straight away; a shape that uses only its cosine is the same on the left as on the right
def spin(axis, deg):
    c, s = math.cos(R(deg)), math.sin(R(deg))
    return np.array(dict(x=[[1, 0, 0], [0, c, -s], [0, s, c]], y=[[c, 0, s], [0, 1, 0], [-s, 0, c]], z=[[c, -s, 0], [s, c, 0], [0, 0, 1]])[axis])

_vol = {}
def noise(P, scale=1.0, seed=0, octaves=3, rough=0.5):
    """Smooth noise at points P (..., 3), about -1..1, the same every run. scale: a number, or one for each axis."""
    out, amp, tot, Q = 0, 1.0, 0, (P * np.asarray(scale, float)).reshape(-1, 3)
    for o in range(octaves):
        if (seed, o) not in _vol:
            r = np.random.default_rng(seed * 97 + o); _vol[seed, o] = ndimage.spline_filter(r.uniform(-1, 1, (32, 32, 32)), order=3, mode="grid-wrap").astype(np.float32), r.uniform(0, 32, 3)
        v, off = _vol[seed, o]; out = out + amp * ndimage.map_coordinates(v, ((Q * 2 ** o + off) % 32).T, order=3, mode="grid-wrap", prefilter=False); tot += amp; amp *= rough
    return (out / tot * 1.6).reshape(P.shape[:-1])

def dots(P, every, seed=0, jitter=0.85):
    """Distance (cm) to the nearest of many points strewn through space, about `every` cm apart, and a random number for each of them."""
    Q = P.reshape(-1, 3); r = np.random.default_rng(seed)
    g = np.stack(np.meshgrid(*[np.arange(a, b, every) for a, b in zip(Q.min(0) - every, Q.max(0) + every)], indexing="ij"), -1).reshape(-1, 3)
    d, i = cKDTree(g + r.uniform(-0.5, 0.5, g.shape) * jitter * every).query(Q); return d.reshape(P.shape[:-1]), r.random(len(g))[i].reshape(P.shape[:-1])

def smooth_path(pts, n):
    """A soft line through the points, evenly spaced along its length."""
    p = np.asarray(pts, float); p = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]]); out = []
    for i in range(1, len(p) - 2):
        t = np.linspace(0, 1, 60, endpoint=False)[:, None]; a, b, c, d = p[i - 1:i + 3]
        out.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (3 * b - a - 3 * c + d) * t ** 3))
    q = np.vstack(out + [p[-2:-1]]); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]
    return np.stack([np.interp(np.linspace(0, s[-1], n), s, q[:, k]) for k in range(q.shape[1])], 1)


# ====================================================================================================================
# meshes
class Part:
    """Triangles as plain arrays: points, normals, tangents (toward +u of the texture, with the hand in w), places in the
    texture, faces, and where each face came from (0 the thing itself, 1 the break)."""
    def __init__(self, P, N, Tn, UV, F, S=None):
        self.P, self.N, self.Tn, self.UV, self.F = (np.asarray(x) for x in (P, N, Tn, UV, F)); self.S = np.zeros(len(self.F), int) if S is None else np.asarray(S)
    def moved(self, A, by=(0, 0, 0)):
        """Turned (or mirrored) by a 3x3 matrix, then shifted."""
        A = np.asarray(A, float); s = 1 if np.linalg.det(A) > 0 else -1; T4 = np.concatenate([unit(self.Tn[:, :3] @ A.T), self.Tn[:, 3:] * s], 1)
        return Part(self.P @ A.T + np.asarray(by, float), unit(self.N @ np.linalg.inv(A)), T4, self.UV, self.F if s > 0 else self.F[:, ::-1], self.S)
    @staticmethod
    def join(parts):
        o = np.cumsum([0] + [len(p.P) for p in parts])
        return Part(*(np.concatenate([getattr(p, k) for p in parts]) for k in ("P", "N", "Tn", "UV")), np.concatenate([p.F + k for p, k in zip(parts, o)]), np.concatenate([p.S for p in parts]))
    def only(self, s): k = self.S == s; return Part(self.P, self.N, self.Tn, self.UV, self.F[k], self.S[k])
    def tidy(self):
        """Only the vertices that are used, each once."""
        key = np.concatenate([np.round(self.P, 5), np.round(self.N, 3), np.round(self.Tn, 2), np.round(self.UV, 6)], 1) + 0.0; used = np.unique(self.F)
        _, first, inv = np.unique(key[used], axis=0, return_index=True, return_inverse=True); to = np.zeros(len(self.P), int); to[used] = inv.ravel(); keep = used[first]; F = to[self.F]; ok = proper(F)
        return Part(self.P[keep], self.N[keep], self.Tn[keep], self.UV[keep], F[ok], self.S[ok])

def proper(F): return (F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])
def area(P, t): return 0.5 * np.linalg.norm(np.cross(P[t[:, 1]] - P[t[:, 0]], P[t[:, 2]] - P[t[:, 0]]), axis=1)
def grid_faces(P, na, nb, wrap, flip):
    """Triangles over a grid of points, cut along the shorter diagonal, without the empty ones."""
    A, B = np.meshgrid(np.arange(na - 1), np.arange(nb if wrap else nb - 1), indexing="ij"); a, b = A.ravel(), B.ravel(); b1 = (b + 1) % nb
    F = np.stack([a * nb + b, (a + 1) * nb + b, (a + 1) * nb + b1, a * nb + b1], 1); F = F[:, ::-1] if flip else F
    d1, d2 = np.linalg.norm(P[F[:, 0]] - P[F[:, 2]], axis=1), np.linalg.norm(P[F[:, 1]] - P[F[:, 3]], axis=1); k = (d1 <= d2 + 1e-6)[:, None]
    t = np.concatenate([np.where(k, F[:, [0, 1, 2]], F[:, [0, 1, 3]]), np.where(k, F[:, [0, 2, 3]], F[:, [1, 2, 3]])]); return t[area(P, t) > 1e-9]

class Sheet:
    """at(a, b): a point of the surface. uv(a, b): its place in the texture (0..1, v up). span: how far a and b run. base: the
    surface without its small things, for the mesh. flip: the outside is on the other side. wrap: b runs round and meets itself."""
    def __init__(self, at, uv, span, base=None, flip=False, wrap=False, grid=(56, 40)): self.at, self.uv, self.span, self.base, self.flip, self.wrap, self.grid = at, uv, span, base or at, flip, wrap, grid
    def slopes(self, a, b, f):
        """How a function of (a, b) runs along a and along b."""
        (la, ha), (lb, hb) = self.span; ea, eb = 1e-3 * (ha - la), 1e-3 * (hb - lb); a0, a1 = np.clip(a - ea, la, ha), np.clip(a + ea, la, ha); b0, b1 = (b - eb, b + eb) if self.wrap else (np.clip(b - eb, lb, hb), np.clip(b + eb, lb, hb))
        return (f(a1, b) - f(a0, b)) / (a1 - a0)[..., None], (f(a, b1) - f(a, b0)) / (b1 - b0)[..., None]
    def normal(self, a, b, at=None): Pa, Pb = self.slopes(a, b, at or self.at); return unit(np.cross(Pa, Pb)) * (-1 if self.flip else 1)
    def frame(self, a, b):
        """Normal and tangent of the plain surface."""
        (Pa, Pb), (Ua, Ub) = self.slopes(a, b, self.base), self.slopes(a, b, self.uv); N = unit(np.cross(Pa, Pb)) * (-1 if self.flip else 1); det = Ua[..., :1] * Ub[..., 1:] - Ua[..., 1:] * Ub[..., :1]; det = np.where(np.abs(det) < 1e-14, 1e-14, det)
        Tu, Tv = (Pa * Ub[..., 1:] - Pb * Ua[..., 1:]) / det, (Pb * Ua[..., :1] - Pa * Ub[..., :1]) / det; t = Tu - N * (Tu * N).sum(-1, keepdims=True); lost = np.linalg.norm(t, axis=-1, keepdims=True) < 1e-9; t = unit(np.where(lost, np.cross(Tv, N), t))
        return N, np.concatenate([t, np.where((np.cross(N, t) * Tv).sum(-1) < 0, -1.0, 1.0)[..., None]], -1)
    def placed(self, M, by):
        """The same surface, turned and shifted."""
        q, at, base = copy.copy(self), self.at, self.base; q.at, q.base = (lambda a, b: at(a, b) @ np.asarray(M).T + by), (lambda a, b: base(a, b) @ np.asarray(M).T + by); return q
    def mesh(self, a, b):
        """The mesh the headset draws, with its corners at the given places."""
        A, B = np.meshgrid(np.asarray(a, float), np.asarray(b, float), indexing="ij"); P = self.base(A, B).reshape(-1, 3); N, Tn = self.frame(A, B)
        return Part(P, N.reshape(-1, 3), Tn.reshape(-1, 4), self.uv(A, B).reshape(-1, 2), grid_faces(P, len(a), len(b), self.wrap, self.flip))
    def shell(self, na, nb):
        """Points and faces for light to fall on."""
        (la, ha), (lb, hb) = self.span; A, B = np.meshgrid(np.linspace(la, ha, na), np.linspace(lb, hb, nb, endpoint=not self.wrap), indexing="ij"); P = self.at(A, B).reshape(-1, 3); return P, grid_faces(P, na, nb, self.wrap, self.flip)
    def lit(self, paint, na, nb):
        """The same, wearing its paint."""
        (la, ha), (lb, hb) = self.span; A, B = np.meshgrid(np.linspace(la, ha, na), np.linspace(lb, hb, nb, endpoint=not self.wrap), indexing="ij"); P, F = self.shell(na, nb); c = np.broadcast_to(paint(P, A.ravel(), B.ravel())[0], P.shape); return P, F, c[F].mean(1)
    def texels(self, size):
        """Every texel this surface covers (row, column), and its a and b."""
        (la, ha), (lb, hb) = self.span; na, nb = self.grid; A, B = np.meshgrid(np.linspace(la, ha, na), np.linspace(lb, hb, nb), indexing="ij"); uv = self.uv(A, B).reshape(-1, 2); F = grid_faces(np.concatenate([uv, 0 * uv[:, :1]], 1), na, nb, False, False)
        v, ok = raster(uv[F], np.stack([A.ravel(), B.ravel()], -1)[F], size); i, j = np.where(ok); return i, j, np.clip(v[i, j, 0], la, ha), np.clip(v[i, j, 1], lb, hb)

class Round(Sheet):
    """A thing turned on a wheel, laid out as one round picture: the middle of its top in the middle, its foot at the edge. Seen
    from above there is no seam anywhere. shape(r, z, th, s) presses and dents it. weight(r, z, s): where the picture needs more room."""
    def __init__(self, pts, disc, shape=None, weight=None, n=1600):
        self.p = smooth_path(pts, n); self.p[:, 0] = np.maximum(self.p[:, 0], 0); d = np.linalg.norm(np.diff(self.p, axis=0), axis=1); self.s = np.r_[0, np.cumsum(d)]; self.S = float(self.s[-1]); self.disc, self.shape = disc, shape
        w = weight(self.p[:, 0], self.p[:, 1], self.s) if weight else np.ones(n); rho = np.r_[0, np.cumsum(d * (w[1:] + w[:-1]) / 2)]; self.rho = rho / rho[-1]; super().__init__(self.point, self.place, ((0, self.S), (0, 2 * PI)), wrap=True)
    def rz(self, s): return np.interp(s, self.s, self.p[:, 0]), np.interp(s, self.s, self.p[:, 1])
    def point(self, s, th): r, z = self.rz(s); r, z = self.shape(r, z, th, s) if self.shape else (r, z); return xyz(r * np.cos(th), r * np.sin(th), z)
    def place(self, s, th): cx, cy, rad = self.disc; q = rad * np.interp(s, self.s, self.rho); return xyz(cx + q * np.cos(th), cy + q * np.sin(th))
    def frame(self, a, b): return super().frame(np.clip(a, 0.004 * self.S, 0.996 * self.S), b)
    def normal(self, a, b, at=None): return super().normal(np.clip(a, 0.004 * self.S, 0.996 * self.S), b, at)
    def find(self, r, z, after=0.0): return float(self.s[np.argmin(np.hypot(self.p[:, 0] - r, self.p[:, 1] - z) + 1e3 * (self.s < after))])     # how far along the profile the point nearest to (r, z) is
    def rings(self, tol, bend=24.0, must=()):
        """Where to put the rings of the mesh: more of them where the profile bends."""
        keep = {0, len(self.p) - 1, *(int(np.argmin(np.abs(self.s - m))) for m in must)}; a = np.unwrap(np.arctan2(*np.gradient(self.p, axis=0).T[::-1]))
        def split(i, j):
            if j - i < 2: return
            q = self.p[i:j + 1]; e = q[-1] - q[0]; d = np.abs(e[0] * (q[:, 1] - q[0, 1]) - e[1] * (q[:, 0] - q[0, 0])) / max(np.hypot(*e), 1e-9); k = int(np.argmax(d))
            if d[k] > tol or abs(a[j] - a[i]) > R(bend): k = min(max(k if d[k] > tol * 0.3 else (j - i) // 2, 1), j - i - 1); keep.add(i + k); split(i, i + k); split(i + k, j)
        q = sorted(keep)
        for i, j in zip(q[:-1], q[1:]): split(i, j)
        return self.s[sorted(keep)]
    def low(self, rings, seg): return self.mesh(rings, np.linspace(0, 2 * PI, seg, endpoint=False))
    def texels(self, size):
        cx, cy, rad = self.disc; c = (np.arange(size) + 0.5) / size; X, Y = np.meshgrid(c - cx, (1 - c) - cy); q = np.hypot(X, Y) / rad; i, j = np.where(q <= 1); return i, j, np.interp(q[i, j], self.rho, self.s), np.arctan2(Y[i, j], X[i, j]) % (2 * PI)

def raster(uv, val, size):
    """Triangles in texture space, filled with values that run smoothly from corner to corner."""
    out = np.zeros((size, size, val.shape[2])); ok, sure = np.zeros((size, size), bool), np.zeros((size, size), bool); p = np.stack([uv[..., 0] * size, (1 - uv[..., 1]) * size], -1)
    for t in range(len(p)):
        (x0, y0), (x1, y1), (x2, y2) = p[t]; d = (y1 - y2) * (x0 - x2) + (x2 - x1) * (y0 - y2)
        l, r = max(int(min(x0, x1, x2) - 0.5), 0), min(int(max(x0, x1, x2) + 1.5), size); u, b = max(int(min(y0, y1, y2) - 0.5), 0), min(int(max(y0, y1, y2) + 1.5), size)
        if abs(d) < 1e-9 or r <= l or b <= u: continue
        X = np.arange(l, r)[None] + 0.5; Y = np.arange(u, b)[:, None] + 0.5; e0 = ((y1 - y2) * (X - x2) + (x2 - x1) * (Y - y2)) / d; e1 = ((y2 - y0) * (X - x2) + (x0 - x2) * (Y - y2)) / d; e2 = 1 - e0 - e1; low = np.minimum(np.minimum(e0, e1), e2)
        near, inside = low > -0.03, low >= 0; new = (inside & ~sure[u:b, l:r]) | (near & ~ok[u:b, l:r])
        if new.any(): out[u:b, l:r][new] = (e0[..., None] * val[t, 0] + e1[..., None] * val[t, 1] + e2[..., None] * val[t, 2])[new]; ok[u:b, l:r] |= near; sure[u:b, l:r] |= inside
    return out, ok


# ====================================================================================================================
# cutting a piece out
def solid(p):
    """A closed Part as a solid that remembers every corner's normal, tangent and place in the texture."""
    import manifold3d as m3
    prop = np.concatenate([p.P, p.N, p.Tn, p.UV, np.zeros((len(p.P), 1))], 1); prop[np.unique(p.F[p.S == 1]), -1] = 1
    _, first, inv = np.unique(np.round(p.P, 5) + 0.0, axis=0, return_index=True, return_inverse=True); to = first[inv.ravel()]; prop[:, :3] = prop[to, :3]; k = np.where(to != np.arange(len(to)))[0]; F = p.F[proper(to[p.F])]
    m = m3.Manifold(m3.Mesh64(vert_properties=prop, tri_verts=F.astype(np.uint64), merge_from_vert=k.astype(np.uint64), merge_to_vert=to[k].astype(np.uint64)))
    if m.is_empty(): raise ValueError(f"not a solid: {m.status()}, {open_edges(p)} open edges")
    return m

def cut(body, knife):
    """What is left of the body, with the knife's surface where it cut (S = 1). Vertices the cut did not touch stay exactly as they were."""
    knife = Part(knife.P, knife.N, knife.Tn, knife.UV, knife.F, np.ones(len(knife.F), int)); q = (solid(body) - solid(knife)).to_mesh64(); v, F = np.asarray(q.vert_properties), np.asarray(q.tri_verts).astype(int)
    p = Part(v[:, :3].copy(), unit(v[:, 3:6]), np.concatenate([unit(v[:, 6:9]), np.where(v[:, 9:10] < 0, -1.0, 1.0)], 1), v[:, 10:12].copy(), F, (v[F, 12].mean(1) > 0.5).astype(int))
    key = lambda q: np.concatenate([q.P, q.UV * 20], 1); d, i = cKDTree(key(body)).query(key(p)); ok = d < 1e-3
    for k in ("P", "N", "Tn", "UV"): getattr(p, k)[ok] = getattr(body, k)[i[ok]]
    return p.tidy()

def open_edges(p):
    """How many edges do not have exactly two faces (0 for a body without holes)."""
    F = np.unique(np.round(p.P, 4) + 0.0, axis=0, return_inverse=True)[1].ravel()[p.F]; F = F[proper(F)]; e = np.sort(np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]), 1); return int((np.unique(e, axis=0, return_counts=True)[1] != 2).sum())

def blade(sheet, a, b, *same, paired=False):
    """A closed knife from a sheet that runs round along a and through along b, with a lid at each end. The normals of its skin
    look out of the thing it cuts. `same`: other sheets of the same surface, which are turned the same way. paired: the way back
    round runs over the same places as the way there, so the lids can be laid between the two and follow a curved wall."""
    side = sheet.mesh(a, b); na, nb = len(a), len(b); g = np.arange(na * nb).reshape(na, nb); n = np.roll(g, -1, 0); q = np.stack([g[:, :-1], n[:, :-1], n[:, 1:], g[:, 1:]], -1).reshape(-1, 4); side.F = np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]]); side.S = np.zeros(len(side.F), int); parts = [side]
    for k, r in ((0, -1), (nb - 1, 1)):
        i = g[:, k]; m = len(i); one = lambda v: np.tile([v], (m + 1, 1)).astype(float); j = np.arange(m // 2 - 1); strip = np.concatenate([np.stack([j, j + 1, m - 2 - j], 1), np.stack([j, m - 2 - j, m - 1 - j], 1)])
        if paired: parts.append(Part(side.P[i], one([1, 0, 0])[:-1], one([0, 1, 0, 1])[:-1], np.tile(side.UV[:1], (m, 1)), strip[:, ::r]))
        else: parts.append(Part(np.vstack([side.P[i], side.P[i].mean(0)]), one([1, 0, 0]), one([0, 1, 0, 1]), one(side.UV[0]), np.array([(j, (j + 1) % m, m) for j in range(m)])[:, ::r]))
    p = Part.join(parts); P, F = p.P, p.F; vol = np.einsum("ij,ij->i", P[F[:, 0]], np.cross(P[F[:, 1]], P[F[:, 2]])).sum(); p.F = F if vol > 0 else F[:, ::-1]; f = p.F[:len(side.F)]; f = f[area(P, f) > 1e-6]; out = (unit(np.cross(P[f[:, 1]] - P[f[:, 0]], P[f[:, 2]] - P[f[:, 0]])) * p.N[f[:, 0]]).sum(1).mean() > 0
    if out:
        p.N[:len(side.P)] *= -1; p.Tn[:len(side.P), 3] *= -1
        for s in (sheet, *same): s.flip = not s.flip
    return p


# ====================================================================================================================
# light from everywhere and from nowhere: an even white sky over a pale table
class Sky:
    """things: (points, faces, colour). Works out how bright every face is once light has bounced from face to face a few times."""
    def __init__(self, things, table=0.42, bounces=3):
        if DRAFT: return
        from embreex.mesh_construction import TriangleMesh
        from embreex.rtcore_scene import EmbreeScene
        n = 41; q = np.sinh(np.linspace(-1, 1, n) * 3.0) / math.sinh(3.0) * 60; X, Y = np.meshgrid(q, q, indexing="ij"); G = np.stack([X, Y, 0 * X - 0.004], -1).reshape(-1, 3); V, F, C, o = [], [], [], 0
        for v, f, c in [*things, (G, grid_faces(G, n, n, False, False), (table,) * 3)]: V.append(v); F.append(f + o); C.append(np.broadcast_to(col(c), (len(f), 3))); o += len(v)
        self.V, self.F, self.C = np.concatenate(V).astype(np.float32), np.concatenate(F).astype(np.int32), np.concatenate(C); self.scene = EmbreeScene(); self.held = TriangleMesh(self.scene, self.V, self.F); self.E = np.ones((len(self.F), 3))
        v = self.V[self.F].astype(float); M, N = v.mean(1), unit(np.cross(v[:, 1] - v[:, 0], v[:, 2] - v[:, 0]))
        for b in range(bounces): self.E = self.at(M, N, 32 if QUICK else 96, 100 + b)
    def at(self, P, N, rays, seed=0, lift=0.012):
        """Light at points that look along N (1 = the open sky)."""
        if DRAFT: return np.ones((len(P), 3)) * 0.8
        k = np.arange(rays) + 0.5; turn = k * PI * (3 - math.sqrt(5)); rng = np.random.default_rng(seed); E = np.zeros((len(P), 3)); step = max(1, 1_200_000 // rays); glow = np.vstack([self.C * self.E, np.ones(3)])     # the last row is the sky, for rays that hit nothing (-1)
        for i in range(0, len(P), step):
            p, n = P[i:i + step], N[i:i + step]; m = len(p); t = unit(np.cross(np.where(np.abs(n[:, 2:]) < 0.9, [[0.0, 0, 1]], [[1.0, 0, 0]]), n)); u = np.cross(n, t); w = turn[None] + rng.uniform(0, 2 * PI, (m, 1)); q = np.clip((k[None] + rng.uniform(-0.5, 0.5, (m, 1))) / rays, 0, 1); r = np.sqrt(q)
            d = (r * np.cos(w))[..., None] * t[:, None] + (r * np.sin(w))[..., None] * u[:, None] + np.sqrt(1 - q)[..., None] * n[:, None]; hit = self.scene.run(np.repeat(p + lift * n, rays, 0).astype(np.float32), d.reshape(-1, 3).astype(np.float32)).reshape(m, rays); E[i:i + step] = glow[hit].mean(1)
        return E


# ====================================================================================================================
# the pictures
class Atlas:
    """The pictures all variants of a thing share, filled one surface at a time."""
    def __init__(self): self.color, self.rough, self.normal, self.light, self.ok = np.zeros((T, T, 3)), np.zeros((T, T)), np.zeros((T, T, 3)), np.ones((T, T, 3)), np.zeros((T, T), bool)
    def add(self, sheet, paint, sky, bright=0.0, lift=0.012, off=(0, 0, 0)):
        """paint(P, a, b) -> color (linear), rough, and how high the small things stand (cm). bright: how much of the shade to leave out."""
        i, j, a, b = sheet.texels(T * FINE); y0, x0 = i.min() // FINE // 2 * 2, j.min() // FINE // 2 * 2; h, w = (i.max() // FINE - y0) // 2 * 2 + 2, (j.max() // FINE - x0) // 2 * 2 + 2; here = (slice(y0, y0 + h), slice(x0, x0 + w)); i, j = i - y0 * FINE, j - x0 * FINE; n = len(i)
        P, N = sheet.at(a, b), sheet.normal(a, b); color, rough, high = paint(P, a, b); G = np.zeros((h * FINE, w * FINE, 3)); G[i, j] = P + N * np.broadcast_to(high, (n,))[:, None]; ok = np.zeros(G.shape[:2], bool); ok[i, j] = True
        cell = (i // FINE) * w + j // FINE; count = np.bincount(cell, minlength=h * w); m = (count.reshape(h, w) > FINE * FINE * 0.45) & ~self.ok[here]; put = lambda v: np.stack([np.bincount(cell, v[:, k], h * w) / np.maximum(count, 1) for k in range(v.shape[1])], -1).reshape(h, w, -1)[m]
        self.color[here][m] = put(np.broadcast_to(color, (n, 3))); self.rough[here][m] = put(np.broadcast_to(np.asarray(rough, float), (n,))[:, None])[:, 0]; self.normal[here][m] = unit(put(self.true_normals(G, ok, i, j, N)))
        i, j, a, b = sheet.texels(T // 2); i, j = i - y0 // 2, j - x0 // 2; on = (i >= 0) & (j >= 0) & (i < h // 2) & (j < w // 2); i, j, a, b = i[on], j[on], a[on], b[on]; ok = np.zeros((h // 2, w // 2), bool); ok[i, j] = True; L = np.zeros((h // 2, w // 2, 3)); L[i, j] = sky.at(sheet.at(a, b) + np.asarray(off, float), sheet.normal(a, b), RAYS, lift=lift)
        L = blur(L, ok, 1.6 if QUICK else 0.8); L = L[tuple(ndimage.distance_transform_edt(~ok, return_distances=False, return_indices=True))]; self.light[here][m] = np.clip(bright + (1 - bright) * twice(L), 0, 1.15)[m]; self.ok[here] |= m; return self
    @staticmethod
    def true_normals(G, ok, i, j, N):
        """Normals from how the finished surface runs from texel to texel."""
        def step(di, dj):
            s, k = np.zeros_like(N), np.zeros(len(i)); h, w = ok.shape
            for f in (1, -1): p, q = np.clip(i + f * di, 0, h - 1), np.clip(j + f * dj, 0, w - 1); on = ok[p, q]; s += np.where(on[:, None], f * (G[p, q] - G[i, j]), 0); k += on
            return s, k > 0
        (du, a), (dv, b) = step(0, 1), step(-1, 0); n = np.cross(du, dv); l = np.linalg.norm(n, axis=1); n = np.where((a & b & (l > 1e-13))[:, None], n / np.maximum(l, 1e-13)[:, None], N); return n * np.where((n * N).sum(1) < 0, -1, 1)[:, None]

def twice(a): return ndimage.zoom(a, (2, 2, 1), order=1, mode="nearest", grid_mode=True)
def blur(a, ok, sigma):
    """Blur that does not reach outside of what is there."""
    w = ndimage.gaussian_filter(ok.astype(float), sigma); return np.stack([ndimage.gaussian_filter(a[..., k] * ok, sigma) for k in range(a.shape[2])], -1) / np.maximum(w, 1e-6)[..., None]
def grow(a, ok, px=12):
    """Fills the empty places: nearby ones with the nearest colour, far ones ever more smoothly (it packs small)."""
    a = a * ok[..., None]; d, (i, j) = ndimage.distance_transform_edt(~ok, return_indices=True); near = a[i, j]; lev = [(a, ok.astype(float))]
    while lev[-1][0].shape[0] > 2: p, q = lev[-1]; lev.append((p.reshape(p.shape[0] // 2, 2, p.shape[1] // 2, 2, -1).sum((1, 3)), q.reshape(q.shape[0] // 2, 2, q.shape[1] // 2, 2).sum((1, 3))))
    f = lev[-1][0] / np.maximum(lev[-1][1], 1e-9)[..., None]
    for p, q in lev[-2::-1]: f = twice(f); k = np.clip(q, 0, 1)[..., None]; f = f * (1 - k) + (p / np.maximum(q, 1e-9)[..., None]) * k
    t = ss(px * 0.6, px * 1.6, d)[..., None]; return np.where(ok[..., None], a, near * (1 - t) + f * t)

def tangent_normals(true, okt, part):
    """What to add to the mesh's smooth normals to get the true ones, the way three.js and Lens Studio put them together."""
    a, ok = raster(part.UV[part.F], np.concatenate([part.N, part.Tn], 1)[part.F], T); N, t = unit(a[..., :3]), unit(a[..., 3:6]); B = unit(np.cross(N, t) * np.where(a[..., 6] < 0, -1.0, 1.0)[..., None]); M = np.stack([t, B, N], -1); ok &= okt; ok &= np.abs(np.linalg.det(M)) > 0.2
    out = np.zeros((T, T, 3)); out[..., 2] = 1; out[ok] = np.linalg.solve(M[ok], true[ok][..., None])[..., 0]; out = unit(out); out[..., 2] = np.maximum(out[..., 2], 0.08); return unit(out), ok

def compose(at, parts, shade=0.75, relief=1.0):
    """The three pictures: colour with some of the ambient shade in it, normals, and occlusion / roughness / metal."""
    n = np.zeros((T, T, 3)); n[..., 2] = 1; okn = np.zeros((T, T), bool)
    for p in parts: t, m = tangent_normals(at.normal, at.ok, p); new = m & ~okn; n[new] = t[new]; okn |= m
    n[..., :2] *= relief; n = grow(unit(n), okn, 8); n[ndimage.distance_transform_edt(~okn) > 14] = (0, 0, 1); base = l2s(grow(at.color * (1 + shade * (at.light - 1)), at.ok)); occ = np.clip(at.light.mean(-1), 0, 1); orm = grow(np.stack([occ, at.rough, 0 * occ], -1), at.ok)
    return dict(base=base, normal=unit(n) * 0.5 + 0.5, orm=orm.reshape(T // 2, 2, T // 2, 2, 3).mean((1, 3)))


# ====================================================================================================================
# files
def to8(a, dither=0.0): rng = np.random.default_rng(2); q = np.clip(a, 0, 1) * 255; return np.clip(np.round(q + (rng.uniform(-dither, dither, q.shape[:2] + (1,)) if dither else 0)), 0, 255).astype(np.uint8)
def pack(img, kind, quality):
    b = io.BytesIO(); im = Image.fromarray(img, "RGB")
    if kind == "webp": im.save(b, "WEBP", quality=quality, method=6)
    else: im.save(b, "JPEG", quality=quality, subsampling=0, optimize=True)
    return b.getvalue()
def to_gltf(p): f = lambda v: np.stack([v[..., 0], v[..., 2], -v[..., 1]], -1); return f(p.P) / 100, f(p.N), np.concatenate([f(p.Tn[:, :3]), p.Tn[:, 3:]], 1), np.stack([p.UV[:, 0], 1 - p.UV[:, 1]], 1)

class Glb:
    """web: WebP pictures and small numbers, which three.js reads as they are. Otherwise JPEG and plain floats, with no extensions at all, for Lens Studio."""
    def __init__(self, web): self.web = web; self.bin = bytearray(); self.j = dict(asset=dict(version="2.0", generator="Purna models.py"), scene=0, scenes=[dict(nodes=[])], nodes=[], meshes=[], materials=[], accessors=[], bufferViews=[], buffers=[{}])
    def view(self, data, target=None, stride=None):
        self.bin += b"\0" * (-len(self.bin) % 4); v = dict(buffer=0, byteOffset=len(self.bin), byteLength=len(data)); self.bin += data; v.update({k: x for k, x in (("byteStride", stride), ("target", target)) if x}); self.j["bufferViews"].append(v); return len(self.j["bufferViews"]) - 1
    def accessor(self, a, comp, kind, norm=False, pad=0, target=34962, bounds=False):
        a = np.asarray(a); w = a.shape[1] if a.ndim > 1 else 1; b = np.concatenate([a, np.zeros((len(a), pad), a.dtype)], 1) if pad else a; e = dict(bufferView=self.view(b.tobytes(), target, b.itemsize * (w + pad) if pad else None), componentType=comp, count=len(a), type=kind)
        if norm: e["normalized"] = True
        if bounds: e["min"], e["max"] = [float(v) for v in a.min(0)], [float(v) for v in a.max(0)]
        self.j["accessors"].append(e); return len(self.j["accessors"]) - 1
    def vertices(self, P, N, Tn, UV):
        w = self.web; at = dict(POSITION=self.accessor(P.astype(np.float32), 5126, "VEC3", bounds=True)); at["NORMAL"] = self.accessor(np.round(N * 32767).astype(np.int16), 5122, "VEC3", True, 1) if w else self.accessor(unit(N).astype(np.float32), 5126, "VEC3")
        if Tn is not None: at["TANGENT"] = self.accessor(np.round(Tn * 127).astype(np.int8), 5120, "VEC4", True) if w else self.accessor(Tn.astype(np.float32), 5126, "VEC4")
        at["TEXCOORD_0"] = self.accessor(np.round(np.clip(UV, 0, 1) * 65535).astype(np.uint16), 5123, "VEC2", True) if w else self.accessor(UV.astype(np.float32), 5126, "VEC2"); return at
    def index(self, F): return self.accessor(np.asarray(F).ravel().astype(np.uint16), 5123, "SCALAR", target=34963)
    def mesh(self, name, attributes, indices, material, at=None):
        self.j["meshes"].append(dict(name=name, primitives=[dict(attributes=attributes, indices=indices, material=material)])); n = dict(name=name, mesh=len(self.j["meshes"]) - 1); n.update(dict(translation=[float(v) for v in at]) if at else {}); self.j["nodes"].append(n); self.j["scenes"][0]["nodes"].append(len(self.j["nodes"]) - 1)
    def texture(self, img, quality, name):
        kind = "webp" if self.web else "jpeg"; data = pack(img, kind, quality); self.j.setdefault("images", []).append(dict(bufferView=self.view(data), mimeType=f"image/{kind}", name=name)); i = len(self.j["images"]) - 1; self.j.setdefault("samplers", [dict(magFilter=9729, minFilter=9987, wrapS=33071, wrapT=33071)])
        t = dict(sampler=0, name=name); t.update(dict(extensions=dict(EXT_texture_webp=dict(source=i))) if self.web else dict(source=i)); self.j.setdefault("textures", []).append(t); return len(self.j["textures"]) - 1, len(data)
    def material(self, m): self.j["materials"].append(m); return len(self.j["materials"]) - 1
    def save(self, path):
        need = ["EXT_texture_webp", "KHR_mesh_quantization"] if self.web else []; more = ["KHR_materials_unlit"] if any("extensions" in m for m in self.j["materials"]) else []
        if need: self.j["extensionsUsed"], self.j["extensionsRequired"] = need + more, need
        self.bin += b"\0" * (-len(self.bin) % 4); self.j["buffers"][0]["byteLength"] = len(self.bin); js = json.dumps(self.j, separators=(",", ":")).encode(); js += b" " * (-len(js) % 4); total = 28 + len(js) + len(self.bin); tmp = Path(str(path) + ".part")
        tmp.write_bytes(struct.pack("<III", 0x46546C67, 2, total) + struct.pack("<II", len(js), 0x4E4F534A) + js + struct.pack("<II", len(self.bin), 0x004E4942) + bytes(self.bin)); os.replace(tmp, path); return total

def fast_order(F):
    """Triangles that share corners drawn after one another, so the chip works each corner out once (Tipsify)."""
    F = np.asarray(F); n = F.max() + 1; live = np.bincount(F.ravel(), minlength=n); start = np.r_[0, np.cumsum(live)]; adj = np.argsort(F.ravel(), kind="stable") // 3; stamp = [-99] * n; now, done, out, dead, f, scan = 0, [False] * len(F), [], [], 0, 0; G, live = F.tolist(), live.tolist()
    while f >= 0:
        ring = []
        for t in adj[start[f]:start[f + 1]].tolist():
            if done[t]: continue
            done[t] = True; out.append(t)
            for v in G[t]:
                dead.append(v); ring.append(v); live[v] -= 1
                if now - stamp[v] > 16: stamp[v] = now; now += 1
        best, f = -1, -1
        for v in ring:
            if live[v] > 0: p = now - stamp[v]; p = p if p + 2 * live[v] <= 16 else 0; best, f = (p, v) if p > best else (best, f)
        while f < 0 and dead: v = dead.pop(); f = v if live[v] > 0 else -1
        while f < 0 and scan < n: f = scan if live[scan] > 0 else -1; scan += f < 0
    return F[out]

def write(kind, tex, variants, alone=None, extra=None, quality=(82, 80, 72), note=None, tangents=True):
    """variants: the whole and the broken Parts, which share one pool of vertices. alone: other Parts with the same pictures. extra(glb): meshes with a material of their own."""
    variants = {k: p.tidy() for k, p in variants.items()}; alone = {k: p.tidy() for k, p in (alone or {}).items()}; np.savez(WORK / ("draft" if DRAFT else ".") / f"{kind}.npz", **{k: to8(v) for k, v in tex.items()}); sizes, own = {}, {}
    for web in (True, False):
        g = Glb(web); q = quality if web else (93, 94, 90); pics = [g.texture(to8(tex[k]), q[i], f"{kind}_{k}") for i, k in enumerate(("base", "normal", "orm"))]; t = [p[0] for p in pics]; hand = tangents or not web
        mat = g.material(dict(name=kind, pbrMetallicRoughness=dict(baseColorTexture=dict(index=t[0]), metallicRoughnessTexture=dict(index=t[2]), metallicFactor=0.0, roughnessFactor=1.0), normalTexture=dict(index=t[1]), occlusionTexture=dict(index=t[2])))
        for grp in ([list(variants.items())] if web else [[v] for v in variants.items()]) + [[a] for a in alone.items()]:
            P, N, Tn, UV = to_gltf(Part.join([p for _, p in grp])); rec = np.concatenate([np.round(P * 1e6), np.round(N * 32767), np.round(Tn * (127 if hand else 0)), np.round(UV * 65535)], 1) + 0.0; _, first, inv = np.unique(rec, axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); o, faces = 0, []
            for name, p in grp: faces.append(fast_order(inv[p.F + o])); o += len(p.P)
            seq = np.concatenate([f.ravel() for f in faces]); order = seq[np.sort(np.unique(seq, return_index=True)[1])]; to = np.zeros(len(first), int); to[order] = np.arange(len(order)); k = first[order]; at = g.vertices(P[k], N[k], Tn[k] if hand else None, UV[k])
            for (name, p), f in zip(grp, faces): g.mesh(name, at, g.index(to[f]), mat)
        if extra: own.update(extra(g))
        sizes["web" if web else "snap"] = dict(bytes=g.save((WEB if web else SNAP) / f"{kind}.glb"), pictures=[p[1] for p in pics])
    def size(P, F): lo, hi = P.min(0), P.max(0); return dict(width=round(float(max(hi[0] - lo[0], hi[2] - lo[2])), 4), height=round(float(hi[1]), 4), triangles=len(F), vertices=len(P), low=[round(float(v), 4) for v in lo], high=[round(float(v), 4) for v in hi])
    meshes = {name: size(to_gltf(p)[0], p.F) for name, p in {**variants, **alone}.items()}; meshes.update({k: size(*v) for k, v in own.items()}); (WORK / ("draft" if DRAFT else ".") / f"{kind}.json").write_text(json.dumps(dict(web=f"web/{kind}.glb", snap=f"snap/{kind}.glb", bytes={k: v["bytes"] for k, v in sizes.items()}, meshes=meshes, **(note or {})), indent=1))
    print(f"{kind}: " + ", ".join(f"{n} {b['triangles']}" for n, b in meshes.items()) + f" triangles; web {sizes['web']['bytes'] / 1000:.0f} kB (pictures {[round(v / 1000) for v in sizes['web']['pictures']]}), snap {sizes['snap']['bytes'] / 1000:.0f} kB", flush=True)


# ====================================================================================================================
# a piece out of a rim, for the lamp and the cup. Its width and depth are those of the browser version (table/shapes.ts: BITE,
# depth): finding the break is the task, so it has to be the first thing one sees, also at 6 cm wide and 70 cm away.
BITE = 1.2                                                 # half its width, in radians
def rim_break(body, liquid, lip, top, low, power, rect, seed, slope, rough=0.17, corners=66):
    """body: the thing; liquid, lip: how far along its profile the oil or tea ends and the rim is highest; top, low: the heights the
    break starts from and goes down to (cm). On the inside it stops just above the liquid, on the outside it goes on down to `low`.
    slope: how much lower its outer edge lies than its inner one, so that raw clay shows from above and from the front.
    Returns the broken face, with its own place in the texture (rect: x, y, width, height), and the knife that leaves it."""
    (x0, y0, w, h), rng = rect, np.random.default_rng(seed); inner, outer = body.p[(body.s >= liquid) & (body.s <= lip)], body.p[body.s >= lip][::-1]; hold = float(inner[0, 1]) + 0.05; ri = lambda z: np.interp(z, inner[:, 1], inner[:, 0]); ro = lambda z: np.interp(z, outer[:, 1], outer[:, 0]); mid = float(ri(top) + ro(top)) / 2
    phi = np.linspace(-1, 1, 1601); line = np.stack([phi * BITE * mid, top - (top - low) * (1 - np.abs(phi)) ** power], 1); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(line, axis=0), axis=1))]; t = np.linspace(0, s[-1], 900); line = np.stack([np.interp(t, s, line[:, k]) for k in (0, 1)], 1); out = unit(np.stack([-np.gradient(line[:, 1]), np.gradient(line[:, 0])], 1))
    def shards(step, size): k = np.r_[0, np.cumsum(rng.uniform(0.55, 1.45, int(s[-1] / step * 1.6) + 4) * step)]; return np.interp(t, k, rng.uniform(-1, 1, len(k)) * size)                # straight from corner to corner, the way fired clay breaks
    line = line + out * ((shards(0.85, rough) + shards(0.32, rough * 0.38)) * ss(0, 0.5, np.minimum(t, s[-1] - t)))[:, None]; over = top + 1.3; line = np.vstack([[line[0, 0] - 0.10, over], line, [line[-1, 0] + 0.10, over]]); line[:, 0] = np.maximum.accumulate(line[:, 0]); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(line, axis=0), axis=1))]; long = s[-1]
    def at(a, q):                                          # a: along the break and, above the rim, all the way back
        a = np.mod(a, 2 * long + 1e-9); there = a <= long; x = np.interp(np.where(there, a, 2 * long - a), s, line[:, 0]); z = np.where(there, np.interp(a, s, line[:, 1]), over); inside = np.maximum(z, hold + 0.03 * np.sin(3.1 * a)); r0 = ri(inside); r1 = np.maximum(ro(np.maximum(z - slope * ss(over, top - 0.5, z), np.minimum(z, low - 0.08))), r0 + 0.06); f = np.clip((q - 0.2) / 0.6, 0, 1)
        r = np.where(q < 0.2, r0 - (0.2 - q) * 3.0, np.where(q > 0.8, r1 + (q - 0.8) * 3.0, r0 + (r1 - r0) * f)); z = inside + (np.maximum(z - slope * ss(over, top - 0.5, z), np.minimum(z, low - 0.08)) - inside) * f - 0.45 * (q - 0.8) * (q > 0.8); Q = xyz(a, q * 2.0, 0 * a); z = z + 0.05 * noise(Q, 1.1, 45, 2) * there; th = R(WAY) + x / mid; return xyz(r * np.cos(th), r * np.sin(th), z)
    uv = lambda a, q: xyz(x0 + w * np.clip(a / long, 0, 1), y0 + h * np.clip((q - 0.14) / 0.72, 0, 1)); face, ring = Sheet(at, uv, ((0, long), (0.14, 0.86)), grid=(120, 5)), Sheet(at, uv, ((-99, 99), (0, 1)))
    k = np.linspace(0, long, corners); return face, blade(ring, np.concatenate([k, 2 * long - k[::-1]]), np.array([0, 0.2, 0.4, 0.6, 0.8, 1.0]), face, paired=True)

def raw_clay(light, dark, core=None, grain=1.0):
    """A fresh break: paler than the outside, matt, gritty. core: the colour in the middle of the wall."""
    def paint(P, a, q):
        n, f = noise(P, 2.0, 41, 3), noise(P, 9.0, 42, 3, 0.6); d, _ = dots(P, 0.13, 43); e, _ = dots(P, 0.17, 44); c = mix(dark, light, 0.55 + 0.30 * n + 0.28 * f); c = mix(c, (0.92, 0.80, 0.68), 0.40 * ss(0.045, 0.015, d)); c = mix(c, c * 0.55, 0.55 * ss(0.040, 0.012, e))
        if core: c = mix(c, core, 0.38 * ss(0.30, 0.06, np.abs(q - 0.5 + 0.06 * n)))
        return c, 0.93, grain * (0.028 * n + 0.011 * f + 0.006 * ss(0.06, 0.0, d))
    return paint


# ====================================================================================================================
# 1. the clay lamp
LAMP = [(0, 1.45), (0.20, 1.47), (0.33, 1.45), (0.43, 1.35), (0.50, 1.18), (0.57, 1.03), (0.68, 0.965), (0.86, 0.95), (1.25, 0.95), (1.65, 0.95), (1.98, 0.95), (2.14, 0.96), (2.25, 1.00), (2.38, 1.11), (2.58, 1.35), (2.78, 1.66), (2.93, 1.94), (3.01, 2.13), (3.10, 2.27), (3.22, 2.36), (3.35, 2.36),
        (3.46, 2.27), (3.50, 2.12), (3.46, 1.97), (3.385, 1.83), (3.30, 1.64), (3.13, 1.30), (2.82, 0.88), (2.36, 0.46), (1.90, 0.17), (1.66, 0.05), (1.50, 0.0), (1.32, 0.0), (1.16, 0.07), (0.8, 0.11), (0.4, 0.12), (0, 0.12)]
LAMP_DISC, LAMP_BREAK, LAMP_WICK, WICK_TOP = (0.402, 0.598, 0.393), (0.010, 0.030, 0.97, 0.100), (0.825, 0.20, 0.16, 0.32), 2.70
THUMBS = [(a * s, d) for a, d in ((14, 1.0), (43, 0.75), (71, 1.0), (101, 0.85), (131, 1.0), (160, 0.7)) for s in (1, -1)]

def lamp_shape(r, z, th, s):
    """Pressed by hand: twelve thumbs round the rim, a circle that is not quite one. The same on the left as on the right."""
    a = back(th); k = np.clip(z / 2.3, 0, 1); round_ = 1 + (0.0045 * np.cos(2 * a) - 0.0050 * np.cos(3 * a) + 0.0030 * np.cos(5 * a)) * k; wall = ss(2.35, 2.9, r) * ss(1.0, 1.7, z); inside = ss(3.30, 3.05, r); dr = dz = 0.0
    for t, d in THUMBS: g = d * wall * bell(((a - R(t) + PI) % (2 * PI) - PI) * 3.3, 0.52); dr = dr + g * (0.085 * inside * bell(z - 1.98, 0.36) - 0.050 * (1 - inside) * bell(z - 1.72, 0.30)); dz = dz - 0.055 * g * ss(1.9, 2.3, z)
    return r * round_ + dr, z + dz + 0.018 * np.cos(4 * a) * ss(1.6, 2.3, z)

def wick_sheet(z0, z1, rad, rect, turns=0.55):
    """Cotton, twisted from three strands, standing up straight."""
    x0, y0, w, h = rect
    def at(t, th, twist=0.045): lob = 1 + twist * np.cos(3 * (th - 2 * PI * turns * t)); r = rad * (1.12 - 0.74 * t ** 1.15 + 0.05 * np.sin(9 * t)) * lob * np.sqrt(np.clip(1 - np.clip((t - 0.95) / 0.05, 0, 1) ** 2, 0, 1)); return xyz(r * np.cos(th), r * np.sin(th), z0 + (z1 - z0) * t)
    return Sheet(at, lambda t, th: xyz(x0 + w * th / (2 * PI), y0 + h * t), ((0, 1), (0, 2 * PI)), base=lambda t, th: at(t, th, 0.0), flip=True)

def cotton(P, t, th):
    f = noise(P, (6, 6, 2.0), 21, 3, 0.6); tw = 0.5 + 0.5 * np.cos(3 * (th - 2 * PI * 0.55 * t)); c = mix("#EBDDC0", "#FFFAEE", 0.40 + 0.40 * tw + 0.35 * f); c = mix(c, "#DDB36E", 0.6 * ss(0.20, 0.02, t)); c = mix(c, "#BC976A", 0.6 * ss(0.88, 0.96, t + 0.04 * f)); return mix(c, "#5A412C", 0.9 * ss(0.94, 0.995, t + 0.03 * f)), 0.95, 0.010 * f

def flame(g, at, high=2.75, wide=1.0, skins=8, seg=9, rows=8):
    """Light in the shape of a flame: soft skins inside one another, each adding a little, so it looks the same from every side.
    Its colours are what it adds to whatever is behind it. Its foot is its origin."""
    P, C, F, o = [], [], [], 0; t = np.r_[0, np.linspace(0.05, 1, rows)]; th = np.linspace(0, 2 * PI, seg, endpoint=False)
    for k in range(skins):
        f = k / (skins - 1); lo, hi = 0.02 + 0.13 * f, 1 - 0.40 * f ** 1.15; y = lo + (hi - lo) * t; r = 0.5 * wide * (1 - 0.84 * f ** 0.9) * 1.93 * t ** 0.52 * (1 - t) ** 0.86 * (1 - 0.18 * t); a = th + 0.31 * k; p = np.stack([r[:, None] * np.cos(a), np.repeat(y[:, None] * high, seg, 1), r[:, None] * np.sin(a)], -1).reshape(-1, 3)
        warm = np.array([1.0, 0.25 + 0.60 * f ** 0.8, 0.025 + 0.50 * f ** 1.5]); c = warm * ((0.030 + 0.125 * f ** 0.8) * ss(0.0, 0.30, y) * (1 - 0.55 * ss(0.55, 1.0, y)))[:, None] + np.array([0.05, 0.12, 0.55]) * (0.030 * bell(y - 0.10, 0.09))[:, None]
        P.append(p); C.append(np.repeat(c, seg, 0)); F.append(grid_faces(p, len(t), seg, True, False) + o); o += len(p)
    used, F = np.unique(np.concatenate(F), return_inverse=True); P, C, F = np.concatenate(P)[used] / 100, np.concatenate(C)[used], F.reshape(-1, 3); m = dict(name="flame_add", pbrMetallicRoughness=dict(baseColorFactor=[1, 1, 1, 1], metallicFactor=0.0, roughnessFactor=1.0), doubleSided=True)
    if g.web: m["extensions"] = dict(KHR_materials_unlit={})
    v = dict(POSITION=g.accessor(P.astype(np.float32), 5126, "VEC3", bounds=True), COLOR_0=g.accessor(np.concatenate([np.round(np.clip(C, 0, 1) * 65535), np.full((len(C), 1), 65535)], 1).astype(np.uint16), 5123, "VEC4", True)); g.mesh("lamp_flame", v, g.index(F), g.material(m), at=at); return dict(lamp_flame=(P, F))

def lamp():
    body = Round(LAMP, LAMP_DISC, lamp_shape, lambda r, z, s: np.where((z < 0.9) & (s > 6.0), 0.55, 1.0) * np.where((r < 1.6) & (z < 0.4), 0.35, 1.0)); oil0, oil1, lip = body.find(0.575, 1.02), body.find(2.22, 0.99, 1.5), body.find(3.29, 2.37); wick = wick_sheet(1.40, WICK_TOP, 0.205, LAMP_WICK)
    def terracotta(P, s, th):
        big, mid, fine = noise(P, 0.55, 1, 4, 0.55), noise(P, 2.4, 2, 3), noise(P, 9.0, 3, 2); rings = noise(P, (0.30, 0.30, 7.0), 4, 2); d, r = dots(P, 0.16, 5); e, _ = dots(P, 0.23, 6)
        c = ramp(0.5 + 0.30 * big + 0.20 * mid + 0.10 * rings, [(0.05, "#8F4526"), (0.36, "#AD5A30"), (0.60, "#C06D3E"), (0.95, "#D38A5E")]); c = mix(c, "#DDA27A", 0.45 * bell(s - lip, 0.26) * ss(-0.5, 0.6, mid)); c = mix(c, "#E6BE9A", 0.45 * ss(0.036, 0.010, d) * (r > 0.45)); c = mix(c, "#6A2E18", 0.45 * ss(0.045, 0.012, e)); c = c * (1 + 0.07 * fine)[..., None]
        smoke = ss(lip - 0.02, lip - 0.42, s) * ss(oil0 - 0.05, oil0, s); wet = ss(oil1 + 0.40 + 0.09 * big, oil1 + 0.02, s) * (s > oil1 - 0.02) + ss(oil0 - 0.45, oil0 - 0.03, s) * (s < oil0 + 0.02); c = mix(c, mix(c, "#4A2413", 0.60), smoke); c = mix(c, "#43210F", 0.80 * wet)       # smoke and oil have darkened the inside
        oil = ss(oil0 - 0.012, oil0 + 0.012, s) * ss(oil1 + 0.012, oil1 - 0.012, s); deep = np.clip(np.minimum((s - oil0) / 0.55, (oil1 - s) / 1.15), 0, 1) ** 0.8; c = mix(c, ramp(deep + 0.05 * noise(P, 0.8, 7, 2), [(0.0, "#7A4A1A"), (0.10, "#A06A24"), (0.32, "#84511A"), (0.70, "#6A3F12"), (1.0, "#5F370F")]), oil)
        return c, 0.76 - 0.05 * mid + (0.42 - 0.76) * 0.9 * wet * (1 - oil) + (0.15 - 0.76 + 0.05 * mid) * oil, (1 - oil) * (0.013 * rings + 0.011 * mid + 0.0022 * fine + 0.004 * ss(0.05, 0.0, d))
    chip, knife = rim_break(body, oil1, lip, 2.30, 0.61, 0.42, LAMP_BREAK, 11, 0.55); raw = raw_clay("#E8BA98", "#CF9874", "#B98B75")
    low = body.low(body.rings(0.021, 28, (oil0, oil1)), 64); w = wick.mesh([0, 0.12, 0.3, 0.5, 0.7, 0.86, 0.94, 0.98, 1.0], np.linspace(0, 2 * PI, 11)); left, right = cut(low, knife), cut(low, knife.moved(MIRROR)); light = lambda *t: Sky([*t, (*wick.shell(20, 16), "#E8DCC6")]); full, torn = light(body.lit(terracotta, 170, 220)), light((left.P, left.F[left.S == 0], "#93502C"), (left.P, left.F[left.S == 1], "#D29F7C"))
    at = Atlas().add(body, terracotta, full).add(wick, cotton, full, bright=0.80).add(chip, raw, torn, lift=0.03); top = [0, round(WICK_TOP / 100, 4), 0]
    write("lamp", compose(at, [low, w, left.only(1)]), dict(lamp_whole=Part.join([low, w]), lamp_broken_left=Part.join([left, w]), lamp_broken_right=Part.join([right, w])), extra=lambda g: flame(g, top), note=dict(flame_at=top, light_at=[0, round((WICK_TOP + 1.2) / 100, 4), 0]))
    return open_edges(low), open_edges(left), open_edges(right)


# ====================================================================================================================
# 2. the daisy: eight broad petals, none of them on the middle line, as in the mark
HUB = 0.93                                                 # half the width of its heart; the whole flower is 7 cm across
class Petal:
    """One petal, from the middle of the flower outward along +x, then leant, dipped and turned into its place. Its upper and under
    side meet in a soft round edge."""
    L, THICK, EDGE = 3.50, 0.060, 0.045
    def __init__(self, seed, long=1.0, wide=1.08, torn=False, lift=0.42, lean=6.0, dip=0.0, way=0.0, calm=1.0):
        r = np.random.default_rng(seed); self.seed, self.long, self.wide, self.torn, self.lift = seed, long, wide, torn, lift; self.notch, self.nv, self.n2, self.n2v = r.uniform(0.010, 0.026) * calm, r.uniform(-0.25, 0.25), r.uniform(0.0, 0.012) * calm, r.choice([-0.45, 0.45])
        self.skew, self.rise, self.fall, self.stop = r.uniform(-0.06, 0.06) * calm, r.uniform(0.26, 0.34), r.uniform(0.26, 0.36), r.uniform(0.375, 0.435); self.M = spin("z", way) @ spin("y", dip) @ spin("x", lean); q = r.uniform(-1, 1, 40); self.lines = [((i - 5) / 5.5 + 0.03 * q[i], 0.55 + 0.45 * abs(q[i + 11]), 0.42 + 0.22 * q[i + 22], q[i + 11] * 3) for i in range(11)]
    def tip(self, v):
        if self.torn: return self.stop + 0.030 * np.sin(4.1 * v + self.seed) + 0.020 * np.sin(9.7 * v + 2 * self.seed) + 0.012 * np.sin(21 * v + self.seed) - 0.04 * np.abs(v)
        return 1 - 0.385 * (1 - np.sqrt(np.clip(1 - np.abs(v) ** 2.25, 0, 1))) - self.notch * bell(v - self.nv, 0.13) - self.n2 * bell(v - self.n2v, 0.12) + 0.010 * np.sin(2.2 * v + self.seed)
    def half(self, w): return self.wide * (0.13 + 0.87 * ss(-0.02, 0.70, w) ** 0.86)
    def flat(self, u, v): w = u * self.tip(v); return w, w * self.L * self.long, v * self.half(w) + self.skew * np.sin(PI * w)
    placing = (np.eye(3), np.zeros(3))                     # where the whole flower is put, once it is built
    def rim(self, u, v, wide=None):
        """0 on the edge, 1 where the petal has its full thickness."""
        w = u * self.tip(v); slope = (self.tip(np.clip(v + 1e-3, -1, 1)) - self.tip(np.clip(v - 1e-3, -1, 1))) / 2e-3 * self.L / self.wide; d = np.minimum(np.minimum((1 - np.abs(v)) * self.half(w), (1 - u) * self.tip(v) * self.L / np.sqrt(1 + slope ** 2)), u * self.L); return np.sqrt(np.clip(1 - np.clip(1 - d / (wide or self.EDGE), 0, 1) ** 2, 0, 1))
    def at(self, u, v, under=False):
        w, x, y = self.flat(u, v); s = self.seed; mid = ss(0.10, 0.36, w) * (1 - ss(0.78, 1.0, w)); z = 0.11 + self.rise * np.sin(PI * np.clip(w, 0, 1) ** 0.80) - 0.42 * self.fall * np.clip(w, 0, 1) ** 2.4 - 0.085 * ss(0.86, 1.0, w) ** 1.5 + 0.105 * v ** 2 * ss(0.08, 0.55, w) * (1 - 0.5 * ss(0.75, 1.0, w))
        z = z - 0.074 * mid * (bell(v - 0.33 - 0.045 * np.sin(3 * w + s), 0.115) + bell(v + 0.31 + 0.045 * np.sin(3 * w + 1.7 * s), 0.115)) + 0.042 * mid * bell(v - 0.01, 0.17)                     # two folds run along it, as in every daisy
        Q = xyz(w * 2.5, v * 1.0, 0 * w + s * 0.37); z = z + ss(0.1, 0.4, w) * (0.055 * noise(Q, 0.75, 50, 2) * (0.25 + np.abs(v) ** 2) * ss(0.25, 0.9, w) + 0.028 * noise(Q, 0.45, 51, 2)); return (xyz(x, y, z + (-1 if under else 1) * self.THICK / 2 * self.rim(u, v)) @ self.M.T + np.array([0, 0, self.lift])) @ self.placing[0].T + self.placing[1]
    def veins(self, u, v):
        w = u * self.tip(v); out = 0 * w
        for c, k, fork, ph in self.lines:
            line = c * (0.94 + 0.06 * w) + 0.012 * np.sin(7 * w + ph); wide = 0.021 * (1 - 0.45 * w); on = k * ss(1.0, 0.86, w / np.maximum(self.tip(v), 0.1)); out = np.maximum(out, on * bell(v - line, wide))
            for side in (-1, 1): out = np.maximum(out, 0.62 * on * ss(fork, fork + 0.08, w) * bell(v - line - side * 0.075 * ss(fork, 1.02, w) ** 0.8, wide * 0.75))
        return out
    def sheet(self, rect, under=False, view=(-0.03, 3.62, 1.19)):
        """rect: x, y, width of its place in the texture. It lies there as seen from above, not stretched. view: the part of the petal it shows."""
        (x0, y0, w), (a, b, h) = rect, view; k = w / (b - a)
        def uv(u, v): _, x, y = self.flat(u, v); return xyz(x0 + (x - a) * k, y0 + (y + h) * k)
        return Sheet(lambda u, v: self.at(u, v, under), uv, ((0, 1), (-1, 1)), flip=under)
    def low(self, rect, us, vs, **k): return Part.join([self.sheet(rect, under, **k).mesh(us, vs) for under in (False, True)])
    def shells(self): return [(*self.sheet((0, 0, 1), u).shell(40, 30), (0.86, 0.86, 0.85)) for u in (False, True)]
    def paint(self, P, u, v):
        """Near white, for the app to tint: thin tissue that lets light through, cooler along the veins, a breath of green at the root."""
        w = u * self.tip(v); Q = xyz(w, v, 0 * w + self.seed * 0.7); vein = self.veins(u, v); lines, broad = noise(Q, (1.6, 13, 1), 52, 3), noise(Q, (1.4, 2.0, 1), 53, 2); c = mix((0.895, 0.893, 0.880), (0.775, 0.780, 0.806), 0.40 + 0.55 * lines); c = mix(c, (0.955, 0.935, 0.895), 0.32 + 0.40 * broad); c = mix(c, (0.640, 0.660, 0.705), 0.50 * vein); c = mix(c, (0.985, 0.975, 0.950), 0.55 * (1 - self.rim(u, v, 0.16)))
        c = mix(c, "#E3E6B4", 0.60 * ss(0.46, 0.18, w)); c = mix(c, "#C0C983", 0.50 * ss(0.30, 0.08, w)); c = mix(c, "#E8D3A8", 0.85 * ss(0.78, 0.98, u)) if self.torn else c; return c, 0.56, 0.013 * vein + 0.0080 * lines

class Heart(Round):
    """The domed middle: florets on the golden-angle spiral, buds at the top, open toward the rim."""
    def __init__(self, disc, count, base=0.0, seed=8):
        rng = np.random.default_rng(seed); n = self.n = 900; c = (np.arange(n) + 0.5) / n * 2 - 1; X, Y = np.meshgrid(c, c); H, best, lab, op = np.zeros((n, n)), np.full((n, n), 9.0), np.zeros((n, n)), np.zeros((n, n)); self.spots = []; rad = 0.98 * 0.90 * math.sqrt(1 / count)
        for i in range(int(count * 1.10)):
            q = 0.90 * math.sqrt((i + 0.5) / count); a = i * PI * (3 - math.sqrt(5)); x, y = q * math.cos(a), q * math.sin(a); lo = lambda t: int(np.clip((t - 2.2 * rad + 1) / 2 * n, 0, n)); hi = lambda t: int(np.clip((t + 2.2 * rad + 1) / 2 * n + 1, 0, n)); w = (slice(lo(y), hi(y)), slice(lo(x), hi(x))); dx, dy = X[w] - x, Y[w] - y; d = np.hypot(dx, dy) / rad
            o = float(ss(0.50, 0.74, q + rng.uniform(-0.05, 0.05))); star = 0.5 + 0.5 * np.cos(5 * np.arctan2(dy, dx) + rng.uniform(0, 6.28)); bud = np.sqrt(np.clip(1 - (d / 1.02) ** 2, 0, 1)) - 0.16 * bell(d, 0.26); cup = np.clip(1 - (np.abs(d - 0.52 - 0.14 * star) / 0.46) ** 2, 0, 1) ** 0.6 * (0.80 + 0.20 * star)
            near = d < best[w]; H[w] = np.maximum(H[w], rng.uniform(0.90, 1.08) * ((1 - o) * bud + o * cup)); best[w] = np.where(near, d, best[w]); lab[w] = np.where(near, rng.random(), lab[w]); op[w] = np.where(near, o, op[w]); self.spots.append((x, y, rad))
        self.H, self.lab, self.open, self.up = ndimage.gaussian_filter(H, 0.8), lab, op, 0.045 * math.sqrt(430 / count); k = HUB / 0.94; super().__init__([(r * k, z * k + base) for r, z in [(0, 0.52), (0.22, 0.515), (0.44, 0.475), (0.62, 0.40), (0.76, 0.29), (0.86, 0.15), (0.90, 0.02), (0.90, -0.08), (0.84, -0.16)]], disc)
        self.at = lambda s, th: self.point(s, th) + self.up * (self.look(self.H, s, th) - 0.35)[..., None] * self.out(s, th)
    def out(self, s, th): t = np.gradient(self.p, axis=0); t = t / np.linalg.norm(t, axis=1, keepdims=True); r, z = np.interp(s, self.s, -t[:, 1]), np.interp(s, self.s, t[:, 0]); return xyz(r * np.cos(th), r * np.sin(th), z)
    def look(self, img, s, th, order=1): q = s / self.S; return ndimage.map_coordinates(img, [(q * np.sin(th) + 1) / 2 * self.n - 0.5, (q * np.cos(th) + 1) / 2 * self.n - 0.5], order=order, mode="nearest")
    def paint(self, P, s, th):
        h, r, o = self.look(self.H, s, th), self.look(self.lab, s, th, 0), self.look(self.open, s, th); c = mix(mix("#D88A08", "#F0B024", r), mix("#F29A0C", "#FFBE28", r), o); c = mix(c, "#FFD45A", 0.60 * ss(0.72, 1.0, h)); return mix(c, "#A85A04", 0.85 * ss(0.55, 0.05, h)), 0.62, 0.0
    def bumpy(self):
        """A mesh whose florets are really there, for the big flower: a point on each floret, a ring round it, and the valleys between."""
        q = []
        for x, y, rad in self.spots:
            if math.hypot(x, y) < 0.965: t = math.atan2(y, x); q.append((x, y)); q += [(x + 0.62 * rad * math.cos(t + 2 * PI * j / 5), y + 0.62 * rad * math.sin(t + 2 * PI * j / 5)) for j in range(5)]
        c = np.array([p[:2] for p in self.spots]); low = c[Delaunay(c).simplices].mean(1); q = np.vstack([q, low[np.hypot(*low.T) < 0.96]]); q = np.vstack([q[np.hypot(*q.T) < 0.985], [(math.cos(a), math.sin(a)) for a in np.linspace(0, 2 * PI, 48, endpoint=False)]]); F = Delaunay(q).simplices; e = q[F]; ccw = np.cross(e[:, 1] - e[:, 0], e[:, 2] - e[:, 0]) if q.shape[1] == 3 else (e[:, 1, 0] - e[:, 0, 0]) * (e[:, 2, 1] - e[:, 0, 1]) - (e[:, 1, 1] - e[:, 0, 1]) * (e[:, 2, 0] - e[:, 0, 0]); F = np.where((ccw > 0)[:, None], F, F[:, ::-1])
        s, th = np.clip(np.hypot(*q.T) * self.S, 1e-3, self.S), np.arctan2(q[:, 1], q[:, 0]); P = self.at(s, th); fn = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); N = np.zeros_like(P); [np.add.at(N, F[:, j], fn) for j in range(3)]; N = unit(N); _, t = self.frame(s, th); return Part(P, N, np.concatenate([unit(t[:, :3] - N * (t[:, :3] * N).sum(-1, keepdims=True)), t[:, 3:]], 1), self.place(s, th), F)

DAISY_BIG, DAISY_HEART, DAISY_HUB, DAISY_CUP = (0.006, 0.592, 0.625), (0.818, 0.818, 0.174), (0.722, 0.530, 0.088), (0.906, 0.530, 0.088); DAISY = [22.5 + 45 * k for k in range(8)]
CALYX = [(0, 0.60), (0.5, 0.60), (0.88, 0.58), (1.02, 0.545), (1.04, 0.49), (0.96, 0.38), (0.74, 0.235), (0.50, 0.15), (0.40, 0.09), (0.375, 0.03), (0.35, 0.0), (0, 0)]
TIP, STEM = 26.0, (0.650, 0.356, 0.330, 0.075)
def daisy():
    rng = np.random.default_rng(6); U, V = [0, 0.18, 0.38, 0.58, 0.77, 0.92, 0.985, 1.0], [-1, -0.985, -0.93, -0.81, -0.60, -0.34, -0.08, 0.20, 0.46, 0.70, 0.87, 0.965, 1]; petals, torn, how = [], {}, []
    for k, a in enumerate(DAISY): how.append(dict(long=rng.uniform(0.975, 1.02), wide=1.10 * rng.uniform(0.965, 1.035), lean=6.0 + rng.uniform(-1.0, 1.0), dip=rng.uniform(-1.2, 1.4), way=a + rng.uniform(-1.6, 1.6))); petals.append((Petal(30 + k, **how[-1]), (0.006 + 0.249 * (k % 4), 0.006 + 0.170 * (k // 4), 0.240)))
    for j, a in enumerate((157.5, 202.5, 247.5)): k = DAISY.index(a); torn[k] = (Petal(30 + k, torn=True, **how[k]), (0.010 + 0.205 * j, 0.375, 0.195), (0.55, 1.75, 0.62))
    lean = spin("x", TIP); low = min(p.low(r, U, V).moved(lean).P[:, 2].min() for p, r in petals); put = np.array([0, 0.20, -low])
    for p in [p for p, _ in petals] + [p for p, _, _ in torn.values()]: p.placing = (lean, put)
    foot = put + lean @ np.array([0, 0, 0.12]); way = smooth_path([foot, foot + [0, 0.30, -0.55], [0, foot[1] + 0.85, 0.24], [0, foot[1] + 1.55, 0.17], [0, foot[1] + 2.25, 0.18]], 120); along = np.linspace(0, 1, 120)
    def stalk(t, th): y, z = np.interp(t, along, way[:, 1]), np.interp(t, along, way[:, 2]); dy, dz = np.interp(t, along, np.gradient(way[:, 1])), np.interp(t, along, np.gradient(way[:, 2])); l = np.hypot(dy, dz); r = 0.165 * np.sqrt(np.clip(1 - np.clip((t - 0.97) / 0.03, 0, 1) ** 2, 0, 1)); return xyz(r * np.cos(th), y - r * np.sin(th) * dz / l, z + r * np.sin(th) * dy / l)
    stem = Sheet(stalk, lambda t, th: xyz(STEM[0] + STEM[2] * t, STEM[1] + STEM[3] * th / (2 * PI)), ((0, 1), (0, 2 * PI)), flip=True)
    hub, big = Heart(DAISY_HUB, 150, base=0.66), Heart(DAISY_HEART, 190, base=0.24); calyx = Round(CALYX, DAISY_CUP, lambda r, z, th, s: (r * (1 + 0.05 * np.abs(np.sin(6.5 * back(th))) ** 0.7 * ss(0.7, 1.0, r)), z))
    def leafy(P, s, th): r, _ = calyx.rz(s); v = np.abs(np.cos(6.5 * back(th))) ** 24 * ss(0.5, 0.9, r); n = noise(P, 2.0, 60, 3); return mix(mix("#4C7A2B", "#7DA648", 0.5 + 0.5 * n), "#A6C46E", 0.6 * v), 0.6, 0.010 * v + 0.006 * n
    def stringy(P, t, th): n = noise(P, (5, 1.2, 5), 62, 3); return mix(mix("#5B8A34", "#8DB254", 0.5 + 0.5 * n), "#C9C58A", 0.8 * ss(0.955, 0.99, t)), 0.6, 0.008 * n
    # the big one stands alone, with nothing but its heart
    one = Petal(77, wide=1.10, lift=0.0, lean=4.5, way=-90, calm=0.8); us, vs = np.r_[0, 0.015, np.linspace(0.08, 0.90, 13), 0.96, 0.99, 1.0], np.r_[-1, -0.985, np.linspace(-0.92, 0.92, 15), 0.985, 1]; one.lift = -one.low(DAISY_BIG, us, vs).P[:, 2].min(); low1, heart = one.low(DAISY_BIG, us, vs), big.bumpy()
    head, cup_ = hub.placed(lean, put), calyx.placed(lean, put); middle = [(*head.shell(60, 90), "#D9930F"), (*cup_.shell(60, 90), "#5E8C36"), (*stem.shell(40, 16), "#6E9A42")]; full = Sky([m for p, _ in petals for m in p.shells()] + middle); after = Sky([m for k, (p, _) in enumerate(petals) if k not in torn for m in p.shells()] + [m for p, _, _ in torn.values() for m in p.shells()] + middle); alone = Sky(one.shells() + [(*big.shell(80, 160), "#D9930F")])
    at = Atlas().add(one.sheet(DAISY_BIG), one.paint, alone, bright=0.15).add(big, big.paint, alone).add(head, hub.paint, full).add(cup_, leafy, full).add(stem, stringy, full)
    for p, r in petals: at.add(p.sheet(r), p.paint, full, bright=0.15)
    for p, r, view in torn.values(): at.add(p.sheet(r, view=view), p.paint, after, bright=0.10)
    whole = [p.low(r, U, V) for p, r in petals]; mid = [head.low([0, *np.linspace(0.16, 0.90, 5) * hub.S, hub.S], 22), cup_.low(calyx.rings(0.03, 40), 26), stem.mesh([0, 0.2, 0.4, 0.55, 0.75, 0.96, 1.0], np.linspace(0, 2 * PI, 9))]; stubs = {k: p.low(r, [0.30, 0.60, 0.88, 1.0], [-1, -0.93, -0.72, -0.5, -0.25, 0, 0.25, 0.5, 0.72, 0.93, 1], view=view) for k, (p, r, view) in torn.items()}; other = [DAISY.index((180 - DAISY[k]) % 360) for k in stubs]
    left = Part.join([w for k, w in enumerate(whole) if k not in stubs] + [*stubs.values()] + mid); right = Part.join([w for k, w in enumerate(whole) if k not in other] + [p.moved(MIRROR) for p in stubs.values()] + mid)
    line = np.concatenate([np.stack([np.linspace(0.02, 1, 14), np.full(14, -1.0)], 1), np.stack([np.ones(23), np.linspace(-1, 1, 25)[1:-1]], 1), np.stack([np.linspace(1, 0.02, 14), np.full(14, 1.0)], 1)]); out = one.at(line[:, 0], line[:, 1])
    write("daisy", compose(at, whole + [*stubs.values()] + mid + [low1, heart], shade=0.80), dict(daisy_whole=Part.join(whole + mid), daisy_broken_left=left, daisy_broken_right=right), dict(daisy_petal=low1, daisy_heart=heart), tangents=False, quality=(80, 58, 66), note=dict(light_at=[0, 0.005, 0], tipped_degrees=TIP,
          flower=dict(width=round(2 * float(np.hypot(low1.P[:, 0], low1.P[:, 1]).max()) / 100, 4), petal_outline=[[round(float(x) / 100, 5), round(float(z) / 100, 5), round(float(-y) / 100, 5)] for x, y, z in out]), tint_all_but=[[x, round(1 - y, 4), r] for x, y, r in (DAISY_HEART, DAISY_HUB, DAISY_CUP)]))


# ====================================================================================================================
# 3. the teacup: round, no handle, so nothing about a whole one points left or right
CUP = [(0, 2.35), (1.0, 2.35), (2.0, 2.35), (2.8, 2.35), (3.17, 2.36), (3.30, 2.43), (3.38, 2.66), (3.47, 3.12), (3.55, 3.60), (3.62, 4.02), (3.70, 4.50), (3.76, 4.90), (3.81, 5.08), (3.88, 5.16), (3.95, 5.12), (4.00, 4.98), (3.99, 4.70), (3.94, 4.10), (3.84, 3.30), (3.66, 2.45), (3.36, 1.65), (2.92, 1.00), (2.45, 0.62), (2.22, 0.49),
       (2.14, 0.40), (2.11, 0.25), (2.09, 0.08), (2.00, 0.0), (1.86, 0.0), (1.76, 0.08), (1.70, 0.24), (1.5, 0.32), (0.8, 0.35), (0, 0.36)]
CUP_DISC, CUP_BREAK = (0.425, 0.575, 0.417), (0.010, 0.030, 0.97, 0.090)
def cup_shape(r, z, th, s): a = back(th); k = np.clip(z / 5, 0, 1); return r * (1 + (0.0050 * np.cos(2 * a) + 0.0035 * np.cos(3 * a) - 0.0020 * np.cos(5 * a)) * k * ss(1.5, 3.0, r)), z + 0.022 * np.cos(2 * a + 0.0) * ss(4.0, 5.1, z) - 0.014 * np.cos(3 * a) * ss(4.0, 5.1, z)
def cup():
    body = Round(CUP, CUP_DISC, cup_shape, lambda r, z, s: np.where((r < 1.7) & (z < 0.4), 0.30, 1.0) * np.where(z > 4.7, 1.25, 1.0)); edge, lip, foot = body.find(3.30, 2.43, 2.0), body.find(3.90, 5.16), body.find(2.17, 0.44, 8.0)
    def glaze(P, s, th):
        z, a = P[..., 2], back(th); big, mid = noise(P, 0.45, 71, 3), noise(P, 1.7, 72, 3); d, r = dots(P, 0.34, 73); rings = noise(P, (0.10, 0.10, 3.2), 74, 2); run = 0.10 * np.cos(5 * a) + 0.07 * np.cos(9 * a) + 0.05 * big
        c = mix("#BBA2E6", "#D0BDF2", 0.5 + 0.38 * big + 0.16 * rings); c = mix(c, "#E2D6F8", 0.50 * ss(3.7, 5.0, z + 0.25 * big)); c = mix(c, "#9779CB", 0.70 * ss(1.05 + run, 0.62 + run, z)); c = mix(c, "#5B4468", 0.65 * ss(0.030, 0.016, d) * (r > 0.80))                  # the glaze is thin near the lip and pools above the foot
        c = mix("#F6F1EA", c, ss(lip + 0.03, lip + 0.16, s + 0.03 * mid)); c = mix(c, "#E9D9C8", 0.55 * bell(s - lip - 0.10, 0.07)); bare = ss(foot - 0.03, foot + 0.03, s + 0.02 * mid); c = mix(c, mix("#D9C6AC", "#C9B293", 0.5 + 0.5 * noise(P, 6, 75, 2)), bare)
        tea = ss(edge + 0.010, edge - 0.012, s); deep = np.clip((edge - s) / 2.3, 0, 1) ** 0.8 + 0.05 * noise(P, 0.6, 76, 3); c = mix(c, ramp(deep, [(0.0, "#E09A42"), (0.07, "#D27E2C"), (0.30, "#B85E1E"), (0.75, "#9C4614"), (1.0, "#8E3C10")]), tea); return c, 0.22 + 0.58 * bare - 0.07 * tea, (1 - tea) * (1 - bare) * 0.0055 * rings + 0.004 * bare * noise(P, 7, 77, 2)
    chip, knife = rim_break(body, edge, lip, 5.10, 1.66, 0.50, CUP_BREAK, 23, 0.60, rough=0.20); stone = raw_clay("#E9D6BC", "#D2B998", grain=0.8)
    def broken(P, a, q): c, r, h = stone(P, a, q); inside, outside = ss(0.245, 0.215, q), ss(0.755, 0.785, q); return mix(mix(c, "#FBF7F1", inside), "#B49BDC", outside), r - 0.6 * np.maximum(inside, outside), h                                  # a thin line of glaze on either side of the wall
    low = body.low(body.rings(0.024, 29, (edge,)), 64); left, right = cut(low, knife), cut(low, knife.moved(MIRROR)); full, torn = Sky([body.lit(glaze, 200, 220)]), Sky([(left.P, left.F[left.S == 0], "#C9BCE0"), (left.P, left.F[left.S == 1], "#E6DACA")]); at = Atlas().add(body, glaze, full, bright=0.15).add(chip, broken, torn, lift=0.03)
    write("cup", compose(at, [low, left.only(1)], shade=0.62), dict(cup_whole=low, cup_broken_left=left, cup_broken_right=right), quality=(84, 87, 74), note=dict(steam_at=[0, 0.0235, 0], light_at=[0, 0.0235, 0])); return open_edges(low), open_edges(left), open_edges(right)


# ====================================================================================================================
# 4. the apple
APPLE = [(0, 4.98), (0.16, 5.00), (0.38, 5.20), (0.70, 5.66), (1.08, 6.10), (1.55, 6.38), (2.10, 6.42), (2.68, 6.14), (3.22, 5.52), (3.58, 4.68), (3.73, 3.80), (3.72, 2.95), (3.52, 2.10), (3.14, 1.30), (2.62, 0.62), (2.10, 0.18), (1.70, 0.02), (1.38, 0.0), (1.10, 0.10), (0.80, 0.34), (0.48, 0.58), (0.20, 0.68), (0, 0.70)]
APPLE_DISC, APPLE_BITE, APPLE_LEAF, APPLE_STEM = (0.378, 0.622, 0.372), (0.010, 0.010, 0.52, 0.225), (0.770, 0.300, 0.215), (0.800, 0.080, 0.17, 0.17)
def apple_shape(r, z, th, s): a = back(th); low, top = ss(3.4, 0.2, z), ss(4.6, 6.2, z) * ss(0.5, 1.6, r); return r * (1 + 0.020 * np.cos(5 * a) * low + 0.010 * np.cos(5 * a) * top + 0.006 * np.cos(2 * a) - 0.006 * np.cos(3 * a)), z + 0.10 * np.cos(5 * a) * top + 0.045 * (1 - np.cos(5 * a)) * ss(0.9, 0.0, z) * ss(0.6, 1.5, r)

def bite_sheet(rect, deep=2.75, wide=3.35, tall=3.75, up=20.0, reach=6.0):
    """Where teeth went in: a scoop with the marks of the upper and the lower row. a runs round it, b from its middle to its edge and on, out of the apple."""
    x0, y0, w, h = rect; inward = -np.array([math.cos(R(WAY)) * math.cos(R(up)), math.sin(R(WAY)) * math.cos(R(up)), math.sin(R(up))]); side = unit(np.cross([0, 0, 1.0], inward)); high = np.cross(inward, side) * -1; high = high if high[2] > 0 else -high; start = -inward * 3.95 + np.array([0, 0, 3.55])
    def at(a, b):
        q = np.clip(b, 0, 1); g = np.abs(np.cos(PI * (q * np.cos(a) * wide) / 0.92 + np.where(np.sin(a) > 0, 0.35, 1.1))); edge = 1 + 0.045 * (g - 0.6) * ss(0.25, 0.8, np.abs(np.sin(a))); x, y = wide * q * edge * np.sign(np.cos(a)) * np.abs(np.cos(a)) ** 0.94, tall * q * edge * np.sign(np.sin(a)) * np.abs(np.sin(a)) ** 0.94
        d = deep * np.clip(1 - q ** 3.4, 0, 1) ** 0.60 - 0.115 * (1 - g) * ss(0.10, 0.42, q * np.abs(np.sin(a))) * (1 - ss(0.9, 1.0, q)) + 0.10 * bell(y, 0.38) * (1 - q ** 2) - reach * np.clip(b - 1, 0, 9); return start + x[..., None] * side + y[..., None] * high + d[..., None] * inward
    def uv(a, b): q = np.clip(b, 0, 1); return xyz(x0 + w * (0.5 + 0.5 * q * np.cos(a)), y0 + h * (0.5 + 0.5 * q * np.sin(a)))
    return Sheet(at, uv, ((0, 2 * PI), (0, 1)), grid=(90, 12)), Sheet(at, uv, ((-9, 99), (0, 9)))

def leaf_sheet(rect, long=3.5, wide=0.92, thick=0.030):
    """The apple's leaf: it stands up behind the stem, so it shows its face to the person and points neither left nor right."""
    x0, y0, w = rect; k = w / (2 * wide + 0.10)
    def flat(u, v): t = np.clip(u, 0, 1); half = wide * np.sin(PI * t ** 0.78) ** 0.80 * (1 - 0.10 * t) * (1 + 0.020 * np.abs(np.sin(15 * PI * t))); return v * half, t * long
    def make(under):
        def at(u, v):
            x, y = flat(u, v); rise, fold, wave_ = 0.80 * y - 0.115 * y ** 2, 0.34 * np.abs(x) ** 1.25, 0.05 * np.sin(5 * u + 0.8) * v ** 2 + 0.035 * np.cos(14 * u) * np.abs(v) ** 3; edge = np.sqrt(np.clip(1 - np.clip(1 - np.minimum((1 - np.abs(v)) * wide, np.minimum(u, 1 - u) * long) / 0.05, 0, 1) ** 2, 0, 1)); return xyz(x, 0.10 + 0.86 * y - 0.02 * y ** 2, 5.62 + rise + fold + wave_ + (-1 if under else 1) * thick / 2 * edge)
        return Sheet(at, lambda u, v: (lambda x, y: xyz(x0 + (x + wide + 0.05) * k, y0 + (y + 0.05) * k))(*flat(u, v)), ((0, 1), (-1, 1)), flip=not under)
    return make(False), make(True), flat

def stem_sheet(rect):
    x0, y0, w, h = rect; path = smooth_path([(0, 0.0, 4.90), (0, 0.02, 5.5), (0, 0.07, 6.2), (0, 0.17, 6.95), (0, 0.24, 7.30)], 200)
    def at(t, th): y, z = (np.interp(t, np.linspace(0, 1, 200), path[:, k]) for k in (1, 2)); r = np.interp(t, [0, 0.25, 0.75, 0.93, 1.0], [0.155, 0.115, 0.115, 0.175, 0.165]) * np.sqrt(np.clip(1 - np.clip((t - 0.965) / 0.035, 0, 1) ** 2, 0, 1)); return xyz(r * np.cos(th), y + r * np.sin(th), z + 0.03 * np.clip((t - 0.965) / 0.035, 0, 1))
    return Sheet(at, lambda t, th: xyz(x0 + w * th / (2 * PI), y0 + h * t), ((0, 1), (0, 2 * PI)), flip=True)

def apple():
    body = Round(APPLE, APPLE_DISC, apple_shape, lambda r, z, s: np.where(s > 7.6, 0.42, 1.0)); top, under, flat = leaf_sheet(APPLE_LEAF); stem = stem_sheet(APPLE_STEM); scoop, ring = bite_sheet(APPLE_BITE); knife = blade(ring, np.linspace(0, 2 * PI, 48, endpoint=False), np.r_[0, 0.12, 0.30, 0.48, 0.64, 0.77, 0.87, 0.94, 0.985, 1.0, 1.35], scoop)
    def skin(P, s, th):
        a = back(th); round_ = lambda k, z: xyz(np.cos(a) * k, np.sin(a) * k, z); long, thin, tiny = noise(round_(6.0, s * 0.30), 1.0, 81, 3, 0.55), noise(round_(14.0, s * 0.42), 1.0, 82, 3, 0.6), noise(round_(34.0, s * 1.1), 1.0, 83, 2); patch = noise(P, 0.20, 84, 2)
        streak = ss(-0.10, 0.85, 0.62 * long + 0.55 * thin + 0.28 * tiny - 0.16 + 0.26 * patch) * ss(0.9, 1.9, s) * ss(9.6, 5.4, s); c = mix("#B5141C", "#8C0C16", 0.40 + 0.5 * noise(P, 0.35, 85, 2)); c = mix(c, "#C62A1E", 0.45 * ss(-0.5, 0.8, thin + 0.4 * tiny)); c = mix(c, "#DB5A2A", 0.85 * ss(0.05, 0.55, streak)); c = mix(c, "#EDB04A", 0.80 * ss(0.40, 1.0, streak))
        c = mix(c, "#C9B24E", 0.90 * ss(1.25, 0.45, s + 0.22 * long + 0.10 * thin)); c = mix(c, "#8E7340", 0.55 * ss(0.62, 0.20, s + 0.10 * thin)); c = mix(c, "#CDB257", 0.75 * ss(8.9, 10.2, s + 0.35 * long))
        d, r = dots(P, 0.36, 86); spot = ss(0.034, 0.018, d) * (r > 0.35) * ss(1.2, 2.4, s); return mix(c, "#F0CF9A", 0.60 * spot), 0.30 + 0.25 * ss(0.9, 0.4, s) + 0.10 * spot, 0.0
    outline = cKDTree(body.p)
    def flesh(P, a, b):
        d = outline.query(np.stack([np.hypot(P[..., 0], P[..., 1]), P[..., 2]], -1))[0]; n, f = noise(P, 1.3, 91, 3), noise(P, 6.0, 92, 3, 0.6); c = mix("#F5E9C4", "#EBD9A2", 0.45 + 0.35 * n + 0.18 * f); c = mix(c, "#E3DFA0", 0.55 * bell(d - 0.16, 0.13)); c = mix(c, "#D9C27C", 0.35 * ss(1.35, 2.1, d)); c = mix(c, "#C23A2C", ss(0.075, 0.035, d + 0.008 * f)); return c, 0.46, 0.0035 * f + 0.006 * n
    def leafy(P, u, v): x, y = flat(u, v); m = bell(x, 0.030 + 0.02 * (1 - u)); t = (np.abs(x) - 0.0); side = np.abs(((y - 0.95 * t) / 0.46 + 0.5) % 1 - 0.5) * 0.46; vein = np.maximum(m, 0.75 * bell(side, 0.026) * ss(1.0, 0.75, np.abs(v)) * ss(0.02, 0.10, u)); n = noise(P, 1.3, 95, 3); c = mix("#3F7A26", "#6AA03A", 0.5 + 0.45 * n); return mix(c, "#B5CF7C", 0.62 * vein), 0.42, -0.014 * vein + 0.006 * n
    def bark(P, t, th): n = noise(P, (7, 7, 1.6), 97, 3, 0.6); return mix(mix("#5A3D22", "#8A6A3C", 0.45 + 0.45 * n), "#7E8B45", 0.45 * ss(0.25, 0.0, t)), 0.8, 0.010 * n
    low = body.low(body.rings(0.022, 21), 56); extra = [stem.mesh([0, 0.3, 0.6, 0.85, 0.94, 0.975, 1.0], np.linspace(0, 2 * PI, 9)), *(q.mesh([0, 0.04, 0.16, 0.32, 0.50, 0.68, 0.84, 0.95, 1.0], [-1, -0.92, -0.5, 0, 0.5, 0.92, 1]) for q in (top, under))]; left, right = cut(low, knife), cut(low, knife.moved(MIRROR))
    twig = [(*stem.shell(30, 20), "#7A5830"), (*top.shell(40, 20), "#5C9133"), (*under.shell(40, 20), "#5C9133")]; full, torn = Sky([body.lit(skin, 200, 200), *twig]), Sky([(left.P, left.F[left.S == 0], "#A8201C"), (left.P, left.F[left.S == 1], "#EFE0B2"), *twig]); at = Atlas().add(body, skin, full, bright=0.10).add(stem, bark, full).add(top, leafy, full, bright=0.2).add(scoop, flesh, torn, bright=0.42, lift=0.03)
    write("apple", compose(at, [low, left.only(1), *extra[:2]]), dict(apple_whole=Part.join([low, *extra]), apple_broken_left=Part.join([left, *extra]), apple_broken_right=Part.join([right, *extra])), quality=(82, 90, 74), note=dict(light_at=[0, 0.066, 0])); return open_edges(low), open_edges(left), open_edges(right)


# ====================================================================================================================
# 5. the biscuit
BISCUIT = [(0, 0.90), (0.8, 0.905), (1.6, 0.915), (2.3, 0.930), (2.80, 0.925), (3.00, 0.890), (3.11, 0.80), (3.16, 0.66), (3.175, 0.45), (3.16, 0.22), (3.09, 0.07), (2.94, 0.0), (2.2, 0.0), (1.2, 0.0), (0, 0.0)]
BISCUIT_DISC, BISCUIT_BREAK = (0.425, 0.575, 0.417), (0.012, 0.012, 0.80, 0.120)
def biscuit_shape(r, z, th, s): a = back(th); wavy = np.sqrt(np.cos(11 * a) ** 2 + 0.02); return r * (1 + 0.007 * np.cos(2 * a) - 0.006 * np.cos(3 * a)) + 0.120 * (wavy - 0.62) * ss(2.70, 3.05, r), z - 0.022 * (1 - wavy) * ss(2.5, 3.0, r) * ss(0.4, 0.9, z)
def bitten(rect):
    """Three bites out of the side, one beside the other. a: cm along the outline, b: cm up through the biscuit."""
    x0, y0, w, h = rect; c = R(WAY); rng = np.random.default_rng(3); o = 3.22 * np.array([math.cos(c), math.sin(c)]); psi = np.linspace(0, 2 * PI, 2400, endpoint=False); d = np.stack([np.cos(psi + c + PI), np.sin(psi + c + PI)], -1); far = np.zeros(len(psi))
    for turn, rad in ((-0.56, 1.63), (0.0, 1.80), (0.57, 1.56)): m = 3.09 * np.array([math.cos(c + turn), math.sin(c + turn)]) - o; q = d @ m; disc = rad ** 2 - (m @ m) + q * q; far = np.maximum(far, np.where(disc > 0, q + np.sqrt(np.maximum(disc, 0)), 0))
    line = o + far[:, None] * d; line = np.vstack([line, line[:1]]); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(line, axis=0), axis=1))]; total = s[-1]; inside = np.hypot(*line[:-1].T) < 3.32; half = np.interp(1.0, [0, 1], [0, 0]); k = np.where(~inside)[0]; a1, a0 = s[k[0]], s[k[-1]] - total; out = unit(np.stack([np.gradient(line[:, 1]), -np.gradient(line[:, 0])], -1)); out[0] = out[-1] = unit(out[1:2] + out[-2:-1])[0]
    def at(a, b, rough=1.0):
        t = np.mod(a, total); p = np.stack([np.interp(t, s, line[:, j]) for j in (0, 1)], -1); n = np.stack([np.interp(t, s, out[:, j]) for j in (0, 1)], -1); Q = xyz(p[..., 0], p[..., 1], b); e = 0.10 * (b - 0.45) + 0.050 * noise(Q, 1.5, 31, 2) + rough * 0.012 * noise(Q, 5.0, 32, 2); return np.concatenate([p + e[..., None] * n, np.broadcast_to(b, t.shape)[..., None] * 1.0], -1)
    uv = lambda a, b: xyz(x0 + w * np.clip((a - a0) / (a1 - a0), 0, 1), y0 + h * np.clip(b, 0, 1)); plain = lambda a, b: at(a, b, 0.4); return Sheet(at, uv, ((a0, a1), (0, 1)), grid=(60, 3)), Sheet(plain, uv, ((-99, 99), (-9, 9))), total, (a0, a1)

def biscuit():
    body = Round(BISCUIT, BISCUIT_DISC, biscuit_shape, lambda r, z, s: np.where((z < 0.05) & (r < 2.9), 0.22, 1.0)); holes = [(0, 0)] + [(1.12, 60 * k + 30) for k in range(6)] + [(2.14, 30 * k + 15) for k in range(12)]; hx = np.array([[r * math.cos(R(a + 90)), r * math.sin(R(a + 90))] for r, a in holes]); face, ring, total, (a0, a1) = bitten(BISCUIT_BREAK)
    rng = np.random.default_rng(12); q = 2.95 * np.sqrt(rng.random(420)); a = rng.uniform(0, 2 * PI, 420); sx = np.stack([q * np.cos(a), q * np.sin(a)], -1); sx = sx[np.min(np.linalg.norm(sx[:, None] - hx[None], axis=-1), 1) > 0.20]; sr, st, clear, tree, holes_ = rng.uniform(0.024, 0.054, len(sx)), rng.uniform(0, PI, len(sx)), rng.uniform(0.35, 1.0, len(sx)), cKDTree(sx), cKDTree(hx)
    def baked(P, s, th):
        r, z = body.rz(s); up = ss(0.55, 0.88, z) * (s < 3.6); big, mid, fine = noise(P, 0.5, 33, 3), noise(P, 2.6, 34, 3), noise(P, 9.0, 35, 3, 0.6); brown = ss(1.9, 3.15, r + 0.25 * big) * 0.75 + 0.35 * ss(0.75, 0.25, z) * (s > 2.5) + 0.8 * (z < 0.06) * (s > 3); c = ramp(0.5 + 0.30 * big + 0.22 * mid - 0.55 * brown, [(-0.3, "#A5662A"), (0.0, "#C18338"), (0.30, "#D89F50"), (0.60, "#E6B86C"), (1.0, "#F0CC88")]); c = c * (1 + 0.06 * fine)[..., None]
        d, _ = dots(P, 0.20, 36); pore = ss(0.050, 0.018, d) * ss(0.2, 0.6, mid + 0.4); c = mix(c, "#A06A2E", 0.45 * pore); hd = holes_.query(P[..., :2])[0]; hole = ss(0.125, 0.085, hd) * up; lip = bell(hd - 0.165, 0.05) * up; c = mix(c, "#7A4A1C", 0.85 * hole); c = mix(c, "#F2D191", 0.35 * lip)
        dd, i = tree.query(P[..., :2], k=2); high = 0.0; sugar = 0.0
        for j in (0, 1): e = P[..., :2] - sx[i[..., j]]; t = st[i[..., j]]; u, v = e[..., 0] * np.cos(t) + e[..., 1] * np.sin(t), -e[..., 0] * np.sin(t) + e[..., 1] * np.cos(t); m = (np.abs(u / 1.2) ** 3.2 + np.abs(v) ** 3.2) ** (1 / 3.2) / sr[i[..., j]]; k = ss(1.05, 0.70, m) * up * clear[i[..., j]]; sugar = np.maximum(sugar, k); high = np.maximum(high, 0.026 * ss(1.05, 0.40, m) * up)
        c = mix(c, "#FFF8EA", 0.82 * sugar); return c, 0.74 - 0.42 * sugar + 0.1 * pore, 0.018 * mid + 0.0075 * fine + 0.010 * lip - 0.075 * hole - 0.018 * pore + high
    def crumb(P, a, b):
        n, f = noise(P, 1.8, 37, 3), noise(P, 6.0, 38, 3, 0.6); d, r = dots(P, 0.26, 39); pore = ss(0.080, 0.030, d) * (r > 0.45); c = mix("#F6C67E", "#FFE2AC", 0.55 + 0.35 * n + 0.22 * f); crust = np.maximum(ss(0.15, 0.03, P[..., 2]), ss(0.80, 0.90, P[..., 2])); c = mix(c, "#E0983F", 0.65 * crust); return mix(c, "#D28C3C", 0.60 * pore), 0.92, 0.008 * n + 0.0035 * f - 0.011 * pore
    knife = blade(ring, np.concatenate([np.linspace(a0, a1, 54), np.linspace(a1, a0 + total, 14)[1:-1]]), np.array([-0.5, 0.0, 0.32, 0.64, 0.95, 1.5]), face); low = body.low(body.rings(0.008, 26), 132); left, right = cut(low, knife), cut(low, knife.moved(MIRROR)); full, torn = Sky([body.lit(baked, 160, 360)]), Sky([(left.P, left.F[left.S == 0], "#D9A558"), (left.P, left.F[left.S == 1], "#EFD39B")])
    at = Atlas().add(body, baked, full).add(face, crumb, torn, bright=0.55, lift=0.04); write("biscuit", compose(at, [low, left.only(1)]), dict(biscuit_whole=low, biscuit_broken_left=left, biscuit_broken_right=right), quality=(80, 62, 70), note=dict(light_at=[0, 0.0095, 0])); return open_edges(low), open_edges(left), open_edges(right)


# ====================================================================================================================
# 6. the felt mat they stand on when people choose
MAT = [(0, 0.40), (2.0, 0.40), (4.4, 0.40), (5.10, 0.395), (5.36, 0.36), (5.48, 0.27), (5.50, 0.18), (5.44, 0.07), (5.30, 0.0), (3.0, 0.0), (0, 0.0)]
def mat():
    n = T * FINE; rng = np.random.default_rng(5); tint, high = Image.new("L", (n, n), 128), Image.new("L", (n, n), 96); d1, d2 = ImageDraw.Draw(tint), ImageDraw.Draw(high); k = n / 1024
    for i in range(9000):                                  # wool: short curled fibres in every direction, some lighter, some darker
        x, y, a, l, b = rng.uniform(0, n), rng.uniform(0, n), rng.uniform(0, 2 * PI), rng.uniform(14, 52) * k, rng.uniform(-1.6, 1.6); t = np.linspace(0, 1, 9); w = a + b * t; px = list(zip(x + np.cumsum(np.cos(w)) * l / 9, y + np.cumsum(np.sin(w)) * l / 9)); d1.line(px, fill=int(np.clip(rng.normal(128, 46), 0, 255)), width=max(1, round(1.5 * k))); d2.line(px, fill=int(rng.uniform(70, 235)), width=max(1, round(1.7 * k)))
    tint, high = (ndimage.gaussian_filter(np.asarray(q, float) / 255, 0.9 * k) for q in (tint, high)); disc = Round(MAT, (0.5, 0.5, 0.496), lambda r, z, th, s: (r * (1 + 0.004 * np.cos(2 * back(th)) + 0.003 * np.cos(5 * back(th)) + 0.002 * np.cos(9 * back(th))), z), lambda r, z, s: np.where((z < 0.02) & (r < 5.3), 0.10, 1.0))
    def felt(P, s, th):
        uv = disc.place(s, th); at = [(1 - uv[..., 1]) * n - 0.5, uv[..., 0] * n - 0.5]; f, h = (ndimage.map_coordinates(q, at, order=1, mode="nearest") for q in (tint, high)); big = noise(P, 0.35, 61, 3); c = mix("#5A4186", "#6E549C", 0.5 + 0.30 * big + 1.5 * (f - 0.5)); c = mix(c, "#A48FC9", 0.55 * ss(0.62, 0.86, f)); return mix(c, "#41305F", 0.55 * ss(0.40, 0.18, f)), 0.96, 0.050 * (h - 0.5) + 0.012 * big
    low = disc.low(disc.rings(0.012, 24), 72); at = Atlas().add(disc, felt, Sky([(*disc.shell(80, 160), "#644A90")])); write("mat", compose(at, [low], shade=0.6), dict(mat=low), quality=(78, 66, 60)); return open_edges(low)


def names_in_book():
    """models.json: what the app needs to know, for every thing that has been made."""
    book = dict(units="metres; Y up; -Z away from the person; every thing stands on y = 0 with its middle at the origin", scale="to show a thing `size` metres wide, scale it by size / width of its whole mesh", broken=f"the missing piece is on -X (left) or +X (right), turned {TOWARD:.0f} degrees toward the person (the daisy: 22.5, half a petal); left and right are mirror images", one_draw_call="each mesh has one material; whole and broken share it", things={})
    for k in KINDS:
        f = WORK / f"{k}.json"
        if f.exists(): book["things"][k] = json.loads(f.read_text())
    (HERE / "models.json").write_text(json.dumps(book, indent=1) + "\n")


KINDS = dict(lamp=lamp, daisy=daisy, cup=cup, apple=apple, biscuit=biscuit, mat=mat)
if __name__ == "__main__":
    if any(f in sys.argv for f in ("--look", "--table", "--room")): import scenes; scenes.main(); sys.exit()
    names = arg("--only"); names = names.split(",") if names else list(KINDS)
    for n in names: t = time.time(); e = KINDS[n](); DRAFT or names_in_book(); print(f"  {time.time() - t:.0f} s; open edges {e}", flush=True)
