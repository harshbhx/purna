"""Purna's home, seen from straight above: the table he eats at, his hands, and the whole house and garden around it.

    python home.py --shot hands                     # his hands on the table, close up: out/hands.png
    python home.py --shot table                     # the table: out/table.png
    python home.py --shot wide                      # the whole home, for a laptop: out/wide.png
    python home.py --shot tall                      # the whole home, for a phone: out/tall.png
    python home.py --shot wide --scale .35 --spp 24 # a quick look, written to work/
    python home.py --shot table --box=-60,-40,0,20  # a detail at full size
    python home.py --shot wide --resume             # go on where a stopped render was: finished tiles are kept
    python home.py --develop                        # no rendering: tone the saved light again

1 Blender unit is 1 cm, x to the right, y up the picture, z toward the camera. (0, 0) is the middle of his plate, 32 cm in from
the edge of a round table whose middle is (0, 46). The plate itself is not here: the page draws it. The camera is orthographic
and looks straight down. Everything is made by this file; cloth is simulated once and kept in work/sim-*.npz.
kitlib.py beside this file is a frozen copy of ../kit/kit.py: the object kit the mug, book, glasses, pills, phone and bowl come from.
"""
import hashlib, json, math, os, struct, sys, time, zlib
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path[:0] = [str(HERE.parent / "kit" / "py"), str(HERE)]
if "--develop" in sys.argv:                                            # the darkroom needs no Blender: empty stand-ins keep it small
    from types import ModuleType
    for n in ("bpy", "bmesh", "mathutils"): sys.modules[n] = ModuleType(n)
    for n in ("Vector", "Matrix", "Euler", "Quaternion"): setattr(sys.modules["mathutils"], n, object)
import bpy, bmesh
import numpy as np
from mathutils import Vector, Matrix
from PIL import Image, ImageDraw
from scipy import ndimage
from skimage import measure
import kitlib as K
from kitlib import G, X, lin, l2s, s2l, tube, mesh_np, grid_faces, noise3, smoothstep, smooth_path

OUT, WORK, LOOK = HERE / "out", HERE / "work", HERE / "look"
for d in (OUT, WORK, LOOK): d.mkdir(exist_ok=True)
flag = lambda n: n in sys.argv
def arg(n, d=None):
    for i, a in enumerate(sys.argv):
        if a == n: return sys.argv[i + 1]
        if a.startswith(n + "="): return a.split("=", 1)[1]
    return d
R = math.radians
MARIGOLD, NIGHT, VIOLET, LILAC, PALE = "#ffb11a", "#2a1140", "#5b2f8f", "#c8a9f0", "#f4effa"
PLATE, TABLE, TR, TOP = (0.0, 0.0), (0.0, 46.0), 78.0, 75.0          # his plate, the table's middle, its radius, the height of its top
WALL, CUT = 12.0, float(arg("--cut", 150))                            # how thick the walls are and how high they are cut
SHOTS = dict(table=dict(box=(-150, -110, 150, 190), ppc=26 / 3, spp=64), home=dict(box=(-500, -455, 500, 545), ppc=2.6, spp=64),
             hands=dict(box=(-76, -46, 52, 74), ppc=15.0, spp=64), wide=dict(box=(-1060, -455, 900, 545), ppc=2.0, spp=64), tall=dict(box=(-500, -905, 500, 1295), ppc=1.25, spp=64))     # the whole home in its garden: for laptops, for phones
rng = np.random.default_rng(7)
MADE = []                                                             # every object, in the order it was put down
def put(*a, **k): o = KIT_PUT(*a, **k); MADE.append(o); return o
KIT_PUT, K.put = K.put, put


# ====================================================================================================================
# plain materials, each made once
_mats = {}
def mat(name, make):
    if name not in _mats: _mats[name] = make()
    return _mats[name]
def for_the_eye(g, plain_colour):
    """Full detail where the camera looks, one plain colour for light that only bounces off: the same picture for half the work."""
    lp = g.node("ShaderNodeLightPath", 0); d = g.node("ShaderNodeBsdfDiffuse", 0, Color=lin(plain_colour) if isinstance(plain_colour, str) else plain_colour); mx = g.nt.nodes.new("ShaderNodeMixShader"); g.put(mx.inputs[0], lp); g.put(mx.inputs[1], d); g.nt.links.new(g.b.outputs[0], mx.inputs[2]); return g.surface(X(g, mx.outputs[0]))
def between(a, b, f=0.5): return tuple((1 - f) * p + f * q for p, q in zip(lin(a), lin(b)))
def not_a_lamp(m): m.cycles.emission_sampling = "NONE"; return m             # it glows, but nothing should look for light there
def plain(col, rough=0.6, name=None, **k):
    key = name or f"plain {col} {rough} {sorted(k.items())}"
    def make(): g = G(key); return g.bsdf(Base_Color=lin(col) if isinstance(col, str) else col, Roughness=rough, **k)
    return mat(key, make)


# ====================================================================================================================
# no more points than can be seen: the kit draws its things at 44 pixels per cm, here there are 10 at most
FINE = 0.13                                                           # cm between points: at 10 pixels per cm nobody can see more
def thinned(P, wrap_u=False, wrap_v=False, **k):
    """Every so-many-th row and column of a grid that is finer than it needs to be here."""
    def pick(axis, wrap):
        n = P.shape[axis]; d = np.linalg.norm(np.diff(P, axis=axis), axis=-1); s = max(1, int(FINE / max(1e-6, float(np.percentile(d, 70))))); s = max(1, min(s, n // 8)); i = np.arange(0, n, s)
        return i if wrap or i[-1] == n - 1 else np.r_[i, n - 1]
    return pick(0, wrap_u), pick(1, wrap_v)
KIT_SURF, KIT_SOLID = K.surf, K.solid
def thin_surf(name, P, mat_=None, wrap_u=False, wrap_v=False, flip=False, attrs=None, uv=None):
    P = np.asarray(P); i, j = thinned(P, wrap_u, wrap_v); g_ = np.ix_(i, j); return KIT_SURF(name, P[g_], mat_, wrap_u, wrap_v, flip, {k: np.asarray(v)[g_] for k, v in (attrs or {}).items()}, None if uv is None else np.asarray(uv)[g_])
def thin_solid(name, d2, x, y, half, rnd, mat_, step=0.05, warp=None, attrs=None):
    s = max(1, int(round(FINE * 0.62 / (x[1] - x[0])))); return KIT_SOLID(name, np.asarray(d2)[::s, ::s], x[::s], y[::s], half, rnd, mat_, max(step, min(half * 0.45, FINE * 0.62)), warp, attrs)
KIT_GROUND, KIT_SMEAR, KIT_PAGE = K.ground, K.paint_smear, K.printed_page
def small_page(*a, **k): p = KIT_PAGE(*a, **k); h, w = (q // 3 * 3 for q in p.shape); return p[:h, :w].reshape(h // 3, 3, w // 3, 3).mean((1, 3))          # print that suits this distance
K.printed_page = small_page
def coarse_ground(x0, x1, y0, y1, step): return KIT_GROUND(x0, x1, y0, y1, max(step, 0.075))
K.surf = surf = thin_surf


# ====================================================================================================================
# shapes
def ring_round(w, h, r, n=10):
    """Outline of a rectangle with round corners, anticlockwise, centred."""
    r = min(r, w / 2 - 1e-3, h / 2 - 1e-3); out = []
    for cx, cy, a0 in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)):
        for a in np.linspace(a0, a0 + 90, n): out.append((cx + r * math.cos(R(a)), cy + r * math.sin(R(a))))
    return np.array(out)

def normals2(p):
    t = np.roll(p, -1, 0) - np.roll(p, 1, 0); t /= np.linalg.norm(t, axis=1, keepdims=True) + 1e-9; return np.stack([t[:, 1], -t[:, 0]], 1)

def slab(name, outline, z0, z1, mat_, bevel=0.4, seg=4, crown=0.0, rings=1):
    """A flat thing of any outline with rounded edges. crown lifts the middle of its top."""
    p = np.asarray(outline, float); nrm = normals2(p); b = min(bevel, (z1 - z0) / 2 - 1e-3); rows = []
    for a in np.linspace(0, math.pi / 2, seg + 1): rows.append((p - nrm * b * (1 - math.sin(a)), z0 + b * (1 - math.cos(a))))
    for a in np.linspace(0, math.pi / 2, seg + 1): rows.append((p - nrm * b * (1 - math.cos(a)), z1 - b * (1 - math.sin(a))))
    c = p.mean(0); q = p - nrm * b; n = len(p)
    for k in range(1, rings + 1): f = 1 - k / (rings + 0.0) if rings > 1 else 0.0; rows.append((c + (q - c) * max(f, 1e-4), z1 + crown * (1 - f * f)))
    rows.insert(0, (c + (rows[0][0] - c) * 1e-4, z0))
    P = np.stack([np.concatenate([xy, np.full((n, 1), z)], 1) for xy, z in rows]); return surf(name, P, mat_, wrap_v=True, flip=True)

def block(name, x0, y0, x1, y1, z0, z1, mat_, bevel=0.5, seg=3, turn=0.0, corner=None):
    """A box with rounded edges, given by its corners in the plan."""
    w, h = abs(x1 - x0), abs(y1 - y0); me = slab(name, ring_round(w, h, corner or max(bevel, 0.05), 4), 0, z1 - z0, mat_, min(bevel, w / 2.2, h / 2.2), seg)
    return put(me, ((x0 + x1) / 2, (y0 + y1) / 2, z0), (0, 0, turn), name=name)

def outward(V, F):
    """Turn the faces of a closed shape so that they look out."""
    a, b, c = V[F[:, 0]], V[F[:, 1]], V[F[:, 2]]; vol = np.einsum("ij,ij->i", a, np.cross(b, c)).sum()
    if F.shape[1] == 4: vol += np.einsum("ij,ij->i", a, np.cross(c, V[F[:, 3]])).sum()
    return F if vol > 0 else F[:, ::-1]
def arrays(me): v = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get("co", v); return v.reshape(-1, 3), np.array([q.vertices[:] for q in me.polygons])

def lathe(name, pts, mat_=None, **k):
    """Spin a profile, whichever way round it is written, so that the surface looks outward."""
    p = np.asarray(pts, float); q = np.roll(p, -1, 0); area = (p[:, 0] * q[:, 1] - q[:, 0] * p[:, 1]).sum(); return K.lathe(name, list(pts)[::-1] if area > 1e-6 else pts, mat_, **k)

def disc(name, x, y, r, z0, z1, mat_, bevel=0.4, seg=96): return put(lathe(name, [(0, 0), (r - bevel, 0)] + [(r - bevel + bevel * math.sin(a), bevel - bevel * math.cos(a)) for a in np.linspace(0.2, math.pi / 2, 6)] + [(r - bevel + bevel * math.cos(a), z1 - z0 - bevel + bevel * math.sin(a)) for a in np.linspace(0, math.pi / 2, 7)] + [(0, z1 - z0)], mat_, seg=seg), (x, y, z0), name=name)

def at(x, y, z=0.0, turn=0.0, scale=1.0): return Matrix.Translation((x, y, z)) @ Matrix.Rotation(R(turn), 4, "Z") @ Matrix.Diagonal((scale, scale, scale, 1))

def group(make, M):
    """Run something that puts objects down at the origin, then move all of them together."""
    n = len(MADE); make(); new = MADE[n:]
    for o in new: o.matrix_world = M @ o.matrix_basis
    return new


# ====================================================================================================================
# cloth: Blender's solver, run in its own process (in metres), the result kept on disk
SIM = dict(frames=60, quality=6, mass=0.25, tension=15.0, compression=15.0, shear=5.0, bending=0.05, air=1.0, damping=5.0, shrink=0.0, pressure=None, friction=8.0, distance=0.004, self=False, self_distance=0.003, gravity=1.0, thickness=0.003, pin_stiffness=1.0)
def sim(name, V, F, cols=(), pins=None, **kw):
    """V in cm, F triangles or quads. cols: [(V, F)] things in the way. pins: 0..1 per point. Returns where the points come to rest."""
    cols = [(np.asarray(v, np.float32), outward(np.asarray(v, float), np.asarray(f))) for v, f in cols]; cfg = {**SIM, **kw}; V, F = np.asarray(V, np.float32), np.asarray(F, np.int32); h = hashlib.sha1(json.dumps(cfg, sort_keys=True).encode())
    for a in (V, F) + tuple(np.asarray(q, np.float32) for c in cols for q in c) + ((np.asarray(pins, np.float32),) if pins is not None else ()): h.update(np.round(a, 3).astype(np.float32).tobytes())
    f = WORK / f"sim-{name}-{h.hexdigest()[:10]}.npz"
    if not f.exists():
        import subprocess, tempfile
        t = time.time(); inp = Path(tempfile.mkdtemp()) / "in.npz"; d = dict(V=V, F=F, cfg=json.dumps(cfg), n=len(cols), pins=np.zeros(0) if pins is None else np.asarray(pins, np.float32))
        for i, (cv, cf) in enumerate(cols): d[f"cv{i}"] = np.asarray(cv, np.float32); d[f"cf{i}"] = np.asarray(cf, np.int32)
        np.savez(inp, **d); tmp = f.with_suffix(".part.npz"); r = subprocess.run([sys.executable, str(Path(__file__).resolve()), "--sim-child", str(inp), str(tmp)], capture_output=True, text=True)
        if not tmp.exists(): print(r.stdout[-1500:], r.stderr[-3000:]); raise SystemExit(f"cloth {name} failed")
        os.replace(tmp, f); print(f"cloth {name}: {len(V)} points, {cfg['frames']} frames, {time.time() - t:.0f} s", flush=True)
    return np.load(f)["V"]

def sim_child(inp, out):
    z = np.load(inp); c = json.loads(str(z["cfg"])); sc = bpy.context.scene
    for o in list(sc.objects): bpy.data.objects.remove(o)
    me = mesh_np("cloth", z["V"] * 0.01, z["F"]); ob = bpy.data.objects.new("cloth", me); sc.collection.objects.link(ob)
    for i in range(int(z["n"])):
        o = bpy.data.objects.new(f"col{i}", mesh_np(f"col{i}", z[f"cv{i}"] * 0.01, z[f"cf{i}"])); sc.collection.objects.link(o); o.modifiers.new("c", "COLLISION"); o.collision.thickness_outer = c["thickness"]; o.collision.cloth_friction = c["friction"]
    md = ob.modifiers.new("cloth", "CLOTH"); s, q = md.settings, md.collision_settings
    s.quality = c["quality"]; s.mass = c["mass"]; s.tension_stiffness = c["tension"]; s.compression_stiffness = c["compression"]; s.shear_stiffness = c["shear"]; s.bending_stiffness = c["bending"]; s.air_damping = c["air"]
    s.tension_damping = s.compression_damping = s.shear_damping = c["damping"]; s.shrink_min = c["shrink"]; s.effector_weights.gravity = c["gravity"]
    if c["pressure"] is not None: s.use_pressure = True; s.uniform_pressure_force = c["pressure"]
    q.distance_min = c["distance"]; q.use_self_collision = c["self"]; q.self_distance_min = c["self_distance"]; q.collision_quality = 3
    if len(z["pins"]):
        g = ob.vertex_groups.new(name="pin")
        for i in np.nonzero(z["pins"] > 0)[0]: g.add([int(i)], float(z["pins"][i]), "REPLACE")
        s.vertex_group_mass = "pin"; s.pin_stiffness = c["pin_stiffness"]
    n = c["frames"]; md.point_cache.frame_start = 1; md.point_cache.frame_end = n
    for f in range(1, n + 1): sc.frame_set(f)
    e = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).data; v = np.empty(len(e.vertices) * 3, np.float32); e.vertices.foreach_get("co", v); np.savez(out, V=v.reshape(-1, 3) * 100)

def rings_mesh(r0, r1, step, jitter=0.0, seed=1):
    """An even mesh of triangles between two circles (or a full disc if r0 is 0): no grid for the folds to follow."""
    from scipy.spatial import Delaunay
    k = max(1, int(round((r1 - r0) / step))); q = np.random.default_rng(seed); pts = [] if r0 > 0 else [np.zeros((1, 2))]
    for i in range(0 if r0 > 0 else 1, k + 1): r = r0 + (r1 - r0) * i / k; n = max(6, int(round(2 * np.pi * r / step))); a = (np.arange(n) + 0.5 * (i % 2)) / n * 2 * np.pi; j = q.uniform(-jitter, jitter, (n, 2)) * step if 0 < i < k else 0; pts.append(np.stack([r * np.cos(a), r * np.sin(a)], 1) + j)
    P = np.concatenate(pts); T = Delaunay(P).simplices; c = P[T].mean(1); T = T[np.hypot(c[:, 0], c[:, 1]) > r0 * np.cos(np.pi / max(6, int(2 * np.pi * max(r0, 1) / step)))] if r0 > 0 else T
    a, b, c = P[T[:, 0]], P[T[:, 1]], P[T[:, 2]]; area = (b[:, 0] - a[:, 0]) * (c[:, 1] - a[:, 1]) - (b[:, 1] - a[:, 1]) * (c[:, 0] - a[:, 0]); T = T[np.abs(area) > 1e-4]; area = area[np.abs(area) > 1e-4]; T[area < 0] = T[area < 0][:, ::-1]; return P, T

def sheet_grid(w, h, step):
    nx, ny = int(round(w / step)) + 1, int(round(h / step)) + 1; X_, Y_ = np.meshgrid(np.linspace(-w / 2, w / 2, nx), np.linspace(-h / 2, h / 2, ny), indexing="ij"); return X_, Y_, grid_faces(nx, ny)

def soft(ob, levels=1, thick=0.0, offset=0.0):
    """Round off a simulated cloth and give it a thickness."""
    if thick: m = ob.modifiers.new("thick", "SOLIDIFY"); m.thickness = thick; m.offset = offset; m.use_even_offset = False
    if levels: m = ob.modifiers.new("smooth", "SUBSURF"); m.levels = m.render_levels = levels
    return ob

def finer(V, F, times=1, smooth=2, k=0.45, fixed=None):
    """Halve every edge of a mesh of triangles and round it off: what a subdivision modifier does, for a tenth of its memory."""
    for _ in range(times):
        n = len(V); e = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]); u, inv = np.unique(np.sort(e, 1), axis=0, return_inverse=True); m = inv.reshape(3, -1) + n; V = np.concatenate([V, (V[u[:, 0]] + V[u[:, 1]]) / 2]); a, b, c = F.T; ab, bc, ca = m
        F = np.concatenate([np.stack(t, 1) for t in ((a, ab, ca), (ab, b, bc), (ca, bc, c), (ab, bc, ca))])
        if fixed is not None: fixed = np.r_[fixed, fixed[u[:, 0]] & fixed[u[:, 1]]]
    return smooth_points(V, F, smooth, k, fixed), F

def smooth_points(V, F, times=2, k=0.5, fixed=None):
    """Even out the last jitter of a simulation."""
    from scipy.sparse import coo_matrix
    F = np.asarray(F); e = np.concatenate([np.stack([F[:, i], F[:, (i + 1) % F.shape[1]]], 1) for i in range(F.shape[1])]); n = len(V); A = coo_matrix((np.ones(len(e) * 2), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), shape=(n, n)).tocsr(); A.data[:] = 1; d = np.asarray(A.sum(1)).ravel()[:, None]; V = V.copy()
    for _ in range(times): W_ = (A @ V) / np.maximum(d, 1); V2 = V + k * (W_ - V); V = V2 if fixed is None else np.where(fixed[:, None], V, V2)
    return V


# ====================================================================================================================
# wood
def oak_colour(g, L, W, id_, light="#dcc09a", dark="#b8905f", rings=1.25, tone=0.16, along=1.0, warm="#d9b184", poro="#7d5a38"):
    """Sawn oak: rings of a log cut through lengthwise, fibres, pores, every plank its own. L along the grain, W across it (cm), id_ 0..1."""
    h = (id_ * 7.13).fract() * 9.0 + 1.6; off = ((id_ * 3.77).fract() - 0.5) * 9.0; slope = ((id_ * 5.31).fract() - 0.5) * 0.05
    warp = (g.noise(g.vec(L * 0.018 * along, W * 0.06, id_ * 91.0), 1.0, 2, 0.5) - 0.5) * 6.0; fine = (g.noise(g.vec(L * 0.05, W * 0.5, id_ * 37.0), 1.0, 3, 0.6) - 0.5) * 0.7
    d = (((W + off) ** 2.0) + ((h + L * slope + warp) ** 2.0)) ** 0.5 + fine; ring = (d * rings).fract(); late = ring.to(0.35, 0.86, smooth=True) * (1.0 - ring.to(0.90, 1.0, smooth=True))
    fib = g.noise(g.vec(L * 0.22, W * 6.0, id_ * 53.0), 1.0, 4, 0.65); pore = g.noise(g.vec(L * 0.55, W * 17.0, id_ * 17.0), 1.0, 2, 0.5).to(0.60, 0.72); ton = ((id_ * 11.9).fract() - 0.5) * tone; hue = (id_ * 23.3).fract()
    c = g.mix(lin(light), lin(dark), (late * 0.55 + (fib - 0.5) * 0.9 + 0.10).clamp()); c = g.mix(c, lin(warm), hue * 0.35); c = g.mix(c, lin(poro), pore * 0.42)
    v = 1.0 + ton; c = g.mix(c, (0.0, 0.0, 0.0), (v * -1.0 + 1.0).clamp()); c = g.mix(c, (1.0, 0.97, 0.92), (ton * 0.8).clamp()); return c, fib, pore, late

def floor_oak():
    def make():
        g = G("floor oak"); L, W, i = g.attr("bl"), g.attr("bw"), g.attr("bi"); c, fib, pore, late = oak_colour(g, L, W, i, "#e8dfd2", "#c6b49c", 1.25, 0.13, 1.0, "#ddcdb8", "#8f7c68"); wear = g.noise(g.obj(), 0.012, 3, 0.6)
        g.bsdf(Base_Color=c, Roughness=(fib * 0.18 + 0.36 + (wear - 0.5) * 0.20), IOR=1.45, Specular_IOR_Level=0.38, Normal=g.bump(fib * 0.5 - pore * 0.8 + late * 0.2, 0.22, 0.02)); return for_the_eye(g, "#dacdba")
    return mat("floor oak", make)

def boards(x0, y0, x1, y1, along="y", width=13.5, seed=1, z=0.0, m=None, lengths=(95, 210)):
    """Floorboards, each one a real plank with its edges eased, in rows that start anywhere."""
    q = np.random.default_rng(seed); V, F, A = [], [], dict(bl=[], bw=[], bi=[]); (a0, a1), (c0, c1) = ((y0, y1), (x0, x1)) if along == "y" else ((x0, x1), (y0, y1)); n = max(1, round((c1 - c0) / width)); w = (c1 - c0) / n; e = 0.13
    for k in range(n):
        s = a0 - q.uniform(0, lengths[1]); lo, hi = c0 + k * w + 0.03, c0 + (k + 1) * w - 0.03
        while s < a1:
            L = q.uniform(*lengths); u0, u1 = max(s, a0) + 0.03, min(s + L, a1) - 0.03; s += L
            if u1 - u0 < 1.0: continue
            i = q.random(); t = q.uniform(-0.05, 0.05); b = len(V)
            for du, dc, dz in ((0, 0, -e), (0, 1, -e), (1, 1, -e), (1, 0, -e), (0, 0, 0), (0, 1, 0), (1, 1, 0), (1, 0, 0)):
                ins = e if dz == 0 else 0.0; u = (u1 - ins) if du else (u0 + ins); c = (hi - ins) if dc else (lo + ins); V.append((c, u, z + dz + t * 0.4) if along == "y" else (u, c, z + dz + t * 0.4)); A["bl"].append(u + 400 * i); A["bw"].append(c - (lo + hi) / 2); A["bi"].append(i)
            f = [(4, 7, 6, 5), (0, 3, 7, 4), (3, 2, 6, 7), (2, 1, 5, 6), (1, 0, 4, 5)]; F += [tuple(b + j for j in (r if along == "y" else r[::-1])) for r in f]
    put(mesh_np("boards", V, F, m or floor_oak(), {k: np.array(v) for k, v in A.items()}, smooth=False), name="boards"); put(mesh_np("under", [(x0, y0, z - 0.9), (x1, y0, z - 0.9), (x1, y1, z - 0.9), (x0, y1, z - 0.9)], [(0, 1, 2, 3)], plain("#3a2a20", 0.9), smooth=False), name="under")

def wood(name="oak", light="#dcb98c", dark="#b18455", axis="x", rough=0.38, rings=1.25, tone=0.14):
    """Wood for furniture: the grain runs along one axis of the object, every piece differs."""
    def make():
        g = G(name); o = g.obj(); x, y, z = g.xyz(o); r = g.rand(); L, W = {"x": (x, y), "y": (y, x), "z": (z, x)}[axis]; c, fib, pore, late = oak_colour(g, L, W + z * 0.25, r, light, dark, rings, tone)
        g.bsdf(Base_Color=c, Roughness=fib * 0.15 + rough, IOR=1.45, Specular_IOR_Level=0.4, Normal=g.bump(fib * 0.5 - pore * 0.6, 0.18, 0.02)); return for_the_eye(g, between(light, dark, 0.35))
    return mat(f"wood {name} {light} {dark} {axis}", make)


# ====================================================================================================================
# hair, wool: strands
def strands(name, P, rad, mat_, shade=None):
    """P: strands x points x 3. rad: one number, or strands x points."""
    n, k = P.shape[:2]; h = bpy.data.hair_curves.new(name); h.add_curves([k] * n); h.position_data.foreach_set("vector", np.asarray(P, np.float32).ravel()); r = np.broadcast_to(np.asarray(rad, np.float32), (n, k)).astype(np.float32)
    a = h.attributes.get("radius") or h.attributes.new("radius", "FLOAT", "POINT"); a.data.foreach_set("value", r.ravel())
    for key, v in (shade or {}).items(): h.attributes.new(key, "FLOAT", "CURVE").data.foreach_set("value", np.asarray(v, np.float32).ravel())
    h.materials.append(mat_); o = bpy.data.objects.new(name, h); bpy.context.scene.collection.objects.link(o); MADE.append(o); return o


# ====================================================================================================================
# the table, its cloth, the rug, the chairs
def drape(drop=26.0, n=1600):
    """The cloth as it hangs: flat on the table, over a soft edge, then wide folds, no two alike. (The solver gave small even
    pleats, like a tart case.)"""
    from scipy.interpolate import PchipInterpolator, CubicSpline
    q = np.random.default_rng(21); a = np.linspace(-math.pi, math.pi, n, endpoint=False); N = 15
    w = q.uniform(0.62, 1.42, N); e = np.r_[0, np.cumsum(w)] / w.sum() * 2 * math.pi - math.pi
    ee = np.r_[e[:-1] - 2 * math.pi, e[:-1], e + 2 * math.pi]; turn = PchipInterpolator(ee, np.arange(len(ee)))(a)
    amp = q.uniform(0.34, 1.0, N) * (w / w.max()) ** 0.7; mid = (e[1:] + e[:-1]) / 2; deep = CubicSpline(np.r_[mid - 2 * math.pi, mid, mid + 2 * math.pi], np.tile(amp, 3))(a).clip(0.25, 1.05)
    lean = 0.16 * np.sin(2 * math.pi * turn)                                   # a fold leans over a little, it isn't a sine wave
    fold = 0.5 - 0.5 * np.cos(2 * math.pi * (turn + lean)); small = sum(q.uniform(0.2, 1) * np.sin(k * a + q.uniform(0, 6.28)) for k in range(26, 47, 3)) / 7
    rr, zz, ff = [], [], []
    for r in np.r_[np.linspace(5, TR - 12, 10), np.linspace(TR - 9, TR - 1.7, 6)]: rr.append(np.full(n, r)); zz.append(np.full(n, 0.45)); ff.append(0)
    for u in np.linspace(0.16, math.pi / 2, 9): k = math.sin(u) ** 3; rr.append(TR - 1.7 + 2.0 * math.sin(u) + 0.30 * k * fold * deep); zz.append(np.full(n, 0.45 - 2.0 * (1 - math.cos(u))))
    for d in np.linspace(0.6, drop, 44):
        t = d / drop; open_ = t * t * (3 - 2 * t) * 0.45 + 0.55 * min(1, t * 1.7) ** 0.8
        rr.append(TR + 0.3 + 0.7 * t + (0.30 + 6.6 * open_) * fold * deep + 0.35 * t * small); zz.append(np.full(n, 0.45 - 2.0 - d) + 0.5 * t * small)
    V = np.stack([np.stack([r_ * np.cos(a), r_ * np.sin(a), z_], 1) for r_, z_ in zip(rr, zz)]).reshape(-1, 3); m = len(rr); i0 = np.arange(n); i1 = np.roll(i0, -1); T = [np.stack([np.full(n, m * n), i0, i1], 1)]
    for k in range(m - 1): p0, p1, p2, p3 = k * n + i0, k * n + i1, (k + 1) * n + i1, (k + 1) * n + i0; T += [np.stack([p0, p3, p2], 1), np.stack([p0, p2, p1], 1)]
    return np.vstack([V, [[0, 0, 0.45]]]), np.vstack(T)

def tablecloth():
    W_, F = drape()
    g = G("cloth"); o = g.obj(); x, y, z = g.xyz(o); th = g.noise(g.vec(x * 0.35, y * 11.0, 0.0), 1.0, 2, 0.5) + g.noise(g.vec(x * 11.0, y * 0.35, 5.0), 1.0, 2, 0.5) - 1.0; slub = g.noise(g.vec(x * 0.12, y * 5.0, 9.0), 1.0, 2, 0.4) + g.noise(g.vec(x * 5.0, y * 0.12, 3.0), 1.0, 2, 0.4) - 1.0
    g.bsdf(Base_Color=g.mix((0.86, 0.379, 0.0125), (0.80, 0.335, 0.0095), (th * 0.40 + slub * 0.35 + 0.35).clamp()), Roughness=0.85, Specular_IOR_Level=0.12, Sheen_Weight=0.06, Normal=g.bump(th * 0.6 + slub * 0.4, 0.10, 0.02)); aov(g); for_the_eye(g, (0.838, 0.364, 0.0115))
    put(mesh_np("tablecloth", W_, F, g.m), (*TABLE, TOP), name="tablecloth"); disc("table", *TABLE, TR - 0.6, TOP - 3.3, TOP - 0.1, wood(), 0.6, 128); disc("foot", *TABLE, 26, 0, 6, wood(), 2); disc("stem", *TABLE, 7, 5, TOP - 3, wood(), 1)

LOBES = 8
def rug_radius(a, R0=150.0, deep=17.0): return R0 - deep * (1 - np.abs(np.sin(LOBES / 2 * a)) ** 0.62)
def rug():
    """A thick wool rug in the shape of the brand's flower: eight petals, none of them on the middle line, and the table is its heart."""
    th = np.linspace(0, 2 * np.pi, 720, endpoint=False); rr = rug_radius(th) - 0.6; base = plain("#8f72bd", 0.95, name="rug back"); put(slab("rug", np.stack([rr * np.cos(th), rr * np.sin(th)], 1), 0, 0.7, base, 0.3, 2), (*TABLE, 0.02), name="rug")
    s = 0.50; q = np.random.default_rng(11); n = int(152 / s); i, j = np.meshgrid(np.arange(-n, n + 1), np.arange(-int(n / 0.866), int(n / 0.866) + 1), indexing="ij"); x = ((i + 0.5 * (j % 2)) * s).ravel(); y = (j * s * 0.866).ravel(); x += q.uniform(-0.16, 0.16, x.size); y += q.uniform(-0.16, 0.16, y.size)
    r, a = np.hypot(x, y), np.arctan2(y, x); edge = rug_radius(a) - r; keep = (r > 62) & (edge > 0.25); x, y, r, a, edge = (v[keep] for v in (x, y, r, a, edge)); m = len(x)
    seam = np.abs(((a / (2 * np.pi / LOBES)) % 1.0 + 0.5) % 1.0 - 0.5) * (2 * np.pi / LOBES) * r          # how far from the line between two petals
    cut = np.exp(-(seam / 1.0) ** 2) * smoothstep(60, 90, r); h = 1.9 * (1 - 0.55 * cut) * smoothstep(-0.8, 2.2, edge) ** 0.6 * q.uniform(0.86, 1.10, m); P0 = np.stack([x, y, 0 * x], -1); flow = 0.42 * np.stack([noise3(P0, 0.045, 5, 2), noise3(P0, 0.045, 6, 2)], 1) + q.normal(0, 0.13, (m, 2)); out = (0.7 * np.exp(-edge / 0.8))[:, None] * np.stack([np.cos(a), np.sin(a)], 1)
    k = np.array([0.0, 0.55, 1.0]); P = np.stack([np.stack([x + (flow[:, 0] + out[:, 0]) * t ** 1.4, y + (flow[:, 1] + out[:, 1]) * t ** 1.4, 0.5 + h * (t - 0.12 * t ** 3)], -1) for t in k], 1); rad = np.stack([np.full(m, 0.20), np.full(m, 0.25), np.full(m, 0.20)], 1) * q.uniform(0.9, 1.12, (m, 1))
    g = G("wool"); sh, gr = g.attr("shade"), g.attr("groove"); c = g.ramp(sh, [(0.0, lin("#b797e2")), (0.45, lin("#c6a8ee")), (0.8, lin("#d1b7f4")), (1.0, lin("#ddc8f8"))]); g.bsdf(Base_Color=g.mix(c, lin("#a184cf"), gr * 0.7), Roughness=0.95, Specular_IOR_Level=0.1, Sheen_Weight=0.25, Sheen_Roughness=0.4)
    shade = np.clip(0.48 + 0.16 * noise3(P0, 0.03, 9, 3) + q.normal(0, 0.12, m) + 0.12 * smoothstep(0, 40, seam), 0, 1); strands("rug wool", P, rad, g.m, dict(shade=shade, groove=cut)).location = (*TABLE, 0.0)

def papercord():
    def make():
        g = G("papercord"); x, y, z = g.xyz(g.obj()); side = ((x.abs() / 22.5) - ((y - 0.5).abs() / 20.5)).to(-0.004, 0.004); s = 7.4; a, b = (x * s).sin(), (y * s).sin(); tw = g.noise(g.obj(), 2.2, 3, 0.6); h = (a * (1.0 - side) + b * side) * 0.5 + 0.5; id_ = g.noise(g.vec(x * s / 6.283 * (1.0 - side), y * s / 6.283 * side, 0.0), 1.3, 1)
        return g.bsdf(Base_Color=g.mix(g.mix(lin("#c9b48e"), lin("#e9dcc0"), h.to(0.05, 0.7)), lin("#d8c39c"), id_.to(0.4, 0.7) * 0.5), Roughness=0.75, Specular_IOR_Level=0.25, Normal=g.bump(h.min(0.85) + tw * 0.12, 0.8, 0.10))
    return mat("papercord", make)

def chair(pad=None):
    """A steam-bent oak chair with a woven seat. The sitter looks along +y; the middle of the seat is the origin."""
    w = wood("chair", "#d9b283", "#ad7f4f", "x", 0.34); v = wood("chair", "#d9b283", "#ad7f4f", "z", 0.34)
    rail = smooth_path([(27.2, 6.5, 69.0), (27.6, 0.5, 69.6), (26.6, -9.0, 71.0), (21.5, -18.5, 73.0), (12.0, -24.6, 74.6), (0, -26.6, 75.2), (-12.0, -24.6, 74.6), (-21.5, -18.5, 73.0), (-26.6, -9.0, 71.0), (-27.6, 0.5, 69.6), (-27.2, 6.5, 69.0)], 110); t = np.abs(np.linspace(-1, 1, 110)); wd = 1.35 + 0.55 * smoothstep(0.70, 0.96, t) + 0.30 * np.exp(-(t / 0.35) ** 2); wd *= np.sqrt(np.clip(1 - ((t - 0.965) / 0.035).clip(0, 1) ** 2, 0.02, 1))
    put(tube("rail", rail, wd, w, 24, flat=0.92), name="rail")
    for s in (-1, 1):
        put(tube("rear leg", smooth_path([(s * 20.0, -25.0, 0), (s * 21.0, -22.0, 20), (s * 21.0, -19.0, 42), (s * 24.4, -13.2, 60), (s * 26.8, -7.4, 70.4)], 60), np.interp(np.linspace(0, 1, 60), [0, 0.5, 1], [1.35, 1.9, 1.2]), v, 18), name="leg"); put(tube("front leg", [(s * 23.6, 21.0, 0), (s * 23.3, 20.6, 22), (s * 23.0, 20.0, 43), (s * 23.0, 20.0, 45.6)], [1.4, 1.75, 1.95, 1.75], v, 20), name="leg")
        put(tube("side rail", [(s * 22.6, 20, 42.2), (s * 20.2, -19.5, 42.2)], 1.25, wood("chair", "#d9b283", "#ad7f4f", "y", 0.34), 14), name="stretch"); put(tube("splat", smooth_path([(s * 1.4, -19.4, 43), (s * 1.8, -22.6, 56), (s * 4.8, -25.2, 68), (s * 6.4, -26.0, 74)], 30), 1.0, v, 12, flat=1.8), name="splat")
    put(tube("front rail", [(-22.6, 20.4, 42.4), (22.6, 20.4, 42.4)], 1.3, w, 14), name="stretch"); put(tube("back rail", [(-20.2, -19.6, 42.4), (20.2, -19.6, 42.4)], 1.3, w, 14), name="stretch")
    u, q = np.meshgrid(np.linspace(-1, 1, 70), np.linspace(-1, 1, 70), indexing="ij"); wd = 21.6 + 1.2 * q; e = 1 - np.maximum(np.abs(u), np.abs(q)) ** 14; X_, Y_ = u * wd, 0.4 + q * 20.2; Z = 43.9 - 1.1 * (1 - u * u) * (1 - q * q) - 1.6 * (1 - e)
    put(surf("seat", np.stack([X_, Y_, Z], -1), papercord()), name="seat")
    if pad: pad()


# ====================================================================================================================
# the object kit, as real things in this light
KIT_DONE = []
def kit(name, x, y, turn=0.0, z=None, scale=1.0):
    """Build one of the kit's objects here instead of in its own studio."""
    KIT_DONE.append((name, x, y, turn)); old = K.studio, K.shoot; K.studio = lambda **k: bpy.context.scene; K.shoot = lambda *a, **k: None
    K.solid = thin_solid; K.ground = coarse_ground if name in ("pills", "phone", "book") else KIT_GROUND
    try: return group(getattr(K, name), at(x, y, TOP + 0.5 if z is None else z, turn, scale))
    finally: K.studio, K.shoot = old; K.solid, K.ground = KIT_SOLID, KIT_GROUND


# ====================================================================================================================
# bodies, as fields of distance
class Field:
    """A box of points; shapes are distances to them, joined softly."""
    def __init__(self, lo, hi, step):
        self.lo, self.step = np.asarray(lo, float), step; self.ax = [np.arange(a, b + step / 2, step, dtype=np.float32) for a, b in zip(lo, hi)]; self.X, self.Y, self.Z = (self.ax[0][:, None, None], self.ax[1][None, :, None], self.ax[2][None, None, :]); self.d = np.full([len(a) for a in self.ax], 99.0, np.float32)
    def capsule(self, a, b, ra, rb=None, flat=None):
        rb = ra if rb is None else rb; a, b = np.asarray(a, np.float32), np.asarray(b, np.float32); ba = b - a; px, py, pz = self.X - a[0], self.Y - a[1], self.Z - a[2]; h = np.clip((px * ba[0] + py * ba[1] + pz * ba[2]) / max(1e-6, float(ba @ ba)), 0, 1)
        qx, qy, qz = px - ba[0] * h, py - ba[1] * h, pz - ba[2] * h
        if flat: qz = qz * flat
        return np.sqrt(qx * qx + qy * qy + qz * qz) - (ra + (rb - ra) * h)
    def egg(self, c, r, turn=None):
        px, py, pz = self.X - c[0], self.Y - c[1], self.Z - c[2]
        if turn is not None: m = np.asarray(turn, np.float32); px, py, pz = (m[0, i] * px + m[1, i] * py + m[2, i] * pz for i in range(3))
        k0 = np.sqrt((px / r[0]) ** 2 + (py / r[1]) ** 2 + (pz / r[2]) ** 2); k1 = np.sqrt((px / r[0] ** 2) ** 2 + (py / r[1] ** 2) ** 2 + (pz / r[2] ** 2) ** 2); return k0 * (k0 - 1) / np.maximum(k1, 1e-6)
    def join(self, d, k=0.0): self.d = np.minimum(self.d, d) if k <= 0 else K.melt(self.d, np.broadcast_to(d, self.d.shape), k).astype(np.float32); return self
    def cut(self, d, k=0.0): self.d = np.maximum(self.d, -d) if k <= 0 else -K.melt(-self.d, np.broadcast_to(d, self.d.shape), k).astype(np.float32); return self
    def mesh(self, level=0.0, smooth=0):
        V, F, _, _ = measure.marching_cubes(self.d, level, spacing=(self.step,) * 3); V = V + self.lo; F = F[:, ::-1]
        return (smooth_points(V, F, smooth) if smooth else V), F
    def sample(self, V): return ndimage.map_coordinates(self.d, ((V - self.lo) / self.step).T, order=1, mode="nearest")

def skin(name="skin", deep="#8f5a41"):
    def make():
        g = G(name); c = g.attr("tone", "Color"); o = g.obj(); n = g.noise(o, 1.1, 4, 0.6); f = g.noise(o, 7.0, 3, 0.6)
        return g.bsdf(Base_Color=g.mix(c, g.mix(c, lin(deep), 0.5), n.to(0.45, 0.8)), Roughness=0.46, IOR=1.42, Specular_IOR_Level=0.42, Subsurface_Weight=0.12, Subsurface_Radius=(1.0, 0.35, 0.18), Subsurface_Scale=0.35, Normal=g.bump(f * 0.5 + n * 0.5, 0.22, 0.03))
    return mat(name, make)

FINGERS = dict(index=((2.95, 9.4), (4.4, 2.6, 2.1), (0.96, 0.86, 0.77, 0.62), 5), middle=((0.85, 10.0), (4.9, 3.0, 2.2), (1.0, 0.90, 0.80, 0.64), 0), ring=((-1.25, 9.5), (4.5, 2.8, 2.2), (0.94, 0.84, 0.75, 0.60), -6), little=((-3.15, 8.4), (3.5, 2.1, 1.9), (0.82, 0.72, 0.64, 0.52), -15))
def hand_mesh(size=1.0, slim=1.0, curl=1.0, splay=1.0, thumb=(42, 18), base="#bb8862", old=1.0, seed=1, lift=(0, 0, 0, 0)):
    """The left hand of someone who rests it palm down: wrist at the origin, fingers along +y, thumb on the +x side, the table at z = 0."""
    f = Field((-6.4, -7.5, -0.6), (9.6, 21.5, 6.4), 0.155); q = np.random.default_rng(seed); joints, nails, bones = [], [], []; palm = Field((-6.4, -7.5, -0.6), (9.6, 21.5, 6.4), 0.155); w = slim
    # wrist and the back of the hand
    palm.join(palm.egg((0.0, -7.5, 2.7), (2.95 * w, 9.5, 2.05))); palm.join(palm.egg((-0.1, 4.8, 2.25), (4.25 * w, 6.2, 1.72)), 1.2)
    for (mx, my), _, rad, _ in FINGERS.values(): palm.join(palm.capsule((mx * 0.42 * w, 0.4, 2.5), (mx * w, my, 2.35), 1.30 * w, rad[0] * 1.16 * w), 1.1)
    palm.join(palm.capsule((1.6 * w, 1.0, 1.9), (4.3 * w, 5.2, 1.75), 1.7 * w, 1.30 * w), 1.2)
    for i, ((mx, my), _, rad, _) in enumerate(FINGERS.values()): palm.join(palm.egg((mx * w, my - 0.15, 2.95), (0.92 * w, 1.0, 0.82)), 0.55); palm.join(palm.capsule((mx * 0.30 * w, 1.2, 3.62), (mx * 0.92 * w, my - 1.2, 3.50), 0.16, 0.22), 0.5)      # knuckles, tendons
    # fingers: each a chain, bent so that the tip comes back to the table
    for i, (name, ((mx, my), ln, rad, sp)) in enumerate(FINGERS.items()):
        a = R(sp * splay); p = np.array([mx * w, my, 2.35 + lift[i]]); b = np.array([10, 22, 14]) * curl * q.uniform(0.85, 1.15); pitch = 7.0 * curl; chain = [p]
        for j, L_ in enumerate(ln):
            pitch -= b[j] if j else 0; ang = R(pitch); d = np.array([-math.sin(a) * -1 * math.cos(ang), math.cos(a) * math.cos(ang), math.sin(ang)]); p = p + d * L_ * 1.0; p[2] = max(p[2], rad[j + 1] * 0.96 + 0.02); chain.append(p.copy())
        F_ = None
        for j in range(3): c = f.capsule(chain[j], chain[j + 1], rad[j] * w, rad[j + 1] * w); F_ = c if F_ is None else K.melt(F_, c, 0.22)
        for j in (1, 2): F_ = K.melt(F_, f.egg(chain[j] + np.array([0, 0, 0.10]), (rad[j] * 1.06 * w, rad[j] * 0.95, rad[j] * 1.02)), 0.3)
        f.join(F_, 0.10 if i else 0); joints += [(chain[1], rad[1]), (chain[2], rad[2])]; bones.append(chain); t = chain[3] - chain[2]; t /= np.linalg.norm(t); nails.append((chain[3] - t * 0.35, t, rad[3] * w))
    # thumb
    t0, t1 = np.array([2.3 * w, 2.0, 1.8]), np.array([5.0 * w, 5.7, 1.65]); a1, a2 = R(thumb[0]), R(thumb[1]); t2 = t1 + 3.3 * np.array([math.sin(a1), math.cos(a1), -0.05]); t3 = t2 + 2.6 * np.array([math.sin(a2), math.cos(a2), -0.10]); t3[2] = max(t3[2], 0.85); T_ = K.melt(K.melt(f.capsule(t0, t1, 1.5 * w, 1.18 * w), f.capsule(t1, t2, 1.15 * w, 1.02 * w), 0.4), f.capsule(t2, t3, 1.0 * w, 0.84 * w), 0.3); f.join(T_, 0.05); joints += [(t1, 1.1), (t2, 1.0)]; t = t3 - t2; t /= np.linalg.norm(t); nails.append((t3 - t * 0.25, t, 0.84 * w))
    f.d = K.melt(f.d, palm.d, 0.75).astype(np.float32); f.d = np.maximum(f.d, 0.02 - f.Z); V, F = f.mesh(smooth=1)
    # colour: warmer and darker at the joints, paler nails, freckles of age
    col = np.tile(np.array(lin(base)), (len(V), 1)); up = smoothstep(0.6, 2.4, V[:, 2]); dark, pink, nail = np.array(lin(base)) * np.array([0.55, 0.48, 0.45]), np.array(lin(base)) * np.array([1.10, 0.86, 0.80]), np.array(lin("#e6bfa6")); k = np.zeros(len(V)); 
    for c, r_ in joints: d = V - c; k = np.maximum(k, np.exp(-(d[:, 0] ** 2 + d[:, 1] ** 2 * 2.2) / (r_ * 0.95) ** 2))
    col = col + (pink - col) * (0.55 * k)[:, None]; fine = 0.5 + 0.5 * np.sin(V[:, 1] * 13 + 2.0 * noise3(V, 0.5, seed, 2)); col = col + (dark - col) * (0.42 * k ** 2 * fine ** 3 * up)[:, None]; col = col * (1 + 0.10 * noise3(V, 0.16, seed + 3, 3))[:, None]
    if old: s = smoothstep(0.42, 0.62, noise3(V, 0.55, seed + 7, 2)) * smoothstep(8.5, 3.0, V[:, 1]) * up; col = col + (dark * 1.2 - col) * (0.40 * old * s)[:, None]
    low = smoothstep(1.0, 0.1, V[:, 2]); col = col + (dark - col) * (0.35 * low)[:, None]
    for c, t, r_ in nails:
        d = V - c; u = d @ t; s = d[:, 0] * t[1] - d[:, 1] * t[0]; m = smoothstep(1.12, 0.90, np.sqrt((u / (0.72 * r_ / 0.62)) ** 2 + (s / (r_ * 0.80)) ** 2)) * (d[:, 2] > r_ * 0.10); rim = np.exp(-((np.sqrt((u / (0.72 * r_ / 0.62)) ** 2 + (s / (r_ * 0.80)) ** 2) - 1.05) / 0.10) ** 2) * (d[:, 2] > r_ * 0.05); col = col + (dark * 1.1 - col) * (0.40 * rim)[:, None]; col = col + (nail - col) * (0.80 * m)[:, None]
    return V * size, F, np.clip(col, 0, 1)

def hand(x, y, turn, left=True, z=None, m=None, **k):
    V, F, col = hand_mesh(**k)
    if not left: V = V * np.array([-1, 1, 1]); F = F[:, ::-1]
    return put(mesh_np("hand", V, F, m or skin(), dict(tone=col)), matrix=at(x, y, TOP + 0.45 if z is None else z, turn), name="hand")


# ---------- heads
HC, HR = np.array([0.0, -0.6, 1.5]), np.array([7.55, 9.35, 8.9])
def head_mesh(base="#bb8862", slim=1.0, seed=1, nose=1.0, neck=(0, -0.7, -17)):
    """A head without its hair, looking along +y, its middle at the origin. Only the top, the ears and the tip of the nose are ever seen."""
    f = Field((-11.5, -13, -20), (11.5, 14.5, 12), 0.34); X0 = f.X; f.X = f.X * (1 + 0.013 * f.Y); w = slim
    f.join(f.egg(HC, HR * np.array([w, 1, 1]))); f.join(f.egg((0, 2.6, -4.5), (6.3 * w, 7.0, 8.6)), 2.5); f.join(f.egg((0, 4.4, -10.0), (4.8 * w, 4.6, 3.4)), 2.5); f.join(f.capsule((-3.7, 7.9, 0.4), (3.7, 7.9, 0.4), 1.15), 1.4)
    f.join(f.capsule((0, 8.5, -0.8), (0, 10.4 + 0.5 * nose, -4.6), 0.70, 1.12), 0.9); f.X = X0
    for s in (-1, 1): f.join(f.egg((s * 1.05, 9.6, -5.0), (0.85, 1.0, 0.8)), 0.6)
    f.join(f.capsule((0, -2.0, -6), neck, 5.6 * w, 5.9 * w), 2.6); ears = Field((-11.5, -13, -20), (11.5, 14.5, 12), 0.34)
    for s in (-1, 1):
        a = R(-28 * s); m = np.array([[math.cos(a), -math.sin(a), 0], [math.sin(a), math.cos(a), 0], [0, 0, 1]]); c = np.array([s * 8.35 * w, -1.1, -1.5]); e = ears.egg(c, (0.62, 1.95, 3.25), m); e = np.maximum(e, -ears.egg(c + m @ np.array([s * 0.62, 0.30, 0.1]), (0.62, 1.30, 2.35), m)); ears.join(e); ears.join(ears.egg(c + np.array([-s * 0.1, 0.7, -2.6]), (0.62, 0.85, 1.0)), 0.4)
    f.join(ears.d, 0.55); V, F = f.mesh(smooth=2); b = np.array(lin(base)); col = np.tile(b, (len(V), 1)); col = col * (1 + 0.08 * noise3(V, 0.12, seed, 3))[:, None]
    red = np.maximum(np.exp(-(((np.abs(V[:, 0]) - 8.9 * w) / 1.3) ** 2 + ((V[:, 1] + 1.8) / 2.5) ** 2 + ((V[:, 2] + 1.5) / 4) ** 2)), np.exp(-(V[:, 0] ** 2 + (V[:, 1] - 11) ** 2 + (V[:, 2] + 4.6) ** 2) / 3.5)); col = col + (b * np.array([1.12, 0.74, 0.70]) - col) * (0.6 * red)[:, None]
    fl = smoothstep(0.35, 0.6, noise3(V, 0.45, seed + 4, 2)) * smoothstep(3, 8, V[:, 2]); col = col + (b * 0.55 - col) * (0.30 * fl)[:, None]; return V, F, np.clip(col, 0, 1)

def on_skull(P, lift=0.0, slim=1.0):
    r = HR * np.array([slim, 1, 1]); q = P - HC; w = 1 / (1 + 0.013 * P[..., 1:2]); s = r * np.concatenate([w, np.ones_like(w), np.ones_like(w)], -1); k = np.linalg.norm(q / s, axis=-1, keepdims=True); n = q / s ** 2; n = n / np.linalg.norm(n, axis=-1, keepdims=True); L_ = lift[..., None] if isinstance(lift, np.ndarray) else lift; return HC + q / k + n * L_, n

def scalp(n, seed): q = np.random.default_rng(seed); d = q.normal(size=(n, 3)); d /= np.linalg.norm(d, axis=1, keepdims=True); return on_skull(HC + d * HR)[0], q

def hair_material(name, stops, rough=0.42):
    def make(): g = G(name); return g.bsdf(Base_Color=g.ramp(g.attr("shade"), [(p, lin(c)) for p, c in stops]), Roughness=rough, IOR=1.55, Specular_IOR_Level=0.45)
    return mat(name, make)

def comb(P, q, steps, length, flow, lift, clump=0.5, seed=1, wild=0.05):
    """Grow hairs along the skull. flow(P) gives the way they are combed."""
    n = len(P); out = [on_skull(P, 0.0)[0]]; p = P.copy(); L_ = length * q.uniform(0.7, 1.15, n); bias = np.stack([noise3(P, 0.42, seed + i, 2) for i in range(3)], 1) * clump + q.normal(0, wild, (n, 3)); lf = lift * q.uniform(0.55, 1.35, n)
    for i in range(1, steps + 1):
        d = flow(p) + bias; _, nn = on_skull(p); d = d - (d * nn).sum(1, keepdims=True) * nn; d /= np.linalg.norm(d, axis=1, keepdims=True) + 1e-6; p = p + d * (L_ / steps)[:, None]; t = i / steps; p2, nn = on_skull(p, lf * (1 - (1 - t) ** 2.2)); out.append(p2); p = on_skull(p)[0]
    return np.stack(out, 1)

def his_hair():
    P, q = scalp(60000, 21); x, y, z = P.T; back, up = -y, z
    side = smoothstep(4.6, 6.6, np.abs(x) + 0.10 * np.maximum(-y, 0)); rear = smoothstep(5.8, 8.2, -y - 0.15 * z + 0.6); crown = np.exp(-((x / 4.6) ** 2 + ((y + 2.8) / 5.0) ** 2) ** 1.3); top = smoothstep(-1, 3, z); dens = np.clip(np.maximum(side, rear) * 1.0 + 0.20 * top, 0, 1) * (1 - 0.72 * crown * (1 - np.maximum(side * 0.8, rear * 0.5))); front = smoothstep(7.4, 5.6, y + 0.32 * np.abs(x)) ; dens *= front
    low = smoothstep(-6.5, -4.5, z + 0.35 * np.maximum(y, 0) * 1.0 - 0.0) * smoothstep(-0.6, 0.6, z + 9.0 - 0.9 * np.maximum(0, y + 1)); ear = np.hypot(y + 1.0, z + 1.6) > 3.1; keep = (q.random(len(P)) < dens * low) & (ear | (z > 1.5)); P = P[keep][:11000]
    flow = lambda p: np.stack([0.10 * p[:, 0] / 7, np.full(len(p), -1.0), -0.25 - 0.10 * np.abs(p[:, 0]) - 0.5 * smoothstep(3, 9, -p[:, 1])], 1); S = comb(P, q, 7, 3.9, flow, 0.55, 0.38, 5, 0.09); n = len(S)
    shade = np.clip(0.55 + 0.22 * noise3(P, 0.35, 3, 2) + q.normal(0, 0.17, n) + 0.12 * smoothstep(2, 7, P[:, 2]), 0, 1); return S, np.linspace(0.042, 0.016, 8)[None] * q.uniform(0.8, 1.2, (n, 1)), shade

def her_hair():
    """Parted in the middle and drawn back into a loose bun."""
    P, q = scalp(26000, 31); x, y, z = P.T; hairline = y + 0.42 * np.maximum(z * -0.6, 0) < 7.2 + 0.05 * z; nape = z > -8.5 - 0.25 * y * 0; keep = hairline & nape & (np.abs(x) > 0.10) & ~((np.hypot(y - 5.2, z + 3.5) < 5.0) & (np.abs(x) > 3)) & (np.hypot(y + 0.6, z + 2.4) > 2.4); P = P[keep][:8000]; n = len(P); B = np.array([0.0, -9.2, 4.6]); k = 11; pts = []
    s = np.sign(P[:, 0]); sway = noise3(P, 0.30, 4, 2)
    for t in np.linspace(0, 1, k):
        e = t ** 1.0; p = P * (1 - e) + (B + np.stack([s * 1.3, 0 * s, 1.1 * sway], 1)) * e; p = p + np.stack([s * 1.9 * math.sin(math.pi * e) ** 1.0 * (1 - e) * smoothstep(0, 5, np.abs(P[:, 0]) + 2), 0 * s, -0.8 * math.sin(math.pi * e) * (np.abs(P[:, 0]) > 5)], 1); L_ = (0.10 + 0.62 * math.sin(math.pi * min(e * 1.15, 1)) ** 0.7) * (1 + 0.55 * sway) + q.normal(0, 0.02, n); p2, _ = on_skull(p, np.maximum(L_, 0.05) if t > 0 else 0.0); pts.append(p2)
    S = np.stack(pts, 1); m = 2800; ph = q.uniform(0, 6.28, m); v = q.uniform(0, 6.28, m); turn = q.uniform(1.6, 3.4, m) * 1.0; tw = q.uniform(0.6, 1.5, m); c = B + np.array([0, -1.5, 1.4]); R1, r1 = 2.15, 1.75; bun = []
    for t in np.linspace(0, 1, k):
        a = ph + turn * t; b = v + tw * t * 2.2; rr = r1 * (0.88 + 0.16 * np.sin(3 * a + 1) * np.sin(b)) + 0.10 * np.sin(9 * v) + q.normal(0, 0.012, m); bun.append(np.stack([(R1 + rr * np.cos(b)) * np.cos(a), (R1 + rr * np.cos(b)) * np.sin(a) * 0.96, rr * np.sin(b) * 0.92], 1))
    bn = np.stack(bun, 1); tl = R(38); rot = np.array([[1, 0, 0], [0, math.cos(tl), -math.sin(tl)], [0, math.sin(tl), math.cos(tl)]]); bn = bn @ rot.T + c; al = np.concatenate([S, bn]); fly = 200; i = q.integers(0, n, fly); fl = S[i] + (np.linspace(0, 1, k)[None, :, None] ** 1.5) * q.normal(0, 0.9, (fly, 1, 3)) + np.array([0, 0, 0.25]); al = np.concatenate([al, fl]); N_ = len(al)
    w = np.concatenate([np.full(n, 1.0), np.full(m, 1.05), np.full(fly, 0.6)])[:, None]; rad = np.linspace(0.050, 0.037, k)[None] * w; base = np.concatenate([0.36 + 0.30 * noise3(P, 0.55, 8, 2), 0.42 + 0.22 * np.sin(3 * v + ph), np.full(fly, 0.6)]); return al, rad, np.clip(base + q.normal(0, 0.14, N_), 0, 1)


# ---------- clothes
def normals3(V, F):
    n = np.zeros_like(V); a = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])
    for i in range(3): np.add.at(n, F[:, i], a)
    return n / (np.linalg.norm(n, axis=1, keepdims=True) + 1e-9)

def along(V, pts):
    """How far along a bent limb each point is, how far round it, and its distance from the bone."""
    pts = [np.asarray(p, float) for p in pts]; best = np.full(len(V), 1e9); s = np.zeros(len(V)); ph = np.zeros(len(V)); base = 0.0
    for a, b in zip(pts, pts[1:]):
        t = b - a; L_ = np.linalg.norm(t); t /= L_; h = np.clip((V - a) @ t, 0, L_); q = V - a - h[:, None] * t; d = np.linalg.norm(q, axis=1); up = np.array([0, 0, 1.0]) - t[2] * t; up /= np.linalg.norm(up); sd = np.cross(t, up); m = d < best; best[m] = d[m]; s[m] = base + h[m]; ph[m] = np.arctan2(q[m] @ sd, q[m] @ up); base += L_
    return s, ph, best, base

def stitch_tile(n=96):
    """One stitch of plain knitting, a V, as a height that repeats."""
    v, u = np.meshgrid((np.arange(n) + 0.5) / n, (np.arange(n) + 0.5) / n, indexing="ij"); h = np.zeros((n, n))
    for s in (-1, 1):
        for dy in (-1, 0, 1):
            for dx in (-1, 0, 1):
                a = R(24) * s; x, y = u - 0.5 - 0.255 * s - dx, v - 0.5 - dy; p, q = x * math.cos(a) + y * math.sin(a), -x * math.sin(a) + y * math.cos(a); h = np.maximum(h, np.clip(1 - (p / 0.235) ** 2 - (q / 0.70) ** 2, 0, 1) ** 0.5)
    return h

def knit(name, light, dark, sheen=0.3, dist=0.16):
    def make():
        g = G(name); uv = g.uv(); h = g.image(stitch_tile(), uv, data=True, extend="REPEAT"); rib = g.attr("rib"); u, v, _ = g.xyz(uv); r = (u * 3.14159).sin().abs(); hh = h * (1.0 - rib) + (r * 0.85 + h * 0.15) * rib; o = g.obj(); fz = g.noise(o, 5.0, 3, 0.7); big = g.noise(o, 0.07, 3)
        c = g.mix(lin(dark), lin(light), (hh * 0.9 + (fz - 0.5) * 0.35 + (big - 0.5) * 0.35).clamp()); g.bsdf(Base_Color=c, Roughness=0.92, Specular_IOR_Level=0.12, Sheen_Weight=sheen, Sheen_Roughness=0.45, Normal=g.bump(hh + fz * 0.10, 0.85, dist)); return for_the_eye(g, between(dark, light, 0.62))
    return mat(name, make)

def cotton(name, light, dark, weave=0.05):
    def make(): g = G(name); o = g.obj(); n = g.noise(o, 0.12, 3); f = g.noise(o, 12.0, 2); return g.bsdf(Base_Color=g.mix(lin(dark), lin(light), n.to(0.3, 0.6)), Roughness=0.8, Specular_IOR_Level=0.2, Sheen_Weight=0.1, Subsurface_Weight=0.0, Normal=g.bump(f, 0.10, weave))
    return mat(name, make)

def body_field(j, yaw, wide, deep, sleeve, step, pad=9.0):
    """Trunk, shoulders and both arms as one soft shape. j: joints in the plan's own centimetres."""
    P = np.array([p for k, p in j.items() if k != "head"]); f = Field(P.min(0) - [pad + 12, pad + 12, 0], P.max(0) + [pad + 12, pad + 12, 10], step); f.lo[2]; c, s = math.cos(yaw), math.sin(yaw); m = np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]]); ch, nk, pv = (np.array(j[k], float) for k in ("chest", "neck", "pelvis"))
    f.join(f.egg(ch, (wide * 0.98, deep, 25), m)); f.join(f.egg((ch + pv) / 2 + m @ np.array([0, 1.0, 0]), (wide * 0.95, deep * 1.10, 21), m), 5); f.join(f.egg(ch * 0.45 + nk * 0.55 + m @ np.array([0, -4.0, -3.0]), (wide * 0.86, deep * 0.78, 12), m), 5)
    ra, rb, rc = sleeve
    for k in ("L", "R"):
        sh, el, wr = (np.array(j[q + k], float) for q in ("sh", "el", "wr")); f.join(f.capsule(sh * 0.25 + nk * 0.75 - [0, 0, 3.0], sh, ra * 1.10, ra * 1.12), 4.5); f.join(f.capsule(nk + [0, 0, 1.0], sh * 0.8 + nk * 0.2 + [0, 0, 1.0], 4.8, 4.6), 4.0); f.join(f.capsule(sh, el, ra * 1.10, rb), 3.2); f.join(f.capsule(el, wr, rb, rc), 2.6)
    return f, m

def garment(j, yaw, wide=17.5, deep=12.0, sleeve=(6.4, 5.7, 4.3), step=0.6, cuff=5.0, fold=0.8, seed=1, neck=6.4, stitch=(0.95, 0.78)):
    """Knitted jacket: the soft shape, folds where cloth gathers, and for every point where it lies in the knitting."""
    f, m = body_field(j, yaw, wide, deep, sleeve, step); nk = np.array(j["neck"], float); hd = np.array(j["head"], float); ax = hd - nk; ax /= np.linalg.norm(ax); f.cut(f.capsule(nk - ax * 1, nk + ax * 20, neck, neck + 1.5), 0.8); f.d = np.maximum(f.d, np.float32(58.0) - f.Z).astype(np.float32); V, F = f.mesh(smooth=2); N = normals3(V, F)
    ku, kv, rib, h = np.zeros(len(V)), np.zeros(len(V)), np.zeros(len(V)), np.zeros(len(V)); loc = (V - np.array(j["chest"])) @ m; zc = nk[2] - 9 - j["chest"][2]; ku[:] = loc[:, 0]; kv[:] = 15 * np.arctan2(loc[:, 1] + 1.0, loc[:, 2] - zc)
    h += 0.45 * fold * noise3(np.stack([loc[:, 0] * 1.0, loc[:, 1] * 0.35, loc[:, 2] * 0.25], 1), 0.075, seed, 2) * smoothstep(0, 10, np.abs(loc[:, 0])); own = np.zeros(len(V), int); arm = {}
    for i, k in enumerate(("L", "R")):
        sh, el, wr = (np.array(j[q + k], float) for q in ("sh", "el", "wr")); s, ph, d, L_ = along(V, [sh, el, wr]); L1 = np.linalg.norm(el - sh); side = np.sign((m.T @ (sh - nk))[0]); outw = m @ np.array([side, 0, 0]); n_ = outw * 0.75 + (el - sh) / L1 * 0.65; n_ /= np.linalg.norm(n_); mine = (((V - sh) @ n_) > -1.5) & (d < sleeve[0] * 2.4) & (((V - nk) @ outw) > 0); own[mine] = i + 1
        q = np.stack([s * 0.26 + 0.35 * np.sin(ph * 1.0 + i), np.cos(ph) * 1.0 + 7 * i, np.sin(ph) * 1.0], 1); a = noise3(q, 0.62, seed + 3 + i, 2); ridge = np.sign(a) * np.abs(a) ** 0.8; bend = np.cross(el - sh, wr - el); inn = ((wr - el) / np.linalg.norm(wr - el) - (el - sh) / L1); inn /= np.linalg.norm(inn) + 1e-6; crook = np.clip(0.55 + 0.45 * (N @ inn), 0, 1)
        w = 0.95 * np.exp(-((s - L1) / 8.5) ** 2) * crook + 0.75 * np.exp(-((s - (L_ - cuff - 3.5)) / 4.0) ** 2) + 0.35 * smoothstep(2, 9, s); h[mine] = (fold * w * ridge)[mine]; c = smoothstep(L_ - cuff - 0.5, L_ - cuff + 0.4, s); h[mine] -= (0.55 * c * (1 - 0.35 * smoothstep(L_ - 1.2, L_, s)))[mine]; ku[mine] = (ph * 5.8)[mine]; kv[mine] = s[mine]; rib[mine] = c[mine]; arm[k] = (s, L_)
    seam = np.zeros(len(V)); V = V + N * h[:, None]; over = np.hypot(V[:, 0] - TABLE[0], V[:, 1] - TABLE[1]) < TR + 1; V[:, 2] = np.where(over, np.maximum(V[:, 2], TOP + 0.55), V[:, 2]); keep = np.ones(len(F), bool)
    for k in ("L", "R"):                                   # open the ends of the sleeves
        s, L_ = arm[k]; end = (s >= L_ - 0.02) & (own == (1 if k == "L" else 2)); keep &= ~end[F].all(1)
    F = F[keep]; return V, F, np.stack([ku / stitch[0], kv / stitch[1]], 1), rib

def collar(c, rx, ry, m, mat_, open_=26, z=0.0, tall=3.0, spread=3.0, tilt=0.0, seed=1, thick=0.22):
    """A shirt collar, folded over, open at the front."""
    a = np.linspace(R(90 + open_), R(450 - open_), 90)[:, None]; front = np.exp(-((np.minimum(np.abs(a - R(90)), np.abs(a - R(450))) - R(open_)) / R(26)) ** 2); prof = [(0.0, -tall), (0.05, -0.5), (0.30, 0.05), (0.80, 0.0), (1.3, -0.7), (spread, -tall * 0.72)]; r = smooth_path([(x, y, 0) for x, y in prof], 26); q, zz = r[:, 0][None], r[:, 1][None]
    wob = 0.10 * noise3(np.stack([np.cos(a) * 2, np.sin(a) * 2, 0 * a], -1), 0.9, seed, 2); X_ = (rx + q * (1 + 0.55 * front) + wob * q) * np.cos(a); Y_ = (ry + q * (1 + 0.75 * front) + wob * q) * np.sin(a); Z_ = zz * (1 + 0.25 * front) - 1.6 * front * (q / spread) + wob * 0.5; P = np.stack([X_, Y_, Z_ * np.ones_like(X_)], -1); P[..., 2] += tilt * P[..., 1]; P = P @ m.T + np.asarray(c, float); ob = put(surf("collar", P, mat_), name="collar"); return soft(ob, 1, thick)


# ---------- the two of them
HIM = dict(pelvis=(0, -58, 50), chest=(0, -52.5, 82), neck=(0, -46.0, 102), head=(0.8, -39.5, 116.5), shL=(-18.4, -46.5, 97), shR=(18.4, -46.5, 97), elL=(-33.8, -25.0, 81.0), elR=(33.6, -24.5, 81.0), wrL=(-31.0, -0.5, 79.6), wrR=(31.4, 0.5, 79.6))
HER = dict(pelvis=(-98, 43, 50), chest=(-93, 40.5, 81), neck=(-86.0, 38, 99.5), head=(-79.0, 35, 113.5), shR=(-84.5, 22.5, 94), shL=(-87.5, 54, 95), elR=(-74.0, 2.0, 81.2), elL=(-71.0, 67, 80.8), wrR=(-54.0, 11.5, 79.0), wrL=(-51.0, 72.5, 79.0))
def neck_in_head(M, p): q = M.inverted() @ Vector(p); return tuple(q)

def head_at(p, yaw, nod, lean=0.0): return Matrix.Translation(p) @ Matrix.Rotation(yaw, 4, "Z") @ Matrix.Rotation(-nod, 4, "X") @ Matrix.Rotation(lean, 4, "Y")

def him():
    j = HIM; V, F, uv, rib = garment(j, 0.0, 18.2, 12.6, (7.3, 6.7, 5.0), 0.6, 5.4, 1.15, 3); wool = knit("cardigan", "#cdb3f3", "#9674cb"); put(mesh_np("cardigan", V, F, wool, dict(rib=rib), uv=uv), name="cardigan")
    shirt = cotton("shirt", "#fbfaf8", "#eae6f2"); m = np.eye(3); collar(np.array(j["neck"]) + [0.1, 0.6, 3.6], 6.3, 6.2, m, shirt, 24, tall=3.4, spread=3.0, tilt=-0.42); u = np.linspace(R(118), R(422), 80); nb = np.array(j["neck"]) + [0, 0.4, 0.4]; band = np.stack([nb[0] + 8.4 * np.cos(u), nb[1] + 8.2 * np.sin(u), nb[2] + 0.6 - 0.50 * (8.2 * np.sin(u))], 1); put(tube("neckband", band, 1.05, plain("#a585da", 0.95, name="band"), 12, flat=0.8), name="neckband")
    M = head_at(j["head"], R(-13), R(23), R(2)) @ Matrix.Scale(1.07, 4); HV, HF, hc = head_mesh(seed=2, neck=neck_in_head(M, np.array(j["neck"]) - [0, 1.0, 2.0])); put(mesh_np("head", HV, HF, skin(), dict(tone=hc)), matrix=M, name="head"); S, r, sh = his_hair(); strands("his hair", S, r, hair_material("silver", [(0, "#77706f"), (0.35, "#aaa5a5"), (0.7, "#d9d6d5"), (1, "#f3f1ef")]), dict(shade=sh)).matrix_world = M
    hand(-30.7, 1.4, -8, True, seed=3, curl=1.15, splay=0.55, size=1.0); hand(31.1, 2.4, 11, False, seed=5, curl=1.5, splay=0.45, size=1.0)
    trousers = cotton("trousers", "#4b4366", "#35304c"); [put(tube("thigh", [(s * 9, -58, 50), (s * 10, -36, 53), (s * 11, -14, 52)], [9, 8.2, 7.4], trousers, 28), name="thigh") for s in (-1, 1)]

def her():
    j = HER; yaw = R(-90 - 12); c, s = math.cos(yaw), math.sin(yaw); m = np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]]); V, F = blouse(j, yaw); white = cotton("blouse", "#fbfaf9", "#ece8f0"); put(mesh_np("blouse", V, F, white), name="blouse")
    collar(np.array(j["neck"]) + m @ np.array([0, 0.6, 3.2]), 5.6, 5.6, m, white, 30, tall=2.8, spread=3.0, tilt=-0.45, seed=4)
    M = head_at(j["head"], R(-90 - 33), R(20), R(-4)) @ Matrix.Scale(1.02, 4); HV, HF, hc = head_mesh("#c4946f", slim=0.95, seed=5, nose=0.6, neck=neck_in_head(M, np.array(j["neck"]) - m @ np.array([0, 1.0, 2.0]))); put(mesh_np("head", HV, HF, skin(), dict(tone=hc)), matrix=M, name="head"); S, r, sh = her_hair(); strands("her hair", S, r, hair_material("ink silver", [(0, "#2c252d"), (0.35, "#4c434c"), (0.65, "#857b83"), (1, "#cbc5c9")], 0.36), dict(shade=sh)).matrix_world = M
    hand(-53.0, 11.8, -101, False, seed=9, size=0.90, slim=0.88, curl=0.55, splay=0.65, old=0.5, base="#c4946f"); hand(-50.0, 72.6, -98, True, seed=11, size=0.90, slim=0.88, curl=1.2, splay=0.5, old=0.5, base="#c4946f")
    skirt = cotton("skirt", "#5f3696", "#472574"); [put(tube("thigh", [(-98, 43 + s * 8, 50), (-78, 41 + s * 9, 53), (-56, 38 + s * 10, 52)], [9.5, 8.6, 7.5], skirt, 28), name="thigh") for s in (-1, 1)]

def blouse(j, yaw):
    """Thin cotton: cut a size too large, dropped over the body and left to fold where it will."""
    f, m = body_field(j, yaw, 16.0, 10.8, (6.1, 5.4, 4.1), 1.15); nk = np.array(j["neck"], float); ax = np.array(j["head"], float) - nk; ax /= np.linalg.norm(ax); f.cut(f.capsule(nk - ax * 1, nk + ax * 20, 5.6, 7.0), 0.8); f.d = np.maximum(f.d, np.float32(60.0) - f.Z).astype(np.float32); V, F = f.mesh(smooth=6); pins = np.zeros(len(V)); drop = np.zeros(len(V), bool)
    for k in ("L", "R"):
        sh, el, wr = (np.array(j[q + k], float) for q in ("sh", "el", "wr")); s, ph, d, L_ = along(V, [sh, el, wr]); near = d < 9; drop |= near & (s > L_ - 0.4); pins = np.maximum(pins, near * smoothstep(L_ - 3.6, L_ - 2.2, s))
    r = np.linalg.norm(np.cross(V - nk, ax), axis=1); up = (V - nk) @ ax; pins = np.maximum(pins, (r < 8.2) & (up > -3.0)); pins = np.maximum(pins, V[:, 2] < 62); F = F[~drop[F].all(1)]; used = np.unique(F); idx = -np.ones(len(V), int); idx[used] = np.arange(len(used)); V, F, pins = V[used], idx[F], pins[used]
    b, _ = body_field(j, yaw, 14.6, 9.2, (4.7, 4.0, 3.0), 1.4); bv, bf = b.mesh(smooth=3); top = lathe("t", [(0, TOP - 3), (TR, TOP - 3), (TR, TOP + 0.35), (0, TOP + 0.35)], seg=90); tv, tf = arrays(top); tv = tv + np.array([*TABLE, 0]); W_ = sim("blouse", V, F, [(bv, bf), (tv, tf)], pins=pins, frames=34, quality=6, mass=0.12, tension=18, compression=18, shear=6, bending=0.03, air=1.0, shrink=-0.09, friction=4, distance=0.003); return finer(smooth_points(W_, F, 1, 0.4), F, 1, 1, 0.4)


# ====================================================================================================================
# things on the table
def glass_mat(): return mat("glass", lambda: K.clear("glass", (0.97, 0.98, 0.985), 1.6, 0.02, floor=0.015))
def steel(): return mat("steel", lambda: K.steel(0.2))
def brass(): return plain((0.80, 0.62, 0.34), 0.28, name="brass gold", Metallic=1.0)
def china(): return mat("china", lambda: K.porcelain())
def terracotta():
    def make(): g = G("terracotta"); o = g.obj(); n = g.noise(o, 0.35, 4, 0.6); return g.bsdf(Base_Color=g.mix(lin("#c9764a"), lin("#e0a27c"), n.to(0.35, 0.75)), Roughness=0.85, Specular_IOR_Level=0.2, Normal=g.bump(g.noise(o, 3.0, 3), 0.2, 0.05))
    return mat("terracotta", make)

def tumbler(x, y, r=3.6, h=11.0, z=TOP + 0.5, water=0.6):
    put(lathe("glass", [(0, 0.8), (r - 0.6, 0.8), (r - 0.25, 1.4), (r - 0.18, h - 0.1), (r - 0.08, h), (r, h - 0.1), (r - 0.1, 0.5), (r - 0.4, 0), (0, 0)], glass_mat(), seg=96), (x, y, z), name="glass")
    if water: w = plain((0.80, 0.90, 0.93), 0.02, name="water", Transmission_Weight=0.0, Alpha=0.22); put(lathe("water", [(0, h * water), (r - 0.4, h * water), (r - 0.2, h * water + 0.12)], w, seg=96), (x, y, z), name="water")

def daisy_mesh(seed=1):
    """The brand's flower, light enough to stand in a bunch: eight broad petals and a golden heart. About 6 cm across."""
    q = np.random.default_rng(seed); V, F, C = [], [], []; n = 0
    for k in range(8):
        u, v = np.meshgrid(np.linspace(0, 1, 16), np.linspace(-1, 1, 11), indexing="ij"); a = R(22.5 + 45 * k + q.uniform(-3, 3)); L_ = 2.5 * q.uniform(0.94, 1.05); tip = 1 - 0.36 * (1 - np.sqrt(np.clip(1 - np.abs(v) ** 2.3, 0, 1))); uu = u * tip; w = 0.96 * (0.40 + 0.60 * smoothstep(0, 0.6, uu)); x = 0.48 + uu * L_; y = v * w; z = 0.25 + q.uniform(0.05, 0.25) * np.sin(np.pi * uu) - q.uniform(0.05, 0.4) * uu ** 2 + 0.10 * v ** 2 * uu + 0.04 * np.cos(v * 9) * uu * (1 - uu); P = np.stack([x * math.cos(a) - y * math.sin(a), x * math.sin(a) + y * math.cos(a), z], -1)
        V.append(P.reshape(-1, 3)); F.append(grid_faces(16, 11) + n); n += 176; C.append(np.stack([np.zeros(176), uu.ravel(), np.abs(v).ravel()], 1))
    r, t = np.meshgrid(np.linspace(0, 1, 12), np.linspace(0, 2 * np.pi, 40, endpoint=False), indexing="ij"); P = np.stack([0.80 * r * np.cos(t), 0.80 * r * np.sin(t), 0.40 + 0.42 * np.sqrt(np.clip(1 - (r * 0.98) ** 2, 0, 1))], -1); V.append(P.reshape(-1, 3)); F.append(grid_faces(12, 40, wrap_v=True) + n); C.append(np.stack([np.ones(480), r.ravel(), 0 * r.ravel()], 1))
    def make():
        g = G("daisy"); c = g.xyz(g.attr("part", "Vector")); o = g.obj(); vo = g.voronoi(o, 9.0); h = c[0]; white = g.mix(lin("#dfe0c8"), lin("#fdfdfb"), c[1].to(0.02, 0.35)); heart = g.mix(lin("#d98a06"), lin("#ffc62e"), vo.to(0.0, 0.6)); return g.bsdf(Base_Color=g.mix(white, heart, h), Roughness=0.55, Specular_IOR_Level=0.25, Normal=g.bump(vo * h, 0.7, 0.06))
    return mesh_np("daisy", np.concatenate(V), np.concatenate(F), mat("daisy", make), dict(part=np.concatenate(C)))

def leaf_mesh(L_=8.0, W_=3.0, fold=0.18, droop=0.25, seed=1, nu=22, nv=9, m=None, tip=1.0, name="leaf"):
    """A simple leaf along +x with a middle rib, bent down toward its tip."""
    u, v = np.meshgrid(np.linspace(0, 1, nu), np.linspace(-1, 1, nv), indexing="ij"); w = np.sin(np.pi * np.clip(u, 0, 1) ** (0.75 * tip)) ** 0.8 * (1 - 0.2 * u); x = L_ * u; y = v * W_ / 2 * w; q = np.random.default_rng(seed); z = fold * W_ * np.abs(v) ** 1.3 * w - droop * L_ * u ** 2 + 0.05 * W_ * np.sin(u * 14 + seed) * np.abs(v) ** 2; vein = np.exp(-(v / 0.10) ** 2)
    return surf(name, np.stack([x, y, z], -1), m or leafy(), attrs=dict(vein=vein))

def leafy(dark="#2f5e2a", light="#6fa04a", vein="#b9cf8c", gloss=0.42):
    def make():
        g = G("leafy"); v = g.attr("vein"); r = g.rand(); n = g.noise(g.obj(), 0.25, 3); c = g.mix(lin(dark), lin(light), (n * 0.7 + r * 0.5 - 0.12).clamp())
        return g.bsdf(Base_Color=g.mix(c, lin(vein), v * 0.45), Roughness=gloss, IOR=1.45, Specular_IOR_Level=0.45, Thin_Wall=True, Subsurface_Weight=0.30, Normal=g.bump(v * -1.0, 0.3, 0.05))
    return mat(f"leafy {dark} {light}", make)

def aim(M_at, az, el, spin=0.0, scale=1.0):
    """A placement whose +x points along a direction (degrees round, degrees up)."""
    return Matrix.Translation(M_at) @ Matrix.Rotation(R(az), 4, "Z") @ Matrix.Rotation(-R(el), 4, "Y") @ Matrix.Rotation(R(spin), 4, "X") @ Matrix.Diagonal((scale, scale, scale, 1))

def vase(x, y, z=TOP + 0.5, n=8, seed=3):
    """A small round vase of white daisies, seen from above: flowers leaning every way, a few leaves, their shadows on the cloth."""
    q = np.random.default_rng(seed); g = G("vase glaze"); g.bsdf(Base_Color=g.mix(lin("#5b2f8f"), lin("#6f43a6"), g.noise(g.obj(), 0.6, 3)), Roughness=0.16, IOR=1.5, Coat_Weight=0.4, Coat_Roughness=0.05); put(lathe("vase", [(0, 0.6), (3.0, 0.4), (3.4, 0.1), (3.9, 0.5), (5.4, 3.2), (5.6, 5.4), (4.6, 8.2), (3.0, 10.2), (2.55, 11.4), (2.75, 12.3), (3.0, 12.7), (2.75, 12.9), (2.35, 12.4), (2.2, 11.4), (2.6, 10.0), (3.0, 9.4), (0, 9.2)], g.m, seg=160, n=200), (x, y, z), name="vase"); st = plain("#7fa04a", 0.5); ds = [daisy_mesh(20 + i) for i in range(3)]; lf = [leaf_mesh(7.5, 2.3, seed=i) for i in range(3)]
    spots = [(0.3, 0.2, 22.5)] + [(5.0 * math.cos(a) * q.uniform(0.85, 1.15), 4.8 * math.sin(a) * q.uniform(0.85, 1.15), q.uniform(16.5, 20.5)) for a in np.linspace(0.3, 6.58, 5, endpoint=False)] + [(8.2 * math.cos(a), 7.8 * math.sin(a), q.uniform(12.5, 15.0)) for a in (0.95, 2.7, 4.5)][:max(0, n - 6)]
    for i, (dx, dy, dz) in enumerate(spots): r = math.hypot(dx, dy); p = smooth_path([(x + dx * 0.10, y + dy * 0.10, z + 10.5), (x + dx * 0.45, y + dy * 0.45, z + 10.5 + (dz - 10.5) * 0.65), (x + dx, y + dy, z + dz)], 16); put(tube("stalk", p, 0.17, st, 8), name="stalk"); t = math.atan2(dy, dx); lean = min(0.75, r * 0.085); put(ds[i % 3], matrix=Matrix.Translation((x + dx, y + dy, z + dz)) @ Matrix.Rotation(t, 4, "Z") @ Matrix.Rotation(lean, 4, "Y") @ Matrix.Rotation(q.uniform(0, 6.28), 4, "Z") @ Matrix.Scale(q.uniform(0.92, 1.12), 4), name="daisy")
    for i in range(7): a = i / 7 * 360 + q.uniform(-18, 18); put(lf[i % 3], matrix=aim((x + 1.6 * math.cos(R(a)), y + 1.6 * math.sin(R(a)), z + 12.3), a, q.uniform(5, 38), q.uniform(-25, 25), q.uniform(0.85, 1.2)), name="leaf")

def lighter(ob, ratio): m = ob.modifiers.new("lighter", "DECIMATE"); m.ratio = ratio; return ob
def knife(mat_, L=21.0):
    y = np.linspace(0, L, 90); w = np.where(y < 9, 0.62 + 0.10 * np.sin(np.pi * y / 9), np.where(y < 10.5, 0.45, 1.02)); w = ndimage.gaussian_filter1d(w, 2.0) * np.sqrt(np.clip(1 - np.clip((y - (L - 2.6)) / 2.6, 0, 1) ** 2.2, 0, 1)) * np.sqrt(np.clip(y / 0.5, 0, 1)); n = 13; f = np.linspace(-1, 1, n)[None]; top = 0.32 * (1 - f ** 4) * np.where(y < 9.6, 1.0, 0.45)[:, None] + 0.12; off = np.where(y > 10, -0.12, 0)[:, None]; P = np.stack([f * w[:, None] + off, np.repeat(y[:, None], n, 1), top], -1); return surf("knife", P, mat_)

def napkin(x, y, turn, col="#cbb2f0", size=17.0, seed=2, z=TOP + 0.5):
    """A cloth napkin, folded once and let go."""
    X_, Y_ = np.meshgrid(np.linspace(-1, 1, 60), np.linspace(-1, 1, 44), indexing="ij"); P0 = np.stack([X_ * 2.2, Y_ * 1.4, 0 * X_ + seed], -1); a = noise3(P0, 0.40, seed, 2); b = noise3(P0 * np.array([0.5, 1.6, 1]), 0.7, seed + 1, 2); Z = 0.35 + 1.3 * np.clip(a * 0.9 + 0.25, 0, 2) * (0.35 + 0.65 * smoothstep(-0.2, 0.9, X_)) + 0.35 * np.abs(b); Xs = X_ * size / 2 * (1 + 0.05 * b) + 1.2 * a * Y_; Ys = Y_ * size * 0.33 * (1 + 0.10 * a) + 0.9 * b * X_; m = cotton(f"napkin {col}", col, "#a78bd2"); soft(put(surf("napkin", np.stack([Xs, Ys, Z], -1), m), (x, y, z), (0, 0, R(turn)), name="napkin"), 1, 0.14)

def her_plate(x, y, z=TOP + 0.5):
    """She has finished: a clean-eaten plate, fork and knife together."""
    n0 = len(MADE); sm = KIT_SMEAR([([(-6, 3), (-2, 5.2), (3, 4.6), (6.2, 1.5)], 1.0, 0.6, 0.7), ([(-5.5, -1), (-1, -3.0), (4.0, -2.4)], 0.9, 0.5, 0.8), ([(-2.5, 0.8), (1.0, 1.2), (4.2, 0.2)], 0.7, 0.35, 0.8)], [(3.4, -5.2, 0.2, 1.1), (-4.4, 5.4, 0.12, 1.0), (5.6, 3.6, 0.1, 0.9), (-6.6, -2.2, 0.15, 1.0)], 9, 512); put(lathe("plate", K.PLATE_TOP + K.PLATE_EDGE, K.porcelain(smear=sm), seg=256, n=260), name="plate"); st = steel()
    peas = K.pea_meshes(K.pea_material(), 4); gr = K.rice_grains(K.rice_material(), 5); q = np.random.default_rng(5)
    for px, py in [(-4.2, -4.6), (2.2, 6.3), (6.4, -0.8)]: put(peas[q.integers(4)], (px, py, 0.95), tuple(q.uniform(0, 6, 3)), 0.44, name="pea")
    for _ in range(16): a, r = q.uniform(0, 6.28), q.uniform(1, 7.6); put(gr[q.integers(5)], (r * math.cos(a), r * math.sin(a), 0.62), (0, 0, q.uniform(0, 6.28)), 0.8, name="rice")
    lighter(put(K.cutlery("fork", st), matrix=Matrix.Translation((-1.0, 3.6, 0.55)) @ Matrix.Rotation(R(205), 4, "Z") @ Matrix.Rotation(-0.085, 4, "X") @ Matrix.Translation((0, -1.0, 0.2)) @ Matrix.Rotation(math.pi, 4, "Z") @ Matrix.Translation((0, -19, 0)), name="fork"), 0.15); put(knife(st), matrix=Matrix.Translation((1.6, 3.4, 0.55)) @ Matrix.Rotation(R(25), 4, "Z") @ Matrix.Rotation(-0.08, 4, "X") @ Matrix.Translation((0, -20, 0.2)), name="knife")
    for o in MADE[n0:]: o.matrix_world = at(x, y, z, -78, 0.93) @ o.matrix_basis

def teapot(x, y, turn, col=("#f7f4f1", "#e9e2ee"), z=TOP + 0.5, r=8.2):
    def make():
        g = G("teapot"); g.bsdf(Base_Color=g.mix(lin(col[0]), lin(col[1]), g.noise(g.obj(), 0.3, 2)), Roughness=0.16, IOR=1.5, Coat_Weight=0.3); m = g.m; put(lathe("pot", [(0, 0), (5, 0), (r * 0.86, 2.5), (r, 6.5), (r * 0.9, 10.5), (r * 0.56, 13.0), (r * 0.52, 13.3), (r * 0.50, 13.2), (r * 0.44, 13.9), (r * 0.2, 14.6), (1.0, 14.8), (0.9, 15.4), (1.35, 16.3), (0.9, 17.0), (0, 17.2)], m, seg=140, n=200), name="pot")
        put(tube("spout", smooth_path([(r * 0.8, 0, 5), (r * 1.25, 0, 7), (r * 1.5, 0, 10.5), (r * 1.78, 0, 12.6)], 40), np.linspace(2.0, 0.95, 40), m, 24), name="spout"); put(tube("handle", smooth_path([(-r * 0.72, 0, 11.6), (-r * 1.25, 0, 12.2), (-r * 1.62, 0, 9.0), (-r * 1.4, 0, 5.2), (-r * 0.9, 0, 3.8)], 50), 0.85, m, 18, flat=1.3, up=(0, 1, 0)), name="handle"); put(lathe("band", [(r * 0.545, 13.08), (r * 0.56, 13.25), (r * 0.52, 13.36)], plain(NIGHT, 0.3), seg=120), name="band")
    group(make, at(x, y, z, turn))

def biscuits(x, y, z=TOP + 0.5, seed=5, n=6):
    q = np.random.default_rng(seed); put(lathe("saucer", [(0, 0.55), (5.0, 0.55), (6.6, 0.9), (8.6, 1.9), (8.75, 1.95), (8.7, 1.7), (6.8, 0.6), (5.0, 0), (0, 0)], china_plain(), seg=160, n=120), (x, y, z), name="saucer"); g = G("biscuit"); o = g.obj(); a = g.attr("rimmed"); g.bsdf(Base_Color=g.mix(lin("#e3b271"), lin("#b97a35"), (a * 0.75 + (g.noise(o, 1.2, 4) - 0.5) * 0.8).clamp()), Roughness=0.8, Normal=g.bump(g.noise(o, 2.2, 4, 0.65), 0.5, 0.05)); rr, t = np.meshgrid(np.r_[np.linspace(0, 0.93, 26), 1.0, 1.0], np.linspace(0, 2 * np.pi, 120, endpoint=False), indexing="ij"); e = 1 + 0.025 * np.abs(np.sin(12 * t)); zz = np.where(rr < 0.95, 0.42, 0.30); zz[-1] = 0.0
    for hx, hy in [(0.45 * math.cos(b), 0.45 * math.sin(b)) for b in np.linspace(0, 6.28, 6, endpoint=False)] + [(0, 0)]: zz = zz - 0.14 * np.exp(-(((rr * np.cos(t) - hx) ** 2 + (rr * np.sin(t) - hy) ** 2) / 0.0032))
    me = surf("biscuit", np.stack([2.9 * rr * e * np.cos(t), 2.9 * rr * e * np.sin(t), zz * 1.2], -1), g.m, wrap_v=True, attrs=dict(rimmed=smoothstep(0.55, 1.0, rr))); spots = [(-2.6, 1.9, 0.7, 0), (2.9, 1.3, 0.7, 0), (0.1, -3.0, 0.7, 0), (-1.4, -0.9, 1.25, 8), (2.0, -0.4, 1.35, -7), (0.3, 1.6, 1.8, 5)][:n]
    for bx, by, bz, tl in spots: put(me, (x + bx, y + by, z + bz), (R(tl), R(tl * 0.6), q.uniform(0, 6.28)), name="biscuit")
def china_plain(): return mat("china plain", lambda: K.porcelain(line=False))

def apple(x, y, z, r=3.8, col=("#b3261d", "#d9a53a"), seed=1):
    u, t = np.meshgrid(np.linspace(0, math.pi, 40), np.linspace(0, 2 * np.pi, 64, endpoint=False), indexing="ij"); rad = 1 + 0.05 * np.cos(5 * t + seed) * smoothstep(0.2, 1.2, u) - 0.42 * np.exp(-(u / 0.33) ** 2) - 0.25 * np.exp(-((math.pi - u) / 0.3) ** 2); g = G("apple"); o = g.obj(); st = g.noise(g.scale(o, (0.5, 0.5, 0.12)), 1.6, 4, 0.6); g.bsdf(Base_Color=g.mix(lin(col[0]), lin(col[1]), st.to(0.48, 0.75)), Roughness=0.28, Coat_Weight=0.3, Coat_Roughness=0.1); q = np.random.default_rng(seed); M = Matrix.Translation((x, y, z + r * 0.88)) @ Matrix.Rotation(q.uniform(-0.35, 0.35), 4, "X") @ Matrix.Rotation(q.uniform(-0.35, 0.35), 4, "Y") @ Matrix.Rotation(q.uniform(0, 6), 4, "Z")
    put(surf("apple", np.stack([r * rad * np.sin(u) * np.cos(t), r * rad * np.sin(u) * np.sin(t), r * 0.92 * rad * np.cos(u)], -1), g.m, wrap_v=True), matrix=M, name="apple"); put(tube("stalk", [(0, 0, r * 0.5), (0.1, 0.1, r * 0.8), (0.4, 0.2, r * 1.08)], 0.14, plain("#5b4228", 0.8), 8), matrix=M, name="stalk")

def setting():
    """What stands on the table. On his left, the things he will miss."""
    kit("mug", -31.5, 39.5, 38); kit("pills", -33.5, 60.5, -16); kit("glasses", -17.0, 51.5, 14); kit("phone", -12.5, 72.0, 11)
    kit("book", 46.0, 42.0, -11); kit("bowl", 22.5, 67.0, 0); q = np.random.default_rng(3); z = TOP + 0.5 + 4.2
    for i, (bx, by, tn, ln, sd) in enumerate([(-1.7, 1.2, 215, 17, 4), (0.3, 2.3, 38, 40, 9), (1.9, 0.6, 292, 58, 15), (-0.2, -0.4, 120, 30, 4), (-2.5, -1.0, 20, 44, 9), (1.1, -2.2, 160, 22, 15)]):
        parts, M = K.blueberry(R(tn), R(ln), sd)
        for me in parts: put(me, matrix=Matrix.Translation((22.5 + bx, 67.0 + by, z + 0.52)) @ M @ Matrix.Scale(0.72, 4), name="berry")
    vase(4.0, 58.0); her_plate(-55.5, 42.0); napkin(-61.0, 24.0, 74); tumbler(-42.8, 59.0, 3.4, 10.5, water=0.55); tumbler(28.5, 88.5, 3.5, 11.0, water=0.7); teapot(-6.0, 97.5, 205); biscuits(17.5, 104.0); kit_cup(-40.5, 84.5)

def kit_cup(x, y): put(lathe("cup", [(0, 0.3), (2.2, 0.2), (2.6, 0.0), (3.0, 0.3), (3.9, 2.4), (4.2, 5.0), (4.3, 6.6), (4.22, 6.75), (4.1, 6.6), (3.9, 4.8), (3.4, 2.4), (2.0, 1.0), (0, 0.9)], china_plain(), seg=128, n=120), (x, y, TOP + 1.7), name="cup"); put(lathe("saucer", [(0, 0.5), (3.0, 0.5), (4.6, 0.7), (7.2, 1.7), (7.35, 1.72), (7.2, 1.45), (4.6, 0.3), (3.0, 0), (0, 0)], china(), seg=160, n=100), (x, y, TOP + 0.5), name="saucer"); put(tube("ear", smooth_path([(4.0, 0, 5.6), (5.7, 0, 5.9), (6.4, 0, 4.4), (5.5, 0, 2.7), (3.7, 0, 2.3)], 40), 0.42, china_plain(), 14, flat=1.5, up=(0, 1, 0)), matrix=at(x, y, TOP + 1.7, 60), name="ear"); t = plain("#a5612a", 0.05, name="milky tea"); put(lathe("tea", [(0, 5.5), (3.9, 5.5), (4.05, 5.62)], t, seg=96), (x, y, TOP + 1.7), name="tea")


# ====================================================================================================================
# the shell: walls, windows, doors
FLOOR, SILL = 0.0, 46.0
def cut_top():
    """The cut face of a wall: a flat ink colour, not a lit thing. Its value is worked back through the darkroom so it lands on the brand's night violet."""
    def make():
        g = G("cut"); e = g.node("ShaderNodeEmission", 0, Color=tuple(undevelop(NIGHT)), Strength=1.0); lp = g.node("ShaderNodeLightPath", 0); tr = g.node("ShaderNodeBsdfDiffuse", 0, Color=lin(NIGHT))
        mx = g.nt.nodes.new("ShaderNodeMixShader"); g.put(mx.inputs[0], lp); g.put(mx.inputs[1], tr); g.put(mx.inputs[2], e); return not_a_lamp(g.surface(X(g, mx.outputs[0])))
    return mat("cut", make)
def plaster():
    def make(): g = G("plaster"); return g.bsdf(Base_Color=lin("#f8f6f3"), Roughness=0.9, Specular_IOR_Level=0.1)
    return mat("plaster", make)

def indoors(x, y): return (-443 <= x <= 443 and -235 <= y <= 325) or (-193 <= x <= 193 and 325 <= y <= 478) or (-120 <= x <= 120 and -360 <= y <= -235)

def wall(x0, y0, x1, y1, z0=0.0, z1=None):
    z1 = CUT if z1 is None else z1; V = [(x0, y0, z0 - 14), (x1, y0, z0 - 14), (x1, y1, z0 - 14), (x0, y1, z0 - 14), (x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)]
    put(mesh_np("wall", V, [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], plaster(), smooth=False), name="wall"); s = 1.5; w = WHITE()
    if z1 >= CUT - 1: put(mesh_np("cut", V[4:], [(0, 1, 2, 3)], cut_top(), smooth=False), name="cut")
    else: put(mesh_np("sill", V[4:], [(0, 1, 2, 3)], plaster(), smooth=False), name="sill")
    for bx, inside in (((x0 - s, y0, x0, y1), (x0 - 4, (y0 + y1) / 2)), ((x1, y0, x1 + s, y1), (x1 + 4, (y0 + y1) / 2)), ((x0, y0 - s, x1, y0), ((x0 + x1) / 2, y0 - 4)), ((x0, y1, x1, y1 + s), ((x0 + x1) / 2, y1 + 4))):      # skirting board
        if indoors(*inside) and max(bx[2] - bx[0], bx[3] - bx[1]) > 13: block("skirting", *bx, 0, 9, w, 0.35, 2)

def casing(u, v, at_, across, mark=None):
    """White lining round a doorway. mark: the end that wears the bright strip he can steer by."""
    w = WHITE(); mg = plain(MARIGOLD, 0.6, name="strip")
    for k, (p, d) in enumerate(((u, 1), (v, -1))):
        a, b = sorted((p, p + d * (2.6 if mark == k else 1.5))); c0, c1 = at_ - 1.5, at_ + WALL + 1.5; m = mg if mark == k else w; (block("lining", a, c0, b, c1, 0, CUT - 0.4, m, 0.3, 2) if across == "y" else block("lining", c0, a, c1, b, 0, CUT - 0.4, m, 0.3, 2)); a, b = sorted((p, p - d * 6.0))
        for c0, c1 in ((at_ - 1.5, at_), (at_ + WALL, at_ + WALL + 1.5)): (block("casing", a, c0, b, c1, 0, CUT - 0.4, w, 0.3, 2) if across == "y" else block("casing", c0, a, c1, b, 0, CUT - 0.4, w, 0.3, 2))

def wall_line(a, b, at_, across, openings=()):
    """A straight wall from a to b (along x if across is 'y'), with gaps. An opening: (from, to, height of its bottom)."""
    cuts = sorted(openings); q = a
    def piece(u, v, z0=0.0, z1=None):
        if v - u < 0.01: return
        if across == "y": wall(u, at_, v, at_ + WALL, z0, z1)
        else: wall(at_, u, at_ + WALL, v, z0, z1)
    for u, v, sill in cuts:
        piece(q, u)
        if sill > 0: piece(u, v, 0, sill)
        q = v
    piece(q, b)

WHITE = lambda: plain("#fbfaf8", 0.35, name="white paint")
def window(u, v, at_, across, panes=2, outside=1, sill=SILL):
    """Frame, posts, glass and a deep inner sill in an opening of a wall. outside: which way is out (+1 or -1 across the wall)."""
    w = WHITE(); mid = at_ + WALL / 2 + outside * 1.5
    def bar(u0, v0, c0, c1, z0, z1):
        (block("frame", u0, c0, v0, c1, z0, z1, w, 0.4) if across == "y" else block("frame", c0, u0, c1, v0, z0, z1, w, 0.4))
    bar(u, v, mid - 3, mid + 3, sill, sill + 5); bar(u, u + 5, mid - 3, mid + 3, sill, CUT - 0.5); bar(v - 5, v, mid - 3, mid + 3, sill, CUT - 0.5)
    for k in range(1, panes): c = u + (v - u) * k / panes; bar(c - 2.6, c + 2.6, mid - 3, mid + 3, sill, CUT - 0.5)
    inner = -outside; a, b = sorted((mid + inner * 3, at_ + WALL / 2 + inner * (WALL / 2 + 5))); bar(u - 3, v + 3, a, b, sill - 1, sill + 2.2)
    glass = mat("pane", lambda: K.clear("pane", (0.97, 0.985, 0.985), 1.0, 0.02)); c0, c1 = u + 4, v - 4
    V = [(c0, mid, sill + 3), (c1, mid, sill + 3), (c1, mid, CUT - 0.6), (c0, mid, CUT - 0.6)]; V = V if across == "y" else [(b_, a_, c_) for a_, b_, c_ in V]
    ob = put(mesh_np("pane", V, [(0, 1, 2, 3)], glass, smooth=False), name="pane"); ob.visible_shadow = False

def door(hx, hy, angle, length=80.0, side=1):
    """A door leaf, hinged at hx, hy, standing at an angle."""
    def make():
        block("leaf", 0, -2, length, 2, 2.6, CUT - 3, WHITE(), 0.4); br = plain((0.75, 0.70, 0.60), 0.3, name="brass", Metallic=1.0)
        for s in (-1, 1): block("handle", length - 14, s * 5.4 - 0.8, length - 3, s * 5.4 + 0.8, 98, 100, br, 0.5); block("neck", length - 5, min(s * 2, s * 5.4), length - 3.6, max(s * 2, s * 5.4), 98.2, 99.8, br, 0.4)
    group(make, at(hx, hy, 0, angle))

WINDOWS = []
def shell():
    # the main body
    wall_line(-247, 337, -455, "x", [(120, 275, SILL), (-130, -72, SILL + 34)])                    # left: bedroom window, bathroom window
    wall_line(-247, 337, 443, "x", [(80, 285, 8), (-170, -70, SILL)])                               # right: the big window behind the sofa, the study
    wall_line(-443, -193, 325, "y", []); wall_line(193, 443, 325, "y", [])                          # top of the side rooms
    wall_line(-193, -118, 325, "y", []); wall_line(138, 193, 325, "y", [])                          # stubs between living room and kitchen
    wall_line(-443, -46, -247, "y", [(-440, -440, 0)]); wall_line(46, 443, -247, "y", [])           # bottom, open to the hall
    # inner walls
    wall_line(-235, 325, -205, "x", [(-168, -88, 0), (6, 90, 0)])                                   # living room | bathroom door, bedroom door
    wall_line(-235, 325, 193, "x", [(-140, -58, 0), (62, 282, 0)])                                  # living room | study door, wide opening
    wall_line(-443, -205, -32, "y", []); wall_line(205, 443, -32, "y", [])                          # bedroom | bathroom, sitting corner | study
    # kitchen
    wall_line(337, 490, -205, "x", []); wall_line(337, 490, 193, "x", []); wall_line(-193, 193, 478, "y", [(-70, 40, SILL + 48)])
    # hall
    wall_line(-372, -247, -132, "x", []); wall_line(-372, -247, 120, "x", []); wall_line(-120, 120, -372, "y", [(-40, 52, 0)])
    window(120, 275, -455, "x", 3, -1); window(-130, -72, -455, "x", 1, -1, SILL + 34); window(80, 285, 443, "x", 3, 1, 8); window(-170, -70, 443, "x", 2, 1); window(-70, 40, 478, "y", 2, 1, SILL + 48)
    door(-207, 9.5, 187, 80); door(-207, -166, 173, 76); door(207, -138, 7, 78); door(-37, -358, 38, 86)
    casing(6, 90, -205, "x", 0); casing(-168, -88, -205, "x"); casing(-140, -58, 193, "x"); casing(62, 282, 193, "x"); casing(-118, 138, 325, "y"); casing(-46, 46, -247, "y"); casing(-40, 52, -372, "y")


# ====================================================================================================================
# the light: the same sun as the kit's, only smaller so that a wall's shadow still has an edge, and a blue-white sky
def lights(sc):
    w = sc.world; nt = w.node_tree
    sun = lambda name, power, angle, col: (lambda L: (setattr(L.data, "energy", power), setattr(L.data, "angle", R(angle)), setattr(L.data, "color", col), setattr(L, "rotation_euler", (R(90 - K.KEY_EL), 0, R(K.KEY_AZ + 90)))))(put_light(name))
    def put_light(name): d = bpy.data.lights.new(name, "SUN"); o = bpy.data.objects.new(name, d); sc.collection.objects.link(o); return o
    sun("sun", 2.55, 3.0, (1.0, 0.93, 0.83)); sun("haze", 1.25, 20.0, (1.0, 0.95, 0.88))

KIT_SKY, KIT_MIRROR = K.sky, K.mirror_sky
def sky_only():
    """The kit's studio without its soft box: a wide glow round the sun, brighter on the left, blue-white above."""
    a = KIT_SKY(key=0.0, left=0.62, right=0.30, top=0.62, floor=0.30, halo=0.55); d = K.dirs(a.shape[1], a.shape[0]); t = np.clip(d[..., 2], 0, 1)[..., None]
    return (a * (np.array([1.0, 0.985, 0.96]) * (1 - t) + np.array([0.86, 0.95, 1.12]) * t)).astype(np.float32)

def scene():
    K.sky = lambda **k: sky_only(); K.mirror_sky = lambda a: a; sc = K.studio(); K.sky, K.mirror_sky = KIT_SKY, KIT_MIRROR      # the studio builds its world from these
    bpy.data.objects.remove(sc.objects["TABLE"]); MADE.clear(); cy = sc.cycles; cy.max_bounces = 6; cy.diffuse_bounces = 2; cy.glossy_bounces = 3; cy.transmission_bounces = 4; cy.transparent_max_bounces = 12; cy.filter_width = 1.5; cy.debug_use_compact_bvh = True; cy.debug_use_hair_bvh = flag("--hairbvh"); cy.debug_bvh_type = "STATIC_BVH"
    sc.world.cycles.sample_map_resolution = 256; lights(sc); cy.use_denoising = False; v = bpy.context.view_layer; v.cycles.denoising_store_passes = True; a = v.aovs.add(); a.name = "cloth"; a.type = "VALUE"; return sc

def aov(g, name="cloth", value=1.0): n = g.nt.nodes.new("ShaderNodeOutputAOV"); n.aov_name = name; g.put(n.inputs["Value"], value)


# ====================================================================================================================
# pictures: render to a many-layered EXR, read it back, develop
def read_exr(path):
    """A small reader for what Blender writes here: scan lines, ZIP or no compression, half or full floats. Returns {channel: H x W}."""
    b = open(path, "rb").read(); assert b[:4] == b"\x76\x2f\x31\x01"; p = 8; at_ = {}
    while b[p] != 0:
        e = b.index(0, p); name = b[p:e].decode(); p = e + 1; e = b.index(0, p); p = e + 1; n = struct.unpack_from("<i", b, p)[0]; p += 4; at_[name] = b[p:p + n]; p += n
    p += 1; c = at_["channels"]; q = 0; ch = []
    while c[q] != 0: e = c.index(0, q); ch.append((c[q:e].decode(), struct.unpack_from("<i", c, e + 1)[0])); q = e + 17
    x0, y0, x1, y1 = struct.unpack("<4i", at_["dataWindow"]); W, H = x1 - x0 + 1, y1 - y0 + 1; rows = {0: 1, 2: 1, 3: 16}[at_["compression"][0]]; size = {1: 2, 2: 4}; line = sum(size[t] for _, t in ch) * W
    out = {n: np.empty((H, W), np.float32) for n, _ in ch}; k = -(-H // rows); offs = struct.unpack_from(f"<{k}Q", b, p)
    for o in offs:
        y, n = struct.unpack_from("<ii", b, o); y -= y0; m = min(rows, H - y); d = b[o + 8:o + 8 + n]; want = m * line
        if n < want:
            a = np.frombuffer(zlib.decompress(d), np.uint8).astype(np.int64).copy(); a[1:] -= 128; a = (np.cumsum(a) & 255).astype(np.uint8); r = np.empty_like(a); h = (len(a) + 1) // 2; r[0::2] = a[:h]; r[1::2] = a[h:]; d = r.tobytes()
        a = np.frombuffer(d, np.uint8).reshape(m, line); q = 0
        for name, t in ch: s = size[t] * W; out[name][y:y + m] = np.frombuffer(a[:, q:q + s].tobytes(), np.float16 if t == 1 else np.float32).reshape(m, W); q += s
    return out

def peak():
    import resource
    return resource.getrusage(resource.RUSAGE_SELF).ru_maxrss // 1024

KEEP = set()                                                          # walls, floors, lawn: in every tile
def footprints():
    """The rectangle each thing covers in the plan."""
    seen, out = {}, []
    for o in MADE:
        d = o.data; k = d.name_full
        if k not in seen:
            n = len(d.vertices) if o.type == "MESH" else len(d.points); v = np.empty(n * 3, np.float32); (d.vertices.foreach_get("co", v) if o.type == "MESH" else d.position_data.foreach_get("vector", v)); v = v.reshape(-1, 3); lo, hi = (v.min(0), v.max(0)) if n else (np.zeros(3), np.zeros(3)); seen[k] = np.array([[(lo, hi)[i][0], (lo, hi)[j][1], (lo, hi)[l][2]] for i in (0, 1) for j in (0, 1) for l in (0, 1)])
        M = np.array(o.matrix_basis); c = seen[k] @ M[:3, :3].T + M[:3, 3]; out.append((o, *c[:, :2].min(0), *c[:, :2].max(0)))
    return out
def only_near(prints, x0, y0, x1, y1):
    """Leave out of a tile what can neither be seen in it nor throw a shadow or its colour into it: the light comes from the upper left."""
    n = 0
    for o, a, b, c, d in prints: far = c < x0 - 125 or a > x1 + 35 or d < y0 - 35 or b > y1 + 65; o.hide_render = bool(far and o.name not in KEEP); n += not o.hide_render
    return n

def shoot(shot, view=None):
    """Render a picture tile by tile, raw, each tile kept on disk with what the denoiser needs: a stopped run goes on where it was with --resume."""
    v_ = view or {}; sc = bpy.context.scene; s = SHOTS[shot]; box = v_.get("box") or (tuple(float(v) for v in arg("--box").split(",")) if arg("--box") else s["box"]); k = v_.get("scale") or float(arg("--scale", 1)); p = s["ppc"] * k; spp = v_.get("spp") or int(arg("--spp", s["spp"])); x0, y0, x1, y1 = box; W, H = int(round((x1 - x0) * p)), int(round((y1 - y0) * p))
    final = k == 1 and not arg("--box") and spp >= 64 and not arg("--only") and not view; tag = shot if final else f"{shot}-{v_.get('tag') or arg('--tag', 'quick')}"; cd = bpy.data.cameras.new("cam"); cam = bpy.data.objects.new("cam", cd); sc.collection.objects.link(cam); sc.camera = cam; cd.type = "ORTHO"; cd.sensor_fit = "HORIZONTAL"; cd.clip_start = 1; cd.clip_end = 1200
    r = sc.render; im = r.image_settings; im.media_type = "MULTI_LAYER_IMAGE"; im.file_format = "OPEN_EXR_MULTILAYER"; im.color_depth = "16"; im.exr_codec = "ZIP"; im.use_exr_interleave = True; r.film_transparent = False; r.resolution_percentage = 100; r.use_persistent_data = flag("--persistent")
    cy = sc.cycles; cy.samples = spp; cy.adaptive_threshold = float(arg("--noise", 0.02 if spp >= 64 else 0.06)); cy.adaptive_min_samples = 24 if spp >= 64 else 8; T = int(arg("--tile", 500)); tiles_ = []; t0 = time.time(); prints = footprints()
    for ty in range(0, H, T):
        for tx in range(0, W, T): tiles_.append((tx, ty, min(T, W - tx), min(T, H - ty)))
    (WORK / f"{tag}.json").write_text(json.dumps(dict(shot=shot, box=box, ppc=p, size=[W, H], spp=spp, seconds=0, tiles=tiles_)))
    if not flag("--resume"): [q.unlink() for q in WORK.glob(f"{tag}.[0-9][0-9][0-9].exr")]
    for n, (tx, ty, w, h) in enumerate(tiles_):
        f = WORK / f"{tag}.{n:03d}.exr"
        if f.exists() and flag("--resume"): continue
        r.resolution_x, r.resolution_y = w, h; cd.ortho_scale = w / p; cam.location = (x0 + (tx + w / 2) / p, y1 - (ty + h / 2) / p, 700); near = only_near(prints, x0 + tx / p, y1 - (ty + h) / p, x0 + (tx + w) / p, y1 - ty / p); t = time.time(); r.filepath = str(f) + ".part.exr"; bpy.ops.render.render(write_still=True); os.replace(r.filepath, f)
        if len(tiles_) > 1: print(f"  {tag} {n + 1}/{len(tiles_)}: {near} things, {time.time() - t:.0f} s, {peak()} MB", flush=True)
    sec = time.time() - t0; m = json.loads((WORK / f"{tag}.json").read_text()); m["seconds"] = round(sec, 1); (WORK / f"{tag}.json").write_text(json.dumps(m)); print(f"{tag}: {W}x{H}, {spp} samples, {sec:.0f} s, {peak()} MB at most", flush=True); return tag


# ====================================================================================================================
# the darkroom, the same for both pictures
EXPOSURE = 0.80
def tone(c): return K.neutral(np.maximum(c, 0) * EXPOSURE)
def undevelop(h):
    """The light that the darkroom turns into this colour."""
    want = s2l(h); x = want.copy() + 0.02
    for _ in range(200): x = np.maximum(x + (want - K.neutral(x[None])[0]) * 0.7, 0)
    return x / EXPOSURE

def cloth_light(C, mask, XX, YY):
    """How the open, flat top of the cloth is lit: its colour, and a slow drift over the table (nearer or further from walls and people), so both can be taken out."""
    x, y = (XX - TABLE[0]) / TR, (YY - TABLE[1]) / TR; flat = (mask > 0.999) & (np.hypot(x, y) < 0.90); Y = C @ np.array([0.35, 0.60, 0.05])
    if flat.sum() < 400: return None
    v = Y[flat]; h, e = np.histogram(v, 200, (0, np.percentile(v, 99.5) * 1.05)); h = ndimage.gaussian_filter1d(h.astype(float), 2); mode = e[int(np.argmax(h * (e[:-1] > np.median(v) * 0.7)))] + (e[1] - e[0]) / 2; near = flat & (np.abs(Y / mode - 1) < 0.10); A = lambda x, y: np.stack([np.ones_like(x), x, y, x * x, x * y, y * y], -1); xs, ys = x[near], y[near]; q = Y[near] / mode; k = np.zeros(6); k[0] = 1; ok = np.ones(len(q), bool)
    for w in (0.08, 0.045, 0.03): k = np.linalg.lstsq(A(xs[ok], ys[ok]), q[ok], rcond=None)[0]; ok = np.abs(q - A(xs, ys) @ k) < w
    c = np.array([np.median(C[near][ok][:, i] / (A(xs[ok], ys[ok]) @ k)) for i in range(3)]); return dict(colour=c.tolist(), drift=k.tolist())

def denoise(C, A, N, memory=1000):
    """Intel's Open Image Denoise, the one that comes with Blender, called directly: first the guides, then the picture. All arrays H x W x 3, float32."""
    import ctypes as c, glob
    lib = c.CDLL(glob.glob(str(Path(sys.prefix) / "lib/python3*/site-packages/bpy/lib/libOpenImageDenoise.so.2"))[0], mode=c.RTLD_GLOBAL); f = lambda name, res, *args: (setattr(getattr(lib, name), "restype", res), setattr(getattr(lib, name), "argtypes", args), getattr(lib, name))[-1]; P, S, Z = c.c_void_p, c.c_char_p, c.c_size_t
    new_dev, set_dev, commit_dev, error = f("oidnNewDevice", P, c.c_int), f("oidnSetDeviceInt", None, P, S, c.c_int), f("oidnCommitDevice", None, P), f("oidnGetDeviceError", c.c_int, P, c.POINTER(S)); new, image, flag_, num, commit, run, free = f("oidnNewFilter", P, P, S), f("oidnSetSharedFilterImage", None, P, S, P, c.c_int, Z, Z, Z, Z, Z), f("oidnSetFilterBool", None, P, S, c.c_bool), f("oidnSetFilterInt", None, P, S, c.c_int), f("oidnCommitFilter", None, P), f("oidnExecuteFilter", None, P), f("oidnReleaseFilter", None, P)
    d = new_dev(1); set_dev(d, b"numThreads", 2); commit_dev(d); H, W = C.shape[:2]
    def go(inputs, out, **flags):
        q = new(d, b"RT")
        for n, a in {**inputs, "output": out}.items(): image(q, n.encode(), a.ctypes.data, 3, W, H, 0, 0, 0)
        for n, v in flags.items(): flag_(q, n.encode(), v)
        num(q, b"maxMemoryMB", memory); num(q, b"quality", 6); commit(q); run(q); free(q); m = S(); e = error(d, c.byref(m))
        if e: raise RuntimeError(f"denoiser: {m.value}")
        return out
    C, A, N = (np.ascontiguousarray(a, np.float32) for a in (C, A, N)); A = go(dict(albedo=A), np.empty_like(A)); N = go(dict(normal=N), np.empty_like(N)); return go(dict(color=C, albedo=A, normal=N), np.empty_like(C), hdr=True, cleanAux=True)

def develop(tag):
    """Join the raw tiles, denoise the whole picture at once, tone it, write the PNG."""
    t = time.time(); m = json.loads((WORK / f"{tag}.json").read_text()); W, H = m["size"]; C, A, N = (np.zeros((H, W, 3), np.float32) for _ in range(3)); mask = np.zeros((H, W), np.float32); have = 0
    for n, (tx, ty, w, h) in enumerate(m["tiles"]):
        f = WORK / f"{tag}.{n:03d}.exr"
        if not f.exists(): continue
        z = read_exr(f); at_ = (slice(ty, ty + h), slice(tx, tx + w)); have += 1; get = lambda what, c: next(v for k_, v in z.items() if what in k_ and k_.endswith(c))
        for a, what, cs in ((C, "Combined", ".R .G .B"), (A, "Denoising Albedo", ".R .G .B"), (N, "Denoising Normal", ".X .Y .Z")):
            for i, c in enumerate(cs.split()): a[at_ + (i,)] = get(what, c)
        mask[at_] = np.clip(next((v for k_, v in z.items() if "cloth" in k_), 0), 0, 1)
    if have < len(m["tiles"]): print(f"  {tag}: {have} of {len(m['tiles'])} tiles so far")
    np.nan_to_num(C, copy=False); C = denoise(C, A, N); del A, N; x0, _, _, y1 = m["box"]; p = m["ppc"]; xs, ys = (x0 + (np.arange(W) + 0.5) / p).astype(np.float32), (y1 - (np.arange(H) + 0.5) / p).astype(np.float32); keep = WORK / "cloth-light.json"; L_ = json.loads(keep.read_text()) if m["shot"] != "table" and keep.exists() else None; L_ = L_ if isinstance(L_, dict) else None
    if L_ is None:                                         # the cloth's own light is read off its open, flat top; the big picture of the table sets it for both
        k = max(1, int(p / 4)); XX, YY = np.meshgrid(xs[::k], ys[::k]); L_ = cloth_light(C[::k, ::k].reshape(-1, 3).astype(np.float64), mask[::k, ::k].ravel(), XX.ravel(), YY.ravel()) or (json.loads(keep.read_text()) if keep.exists() else dict(colour=[1.07, 0.47, 0.016], drift=[1, 0, 0, 0, 0, 0]))
        if tag == "table": keep.write_text(json.dumps(L_))
    out = np.zeros((H, W, 3), np.uint8); k = L_["drift"]
    for a in range(0, H, 256):                             # in strips, to stay small
        s_ = slice(a, min(H, a + 256)); c = C[s_].astype(np.float64); mk = mask[s_][..., None].astype(np.float64); o = tone(c)
        if mk.max() > 0:                                   # the cloth: its own colour times how much light it gets
            x, y = np.meshgrid((xs - TABLE[0]) / TR, (ys[s_] - TABLE[1]) / TR); r = np.maximum(np.hypot(x, y), 1); x, y = x / r, y / r; q = c / (np.array(L_["colour"]) * (k[0] + k[1] * x + k[2] * y + k[3] * x * x + k[4] * x * y + k[5] * y * y)[..., None]); over = np.maximum(q[..., :1] - 1, 0); o = o * (1 - mk) + np.clip(s2l(MARIGOLD) * q + over * np.array([0, 0.16, 0.10]), 0, 1) * mk
        out[s_] = np.clip(np.round(l2s(o) * 255 + np.random.default_rng(a).uniform(-0.4, 0.4, (*o.shape[:2], 1))), 0, 255).astype(np.uint8)
    final = tag in SHOTS; path = (OUT if final else WORK) / f"{tag}.png"; Image.fromarray(out, "RGB").save(path, compress_level=4); print(f"wrote {path} ({W}x{H}), {time.time() - t:.0f} s", flush=True)
    if flag("--rough") and not final:                      # hand over a small one at the size the final will have, so a page built on it does not move later
        s_ = SHOTS[m["shot"]]; full = (round((s_["box"][2] - s_["box"][0]) * s_["ppc"]), round((s_["box"][3] - s_["box"][1]) * s_["ppc"])); Image.fromarray(out, "RGB").resize(full, Image.LANCZOS).save(OUT / f"{m['shot']}.png", compress_level=4); print("rough one handed over:", OUT / f"{m['shot']}.png", full, flush=True)
    if not final: lay_plate(path, m["box"], p)
    return path


# ====================================================================================================================
# soft things and small things for the rooms
def velvet(name, light, dark, sheen=0.6):
    def make(): g = G(name); o = g.obj(); n = g.noise(o, 0.05, 3, 0.6); f = g.noise(o, 2.5, 3, 0.6); return g.bsdf(Base_Color=g.mix(lin(dark), lin(light), (n * 0.8 + f * 0.3 - 0.05).clamp()), Roughness=0.75, Specular_IOR_Level=0.15, Sheen_Weight=sheen, Sheen_Roughness=0.35, Sheen_Tint=lin(light), Normal=g.bump(f, 0.25, 0.08))
    return mat(name, make)

def striped(name, a, b, period=3.0, duty=0.3, axis="x", soft_=0.06, third=None):
    """Woven cloth with stripes that follow the piece itself (its UV, in cm)."""
    def make():
        g = G(name); u, v, _ = g.xyz(g.uv()); t = u if axis == "x" else v; f = (t / period).fract(); s = f.to(duty - soft_, duty + soft_); c = g.mix(lin(b), lin(a), s)
        if third: f2 = (t / (period * 5)).fract(); c = g.mix(c, lin(third), 1.0 - f2.to(0.10, 0.13))
        n = g.noise(g.vec(u * 6, v * 6, 0.0), 1.0, 2); return g.bsdf(Base_Color=g.mix(c, (0.0, 0.0, 0.0), (n * 0.16).clamp()), Roughness=0.88, Specular_IOR_Level=0.12, Sheen_Weight=0.1, Normal=g.bump(n, 0.3, 0.05))
    return mat(name, make)

def cloth_sheet(name, w, h, step, start, cols, m, thick=0.3, levels=1, pins=None, smooth=1, **kw):
    """A piece of cloth, let go above some things. start(X, Y) gives where each point begins (x, y, z)."""
    X_, Y_, F = sheet_grid(w, h, step); P = start(X_, Y_); V = np.stack(P, -1).reshape(-1, 3); W_ = sim(name, V, F, cols, pins=None if pins is None else pins(X_, Y_).ravel(), **kw); W_ = smooth_points(W_, F, smooth, 0.4)
    uv = np.stack([X_ + w / 2, Y_ + h / 2], -1).reshape(-1, 2); ob = put(mesh_np(name, W_, F, m, uv=uv), name=name); return soft(ob, levels, thick, 1.0)

def box_arrays(x0, y0, x1, y1, z0, z1, r=3.0, n=5):
    me = slab("col", ring_round(x1 - x0, y1 - y0, r, n), z0, z1, None, min(r, (z1 - z0) / 2.2), 4); v, f = arrays(me); return v + np.array([(x0 + x1) / 2, (y0 + y1) / 2, 0]), f

def pillow_mesh(w, d, puff=1.0, seed=1, step=2.2, m=None, thick0=1.2, frames=26, name="pillow"):
    """A sewn bag blown up a little: seams pull in, corners stay sharp. Lies at the origin."""
    nx, ny = int(w / step) + 1, int(d / step) + 1; x, y = np.linspace(-w / 2, w / 2, nx), np.linspace(-d / 2, d / 2, ny); X_, Y_ = np.meshgrid(x, y, indexing="ij"); e = np.minimum(1 - np.abs(X_) / (w / 2), 1 - np.abs(Y_) / (d / 2)); q = np.random.default_rng(seed); bump_ = noise3(np.stack([X_, Y_, 0 * X_ + seed], -1), 0.05, seed, 2); Z = thick0 * np.sqrt(np.clip(e * 4, 0, 1)) * (1 + 0.3 * bump_)
    top = np.stack([X_, Y_, Z], -1).reshape(-1, 3); idx = np.arange(nx * ny).reshape(nx, ny); inner = np.zeros((nx, ny), bool); inner[1:-1, 1:-1] = True; bi = idx.copy(); k = nx * ny; bi[inner] = np.arange(k, k + inner.sum()); bot = np.stack([X_[inner], Y_[inner], -Z[inner]], -1); V = np.concatenate([top, bot]); f = grid_faces(nx, ny); flat = bi.ravel(); F = np.concatenate([f, flat[f][:, ::-1]])
    W_ = sim(name, V, F, frames=frames, quality=4, mass=0.25, tension=12, compression=12, shear=4, bending=0.12, pressure=2.6 * puff, gravity=0.0, air=2.0, shrink=-0.015); W_ = smooth_points(W_, F, 1, 0.3); uv = np.concatenate([np.stack([X_ + w / 2, Y_ + d / 2], -1).reshape(-1, 2), np.stack([X_[inner], Y_[inner]], -1)]); return mesh_np(name, W_, F, m, uv=uv)

def lay(me, x, y, z, turn=0.0, tip=(0, 0), dent=0.0, name="pillow"):
    ob = put(me, matrix=Matrix.Translation((x, y, z)) @ Matrix.Rotation(R(turn), 4, "Z") @ Matrix.Rotation(R(tip[0]), 4, "X") @ Matrix.Rotation(R(tip[1]), 4, "Y"), name=name); return soft(ob, 1)

COVERS = ["#5b2f8f", "#2a1140", "#c8a9f0", "#f4effa", "#8f6cc4", "#e9e2d6", "#3c5a6b", "#a9c0b4", "#d8cfe8", "#74455f", "#f8f5f0", "#6b7f9c", "#41306a", "#e7b24a", "#b7c4cf", "#4e6b52"]
def book(w, h, t, col, x, y, z, turn=0.0, standing=None):
    """standing: None lies flat (w x h, t thick); 'x' or 'y' stands on a shelf, its thickness along that axis (seen from above: covers with pages between)."""
    c = plain(col, 0.55); pg = plain("#f3eee2", 0.85, name="pages")
    if standing: a, b = (t, w) if standing == "x" else (w, t); block("book", x - a / 2, y - b / 2, x + a / 2, y + b / 2, z, z + h, c, 0.18, 2, turn); i, j = (0.32, 0.45) if standing == "x" else (0.45, 0.32); return block("pages", x - a / 2 + i, y - b / 2 + (j if standing == "x" else i), x + a / 2 - i, y + b / 2 - j, z + h - 1, z + h + 0.06, pg, 0.05, 1, turn)
    M = at(x, y, z, math.degrees(turn))
    def make(): block("cover", -w / 2, -h / 2, w / 2, h / 2, 0, t, c, 0.15, 2); block("pages", -w / 2 + 0.5, -h / 2 - 0.02 + 0.3, w / 2 + 0.03, h / 2 - 0.3, 0.3, t - 0.3, pg, 0.05, 1)
    group(make, M)

def books_row(x0, y0, x1, y1, z, along, seed=1, h=(17, 27), gaps=0.10):
    """A shelf of books seen from above, some leaning, some room left for other things."""
    q = np.random.default_rng(seed); a, b = (y0, y1) if along == "y" else (x0, x1); back = x0 if along == "y" else y1; deep = (x1 - x0) if along == "y" else (y1 - y0); s = a + 0.4
    while s < b - 2:
        if q.random() < gaps * 0.35: s += q.uniform(4, 10); continue
        t = float(np.clip(q.gamma(4, 0.62), 1.1, 5.2)); w = min(q.uniform(12.5, 21.5), deep - 1.0)
        if s + t > b: break
        c = COVERS[q.integers(len(COVERS))]; hh = q.uniform(*h); turn = q.normal(0, 0.012)
        if along == "y": book(w, hh, t, c, back + 1.0 + w / 2 + q.uniform(0, 1.2), s + t / 2, z, turn, "y")
        else: book(w, hh, t, c, s + t / 2, back - 1.0 - w / 2 - q.uniform(0, 1.2), z, turn, "x")
        s += t + q.uniform(0.03, 0.16)

def pile(x, y, z, items, seed=1, turn=0.0):
    q = np.random.default_rng(seed)
    for w, h, t, c in items: book(w, h, t, c, x + q.uniform(-0.8, 0.8), y + q.uniform(-0.8, 0.8), z, R(turn + q.uniform(-16, 16))); z += t + 0.03
    return z

def lamp(x, y, z, r=14.0, h=17.0, col="#f7f1fb", on=2.2, stand=True, r2=0.7):
    """A cloth shade from above: a bright ring and the bulb in it."""
    def make():
        g = G("shade"); e = g.node("ShaderNodeEmission", 0, Color=(1.0, 0.80, 0.50), Strength=0.32 * on); d = g.node("ShaderNodeBsdfDiffuse", 0, Color=lin(col)); a = g.nt.nodes.new("ShaderNodeAddShader"); g.put(a.inputs[0], e); g.put(a.inputs[1], d); return not_a_lamp(g.surface(X(g, a.outputs[0])))
    put(lathe("shade", [(r, 0), (r - 0.2, 0.1), (r * r2 - 0.2, h), (r * r2, h + 0.15), (r * r2 + 0.2, h), (r + 0.1, 0.1), (r, 0)], mat(f"shade {col} {on}", make), seg=96), (x, y, z), name="shade")
    def bulb(): g = G("bulb"); return not_a_lamp(g.surface(g.node("ShaderNodeEmission", 0, Color=(1.0, 0.72, 0.38), Strength=9.0 * on)))
    u, v = np.meshgrid(np.linspace(0, np.pi, 12), np.linspace(0, 2 * np.pi, 20, endpoint=False), indexing="ij"); put(surf("bulb", np.stack([2.6 * np.sin(u) * np.cos(v), 2.6 * np.sin(u) * np.sin(v), 3.4 * np.cos(u)], -1), mat(f"bulb {on}", bulb), wrap_v=True), (x, y, z + h * 0.5), name="bulb"); put(tube("spider", [(x - r * r2, y, z + h - 1.5), (x + r * r2, y, z + h - 1.5)], 0.2, brass(), 8), name="spider")
    if stand: put(lathe("stand", [(0, 0), (r * 0.5, 0), (r * 0.5, 1.0), (1.0, 2.0), (0.8, 6), (0.8, max(8, h))], brass(), seg=48), (x, y, z - max(8, h * 0.8)), name="stand")

def pot(x, y, z, r=12.0, h=20.0, m=None, soil=True):
    put(lathe("pot", [(0, 0), (r * 0.72, 0), (r * 0.76, 0.6), (r * 0.97, h - 3), (r * 1.06, h - 2.8), (r * 1.08, h - 0.4), (r * 1.02, h), (r * 0.95, h - 0.3), (r * 0.90, h - 3.0), (r * 0.88, h - 4)], m or terracotta(), seg=96), (x, y, z), name="pot")
    if soil:
        def make(): g = G("soil"); n = g.noise(g.obj(), 0.9, 5, 0.7); return g.bsdf(Base_Color=g.mix(lin("#2a1c14"), lin("#5a4331"), n), Roughness=0.95, Normal=g.bump(n, 1.0, 0.5))
        disc("soil", x, y, r * 0.93, z + h - 5, z + h - 2.6, mat("soil", make), 0.6, 48)

def monstera_leaf(L_=30.0, seed=1, m=None):
    """The split leaf everyone knows: a heart, cut into fingers from the edge."""
    q = np.random.default_rng(seed); V, F, A = [], [], []; n0 = 0; nw, nv, lobes = 12, 7, 6; edge = lambda t: np.interp(t, [0, 0.10, 0.25, 0.45, 0.65, 0.82, 0.93, 1.0], [0.42, 0.50, 0.54, 0.50, 0.41, 0.27, 0.14, 0.02]) * L_; v0 = np.linspace(0, 1, lobes + 1) ** 0.95
    for s in (-1, 1):
        for k in range(lobes):
            w, t = np.meshgrid(np.linspace(0, 1, nw), np.linspace(-1, 1, nv), indexing="ij"); a, b = v0[k], v0[k + 1]; c, h = (a + b) / 2, (b - a) / 2; cut_ = 1 - q.uniform(0.30, 0.55) * smoothstep(0.32, 0.8, w) if 0 < k < lobes - 1 else 1 - 0.25 * smoothstep(0.4, 0.9, w); vv = c + h * t * cut_; round_ = 1 - 0.13 * (np.abs(t) ** 2.5) * smoothstep(0.6, 1, w); lean = 0.24 * w * (1 - c) + 0.04; back = -0.30 * smoothstep(0.22, 0.0, c) * w ** 1.2
            x = (vv + lean * w * 0.55 + back) * L_; y = s * w * edge(np.clip(vv, 0, 1)) * round_; z = 0.12 * np.abs(y) - 0.10 * L_ * (w ** 2) * 0.5 - 0.16 * L_ * vv ** 2 + 0.01 * L_ * np.sin(vv * 40) * w; P = np.stack([x, y, z], -1).reshape(-1, 3); V.append(P); f = grid_faces(nw, nv) + n0; F.append(f if s > 0 else f[:, ::-1]); A.append(np.maximum(np.exp(-(w / 0.05) ** 2), 0.6 * np.exp(-(t / 0.16) ** 2)).ravel()); n0 += nw * nv
    return mesh_np("monstera", np.concatenate(V), np.concatenate(F), m or leafy("#24502a", "#5d9445", "#a9c884", 0.35), dict(vein=np.concatenate(A)))

def monstera(x, y, z=0.0, size=1.0, n=15, seed=2, potted=(17, 26), spread=1.0, m=None, room=None):
    q = np.random.default_rng(seed); r, h = potted; pot(x, y, z, r, h, m); ms = [monstera_leaf(30, i) for i in range(4)]; st = plain("#5d8a42", 0.5)
    for i in range(n):
        a = i * 137.5 + q.uniform(-14, 14); f = (i + 0.5) / n; reach = (12 + 32 * f ** 0.8) * size * spread; up = z + h + (78 - 42 * f) * size * q.uniform(0.85, 1.1); s = size * q.uniform(0.72, 1.12) * (0.75 + 0.35 * f); c, d = math.cos(R(a)), math.sin(R(a))
        if room:                                           # a leaf that would grow through a wall stays shorter
            far = min(((room[2] - x) / c if c > 1e-3 else (room[0] - x) / c if c < -1e-3 else 1e3), ((room[3] - y) / d if d > 1e-3 else (room[1] - y) / d if d < -1e-3 else 1e3)); f_ = min(1.0, far / (reach + 27 * s)); reach *= f_; s *= max(0.55, f_); up += 22 * (1 - f_) * size
        p = smooth_path([(x, y, z + h - 4), (x + c * reach * 0.35, y + d * reach * 0.35, z + h + (up - z - h) * 0.65), (x + c * reach, y + d * reach, up)], 24); put(tube("stem", p, np.linspace(0.75, 0.42, 24) * size, st, 10), name="stem")
        put(ms[i % 4], matrix=aim((x + c * reach, y + d * reach, up), a + q.uniform(-22, 22), q.uniform(-28, 2), q.uniform(-18, 18), s) @ Matrix.Translation((-2.5, 0, 0)), name="monstera")

def rosette(x, y, z, r=9.0, n=26, seed=1, m=None, width=0.38, up=(8, 65), droop=0.3, lift=0.0):
    """A small pot plant: leaves round and round."""
    q = np.random.default_rng(seed); ms = [leaf_mesh(1.0, width, 0.16, droop * q.uniform(0.6, 1.4), i, 14, 7, m) for i in range(3)]
    for i in range(n): f = (i + 0.5) / n; put(ms[i % 3], matrix=aim((x, y, z + lift * (1 - f)), i * 137.5 + q.uniform(-12, 12), up[1] + (up[0] - up[1]) * f ** 0.7 + q.uniform(-6, 6), q.uniform(-15, 15), r * (0.45 + 0.62 * f) * q.uniform(0.85, 1.12)), name="leaf")

def bush(x, y, z, r, n=260, seed=1, dark="#3f6b35", light="#86ad5a", leaf=4.2, squash=0.75, m=None, core="#2c4a28"):
    """A shrub: leaves over a soft ball."""
    q = np.random.default_rng(seed); ms = [leaf_mesh(leaf, leaf * 0.5, 0.15, 0.2, i, 7, 5, m or leafy(dark, light)) for i in range(3)]; u, v = np.meshgrid(np.linspace(0, np.pi / 2, 14), np.linspace(0, 2 * np.pi, 32, endpoint=False), indexing="ij"); D = np.stack([np.sin(u) * np.cos(v), np.sin(u) * np.sin(v), np.cos(u) * squash], -1); put(surf("core", D * (r * 0.86) * (1 + 0.16 * noise3(D, 1.2, seed, 2))[..., None], plain(core, 0.9), wrap_v=True), (x, y, z), name="core")
    cz = q.uniform(0.05, 1, n) ** 0.6; a = q.uniform(0, 2 * np.pi, n); w = np.sqrt(np.maximum(0, 1 - cz * cz)); d = np.stack([w * np.cos(a), w * np.sin(a), cz * squash], 1); d = d * (r * q.uniform(0.80, 1.02, n) * (1 + 0.16 * noise3(d, 1.2, seed, 2)))[:, None]
    for i in range(n): put(ms[i % 3], matrix=aim((x + d[i, 0], y + d[i, 1], z + d[i, 2]), math.degrees(a[i]) + q.uniform(-60, 60), q.uniform(-10, 45), q.uniform(-30, 30), q.uniform(0.7, 1.25)), name="leaf")

def pompom(r=2.6, seed=1, cols=("#ff9d0a", "#ffc83c")):
    """A marigold flower: ruffled petals packed in a ball."""
    u, v = np.meshgrid(np.linspace(0, np.pi * 0.62, 26), np.linspace(0, 2 * np.pi, 56, endpoint=False), indexing="ij"); D = np.stack([np.sin(u) * np.cos(v), np.sin(u) * np.sin(v), np.cos(u) * 0.72], -1); rings = 0.5 + 0.5 * np.cos(u * 17 + 0.6 * np.sin(9 * v + u * 9)); ruff = 0.5 + 0.5 * np.sin(v * np.round(6 + 14 * np.sin(u)).clip(5) + u * 23)
    def make(): g = G(f"marigold flower {cols[0]}"); s = g.attr("s"); return g.bsdf(Base_Color=g.mix(g.mix(lin(cols[0]), (0.45, 0.09, 0.0), (1.0 - s) * 0.55), lin(cols[1]), s.to(0.6, 1.0)), Roughness=0.7, Specular_IOR_Level=0.1, Sheen_Weight=0.15)
    return surf("pompom", D * (r * (0.80 + 0.13 * rings + 0.10 * ruff))[..., None], mat(f"pompom {cols}", make), wrap_v=True, attrs=dict(s=np.clip(0.55 * rings + 0.45 * ruff, 0, 1)))

def flower_pot(x, y, z, r=14.0, h=20.0, seed=1, kind="marigold", n=22, m=None):
    q = np.random.default_rng(seed); pot(x, y, z, r, h, m); rosette(x, y, z + h - 4, r * 1.25, 44, seed, leafy("#3c6a2e", "#7da44d"), 0.42, (12, 70), 0.25, 3.0); fl = [pompom(2.9, i) for i in range(3)] if kind == "marigold" else [daisy_mesh(i + 60) for i in range(3)]; st = plain("#5d8a42", 0.5)
    for i in range(n): a = i * 137.5 + q.uniform(-20, 20); f = math.sqrt((i + 0.4) / n); rr = r * 1.12 * f; zz = z + h + 9 + (1 - f * f) * 7 + q.uniform(-1.5, 1.5); fx, fy = x + rr * math.cos(R(a)), y + rr * math.sin(R(a)); put(fl[i % 3], matrix=Matrix.Translation((fx, fy, zz)) @ Matrix.Rotation(R(a), 4, "Z") @ Matrix.Rotation(R(34 * f + q.uniform(-10, 10)), 4, "Y") @ Matrix.Rotation(q.uniform(0, 6), 4, "Z") @ Matrix.Scale(q.uniform(0.8, 1.2), 4), name="flower")

def lavender(x0, y0, x1, y1, z, h=38.0, seed=1, per=0.055):
    """A row of lavender: grey-green tufts, violet heads."""
    q = np.random.default_rng(seed); n = max(2, int((x1 - x0) * (y1 - y0) / 420)); C = np.stack([q.uniform(x0 + 6, x1 - 6, n), q.uniform(y0 + 5, y1 - 5, n)], 1); m = int((x1 - x0) * (y1 - y0) * per * 6); i = q.integers(0, n, m); a = q.uniform(0, 6.28, m); el = np.arccos(q.uniform(0.35, 1.0, m)); L_ = h * q.uniform(0.7, 1.1, m); root = np.c_[C[i] + q.normal(0, 3.2, (m, 2)), np.full(m, z)]; d = np.stack([np.sin(el) * np.cos(a), np.sin(el) * np.sin(a), np.cos(el)], 1); t = np.linspace(0, 1, 7); P = root[:, None] + d[:, None] * (L_[:, None] * t[None])[..., None]; P[..., 2] -= 0.10 * L_[:, None] * (t[None] ** 2) * np.sin(el)[:, None]
    def make(): g = G("lavender"); s = g.node("ShaderNodeHairInfo", "Intercept"); r = g.attr("shade"); vi = g.mix(lin("#5d3f9c"), lin("#a98be0"), r); return g.bsdf(Base_Color=g.mix(g.mix(lin("#5f7a4c"), lin("#93a878"), r), vi, s.to(0.60, 0.70)), Roughness=0.8, Specular_IOR_Level=0.1)
    leafs = q.random(m) < 0.45; rad = np.where(leafs[:, None], np.linspace(0.34, 0.12, 7)[None], np.array([0.12, 0.12, 0.12, 0.16, 0.62, 0.72, 0.30])[None]); P[leafs] = root[leafs][:, None] + (P[leafs] - root[leafs][:, None]) * 0.62; strands("lavender", P, rad, mat("lavender", make), dict(shade=q.uniform(0, 1, m)))

def fringe(x0, y0, x1, y1, z, side, L_=5.0, col="#efe9f6", seed=1, step=0.8):
    """Knotted threads at the end of a rug. side: the way they point, 'x+', 'x-', 'y+' or 'y-'."""
    q = np.random.default_rng(seed); ax, sg = side[0], 1 if side[1] == "+" else -1; s = np.arange((y0 if ax == "x" else x0) + 0.4, (y1 if ax == "x" else x1), step); n = len(s); t = np.linspace(0, 1, 5); w = q.normal(0, 0.5, (n, 1)) * t[None] ** 1.5 + s[:, None]; e = (x1 if sg > 0 else x0) if ax == "x" else (y1 if sg > 0 else y0); o = e + sg * L_ * q.uniform(0.85, 1.1, (n, 1)) * t[None]; zz = np.full_like(w, z); P = np.stack([o, w, zz] if ax == "x" else [w, o, zz], -1); strands("fringe", P, 0.22, plain(col, 0.9))

def pair_of_shoes(x, y, turn, col, sole="#efe8dd", L_=28.0, gap=11.0, laces=True, askew=(0, 0), slip=False, inside="#2b2230", z=0.0):
    """Two shoes seen from above, toes along +y: upper, opening, laces."""
    up = plain(col, 0.5); so = plain(sole, 0.8); ins = plain(inside, 0.9)
    def shoe(s):
        u = np.linspace(0, 1, 60); w = np.interp(u, [0, 0.04, 0.15, 0.30, 0.45, 0.62, 0.78, 0.90, 0.97, 1.0], [1.2, 2.6, 3.5, 3.6, 3.4, 4.2, 4.9, 4.2, 2.6, 0.9]); w = ndimage.gaussian_filter1d(w, 1.2); cx = s * np.interp(u, [0, 0.4, 0.75, 1.0], [0.0, 0.25, -0.1, 0.55]); y_ = (u - 0.5) * L_; out = np.concatenate([np.stack([cx + w, y_], 1), np.stack([cx - w, y_], 1)[::-1]]); put(slab("sole", out, 0, 1.6, so, 0.5, 3), name="sole")
        h = np.interp(u, [0, 0.12, 0.35, 0.50, 0.62, 0.80, 0.93, 1.0], [6.4, 7.4, 6.4, 6.6, 6.0, 4.2, 3.2, 1.4] if not slip else [1.8, 1.9, 1.9, 1.9, 6.0, 5.0, 3.4, 1.4]); h = ndimage.gaussian_filter1d(h, 2.0); a = np.linspace(-1, 1, 33); o = np.interp(u, [0.03, 0.09, 0.30, 0.44, 0.52], [0, 0.62, 0.66, 0.46, 0.0], left=0, right=0) if not slip else np.interp(u, [0.0, 0.03, 0.50, 0.58], [0, 0.93, 0.93, 0.0], left=0, right=0); A = a[None]; prof = (1 - np.abs(A) ** 2.6) ** 0.5; Z = 1.5 + (h[:, None] - 1.5) * prof; hole = smoothstep(0.02, 0.10, o[:, None] - np.abs(A)); Z = Z * (1 - hole) + 2.0 * hole; P = np.stack([cx[:, None] + A * (w[:, None] - 0.15), np.repeat(y_[:, None], 33, 1), Z], -1); g = mat(f"shoe {col} {inside}", lambda: shoe_mat(col, inside)); put(surf("upper", P, g, attrs=dict(hole=np.broadcast_to(hole, A.shape[:0] + Z.shape))), name="upper")
        if laces and not slip:
            for k in range(4): uu = 0.55 + 0.055 * k; yy = (uu - 0.5) * L_; zz = float(np.interp(uu, u, h)) + 0.15; c_ = float(np.interp(uu, u, cx)); put(tube("lace", smooth_path([(c_ - 1.7, yy - 0.5, zz - 0.5), (c_, yy, zz + 0.15), (c_ + 1.7, yy + 0.5, zz - 0.5)], 12), 0.24, plain("#f4f0ea", 0.8), 8), name="lace")
    group(lambda: shoe(-1), at(x, y, z, turn) @ at(-gap / 2, 0, 0, askew[0])); group(lambda: shoe(1), at(x, y, z, turn) @ at(gap / 2, 0, 0, askew[1]))
def shoe_mat(col, inside): g = G(f"shoe {col}"); h = g.attr("hole"); n = g.noise(g.obj(), 0.5, 3); return g.bsdf(Base_Color=g.mix(g.mix(lin(col), (0, 0, 0), n * 0.35), lin(inside), h), Roughness=0.55, Specular_IOR_Level=0.35)

def basket(x, y, z, r=16.0, h=22.0, col=("#c9a06a", "#8a6536"), wide=1.12):
    def make(): g = G("wicker"); u, v, _ = g.xyz(g.uv()); a = (u * 190.0).sin(); b = (v * 40.0).sin(); h_ = (a * b) * 0.5 + 0.5; return g.bsdf(Base_Color=g.mix(lin(col[1]), lin(col[0]), h_), Roughness=0.75, Normal=g.bump(h_, 0.8, 0.25))
    p = np.array([(r * 0.85, 0), (r * 0.95, h * 0.3), (r * wide * 0.98, h * 0.8), (r * wide, h - 0.6), (r * wide - 0.4, h), (r * wide - 1.1, h - 0.5), (r * 0.95 - 1.2, h * 0.3), (r * 0.8, 1.0), (0, 1.0)]); p = smooth_path(p, 60); th = np.linspace(0, 2 * np.pi, 97); P = np.stack([p[:, :1] * np.cos(th), p[:, :1] * np.sin(th), np.repeat(p[:, 1:], 97, 1)], -1); uv = np.stack(np.meshgrid(np.linspace(0, 1, 60), np.linspace(0, 1, 97), indexing="ij")[::-1], -1); put(surf("basket", P, mat(f"wicker {col}", make), uv=uv), (x, y, z), name="basket")

def heap_of_cloth(x, y, z, r, cols, seed=1, h=9.0):
    """Washing in a basket: a few crumpled lumps."""
    q = np.random.default_rng(seed)
    for i, c in enumerate(cols):
        a = i / len(cols) * 6.28 + q.uniform(0, 1); d = r * 0.45 if len(cols) > 1 else 0; u, v = np.meshgrid(np.linspace(0, 1, 40), np.linspace(0, 2 * np.pi, 72, endpoint=False), indexing="ij"); X_, Y_ = u * np.cos(v), u * np.sin(v); P0 = np.stack([X_, Y_, 0 * X_ + 3 * i + seed], -1); f = noise3(P0, 1.0, seed + i, 3, 0.55); rr = r * 0.72 * (1 + 0.16 * noise3(P0 * 0.8, 0.9, seed + i + 9, 1)); Z = h * (1 - u ** 3) * (0.55 + 0.55 * np.abs(f) ** 0.7) + 0.6 * i; put(surf("washing", np.stack([X_ * rr, Y_ * rr, Z], -1), cotton(f"wash {c}", c, c), wrap_v=True), (x + d * math.cos(a), y + d * math.sin(a), z), name="washing")

def curtain(u0, u1, c, across, amp=3.6, waves=None, col="#f4eefb", z1=None, seed=1, thin=0.72):
    """A curtain drawn aside, cut by the same plane as the walls: from above, a line of soft waves."""
    n = 160; t = np.linspace(0, 1, n); q = np.random.default_rng(seed); k = waves or max(3, int(abs(u1 - u0) / 6.5)); w = np.sin(2 * np.pi * k * t + 0.9 * np.sin(2 * np.pi * t * 1.7 + seed)) * amp * (0.75 + 0.35 * np.sin(2 * np.pi * t * 2.3 + seed * 2)); u = u0 + (u1 - u0) * t; z = np.linspace(2.0, (z1 or CUT) - 1.0, 14); flare = 1.12 - 0.12 * z / z[-1]; U = np.repeat(u[:, None], 14, 1); W_ = c + w[:, None] * flare[None]; Z = np.repeat(z[None], n, 0); P = np.stack([U, W_, Z] if across == "y" else [W_, U, Z], -1)
    def make():
        g = G(f"curtain {col}"); d = g.node("ShaderNodeBsdfDiffuse", 0, Color=lin(col)); t_ = g.node("ShaderNodeBsdfTranslucent", 0, Color=lin(col)); mx = g.nt.nodes.new("ShaderNodeMixShader"); g.put(mx.inputs[0], 0.45); g.put(mx.inputs[1], d); g.put(mx.inputs[2], t_); tr = g.node("ShaderNodeBsdfTransparent", 0, Color=(1, 1, 1)); m2 = g.nt.nodes.new("ShaderNodeMixShader"); g.put(m2.inputs[0], thin); g.put(m2.inputs[1], tr); g.put(m2.inputs[2], X(g, mx.outputs[0])); return g.surface(X(g, m2.outputs[0]))
    ob = put(surf("curtain", P, mat(f"curtain {col} {thin}", make)), name="curtain"); md = ob.modifiers.new("thick", "SOLIDIFY"); md.thickness = 0.5

def radiator(u0, u1, c, across, deep=8.5, h=55.0):
    w = WHITE(); k = max(3, int((u1 - u0) / 4.6)); s = (u1 - u0) / k
    for i in range(k): a = u0 + s * i + 0.35; b = u0 + s * (i + 1) - 0.35; (block("fin", a, c, b, c + deep, 10, h, w, 0.9, 3) if across == "y" else block("fin", c, a, c + deep, b, 10, h, w, 0.9, 3))

def tiles(x0, y0, x1, y1, size, pick, z=0.0, gap=0.35, seed=1, rough=0.22, grout="#cfc7d6", bevel=0.18, offset=0.0):
    """Floor tiles, each a real tile. pick(i, j, random) gives its colour."""
    q = np.random.default_rng(seed); nx, ny = max(1, round((x1 - x0) / size)), max(1, round((y1 - y0) / size)); sx, sy = (x1 - x0) / nx, (y1 - y0) / ny; V, F, C = [], [], []
    for i in range(nx):
        for j in range(ny):
            a, b, c, d = x0 + i * sx + gap / 2, y0 + j * sy + gap / 2, x0 + (i + 1) * sx - gap / 2, y0 + (j + 1) * sy - gap / 2; n = len(V); t = q.uniform(-0.03, 0.03); e = bevel; V += [(a, b, z - 0.25), (c, b, z - 0.25), (c, d, z - 0.25), (a, d, z - 0.25), (a + e, b + e, z + t), (c - e, b + e, z + t), (c - e, d - e, z + t), (a + e, d - e, z + t)]; F += [(n + 4, n + 5, n + 6, n + 7), (n, n + 1, n + 5, n + 4), (n + 1, n + 2, n + 6, n + 5), (n + 2, n + 3, n + 7, n + 6), (n + 3, n, n + 4, n + 7)]; k = np.array(lin(pick(i, j, q))) * q.uniform(0.95, 1.03); C += [k] * 8
    put(mesh_np("tiles", V, F, tile_mat(rough), dict(col=np.clip(np.array(C), 0, 1)), smooth=False), name="tiles"); put(mesh_np("grout", [(x0, y0, z - 0.14), (x1, y0, z - 0.14), (x1, y1, z - 0.14), (x0, y1, z - 0.14)], [(0, 1, 2, 3)], plain(grout, 0.95), smooth=False), name="grout")
def tile_mat(rough=0.22):
    def make(): g = G("tile"); o = g.obj(); n = g.noise(o, 0.08, 3); return g.bsdf(Base_Color=g.mix(g.attr("col", "Color"), (1, 1, 1), n.to(0.4, 0.9) * 0.10), Roughness=n * 0.12 + rough, IOR=1.5, Specular_IOR_Level=0.45, Normal=g.bump(g.noise(o, 0.25, 2), 0.05, 0.08))
    return mat(f"tile {rough}", make)

def octagon_floor(x0, y0, x1, y1, s=11.0, z=0.0, a="#fbfafc", dot=VIOLET, grout="#cdbfe0", seed=1):
    """The old bathroom floor: white octagons with small dark squares between."""
    q = np.random.default_rng(seed); V, F4, C = [], [], []; k = 0.29 * s; g_ = 0.22; h = s / 2 - g_; c = k - 0.10; oct_ = [(h, -h + c), (h, h - c), (h - c, h), (-h + c, h), (-h, h - c), (-h, -h + c), (-h + c, -h), (h - c, -h)]; nx, ny = int((x1 - x0) / s) + 2, int((y1 - y0) / s) + 2
    def poly(cx, cy, pts, col, t):
        n = len(V); m = len(pts); pts = np.array(pts) + [cx, cy]; pts[:, 0] = np.clip(pts[:, 0], x0, x1); pts[:, 1] = np.clip(pts[:, 1], y0, y1); ce = pts.mean(0); inn = ce + (pts - ce) * (1 - 0.16 / max(0.5, np.abs(pts - ce).max())); V.extend([(*p, z - 0.22) for p in pts] + [(*p, z + t) for p in inn] + [(*ce, z + t)]); C.extend([np.array(lin(col)) * q.uniform(0.95, 1.02)] * (2 * m + 1)); F4.extend([(n + i, n + (i + 1) % m, n + m + (i + 1) % m, n + m + i) for i in range(m)]); F4.extend([(n + 2 * m, n + m + i, n + m + (i + 1) % m, n + m + (i + 1) % m) for i in range(m)])
    for i in range(nx):
        for j in range(ny):
            cx, cy = x0 + i * s, y0 + j * s
            if cx - h < x1 and cy - h < y1: poly(cx, cy, oct_, a, q.uniform(-0.02, 0.02))
            r = k * 1.0 - g_ * 0.9; dx, dy = cx + s / 2, cy + s / 2
            if dx + r < x1 and dy + r < y1: poly(dx, dy, [(r, 0), (0, r), (-r, 0), (0, -r)], dot, 0.0)
    bm = bmesh.new(); la = bm.verts.layers.float_color.new("col"); vs = [bm.verts.new(v) for v in V]
    for v, c_ in zip(vs, C): v[la] = (*np.clip(c_, 0, 1), 1)
    for f in F4:
        f = [f[0], f[1], f[2]] if f[2] == f[3] else list(f)
        try: bm.faces.new([vs[i] for i in f])
        except ValueError: pass
    me = bpy.data.meshes.new("octagons"); bm.to_mesh(me); bm.free(); me.materials.append(tile_mat(0.2)); put(me, name="octagons"); put(mesh_np("grout", [(x0, y0, z - 0.10), (x1, y0, z - 0.10), (x1, y1, z - 0.10), (x0, y1, z - 0.10)], [(0, 1, 2, 3)], plain(grout, 0.95), smooth=False), name="grout")

def printed_floor(x0, y0, x1, y1, size=21.0, z=0.0):
    """Cement tiles for the hall, printed with the brand's flower."""
    n = 256; im = Image.new("RGB", (n * 2, n * 2), "#f6f2fb"); d = ImageDraw.Draw(im); c = n
    for k in range(8):
        a = R(22.5 + 45 * k); t = np.linspace(0, np.pi, 24); pts = [(c + 0.86 * n * (0.16 + 0.66 * (0.5 - 0.5 * math.cos(q))) * math.cos(a) - 0.155 * n * 2 * 0.62 * math.sin(q) ** 0.8 * math.sin(a), c + 0.86 * n * (0.16 + 0.66 * (0.5 - 0.5 * math.cos(q))) * math.sin(a) + 0.155 * n * 2 * 0.62 * math.sin(q) ** 0.8 * math.cos(a)) for q in t] + [(c + 0.86 * n * (0.16 + 0.66 * (0.5 - 0.5 * math.cos(q))) * math.cos(a) + 0.155 * n * 2 * 0.62 * math.sin(q) ** 0.8 * math.sin(a), c + 0.86 * n * (0.16 + 0.66 * (0.5 - 0.5 * math.cos(q))) * math.sin(a) - 0.155 * n * 2 * 0.62 * math.sin(q) ** 0.8 * math.cos(a)) for q in t[::-1]]; d.polygon(pts, fill=VIOLET if k % 2 else "#8d6ac6")
    d.ellipse([c - 0.105 * n, c - 0.105 * n, c + 0.105 * n, c + 0.105 * n], fill=NIGHT)
    for sx in (0, 2 * n):
        for sy in (0, 2 * n): d.ellipse([sx - 0.36 * n, sy - 0.36 * n, sx + 0.36 * n, sy + 0.36 * n], fill="#c8a9f0"); d.ellipse([sx - 0.22 * n, sy - 0.22 * n, sx + 0.22 * n, sy + 0.22 * n], fill="#f6f2fb"); d.ellipse([sx - 0.11 * n, sy - 0.11 * n, sx + 0.11 * n, sy + 0.11 * n], fill=VIOLET)
    e = 5; d.rectangle([0, 0, 2 * n - 1, 2 * n - 1], outline="#d6cde2", width=e); a = np.asarray(im.resize((256, 256), Image.LANCZOS)).astype(np.float32) / 255
    def make(): g = G("printed tile"); o = g.obj(); wear = g.noise(o, 0.06, 4, 0.6); v = g.scale(o, (1 / size, 1 / size, 1), (-x0 / size, -y0 / size, 0)); c_ = g.image(a, v, extend="REPEAT"); return g.bsdf(Base_Color=g.mix(c_, lin("#efeaf4"), wear.to(0.45, 0.85) * 0.35), Roughness=wear * 0.2 + 0.32, Specular_IOR_Level=0.35)
    put(mesh_np("hall tiles", [(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)], [(0, 1, 2, 3)], mat("printed tile", make), smooth=False), name="hall tiles")


# ====================================================================================================================
# the rooms
def floors():
    boards(-193, -235, 193, 325, "y", 13.4, 3); boards(-443, -20, -205, 325, "y", 13.2, 5); boards(205, -20, 443, 325, "y", 13.2, 8); boards(205, -235, 443, -32, "x", 13.4, 9)
    for x0, y0, x1, y1 in ((-205, 6, -193, 90), (193, 62, 205, 282), (193, -140, 205, -58)): boards(x0, y0, x1, y1, "y", 12, 21, lengths=(300, 400))
    for x0, y0, x1, y1 in ((-118, 325, 138, 337), (-46, -247, 46, -235)): boards(x0, y0, x1, y1, "x", 12, 22, lengths=(300, 400))
    octagon_floor(-443, -235, -205, -32, 11.5); block("sill stone", -205, -168, -193, -88, -3, 0.3, plain("#e7e0ee", 0.3), 0.3); block("sill stone", -40, -372, 52, -360, -3, 1.5, plain("#d8d0de", 0.5), 0.6)
    chk = lambda i, j, q: "#fbfafc" if (i + j) % 2 else "#d9cdea"
    tiles(-193, 337, 193, 478, 19.3, chk, seed=4); printed_floor(-120, -360, 120, -247, 21.0)

def wood_top(name, x0, y0, x1, y1, z0, z1, axis="x", bevel=0.8, corner=1.2, light="#dcb98c", dark="#b18455"): return block(name, x0, y0, x1, y1, z0, z1, wood("oak", light, dark, axis), bevel, 3, corner=corner)

def terrazzo():
    def make():
        g = G("terrazzo"); o = g.obj(); w = g.shift(o, g.vec(g.noise(o, 0.8, 2) * 0.9, g.noise(g.shift(o, (9, 3, 1)), 0.8, 2) * 0.9)); d = g.voronoi(w, 0.52); id_ = g.voronoi(w, 0.52, "Color"); r, b, k = g.xyz(id_); chip = 1.0 - d.to(0.36, 0.44); chip = chip * k.to(0.34, 0.36); col = g.ramp(r, [(0.0, lin("#c8a9f0")), (0.34, lin("#5b2f8f")), (0.50, lin("#e9b557")), (0.62, lin("#b9b2c6")), (0.82, lin("#f0dcc6"))], "CONSTANT"); s = g.voronoi(o, 1.7); speck = (1.0 - s.to(0.14, 0.2)) * 0.6
        g.bsdf(Base_Color=g.mix(g.mix(lin("#f8f6f7"), lin("#bdb4cc"), speck), col, chip * 0.85), Roughness=0.24, IOR=1.5, Specular_IOR_Level=0.4); return for_the_eye(g, "#ebe6ee")
    return mat("terrazzo", make)

def basin(x0, y0, x1, y1, z, deep, m, r=4.0, drain=True):
    w, h = x1 - x0, y1 - y0; rows = []; cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    for ins, dz in ((-1.6, 0.35), (-1.3, 0.6), (-0.3, 0.6), (0.0, 0.2), (0.5, -2), (1.4, -deep * 0.8), (3.2, -deep * 0.97), (6.0, -deep), (min(w, h) / 2 - 0.3, -deep - 0.5)): p = ring_round(w - 2 * ins, h - 2 * ins, max(0.4, r - ins * 0.6), 8); rows.append(np.c_[p, np.full(len(p), z + dz)])
    put(surf("basin", np.stack(rows), m, wrap_v=True), (cx, cy, 0), name="basin")
    if drain: disc("drain", cx, cy, 2.6, z - deep - 0.2, z - deep + 0.4, plain((0.45, 0.45, 0.47), 0.35, name="dark steel", Metallic=1.0), 0.2, 40)

def tap(x, y, z, reach=19.0, turn=-90, m=None, h=24.0):
    m = m or brass()
    def make(): put(lathe("tap foot", [(0, 0), (2.6, 0), (2.6, 0.6), (1.5, 1.4), (1.3, 4), (0, 4)], m, seg=40), name="tap"); put(tube("tap", smooth_path([(0, 0, 2), (0, 0, h * 0.7), (reach * 0.25, 0, h), (reach * 0.8, 0, h * 0.95), (reach, 0, h * 0.72)], 50), 1.15, m, 18), name="tap"); put(tube("lever", [(0, 3.0, 5), (0, 8.0, 6.5)], [0.7, 0.55], m, 12), name="lever")
    group(make, at(x, y, z, turn))

def pan(x, y, z, r=13.0, h=5.0, handle=200, m=None, two=False, long=19.0):
    m = m or steel(); put(lathe("pan", [(0, 0), (r * 0.86, 0), (r * 0.95, 0.5), (r, h), (r + 0.25, h + 0.1), (r + 0.2, h + 0.35), (r - 0.15, h + 0.2), (r * 0.93, 0.9), (r * 0.85, 0.5), (0, 0.5)], m, seg=128, n=120), (x, y, z), name="pan"); a = R(handle); c, s = math.cos(a), math.sin(a); dk = plain("#2a2430", 0.45)
    if two: [put(tube("ear", smooth_path([(x + math.cos(b - 0.3) * r, y + math.sin(b - 0.3) * r, z + h - 1), (x + math.cos(b) * (r + 3.4), y + math.sin(b) * (r + 3.4), z + h - 0.6), (x + math.cos(b + 0.3) * r, y + math.sin(b + 0.3) * r, z + h - 1)], 24), 0.55, m, 12), name="ear") for b in (a, a + math.pi)]
    else: put(tube("handle", [(x + c * r * 0.98, y + s * r * 0.98, z + h - 1), (x + c * (r + 4), y + s * (r + 4), z + h + 0.8), (x + c * (r + long), y + s * (r + long), z + h + 2.0)], [0.7, 0.9, 1.15], dk, 16, flat=0.7), name="handle")

def kitchen():
    q = np.random.default_rng(8); w = WHITE(); T = terrazzo(); front = plain("#eee7f7", 0.45, name="cupboard")
    block("cupboards", -193, 420.5, 126, 478, 8, 86, front, 0.3, 2); sx0, sx1, sy0, sy1 = -46, 10, 429, 467           # worktop, with a hole for the sink
    for a, b, c, d in ((-193, 417.5, sx0, 478), (sx1, 417.5, 126, 478), (sx0 - 0.6, 417.5, sx1 + 0.6, sy0), (sx0 - 0.6, sy1, sx1 + 0.6, 478)): block("worktop", a, b, c, d, 86, 90, T, 0.25, 2)
    basin(sx0, sy0, sx1, sy1, 90, 17, steel(), 5); tap(-18, 472, 90, 21, -90, brass()); put(lathe("dish", K.PLATE_TOP + K.PLATE_EDGE, china_plain(), seg=128, n=120), matrix=Matrix.Translation((-31, 446, 74.5)) @ Matrix.Rotation(R(9), 4, "Y") @ Matrix.Scale(0.86, 4), name="dish"); tumbler(-7, 440, 3.4, 10, 74, 0)
    for x in np.arange(-170, 120, 46): put(tube("pull", [(x - 7, 418.9, 78), (x + 7, 418.9, 78)], 0.6, brass(), 10), name="pull")
    # hob, a pot of rice, a pan of peas
    def hob():
        g = G("hob"); o = g.obj(); x, y, _ = g.xyz(o); line = 0.0
        for cx, cy, r in ((-14.5, -11.5, 8.5), (14.5, -11.5, 10.5), (-14.5, 11.5, 10.5), (14.5, 11.5, 8.5)): d = (((x - cx) ** 2.0 + (y - cy) ** 2.0) ** 0.5 - r).abs(); line = (1.0 - d.to(0.18, 0.42)) + line
        return g.bsdf(Base_Color=g.mix((0.010, 0.008, 0.013), (0.42, 0.40, 0.46), line.clamp()), Roughness=0.06, Specular_IOR_Level=0.5)
    block("hob", 48, 424, 108, 474, 90, 90.7, mat("hob", hob), 0.2, 2, corner=1.6); pan(63.5, 461, 90.8, 11.8, 12, 35, steel(), two=True); pan(92.5, 437.5, 90.8, 12.6, 5.0, -62, plain("#3a3340", 0.35, name="iron", Metallic=0.6)); g = G("rice in a pot"); n = g.noise(g.scale(g.obj(), (1, 1, 1)), 1.7, 4, 0.7); g.bsdf(Base_Color=g.mix(lin("#d9d2c2"), lin("#fbf8f0"), n.to(0.3, 0.6)), Roughness=0.6, Normal=g.bump(n, 1.0, 0.4)); u, v = np.meshgrid(np.linspace(0, 1, 30), np.linspace(0, 2 * np.pi, 64, endpoint=False), indexing="ij"); X_, Y_ = u * np.cos(v), u * np.sin(v); put(surf("rice", np.stack([X_ * 11.4, Y_ * 11.4, 8.4 + 1.2 * noise3(np.stack([X_, Y_, 0 * X_], -1), 1.2, 3, 3)], -1), g.m, wrap_v=True), (63.5, 461, 90.8), name="rice"); put(tube("spoon", smooth_path([(57, 456, 100.4), (68, 466, 101.6), (80, 478, 105.5)], 30), np.linspace(0.55, 0.8, 30), wood("spoon", "#cf9f69", "#a37440", "x"), 12), name="spoon"); put(lathe("spoon bowl", [(0, 0), (2.2, 0.1), (2.9, 0.7)], wood("spoon", "#cf9f69", "#a37440", "x"), seg=32), (56, 455, 100.2), name="spoon")
    peas = K.pea_meshes(K.pea_material(), 5)
    for i in range(210): a, r = q.uniform(0, 6.28), 11.6 * math.sqrt(q.random()); put(peas[i % 5], (92.5 + r * math.cos(a), 437.5 + r * math.sin(a), 91.9 + q.uniform(0, 1.1)), tuple(q.uniform(0, 6, 3)), 0.62, name="pea")
    # kettle
    def kettle(): m = plain("#5b2f8f", 0.18, name="enamel", Coat_Weight=0.4); put(lathe("kettle", [(0, 0), (8.6, 0), (9.6, 1.5), (9.8, 6), (8.4, 11), (5.0, 14), (4.6, 14.4), (4.4, 14.3), (3.4, 15.0), (1.0, 15.4), (0.9, 16.4), (1.5, 17.4), (0, 18)], m, seg=128, n=160), name="kettle"); put(tube("spout", smooth_path([(7.5, 0, 7), (11.5, 0, 9), (14.0, 0, 13)], 30), np.linspace(2.0, 1.1, 30), m, 20), name="spout"); put(tube("grip", smooth_path([(-6, 0, 13), (-7.5, 0, 21), (0, 0, 25), (6.5, 0, 21), (5, 0, 13.5)], 50), 0.95, wood("grip", "#c9965f", "#8f6236", "x"), 16), name="grip")
    group(kettle, at(-70, 455, 90, 215))
    # chopping board
    wood_top("board", -139, 424, -95, 452, 90, 92.4, "x", 0.8, 3, "#d9ae78", "#a87842"); coins = K.carrot_coins(3); org = G("carrot skin"); org.bsdf(Base_Color=org.mix(lin("#e8781a"), lin("#c95d0e"), org.noise(org.scale(org.obj(), (3.0, 0.4, 0.4)), 1.0, 3).to(0.4, 0.7)), Roughness=0.45)
    for i in range(9): put(coins[i % 3], (-126.5 + i * 1.55, 445.5 + q.uniform(-0.6, 0.6), 93.4 + 0.10 * i), (R(q.uniform(-8, 8)), R(38), q.uniform(0, 6)), 1.75, name="coin")
    for cx, cy in ((-131, 441.5), (-129, 448), (-133.5, 446.5)): put(coins[1], (cx, cy, 92.8), (0, 0, q.uniform(0, 6)), 1.7, name="coin")
    put(tube("carrot", [(-110.6, 445.8, 94.2), (-104, 446.4, 94.1), (-99, 447, 93.6)], [1.8, 1.55, 1.2], org.m, 24), name="carrot"); skin_ = K.tomato_skin(); half = K.tomato_half(skin_, "tomK", 3, 3)
    for cx, cy, s in ((-117, 434, 2.9), (-109.5, 431.5, 2.9)): [put(me, (cx, cy, 92.4 + s * 0.95), (0, 0, q.uniform(0, 6)), s, name="tomato") for me in half]
    put(K.tomato_dome(skin_, "tomK2", 5), (-101.5, 435, 92.5), (0, 0, 0), 2.9, name="tomato"); green = leafy("#2f6b1c", "#5c9a32", gloss=0.36); st = plain("#7fa546", 0.4)
    for cx, cy, t in ((-134, 431, 0.4), (-129, 429, 2.0), (-136, 434.5, 4.0)): K.sprig(green, st, (cx, cy), t, 92.7, 3.4, int(cx) % 7)
    put(knife(steel(), 26), matrix=Matrix.Translation((-122.5, 427.5, 92.5)) @ Matrix.Rotation(R(-104), 4, "Z"), name="knife")
    # bread, fruit, jars, plates drying, oil
    wood_top("bread board", -188, 446, -152, 472, 90, 92, "x", 0.7, 6, "#c89a62", "#95693a"); crust = G("crust"); cn = crust.noise(crust.obj(), 0.35, 5, 0.65); crust.bsdf(Base_Color=crust.mix(lin("#8f5423"), lin("#dba45e"), cn.to(0.35, 0.65)), Roughness=0.75, Normal=crust.bump(cn, 0.8, 0.4)); u, v = np.meshgrid(np.linspace(0, np.pi, 40), np.linspace(0, 2 * np.pi, 64, endpoint=False), indexing="ij"); D = np.stack([np.sin(u) * np.cos(v), np.sin(u) * np.sin(v), np.cos(u)], -1); score = 0.10 * np.maximum(0, np.cos(D[..., 0] * 9)) ** 6 * (np.abs(D[..., 1]) < 0.6) * (D[..., 2] > 0); put(surf("loaf", D * np.array([13, 7.6, 7.2]) * (1 - score + 0.04 * noise3(D, 0.9, 3, 2))[..., None], crust.m, wrap_v=True), (-172, 459.5, 97), (0, 0, R(8)), name="loaf")
    for i, (jx, jy, r, h) in enumerate(((-148, 428, 5.4, 17), (-159, 427, 4.8, 14), (-168.5, 426.5, 4.2, 11.5))): put(lathe("jar", [(0, 0), (r, 0), (r + 0.1, 0.4), (r + 0.1, h), (0, h)], glass_mat(), seg=64), (jx, jy, 90), name="jar"); disc("filling", jx, jy, r - 0.35, 90.4, 90 + h * 0.7, plain(("#e8d7b4", "#b5652e", "#7c8f4a")[i], 0.9), 0.3, 48); disc("lid", jx, jy, r + 0.35, 90 + h, 92.2 + h, wood("lid", "#cfa06a", "#9b6d3d", "x"), 0.5, 64)
    for i in range(6): put(lathe("plate", K.PLATE_TOP + K.PLATE_EDGE, china(), seg=96, n=90), matrix=Matrix.Translation((22.5 + i * 3.6, 447, 104)) @ Matrix.Rotation(R(-82), 4, "Y") @ Matrix.Scale(0.88, 4), name="plate")
    block("rack", 16, 433, 45, 461, 90, 91.6, steel(), 0.6, 2, corner=2); [put(tube("wire", [(18 + i * 3.6, 434.5, 92), (18 + i * 3.6, 434.5, 101)], 0.25, steel(), 8), name="wire") for i in range(8)]
    for i, (cx, col) in enumerate(((-62, ("#2f6b25", "#79ab4a")), (-40, ("#476b3c", "#9dbb7e")), (12, ("#2f6b25", "#6fa544")), (34, ("#3b5f35", "#87a968")))): pot(cx, 484, SILL + 48 + 2.2, 5.6, 10, (terracotta(), china_plain())[i % 2]); rosette(cx, 484, SILL + 48 + 12, 7.6, 34, i + 4, leafy(*col), 0.5, (15, 78), 0.25, 3)
    # fridge with a basket on it, towel on the oven, a runner, the cat's bowls
    block("fridge", 128, 410, 191, 477, 1, 146, plain("#f6f3f9", 0.28, name="fridge"), 2.4, 4, corner=5); put(tube("fridge pull", [(134, 407.6, 70), (134, 407.6, 130)], 0.9, brass(), 12), name="pull"); basket(160, 446, 146, 17, 11); [apple(160 + dx, 446 + dy, 148.5 + dz, 3.9, c, i) for i, (dx, dy, dz, c) in enumerate(((-7, 3, 0, ("#b3261d", "#dca94a")), (1, 8, 0, ("#7f9f2e", "#c9c65a")), (7, 1, 0, ("#c0392b", "#e2b04e")), (-1, -6, 0, ("#b3261d", "#cf7c35")), (0, 1, 5, ("#8fae35", "#d6cf66"))))]
    tw = striped("tea towel", "#5b2f8f", "#faf8fc", 3.2, 0.28, "x"); X_, Y_ = np.meshgrid(np.linspace(-11, 11, 40), np.linspace(0, 1, 30), indexing="ij"); f = 0.5 * np.sin(X_ * 0.9) * (0.3 + 0.7 * Y_); put(surf("tea towel", np.stack([78 + X_ + 0.3 * f, 418.6 - 2.6 * np.sin(np.clip(Y_ * 3.0, 0, np.pi)) - 0.4 - f, 84 - 40 * np.maximum(0, Y_ - 0.25)], -1), tw, uv=np.stack([X_ + 11, Y_ * 40], -1)), name="tea towel")
    rug_woven(-70, 350, 74, 398, striped("runner", "#c8a9f0", "#f7f3fc", 6.0, 0.42, "x", third="#5b2f8f"), ends="x", seed=3)
    for cx, c in ((-172, "#c8a9f0"), (-153, "#f7f4fa")): put(lathe("cat bowl", [(0, 0.8), (4.6, 0.8), (5.4, 3.4), (5.8, 3.8), (6.1, 3.5), (6.9, 0), (0, 0)], plain(c, 0.2), seg=96, n=80), (cx, 350, 0), name="cat bowl"); disc("food", cx, 350, 4.8, 1.0, 2.2, plain("#6b4a33", 0.9) if c != "#f7f4fa" else plain((0.75, 0.86, 0.9), 0.03), 0.4, 48)

def rug_woven(x0, y0, x1, y1, m, ends="y", seed=1, z=0.0, thick=0.9, col="#efe9f6"):
    w, h = x1 - x0, y1 - y0; X_, Y_ = np.meshgrid(np.linspace(-w / 2, w / 2, max(8, int(w / 4))), np.linspace(-h / 2, h / 2, max(8, int(h / 4))), indexing="ij"); Z = thick + 0.25 * noise3(np.stack([X_, Y_, 0 * X_], -1), 0.03, seed, 2); e = np.minimum(np.minimum(X_ + w / 2, w / 2 - X_), np.minimum(Y_ + h / 2, h / 2 - Y_)); Z = np.where(e < 0.1, 0.05, Z); put(surf("rug", np.stack([X_, Y_, Z], -1), m, uv=np.stack([X_ + w / 2, Y_ + h / 2], -1)), ((x0 + x1) / 2, (y0 + y1) / 2, z), name="rug")
    if ends == "x": fringe(x0, y0, x1, y1, z + 0.5, "x-", 4.5, col, seed); fringe(x0, y0, x1, y1, z + 0.5, "x+", 4.5, col, seed + 1)
    elif ends == "y": fringe(x0, y0, x1, y1, z + 0.5, "y-", 4.5, col, seed); fringe(x0, y0, x1, y1, z + 0.5, "y+", 4.5, col, seed + 1)

def hall():
    # doormat with half a flower, shoes, letters, coats, stick, bench
    def coir():
        g = G("doormat"); o = g.obj(); x, y, _ = g.xyz(o); n = g.noise(o, 2.6, 4, 0.75); e = (x.abs() / 35.0).max(y.abs() / 22.0); rim = e.to(0.86, 0.88) * (1.0 - e.to(0.93, 0.95)); r = (x * x + y * y) ** 0.5; a = g.node("ShaderNodeMath", 0, dict(operation="ARCTAN2")); g.put(g.last.inputs[0], y); g.put(g.last.inputs[1], x); pet = ((a * 4.0).sin().abs() ** 0.6) * 15.0; fl = (1.0 - (r - pet).to(-0.5, 0.5)) * r.to(3.4, 4.2) * (pet - r + 30.0).to(0, 1); return g.bsdf(Base_Color=g.mix(g.mix(lin("#a5774a"), lin("#cda373"), n), lin("#43226b"), (rim + fl).clamp() * 0.92), Roughness=0.95, Specular_IOR_Level=0.05, Normal=g.bump(n, 1.0, 0.5))
    block("doormat", -28, -354, 42, -310, 0, 1.9, mat("doormat", coir), 0.5, 2, corner=1.2)
    pair_of_shoes(-103, -262, -90, "#6d4327", gap=12.5, askew=(4, -3)); pair_of_shoes(-101, -291, -90, "#e8ddf6", "#ffffff", L_=25.5, gap=11, askew=(-12, 7), inside="#8f6cc4"); wood_top("shoe rail", -119, -304, -87, -249, 0.0, 1.0, "y", 0.4)
    wood_top("coat rail", -119.5, -345, -117, -262, 138, 146, "y", 0.5)
    for i, (cy, c, dk, deep, half) in enumerate(((-333, "#5b2f8f", "#43206e", 17, 17), (-309, "#efe8dc", "#d7cdbd", 15, 15), (-287, "#3d4a63", "#2b364b", 16, 15))): coat(-118, cy, deep, half, c, dk, i + 3)
    wood_top("bench", 84, -352, 119, -266, 40, 44, "y", 0.8, 1.5); [block("leg", a, b, a + 3, b + 3, 0, 40, wood("oak", axis="z"), 0.4) for a in (86, 114) for b in (-349, -272)]; X_, Y_ = np.meshgrid(np.linspace(-1, 1, 30), np.linspace(-1, 1, 50), indexing="ij"); put(surf("bench pad", np.stack([X_ * 15.5, Y_ * 38, 44 + 3.6 * (1 - np.abs(X_) ** 5) ** 0.5 * (1 - np.abs(Y_) ** 14) ** 0.5 + 0.3 * np.cos(Y_ * 15)], -1), velvet("bench velvet", "#8f6cc4", "#5b2f8f")), (101.5, -309, 0), name="pad"); bag(102, -291, 47.4)
    # letters, pushed through the door this morning
    for x, y, t, w, h, c in ((-13, -288, 17, 22, 11, "#fdfcfb"), (21, -281, -24, 21, 14.5, "#ede4fa"), (3, -303, 48, 22, 11, "#fbf7ee"), (43, -297, -9, 23, 16, "#f6f3f0"), (-33, -306, -35, 16, 11.5, "#e6d8f8")): letter(x, y, t, w, h, c)
    # the stick he takes when he goes out, leaning in the corner
    st = wood("stick", "#8c5a34", "#5c371d", "y", 0.3); put(tube("stick", smooth_path([(72, -262, 0.8), (70.5, -254, 44), (69, -249.5, 84), (68.6, -249.0, 90), (71, -249.6, 94.5), (76, -251, 94), (78.5, -252, 90)], 90), np.r_[np.linspace(0.95, 1.15, 60), np.full(30, 1.3)], st, 16), name="stick"); disc("rubber", 72, -262, 1.5, 0, 3, plain("#2b2530", 0.8), 0.4, 32); put(lathe("umbrella stand", [(0, 1), (9, 1), (10.2, 40), (10.6, 40.4), (11, 40), (10.2, 0), (0, 0)], plain("#efe9f6", 0.35), seg=80), (52, -259, 0), name="stand"); um = plain(VIOLET, 0.6); put(tube("umbrella", [(52, -259, 2), (49, -256, 45), (47.5, -254.5, 68)], [1.2, 4.2, 2.0], um, 22), name="umbrella"); put(tube("crook", smooth_path([(47.5, -254.5, 68), (47, -254, 78), (44, -253, 82), (41, -253, 79)], 30), 1.0, wood("grip", "#c9965f", "#8f6236", "x"), 12), name="crook")

def coat(x, y, deep, half, col, dark, seed=1, m=None):
    """A coat on a hook, seen from above: shoulders, a gathered back, the lining at the neck."""
    q = np.random.default_rng(seed); z = np.linspace(0, 1, 30); th = np.linspace(-np.pi / 2, np.pi / 2, 90); Zc = 138 - 92 * z; swell = np.interp(z, [0, 0.05, 0.14, 0.4, 1.0], [0.16, 0.55, 0.86, 0.95, 1.08]); w = sum(q.uniform(0.5, 1) * np.sin(k * th + q.uniform(0, 6)) for k in (5, 8, 11, 15)) / 4; f = 1 + 0.20 * w[None] * np.interp(z, [0, 0.12, 0.4, 1], [0.1, 0.45, 0.9, 1.2])[:, None]; P = np.stack([x + deep * swell[:, None] * np.cos(th)[None] ** 0.75 * f, y + half * swell[:, None] * np.sin(th)[None] * (0.94 + 0.06 * f), np.repeat(Zc[:, None], 90, 1) - 3.0 * np.abs(np.sin(th))[None] ** 2], -1); c = cotton(f"coat {col}", col, dark, 0.08); soft(put(surf("coat", P, c), name="coat"), 1, 0.5)
    put(tube("sleeve", smooth_path([(x + deep * 0.45, y + half * 0.8, 130), (x + deep * 0.75, y + half * 1.02, 110), (x + deep * 0.85, y + half * 1.0, 70)], 30), np.linspace(5.2, 4.2, 30) * (1 + 0.08 * np.sin(np.arange(30) * 0.9)), c, 24), name="sleeve"); put(lathe("neck", [(3.0, 0), (3.6, 1.2), (4.6, 1.6), (5.4, 0.4), (5.8, -1.6)], c, seg=48), matrix=Matrix.Translation((x + 6, y, 138.5)) @ Matrix.Diagonal((1.0, 1.35, 1, 1)), name="collar"); put(tube("hook", [(x, y, 142), (x + 7, y, 142.5)], 0.7, brass(), 12), name="hook")

def letter(x, y, turn, w, h, col, z=2.0):
    def make(): p = plain(col, 0.75); block("letter", -w / 2, -h / 2, w / 2, h / 2, 0, 0.35, p, 0.08, 1); block("stamp", w / 2 - 3.6, h / 2 - 4.0, w / 2 - 1.2, h / 2 - 1.1, 0.35, 0.40, plain(VIOLET, 0.6), 0.02, 1); [block("line", -w * 0.14, -1.4 * k - 0.2, w * (0.22 - 0.05 * k), -1.4 * k + 0.12, 0.35, 0.38, plain("#6d6477", 0.7), 0.01, 1) for k in range(3)]
    group(make, at(x, y, z, turn))

def bag(x, y, z):
    c = cotton("bag", "#efe7da", "#d3c6b2", 0.1); u, v = np.meshgrid(np.linspace(0, 1, 24), np.linspace(0, 2 * np.pi, 72, endpoint=False), indexing="ij"); sq = lambda a, p: np.sign(a) * np.abs(a) ** p; w = np.interp(u, [0, 0.1, 0.6, 1.0], [0.9, 1.0, 0.86, 0.60]); P = np.stack([w * 7.5 * sq(np.cos(v), 0.6), 14.5 * (1 - 0.10 * u) * sq(np.sin(v), 0.6), 22 * u], -1); put(surf("bag", P, c, wrap_v=True), (x, y, z), name="bag"); [put(tube("strap", smooth_path([(x + s * 4.5, y - 7, z + 20), (x + s * 7.5, y - 4, z + 27), (x + s * 8, y + 4, z + 27), (x + s * 4.5, y + 7, z + 20)], 30), 0.6, plain(VIOLET, 0.6), 10), name="strap") for s in (-1, 1)]

def bedroom():
    W_ = WHITE(); sheet = cotton("bed linen", "#fdfcfe", "#ece6f4"); bx0, bx1, by0, by1 = -416, -264, 116, 320; block("bed frame", bx0 - 2, by0 - 3, bx1 + 2, by1 + 2, 12, 34, wood("bed", "#d6ae7e", "#a97c4c", "x"), 1.4, 3, corner=3); block("mattress", bx0, by0, bx1, by1 - 2, 30, 52, sheet, 5.5, 5, corner=9); hb = velvet("headboard", "#6a3ba3", "#45226f"); [block("headboard", x, 316, x + 51.6, 324.5, 10, 108, hb, 3.4, 5) for x in (bx0 - 2, bx0 + 50.4, bx0 + 102.8)]
    pw = cotton("pillow linen", "#ffffff", "#eee9f5"); pl = cotton("pillow lilac", "#d6c0f3", "#b69bdd"); a, b = pillow_mesh(68, 46, 1.0, 1, 2.6, pw, name="pillowA"), pillow_mesh(66, 45, 0.85, 4, 2.6, pw, name="pillowB"); c = pillow_mesh(42, 42, 1.1, 7, 2.4, pl, name="pillowC"); lay(a, -302, 292, 59, 1.5, (8, 0)); lay(c, -303, 270, 65, -4, (24, 0)); lay(b, -379, 287, 58, -13, (3, 3))
    # his side thrown back, the other side made: one duvet, half of it crumpled
    dv = striped("duvet", "#e2d3f7", "#fdfcff", 5.5, 0.34, "x"); col = [box_arrays(bx0, by0, bx1, by1 - 2, 28, 52.4, 9, 6)]; q0 = lambda X_, Y_: np.stack([X_, Y_, 0 * X_], -1)
    def made(X_, Y_): return -297 + X_, 188 + Y_, 53.6 + 0.8 * noise3(q0(X_, Y_), 0.05, 3, 2)
    cloth_sheet("duvet-made", 96, 168, 3.4, made, col, dv, 2.6, 2, frames=46, quality=5, mass=0.35, bending=0.6, tension=20, compression=20, shrink=-0.02, friction=12, distance=0.006)
    def thrown(X_, Y_): s = 0.52; n = noise3(q0(X_, Y_), 0.035, 12, 2); return -381 + X_ * s + 6 * n, 182 + Y_ * 0.66 + 9 * noise3(q0(X_, Y_), 0.03, 13, 2), 62 + 9.0 * np.abs(np.sin(X_ * 0.105 + 2.2 * n + Y_ * 0.03)) + 5 * n + 3 * np.sin(Y_ * 0.09 + 3 * n)
    cloth_sheet("duvet-thrown", 118, 150, 3.4, thrown, col, dv, 2.8, 2, frames=60, quality=6, mass=0.35, bending=0.9, tension=20, compression=20, friction=14, distance=0.008, self=True, self_distance=0.012)
    qu = knit("bed throw", "#7d4fb8", "#4b2580", 0.35, 0.5); th = lambda X_, Y_: (-303 + X_, 128 + Y_, 60.5 + 0.8 * noise3(q0(X_, Y_), 0.06, 5, 2)); X_, Y_, F = sheet_grid(98, 44, 3.2); mv = [box_arrays(-346, 104, -262, 260, 28, 56.6, 8, 5)]; V = np.stack(th(X_, Y_), -1).reshape(-1, 3); wv = sim("bedthrow", V, F, mv, frames=40, quality=5, mass=0.4, bending=0.5, friction=12, distance=0.006); soft(put(mesh_np("bed throw", smooth_points(wv, F, 1), F, qu, dict(rib=np.zeros(len(wv))), uv=np.stack([X_ / 2.6, Y_ / 2.1], -1).reshape(-1, 2)), name="bed throw"), 1, 1.0, 1.0)
    # bedside
    for x0, x1 in ((-256, -210), (-441, -421)): block("bedside", x0, 282, x1, 323, 6, 50, W_, 0.7, 3, corner=1.5); wood_top("bedside top", x0 - 0.7, 281, x1 + 0.7, 323.6, 50, 52, "x", 0.6)
    lamp(-228, 307, 62, 13.5, 16, "#f3e9ff", 2.6); pile(-247, 297, 52, [(14, 20, 2.6, "#5b2f8f"), (13, 19, 2.0, "#e9e2d6")], 3, 6); tumbler(-219, 288, 3.2, 9, 52, 0.5); disc("clock", -240, 315, 4.2, 52, 55, plain("#f4effa", 0.3), 0.8, 48)
    # slippers: one waits, the other is somewhere on the left
    sl = "#8f6cc4"
    one_slipper(-238, 212, 8, 1, sl); one_slipper(-229, 176, 37, -1, sl); rug_woven(-258, 108, -210, 262, striped("bedside rug", "#5b2f8f", "#f6f1fb", 9.0, 0.16, "y", third="#c8a9f0"), "y", 6)
    # chair with yesterday's clothes
    group(chair, at(-300, 58, 0, 28)); M = np.array(at(-300, 58, 0, 28)); colm = [box_arrays(-22, -20, 22, 20, 38, 45.5, 4, 4)]; back = [box_arrays(-25, -27.4, 25, -23.0, 40, 75.5, 1.5, 3)]; X_, Y_, F = sheet_grid(50, 62, 2.6); P = np.stack([X_ * 0.92 + 2, Y_ * 0.86 - 9, 79 + 1.5 * noise3(q0(X_, Y_), 0.08, 21, 2) + 0 * X_], -1).reshape(-1, 3); wv = sim("shirt", P, F, colm + back, frames=60, quality=6, mass=0.2, bending=0.08, friction=10, distance=0.005); shirt = striped("chair shirt", "#8fa7cf", "#f7f8fc", 2.6, 0.45, "x"); soft(put(mesh_np("shirt", smooth_points(wv, F, 1), F, shirt, uv=np.stack([X_ + 25, Y_ + 31], -1).reshape(-1, 2)), matrix=Matrix(M), name="shirt"), 1, 0.35)
    # an open wardrobe
    x0, y0, x1, y1 = -442.5, -19, -322, 40; wd = plain("#f3eef9", 0.45); [block("wardrobe", *p, 0, CUT - 2, wd, 0.3, 2) for p in ((x0, y0, x1, y0 + 2), (x0, y0, x0 + 2.2, y1), (x1 - 2.2, y0, x1, y1), (-383.4, y0, -381.4, y1))]; block("wardrobe floor", x0, y0, x1, y1, 0, 8, wd, 0.3, 2); put(tube("rail", [(x0, 12, CUT - 14), (x1, 12, CUT - 14)], 1.1, brass(), 14), name="rail"); clothes_on_rail(x0 + 5, x1 - 5, 12, CUT - 16, 7)
    [group(lambda: block("wardrobe door", 0, 0, 58, 2.2, 6, CUT - 2, wd, 0.4, 2), at(*p)) for p in ((x0 + 0.5, y1, 0, 62), )]; group(lambda: block("wardrobe door", -58, 0, 0, 2.2, 6, CUT - 2, wd, 0.4, 2), at(x1 - 0.5, y1, 0, -38))
    basket(-430, 76, 0, 11.5, 30); heap_of_cloth(-430, 76, 24, 11, ["#f6f2fb", "#cdb6ee", "#8f6cc4"], 3, 7)
    radiator(136, 262, -443, "x", 8); curtain(104, 134, -436, "x", 4.2, 5, "#efe5fb", seed=2); curtain(262, 296, -436, "x", 4.2, 5, "#efe5fb", seed=5)

def one_slipper(x, y, turn, s, col):
    u = np.linspace(0, 1, 60); w = ndimage.gaussian_filter1d(np.interp(u, [0, 0.05, 0.2, 0.45, 0.72, 0.92, 1], [1.6, 3.2, 4.0, 3.9, 5.0, 4.0, 1.2]), 1.5); cx = s * np.interp(u, [0, 0.5, 1], [0, 0.3, -0.3]); L_ = 27; Y_ = (u - 0.5) * L_; out = np.concatenate([np.stack([cx + w, Y_], 1), np.stack([cx - w, Y_], 1)[::-1]])
    def make():
        put(slab("sole", out, 0, 2.0, plain("#f1eaf9", 0.9), 0.8, 4), name="sole"); k = u > 0.50; a = np.linspace(-1, 1, 25)[None]; h = np.interp(u[k], [0.5, 0.6, 0.85, 1.0], [6.6, 6.0, 4.0, 2.0])[:, None]; P = np.stack([cx[k][:, None] + a * (w[k][:, None] + 0.25), np.repeat(Y_[k][:, None], 25, 1) - 0.9 * (1 - a ** 2) * (u[k][:, None] < 0.52), 1.0 + h * (1 - np.abs(a) ** 2.4) ** 0.55], -1); soft(put(surf("vamp", P, velvet(f"slipper {col}", col, "#5b2f8f")), name="vamp"), 0, 0.7)
    group(make, at(x, y, 1.0, turn))

def clothes_on_rail(x0, x1, y, z, seed=1):
    q = np.random.default_rng(seed); x = x0; cols = ["#f8f6fb", "#5b2f8f", "#d8c5f3", "#e9e2d6", "#2f2a45", "#c8a9f0", "#fbfafc", "#7d5bb3", "#a9b7cb", "#efe7da", "#43206e", "#dfe6ee"]
    while x < x1 - 3:
        t = q.uniform(2.6, 5.4); half = q.uniform(18, 22); n = 60; v = np.linspace(-1, 1, n); c = cols[q.integers(len(cols))]; w = 0.7 * np.sin(v * q.uniform(5, 9) + q.uniform(0, 6)) + 0.5 * np.sin(v * q.uniform(11, 17) + q.uniform(0, 6)); yy = y + v * half; zt = z - 2 - 9 * np.abs(v) ** 1.6; ring = []
        for zz in (0, 20, 60, 110): s = 1 + zz * 0.002; ring.append(np.concatenate([np.stack([x + t / 2 + w * s + t * 0.42 * (1 - np.abs(v) ** 6), y + (yy - y) * s, zt - zz], 1), np.stack([x + t / 2 + w * s - t * 0.42 * (1 - np.abs(v) ** 6), y + (yy - y) * s, zt - zz], 1)[::-1]]))
        ring.insert(0, np.concatenate([np.stack([x + t / 2 + w, yy, zt + 0.5], 1), np.stack([x + t / 2 + w, yy, zt + 0.5], 1)[::-1]])); put(surf("garment", np.stack(ring), cotton(f"rail {c}", c, c, 0.1), wrap_v=True), name="garment"); put(tube("hanger", [(x + t / 2, y, z + 2.5), (x + t / 2, y, z - 3)], 0.35, brass(), 8), name="hanger"); x += t + q.uniform(0.3, 1.6)


def bathroom():
    w = plain("#fdfcfd", 0.12, name="ceramic", Coat_Weight=0.3); st = steel()
    # shower: small lilac tiles on the floor, a clear screen, a stool to sit on
    x0, y0, x1, y1 = -443, -235, -346, -140; mos = lambda i, j, q: ("#5b2f8f", "#8f6cc4", "#c8a9f0", "#e6d8f8", "#f6f2fb")[int(np.clip(q.normal(2.6, 1.0), 0, 4))]; tiles(x0, y0, x1, y1, 4.9, mos, 0.6, 0.45, 12, 0.18, "#f1ecf6", 0.12); [block("kerb", *p, 0, 5, w, 1.2, 3) for p in ((x0, y1, x1 + 5, y1 + 5), (x1, y0, x1 + 5, y1 + 5))]; disc("drain", -394, -188, 4.6, 0.5, 1.4, st, 0.3, 48)
    gl = mat("screen", lambda: K.clear("screen", (0.90, 0.97, 0.96), 1.0, 0.02, floor=0.05))
    for p in ((x1 + 1.6, y0, x1 + 2.8, y1 + 4), (x0 + 48, y1 + 1.6, x1 + 2, y1 + 2.8)): o = block("screen", *p, 5, CUT - 3, gl, 0.2, 1); o.visible_shadow = False; block("rail", *p, CUT - 3, CUT - 1, st, 0.4, 2)
    put(tube("arm", [(-443, -188, 142), (-428, -188, 143), (-420, -188, 141)], 1.1, st, 14), name="arm"); put(lathe("head", [(0, 3), (2, 2.8), (10.5, 1.2), (10.8, 0.6), (10.4, 0), (0, 0)], st, seg=96), (-418, -188, 136), name="head"); block("shower stool", -384, -226, -352, -200, 40, 43.5, plain("#f4effa", 0.4), 1.4, 4, corner=5); [put(tube("leg", [(a, b, 0.6), (a, b, 40)], 1.2, st, 12), name="leg") for a in (-380, -356) for b in (-222, -204)]; put(tube("grab rail", smooth_path([(-443, -160, 86), (-437.5, -160, 86), (-437.5, -156, 86), (-437.5, -146, 86), (-437.5, -142.5, 86), (-443, -142.5, 86)], 50), 1.5, plain(MARIGOLD, 0.4, name="grab"), 14), name="grab")
    for i, c in enumerate(("#5b2f8f", "#f4effa", "#c8a9f0")): put(lathe("bottle", [(0, 0), (3.1, 0), (3.2, 14), (1.4, 17), (1.4, 19), (0, 19)], plain(c, 0.25), seg=48), (-437, -222 + 9 * i, 60), name="bottle")
    block("ledge", -443, -231, -431, -196, 57, 60, w, 0.6, 2)
    # toilet
    cx = -290; block("cistern", cx - 19, -234.5, cx + 19, -217, 36, 80, w, 2.5, 4, corner=3.5); disc("button", cx, -226, 2.5, 80, 80.8, st, 0.3, 40); th = np.linspace(0, 2 * np.pi, 96, endpoint=False); egg = lambda a, b, c: np.stack([a * np.cos(th) * (1 - 0.10 * np.sin(th)), c + b * np.sin(th)], 1); put(slab("pan", egg(17.5, 23, 0), 4, 40, w, 4, 5), (cx, -194, 0), name="pan"); put(slab("seat", egg(18.6, 24.2, 0), 40, 42.4, w, 1.1, 4), (cx, -194, 0), name="seat"); put(slab("lid", egg(18.0, 23.6, 0), 42.6, 45.0, w, 1.2, 4, crown=0.8, rings=5), (cx, -194, 0), name="lid"); put(lathe("roll", [(2.0, 0), (5.6, 0), (5.6, 10), (2.0, 10), (2.0, 0)], plain("#fbfafb", 0.9), seg=48), matrix=Matrix.Translation((cx + 33, -231, 66)) @ Matrix.Rotation(R(90), 4, "Y") @ Matrix.Translation((0, 0, -5)), name="roll")
    # basin under the mirror
    wood_top("vanity", -334, -83, -252, -32, 40, 80, "x", 0.5, 1.0, "#e0c096", "#b58a5a"); T = terrazzo(); block("vanity top", -336, -85, -250, -32, 80, 83.5, T, 0.8, 3, corner=2); prof = [(21, 0), (21.4, 6), (22.2, 11.4), (22.0, 12.4), (21.2, 12.6), (20.2, 11.6), (18, 5.5), (12, 2.4), (3, 1.6), (0, 1.5)]; put(lathe("bowl", prof, w, seg=140, n=120), matrix=Matrix.Translation((-292, -60, 83)) @ Matrix.Diagonal((1.05, 0.80, 1, 1)), name="bowl"); disc("waste", -292, -60, 2.4, 84.4, 85.4, brass(), 0.3, 40); tap(-292, -37.5, 83, 17, -90, brass(), 27)
    put(lathe("cup", [(0, 0.5), (3.2, 0.5), (3.6, 9.4), (3.9, 9.5), (3.7, 0), (0, 0)], plain("#c8a9f0", 0.25), seg=64), (-262, -44, 83.5), name="cup"); [put(tube("brush", [(-262 + a, -44 + b, 86), (-262 + a * 2.6, -44 + b * 2.6, 101)], [0.45, 0.6], plain(c, 0.4), 10), name="brush") for a, b, c in ((-1.4, 0.8, VIOLET), (1.3, 0.9, "#f2b13a"))]; block("soap", -327, -48, -318, -41.5, 85, 88, plain("#e7d6fa", 0.4), 1.3, 4, corner=2); block("dish", -329, -50, -316, -39.5, 83.5, 85, w, 0.6, 2, corner=3); block("mirror", -328, -34.6, -256, -32, 100, CUT - 2, plain((0.9, 0.9, 0.92), 0.03, name="mirror", Metallic=1.0), 0.3, 1)
    # washing machine and the washing
    block("washer", -442.5, -94, -381, -33, 0, 85, plain("#f7f5fa", 0.3, name="appliance"), 1.6, 4, corner=3); basket(-412, -62, 85, 18.5, 23, ("#d6b27c", "#94703f")); heap_of_cloth(-412, -62, 100, 17.5, ["#fbfafd", "#c8a9f0", "#5b2f8f", "#f3ecfb"], 9, 11)
    # towels on a rail, mat, scales, plant on the sill
    put(tube("towel rail", [(-209.5, -76, 96), (-209.5, -40, 96)], 1.0, brass(), 12), name="towel rail"); towel(-209.5, -58, 26, "#c8a9f0", "#a98ad6", 4); put(tube("towel rail", [(-209.5, -230, 96), (-209.5, -178, 96)], 1.0, brass(), 12), name="towel rail"); towel(-209.5, -214, 24, "#ffffff", "#e9e3f0", 6); towel(-209.5, -189, 20, "#7d4fb8", "#553089", 8)
    tufted(-338, -149, -270, -103, "#f4effa", "#d9ccee", 5); rosette(-440, -101, SILL + 34 + 4, 9.5, 40, 5, leafy("#2d6a34", "#79b257"), 0.42, (-10, 70), 0.5, 2)

def towel(x, y, w, col, dark, seed=1, z=97.0):
    v = np.linspace(-w / 2, w / 2, 44); t = np.linspace(-1, 1, 40); q = 0.7 * np.sin(v * 0.42 + seed) + 0.4 * np.sin(v * 0.9 + seed * 2); a = np.clip(np.abs(t) * 3.2, 0, 1) * np.pi / 2; X_ = np.sign(t) * (1.6 * np.sin(a)) * 1.0; Z = np.where(np.abs(t) < 0.3125, z + 1.2 * np.cos(a), z - 46 * (np.abs(t) - 0.3125)); P = np.stack([x - X_[:, None] * 1.6 - np.maximum(0, np.sign(t))[:, None] * 0 + (q[None] * np.clip(np.abs(t) * 2, 0.1, 1)[:, None]) * np.sign(t)[:, None] * -0.9, np.repeat((y + v)[None], 40, 0), np.repeat(Z[:, None], 44, 1)], -1)
    def make(): g = G(f"towel {col}"); n = g.noise(g.obj(), 3.2, 3, 0.7); return g.bsdf(Base_Color=g.mix(lin(dark), lin(col), n.to(0.25, 0.6)), Roughness=0.95, Specular_IOR_Level=0.05, Sheen_Weight=0.3, Normal=g.bump(n, 0.8, 0.25))
    soft(put(surf("towel", P, mat(f"towel {col}", make)), name="towel"), 1, 0.9)

def tufted(x0, y0, x1, y1, col, dark, seed=1, step=1.15, h=2.4, pattern=None, r=0.62, col2=VIOLET):
    """A thick woolly rug: tufts, with an optional drawn pattern (x, y in cm from its middle -> 0..1)."""
    q = np.random.default_rng(seed); X_, Y_ = np.meshgrid(np.arange(x0 + 1, x1 - 0.5, step), np.arange(y0 + 1, y1 - 0.5, step), indexing="ij"); x, y = X_.ravel() + q.uniform(-0.4, 0.4, X_.size), Y_.ravel() + q.uniform(-0.4, 0.4, X_.size); m = len(x); P0 = np.stack([x, y, 0 * x], -1); f = 0.9 * np.stack([noise3(P0, 0.05, seed, 2), noise3(P0, 0.05, seed + 1, 2)], 1) + q.normal(0, 0.3, (m, 2)); hh = h * q.uniform(0.8, 1.15, m); t = np.array([0, 0.55, 1.0]); P = np.stack([np.stack([x + f[:, 0] * k, y + f[:, 1] * k, 0.3 + hh * k], -1) for k in t], 1)
    pat = np.zeros(m) if pattern is None else pattern(x - (x0 + x1) / 2, y - (y0 + y1) / 2)
    def make(): g = G(f"tufts {col} {col2}"); s, p = g.attr("shade"), g.attr("pat"); return g.bsdf(Base_Color=g.mix(g.mix(lin(dark), lin(col), s), lin(col2), p * 0.92), Roughness=0.95, Specular_IOR_Level=0.08, Sheen_Weight=0.2)
    strands("tufts", P, np.array([0.8, 1.0, 0.75])[None] * r, mat(f"tufts {col} {dark} {col2}", make), dict(shade=np.clip(0.6 + 0.2 * noise3(P0, 0.04, seed + 3, 2) + q.normal(0, 0.16, m), 0, 1), pat=pat)); block("rug back", x0 + 0.5, y0 + 0.5, x1 - 0.5, y1 - 0.5, 0, 0.7, plain(dark, 0.95), 0.2, 1)

def sofa(x0, y0, x1, y1):
    """Facing left, its back to the window."""
    v = velvet("sofa", "#7a45b5", "#43206f", 0.8); leg = wood("oak", axis="z"); L_ = y1 - y0; [put(tube("leg", [(a, b, 0), (a, b, 12)], [1.6, 2.2], leg, 14), name="leg") for a in (x0 + 8, x1 - 8) for b in (y0 + 8, y1 - 8)]
    block("base", x0 + 2, y0 + 2, x1, y1 - 2, 11, 30, v, 3, 4, corner=5); arm = 17
    for a, b in ((y0, y0 + arm), (y1 - arm, y1)): put(surf("arm", puffed(x1 - x0 - 4, arm, 32, 7, 0.10), v, wrap_v=True), ((x0 + x1) / 2 - 1, (a + b) / 2, 26), name="arm")
    put(surf("back", puffed(19, L_ - 2, 46, 7, 0.10), v, wrap_v=True), (x1 - 9.5, (y0 + y1) / 2, 30), name="back"); n = 3; s = (L_ - 2 * arm - 1) / n
    for i in range(n): c = y0 + arm + 0.5 + s * (i + 0.5); put(surf("seat cushion", puffed(63, s - 0.8, 17, 5.5, 0.16, 11 + i), v, wrap_v=True), (x0 + 33, c, 29), name="seat"); put(surf("back cushion", puffed(20, s - 1.2, 40, 7.5, 0.20, 21 + i), v, wrap_v=True), matrix=Matrix.Translation((x1 - 26.0, c, 43)) @ Matrix.Rotation(R(9), 4, "Y"), name="back cushion")

def puffed(w, d, h, r=5.0, crown=0.12, seed=1, n=26):
    """A stuffed block: round edges, a middle that swells, seams that pull a little. Grid of points, bottom to top."""
    base = ring_round(w, d, r * 1.1, n); nr = normals2(base); rows = []; lv = np.r_[0, np.sin(np.linspace(0, np.pi / 2, 7)[1:])]
    for a in np.linspace(0, np.pi / 2, 7): rows.append((r * (1 - math.sin(a)), r * (1 - math.cos(a)), 0))
    for a in np.linspace(0, np.pi / 2, 8): rows.append((r * (1 - math.cos(a)), h - r * (1 - math.sin(a)), 0))
    c = base.mean(0); P = [];
    for ins, z, _ in rows: p = base - nr * ins; P.append(np.c_[p, np.full(len(p), z)])
    top = base - nr * r
    for f in (0.985, 0.95, 0.88, 0.78, 0.64, 0.48, 0.30, 0.12, 0.001): p = c + (top - c) * f; u, v = p[:, 0] / (w / 2), p[:, 1] / (d / 2); P.append(np.c_[p, h + crown * min(w, d) * 0.5 * (1 - np.abs(u) ** 2.4) * (1 - np.abs(v) ** 2.4)])
    P = np.stack(P); P[..., :2] *= (1 + 0.012 * np.sin(np.linspace(0, np.pi, len(P))))[:, None, None]; P[..., 2] += 0.5 * noise3(P * np.array([1, 1, 0.4]), 0.05, seed, 2) * (P[..., 2] > h * 0.5); return P[::-1]

def living():
    sofa(352, 72, 441, 292); mg = velvet("cushion marigold", "#ffbb33", "#e08f05", 0.3); q0 = lambda X_, Y_: np.stack([X_, Y_, 0 * X_], -1); a, b, c = pillow_mesh(44, 44, 1.2, 11, 2.4, mg, name="cushA"), pillow_mesh(46, 46, 1.1, 13, 2.4, velvet("cushion pale", "#f7f2fc", "#cfc0e4", 0.2), name="cushB"), pillow_mesh(40, 40, 1.2, 15, 2.4, striped("cushion stripe", "#5b2f8f", "#f7f2fc", 5.0, 0.3, "x"), name="cushC"); lay(a, 394, 252, 58, 12, (20, 24)); lay(b, 402, 224, 60, -9, (6, 38))
    # a throw over the lower arm, somebody was sitting here
    kn = knit("sofa throw", "#efe6fb", "#c3aee2", 0.3, 0.45); X_, Y_, F = sheet_grid(66, 104, 3.0); P = np.stack([386 + X_ + 0.10 * Y_, 96 + Y_ * 0.92, 74 + 3 * noise3(q0(X_, Y_), 0.05, 31, 2)], -1).reshape(-1, 3); cols = [box_arrays(354, 72, 438, 90, 20, 58, 7, 6), box_arrays(352, 88, 418, 250, 20, 48.5, 5, 5), box_arrays(416, 88, 440, 250, 20, 84, 7, 5)]; wv = sim("throw", P, F, cols, frames=60, quality=6, mass=0.35, bending=0.35, friction=12, distance=0.006); soft(put(mesh_np("throw", smooth_points(wv, F, 1), F, kn, dict(rib=np.zeros(len(wv))), uv=np.stack([X_ / 1.9, Y_ / 1.55], -1).reshape(-1, 2)), name="throw"), 1, 0.9, 1.0)
    # rug with a drawn line, coffee table, what is on it
    def loz(x, y): u, v = x / 30.0, y / 34.0; w = 0.10 * noise3(np.stack([x, y, 0 * x], -1), 0.05, 41, 2); d = np.abs(((u + v + w) % 1.0) - 0.5); e = np.abs(((u - v + w * 0.8) % 1.0) - 0.5); return (np.minimum(d, e) < 0.035).astype(float)
    tufted(222, 78, 352, 288, "#fbf9fd", "#d8cfe6", 7, 1.25, 2.6, loz, 0.70); disc("coffee table", 286, 182, 40, 33, 37, wood("coffee", "#d9b283", "#a97c4c", "y"), 1.3, 140); [put(tube("leg", [(286 + 30 * math.cos(a), 182 + 30 * math.sin(a), 0), (286 + 23 * math.cos(a), 182 + 23 * math.sin(a), 34)], [1.5, 2.3], wood("oak", axis="z"), 14), name="leg") for a in (0.6, 2.7, 4.8)]
    pile(272, 197, 37, [(23, 30, 1.0, "#5b2f8f"), (22, 29, 0.9, "#e9e2d6"), (21, 28, 0.8, "#c8a9f0")], 4, 22); put(lathe("dish", [(0, 0.6), (8, 0.6), (11.4, 2.4), (11.7, 2.5), (11.4, 2.0), (8, 0), (0, 0)], plain("#8f6cc4", 0.18), seg=128, n=80), (302, 168, 37), name="dish"); [apple(302 + a_, 168 + b_, 38, 3.4, c_, i + 3) for i, (a_, b_, c_) in enumerate(((-3.6, 1.6, ("#7f9f2e", "#c9c65a")), (3.4, 2.4, ("#b3261d", "#dca94a")), (0.4, -4.0, ("#8fae35", "#d6cf66"))))]; put(lathe("cup", [(0, 0.5), (3.0, 0.4), (4.2, 3), (4.4, 7.6), (4.2, 7.7), (4.0, 3.4), (0, 1.4)], china_plain(), seg=80, n=70), (276, 163, 37), name="cup"); put(lathe("coffee", [(0, 6.2), (4.2, 6.2)], plain("#4a2a18", 0.05), seg=64), (276, 163, 37), name="coffee"); block("remote", 296, 192, 300.4, 209, 37, 38.8, plain("#2a2430", 0.4), 0.6, 3, turn=-0.5, corner=1.5)
    # bookcase along the top, lamp, armchair with the knitting, television
    wd = wood("shelf", "#dcb98c", "#b18455", "x"); [block("bookcase", *p, 0, 122, wd, 0.3, 2) for p in ((212, 322.5, 340, 325), (212, 296, 214.2, 325), (337.8, 296, 340, 325), (274.8, 296, 276.8, 325))]; block("shelf", 212, 296, 340, 325, 92, 94.4, wd, 0.3, 2); books_row(214.5, 297, 250, 322, 94.4, "x", 11); pile(262, 309, 94.4, [(17, 24, 3.4, "#74455f"), (16, 23, 2.4, "#f4effa"), (15, 21, 3.0, "#5b2f8f")], 5, 85); books_row(277, 297, 318, 322, 94.4, "x", 12); pot(328.5, 308, 94.4, 6.4, 11, china_plain()); rosette(328.5, 308, 104, 11, 40, 9, leafy("#2b6a38", "#7fb865"), 0.36, (-20, 72), 0.6, 2)
    lamp(392, 309, 128, 21, 20, "#f6eefd", 2.4, stand=False); put(lathe("lamp foot", [(0, 0), (14, 0), (14, 1.6), (1.4, 2.6), (1.1, 6), (1.1, 140), (0, 140)], brass(), seg=80), (392, 309, 0), name="lamp foot")
    armchair(262, 30, 20); tv()

def armchair(x, y, turn):
    """Pale, round, with a basket of wool beside it: she knits him his cardigans."""
    def boucle(): g = G("boucle"); n = g.voronoi(g.obj(), 0.95, "Distance", "SMOOTH_F1"); f = g.noise(g.obj(), 2.0, 3); return g.bsdf(Base_Color=g.mix(lin("#fbf8f6"), lin("#d5cbdd"), n.to(0.15, 0.75)), Roughness=0.95, Specular_IOR_Level=0.05, Sheen_Weight=0.3, Normal=g.bump(n * -1.0 + f * 0.3, 0.9, 0.5))
    b = mat("boucle", boucle)
    def make():
        a = np.linspace(R(-38), R(218), 60); r = 34.0; path = np.stack([r * np.cos(a), -2 - r * np.sin(a) * 0.98, 47 + 13 * np.sin(np.clip(a, 0, np.pi)) ** 1.5], 1); put(tube("back", path, 9.5 + 1.0 * np.sin(np.clip(a, 0, np.pi)), b, 32, flat=1.75), name="back"); put(surf("base", puffed(62, 62, 26, 12, 0.03, 3), b, wrap_v=True), (0, 0, 9), name="base"); put(surf("seat", puffed(50, 54, 14, 6, 0.20, 5), b, wrap_v=True), (0, 5, 33), name="seat"); [put(tube("leg", [(s * 22, t * 22, 0), (s * 21, t * 21, 11)], [1.4, 2.1], wood("oak", axis="z"), 12), name="leg") for s in (-1, 1) for t in (-1, 1)]
        # the knitting: a lilac square on its needles
        kn = knit("knitting", "#cdb3f3", "#8f6cc4", 0.3, 0.3); X_, Y_ = np.meshgrid(np.linspace(-1, 1, 40), np.linspace(-1, 1, 44), indexing="ij"); P0 = np.stack([X_, Y_, 0 * X_], -1); Z = 48.8 + 1.4 * noise3(P0, 0.9, 4, 2) + 1.2 * (1 - X_ ** 2) * (1 - Y_ ** 2) - 2.5 * smoothstep(0.7, 1.0, -Y_) * 0; soft(put(surf("knitting", np.stack([X_ * 13 + 2 * Y_, Y_ * 15 + 3, Z], -1), kn, attrs=dict(rib=0 * X_), uv=np.stack([X_ * 13 / 1.3, Y_ * 15 / 1.05], -1)), name="knitting"), 1, 0.7); [put(tube("needle", [(-17, 18.5 + i * 1.2, 50.6 + i), (19 - i * 2, 17.0 + 6 * i, 51.0 + i)], 0.42, brass(), 10), name="needle") for i in (0, 1)]
    group(make, at(x, y, 0, turn)); basket(218, 82, 0, 13.5, 17); [yarn(218 + a, 82 + c, 17 + d, r, k, i) for i, (a, c, d, r, k) in enumerate(((-5, 3, 1, 6.4, "#c8a9f0"), (6, 4, 0, 5.6, "#5b2f8f"), (1, -6.5, 1.5, 6.0, "#f4effa")))]; t = np.linspace(0, 1, 120); put(tube("yarn", np.stack([224 + 30 * t + 3 * np.sin(t * 11), 78 - 36 * t + 4 * np.sin(t * 8), np.interp(t, [0, 0.12, 0.7, 0.86, 1], [21, 0.5, 0.5, 42, 50])], 1), 0.32, plain("#c8a9f0", 0.9), 8), name="yarn")

def yarn(x, y, z, r, col, seed=1):
    q = np.random.default_rng(seed); n = 46; k = 40; t = np.linspace(0, 2 * np.pi, k); ax = q.normal(size=(n, 3)); ax /= np.linalg.norm(ax, axis=1, keepdims=True); u = np.cross(ax, [0.3, 0.5, 0.81]); u /= np.linalg.norm(u, axis=1, keepdims=True); v = np.cross(ax, u); off = q.uniform(-0.55, 0.55, n); rr = np.sqrt(1 - off ** 2); P = (ax * off[:, None])[:, None] + rr[:, None, None] * (np.cos(t)[None, :, None] * u[:, None] + np.sin(t)[None, :, None] * v[:, None]); strands("yarn", np.array([x, y, z]) + P * r * q.uniform(0.94, 1.03, (n, 1, 1)), 0.62, plain(col, 0.95)); u_, v_ = np.meshgrid(np.linspace(0, np.pi, 16), np.linspace(0, 2 * np.pi, 24, endpoint=False), indexing="ij"); put(surf("core", 0.93 * r * np.stack([np.sin(u_) * np.cos(v_), np.sin(u_) * np.sin(v_), np.cos(u_)], -1), plain(col, 0.95), wrap_v=True), (x, y, z), name="core")

def tv():
    wood_top("tv bench", 306, -19, 436, 18, 14, 48, "x", 0.8, 1.5); block("tv", 316, -14, 426, -10.5, 52, 118, plain("#17131c", 0.2), 0.5, 2); block("tv foot", 356, -18, 386, 0, 48, 49.4, plain("#17131c", 0.4), 0.4, 2); block("box", 322, 2, 344, 14, 48, 52.5, plain("#2a2430", 0.35), 0.6, 2); pot(424, 6, 48, 6.0, 10, china_plain()); rosette(424, 6, 57, 10.5, 30, 14, leafy("#33683a", "#8dbb6b"), 0.3, (0, 74), 0.5, 2); pile(404, 7, 48, [(15, 21, 2.6, "#c8a9f0"), (14, 20, 2.0, "#41306a")], 8, 90)

def study():
    # the piano
    blk = plain("#241033", 0.10, name="piano black", Coat_Weight=0.6, Coat_Roughness=0.03); x0, x1 = 246, 396; block("piano body", x0, -234.5, x1, -197, 0, 120, blk, 1.2, 4); block("piano lid", x0 - 1, -234.5, x1 + 1, -196, 120, 122.5, blk, 0.8, 3); block("key bed", x0 + 1, -198, x1 - 1, -172, 62, 70, blk, 1.0, 3); [block("cheek", a, -198, a + 5.5, -172, 70, 77, blk, 1.0, 3) for a in (x0 + 1, x1 - 6.5)]; block("fall", x0 + 6.5, -198, x1 - 6.5, -194, 70, 84, blk, 0.8, 3); block("felt", x0 + 6.5, -194.2, x1 - 6.5, -193.2, 70, 73.4, plain("#8f2f5b", 0.9), 0.2, 1)
    iv, eb = plain("#fdfbf5", 0.16, name="ivory"), plain("#0e0a12", 0.25, name="ebony"); n = 52; w = (x1 - x0 - 13) / n
    for i in range(n): a = x0 + 6.5 + i * w; block("white key", a + 0.07, -193, a + w - 0.07, -178.2, 70, 72.6, iv, 0.18, 2)
    for i in range(n - 1):
        if (i + 5) % 7 in (0, 1, 3, 4, 5): a = x0 + 6.5 + (i + 1) * w; block("black key", a - 0.62, -193, a + 0.62, -183.5, 72.4, 73.9, eb, 0.3, 2)
    X_, Y_ = np.meshgrid(np.linspace(-1, 1, 40), np.linspace(-1, 1, 24), indexing="ij"); put(surf("music", np.stack([321 + X_ * 23, -207 + Y_ * 15, 123.0 + 2.2 * (1 - np.abs(X_)) ** 3 * 0 + 1.6 * np.exp(-((np.abs(X_) - 0.25) / 0.35) ** 2)], -1), mat("music", music_page), uv=np.stack([(X_ + 1) / 2, (Y_ + 1) / 2], -1)), name="music"); lamp(262, -214, 131, 9.5, 9, "#f3e9ff", 2.0); put(lathe("metronome", [(0, 0), (5, 0), (2.6, 17), (0, 17)], wood("metro", "#a8683a", "#6d3f1e", "z"), seg=4), (379, -214, 122.5), (0, 0, R(45)), name="metronome")
    put(surf("stool", puffed(56, 33, 9, 4, 0.16, 9), velvet("piano stool", "#8f6cc4", "#5b2f8f"), wrap_v=True), (321, -146, 43), name="stool"); [put(tube("leg", [(321 + a, -146 + b, 0), (321 + a, -146 + b, 44)], [1.3, 2.0], blk, 14), name="leg") for a in (-23, 23) for b in (-12, 12)]
    # the desk by the window
    wood_top("desk", 380, -143, 442, -36, 71, 74.4, "y", 0.8, 1.5); [put(tube("leg", [(a, b, 0), (a, b, 71)], [1.6, 2.2], wood("oak", axis="z"), 14), name="leg") for a in (384, 438) for b in (-139, -40)]; laptop(416, -92, -90); lamp(429, -50, 88, 10.5, 12, "#f3e9ff", 1.6); pile(424, -126, 74.4, [(17, 24, 3.0, "#5b2f8f"), (16, 22, 2.2, "#f4effa"), (15, 21, 2.6, "#a9c0b4")], 6, 4); block("notebook", 385, -128, 400, -107, 74.4, 75.4, plain("#c8a9f0", 0.7), 0.3, 2, turn=0.14); put(tube("pen", [(388, -103, 74.9), (399, -99, 74.9)], 0.42, plain(NIGHT, 0.3), 10), name="pen"); put(lathe("mug", [(0, 0.6), (3.4, 0.5), (4.1, 0.9), (4.2, 8.6), (4.0, 8.8), (3.8, 1.6), (0, 1.4)], plain("#f4effa", 0.2), seg=72), (394, -62, 74.4), name="mug"); put(lathe("tea", [(0, 7.2), (3.8, 7.2)], plain("#8a4a1f", 0.05), seg=64), (394, -62, 74.4), name="tea")
    group(chair, at(362, -92, 0, -96)); tufted(246, -128, 342, -68, "#e7dbf8", "#bda6dd", 13, 1.2, 2.2, lambda x, y: (np.abs(np.hypot(x / 1.25, y) - 22) < 1.6).astype(float), 0.68, "#ffffff")
    # guitar on its stand, plant, pictures waiting to be hung
    guitar(238, -51, -93); radiator(-166, -76, 434.6, "x", 8); curtain(-196, -172, 430, "x", 3.6, 5, "#efe5fb", seed=8); curtain(-66, -40, 430, "x", 3.6, 5, "#efe5fb", seed=9); monstera(417, -207, 0, 0.72, 12, 6, (13, 20), 1.0, glaze_lilac(), (208, -232, 440, -40))
def glaze_lilac(): return mat("glaze lilac", lambda: K.glaze("glaze lilac", lin("#b99be6"), 0.16))

def music_page():
    n = 512; im = Image.new("L", (n * 3 // 2, n), 255); d = ImageDraw.Draw(im); q = np.random.default_rng(2)
    for side in (0, 1):
        x0, x1 = 28 + side * 384, 356 + side * 384
        for k in range(6):
            y = 46 + k * 76; [d.line((x0, y + 7 * j, x1, y + 7 * j), fill=120, width=2) for j in range(5)]; x = x0 + 26
            while x < x1 - 14: yy = y + 3.5 * q.integers(-1, 9); d.ellipse((x - 5, yy - 4, x + 5, yy + 4), fill=20); d.line((x + 4, yy, x + 4, yy - 26), fill=20, width=2); x += q.integers(15, 34)
    a = 1 - np.asarray(im).astype(np.float32) / 255; g = G("music"); t = g.image(a, g.uv(), data=True); return g.bsdf(Base_Color=g.mix(lin("#fcfaf4"), lin("#2c2433"), t), Roughness=0.8)

def laptop(x, y, turn):
    def make(): al = plain((0.72, 0.71, 0.75), 0.3, name="alu", Metallic=1.0); block("base", -16, -11, 16, 11, 0, 1.5, al, 0.5, 3, corner=1.6); kb = plain("#2b2632", 0.5); [block("key", -13.6 + i * 2.1, 7.2 - j * 2.15 - 1.8, -13.6 + i * 2.1 + 1.8, 7.2 - j * 2.15, 1.45, 1.72, kb, 0.15, 1) for i in range(13) for j in range(5)]; block("pad", -5, -10, 5, -4.6, 1.45, 1.56, plain((0.62, 0.61, 0.66), 0.4, Metallic=0.8), 0.1, 1); block("lid", -16, 10.4, 16, 11.6, 1.6, 22, al, 0.3, 2); 
    group(make, at(x, y, 74.4, turn))

def guitar(x, y, turn):
    top = wood("spruce", "#e2b872", "#b5803f", "y", 0.2, 3.2, 0.05); dark = wood("rosewood", "#6b3d25", "#3f2013", "y", 0.25); t = np.linspace(-np.pi / 2, 3 * np.pi / 2, 200, endpoint=False)
    s = np.sin(t); yy = 24 * s; w = np.interp(s, [-1, -0.92, -0.6, -0.15, 0.22, 0.62, 0.92, 1], [0, 9.5, 18.6, 18.0, 12.4, 14.0, 7.6, 0]); w = np.where(np.cos(t) >= 0, w, -w); w = ndimage.gaussian_filter1d(w, 3, mode="wrap"); out = np.stack([w, yy], 1)
    def make(): put(slab("body", out, 0, 9.5, top, 0.5, 3), (0, 0, 14), name="body"); disc("hole", 0, 7, 4.9, 23.4, 23.66, plain("#1a0f0b", 0.8), 0.05, 64); put(lathe("rose", [(5.0, 0), (5.7, 0.06), (5.8, 0)], dark, seg=64), (0, 7, 23.6), name="rose"); block("bridge", -8, -11.4, 8, -8.6, 23.5, 24.6, dark, 0.4, 2); block("neck", -2.7, 12, 2.7, 62, 22.8, 25.2, dark, 0.5, 2); block("head", -3.8, 62, 3.8, 78, 22, 24.2, dark, 0.7, 3); [put(tube("string", [(-1.9 + 0.76 * i, -10, 25.0), (-1.7 + 0.68 * i, 66, 25.6)], 0.07, brass(), 6), name="string") for i in range(6)]; [disc("peg", sx * 5.0, 65 + 4 * i, 0.9, 22.6, 24, brass(), 0.3, 20) for sx in (-1, 1) for i in range(3)]
    group(make, at(x, y, 0, turn))

def middle():
    """The rest of the big room: his books along the left wall, the sideboard, the plant, the cat in the sun."""
    wd = wood("shelf", "#dcb98c", "#b18455", "y"); y0, y1 = 118, 312
    [block("bookcase", *p, 0, 112, wd, 0.3, 2) for p in ((-193, y0, -190.5, y1), (-193, y0, -162, y0 + 2.2), (-193, y1 - 2.2, -162, y1), (-193, 182, -162, 184), (-193, 247, -162, 249))]; block("shelf", -193, y0, -162, y1, 84, 86.4, wd, 0.3, 2); books_row(-190.4, 120.4, -163.5, 181.6, 86.4, "y", 31, (17, 25)); books_row(-190.4, 184.4, -163.5, 222, 86.4, "y", 32, (17, 25)); pile(-177, 236, 86.4, [(18, 25, 3.0, "#5b2f8f"), (17, 23, 2.6, "#e9e2d6"), (16, 22, 3.4, "#a9c0b4"), (14, 20, 2.0, "#c8a9f0")], 9, 4); books_row(-190.4, 249.5, -163.5, 290, 86.4, "y", 33, (17, 25)); put(lathe("vase", [(0, 0), (4, 0), (6.4, 5), (6.0, 11), (3.0, 16), (2.6, 18), (3.2, 19), (2.6, 18.6), (2.2, 16), (0, 14)], glaze_lilac(), seg=96, n=90), (-177, 301, 86.4), name="vase"); st = plain("#7f8f5a", 0.7); q = np.random.default_rng(6)
    for i in range(9): a, el = q.uniform(-105, 40), q.uniform(35, 78); d = np.array([math.cos(R(a)) * math.cos(R(el)), math.sin(R(a)) * math.cos(R(el)), math.sin(R(el))]); p = np.array([-177, 301, 104]) + d * 26; put(tube("twig", smooth_path([(-177, 301, 102), tuple(np.array([-177, 301, 102]) + d * 13 + [0, 0, 2]), tuple(p)], 14), 0.22, st, 7), name="twig"); [put(leaf_mesh(4.6, 2.8, seed=k, nu=8, nv=5, m=leafy("#7d9a78", "#b4c9a6", "#dfe8d6", 0.6), name="gum leaf"), matrix=aim(tuple(np.array([-177, 301, 102]) + d * (9 + 2.8 * k) + [0, 0, 1.0]), a + (70 if k % 2 else -70), q.uniform(-10, 40), 0, 1.0), name="leaf") for k in range(6)]
    # sideboard on the right: radio, photographs, keys, a clay lamp
    wood_top("sideboard", 157, -47, 192.5, 55, 12, 80, "y", 0.6, 1.2); wood_top("sideboard top", 156, -48, 192.8, 56, 80, 82.5, "y", 0.7, 1.4); block("radio", 168, 18, 187, 48, 82.5, 101, wood("radio", "#b9774a", "#7f4a29", "y"), 2.0, 4, corner=3); put(tube("aerial", [(186, 45, 101), (186.5, 8, 116)], 0.28, steel(), 8), name="aerial")
    for x, y, t, h, c in ((179, 2, 14, 21, "#5b2f8f"), (174, -13, -10, 16, "#d8b07a"), (183, -24, 8, 25, "#f4effa")): block("frame", x - 1.1, y - 7.5, x + 1.1, y + 7.5, 82.5, 82.5 + h, plain(c, 0.4), 0.4, 2, turn=R(t)); put(lathe("bowl", [(0, 0.6), (4, 0.6), (7.0, 3.2), (7.3, 3.4), (7.0, 2.6), (4, 0), (0, 0)], glaze_lilac(), seg=96, n=70), (166, -34, 82.5), name="bowl"); [put(tube("key", [(166 + a, -34 + b, 84.6), (166 + a + 3.4 * math.cos(t), -34 + b + 3.4 * math.sin(t), 85.2)], [0.9, 0.35], brass(), 8), name="key") for a, b, t in ((-2, 1, 0.5), (1, -2, 2.2), (0, 2, 4.0))]
    monstera(141, -183, 0, 1.12, 18, 2, (19, 30), 1.0, plain("#f4effa", 0.35), (-190, -232, 190, 300)); cat(-139, -138, 205)
    basket(-172, -206, 0, 15, 26); [put(tube("paper", [(-176 + 5 * i, -206 + 3 * (i % 2), 10), (-177 + 6 * i, -204 + 5 * (i % 2), 44)], 2.2, plain(c, 0.8), 18), name="roll") for i, c in enumerate(("#fbf8f1", "#c8a9f0", "#f4effa"))]

def cat(x, y, turn, scale=1.0):
    """Asleep in a ring: back outward, chin on its paws, the tail round its nose. Smoky tabby with white paws."""
    f = Field((-23, -21, -0.5), (21, 21, 20), 0.40); a = np.linspace(R(-112), R(128), 11); rc = np.interp(np.linspace(0, 1, 11), [0, 0.3, 0.7, 1], [8.6, 9.3, 9.2, 9.6]); sp = [np.array([r * math.cos(t), r * math.sin(t), 7.4]) for t, r in zip(a, rc)]; rad = np.interp(np.linspace(0, 1, 11), [0, 0.15, 0.45, 0.8, 1.0], [6.6, 7.4, 7.0, 6.3, 4.8])
    for p, q_, ra, rb in zip(sp, sp[1:], rad, rad[1:]): f.join(f.capsule(p, q_, ra, rb), 2.2)
    f.join(f.egg((-0.5, -0.5, 4.6), (9.0, 8.5, 5.4)), 1.6); f.join(f.egg((-3.4, -8.2, 7.2), (7.6, 6.4, 6.9)), 1.6); f.join(f.egg((-2.6, 9.4, 6.4), (5.4, 4.8, 5.4)), 1.8)                 # belly, haunch, shoulder
    h = np.array([-10.6, 1.6, 9.0]); n_ = np.array([0.34, -0.94, 0.0]); s_ = np.array([0.94, 0.34, 0.0]); up = np.array([0, 0, 1.0]); skull = np.minimum(f.egg(h, (5.3, 5.0, 4.4)), f.egg(h + n_ * 1.4 - up * 0.4, (4.9, 4.4, 3.6))); face = K.melt(skull, f.egg(h + n_ * 4.7 - up * 1.0, (2.7, 2.5, 2.1)), 0.9)
    for e in (-1, 1): d = -n_ * 0.66 + s_ * e * 0.76; b_ = h + d * 3.6 + up * 2.0; face = K.melt(face, np.minimum(f.capsule(b_ - s_ * e * 1.2, b_ + d * 4.6 + up * 2.0, 1.7, 0.30), f.capsule(b_ + s_ * e * 1.0, b_ + d * 4.6 + up * 2.0, 1.5, 0.30)), 0.3)
    f.join(face, 0.35); paws = [((-1.6, -2.2, 2.4), (-7.0, -3.4, 2.0), 2.3, 1.9), ((2.0, -4.0, 2.2), (-5.4, -6.4, 1.9), 2.3, 1.9)]
    for p, q_, ra, rb in paws: f.join(f.capsule(p, q_, ra, rb), 0.5)
    t = smooth_path([(-3.0, -14.2, 4.6), (-8.8, -13.2, 3.4), (-13.6, -9.4, 2.8), (-16.2, -4.0, 2.6), (-17.2, 2.0, 2.6), (-16.0, 8.0, 2.6)], 16); tr = np.linspace(3.0, 1.9, 16)
    for k in range(15): f.join(f.capsule(t[k], t[k + 1], tr[k], tr[k + 1]), 0.5)
    f.d = np.maximum(f.d, 0.05 - f.Z).astype(np.float32); V, F = f.mesh(smooth=2); N = normals3(V, F); M = at(x, y, 0, turn, scale); q = np.random.default_rng(4)
    def tone_of(P):                                        # 0 dark stripe .. 0.7 pale smoke, 1 white
        ang = np.arctan2(P[:, 1], P[:, 0]); r = np.hypot(P[:, 0], P[:, 1]); st = 0.5 + 0.5 * np.sin(ang * 11 + 1.2 * noise3(P, 0.10, 3, 2) + 0.10 * r); hd = np.linalg.norm((P - h) * [1, 1, 0.8], axis=1); v = 0.42 - 0.34 * smoothstep(0.55, 0.85, st) * smoothstep(5, 9, r) * smoothstep(5.5, 7.0, hd) + 0.12 * smoothstep(9, 3, r); w = P @ s_ - h @ s_; l = (P - h) @ n_
        v = np.where(hd < 5.6, 0.50 - 0.30 * (np.abs(((w * 0.9) % 1.6) - 0.8) < 0.28) * (l < 0.6), v); d_t = np.min(np.linalg.norm(P[:, None] - t[None], axis=2), 1); it = np.argmin(np.linalg.norm(P[:, None] - t[None], axis=2), 1); on = d_t < 3.4; v = np.where(on & (hd > 6.0), 0.40 - 0.28 * ((it // 2) % 2), v); v = np.where(on & (it > 13), 1.0, v)
        white = (np.linalg.norm(P - (h + n_ * 4.4 - up * 1.5), axis=1) < 3.1) | (np.linalg.norm(P - np.array(paws[0][1]), axis=1) < 3.0) | (np.linalg.norm(P - np.array(paws[1][1]), axis=1) < 3.0) | ((np.abs(w) < 0.55) & (l > 0.4) & (hd < 6)); return np.where(white, 1.0, v)
    fur = [(0, "#352c3d"), (0.25, "#574d62"), (0.5, "#958a9f"), (0.7, "#b9b0c2"), (0.92, "#f7f3f8"), (1, "#ffffff")]; tv_ = tone_of(V); col = np.stack([np.interp(tv_, [q_[0] for q_ in fur], [lin(q_[1])[k_] for q_ in fur]) for k_ in range(3)], 1); under = mat("cat skin", lambda: (lambda g: g.bsdf(Base_Color=g.attr("col", "Color"), Roughness=0.9))(G("cat skin"))); put(mesh_np("cat", V, F, under, dict(col=col)), matrix=M, name="cat"); m = 30000; i = q.integers(0, len(F), m); w = q.dirichlet((1, 1, 1), m); P = (V[F[i]] * w[..., None]).sum(1); n = (N[F[i]] * w[..., None]).sum(1); keep = n[:, 2] > -0.25; P, n = P[keep], n[keep]; m = len(P); ang = np.arctan2(P[:, 1], P[:, 0]); flow = np.stack([np.sin(ang), -np.cos(ang), 0 * ang], 1); near = np.linalg.norm(P - h, axis=1) < 6.2; flow[near] = -n_; it = np.argmin(np.linalg.norm(P[:, None] - t[None], axis=2), 1); on = (np.min(np.linalg.norm(P[:, None] - t[None], axis=2), 1) < 3.4) & ~near; tg = np.gradient(t, axis=0); tg /= np.linalg.norm(tg, axis=1, keepdims=True); flow[on] = tg[it[on]]
    d = flow + 0.50 * n + q.normal(0, 0.20, (m, 3)); d /= np.linalg.norm(d, axis=1, keepdims=True); L_ = q.uniform(1.0, 1.9, m) * np.where(near, 0.42, 1.0); k = np.linspace(0, 1, 4); S = P[:, None] + d[:, None] * (L_[:, None] * k[None])[..., None]; S[..., 2] -= 0.25 * k[None] ** 2
    strands("cat fur", S, np.linspace(0.13, 0.05, 4)[None], hair_material("cat", fur, 0.6), dict(shade=np.clip(tone_of(P) + q.normal(0, 0.06, m), 0, 1))).matrix_world = M; pink = plain("#c99aa6", 0.7)
    for e in (-1, 1): dd = -n_ * 0.66 + s_ * e * 0.76; b_ = h + dd * 5.2 + up * 4.3; put(tube("ear", [tuple(b_), tuple(b_ + dd * 1.9 + up * 0.9)], [0.75, 0.15], pink, 10, flat=0.4), matrix=M, name="ear")
    put(tube("nose", [tuple(h + n_ * 6.9 - up * 0.3), tuple(h + n_ * 7.4 - up * 0.7)], [0.5, 0.3], pink, 10), matrix=M, name="nose")

def garden():
    def grass():
        g = G("lawn"); o = g.obj(); a = g.noise(o, 0.010, 4, 0.6); b = g.noise(o, 0.16, 4, 0.7); c = g.noise(g.scale(o, (1.0, 0.35, 1.0)), 1.1, 3, 0.7); g.bsdf(Base_Color=g.mix(g.mix(lin("#7f9c58"), lin("#a9c07c"), (a * 0.9 + b * 0.5 - 0.2).clamp()), lin("#5d7f40"), (c - 0.35).clamp() * 1.2), Roughness=0.95, Specular_IOR_Level=0.1, Normal=g.bump(b * 0.6 + c, 1.0, 1.2)); return for_the_eye(g, "#93ae69")
    s = 1500; put(mesh_np("lawn", [(-s, -s, -14), (s, -s, -14), (s, s, -14), (-s, s, -14)], [(0, 1, 2, 3)], mat("lawn", grass), smooth=False), name="lawn"); q = np.random.default_rng(9)
    # tufts of grass, thicker near the house where people see them
    n = 34000; x, y = q.uniform(-500, 500, n), q.uniform(-455, 545, n); inside = ((np.abs(x) < 457) & (y > -249) & (y < 339)) | ((np.abs(x) < 207) & (y > 330) & (y < 492)) | ((x > -134) & (x < 134) & (y > -374) & (y < -240)) | ((np.abs(x - 6) < 52) & (y < -360)); x, y = x[~inside], y[~inside]; m = len(x); t = np.linspace(0, 1, 4); a = q.uniform(0, 6.28, m); L_ = q.uniform(3.5, 7.5, m); ln = q.uniform(0.4, 1.1, m); P = np.stack([x[:, None] + (np.cos(a) * L_ * ln)[:, None] * t ** 1.4, y[:, None] + (np.sin(a) * L_ * ln)[:, None] * t ** 1.4, -14 + L_[:, None] * t * (1 - 0.3 * t)], -1)
    def blade(): g = G("blade"); return g.bsdf(Base_Color=g.mix(lin("#64873f"), lin("#b4cb84"), g.attr("shade")), Roughness=0.8, Specular_IOR_Level=0.15)
    strands("grass", P, np.linspace(0.55, 0.18, 4)[None], mat("blade", blade), dict(shade=np.clip(0.5 + 0.3 * noise3(np.stack([x, y, 0 * x], -1), 0.012, 4, 2) + q.normal(0, 0.2, m), 0, 1)))
    # step, path, pots, lavender
    def stone(): g = G("stone"); o = g.obj(); n_ = g.noise(o, 0.05, 5, 0.65); f = g.noise(o, 1.4, 4, 0.7); r = g.rand(); return g.bsdf(Base_Color=g.mix(g.mix(lin("#cfc8d2"), lin("#efeaee"), n_.to(0.3, 0.7)), lin("#b9b0bf"), (f * 0.5 + r * 0.35 - 0.15).clamp()), Roughness=0.85, Normal=g.bump(f + n_, 0.5, 0.25))
    sm = mat("stone", stone); block("step", -48, -402, 60, -373, -14, -5, sm, 1.4, 4, corner=2.5); y = -404
    for k, (w, h) in enumerate(((104, 30), (98, 34))):
        c = [-46, -46 + w * q.uniform(0.42, 0.58), 58]; [block("slab", c[i] + 1, y - h, c[i + 1] - 1, y - 2, -15, -12 + q.uniform(-0.3, 0.3), sm, 0.9, 3, turn=R(q.uniform(-1, 1)), corner=3) for i in (0, 1)]; y -= h
    flower_pot(-70, -392, -14, 15.5, 25, 3); flower_pot(83, -393, -14, 17, 28, 5); flower_pot(110, -408, -14, 11.5, 18, 7, "daisy", 16, plain("#f1ebf9", 0.4)); flower_pot(-98, -404, -14, 11, 17, 9, "daisy", 14, plain("#8f6cc4", 0.4)); can(-64, -430, 30)
    lavender(-206, -296, -136, -252, -14, 40, 3); lavender(136, -296, 206, -252, -14, 40, 4); lavender(-206, -366, -138, -300, -14, 36, 5) ; lavender(138, -366, 206, -300, -14, 36, 6)
    lavender(-196, 497, 196, 534, -14, 34, 11, 0.045)
    for x, y, r, s in ((-478, 296, 26, 1), (-480, 190, 21, 2), (-476, 60, 24, 3), (-482, -60, 20, 4), (-478, -190, 26, 5), (478, 320, 24, 6), (484, 40, 22, 7), (478, -210, 26, 8), (-300, 372, 34, 9), (-240, 380, 24, 10), (300, 374, 34, 11), (246, 384, 22, 12), (-330, -286, 34, 13), (330, -286, 34, 14), (-400, -290, 26, 15), (404, -288, 26, 16)): bush(x, y, -14, r, int(9 * r), s)
    for x, y, r, s in ((-240, 470, 40, 21), (250, 480, 44, 22), (-420, 470, 60, 23), (430, 460, 64, 24), (-430, -400, 62, 25), (420, -390, 66, 26), (-250, -420, 36, 27), (262, -424, 38, 28)): bush(x, y, -14, r, int(6.5 * r), s, leaf=6.5)

def tree(x, y, r, seed, dark, light, z=52, leaf=9.5, full=1.0, core="#2c4a28"):
    """A tree from above: a few soft balls of leaves, leaning on each other."""
    q = np.random.default_rng(seed); k = 7; a0 = q.uniform(0, 6.28)
    for i in range(k):
        if i == 0: cx, cy, rr, zz = x, y, r * 0.66, z + r * 0.22
        else: a = a0 + i * 6.283 / (k - 1) + q.uniform(-0.25, 0.25); d = r * q.uniform(0.46, 0.60); cx, cy, rr, zz = x + d * math.cos(a), y + d * math.sin(a), r * q.uniform(0.40, 0.54), z + q.uniform(-6, 10)
        bush(cx, cy, zz, rr, int(5.4 * rr * full), seed * 17 + i, dark, light, leaf, 0.62, core=core)

def bed(x, y, w, h, turn, seed):
    """A raised bed: four boards, dark soil, rows of lettuce and red cabbage."""
    q = np.random.default_rng(seed); m = wood("bed boards", "#d9b88d", "#a97f54", "x", 0.6)
    def make():
        for x0, y0, x1, y1 in ((-w / 2, h / 2 - 5, w / 2, h / 2), (-w / 2, -h / 2, w / 2, -h / 2 + 5), (-w / 2, -h / 2 + 5, -w / 2 + 5, h / 2 - 5), (w / 2 - 5, -h / 2 + 5, w / 2, h / 2 - 5)): block("board", x0, y0, x1, y1, -14, 20, m, 0.6, 3)
        def earth(): g = G("earth"); n = g.noise(g.obj(), 0.5, 5, 0.7); return g.bsdf(Base_Color=g.mix(lin("#33231a"), lin("#665039"), n), Roughness=0.95, Normal=g.bump(n, 1.0, 0.8))
        block("earth", -w / 2 + 5, -h / 2 + 5, w / 2 - 5, h / 2 - 5, 0, 13, mat("earth", earth), 0.3, 2)
        green, red = leafy("#4c7f2f", "#b3d36d"), leafy("#3d1f63", "#9a74cf"); nx, ny = max(2, int(w // 27)), max(2, int(h // 27))
        for i in range(nx):
            for j in range(ny): rosette(-w / 2 + (i + 0.5) * w / nx + q.uniform(-1.5, 1.5), -h / 2 + (j + 0.5) * h / ny + q.uniform(-1.5, 1.5), 14, q.uniform(13, 16), 30, seed * 100 + i * 10 + j, red if (i + seed) % 3 == 1 else green, 0.72, (8, 62), 0.25, 4.0)
    group(make, at(x, y, 0, turn))

def bench(x, y, turn):
    def make():
        m = wood("bench", "#e0bf94", "#b88c5c", "x", 0.5)
        for k in range(4): block("plank", -78, -22 + k * 11.2, 78, -12.4 + k * 11.2, 28, 31, m, 0.8, 3)
        block("back", -78, 24, 78, 27.5, 28, 66, m, 0.8, 3); [block("arm", x0, -24, x0 + 5, 27, 40, 45, m, 0.8, 3) for x0 in (-80, 75)]
        def soft_(col): return plain(col, 0.85)
        slab_ = ring_round(36, 34, 9); put(slab("cushion", slab_, 31, 39, soft_(MARIGOLD), 3.4, 6, 2.6, 4), (44, -2, 0), name="cushion")
    group(make, at(x, y, -14, turn))

def flower_bed(x, y, r, seed, n=74):
    """A round bed: marigolds in the middle, white daisies all the way round."""
    q = np.random.default_rng(seed); pm, dm = [pompom(3.6, i + 20) for i in range(3)], [daisy_mesh(i + 90) for i in range(3)]
    disc("soil", x, y, r, -14, -9, plain("#4a3527", 0.95), 2.0, 64); rosette(x, y, -9, r * 1.02, 120, seed, leafy("#3c6a2e", "#7da44d"), 0.30, (10, 60), 0.25, 4.0)
    for i in range(n):
        f = math.sqrt((i + 0.5) / n); a = i * 137.508; rr = r * 0.97 * f; edge = f > 0.80; fx, fy = x + rr * math.cos(R(a)) + q.uniform(-1, 1), y + rr * math.sin(R(a)) + q.uniform(-1, 1)
        put((dm if edge else pm)[i % 3], matrix=Matrix.Translation((fx, fy, 6 + (1 - f * f) * 9 + q.uniform(-2, 2))) @ Matrix.Rotation(R(a), 4, "Z") @ Matrix.Rotation(R(20 * f + q.uniform(-9, 9)), 4, "Y") @ Matrix.Rotation(q.uniform(0, 6), 4, "Z") @ Matrix.Scale(q.uniform(1.5, 2.0) if edge else q.uniform(0.95, 1.35), 4), name="flower")

def grounds():
    """The rest of the garden, out to where the widest and the tallest picture end."""
    q = np.random.default_rng(31)
    # tufts of grass
    A = np.vstack([np.c_[q.uniform(-1080, 920, 44000), q.uniform(-470, 560, 44000)], np.c_[q.uniform(-520, 520, 30000), q.uniform(-925, 1315, 30000)]]); keep = np.where(np.arange(len(A)) < 44000, np.abs(A[:, 0]) > 500, (A[:, 1] < -455) | (A[:, 1] > 545)); A = A[keep]; x, y = A.T; m = len(x); t = np.linspace(0, 1, 4); a = q.uniform(0, 6.28, m); L_ = q.uniform(3.5, 8.0, m); ln = q.uniform(0.4, 1.1, m)
    P = np.stack([x[:, None] + (np.cos(a) * L_ * ln)[:, None] * t ** 1.4, y[:, None] + (np.sin(a) * L_ * ln)[:, None] * t ** 1.4, -14 + L_[:, None] * t * (1 - 0.3 * t)], -1)
    def blade(): g = G("blade"); return g.bsdf(Base_Color=g.mix(lin("#64873f"), lin("#b4cb84"), g.attr("shade")), Roughness=0.8, Specular_IOR_Level=0.15)
    strands("grass far", P, np.linspace(0.6, 0.2, 4)[None], mat("blade", blade), dict(shade=np.clip(0.5 + 0.3 * noise3(np.stack([x, y, 0 * x], -1), 0.012, 4, 2) + q.normal(0, 0.2, m), 0, 1)))
    # daisies in the lawn, in drifts, never under the house or on the path
    D = np.vstack([np.c_[q.uniform(-1050, 890, 5600), q.uniform(-450, 540, 5600)], np.c_[q.uniform(-490, 490, 5600), q.uniform(-895, 1285, 5600)]]); w = noise3(np.c_[D, 0 * D[:, 0]], 0.0062, 11, 2); X_, Y_ = D.T
    home_ = ((np.abs(X_) < 474) & (Y_ > -262) & (Y_ < 352)) | ((np.abs(X_) < 222) & (Y_ > -440) & (Y_ < 545)); path_ = (Y_ < -430) & (np.abs(X_ - 6) < 78); D = D[(w > 0.20) & ~home_ & ~path_][::2][:1100]; ds = [daisy_mesh(i + 120) for i in range(4)]
    for i, (dx, dy) in enumerate(D): put(ds[i % 4], matrix=Matrix.Translation((dx, dy, -7 + q.uniform(-1, 2))) @ Matrix.Rotation(q.uniform(0, 6.28), 4, "Z") @ Matrix.Rotation(R(q.uniform(0, 30)), 4, "Y") @ Matrix.Scale(q.uniform(0.95, 1.6), 4), name="flower")
    # the path goes on to the street
    sm = _mats["stone"]; yy, k = -478, 0
    while yy > -960: h = q.uniform(40, 50); cx = 6 + 30 * math.sin((yy + 478) / 150); block("slab", cx - 43 + q.uniform(-3, 3), yy - h, cx + 43 + q.uniform(-3, 3), yy, -16, -11.5 + q.uniform(-0.3, 0.3), sm, 1.0, 3, turn=R(q.uniform(-2.2, 2.2)), corner=4); yy -= h + q.uniform(11, 16); k += 1
    lavender(-560, -900, -84, -856, -14, 40, 21, 0.045); lavender(70, -900, 560, -856, -14, 40, 22, 0.045); lavender(-560, 1236, 560, 1282, -14, 40, 23, 0.045)
    PURPLE, GREEN, LIGHT = ("#6d41a8", "#cdb0f2", 52, 10.5, 1.55, "#4a2b78"), ("#3d6b34", "#8db45e"), ("#5c8a3a", "#b7d07a")
    for x, y, r, s, c in ((-735, 335, 128, 41, PURPLE), (-770, -300, 104, 42, GREEN), (735, -285, 122, 43, PURPLE), (775, 372, 112, 44, GREEN), (-610, 505, 60, 45, LIGHT), (585, -430, 56, 46, LIGHT), (900, 60, 88, 47, LIGHT), (-930, 40, 92, 48, LIGHT), (-1010, 430, 84, 49, GREEN), (-1000, -330, 80, 50, LIGHT),
                          (-330, 760, 122, 51, PURPLE), (345, 800, 112, 52, GREEN), (-430, 1080, 100, 53, GREEN), (420, 1100, 96, 54, PURPLE), (10, 1060, 84, 55, LIGHT), (-352, -640, 112, 56, GREEN), (365, -625, 118, 57, PURPLE), (-470, -800, 60, 58, LIGHT), (478, -800, 58, 59, LIGHT)): tree(x, y, r, s, *c)
    bed(612, 150, 92, 168, 3, 1); bed(728, 146, 92, 168, 3, 2); bench(-650, 118, 12); flower_bed(-640, -92, 52, 5); flower_bed(628, -64, 44, 6, 58); flower_bed(168, -770, 44, 7, 58); flower_bed(-160, -545, 36, 8, 44); flower_bed(120, 700, 46, 9, 58)
    for x, y, r, s in ((-560, 300, 30, 61), (-585, -200, 26, 62), (560, 400, 30, 63), (556, -170, 26, 64), (850, 210, 30, 65), (-850, 180, 32, 66), (-850, -150, 30, 67), (860, -110, 28, 68), (-560, -400, 34, 69), (700, -440, 30, 70), (-120, 700, 34, 71), (-150, 900, 30, 72), (180, 930, 34, 73), (-190, -780, 30, 74), (236, -505, 26, 75), (-200, 1190, 34, 76), (220, 1200, 30, 77)): bush(x, y, -14, r, int(7 * r), s)

def can(x, y, turn):
    def make(): m = plain("#8f6cc4", 0.25, name="can"); put(lathe("can", [(0, 0.5), (8.6, 0), (9.0, 1), (9.0, 19), (8.4, 20), (7.8, 19.6), (8.2, 2), (0, 2)], m, seg=80), name="can"); put(lathe("water", [(0, 14), (8.2, 14)], plain((0.35, 0.45, 0.42), 0.03), seg=60), name="water"); put(tube("spout", [(8, 0, 4), (17, 0, 13), (25, 0, 22)], [2.4, 1.7, 1.5], m, 18), name="spout"); put(lathe("rose", [(0, 1.8), (4.2, 1.6), (1.6, -3)], m, seg=40), matrix=Matrix.Translation((26, 0, 23)) @ Matrix.Rotation(R(48), 4, "Y"), name="rose"); put(tube("grip", smooth_path([(-9, 0, 5), (-17, 0, 12), (-12, 0, 23), (0, 0, 27), (6, 0, 20)], 40), 1.0, m, 14), name="grip")
    group(make, at(x, y, -14, turn))


# ====================================================================================================================
# all of it
def chairs():
    group(chair, at(0, -46, 0, 0)); group(chair, at(-86.5, 40.5, 0, -102)); group(chair, at(121, 62, 0, 99)); group(chair, at(9, 163, 0, 184))
def ground(): block("plain floor", -260, -260, 260, 340, -4, 0, plain("#dcc3a0", 0.6), 0.1)

PARTS = dict(shell=shell, floors=floors, garden=garden, grounds=grounds, cloth=tablecloth, rug=rug, chairs=chairs, setting=setting, him=him, her=her, middle=middle, living=living, kitchen=kitchen, hall=hall, bedroom=bedroom, bathroom=bathroom, study=study, ground=ground)

def notes():
    """home.json: where everything is, in centimetres and in the pixels of each picture."""
    pts = dict(plate_centre=PLATE, table_centre=TABLE, his_head=HIM["head"][:2], his_left_hand=(-29.2, 9.5), his_right_hand=(29.2, 10.5), her_head=HER["head"][:2], her_hand=(-44.5, 10.2), mug=(-31.5, 39.5), glasses=(-17.0, 51.5), pills=(-33.5, 60.5), phone=(-12.5, 72.0), book=(46.0, 42.0), bowl=(22.5, 67.0), vase=(4.0, 58.0), front_door=(6.0, -366.0), bedroom_door=(-199.0, 48.0), doorway_he_catches=(-199.0, 7.3), bed=(-340.0, 218.0), his_side_of_the_bed=(-381.0, 190.0), cat=(-139.0, -138.0), sofa=(396.0, 182.0), kitchen_sink=(-18.0, 448.0), letters=(8.0, -300.0), walking_stick=(71.0, -254.0)); out = dict(units="centimetres; x to the right, y up the picture; (0, 0) is the middle of his plate", plate_radius=13.5, keep_clear_radius=24, table_radius=TR, cloth_top_hex=MARIGOLD, wall_hex=NIGHT, light="from the upper left; shadows fall right and a little down", points={k: [round(float(q), 1) for q in v] for k, v in pts.items()}, pictures={})
    for n, s in SHOTS.items():
        f = WORK / f"{n}.json"; m = json.loads(f.read_text()) if f.exists() else {}; x0, y0, x1, y1 = s["box"]; p = s["ppc"]; px = lambda c: [round((c[0] - x0) * p, 1), round((y1 - c[1]) * p, 1)]; out["pictures"][n] = dict(file=f"{n}.png", box=dict(left=x0, bottom=y0, right=x1, top=y1), px_per_cm=p, size=[round((x1 - x0) * p), round((y1 - y0) * p)], status="final" if f.exists() and not flag("--rough") else "rough", samples=m.get("spp"), render_seconds=m.get("seconds"), points_px={k: px(v) for k, v in pts.items() if x0 <= v[0] <= x1 and y0 <= v[1] <= y1}, plate_radius_px=13.5 * p, table_radius_px=TR * p)
    (OUT / "home.json").write_text(json.dumps(out, indent=1) + "\n")

def lay_plate(path, box, ppc):
    """For looking only: the page draws his plate; here it is laid on a copy."""
    im = Image.open(path).convert("RGBA"); e = json.loads((HERE.parent / "kit/out/kit.json").read_text())["pictures"]["plate"]; c = Image.open(HERE.parent / "kit/out" / e["file"]).convert("RGBA"); f = ppc / e["px_per_cm"]; x = (0 - box[0]) * ppc - e["plate_centre"][0] * f; y = box[3] * ppc - e["plate_centre"][1] * f; c = c.resize((max(1, round(c.width * f)), max(1, round(c.height * f))), Image.LANCZOS); q = WORK / (Path(path).stem + "-laid.png")
    lay = Image.new("RGBA", im.size); lay.paste(c, (round(x), round(y))); im.alpha_composite(lay); im.convert("RGB").save(q); return q


# ====================================================================================================================
if __name__ == "__main__":
    if flag("--sim-child"): i = sys.argv.index("--sim-child"); sim_child(*sys.argv[i + 1:i + 3]); sys.exit()
    if flag("--develop"):
        done = [develop(t) for t in arg("--tag", "table,home").split(",")]
        if flag("--rough") or any(Path(q).stem in SHOTS for q in done): notes()
        sys.exit()
    sc = scene(); only = arg("--only"); only = only.split(",") if only else [n for n in PARTS if n != "ground"]
    for n in only: t = time.time(); n0 = len(MADE); PARTS[n](); KEEP.update(o.name for o in MADE[n0:] if n in ("shell", "floors", "ground") or o.name.startswith("lawn")); print(f"  {n}: {time.time() - t:.1f} s, {len(sc.objects)} objects, {peak()} MB", flush=True)
    views = [(q.split(":")[0], dict(tag=q.split(":")[1], box=tuple(float(v) for v in q.split(":")[2].split(",")) or None, scale=float(q.split(":")[3]), spp=int(q.split(":")[4]))) for q in arg("--views", "").split(";") if q]          # several looks at one scene: table:hands:-50,-20,50,40:0.8:16;home:kitchen:...
    tags = [shoot(s, view) for s, view in views or [(s, None) for s in arg("--shot", "table,home").split(",")]]
    os.execv(sys.executable, [sys.executable, str(Path(__file__).resolve()), "--develop", "--tag", ",".join(tags)] + (["--rough"] if flag("--rough") else []))          # the scene is let go before the darkroom opens
