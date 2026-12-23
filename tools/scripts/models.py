"""Packs the models made in Blender into Assets/Scripts/Data/Models.ts, so the Lens uses them without importing a file.

    pip install numpy scipy pillow trimesh meshoptimizer manifold3d
    python3 tools/scripts/models.py <folder with lamp.glb, daisy.glb, cup.glb, apple.glb>

A model from Blender has thousands of triangles and three pictures. A round has up to 24 things on the glasses at once, so each
one is made simpler here (about 1,500 triangles) and its pictures are baked into the colours of its corners. The light from the
left isn't baked: Models.ts paints it on, the same as on the shapes made in code. A thing without a file keeps its coded shape.

What's broken has to be plain from a chair, by its shape alone (docs/12-LENS-REDESIGN.md section 5): the gap is about 140 degrees of the
rim, turned toward the person, all of it in its own half. A model's own break is used when it's that big (BIG_ENOUGH). When it isn't, the
bowl is cut or the apple is bitten here, by that rule, and the line printed at the end says so.
"""
import base64, ctypes, io, json, struct, sys
from pathlib import Path

import manifold3d
import numpy as np
import trimesh
from meshoptimizer._loader import lib as meshopt
from PIL import Image
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.spatial import cKDTree

HERE = Path(__file__).resolve().parent
OUT = HERE / "../../Assets/Scripts/Data/Models.ts"
# Biscuits stay as they're made in code: the holes in the model are finer than so few corners can show.
FILES = {"lamps": "lamp", "flowers": "daisy", "cups": "cup", "apples": "apple"}
LOOKS = {"whole": "whole", "brokenL": "broken_left", "brokenR": "broken_right"}
TRIANGLES = 1500
LIFT, WHITES = 0.55, 2.2  # dark colours are lifted; white petals are bright already, so the shade between them is deepened instead
GLOW = {"apples": 0.4}  # red is a dark colour to a see-through display: its shaded side needs some light of its own
SHINE = {"apples": 0.8, "cups": 0.3}  # a small highlight, where the light from the left meets the eyes (LIGHT and SEEN_FROM in Shapes.ts)
PETAL_LIT, HEART_LIT = (1, 0.7, 0.1), (0.84, 0.72, 1)  # a daisy that's found, as in Shapes.ts
GAP, TOWARD = 1.2, 0.35  # as in Shapes.ts: half of the missing piece, and its turn toward the person, in radians
BIG_ENOUGH = 110  # degrees round the thing that have to be missing
# Bowls: the knife starts this far from the middle (in widths), goes down to the oil or to a share of the wall, and the rim's pale line.
BOWLS = {"lamps": dict(inner=0.29, to=None, pale=(1, 0.79, 0.58)), "cups": dict(inner=0.20, to=0.32, pale=(1, 0.93, 0.83))}
rng = np.random.default_rng(3)


def unit(v): return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
def smooth(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)  # b may be below a


class Glb:
    def __init__(self, path):
        b = path.read_bytes(); n = struct.unpack_from("<I", b, 12)[0]
        self.j = json.loads(b[20:20 + n]); self.bin = b[20 + n + 8:]
    def view(self, i): v = self.j["bufferViews"][i]; o = v.get("byteOffset", 0); return self.bin[o:o + v["byteLength"]], v.get("byteStride")
    def array(self, i):
        a = self.j["accessors"][i]; kind = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}[a["componentType"]]; w = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4}[a["type"]]
        raw, stride = self.view(a["bufferView"]); size = np.dtype(kind).itemsize * w; stride = stride or size; o = a.get("byteOffset", 0)
        rows = np.lib.stride_tricks.as_strided(np.frombuffer(raw, np.uint8, offset=o)[: (a["count"] - 1) * stride + size], (a["count"], size), (stride, 1)).copy()
        out = rows.reshape(-1).view(kind).reshape(a["count"], w)
        return out.astype(float) / np.iinfo(kind).max if a.get("normalized") else out
    def picture(self, texture):
        raw, _ = self.view(self.j["images"][self.j["textures"][texture]["source"]]["bufferView"]); return np.asarray(Image.open(io.BytesIO(raw)).convert("RGB"), np.float32) / 255
    def mesh(self, name):
        for m in self.j["meshes"]:
            if m["name"] != name: continue
            p = m["primitives"][0]; a = p["attributes"]; mat = self.j["materials"][p["material"]] if "material" in p else {}
            return dict(P=self.array(a["POSITION"]).astype(float), N=unit(self.array(a["NORMAL"]).astype(float)), T=self.array(a["TANGENT"]).astype(float) if "TANGENT" in a else None, UV=self.array(a["TEXCOORD_0"]).astype(float) if "TEXCOORD_0" in a else None, C=self.array(a["COLOR_0"]).astype(float) if "COLOR_0" in a else None,
                        F=self.array(p["indices"]).astype(int).reshape(-1, 3), base=mat.get("pbrMetallicRoughness", {}).get("baseColorTexture", {}).get("index"), normal=mat.get("normalTexture", {}).get("index"))
        return None


def look_up(picture, uv):
    h, w = picture.shape[:2]; x, y = (uv[:, 0] % 1) * w - 0.5, (uv[:, 1] % 1) * h - 0.5; i, j = np.floor(x).astype(int), np.floor(y).astype(int); a, b = (x - i)[:, None], (y - j)[:, None]
    at = lambda q, r: picture[np.clip(r, 0, h - 1), np.clip(q, 0, w - 1)]
    return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b


def scatter(g, m, n=150_000):
    """Points all over the surface, each with its colour and the way it faces, relief and all."""
    P, F = m["P"], m["F"]; a, b, c = P[F[:, 0]], P[F[:, 1]], P[F[:, 2]]; area = np.linalg.norm(np.cross(b - a, c - a), axis=1)
    t = rng.choice(len(F), n, p=area / area.sum()); u, v = rng.random(n), rng.random(n); over = u + v > 1; u[over], v[over] = 1 - u[over], 1 - v[over]; w = np.stack([1 - u - v, u, v], 1)
    at = lambda k: (m[k][F[t]] * w[..., None]).sum(1)
    N = unit(at("N")); colour = look_up(g.picture(m["base"]), at("UV")) if m["base"] is not None else np.ones((n, 3))
    if m["normal"] is not None and m["T"] is not None:
        r = look_up(g.picture(m["normal"]), at("UV")) * 2 - 1; T = at("T"); X = unit(T[:, :3] - N * (T[:, :3] * N).sum(1, keepdims=True)); Y = np.cross(N, X) * np.sign(T[:, 3:]); N = unit(X * r[:, :1] + Y * r[:, 1:2] + N * r[:, 2:3])
    return at("P"), N, colour


def lathe(profile, n=72):
    """A closed solid turned from a profile that starts and ends on the axis."""
    r, y = np.asarray(profile, float).T; k = np.arange(n) * 2 * np.pi / n; mid = slice(1, -1); ring = lambda i: 1 + i * n + np.arange(n); m = len(r) - 2
    V = np.concatenate([[[0, y[0], 0]], np.stack([np.outer(r[mid], np.cos(k)), np.repeat(y[mid][:, None], n, 1), np.outer(r[mid], np.sin(k))], -1).reshape(-1, 3), [[0, y[-1], 0]]]); F = []
    for i in range(n):
        j = (i + 1) % n; F += [(0, ring(0)[i], ring(0)[j]), (1 + m * n, ring(m - 1)[j], ring(m - 1)[i])]
        for q in range(m - 1): F += [(ring(q)[i], ring(q + 1)[i], ring(q + 1)[j]), (ring(q)[i], ring(q + 1)[j], ring(q)[j])]
    return V, np.asarray(F)


def solid(V, F):
    s = manifold3d.Manifold(manifold3d.Mesh(np.asarray(V, np.float32), np.asarray(F, np.uint32)))
    return s if s.volume() > 0 else manifold3d.Manifold(manifold3d.Mesh(np.asarray(V, np.float32), np.asarray(F, np.uint32)[:, ::-1]))


def emptied(m, skin, width):
    """The cup without its tea: an empty one fills when it's found. In the model the tea closes the body, so the inside is dug out along
    the wall. Also gives the skin without the tea, for its colours."""
    P, N, C = skin[0] / width, skin[1], skin[2].copy(); r = np.hypot(P[:, 0], P[:, 2]); out = (N[:, 0] * P[:, 0] + N[:, 2] * P[:, 2]) / np.maximum(r, 1e-6)
    tea = float(np.median(P[(r < 0.25) & (N[:, 1] > 0.9), 1])); at = lambda k, y: float(np.median(r[k & (np.abs(P[:, 1] - y) < 0.012)])); outer, inner = out > 0.3, (out < -0.3) & (P[:, 1] > tea)
    lip = tea + 0.09; thick = at(outer, tea + 0.03) - at(inner, tea + 0.03); floor = 0.115; ys = np.linspace(floor + 0.02, tea, 7)
    line = [(0, floor), (0.5 * (at(outer, ys[0]) - thick), floor + 0.004)] + [((at(outer, y) - thick) * (0.90 + 0.10 * smooth(floor, tea, y)), y) for y in ys] + [(at(inner, y) - 0.003, y) for y in (tea + 0.03, tea + 0.06, lip)] + [(0, lip)]
    V, F, bowl = split(m, width); hollow = (solid(V[bowl[0]], bowl[1]) - solid(*lathe(line))).to_mesh(); V, F = np.asarray(hollow.vert_properties)[:, :3].astype(float), np.asarray(hollow.tri_verts).astype(int)
    low = (r < at(inner, tea + 0.03) + 0.01) & ((out < 0.1) | (N[:, 1] > 0.6)) & (P[:, 1] < tea + 0.10); C[low] = np.median(C[inner & (P[:, 1] > tea + 0.12)], 0)
    # The dug-out inside has no samples of its own: the wall's inner colour is laid along it.
    q = V[F].mean(1); inside = np.hypot(q[:, 0], q[:, 2]) < np.array([at(outer, min(max(y, floor), tea + 0.2)) - thick * 0.6 for y in q[:, 1]]); inside &= (q[:, 1] > floor - 0.01) & (q[:, 1] < tea)
    f = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); add = q[inside] * width; cream = np.repeat(np.median(C[inner & (P[:, 1] > tea + 0.12)], 0)[None], len(add), 0)
    return dict(P=V * width, N=normals(V, F), T=None, UV=None, F=F, base=None, normal=None), (np.concatenate([skin[0], add]), np.concatenate([N, unit(f[inside])]), np.concatenate([C, cream]))


def filled(m, skin, width, high=0.55):
    """The empty cup with tea in it, high enough to be seen over the rim from a chair: in the model it stands too low for that."""
    P, N = skin[0] / width, skin[1]; r = np.hypot(P[:, 0], P[:, 2]); inner = (N[:, 0] * P[:, 0] + N[:, 2] * P[:, 2] < -0.3 * r) & (np.abs(P[:, 1] - high) < 0.012); R = float(np.median(r[inner])) + 0.004; n = 40; a = np.arange(n) * 2 * np.pi / n
    rings = [(R, high + 0.006, 0.35), (R * 0.93, high, 0.0), (R * 0.45, high, 0.0)]; first = len(m["V"]); V, C, F = [], [], []
    for r1, y, cream in rings: V += [(r1 * np.cos(t), y, r1 * np.sin(t)) for t in a]; C += [np.array([1, 0.5, 0.13]) * (1 - cream) + np.array([1, 0.93, 0.83]) * cream] * n
    V.append((0, high, 0)); C.append(np.array([1, 0.6, 0.2]))
    for k in range(n):
        j = (k + 1) % n; F += [(q * n + k, (q + 1) * n + k, (q + 1) * n + j) for q in (0, 1)] + [(q * n + k, (q + 1) * n + j, q * n + j) for q in (0, 1)] + [(2 * n + k, 3 * n, 2 * n + j)]
    V = np.array(V) * width; one = np.zeros(len(V))
    return dict(V=np.concatenate([m["V"], V]), F=np.concatenate([m["F"], np.array(F) + first]), N=np.concatenate([m["N"], np.tile([0.0, 1, 0], (len(V), 1))]), C=np.concatenate([m["C"], C]), glow=np.concatenate([m["glow"], one + 0.8]), gleam=np.concatenate([m["gleam"], one]))


def normals(V, F): f = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); N = np.zeros_like(V); np.add.at(N, F.ravel(), np.repeat(f, 3, axis=0)); return unit(N)


def split(m, width):
    """The mesh with each corner once, and the bowl in it (its corners, and its triangles by their place among them): not a wick or a spoon."""
    V, inv = np.unique(np.round(m["P"] / width, 5), axis=0, return_inverse=True); F = inv.ravel()[m["F"]]; F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])]
    _, part = connected_components(coo_matrix((np.ones(len(F)), (F[:, 0], F[:, 1])), shape=(len(V), len(V))), directed=False); mine = part[F[:, 0]] == part[np.argmax(np.hypot(V[:, 0], V[:, 2]))]
    use = np.unique(F[mine]); to = np.zeros(len(V), int); to[use] = np.arange(len(use)); return V, F, (use, to[F[mine]], mine)


def wall(theme, skin, width):
    """How high the rim is, and how far down the gap goes: to just above the oil, or to its share of the wall."""
    V = skin[0] / width; r = np.hypot(V[:, 0], V[:, 2]); rim = float(np.percentile(V[r > 0.4, 1], 99.5)); share = BOWLS[theme]["to"]
    return rim, share * rim if share else float(np.median(V[(r > 0.16) & (r < 0.3) & (skin[1][:, 1] > 0.9), 1])) + 0.01


def gone(theme, whole, m, width):
    """How many degrees round it a broken one has lost: of its rim for a bowl, of its side for an apple."""
    def edge(q):
        P = q["P"] / width; V = np.concatenate([P, P[q["F"]].mean(1)]); r = np.hypot(V[:, 0], V[:, 2]); at = (np.degrees(np.arctan2(V[:, 2], V[:, 0])) % 360 // 6).astype(int)
        on, size = (r > 0.33, V[:, 1]) if theme in BOWLS else (np.abs(V[:, 1] - 0.5) < 0.2, r); out = np.zeros(60); np.maximum.at(out, at[on], size[on]); return out
    return 6 * int((edge(m) < 0.85 * edge(whole)).sum())


def broken(m, side, width, rim, floor, inner):
    """A bowl with a piece of its wall gone: the whole one, less a jagged wedge."""
    V, F, (use, body, mine) = split(m, width)
    mid = TOWARD if side == "R" else np.pi - TOWARD; K = 44; a = mid + GAP * np.linspace(-1, 1, K); t = 1 - np.abs(np.linspace(-1, 1, K)); k = np.arange(K); R = np.array([inner, 0.30, 0.36, 0.40, 0.44, 0.48, 0.60]) if inner < 0.29 else np.array([inner, 0.36, 0.40, 0.44, 0.48, 0.60])
    jag = 0.5 * np.sin(k * 0.95 + 0.7) + 0.35 * np.sin(k * 2.3 + 1.9); low = rim + 0.02 - (rim + 0.02 - floor) * t ** 0.36 * (1 + 0.1 * jag * (1 - t)) + 0.012 * (1 + jag) * t
    y = low[:, None] + 0.010 * np.sin(np.arange(len(R)) * 2.1 + k[:, None] * 1.3); n = K * len(R); at = lambda i, j: i * len(R) + j
    ring = np.stack([np.cos(a)[:, None] * R, y, np.sin(a)[:, None] * R], -1).reshape(-1, 3); top = ring.copy(); top[:, 1] = 1.2; tri = []
    def quad(p, q, r, s): tri.extend([(p, q, r), (p, r, s)])
    for i in range(K - 1):
        for j in range(len(R) - 1): quad(at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)); quad(n + at(i, j), n + at(i + 1, j), n + at(i + 1, j + 1), n + at(i, j + 1))
        for j, flip in ((0, 1), (len(R) - 1, 0)): p = (at(i, j), n + at(i, j), n + at(i + 1, j), at(i + 1, j)); quad(*(p if not flip else p[::-1]))
    for j in range(len(R) - 1):
        for i, flip in ((0, 0), (K - 1, 1)): p = (at(i, j), n + at(i, j), n + at(i, j + 1), at(i, j + 1)); quad(*(p if not flip else p[::-1]))
    out = (solid(V[use], body) - solid(np.concatenate([ring, top]), tri)).to_mesh(); cut = np.asarray(out.vert_properties)[:, :3].astype(float)
    P, F = np.concatenate([cut, V]), np.concatenate([np.asarray(out.tri_verts).astype(int), F[~mine] + len(cut)])
    return dict(P=P * width, N=normals(P, F), T=None, UV=None, F=F, base=None, normal=None)


def welded(V, F):
    V, inv = np.unique(np.round(V, 5), axis=0, return_inverse=True); F = inv.ravel()[F]; return V, F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])]


def thinned(V, F, look, weights, target):
    """meshoptimizer's own simplifier (its Python wrapper gets the types of this one wrong). The corners that stay keep their places."""
    f, P, S = meshopt.meshopt_simplifyWithAttributes, ctypes.c_void_p, ctypes.c_size_t; f.restype = S; f.argtypes = [P, P, S, P, S, S, P, S, P, S, P, S, ctypes.c_float, ctypes.c_uint, P]
    i, v, a, w = F.astype(np.uint32).ravel(), V.astype(np.float32), look.astype(np.float32), np.asarray(weights, np.float32); out = np.zeros(len(i), np.uint32)
    n = f(out.ctypes.data, i.ctypes.data, len(i), v.ctypes.data, len(v), 12, a.ctypes.data, a.shape[1] * 4, w.ctypes.data, len(w), None, target * 3, 1.0, 0, None); return out[:n].reshape(-1, 3).astype(int)


def bitten(m, side, width):
    """An apple with a big bite out of one side: three mouthfuls side by side, from near its top to near its foot, about
    125 degrees round. The model's own bite is smaller, and from a chair it was hard to see."""
    V, F, (use, body, mine) = split(m, width); mid = TOWARD if side == "R" else np.pi - TOWARD; left = solid(V[use], body)
    for turn, far, wide in ((-0.62, 0.60, 0.29), (0.0, 0.56, 0.33), (0.62, 0.60, 0.29)):
        a = mid + turn; ball = trimesh.creation.icosphere(subdivisions=4, radius=1.0); q = ball.vertices; q = q * (1 + 0.035 * np.sin(q[:, :1] * 9 + q[:, 1:2] * 7 + turn * 5) * np.sin(q[:, 2:] * 8 + 1)); left = left - solid(q * [wide, 0.46, wide] + [far * np.cos(a), 0.44, far * np.sin(a)], ball.faces)
    out = left.to_mesh(); cut = np.asarray(out.vert_properties)[:, :3].astype(float); P, F = np.concatenate([cut, V]), np.concatenate([np.asarray(out.tri_verts).astype(int), F[~mine] + len(cut)])
    return dict(P=P * width, N=normals(P, F), T=None, UV=None, F=F, base=None, normal=None)


def tipped(meshes, skin, angle=0.46):
    """A flower that looks up at the person, so its petals can be counted from a chair: `angle` in all (TIPPED in Shapes.ts), however far
    the model leans already. The broken ones are set down by the whole one's numbers, so nothing but the missing petals is different."""
    P = meshes["whole"]["P"]; up = np.linalg.svd((P - P.mean(0)).T @ (P - P.mean(0)))[0][:, 2]; up *= np.sign(up[1]); angle -= np.arctan2(up[2], up[1])  # it's flat, so the way it's thinnest is the way it faces
    c, s = np.cos(angle), np.sin(angle); turn = lambda v: np.stack([v[:, 0], v[:, 1] * c - v[:, 2] * s, v[:, 1] * s + v[:, 2] * c], 1); W = turn(P)
    low = np.array([(W[:, 0].min() + W[:, 0].max()) / 2, W[:, 1].min(), (W[:, 2].min() + W[:, 2].max()) / 2])
    return {look: {**m, "P": turn(m["P"]) - low, "N": turn(m["N"])} for look, m in meshes.items()}, (turn(skin[0]) - low, turn(skin[1]), skin[2])


def gleam(V, N, much):
    """The highlight, on the shoulder only: a broken edge lower down mustn't get a bright spot of its own."""
    a, b = (np.array(v) / np.linalg.norm(v) for v in ((-0.52, 0.78, 0.36), (0, 0.5, 0.87))); return much * np.maximum(0, N @ ((a + b) / np.linalg.norm(a + b))) ** 42 * smooth(0.45, 0.6, V[:, 1])


def simpler(m, width, target, skin, shine=0.0, fine=0.03):
    """The same surface with fewer corners, wearing its pictures as corner colours. They all wear the whole one's `skin`, the broken edge
    too: only the shape may tell them apart. First it's cut fine, so a corner can stay wherever the colour changes; then the ones
    that matter least, to the shape and to the colour, are taken away."""
    V, F = welded(*trimesh.remesh.subdivide_to_size(*welded(m["P"] / width, m["F"]), max_edge=fine)); n = normals(V, F)
    P, N, C = skin; tree = cKDTree(P / width)
    def worn(v, n, k):
        d, i = tree.query(v, k); reach = np.maximum(d[:, -1:], 1e-9) * 0.6; w = np.exp(-(d / reach) ** 2) * (np.maximum(0, (N[i] * n[:, None]).sum(-1)) ** 2 + 1e-4); w /= w.sum(1, keepdims=True)
        near = unit((N[i] * w[..., None]).sum(1)); trust = 0.7 * smooth(0.5, 0.9, (near * n).sum(1, keepdims=True))  # a broken edge faces its own way
        return unit(near * trust + n * (1 - trust)), (C[i] * w[..., None]).sum(1)
    F = thinned(V, F, np.concatenate([worn(V, n, 16)[1] + gleam(V, n, shine)[:, None], n], 1), [0.55] * 3 + [0.25] * 3, target)
    use, F = np.unique(F, return_inverse=True); F = F.reshape(-1, 3); V = V[use]; N, C = worn(V, normals(V, F), 24)
    return dict(V=V * width, F=F, N=N, C=C, glow=np.zeros(len(V)), gleam=gleam(V, normals(V, F), shine))


def bright(c, top, whites=LIFT):
    """For the glasses: they add light to the room, so a true clay brown would be see-through. Lifts the dark end, keeps the hue."""
    m = np.maximum(c.max(-1, keepdims=True), 1e-6); full = smooth(0.25, 0.5, (m - c.min(-1, keepdims=True)) / m); return c / m * np.minimum(1, (m / top) ** (whites + (LIFT - whites) * full))


def pack(m, width):
    V = m["V"] / width; used = np.unique(m["F"]); to = np.zeros(len(V), int); to[used] = np.arange(len(used)); V, N, C, G, F = V[used], m["N"][used], m["C"][used], m["glow"][used], to[m["F"]]
    assert len(V) < 65536 and np.abs(V).max() < 1.6
    rows = np.zeros(len(V), np.dtype([("p", "<i2", 3), ("n", "i1", 3), ("c", "u1", 4)])); rows["p"] = np.round(V * 20000); rows["n"] = np.round(N * 127); rows["c"] = np.round(np.clip(np.concatenate([C, G[:, None]], 1), 0, 1) * 255)
    return base64.b64encode(struct.pack("<HH", len(V), len(F)) + rows.tobytes() + F.astype("<u2").tobytes()).decode()


def edges(theme, m, width, floor):
    """A thin pale line along the top of the wall, round the whole ones and down through the gap alike, so the shape can be read from a chair."""
    if theme not in BOWLS: return
    V = m["V"] / width; r = np.hypot(V[:, 0], V[:, 2]); k = 0.8 * (smooth(0.6, 0.9, m["N"][:, 1]) * smooth(BOWLS[theme]["inner"] + 0.075, BOWLS[theme]["inner"] + 0.11, r) * smooth(floor - 0.02, floor + 0.01, V[:, 1]))[:, None]
    m["C"] = m["C"] * (1 - k) + np.array(BOWLS[theme]["pale"]) * k


def found(theme, m, width):
    """How the whole one looks once it's found. Every colour stays in the family of the shape made in code (Shapes.ts)."""
    f = {k: v.copy() for k, v in m.items()}; V, C = f["V"] / width, f["C"]; r = np.hypot(V[:, 0], V[:, 2])
    if theme == "lamps":  # the oil catches the flame's light, most of all near the wick
        inside = smooth(0.55, 0.9, m["N"][:, 1]) * (1 - smooth(0.30, 0.40, r)); near = np.exp(-(r / 0.24) ** 2); k = np.maximum(inside * (0.35 + 0.65 * near), 0.6 * (1 - smooth(0.08, 0.14, r)) * smooth(0.3, 0.2, V[:, 1]))
        f["C"] = C * (1 - k[:, None]) + (np.array([1, 0.42, 0.06]) * (1 - near[:, None]) + np.array([1, 0.72, 0.24]) * near[:, None]) * k[:, None]; f["glow"] = k
    if theme == "flowers":  # the petals turn marigold, deeper near the heart, and the heart turns lilac; what's green stays green
        b = C.max(1, keepdims=True); full = (b - C.min(1, keepdims=True)) / b; petals = 1 - smooth(0.35, 0.55, full); heart = (1 - petals) * smooth(0, 0.08, C[:, :1] - C[:, 1:2]); t = smooth(0.12, 0.32, r)[:, None]
        f["C"] = C * (1 - petals - heart) + (np.array([1, 0.5, 0.04]) * (1 - t) + np.array(PETAL_LIT) * t) * (0.55 + 0.45 * b) * petals + np.array(HEART_LIT) * (0.5 + 0.5 * b) * heart
    if theme == "apples":  # the red turns gold; the stalk stays as it is
        k = smooth(0.25, 0.5, C[:, 0] - C[:, 1])[:, None]; b = C.max(1, keepdims=True); f["C"] = C * (1 - k) + np.array([1, 0.72, 0.1]) * (0.94 + 0.06 * smooth(0.2, 0.5, C[:, 1:2] / b)) * k; f["glow"] = m["glow"] * 0.3
    return f


def main(folder):
    out = {}
    for theme, name in FILES.items():
        path = Path(folder) / f"{name}.glb"
        if not path.exists(): print(f"{theme}: no {path.name}, so the shape made in code stays"); continue
        g = Glb(path); meshes = {look: g.mesh(f"{name}_{part}") for look, part in LOOKS.items()}
        if any(m is None for m in meshes.values()): print(f"{theme}: {path.name} has {[m['name'] for m in g.j['meshes']]}, not every look, so the shape made in code stays"); continue
        box = np.ptp(meshes["whole"]["P"], axis=0); width = max(box[0], box[2]); skin = scatter(g, meshes["whole"])
        if theme == "apples":  # its streaks, softer: at arm's length on a see-through display they'd make a pumpkin of it
            S = skin[2]; red = smooth(0.15, 0.3, S[:, 0] - S[:, 2])[:, None]; skin = (skin[0], skin[1], S + 0.6 * red * (np.median(S, 0) - S))
        if theme == "flowers": meshes, skin = tipped(meshes, skin)
        rim, floor = wall(theme, skin, width) if theme in BOWLS else (0, 0)
        if theme == "cups": meshes["whole"], skin = emptied(meshes["whole"], skin, width)
        ours = []
        if theme != "flowers":
            for look in ("brokenL", "brokenR"):  # a broken cup is empty too, so it's always cut from the empty one
                if theme != "cups" and gone(theme, meshes["whole"], meshes[look], width) >= BIG_ENOUGH: continue
                meshes[look] = broken(meshes["whole"], look[-1], width, rim, floor, BOWLS[theme]["inner"]) if theme in BOWLS else bitten(meshes["whole"], look[-1], width); ours.append(look)
        low = {look: simpler(m, width, TRIANGLES if look == "whole" else TRIANGLES + 250, skin, SHINE.get(theme, 0)) for look, m in meshes.items()}
        top = np.percentile(skin[2].max(1), 97)
        for m in low.values(): m["C"] = bright(m["C"], top, WHITES if theme == "flowers" else LIFT); m["glow"] += GLOW.get(theme, 0); edges(theme, m, width, floor)
        low["found"] = filled(low["whole"], skin, width) if theme == "cups" else found(theme, low["whole"], width)
        for m in low.values(): m["C"], m["glow"] = np.minimum(1, m["C"] + m["gleam"][:, None]), np.maximum(m["glow"], m["gleam"])
        out[theme] = {look: pack(low[look], width) for look in ("whole", "found", "brokenL", "brokenR")}
        print(f"{theme}: " + ", ".join(f"{look} {len(m['F'])} triangles" for look, m in low.items()) + f", {sum(map(len, out[theme].values())) // 1024} kB" + (f"; {' and '.join(ours)} cut here" if ours else ""))
    text = ["// Made by tools/scripts/models.py: don't edit. The things on the table as they were modelled in Blender, packed so the Lens needs",
            "// no imported files (Models.ts reads them). A thing that isn't here uses the shape made in code (Shapes.ts).",
            'import { Theme } from "../Core/PurnaTypes";', "",
            'export type Packed3d = { [look in "whole" | "found" | "brokenL" | "brokenR"]?: string };', "export const MODELS: { [t in Theme]?: Packed3d } = {"]
    for theme, looks in out.items(): text += [f"  {theme}: {{"] + [f'    {look}: "{data}",' for look, data in looks.items()] + ["  },"]
    OUT.write_text("\n".join(text + ["};", ""]))


if __name__ == "__main__": main(sys.argv[1])
