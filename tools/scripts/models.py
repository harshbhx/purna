"""Packs the models made in Blender into Assets/Scripts/Data/Models.ts, so the Lens uses them without importing a file.

    pip install numpy scipy pillow fast-simplification manifold3d
    python3 tools/scripts/models.py <folder with lamp.glb, daisy.glb, cup.glb, apple.glb, biscuit.glb>

A model from Blender has thousands of triangles and three pictures. A round has up to 24 things on the glasses at once, so each
one is made simpler here (about 1,500 triangles) and its pictures are baked into the colours of its corners. The light from the
left isn't baked: Models.ts paints it on, the same as on the shapes made in code. A thing without a file keeps its coded shape.

What's broken has to be plain from a chair, by its shape alone (docs/12-LENS-REDESIGN.md section 5): the gap is about 140 degrees of the
rim, turned toward the person, all of it in its own half. Bowls are cut here, by that rule.
"""
import base64, io, json, struct, sys
from pathlib import Path

import fast_simplification
import manifold3d
import numpy as np
from PIL import Image
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.spatial import cKDTree

HERE = Path(__file__).resolve().parent
OUT = HERE / "../../Assets/Scripts/Data/Models.ts"
FILES = {"lamps": "lamp", "flowers": "daisy", "cups": "cup", "apples": "apple", "biscuits": "biscuit"}
LOOKS = {"whole": "whole", "brokenL": "broken_left", "brokenR": "broken_right"}
TRIANGLES = 1500
LIFT = 0.55
GAP, TOWARD = 1.2, 0.35  # as in Shapes.ts: half of the missing piece, and its turn toward the person, in radians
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


def wall(theme, skin, width):
    """How high the rim is, and how far down the gap goes: to just above the oil, or to its share of the wall."""
    V = skin[0] / width; r = np.hypot(V[:, 0], V[:, 2]); rim = float(np.percentile(V[r > 0.4, 1], 99.5)); share = BOWLS[theme]["to"]
    return rim, share * rim if share else float(np.median(V[(r > 0.16) & (r < 0.3) & (skin[1][:, 1] > 0.9), 1])) + 0.01


def broken(m, side, width, rim, floor, inner):
    """A bowl with a piece of its wall gone: the whole one, less a jagged wedge."""
    V, inv = np.unique(np.round(m["P"] / width, 5), axis=0, return_inverse=True); F = inv.ravel()[m["F"]]; F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])]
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
    solid = lambda v, f: manifold3d.Manifold(manifold3d.Mesh(np.asarray(v, np.float32), np.asarray(f, np.uint32)))
    knife = solid(np.concatenate([ring, top]), tri)
    if knife.volume() < 0: knife = solid(np.concatenate([ring, top]), np.asarray(tri)[:, ::-1])
    # Only the bowl is cut; what stands in it (a wick) isn't touched.
    _, part = connected_components(coo_matrix((np.ones(len(F)), (F[:, 0], F[:, 1])), shape=(len(V), len(V))), directed=False); bowl = part[np.argmax(np.hypot(V[:, 0], V[:, 2]))]; mine = part[F[:, 0]] == bowl
    use = np.unique(F[mine]); to = np.zeros(len(V), int); to[use] = np.arange(len(use)); out = (solid(V[use], to[F[mine]]) - knife).to_mesh(); cut = np.asarray(out.vert_properties)[:, :3].astype(float)
    P, F = np.concatenate([cut, V]) * width, np.concatenate([np.asarray(out.tri_verts).astype(int), F[~mine] + len(cut)])
    f = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); N = np.zeros_like(P); np.add.at(N, F.ravel(), np.repeat(f, 3, axis=0))
    return dict(P=P, N=unit(N), T=None, UV=None, F=F, base=None, normal=None)


def simpler(g, m, target, skin=None):
    """The same surface with fewer corners, wearing its pictures as corner colours. A broken one wears the whole one's (`skin`), its
    broken edge too: only the shape may tell them apart."""
    key = np.round(m["P"], 6); V, inv = np.unique(key, axis=0, return_inverse=True); F = inv.ravel()[m["F"]]; F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])]
    size = np.ptp(V, axis=0).max()
    if len(F) > target: V, F = fast_simplification.simplify((V / size).astype(np.float32), F.astype(np.int32), 1 - target / len(F)); V = V.astype(float) * size; F = F.astype(int)
    n = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); facing = np.zeros_like(V); np.add.at(facing, F.ravel(), np.repeat(n, 3, axis=0)); facing = unit(facing)
    def worn(cloud):
        P, N, C = cloud; d, i = cKDTree(P).query(V, 48); reach = np.maximum(d[:, -1:], 1e-9) * 0.6
        w = np.exp(-(d / reach) ** 2) * (np.maximum(0, (N[i] * facing[:, None]).sum(-1)) ** 2 + 1e-4); w /= w.sum(1, keepdims=True)
        return unit((N[i] * w[..., None]).sum(1)), (C[i] * w[..., None]).sum(1)
    N, C = worn(scatter(g, m)); C = worn(skin)[1] if skin else C
    return dict(V=V, F=F, N=N, C=C, glow=np.zeros(len(V)))


def bright(c, top):
    """For the glasses: they add light to the room, so a true clay brown would be see-through. Lifts the dark end, keeps the hue."""
    m = np.maximum(c.max(-1, keepdims=True), 1e-6); return c / m * np.minimum(1, (m / top) ** LIFT)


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
    return f


def main(folder):
    out = {}
    for theme, name in FILES.items():
        path = Path(folder) / f"{name}.glb"
        if not path.exists(): print(f"{theme}: no {path.name}, so the shape made in code stays"); continue
        g = Glb(path); meshes = {look: g.mesh(f"{name}_{part}") for look, part in LOOKS.items()}
        if any(m is None for m in meshes.values()): print(f"{theme}: {path.name} has {[m['name'] for m in g.j['meshes']]}, not every look, so the shape made in code stays"); continue
        box = np.ptp(meshes["whole"]["P"], axis=0); width = max(box[0], box[2]); skin = scatter(g, meshes["whole"])
        rim, floor = wall(theme, skin, width) if theme in BOWLS else (0, 0)
        if theme in BOWLS: meshes.update({look: broken(meshes["whole"], look[-1], width, rim, floor, BOWLS[theme]["inner"]) for look in ("brokenL", "brokenR")})
        low = {look: simpler(g, m, TRIANGLES if look == "whole" else TRIANGLES + 250, None if look == "whole" else skin) for look, m in meshes.items()}
        top = np.percentile(skin[2].max(1), 97)
        for m in low.values(): m["C"] = bright(m["C"], top); edges(theme, m, width, floor)
        low["found"] = found(theme, low["whole"], width); out[theme] = {look: pack(low[look], width) for look in ("whole", "found", "brokenL", "brokenR")}
        print(f"{theme}: " + ", ".join(f"{look} {len(m['F'])} triangles" for look, m in low.items()) + f", {sum(map(len, out[theme].values())) // 1024} kB")
    text = ["// Made by tools/scripts/models.py: don't edit. The things on the table as they were modelled in Blender, packed so the Lens needs",
            "// no imported files (Models.ts reads them). A thing that isn't here uses the shape made in code (Shapes.ts).",
            'import { Theme } from "../Core/PurnaTypes";', "",
            'export type Packed3d = { [look in "whole" | "found" | "brokenL" | "brokenR"]?: string };', "export const MODELS: { [t in Theme]?: Packed3d } = {"]
    for theme, looks in out.items(): text += [f"  {theme}: {{"] + [f'    {look}: "{data}",' for look, data in looks.items()] + ["  },"]
    OUT.write_text("\n".join(text + ["};", ""]))


if __name__ == "__main__": main(sys.argv[1])
