"""Purna's object kit: real things seen from straight above, each one a cut-out with its own soft shadow.

    python kit.py                        # everything, full quality (slow: hours on two cores)
    python kit.py --only plate,mug       # some of it
    python kit.py --only plate --quick   # small and noisy, for judging a change
    python kit.py --regrade              # no rendering: tone and write the PNGs again from the saved light

1 Blender unit is 1 cm. The camera is orthographic and looks straight down. One large soft light stands at the upper left,
infinitely far away (it lives in the sky picture), so every shadow in every picture falls the same way with the same softness.
Each picture is two renders: the object alone, and its shadow alone (the object hidden from the camera but still in the
light). They are toned apart and joined at the end, so the shadow can be measured, faded and written as clean alpha.
"""
import json, math, os, random, sys, time
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE / "py"))                       # scipy, scikit-image, fontTools: installed beside the script
import bpy, bmesh
import numpy as np
from mathutils import Vector, Matrix, Euler, Quaternion
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from scipy import ndimage
from scipy.optimize import linprog
from skimage import measure

OUT, WORK = HERE / "out", HERE / "work"
OUT.mkdir(exist_ok=True); WORK.mkdir(exist_ok=True)
QUICK, REGRADE = "--quick" in sys.argv, "--regrade" in sys.argv
def arg(name, default=None): return sys.argv[sys.argv.index(name) + 1] if name in sys.argv else default
SPP = int(arg("--spp", 0)); SCALE = float(arg("--scale", 0))
PPC = 44                                                   # pixels per cm in the main set
FONT = str(next(p for p in (Path(__file__).resolve().parents[3] / "family/node_modules", Path(__file__).resolve().parents[1] / "node_modules") if p.exists()) / "@fontsource-variable/gabarito/files/gabarito-latin-wght-normal.woff2")
MARIGOLD, VIOLET, WHITE, LILAC, CREAM = "#FFB11A", "#2A1140", "#FFFFFF", "#F4EFFA", "#FFF3DA"
R = math.radians


# ====================================================================================================================
# colour
def s2l(c):                                                # sRGB (0..1 array or "#hex" or 0..255 tuple) to linear
    if isinstance(c, str): c = [int(c.lstrip("#")[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    c = np.asarray(c, dtype=np.float64)
    if c.max() > 1.0: c = c / 255
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
def l2s(x): x = np.clip(x, 0, 1); return np.where(x <= 0.0031308, x * 12.92, 1.055 * x ** (1 / 2.4) - 0.055)
def lin(c): return tuple(float(v) for v in s2l(c))

def neutral(c):
    """Khronos PBR Neutral: keeps the colours of things true, and rolls only the highlights off to white."""
    x = c.min(-1, keepdims=True); c = c - np.where(x < 0.08, x - 6.25 * x * x, 0.04)
    peak = np.maximum(c.max(-1, keepdims=True), 1e-9); start, d = 0.76, 0.24
    new = 1 - d * d / (peak + d - start); t = c * (new / peak); g = 1 - 1 / (0.15 * (peak - new) + 1)
    return np.clip(np.where(peak < start, c, t * (1 - g) + new * g), 0, 1)


# ====================================================================================================================
# shader graphs, written as sums
class X:
    """A value flowing through a node tree. Python arithmetic on it adds nodes."""
    def __init__(self, g, s): self.g, self.s = g, s
    def op(self, name, *o, clamp=False):
        n = self.g.nt.nodes.new("ShaderNodeMath"); n.operation = name; n.use_clamp = clamp
        for i, v in enumerate((self,) + o): self.g.put(n.inputs[i], v)
        return X(self.g, n.outputs[0])
    def __add__(a, b): return a.op("ADD", b)
    __radd__ = __add__
    def __mul__(a, b): return a.op("MULTIPLY", b)
    __rmul__ = __mul__
    def __sub__(a, b): return a.op("SUBTRACT", b)
    def __rsub__(a, b): return (a * -1.0) + b
    def __truediv__(a, b): return a.op("DIVIDE", b)
    def __pow__(a, b): return a.op("POWER", b)
    def abs(a): return a.op("ABSOLUTE")
    def sin(a): return a.op("SINE")
    def clamp(a): return (a + 0.0).op("ADD", 0.0, clamp=True)
    def min(a, b): return a.op("MINIMUM", b)
    def max(a, b): return a.op("MAXIMUM", b)
    def fract(a): return a.op("FRACT")
    def to(a, f0, f1, t0=0.0, t1=1.0, smooth=False):
        n = a.g.nt.nodes.new("ShaderNodeMapRange"); n.interpolation_type = "SMOOTHSTEP" if smooth else "LINEAR"
        for k, v in zip(range(5), (a, f0, f1, t0, t1)): a.g.put(n.inputs[k], v)
        return X(a.g, n.outputs[0])

class G:
    """One material."""
    def __init__(self, name):
        self.m = bpy.data.materials.new(name); self.nt = self.m.node_tree
        if self.nt is None: self.m.use_nodes = True; self.nt = self.m.node_tree
        self.b = next(n for n in self.nt.nodes if n.bl_idname == "ShaderNodeBsdfPrincipled")
        self.out = next(n for n in self.nt.nodes if n.bl_idname == "ShaderNodeOutputMaterial")
    def put(self, sock, v):
        if isinstance(v, X): self.nt.links.new(v.s, sock)
        elif isinstance(v, (tuple, list, np.ndarray)) and sock.type == "RGBA" and len(v) == 3: sock.default_value = (*[float(q) for q in v], 1.0)
        else: sock.default_value = v
    def node(self, kind, out=0, props=None, **inputs):
        n = self.nt.nodes.new(kind)
        for k, v in (props or {}).items(): setattr(n, k, v)
        for k, v in inputs.items(): self.put(n.inputs[k.replace("_", " ")], v)
        self.last = n; return X(self, n.outputs[out])
    def bsdf(self, **inputs):
        for k, v in inputs.items(): self.put(self.b.inputs[k.replace("_", " ")], v)
        return self.m
    def surface(self, shader): self.nt.links.new(shader.s, self.out.inputs["Surface"]); return self.m
    def obj(self): return self.node("ShaderNodeTexCoord", "Object")
    def gen(self): return self.node("ShaderNodeTexCoord", "Generated")
    def uv(self): return self.node("ShaderNodeTexCoord", "UV")
    def rand(self): return self.node("ShaderNodeObjectInfo", "Random")
    def attr(self, name, out="Factor"): return self.node("ShaderNodeAttribute", out, dict(attribute_name=name))
    def xyz(self, v):
        n = self.nt.nodes.new("ShaderNodeSeparateXYZ"); self.put(n.inputs[0], v); return [X(self, o) for o in n.outputs]
    def vec(self, x=0.0, y=0.0, z=0.0):
        n = self.nt.nodes.new("ShaderNodeCombineXYZ")
        for i, v in enumerate((x, y, z)): self.put(n.inputs[i], v)
        return X(self, n.outputs[0])
    def scale(self, v, s, off=(0, 0, 0)):
        n = self.nt.nodes.new("ShaderNodeMapping"); self.put(n.inputs["Vector"], v); n.inputs["Scale"].default_value = s; self.put(n.inputs["Location"], off); return X(self, n.outputs[0])
    def shift(self, v, by):
        n = self.nt.nodes.new("ShaderNodeVectorMath"); n.operation = "ADD"; self.put(n.inputs[0], v); self.put(n.inputs[1], by); return X(self, n.outputs[0])
    def noise(self, v, scale, detail=2.0, rough=0.5, distort=0.0): return self.node("ShaderNodeTexNoise", 0, Vector=v, Scale=scale, Detail=detail, Roughness=rough, Distortion=distort)
    def voronoi(self, v, scale, out="Distance", feature="F1", randomness=1.0): return self.node("ShaderNodeTexVoronoi", out, dict(feature=feature), Vector=v, Scale=scale, Randomness=randomness)
    def ramp(self, x, stops, mode="LINEAR"):
        n = self.nt.nodes.new("ShaderNodeValToRGB"); cr = n.color_ramp; cr.interpolation = mode; self.put(n.inputs[0], x)
        while len(cr.elements) < len(stops): cr.elements.new(0.5)
        for e, (p, c) in zip(cr.elements, stops): e.position = p; e.color = (*(c if isinstance(c, (tuple, list, np.ndarray)) else (c, c, c)), 1.0)
        return X(self, n.outputs[0])
    def mix(self, a, b, f=0.5, blend="MIX"):
        n = self.nt.nodes.new("ShaderNodeMix"); n.data_type = "RGBA"; n.blend_type = blend; n.clamp_factor = True
        pick = lambda name, t: next(i for i in n.inputs if i.name == name and i.type == t)
        self.put(pick("Factor", "VALUE"), f); self.put(pick("A", "RGBA"), a); self.put(pick("B", "RGBA"), b)
        return X(self, next(o for o in n.outputs if o.type == "RGBA"))
    def bump(self, h, strength=0.3, dist=0.01, normal=None):
        n = self.nt.nodes.new("ShaderNodeBump"); self.put(n.inputs["Height"], h); self.put(n.inputs["Strength"], strength); self.put(n.inputs["Distance"], dist)
        if normal: self.put(n.inputs["Normal"], normal)
        return X(self, n.outputs[0])
    def image(self, arr, v=None, data=False, extend="EXTEND"):
        """arr: H x W (or H x W x 3 or 4), row 0 at the top. Colour is given as sRGB 0..1 unless data."""
        h, w = arr.shape[:2]; img = bpy.data.images.new(f"tex{len(bpy.data.images)}", w, h, alpha=True, float_buffer=True, is_data=True)
        a = np.ones((h, w, 4), np.float32); src = arr if data else s2l_arr(arr)
        a[..., :src.shape[2] if src.ndim == 3 else 3] = src if src.ndim == 3 else src[..., None]
        img.pixels.foreach_set(a[::-1].ravel()); img.pack()
        n = self.nt.nodes.new("ShaderNodeTexImage"); n.image = img; n.interpolation = "Cubic"; n.extension = extend
        if v is not None: self.put(n.inputs[0], v)
        self.last = n; return X(self, n.outputs[0])

def s2l_arr(a): a = np.asarray(a, np.float64); return np.where(a <= 0.04045, a / 12.92, ((a + 0.055) / 1.055) ** 2.4).astype(np.float32)


# ====================================================================================================================
# meshes from arrays
def mesh_np(name, V, F, mat=None, attrs=None, uv=None, smooth=True):
    V = np.asarray(V, np.float32); F = np.asarray(F, np.int32); n, k = F.shape
    me = bpy.data.meshes.new(name); me.vertices.add(len(V)); me.vertices.foreach_set("co", V.ravel())
    me.loops.add(n * k); me.loops.foreach_set("vertex_index", F.ravel())
    me.polygons.add(n); me.polygons.foreach_set("loop_start", np.arange(0, n * k, k, dtype=np.int32))
    me.polygons.foreach_set("use_smooth", np.full(n, smooth, dtype=bool))
    me.update(calc_edges=True); me.validate()
    for a, v in (attrs or {}).items():
        v = np.asarray(v, np.float32)
        if v.ndim == 1: me.attributes.new(a, "FLOAT", "POINT").data.foreach_set("value", v)
        else: me.attributes.new(a, "FLOAT_COLOR", "POINT").data.foreach_set("color", np.concatenate([v[:, :3], np.ones((len(v), 1), np.float32)], 1).ravel())
    if uv is not None: me.uv_layers.new(name="UV").data.foreach_set("uv", np.asarray(uv, np.float32)[F.ravel()].ravel())
    if mat: me.materials.append(mat)
    return me

def put(me, loc=(0, 0, 0), rot=(0, 0, 0), scale=1.0, name=None, matrix=None):
    ob = bpy.data.objects.new(name or me.name, me); bpy.context.scene.collection.objects.link(ob)
    if matrix is not None: ob.matrix_world = matrix
    else: ob.location = loc; ob.rotation_euler = rot; ob.scale = (scale,) * 3 if isinstance(scale, (int, float)) else scale
    return ob

def grid_faces(nu, nv, wrap_u=False, wrap_v=False, flip=False):
    iu = np.arange(nu if wrap_u else nu - 1); iv = np.arange(nv if wrap_v else nv - 1); A, B = np.meshgrid(iu, iv, indexing="ij")
    a, b = A.ravel(), B.ravel(); a1, b1 = (a + 1) % nu, (b + 1) % nv
    F = np.stack([a * nv + b, a1 * nv + b, a1 * nv + b1, a * nv + b1], 1); return F[:, ::-1] if flip else F

def surf(name, P, mat=None, wrap_u=False, wrap_v=False, flip=False, attrs=None, uv=None):
    """A smooth sheet through a grid of points P[u, v]."""
    nu, nv = P.shape[:2]
    return mesh_np(name, P.reshape(-1, 3), grid_faces(nu, nv, wrap_u, wrap_v, flip), mat, {k: v.reshape(nu * nv, *v.shape[2:]) for k, v in (attrs or {}).items()}, None if uv is None else uv.reshape(-1, 2))

def smooth_path(pts, n):
    """Catmull-Rom through the points, evenly spaced along its length."""
    p = np.asarray(pts, float); p = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]]); out = []
    for i in range(1, len(p) - 2):
        t = np.linspace(0, 1, 40, endpoint=False)[:, None]; a, b, c, d = p[i - 1:i + 3]
        out.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (3 * b - a - 3 * c + d) * t ** 3))
    q = np.vstack(out + [p[-2:-1]]); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]
    return np.stack([np.interp(np.linspace(0, s[-1], n), s, q[:, k]) for k in range(q.shape[1])], 1)

def lathe(name, pts, mat=None, seg=256, n=None, wobble=None, attrs=None):
    """Spin a profile of (radius, height) points. With n, a smooth curve is drawn through them first."""
    p = smooth_path(pts, n) if n else np.asarray(pts, float); p[:, 0] = np.maximum(p[:, 0], 1e-4)
    th = np.linspace(0, 2 * np.pi, seg, endpoint=False); r, z = p[:, 0][:, None], p[:, 1][:, None]
    if wobble: r, z = wobble(r, z, th[None])
    P = np.stack(np.broadcast_arrays(r * np.cos(th), r * np.sin(th), z), -1)
    return surf(name, P, mat, wrap_v=True, attrs={k: np.broadcast_to(f(p)[:, None], (len(p), seg)) for k, f in (attrs or {}).items()})

def tube(name, path, radius, mat=None, seg=16, flat=1.0, up=(0, 0, 1), caps=True):
    """Sweep a round (or, with flat, squashed) section along a path. radius: a number or one per point."""
    P = np.asarray(path, float); n = len(P); rad = np.broadcast_to(np.asarray(radius, float), (n,)).copy()
    T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True) + 1e-12
    U = np.asarray(up, float); S = np.cross(T, U); S /= np.linalg.norm(S, axis=1, keepdims=True) + 1e-12; Q = np.cross(S, T)
    a = np.linspace(0, 2 * np.pi, seg, endpoint=False); ring = P[:, None] + rad[:, None, None] * (np.cos(a)[None, :, None] * S[:, None] + flat * np.sin(a)[None, :, None] * Q[:, None])
    if caps: ring = np.concatenate([np.repeat(P[:1, None], seg, 1), ring, np.repeat(P[-1:, None], seg, 1)], 0)
    return surf(name, ring, mat, wrap_v=True, flip=True)

def noise3(P, scale, seed=0, octaves=3, rough=0.5):
    """Smooth value noise at points P (…, 3), about -1..1, the same every run."""
    rng = np.random.default_rng(seed); out = 0; amp = 1.0; tot = 0; sh = P.shape[:-1]; Q = P.reshape(-1, 3)
    for o in range(octaves):
        vol = rng.uniform(-1, 1, (32, 32, 32)); q = (Q * scale * 2 ** o + rng.uniform(0, 32, 3)) % 32
        out = out + amp * ndimage.map_coordinates(vol, q.T, order=3, mode="grid-wrap"); tot += amp; amp *= rough
    return (out / tot * 1.6).reshape(sh)

def noise2(shape, cells, seed=0, octaves=4, rough=0.5):
    """Smooth 2D noise picture, about -1..1. cells: blobs across the width."""
    rng = np.random.default_rng(seed); h, w = shape; out = np.zeros(shape); amp = 1.0; tot = 0
    for o in range(octaves):
        cx = cells * 2 ** o; cy = max(1, cx * h / w); g = rng.uniform(-1, 1, (int(cy) + 5, int(cx) + 5))
        yy = np.linspace(1, 1 + cy, h); xx = np.linspace(1, 1 + cx, w)
        out += amp * ndimage.map_coordinates(g, np.stack(np.meshgrid(yy, xx, indexing="ij")), order=3, mode="nearest"); tot += amp; amp *= rough
    return out / tot * 1.6

def smoothstep(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


# ====================================================================================================================
# the studio
KEY_AZ, KEY_EL = 157.0, 50.0                               # where the light stands: left, a little up the picture, half way up the sky
AWAY = np.array([math.cos(R(KEY_AZ - 180)), math.sin(R(KEY_AZ - 180))])     # the way shadows fall

def sky(w=1024, h=512, key=37.0, size=10.0, soft=3.0, left=0.72, right=0.12, top=0.40, floor=0.40, halo=0.75):
    """The studio as a picture of everything around: a big soft box at the upper left, a wide glow around it, a white wall
    on the left that falls away to grey on the right."""
    v, u = np.meshgrid((np.arange(h) + 0.5) / h, (np.arange(w) + 0.5) / w, indexing="ij")
    az = (0.5 - u) * 2 * np.pi; pol = (1 - v) * np.pi; d = np.stack([np.sin(pol) * np.cos(az), np.sin(pol) * np.sin(az), np.cos(pol)], -1)
    k = np.array([math.cos(R(KEY_EL)) * math.cos(R(KEY_AZ)), math.cos(R(KEY_EL)) * math.sin(R(KEY_AZ)), math.sin(R(KEY_EL))])
    side = np.cross([0, 0, 1], k); side /= np.linalg.norm(side); upv = np.cross(k, side)
    t = 0.5 - 0.5 * (d[..., 0] * AWAY[0] + d[..., 1] * AWAY[1]); wall = right + (left - right) * smoothstep(0.05, 0.95, t)
    f = wall * (1 - smoothstep(0.55, 1.0, d[..., 2])) + top * (0.7 + 0.6 * (t - 0.5) + 0.3) * smoothstep(0.55, 1.0, d[..., 2])
    f = np.where(d[..., 2] < 0, floor, f)
    front = d @ k; ax = np.degrees(np.arctan2(d @ side, front)); ay = np.degrees(np.arctan2(d @ upv, front))
    q = (np.maximum(np.abs(ax) - (size - soft), 0) ** 2 + np.maximum(np.abs(ay) - (size - soft), 0) ** 2) ** 0.5
    box = np.where(front > 0, 1 - smoothstep(0, soft, q), 0)
    ang = np.degrees(np.arccos(np.clip(front, -1, 1))); f = f + halo * np.exp(-(ang / 26.0) ** 2) * (d[..., 2] > 0)
    f = f + key * box
    return np.repeat(f[..., None], 3, -1).astype(np.float32)

def dirs(w, h):
    v, u = np.meshgrid((np.arange(h) + 0.5) / h, (np.arange(w) + 0.5) / w, indexing="ij"); az = (0.5 - u) * 2 * np.pi; pol = (1 - v) * np.pi
    return np.stack([np.sin(pol) * np.cos(az), np.sin(pol) * np.sin(az), np.cos(pol)], -1)

def mirror_sky(a, panel=1.25, dark=0.16):
    """The same studio as polished steel and glaze see it. The picture plane is lit by where each direction would land on a
    ceiling: a wide white panel to the left of the camera, its edge falling away to a dark ceiling on the right."""
    d = dirs(a.shape[1], a.shape[0]); up = np.maximum(d[..., 2], 1e-3); px = -(d[..., 0] * AWAY[0] + d[..., 1] * AWAY[1]) / up       # how far left on the ceiling (tangent of the angle)
    ceiling = dark + (panel - dark) * smoothstep(-0.42, 0.10, px) * (1 - 0.55 * smoothstep(0.55, 1.5, px)); m = smoothstep(0.35, 0.75, d[..., 2]); base = a[..., 0]; key = base > 4
    f = np.where(key, base, base * (1 - m) + ceiling * m); return np.repeat(f[..., None], 3, -1).astype(np.float32)

def studio(**env):
    """An empty scene with the light in it."""
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = "CYCLES"; cy = sc.cycles
    cy.device = "CPU"; cy.use_adaptive_sampling = True; cy.adaptive_threshold = 0.03 if QUICK else 0.008; cy.adaptive_min_samples = 16 if QUICK else 48
    cy.use_denoising = True; cy.denoiser = "OPENIMAGEDENOISE"; cy.denoising_input_passes = "RGB_ALBEDO_NORMAL"; cy.denoising_prefilter = "ACCURATE"; cy.denoising_quality = "HIGH"
    cy.max_bounces = 8; cy.diffuse_bounces = 5; cy.glossy_bounces = 5; cy.transmission_bounces = 6; cy.transparent_max_bounces = 24; cy.volume_bounces = 0
    cy.caustics_reflective = False; cy.caustics_refractive = False; cy.sample_clamp_indirect = 8.0; cy.blur_glossy = 0.5; cy.pixel_filter_type = "BLACKMAN_HARRIS"; cy.filter_width = 1.35
    sc.render.film_transparent = True; sc.render.use_persistent_data = True; sc.render.threads_mode = "FIXED"; sc.render.threads = 2
    sc.render.image_settings.file_format = "OPEN_EXR"; sc.render.image_settings.color_mode = "RGBA"; sc.render.image_settings.color_depth = "32"
    w = bpy.data.worlds.new("studio"); sc.world = w
    if w.node_tree is None: w.use_nodes = True
    nt = w.node_tree; bg = next(n for n in nt.nodes if n.bl_idname == "ShaderNodeBackground"); a = sky(**env); h, wd = a.shape[:2]
    def env_node(a, name):
        im = bpy.data.images.new(name, wd, h, alpha=False, float_buffer=True, is_data=True); im.pixels.foreach_set(np.concatenate([a, np.ones((h, wd, 1), np.float32)], -1).ravel()); im.pack(); e = nt.nodes.new("ShaderNodeTexEnvironment"); e.image = im; return e.outputs[0]
    lp = nt.nodes.new("ShaderNodeLightPath"); mx = nt.nodes.new("ShaderNodeMix"); mx.data_type = "RGBA"; sock = lambda n, t, c: next(i for i in c if i.name == n and i.type == t)
    nt.links.new(lp.outputs["Is Glossy Ray"], sock("Factor", "VALUE", mx.inputs)); nt.links.new(env_node(a, "sky"), sock("A", "RGBA", mx.inputs)); nt.links.new(env_node(mirror_sky(a), "sky for mirrors"), sock("B", "RGBA", mx.inputs))
    nt.links.new(next(o for o in mx.outputs if o.type == "RGBA"), bg.inputs["Color"]); bg.inputs["Strength"].default_value = 1.0
    w.cycles.sampling_method = "MANUAL"; w.cycles.sample_map_resolution = 1024
    g = G("table"); g.bsdf(Base_Color=(0.62, 0.60, 0.58), Roughness=0.9, Specular_IOR_Level=0.1)
    s = 220.0; me = mesh_np("table", [(-s, -s, 0), (s, -s, 0), (s, s, 0), (-s, s, 0)], [(0, 1, 2, 3)], g.m, smooth=False); put(me, name="TABLE")
    return sc

def render(sc, W, H, spp, tag):
    sc.cycles.samples = spp; sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = W, H, 100
    path = f"/tmp/kit-{os.getpid()}-{tag}.exr"; sc.render.filepath = path; t = time.time(); bpy.ops.render.render(write_still=True)
    img = bpy.data.images.load(path); a = np.empty(W * H * 4, dtype=np.float32); img.pixels.foreach_get(a); bpy.data.images.remove(img); os.remove(path)
    return a.reshape(H, W, 4)[::-1].copy(), time.time() - t

def covered(things, x0, y1, p, W, H, pad=0.35):
    """The pixels the things can reach: left, top, right, bottom."""
    lo, hi = np.array([1e9, 1e9]), np.array([-1e9, -1e9])
    for o in things:
        if o.hide_render: continue
        c = np.array([list(v) for v in o.bound_box]); m = np.array(o.matrix_world); q = (c @ m[:3, :3].T + m[:3, 3])[:, :2]; lo = np.minimum(lo, q.min(0)); hi = np.maximum(hi, q.max(0))
    return max(0, int((lo[0] - pad - x0) * p)), max(0, int((y1 - hi[1] - pad) * p)), min(W, int(math.ceil((hi[0] + pad - x0) * p))), min(H, int(math.ceil((y1 - lo[1] + pad) * p)))

def aim(cam, x0, y1, p, l, t, r, b): cam.data.ortho_scale = (r - l) / p; cam.location = (x0 + (l + r) / 2 / p, y1 - (t + b) / 2 / p, 100)

def render_part(sc, cam, x0, y1, p, W, H, area, spp, tag, most=0.70e6, lap=20):
    """Renders area (pixels) of a W x H picture and returns the whole picture, empty elsewhere. The pixel grid is the same however it is cut up.
    Big pictures are done in pieces (less memory), and every finished piece is kept, so a run that is stopped goes on where it was."""
    l, t, r, b = (int(v) for v in area); out = np.zeros((H, W, 4), np.float32); nx, ny = 1, 1; spent = 0; box = WORK / "pieces"; box.mkdir(exist_ok=True); done = []
    while (r - l) / nx * (b - t) / ny > most: nx, ny = (nx + 1, ny) if (r - l) / nx >= (b - t) / ny else (nx, ny + 1)
    xs, ys = np.linspace(l, r, nx + 1).astype(int), np.linspace(t, b, ny + 1).astype(int)
    for j in range(ny):
        for i in range(nx):
            L_, T_, R_, B_ = max(l, int(xs[i]) - lap), max(t, int(ys[j]) - lap), min(r, int(xs[i + 1]) + lap), min(b, int(ys[j + 1]) + lap); f = box / f"{tag}-{W}x{H}-{spp}-{L_}-{T_}-{R_}-{B_}.npz"
            if nx * ny > 1 and f.exists(): z = np.load(f); a, dt = z["a"].astype(np.float32), float(z["dt"])
            else:
                aim(cam, x0, y1, p, L_, T_, R_, B_); a, dt = render(sc, R_ - L_, B_ - T_, spp, tag)
                if nx * ny > 1: np.savez(f, a=a.astype(np.float16 if a.max() < 6e4 else np.float32), dt=dt); print(f"    piece {j * nx + i + 1} of {nx * ny}: {dt:.0f} s", flush=True)
            done.append(f); spent += dt; out[ys[j]:ys[j + 1], xs[i]:xs[i + 1]] = a[ys[j] - T_:ys[j + 1] - T_, xs[i] - L_:xs[i + 1] - L_]
    for f in done: f.unlink(missing_ok=True)
    return out, spent

SHADOWS = {}
def shoot(name, box, ppc=PPC, spp=256, spp_shadow=48, meta=None, grade=None, to=None, noise=None, shadow_of=None, shadow_key=None, shadow_ppc=11, patch=None):
    """box: (left, bottom, right, top) of the picture in cm. Renders the object and its shadow, keeps both, writes the PNG.
    With to (a path), the picture goes there at exactly the size asked for and stays out of kit.json.
    patch: (earlier picture, box): only that part is rendered again, the rest is taken from the earlier picture."""
    if arg("--box"): box = tuple(float(v) for v in arg("--box").split(","))
    sc = bpy.context.scene; x0, y0, x1, y1 = box; k = 1.0 if to else SCALE or (0.5 if QUICK else 1.0); p = ppc * k
    W, H = int(round((x1 - x0) * p)), int(round((y1 - y0) * p)); W += W % 2; H += H % 2; cam = sc.objects.get("cam")
    if cam is None: cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); sc.collection.objects.link(cam); sc.camera = cam
    cd = cam.data; cd.type = "ORTHO"; cd.sensor_fit = "HORIZONTAL"; cd.clip_start = 1; cd.clip_end = 200; bpy.context.view_layer.update()
    things = [o for o in sc.objects if o.type == "MESH" and o.name != "TABLE"]; table = sc.objects["TABLE"]
    if SPP: spp = SPP
    elif QUICK and not to: spp, spp_shadow = 40, 32
    if noise: sc.cycles.adaptive_threshold, sc.cycles.adaptive_min_samples = noise
    table.visible_camera = False; table.is_shadow_catcher = False; had = WORK / f"{name}.npz"
    if "--keep-object" in sys.argv and had.exists(): O, t1 = np.load(had)["O"].astype(np.float32), 0.0
    elif patch:
        O = np.load(WORK / f"{patch[0]}.npz")["O"].astype(np.float32); q = patch[1]; area = (max(0, int((q[0] - x0) * p)), max(0, int((y1 - q[3]) * p)), min(W, int((q[2] - x0) * p)), min(H, int((y1 - q[1]) * p))); N_, t1 = render_part(sc, cam, x0, y1, p, W, H, area, spp, name)
        w = np.zeros((H, W), np.float32); w[area[1]:area[3], area[0]:area[2]] = 1; w = ndimage.gaussian_filter(ndimage.binary_erosion(w > 0, iterations=int(0.35 * p)).astype(np.float32), 0.11 * p)[..., None]; O = O * (1 - w) + N_ * w
    else: O, t1 = render_part(sc, cam, x0, y1, p, W, H, covered(things, x0, y1, p, W, H), spp, name)
    if shadow_key is not None and shadow_key in SHADOWS: S, t2 = SHADOWS[shadow_key], 0.0
    else:                                                  # the shadow needs shapes only: plain grey stand-ins, few bounces, and nothing that cannot reach the table
        vl = sc.view_layers[0]; cy = sc.cycles; was = [o.hide_render for o in things]; b0 = cy.max_bounces, cy.diffuse_bounces; q = max(1, int(round(ppc / shadow_ppc)))
        if not (grade or {}).get("glass"): vl.material_override = bpy.data.materials.get("stand-in") or G("stand-in").bsdf(Base_Color=(0.6, 0.6, 0.6), Roughness=0.8, Specular_IOR_Level=0.1); cy.max_bounces = cy.diffuse_bounces = 2
        for o in things: o.visible_camera = False; o.hide_render = o.hide_render or bool(shadow_of and o.name.split(".")[0] not in shadow_of)
        table.visible_camera = True; table.is_shadow_catcher = True; sw, sh = -(-W // q), -(-H // q); aim(cam, x0, y1, p, 0, 0, sw * q, sh * q)
        S, t2 = render(sc, sw, sh, spp_shadow, name + "-shadow"); vl.material_override = None; cy.max_bounces, cy.diffuse_bounces = b0; S = S[..., 3]
        S = np.asarray(Image.fromarray(np.clip(S, 0, 1).astype(np.float32), "F").resize((sw * q, sh * q), Image.BICUBIC))[:H, :W].copy()
        for o, h in zip(things, was): o.visible_camera = True; o.hide_render = h
        if shadow_key is not None: SHADOWS[shadow_key] = S
    FW, FH = int(round((x1 - x0) * ppc)), int(round((y1 - y0) * ppc)); FW += FW % 2; FH += FH % 2
    m = dict(name=name, ppc=p, full_ppc=ppc, full_size=[FW, FH], box=[x0, y1 - H / p, x0 + W / p, y1], seconds=round(t1 + t2, 1), spp=spp, **(meta or {})); m["grade"] = grade or {}
    if to: m["to"] = str(to)
    tag = "-quick" if (QUICK or k != 1 or arg("--box")) and not to else ""
    np.savez(WORK / f"{name}{tag}.npz", O=O.astype(np.float16 if O.max() < 6e4 else np.float32), S=S.astype(np.float16), meta=json.dumps(m))
    print(f"{name}{tag}: {W}x{H}, {spp} samples, object {t1:.0f} s, shadow {t2:.0f} s", flush=True); path = develop(name + tag)
    if not to and not arg("--box") and "macro" not in name: publish(name + tag)
    return path


# ====================================================================================================================
# the darkroom
EXPOSURE, SHADOW = 0.87, 0.86

def develop(tag):
    """Tone the saved light and write the cut-out."""
    z = np.load(WORK / f"{tag}.npz"); O, S, m = z["O"].astype(np.float64), z["S"].astype(np.float64), json.loads(str(z["meta"])); g = m.get("grade", {})
    H, W = O.shape[:2]; a = np.clip(O[..., 3], 0, 1); C = np.maximum(O[..., :3], 0) * EXPOSURE * g.get("exposure", 1.0)
    if g.get("glass"):
        lens = ndimage.binary_erosion((a > 0.004) & (a < 0.92), iterations=2).astype(float); w = np.maximum(ndimage.gaussian_filter(lens, 2.0), 1e-3); a = np.where(lens > 0, ndimage.gaussian_filter(a * lens, 2.0) / w, a)
    # a bright reflection on clear glass is light added to whatever is behind: give it the alpha it needs to be seen
    peak = C.max(-1); a2 = np.clip(np.maximum(a, np.minimum(peak / 1.02, 1.0)), 0, 1) if g.get("glass") else a
    rgb = C / np.maximum(a2, 1e-4)[..., None]; rgb = l2s(neutral(rgb))
    if g.get("contrast"): c = g["contrast"]; rgb = rgb + c * (rgb - 0.5) * rgb * (1 - rgb) * 2
    # shadow: the light that is missing, as black. Pages blend in sRGB, so the alpha is worked out there.
    s = np.asarray(Image.fromarray(np.clip(S, 0, 1).astype(np.float32), "F").resize((W, H), Image.BICUBIC)).astype(np.float64); s = np.clip(s, 0, 1)
    s = 1 - (1 - s) ** (1 / 2.2); s = np.clip((s - 0.012) / (1 - 0.012), 0, 1) * SHADOW * g.get("shadow", 1.0)
    e = max(8, int(g.get("feather", 0.045) * min(W, H))); ry = np.minimum(np.arange(H), np.arange(H)[::-1]); rx = np.minimum(np.arange(W), np.arange(W)[::-1])
    s = s * smoothstep(0, e, ry)[:, None] * smoothstep(0, e, rx)[None, :]
    out_a = a2 + s * (1 - a2); tint = np.array(g.get("shadow_rgb", (18, 7, 22))) / 255
    out = (rgb * a2[..., None] + tint * (s * (1 - a2))[..., None]) / np.maximum(out_a, 1e-6)[..., None]
    rng = np.random.default_rng(1); q = np.concatenate([out, out_a[..., None]], -1) * 255 + rng.uniform(-0.5, 0.5, (H, W, 1)) * np.array([1, 1, 1, 0.9])
    q[..., 3] = np.where(out_a < 0.002, 0, q[..., 3]); q[..., 3] = np.where(a > 0.998, 255, q[..., 3]); q = np.clip(np.round(q), 0, 255).astype(np.uint8); q[q[..., 3] == 0] = 0
    quick = tag.endswith("-quick"); path = Path(m["to"]) if m.get("to") else (WORK if quick else OUT) / f"{tag}.png"; path.parent.mkdir(parents=True, exist_ok=True); tmp = path.with_suffix(".part.png"); Image.fromarray(q, "RGBA").save(tmp, optimize=not m.get("to")); os.replace(tmp, path)
    ys, xs = np.where(a > 0.5); m["bbox"] = [int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1]; m["size"] = [W, H]
    (WORK / f"{tag}.json").write_text(json.dumps(m)); print(f"  wrote {path} {W}x{H}, thing at {m['bbox']}, edge alpha max {max(q[0, :, 3].max(), q[-1, :, 3].max(), q[:, 0, 3].max(), q[:, -1, 3].max())}", flush=True)
    return path

def publish(tag):
    """Hand a picture over: a rough one is enlarged to the size the final will have, so a page built on it does not move later."""
    m = json.loads((WORK / f"{tag}.json").read_text()); name = m["name"]; full = m.get("full_ppc", PPC); f = full / m["ppc"]; rough = tag.endswith("-quick"); book = OUT / "kit.json"
    kit = json.loads(book.read_text()) if book.exists() else dict(units="pixels; origin at the top left of each picture", light="from the upper left; shadows fall right and a little down", pictures={})
    if rough and kit["pictures"].get(name, {}).get("status") == "final" and "--force" not in sys.argv: print(f"  {name}: the final is already out, rough one not published"); return
    if rough:
        im = Image.open(WORK / f"{tag}.png"); a = np.asarray(im).astype(np.float64) / 255; pm = np.dstack([a[..., :3] * a[..., 3:], a[..., 3]]); W, H = m["full_size"]
        ch = [np.asarray(Image.fromarray(pm[..., i].astype(np.float32), "F").resize((W, H), Image.BICUBIC)) for i in range(4)]; al = np.clip(ch[3], 0, 1); rgb = np.stack(ch[:3], -1) / np.maximum(al, 1e-4)[..., None]; q = (np.clip(np.dstack([rgb, al]), 0, 1) * 255 + 0.5).astype(np.uint8); q[q[..., 3] == 0] = 0
        Image.fromarray(q, "RGBA").save(OUT / f"{name}.png", optimize=True)
    S = lambda v: [round(x * f, 1) if rough else x for x in v]; e = dict(file=f"{name}.png", status="rough" if rough else "final", size=m["full_size"] if rough else m["size"], px_per_cm=full, bbox=[int(round(v)) for v in S(m["bbox"])], bbox_is="left, top, right, bottom of the thing itself, without its shadow")
    x0, y0, x1, y1 = m["box"]; at = lambda c: [round((c[0] - x0) * full, 1), round((y1 - c[1]) * full, 1)]
    for k, v in m.get("points", {}).items(): e[k] = at(v)
    for k, v in m.get("lengths", {}).items(): e[k] = round(v * full, 1)
    for k, v in m.get("rects", {}).items(): (l, t), (r, b) = at((v[0], v[3])), at((v[2], v[1])); e[k] = dict(x=l, y=t, width=round(r - l, 1), height=round(b - t, 1))
    if m.get("note"): e["note"] = m["note"]
    if not rough: e["render_seconds"] = m["seconds"]; e["samples"] = m["spp"]
    kit["pictures"][name] = e; order = list(KIT); kit["pictures"] = dict(sorted(kit["pictures"].items(), key=lambda q: next((i for i, n in enumerate(ORDER) if n == q[0]), 99))); tmp = OUT / ".kit.json.part"; tmp.write_text(json.dumps(kit, indent=1) + "\n"); os.replace(tmp, book)
    print(f"  published {name} ({e['status']})", flush=True)

def on(path, colours=(MARIGOLD, LILAC), out=None, height=None, extra=None):
    """The cut-out laid on flat colours, side by side, for looking at."""
    im = Image.open(path).convert("RGBA")
    if height: im = im.resize((round(im.width * height / im.height), height), Image.LANCZOS)
    sheet = Image.new("RGB", (im.width * len(colours), im.height))
    for i, c in enumerate(colours): bg = Image.new("RGBA", im.size, c); bg.alpha_composite(im); sheet.paste(bg.convert("RGB"), (i * im.width, 0))
    out = out or WORK / (Path(path).stem + "-look.jpg"); sheet.save(out, quality=93); return out


# ====================================================================================================================
# putting food down: each new thing comes to rest on what is already there
class Heap:
    """Heights of everything so far, seen from above. Things are lowered onto it until they touch."""
    def __init__(self, base, half=15.0, step=0.04):
        self.h, self.s = half, step; self.n = int(round(2 * half / step)) + 1; ax = np.linspace(-half, half, self.n)
        self.X, self.Y = np.meshgrid(ax, ax, indexing="xy"); self.Z = base(self.X, self.Y)
    def ij(self, x, y): return (np.asarray(y) + self.h) / self.s, (np.asarray(x) + self.h) / self.s
    def at(self, x, y): i, j = self.ij(x, y); return self.Z[np.clip(np.round(i).astype(int), 0, self.n - 1), np.clip(np.round(j).astype(int), 0, self.n - 1)]
    def win(self, x, y, r):
        i, j = self.ij(x, y); k = int(math.ceil(r / self.s)) + 1; i0, i1, j0, j1 = max(0, int(i) - k), min(self.n, int(i) + k + 2), max(0, int(j) - k), min(self.n, int(j) + k + 2)
        return (slice(i0, i1), slice(j0, j1))
    def ball(self, x, y, r):
        """Height of the middle of a ball that touches down at x, y."""
        w = self.win(x, y, r); d2 = (self.X[w] - x) ** 2 + (self.Y[w] - y) ** 2; ok = d2 < r * r
        return float((self.Z[w][ok] + np.sqrt(r * r - d2[ok])).max())
    def add_ball(self, x, y, z, r):
        w = self.win(x, y, r); d2 = (self.X[w] - x) ** 2 + (self.Y[w] - y) ** 2; self.Z[w] = np.where(d2 < r * r, np.maximum(self.Z[w], z + np.sqrt(np.maximum(r * r - d2, 0))), self.Z[w])
    def roll(self, x, y, r, steps=14, step=0.07):
        z = self.ball(x, y, r)
        for _ in range(steps):
            best = min(((self.ball(x + step * math.cos(a), y + step * math.sin(a), r), a) for a in np.linspace(0, 2 * np.pi, 8, endpoint=False)), key=lambda q: q[0])
            if best[0] >= z - 1e-3: break
            z = best[0]; x += step * math.cos(best[1]); y += step * math.sin(best[1])
        return x, y, z
    def plate_on(self, px, py, pz, limit=0.7):
        """Lower a rigid thing given by points of its underside (relative to its middle). Returns its height and two slopes."""
        h = self.at(px[0] + px[1], py[0] + py[1]) - pz
        A = -np.stack([np.ones_like(px[1]), px[1], py[1]], 1); r = linprog([1, 0, 0], A_ub=A, b_ub=-h, bounds=[(None, None), (-limit, limit), (-limit, limit)], method="highs")
        return r.x
    def stamp(self, V):
        """Record a thing by a dense cloud of its points."""
        i, j = self.ij(V[:, 0], V[:, 1]); i, j = np.round(i).astype(int), np.round(j).astype(int); ok = (i >= 0) & (i < self.n) & (j >= 0) & (j < self.n)
        T = np.full_like(self.Z, -9.0); np.maximum.at(T, (i[ok], j[ok]), V[ok, 2]); T = ndimage.grey_closing(T, size=3); self.Z = np.maximum(self.Z, T)

def tilt(bx, by, spin=0.0, z=0.0, x=0.0, y=0.0, scale=1.0):
    """The placement of a flat thing whose plane rises by bx, by per cm, turned by spin about its own axis."""
    n = Vector((-bx, -by, 1)).normalized(); q = Vector((0, 0, 1)).rotation_difference(n); return Matrix.Translation((x, y, z)) @ q.to_matrix().to_4x4() @ Matrix.Rotation(spin, 4, "Z") @ Matrix.Diagonal((scale, scale, scale, 1))

def verts_of(me, M): v = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get("co", v); v = v.reshape(-1, 3); m = np.array(M); return v @ m[:3, :3].T + m[:3, 3]


# ====================================================================================================================
# food
RICE_SSS = float(arg('--ricesss', 0.18)); RICE_FAT = float(arg('--ricefat', 1.0)); RICE_SCALE = float(arg('--ricescale', 0.035)); RICE_COAT = float(arg('--ricecoat', 0.55))
def rice_material():
    g = G("rice"); r = g.rand(); o = g.shift(g.obj(), g.vec(r * 37.0, r * 11.0, 0.0))
    col = g.mix((0.925, 0.885, 0.790), (0.965, 0.950, 0.905), r); n = g.noise(g.scale(o, (0.7, 4.0, 4.0)), 3.0, 3, 0.6)
    return g.bsdf(Base_Color=g.mix(col, (0.985, 0.975, 0.945), n.to(0.45, 0.75)), Roughness=0.32, IOR=1.46, Subsurface_Weight=RICE_SSS, Subsurface_Radius=(1.0, 0.97, 0.92), Subsurface_Scale=RICE_SCALE,
                  Coat_Weight=RICE_COAT, Coat_Roughness=0.10, Normal=g.bump(g.noise(g.scale(o, (0.9, 6.0, 6.0)), 4.0, 3, 0.6), 0.18, 0.012))

GRAIN_R = 0.100                                            # half thickness of a grain of length 1 at the middle
def rice_grains(mat, kinds=20, seed=5):
    """Cooked long-grain rice: slender but swollen, a little bent, one end blunter than the other. Length 1."""
    rng = np.random.default_rng(seed); out = []
    for k in range(kinds):
        s = np.linspace(-1, 1, 27); s = np.sign(s) * (1 - (1 - np.abs(s)) ** 1.7); th = np.linspace(0, 2 * np.pi, 18, endpoint=False)
        p = rng.uniform(2.0, 3.2); rad = 0.106 * RICE_FAT * (np.clip(1 - np.abs(s) ** p, 0, 1) ** 0.60) * (1 + rng.uniform(-0.20, 0.20) * s) * (1 + 0.07 * np.sin(s * rng.uniform(3, 6) + rng.uniform(0, 6)))
        bend = rng.uniform(-0.05, 0.06); cx = 0.5 * s; cy = bend * (s ** 2 - 0.4) + rng.uniform(-0.014, 0.014) * np.sin(3 * s); cz = rng.uniform(-0.03, 0.03) * s ** 2
        ridge = 1 + 0.05 * np.cos(3 * th + rng.uniform(0, 6)) + 0.03 * np.cos(5 * th + rng.uniform(0, 6))
        P = np.stack([np.repeat(cx[:, None], 18, 1), cy[:, None] + rad[:, None] * np.cos(th) * ridge, cz[:, None] + 0.86 * rad[:, None] * np.sin(th) * ridge], -1)
        P = P + 0.010 * noise3(P * 1.0, 6.0, seed + k)[..., None]; out.append(surf(f"grain{k}", P, mat, wrap_v=True, flip=True))
    return out

BED = {}
def rice_bed(target, box, heap, step=0.12, drop=0.09):
    """The packed inside of the mound, so that the gaps between grains show more rice and not a dark hole."""
    x = np.arange(box[0], box[2], step); y = np.arange(box[1], box[3], step); XX, YY = np.meshgrid(x, y, indexing="ij"); H_ = np.array([[target(a, b) for b in y] for a in x]); H_ = ndimage.gaussian_filter(H_, 1.2); base = np.array([[heap.base(a, b) for b in y] for a in x])
    H_ = np.where(H_ > 0.30, H_ - drop + 0.05 * noise2(H_.shape, 40, 3, 2), -0.4); P = np.stack([XX, YY, base + H_], -1); g = G("rice bed")
    g.bsdf(Base_Color=(0.95, 0.925, 0.86), Roughness=0.5); me = surf("bed", P, g.m); BED.update(P=P, mat=g.m, ob=put(me, name="rice bed"))
    f = np.vectorize(lambda a, b: 0)                       # the bed holds the grains up
    i = np.clip(((heap.X - box[0]) / step), 0, len(x) - 1); j = np.clip(((heap.Y - box[1]) / step), 0, len(y) - 1); inside = (heap.X > box[0]) & (heap.X < box[2]) & (heap.Y > box[1]) & (heap.Y < box[3])
    top = ndimage.map_coordinates(P[..., 2], np.stack([i, j]), order=1); heap.Z = np.where(inside, np.maximum(heap.Z, top - 0.05), heap.Z)

def drop_grain(heap, grains, x, y, a, L, rng, objs, limit=0.40, sink=0.05, ceiling=None):
    s = np.linspace(-0.44, 0.44, 7) * L; rad = GRAIN_R * L * np.clip(1 - np.abs(s / (0.5 * L)) ** 2.8, 0.06, 1) ** 0.52; c, d = math.cos(a), math.sin(a)
    z = np.array([heap.ball(x + q * c, y + q * d, max(w, 0.045)) for q, w in zip(s, rad)]); best, sl = -1e9, 0.0
    for i in range(0, 4):
        for j in range(3, 7):
            v = z[3] if i == j else (z[i] * s[j] - z[j] * s[i]) / (s[j] - s[i])
            if v > best: best = v; sl = 0.0 if i == j else (z[j] - z[i]) / (s[j] - s[i])
    sl = float(np.clip(sl, -limit, limit)); h = float(np.sort(z - sl * s)[-2]) - sink
    if ceiling is not None and h > ceiling: return False
    for q in np.linspace(-0.46, 0.46, 11) * L: heap.add_ball(x + q * c, y + q * d, h + sl * q, max(0.045, GRAIN_R * L * max(0.0, 1 - abs(q / (0.5 * L)) ** 2.8) ** 0.52))
    q = Vector((1, 0, 0)).rotation_difference(Vector((c, d, sl)).normalized()); M = Matrix.Translation((x, y, h)) @ q.to_matrix().to_4x4() @ Matrix.Rotation(rng.uniform(0, 6.28), 4, "X") @ Matrix.Diagonal((L, L ** 0.6 * rng.uniform(0.88, 1.10), L ** 0.6 * rng.uniform(0.88, 1.06), 1))
    objs.append(put(grains[rng.integers(len(grains))], matrix=M, name="rice")); return True

def pile_rice(heap, grains, target, box, n, rng, length=(0.60, 1.12), keep=None):
    """Drop grains one by one wherever the mound is still lower than wanted."""
    objs = []; tries = 0; x0, y0, x1, y1 = box
    while len(objs) < n and tries < n * 16:
        tries += 1; x, y = rng.uniform(x0, x1), rng.uniform(y0, y1); want = target(x, y); b = heap.base(x, y)
        if want <= 0.02 or heap.at(x, y) - b > want: continue
        L = rng.triangular(length[0], 0.98, length[1]); a = rng.uniform(0, 2 * np.pi)
        if keep and not (keep(x + 0.5 * L * math.cos(a), y + 0.5 * L * math.sin(a), rng) and keep(x - 0.5 * L * math.cos(a), y - 0.5 * L * math.sin(a), rng)): continue
        drop_grain(heap, grains, x, y, a, L, rng, objs, ceiling=b + want + 0.35)
    return objs

def pea_material():
    g = G("pea"); r = g.rand(); o = g.shift(g.obj(), g.vec(r * 19.0, r * 7.0, r * 3.0))
    c = g.ramp(r, [(0.0, lin("#557C1F")), (0.35, lin("#6C942C")), (0.7, lin("#7FA339")), (1.0, lin("#97B44D"))]); n = g.noise(o, 1.6, 4, 0.6)
    return g.bsdf(Base_Color=g.mix(c, g.mix(c, lin("#BCCB74"), 0.6), n.to(0.48, 0.8)), Roughness=0.3, IOR=1.45, Subsurface_Weight=0.5, Subsurface_Radius=(0.6, 1.0, 0.18), Subsurface_Scale=0.10,
                  Coat_Weight=0.6, Coat_Roughness=0.10, Normal=g.bump(g.noise(o, 4.5, 4, 0.55, 0.6), 0.30, 0.04))

def pea_meshes(mat, kinds=12, seed=3):
    """Cooked peas: nearly round, softly dented and creased. Radius 1."""
    rng = np.random.default_rng(seed); out = []; u = np.linspace(0, np.pi, 49); v = np.linspace(0, 2 * np.pi, 80, endpoint=False); U, V = np.meshgrid(u, v, indexing="ij"); D = np.stack([np.sin(U) * np.cos(V), np.sin(U) * np.sin(V), np.cos(U)], -1)
    for k in range(kinds):
        r = 1 + 0.045 * noise3(D, 0.9, seed + 10 * k, 2) + 0.016 * noise3(D, 3.0, seed + 10 * k + 1, 2)
        for _ in range(rng.integers(1, 4)):
            d = rng.normal(size=3); d /= np.linalg.norm(d); r = r - rng.uniform(0.06, 0.17) * np.exp(-((1 - D @ d) / rng.uniform(0.05, 0.16)))
        for _ in range(rng.integers(1, 4)):                # creases in the skin
            d = rng.normal(size=3); d /= np.linalg.norm(d); e = np.cross(d, rng.normal(size=3)); e /= np.linalg.norm(e); q = D @ e + 0.12 * noise3(D, 1.4, seed + 10 * k + 5, 2)
            r = r - rng.uniform(0.02, 0.055) * np.exp(-(q / 0.05) ** 2) * smoothstep(rng.uniform(0.3, 0.7), 0.97, D @ d)
        out.append(surf(f"pea{k}", D * r[..., None] * np.array([1, 1, rng.uniform(0.90, 1.0)]), mat, wrap_v=True))
    return out

BOUND = [None]
def in_bounds(x, y): return BOUND[0] is None or BOUND[0](x, y)
def drop_peas(heap, meshes, spots, rng, size=(0.40, 0.49), roll=14, top=None):
    objs = []
    for x, y in spots:
        r = rng.uniform(*size); x, y, z = heap.roll(x, y, r, steps=roll)
        if top is not None and z + r - heap.base(x, y) > top: continue
        if not in_bounds(x, y): continue
        heap.add_ball(x, y, z, r); objs.append(put(meshes[rng.integers(len(meshes))], (x, y, z - 0.01), tuple(rng.uniform(0, 6.28, 3)), r, name="pea"))
    return objs

def polar(nr, na, pack=1.0): return np.meshgrid(np.linspace(0, 1, nr) ** pack, np.linspace(0, 2 * np.pi, na, endpoint=False), indexing="ij")
def wave(th, seed, terms, amp):                            # a wobble that closes on itself
    rng = np.random.default_rng(seed); return sum(amp / (1 + 0.35 * i) * np.sin(k * th + rng.uniform(0, 6.28)) * rng.uniform(0.6, 1.2) for i, k in enumerate(terms))

def carrot_coins(kinds=5, seed=2):
    """Slices of boiled carrot, radius 1, thickness 0.38: a paler, star-edged core, fine rays, a darker skin."""
    g = G("carrot"); r = g.rand(); c = g.attr("col", "Color"); o = g.obj(); n = g.noise(g.shift(o, g.vec(r * 9.0, r * 5.0)), 5.0, 4, 0.6)
    g.bsdf(Base_Color=g.mix(c, g.mix(c, lin("#E46A10"), 0.55), n.to(0.42, 0.75)), Roughness=0.46, IOR=1.40, Subsurface_Weight=0.55, Subsurface_Radius=(1.0, 0.34, 0.07), Subsurface_Scale=0.13, Coat_Weight=0.14, Coat_Roughness=0.24,
           Normal=g.bump(g.noise(g.shift(o, g.vec(r * 9.0, r * 5.0)), 9.0, 4, 0.6), 0.30, 0.03)); out = []
    T = 0.19
    for k in range(kinds):
        s = seed + 31 * k; prof = [(q, T) for q in np.linspace(0, 0.90, 44)] + [(0.90 + 0.10 * math.sin(a), T - 0.10 + 0.10 * math.cos(a)) for a in np.linspace(0.1, math.pi / 2, 9)] + [(1.0, q) for q in np.linspace(T - 0.14, -T + 0.12, 4)] + [(0.90 + 0.10 * math.cos(a), -T + 0.10 - 0.10 * math.sin(a)) for a in np.linspace(0.2, math.pi / 2, 6)] + [(0.5, -T), (0, -T)]
        p = np.array(prof); th = np.linspace(0, 2 * np.pi, 180, endpoint=False); rr, zz = p[:, :1], p[:, 1:]; RR, TH = np.broadcast_arrays(rr, th[None]); out_r = 1 + wave(th, s, (2, 3, 5), 0.028)
        rc = 0.45 + wave(th, s + 1, (2, 3, 5, 9), 0.022); rays = noise2((8, 180), 60, s + 2, 2)[4]; rays = (rays + np.roll(rays, 90)) * 0.5; q = RR / rc[None]
        core, ring, flesh, skin = (np.array(lin(h)) for h in ("#F39A35", "#F7AE50", "#EC7C1E", "#D4600F")); m1 = smoothstep(0.86, 1.0, q)[..., None]; m2 = smoothstep(1.0, 1.16, q)[..., None]; m3 = smoothstep(0.90, 1.0, RR)[..., None]
        col = core * (1 - m1) + ring * m1; col = col * (1 - m2) + flesh * m2; col = col * (1 - m3) + skin * m3; col = col * (1 + 0.10 * rays[None, :, None] * smoothstep(0.1, 0.5, RR)[..., None])
        top = np.arange(len(p))[:, None] < 44; relief = 0.007 * np.exp(-((q - 1.02) / 0.12) ** 2) - 0.012 * (1 - smoothstep(0.5, 0.95, q)) + 0.006 * rays[None] * smoothstep(0.1, 0.5, RR)
        P = np.stack([RR * out_r * np.cos(TH), RR * out_r * np.sin(TH), np.broadcast_to(zz, RR.shape) + relief * top], -1); P[..., 2] += 0.02 * noise3(P * np.array([1, 1, 0]), 0.9, s + 3, 2)
        out.append(surf(f"coin{k}", P, g.m, wrap_v=True, attrs=dict(col=np.clip(col, 0, 1))))
    return out

def tomato_skin():
    g = G("tomato"); o = g.obj(); n = g.noise(o, 1.4, 3, 0.55); c = g.mix(lin("#B81309"), lin("#D42A10"), n.to(0.35, 0.7)); sc = g.attr("scar")
    return g.bsdf(Base_Color=g.mix(c, lin("#8A6A35"), sc), Roughness=0.16, IOR=1.48, Subsurface_Weight=0.35, Subsurface_Radius=(1.0, 0.16, 0.06), Subsurface_Scale=0.16, Coat_Weight=0.7, Coat_Roughness=0.05,
                  Normal=g.bump(g.noise(o, 2.2, 2), 0.10, 0.05))

def tomato_half(mat, name, seed=1, rooms=3):
    """Half a cherry tomato, cut side up, radius 1: skin, flesh wall, rooms of clear jelly with seeds, pale heart."""
    rng = np.random.default_rng(seed); RR, TH = polar(110, 300, 0.85); outline = 1 + wave(TH[0], seed, (2, 3), 0.02); X_, Y_ = RR * np.cos(TH), RR * np.sin(TH)
    sect = 2 * np.pi / rooms; off = rng.uniform(0, 6.28); d = -9.0 * np.ones_like(RR); wob = 0.02 * noise3(np.stack([X_, Y_, 0 * X_], -1), 2.2, seed, 2)
    for k in range(rooms):                                 # distance inside each room, rounded at the corners
        a = (TH - off - k * sect + np.pi) % (2 * np.pi) - np.pi; half = sect / 2 - 0.02; e1 = 0.775 - RR; e2 = RR - (0.24 if rooms > 2 else 0.17); e3 = RR * np.sin(np.clip(half - np.abs(a), -1.5, 1.5)) - 0.062
        stack = np.stack([e1, e2, e3]); kk = 22.0; d = np.maximum(d, -np.log(np.exp(-kk * stack).sum(0)) / kk)
    d = d + wob; room = smoothstep(-0.012, 0.035, d); z = -0.085 * smoothstep(-0.02, 0.10, d) + 0.03 * smoothstep(0.9, 1.0, RR) * 0
    skin, wall, wall2, heart, jelly, jelly2, seedc = (np.array(lin(h)) for h in ("#A8140A", "#DB3A20", "#EB6B49", "#F3B08C", "#C2310F", "#DE6A22", "#E9CB84"))
    fib = noise3(np.stack([X_, Y_, 0 * X_], -1), 3.5, seed + 4, 3)
    col = wall + (wall2 - wall) * np.clip(1 - smoothstep(0.60, 0.92, RR) + 0.35 * fib, 0, 1)[..., None]; col = col + (heart - col) * (0.85 * (1 - smoothstep(0.03, 0.30, RR + 0.05 * fib)))[..., None]
    jl = jelly + (jelly2 - jelly) * np.clip(0.5 + 0.7 * noise3(np.stack([X_, Y_, 0 * X_], -1), 2.4, seed + 6, 2), 0, 1)[..., None]
    for k in range(rooms):
        n = 7 if rooms == 3 else 9
        for j in range(n):
            f = (j + 0.5) / n - 0.5; a = off + k * sect + f * (sect - 0.42); rr = 0.50 + (0.13 if j % 2 else -0.06) + rng.uniform(-0.03, 0.03); cx, cy = rr * math.cos(a), rr * math.sin(a); ta = a + rng.uniform(-0.5, 0.5)
            u = (X_ - cx) * math.cos(ta) + (Y_ - cy) * math.sin(ta); w = -(X_ - cx) * math.sin(ta) + (Y_ - cy) * math.cos(ta); q = np.sqrt((u / 0.125) ** 2 + (w / (0.068 * (1 + 0.35 * u / 0.125))) ** 2); sd = 1 - smoothstep(0.72, 1.05, q)
            halo = np.exp(-(np.maximum(q - 1, 0) / 0.5) ** 2); jl = jl + (jelly2 * 1.25 - jl) * (0.55 * halo)[..., None]; jl = jl + (seedc * rng.uniform(0.85, 1.05) - jl) * (0.85 * sd)[..., None]; z = z + 0.05 * np.sqrt(np.clip(1 - q * q, 0, 1)) * room + 0.018 * halo * room
    col = col + (jl - col) * room[..., None]; m = smoothstep(0.955, 0.985, RR)[..., None]; col = col + (skin - col) * m
    z = z + 0.012 * fib * (1 - room) - 0.05 * smoothstep(0.95, 1.0, RR) ** 2; g = G("tomato cut"); wet = g.attr("room")
    g.bsdf(Base_Color=g.attr("col", "Color"), Roughness=wet.to(0, 1, 0.26, 0.07), IOR=1.42, Subsurface_Weight=0.45, Subsurface_Radius=(1.0, 0.22, 0.08), Subsurface_Scale=0.12, Coat_Weight=0.8, Coat_Roughness=0.06, Normal=g.bump(g.noise(g.obj(), 7.0, 3, 0.6), 0.16, 0.02))
    P = np.stack([RR * outline * np.cos(TH), RR * outline * np.sin(TH), z], -1); cut = surf(name + "-cut", P, g.m, wrap_v=True, flip=False, attrs=dict(col=np.clip(col, 0, 1), room=room))
    u = np.linspace(math.pi / 2, math.pi, 40)[:, None]; th = TH[0][None]; B = np.stack([np.sin(u) * outline * np.cos(th), np.sin(u) * outline * np.sin(th), (0.92 * np.cos(u) - 0.05) * np.ones_like(th)], -1)
    return cut, surf(name + "-skin", B, mat, wrap_v=True)

def tomato_dome(mat, name, seed=1):
    """The other half, skin side up, with the little scar where the stalk was."""
    u = np.linspace(0, math.pi / 2, 60)[:, None]; th = np.linspace(0, 2 * np.pi, 120, endpoint=False)[None]; out = 1 + wave(th[0], seed, (2, 3, 5), 0.02)
    z = 0.93 * np.cos(u) - 0.10 * np.exp(-(u / 0.13) ** 2); P = np.stack([np.sin(u) * out * np.cos(th), np.sin(u) * out * np.sin(th), z * np.ones_like(th)], -1); scar = np.exp(-((u + 0.02 * np.sin(5 * th)) / 0.085) ** 4) * np.ones_like(th)
    return surf(name, P, mat, wrap_v=True, attrs=dict(scar=scar))

def leaf_material(dark="#2F6B1C", light="#5C9A32", name="leaf"):
    g = G(name); v = g.attr("vein"); n = g.noise(g.obj(), 1.3, 3); c = g.mix(lin(dark), lin(light), (n + g.rand() * 0.35 - 0.15).to(0.35, 0.75))
    return g.bsdf(Base_Color=g.mix(c, lin("#A9C678"), v * 0.55), Roughness=0.36, IOR=1.45, Thin_Wall=True, Subsurface_Weight=0.32, Coat_Weight=0.25, Coat_Roughness=0.2, Normal=g.bump(v * -1.0 + g.noise(g.obj(), 6.0, 3) * 0.6, 0.35, 0.03))

def herb_leaf(mat, name, seed=1, lobes=3, spread=100, size=1.0):
    """One leaflet of flat parsley or coriander: a fan from its stalk, cut into lobes, each lobe toothed. Points along +x."""
    rng = np.random.default_rng(seed); F = R(spread); n = 260; f = np.linspace(-1, 1, n); q = (f + 1) / 2 * lobes; k = np.floor(np.clip(q, 0, lobes - 1e-6)); u = q - k                    # u across each lobe
    big = np.sin(np.pi * u) ** 0.42; teeth = 3; tq = u * teeth; tu = tq - np.floor(np.clip(tq, 0, teeth - 1e-6)); small = np.sin(np.pi * np.clip(tu, 0, 1)) ** 0.5
    env = (np.cos(f * R(62)) ** 0.75) * (1 + 0.05 * rng.normal(size=lobes)[k.astype(int)]); r = size * env * (0.48 + 0.52 * big) * (0.86 + 0.14 * small); r = ndimage.gaussian_filter1d(r, 1.2)
    ang = f * F * 0.5 * (1.0 + 0.0 * f); t = np.linspace(0, 1, 36)[:, None]; a = ang[None] * (0.55 + 0.45 * t) ; rr = t * r[None]; x, y = rr * np.cos(a), rr * np.sin(a)
    mid = np.abs(u - 0.5)[None]; vein = np.exp(-(mid * (0.25 + t) / 0.035) ** 2) * (1 - 0.6 * t); sub = np.exp(-((np.abs(tu - 0.5)[None]) * (0.2 + t) / 0.09) ** 2) * smoothstep(0.45, 0.8, t) * 0.45
    z = 0.10 * size * (mid * 2) ** 1.5 * t * 1.2 - 0.16 * size * (t ** 2) * rng.uniform(0.2, 1.1) + 0.05 * size * np.sin(ang * 7 + rng.uniform(0, 6))[None] * t ** 2 + 0.03 * noise3(np.stack([x, y, 0 * x], -1), 1.7 / size, seed, 2) * t
    return surf(name, np.stack([x, y, z], -1), mat, attrs=dict(vein=np.clip(vein + sub, 0, 1)))

def sprig(mat, stem_mat, at, turn, z, size=1.7, seed=1, tiltv=(0.0, 0.0)):
    """A stalk with three leaflets."""
    rng = np.random.default_rng(seed); M = tilt(*tiltv, spin=turn, z=z, x=at[0], y=at[1]); objs = []
    path = smooth_path([(-2.1, -0.35, -0.12), (-1.2, -0.08, 0.02), (-0.4, 0.0, 0.05), (0.15, 0.0, 0.05)], 30); objs.append(put(tube("stalk", path * size / 1.7, np.linspace(0.075, 0.045, 30), stem_mat, 12), matrix=M))
    for k, (px, py, a, s) in enumerate([(0.12, 0, 0.0, 1.0), (-0.45, 0.05, 1.25, 0.86), (-0.50, -0.05, -1.2, 0.90)]):
        a += rng.uniform(-0.15, 0.15); d = Vector((math.cos(a), math.sin(a), 0)); b = Vector((px, py, 0.05)); e = b + d * 0.32
        objs.append(put(tube("stalklet", smooth_path([b, (b + e) / 2 + Vector((0, 0, 0.03)), e], 10), 0.035, stem_mat, 8), matrix=M))
        objs.append(put(herb_leaf(mat, f"leaf{seed}-{k}", seed * 7 + k, 3, 118, size * s * rng.uniform(0.92, 1.05)), matrix=M @ Matrix.Translation(e + Vector((0, 0, 0.02 * k))) @ Matrix.Rotation(a, 4, "Z") @ Matrix.Rotation(rng.uniform(-0.25, 0.25), 4, "X") @ Matrix.Rotation(rng.uniform(-0.25, 0.05), 4, "Y")))
    return objs


# ====================================================================================================================
# steel
def steel(rough=0.16):
    g = G("steel"); o = g.obj(); n = g.noise(g.scale(o, (9.0, 0.7, 9.0)), 6.0, 4, 0.6); w = g.noise(o, 0.5, 2)
    return g.bsdf(Base_Color=(0.74, 0.735, 0.725), Metallic=1.0, Roughness=n.to(0.3, 0.7, rough * 0.9, rough * 1.12), Normal=g.bump(w, 0.03, 0.02))

def cutlery(kind, mat, L=19.0):
    """A plain modern fork or spoon, lying on the table with its handle end at y = 0 and its tip at y = L."""
    fork = kind == "fork"; wy = smooth_path([(0.0, 0.62), (0.35, 0.93), (1.3, 1.02), (3.5, 0.92), (7.0, 0.62), (10.0, 0.40), (11.8, 0.33), (12.9, 0.36), (13.6, 0.50)], 300); y = np.r_[np.linspace(0, 0.8, 70) ** 1.0 * (np.linspace(0, 1, 70) ** 0.6), np.linspace(0.81, L - 0.9, 620), L - 0.9 * (1 - np.linspace(0, 1, 90)[1:]) ** 1.8]; y = np.unique(np.clip(y, 0, L))
    end = np.sqrt(np.clip(1 - (1 - np.clip(y / 0.85, 0, 1)) ** 2.4, 0, 1)); w = np.interp(y, wy[:, 0], wy[:, 1]); w = np.maximum(w, 0.0); w = np.where(y < 0.85, np.interp(0.85, wy[:, 0], wy[:, 1]) * end, w)
    if fork:
        root, head = L - 4.55, smoothstep(L - 6.35, L - 4.75, y); w = np.where(y > 11.8, 0.33 + (1.25 - 0.33) * head - 0.06 * smoothstep(L - 4.5, L, y), w); c = w * 0.505; h = np.zeros_like(y); q = np.clip((y - root) / 0.17, 0, 1); h = 0.150 * np.sqrt(1 - (1 - q) ** 2) + 0.045 * smoothstep(root, L, y); h = np.where(y <= root, 0, h)
        mids = [-(w + c) / 2, -c / 2, c / 2, (w + c) / 2]; edges = [(-w, -c - h), (-c + h, -h), (h, c - h), (c + h, w)]; tip = np.sqrt(np.clip(1 - np.clip((y - (L - 0.34)) / 0.34, 0, 1) ** 2.2, 0, 1)); strips = []
        for a, b in edges: m = (a + b) / 2; strips.append((m + (a - m) * tip, m + (b - m) * tip))
    else:
        yc, A, B, k = L - 2.95, 2.95, 1.98, 0.16; t = np.clip((y - yc) / A, -1, 1); egg = B * np.sqrt(np.clip((1 - t * t) / (1 + k * t), 0, 1)); nk = np.where(y > 11.8, 0.33 * (1 - smoothstep(13.4, 15.0, y)), w); w = np.where(y > 11.8, np.log(np.exp(7 * nk) + np.exp(7 * egg) - 1) / 7, w); strips = [(-w, w)]
    n = 21 if fork else 61; f = 0.5 - 0.5 * np.cos(np.linspace(0, np.pi, n)); Xs = np.concatenate([a[:, None] + (b - a)[:, None] * f[None] for a, b in strips], 1); Ys = np.repeat(y[:, None], Xs.shape[1], 1)
    rim = np.concatenate([np.stack([e, y], 1) for i, (a, b) in enumerate(strips) for j, e in enumerate((a, b)) if True])
    if fork:                                               # the seams between tines are not edges until the slots open
        keep = np.concatenate([(np.ones_like(y, bool) if (i, j) in ((0, 0), (3, 1)) else y > root) for i in range(4) for j in range(2)]); rim = rim[keep]
    from scipy.spatial import cKDTree
    D = cKDTree(rim).query(np.stack([Xs.ravel(), Ys.ravel()], 1))[0].reshape(Xs.shape)
    side = smooth_path([(0, 0.16), (1.5, 0.22), (4.5, 0.62), (8.0, 1.12), (10.6, 1.28), (12.2, 1.12), (13.4, 0.72), (14.6, 0.34), (16.0, 0.24), (17.6, 0.50), (19.0, 1.02)] if fork else [(0, 0.16), (1.5, 0.22), (4.5, 0.62), (8.0, 1.12), (10.6, 1.30), (12.2, 1.22), (13.4, 1.02), (14.6, 0.98), (16.0, 0.98), (17.6, 1.00), (19.0, 1.06)], 400)
    zc = np.interp(y / L * 19.0, side[:, 0], side[:, 1])[:, None]; edge = np.sqrt(np.clip(1 - (1 - np.clip(D / 0.085, 0, 1)) ** 2, 0, 1)); T = 0.105 + 0.03 * np.exp(-((y - 11.5) / 2.0) ** 2)[:, None]
    dome = 0.10 * (1 - np.clip(np.abs(Xs) / np.maximum(w, 0.05)[:, None], 0, 1) ** 2) * (1 - smoothstep(12.6, 14.0, y))[:, None]
    if fork: zc = zc + 0.10 * (np.abs(Xs) / 1.25) ** 2 * smoothstep(12.8, 14.4, y)[:, None]
    else:
        t = (Ys - yc) / A; q2 = np.clip(t * t + (Xs / B) ** 2 * (1 + k * np.clip(t, -1, 1)), 0, 1); zc = zc - 0.86 * (1 - q2) ** 0.85 * smoothstep(12.9, 14.2, Ys)
    top, bot = zc + T * edge + dome * edge, zc - T * edge; nx = Xs.shape[1]; V = np.concatenate([np.stack([Xs, Ys, top], -1).reshape(-1, 3), np.stack([Xs, Ys, bot], -1).reshape(-1, 3)]); F = []
    for i in range(len(strips)):
        G_ = grid_faces(len(y), n); r, cidx = G_ // n, G_ % n; F.append(r * nx + i * n + cidx)
    F = np.concatenate(F); F = np.concatenate([F[:, ::-1], F + len(V) // 2]); me = mesh_np(kind, V, F, mat); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=2e-4); bmesh.ops.dissolve_degenerate(bm, edges=bm.edges[:], dist=1e-5); bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = True
    return me


# ====================================================================================================================
# 1. the plate
PLATE_TOP = [(0, 0.50), (3.0, 0.50), (6.5, 0.505), (8.5, 0.53), (9.2, 0.62), (9.65, 0.90), (10.0, 1.32), (10.35, 1.66), (10.9, 1.86), (12.0, 2.06), (13.05, 2.26)]
PLATE_EDGE = [(13.32, 2.30), (13.46, 2.25), (13.50, 2.15), (13.42, 2.06), (13.2, 2.00), (11.4, 1.60), (10.6, 1.25), (9.9, 0.66), (9.45, 0.3), (9.32, 0.06), (9.18, 0.0), (8.98, 0.02), (8.85, 0.18), (8.2, 0.22), (4, 0.22), (0, 0.22)]
_PT = smooth_path(PLATE_TOP + PLATE_EDGE[:1], 300)
def plate_z(x, y): r = np.hypot(x, y); return np.where(r < 13.32, np.interp(r, _PT[:, 0], _PT[:, 1]), 0.0)

def porcelain(line=True, smear=None):
    g = G("porcelain"); o = g.obj(); x, y, z = g.xyz(o); r = ((x * x + y * y) ** 0.5); base = lin((246, 245, 241)); rough = 0.11; col = base
    if line:
        w = g.noise(o, 0.55, 2) * 0.05 + 0.055; d = (r - (12.62 + (g.noise(o, 0.12, 1) - 0.5) * 0.05)).abs(); band = 1.0 - d.to(w, w + 0.028, smooth=True)
        col = g.mix(col, g.mix(lin(VIOLET), lin("#4A2A66"), g.noise(o, 1.4, 3).to(0.45, 0.8)), band)
    h = g.noise(o, 0.35, 2, 0.4) * 1.0; nrm = g.bump(h, 0.10, 0.10)
    if smear is not None:
        uv = g.scale(o, (1 / 27.0, 1 / 27.0, 1.0), (0.5, 0.5, 0)); t = g.image(np.dstack([smear["alpha"], smear["thick"], smear["alpha"] * 0]), uv, data=True); a, th, _ = g.xyz(t); c = g.image(smear["rgb"], uv)
        col = g.mix(col, c, a); rough = a.to(0.0, 0.5, 0.11, 0.24); nrm = g.bump(th, 0.55, 0.10, nrm)
    return g.bsdf(Base_Color=col, Roughness=rough, IOR=1.52, Subsurface_Weight=0.12, Subsurface_Radius=(1.0, 0.9, 0.8), Subsurface_Scale=0.12, Normal=nrm)

def dish(smear=None): return put(lathe("plate", PLATE_TOP + PLATE_EDGE, porcelain(smear=smear), seg=512, n=520), name="plate")

def paint_smear(strokes, drops, seed=4, n=1536):
    """What is left of a light sauce: wipes of a fork and a last few drops, as a picture 27 cm wide laid over the plate.
    A stroke: (points, half width, strength, streaks). A drop: (x, y, radius, strength)."""
    from scipy.spatial import cKDTree
    ax = (np.arange(n) + 0.5) / n * 27 - 13.5; X_, Y_ = np.meshgrid(ax, -ax); T = np.zeros((n, n)); rng = np.random.default_rng(seed); cloud = noise2((n, n), 9, seed, 5, 0.6); fine = noise2((n, n), 60, seed + 1, 3, 0.6)
    for si, (pts, half, amp, streak) in enumerate(strokes):
        p = smooth_path(pts, 500); m = (X_ > p[:, 0].min() - 2 * half) & (X_ < p[:, 0].max() + 2 * half) & (Y_ > p[:, 1].min() - 2 * half) & (Y_ < p[:, 1].max() + 2 * half); q = np.stack([X_[m], Y_[m]], 1); d, i = cKDTree(p).query(q); t = np.gradient(p, axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True)
        side = t[i, 0] * (q[:, 1] - p[i, 1]) - t[i, 1] * (q[:, 0] - p[i, 0]); s = i / 499.0; v = side / half; lines = rng.uniform(-1, 1, 64); grid = np.interp((v + 1.6) / 3.2 * 63, np.arange(64), ndimage.gaussian_filter1d(lines, 0.7))
        prof = np.exp(-np.abs(v) ** 3.2) * smoothstep(0.0, 0.10, s) * (1 - smoothstep(0.45, 1.0, s + 0.28 * grid)); T[m] += amp * prof * np.clip(0.55 + streak * grid + 0.5 * cloud[m] + 0.18 * fine[m], 0, None)
    for x, y, r, amp in drops:
        d = np.maximum(np.hypot(X_ - x, (Y_ - y) * rng.uniform(0.85, 1.15)) / r + 0.10 * fine, 0); T += amp * np.clip(1 - d ** 2.2, 0, 1) ** 0.6
    a = 1 - np.exp(-1.5 * T); k = np.clip(T / 1.3, 0, 1)[..., None]; thin, mid, thick = (np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]) for h in ("#F9D662", "#EFB53A", "#CC8420")); rgb = np.where(k < 0.5, thin + (mid - thin) * k * 2, mid + (thick - mid) * (k * 2 - 1))
    return dict(alpha=a.astype(np.float32), thick=ndimage.gaussian_filter(np.clip(T, 0, 1.5), 1.5).astype(np.float32), rgb=rgb.astype(np.float32))

def settle_coin(heap, meshes, x, y, r, rng, thick=0.19, spin=None, k=None):
    a = np.linspace(0, 2 * np.pi, 28, endpoint=False); px = np.r_[0, 0.5 * r * np.cos(a[::3]), 0.96 * r * np.cos(a)]; py = np.r_[0, 0.5 * r * np.sin(a[::3]), 0.96 * r * np.sin(a)]; h, bx, by = heap.plate_on((x, px), (y, py), -thick * r * np.ones_like(px), limit=0.62)
    me = meshes[rng.integers(len(meshes)) if k is None else k]; M = tilt(bx, by, rng.uniform(0, 6.28) if spin is None else spin, h - 0.02, x, y, r); heap.stamp(verts_of(me, M)); return put(me, matrix=M, name="coin")

def settle_half(heap, parts, x, y, r, rng, lean=(0.0, 0.0), spin=0.0, dome=False):
    u, v = np.meshgrid(np.linspace(0, 1, 9), np.linspace(0, 2 * np.pi, 24, endpoint=False)); px, py = (0.98 * r * u * np.cos(v)).ravel(), (0.98 * r * u * np.sin(v)).ravel()
    under = np.zeros_like(px) if dome else (-0.92 * r * np.sqrt(np.clip(1 - u ** 2, 0, 1)) - 0.05 * r).ravel()
    under = under + lean[0] * px + lean[1] * py; h = float((heap.at(x + px, y + py) - under).max()) if not dome else float(np.percentile(heap.at(x + px, y + py), 70)); M = tilt(lean[0], lean[1], spin, h - 0.03, x, y, r)
    for me in parts: heap.stamp(verts_of(me, M)); put(me, matrix=M, name="tomato")

def middle(y): return 0.13 * math.sin(y * 1.3 + 0.6) + 0.08 * math.sin(y * 3.7 + 2.0) - 0.10       # the line the meal stops at

def serve(heap, rng, half=True):
    """The meal. With half, everything stops at the middle of the plate."""
    cut = (lambda y: middle(y)) if half else (lambda y: 99.0); lump = noise2((220, 220), 8, 8, 2); lumps = lambda x, y: float(lump[int(np.clip((y + 11) * 10, 0, 219)), int(np.clip((x + 11) * 10, 0, 219))])
    def mound(x, y):
        q = (abs((x + 1.6) / 8.1) ** 2.2 + abs((y - 0.3) / 4.9) ** 2.2) ** (1 / 2.2); return (2.05 * max(0.0, 1 - q ** 2.0) ** 0.60 + 0.25 * lumps(x, y)) * float(smoothstep(0.05, -1.1, x - cut(y))) ** 0.8 if q < 1 else 0.0
    grains = rice_grains(rice_material()); inside = lambda x, y, r: x < cut(y) + 0.10 + (0.32 if r.random() < 0.05 else 0); box = (-9.9, -4.9, 0.3 if half else 6.7, 5.4)
    rice_bed(mound, box, heap); rice = pile_rice(heap, grains, mound, box, 4200 if half else 7000, rng, keep=inside); coins = carrot_coins()
    for x, y, r in [(-7.75, 5.05, 1.30), (-6.05, 6.25, 1.42), (-4.05, 6.95, 1.36), (-1.95, 7.35, 1.46), (-5.15, 7.85, 1.20), (-3.05, 8.55, 1.24), (-1.32, 8.60, 1.10), (-4.55, 5.25, 1.22), (-2.75, 5.65, 1.30), (-1.15, 5.45, 1.08)]: settle_coin(heap, coins, x, y, r, rng)
    skin = tomato_skin(); settle_half(heap, tomato_half(skin, "tom1", 3, 3), -8.05, -3.35, 1.42, rng, (0.16, 0.10), 0.4); settle_half(heap, [tomato_dome(skin, "tom2", 5)], -6.55, -5.35, 1.30, rng, (-0.12, 0.05), 1.0, dome=True); settle_half(heap, tomato_half(skin, "tom3", 8, 2), -1.55, 3.55, 1.34, rng, (0.10, -0.16), 1.1)
    peas = pea_meshes(pea_material()); BOUND[0] = lambda x, y: x < cut(y) - 0.36 and math.hypot(x, y) < 9.75
    spots = [(rng.uniform(-6.9, -0.3), rng.uniform(-9.6, -4.2)) for _ in range(330)]; got = drop_peas(heap, peas, spots, rng, top=1.85); BOUND[0] = None
    return grains, peas, len(rice), len(got)

SAUCE = ([([(0.45, 5.6), (0.70, 3.0), (0.55, 0.2), (0.85, -2.8), (0.65, -6.0)], 0.70, 0.95, 0.50), ([(1.0, 6.9), (4.3, 6.2), (7.0, 3.5), (7.9, -0.2), (7.0, -4.0)], 1.05, 0.55, 0.75),
           ([(0.9, 1.4), (2.9, 0.9), (4.9, -0.7), (6.3, -3.0)], 0.90, 0.42, 0.80), ([(1.0, -3.6), (2.9, -4.9), (4.6, -6.7)], 0.70, 0.75, 0.65)],
         [(2.3, 4.3, 0.17, 1.2), (2.72, 4.58, 0.08, 0.9), (6.9, 1.6, 0.12, 0.9), (3.5, -2.7, 0.10, 1.0), (1.8, -7.3, 0.19, 1.2), (2.25, -7.6, 0.07, 0.9), (5.6, 5.6, 0.07, 0.8), (1.55, 2.2, 0.11, 1.0)])

def sprinkle(heap, spots, rng, mat, size=(0.03, 0.07), thin=0.4, on_food=False):
    """Specks: pepper, or chopped herb."""
    ms = []
    for k in range(6):
        u, v = np.meshgrid(np.linspace(0, np.pi, 7), np.linspace(0, 2 * np.pi, 9, endpoint=False), indexing="ij"); D = np.stack([np.sin(u) * np.cos(v), np.sin(u) * np.sin(v) * rng.uniform(0.55, 1.0), np.cos(u) * thin], -1); ms.append(surf(f"speck{k}", D * (1 + 0.55 * noise3(D, 1.3, 50 + k, 2))[..., None], mat, wrap_v=True))
    for x, y in spots:
        r = rng.uniform(*size)
        if on_food and heap.at(x, y) - heap.base(x, y) < 0.35: continue
        put(ms[rng.integers(6)], (x, y, float(heap.at(x, y)) + 0.3 * r), (rng.uniform(-0.4, 0.4), rng.uniform(-0.4, 0.4), rng.uniform(0, 6.28)), r, name="speck")

# under the food: what shows on the plate once it has been eaten
def sweep(r, a0, a1, n=7, wob=0.0): return [((r + wob * math.sin(1.7 * k)) * math.cos(R(a0 + (a1 - a0) * k / (n - 1))), (r + wob * math.sin(1.7 * k)) * math.sin(R(a0 + (a1 - a0) * k / (n - 1)))) for k in range(n)]
UNDER = ([(sweep(7.3, 112, 208, 9, 0.25), 1.10, 0.46, 0.80), (sweep(4.9, 222, 138, 7, 0.20), 0.90, 0.30, 0.85), ([(-4.9, -7.3), (-3.0, -5.2), (-1.9, -2.6), (-1.7, 0.2)], 0.80, 0.36, 0.80), ([(-1.6, 7.6), (-2.3, 5.4), (-2.4, 3.2)], 0.62, 0.30, 0.75)],
         [(-2.4, 3.1, 0.13, 1.0), (-6.9, 4.7, 0.10, 0.9), (-4.7, -4.9, 0.14, 1.0), (-8.2, 0.9, 0.08, 0.8), (-3.3, -0.3, 0.08, 0.8), (-1.7, -7.2, 0.10, 0.9)])

def plate_scene():
    sc = studio(); rng = np.random.default_rng(12); dish(paint_smear(SAUCE[0] + UNDER[0], SAUCE[1] + UNDER[1])); heap = Heap(plate_z); heap.base = lambda x, y: float(plate_z(np.float64(x), np.float64(y)))
    grains, peas, nr, np_ = serve(heap, rng); print("rice", nr, "peas", np_, "top", round(float(heap.Z.max()), 2))
    leaf, stalk = leaf_material(), G("stalk").bsdf(Base_Color=lin("#7FA546"), Roughness=0.35, Subsurface_Weight=0.4, Subsurface_Radius=(0.4, 1.0, 0.2), Subsurface_Scale=0.08)
    for o in sprig(leaf, stalk, (-4.55, 0.55), 2.2, float(heap.at(-4.55, 0.55)) + 0.10, 1.75, 3): o["group"] = "herb"
    # left behind on the empty side
    BOUND[0] = None; stray = [(1.75, 1.15), (3.75, -4.35), (2.05, -6.05), (6.75, 4.75)]; drop_peas(heap, peas, stray, rng, roll=0); objs = []
    for x, y, a in [(1.25, 3.3, 0.6), (1.75, -0.9, 2.2), (2.75, 2.6, 1.3), (1.15, -3.9, 0.2), (4.3, -5.0, 2.7), (3.1, 5.4, 0.1), (0.95, 0.9, 1.9), (1.55, -1.25, 0.4)]: drop_grain(heap, grains, x, y, a, rng.uniform(0.74, 0.92), rng, objs, sink=0.0)
    pepper = G("pepper").bsdf(Base_Color=lin("#3A2A20"), Roughness=0.7); chop = G("chop").bsdf(Base_Color=lin("#3F7A22"), Roughness=0.5)
    sprinkle(heap, [(rng.uniform(-8.6, -0.4), rng.uniform(-3.2, 8.6)) for _ in range(75)], rng, pepper, (0.018, 0.045), on_food=True); sprinkle(heap, [(rng.uniform(-8.6, -0.4), rng.uniform(-3.4, 4.2)) for _ in range(34)], rng, chop, (0.05, 0.11), 0.25, on_food=True)
    sprinkle(heap, [(0.9, 4.9), (2.9, 3.3), (4.6, 1.9), (1.4, -2.3), (5.4, -2.2), (3.0, -6.4), (0.8, -4.7)], rng, chop, (0.045, 0.09), 0.25); sprinkle(heap, [(1.9, 5.2), (3.6, 4.6), (2.2, -1.2), (4.9, -4.1), (1.2, 0.2), (6.1, 0.6)], rng, pepper, (0.02, 0.04))
    # and a few grains that will still be there when the food above them has gone
    r2 = np.random.default_rng(77); bare = Heap(plate_z); bare.base = heap.base; rest = []
    for x, y in [(-2.2, 6.4), (-5.6, 4.4), (-7.6, 1.6), (-3.6, 2.4), (-1.6, -0.4), (-5.0, -0.9), (-7.2, -1.9), (-3.0, -3.1), (-4.9, -6.0), (-1.4, -5.3), (-6.4, 2.9), (-2.5, -7.9)]: drop_grain(bare, grains, x, y, r2.uniform(0, 3.1), r2.uniform(0.66, 0.92), r2, rest, sink=0.0)
    for o in rest: o["left"] = 1
    f = cutlery("fork", steel()); a = R(38); tip = Vector((3.1, 2.7, 0)); lift = 0.085           # tines up and to the left, handle over the rim at the lower right
    put(f, matrix=Matrix.Translation((tip.x, tip.y, 0.58)) @ Matrix.Rotation(a, 4, "Z") @ Matrix.Rotation(-lift, 4, "X") @ Matrix.Translation((0, -19.0, -0.24)), name="fork"); return sc

def plate(): plate_scene(); shoot("plate", (-15.5, -16.5, 18.5, 15.5), spp=160, shadow_of=("plate", "fork"), noise=(0.010, 32), meta=dict(points=dict(plate_centre=[0, 0]), lengths=dict(plate_radius=13.5)))


# ---- the plate turns: everything on one turntable under a light that stays where it is
TURN, TURN_BOX = OUT / "turn", (-23.0, -23.0, 23.0, 23.0)
FAST, FINE = dict(ppc=22, spp=28, spp_shadow=40, noise=(0.03, 14), shadow_of=("plate", "fork"), shadow_ppc=5.5), dict(ppc=44, spp=72, spp_shadow=48, noise=(0.014, 24), shadow_of=("plate", "fork"), shadow_ppc=7.33); STEADY = dict(feather=0.018)

def turntable(sc):
    hub = bpy.data.objects.new("HUB", None); sc.collection.objects.link(hub)
    for o in sc.objects:
        if o.type == "MESH" and o.name != "TABLE": o.parent = hub
    return hub

def turn_json(**more):
    TURN.mkdir(parents=True, exist_ok=True); f = TURN / "turn.json"; j = json.loads(f.read_text()) if f.exists() else {}; b = TURN_BOX
    j.update(note="Straight above, orthographic. The plate turns clockwise; the light does not move. Every picture is the same square of table, so the full-size ones are exactly twice the others.",
             centre="the middle of the plate is the middle of every picture", box_cm=list(b), plate_radius_cm=13.5, frames=dict(size=[int((b[2] - b[0]) * 22)] * 2, px_per_cm=22, centre=[(b[2] - b[0]) * 11] * 2, plate_radius=13.5 * 22), full=dict(size=[int((b[2] - b[0]) * 44)] * 2, px_per_cm=44, centre=[(b[2] - b[0]) * 22] * 2, plate_radius=13.5 * 44), **more)
    j["files"] = sorted(q.name for q in TURN.glob("*.png") if ".part" not in q.name); f.write_text(json.dumps(j, indent=1) + "\n")

def turn():
    """--angles 0,45,90 for some of them; --full for the two resting states at full size."""
    sc = plate_scene(); hub = turntable(sc); full = "--full" in sys.argv
    angles = [int(v) for v in arg("--angles").split(",")] if arg("--angles") else ([0, 180] if full else [0, 180, 90, 60, 120, 30, 150])
    for a in angles:
        name = f"turn-{a:03d}" + ("-full" if full else ""); out = TURN / f"{name}.png"
        if out.exists() and "--force" not in sys.argv: continue
        hub.rotation_euler = (0, 0, -R(a)); bpy.context.view_layer.update(); shoot(name, TURN_BOX, to=out, grade=STEADY, **(FINE if full else FAST)); turn_json(angles=list(range(0, 181, 15)))

def plate_from_turn():
    """The plain plate picture is the first resting state of the turning one, cut out of it: no need to wait for it twice."""
    z = np.load(WORK / "turn-000-full.npz"); m = json.loads(str(z["meta"])); m.pop("to"); x0, y0, x1, y1 = -15.5, -16.5, 18.5, 15.5; p = m["ppc"]; l, t = int(round((x0 - m["box"][0]) * p)), int(round((m["box"][3] - y1) * p)); w, h = int(round((x1 - x0) * p)), int(round((y1 - y0) * p))
    m.update(name="plate", box=[x0, y0, x1, y1], full_size=[w, h], full_ppc=PPC, points=dict(plate_centre=[0, 0]), lengths=dict(plate_radius=13.5), grade=dict(feather=0.02)); np.savez(WORK / "plate.npz", O=z["O"][t:t + h, l:l + w], S=z["S"][t:t + h, l:l + w], meta=json.dumps(m)); develop("plate"); publish("plate")

# ---- and he eats the rest. Bites in the picture's own directions, the plate already turned half round: lower right first
BITES = [(6.6, -6.8, 3.7), (2.0, -8.0, 3.6), (8.9, -1.7, 3.6), (3.3, -3.4, 3.3), (6.4, 1.9, 3.2), (1.3, 0.9, 3.5), (7.2, 6.2, 4.0)]
def eat():
    sc = plate_scene(); hub = turntable(sc); hub.rotation_euler = (0, 0, -math.pi); bpy.context.view_layer.update(); full = "--full" in sys.argv; rag = noise2((240, 240), 9, 31, 3)
    def step(x, y):                                        # which bite takes what stands here (x, y as seen in the picture)
        w = 0.45 * rag[np.clip(((y + 12) * 10).astype(int), 0, 239), np.clip(((x + 12) * 10).astype(int), 0, 239)]; out = np.full(np.shape(x), 8)
        for k in range(len(BITES) - 1, -1, -1): cx, cy, r = BITES[k]; out = np.where(np.hypot(x - cx, y - cy) + w < r, k + 1, out)
        return out
    P = BED["P"]; bs = step(-P[..., 0], -P[..., 1]); bs = ndimage.minimum_filter(bs, size=5); when = {}
    for o in sc.objects:
        n = o.name.split(".")[0]
        if o.type != "MESH" or n in ("TABLE", "plate", "fork", "rice bed"): continue
        p = o.matrix_world.translation; x, y = np.float64(p.x), np.float64(p.y)
        if o.get("group") == "herb": k = 5
        elif o.get("left"): k = 8
        elif x < -0.45: k = 8                              # crumbs on the side he had finished
        else: k = int(step(x, y))
        when[o.name] = k
    for k in ([8] if full else ([int(v) for v in arg("--bites").split(",")] if arg("--bites") else range(1, 9))):
        name = f"eat-{k}" + ("-full" if full else ""); out = TURN / f"{name}.png"
        if out.exists() and "--force" not in sys.argv: continue
        for n, w in when.items(): sc.objects[n].hide_render = w <= k
        old = BED["ob"]; F = grid_faces(*P.shape[:2]); F = F[(bs.ravel()[F] > k).all(1)]
        if len(F): used, inv = np.unique(F, return_inverse=True); BED["ob"] = put(mesh_np("bed", P.reshape(-1, 3)[used], inv.reshape(F.shape), BED["mat"]), name="rice bed"); BED["ob"].parent = hub; old and bpy.data.objects.remove(old, do_unlink=True)
        elif old: old.hide_render = True
        bpy.context.view_layer.update(); shoot(name, TURN_BOX, to=out, grade=STEADY, shadow_key="eat", patch=None if k == 8 else ("turn-180", (-1.6, -11.6, 11.6, 11.6)), **(FINE if full else FAST)); turn_json(bites=8)


# ====================================================================================================================
# 2. the bowl of yoghurt, and blueberries to put on it
def glaze(name, col, rough=0.10, **k):
    g = G(name); return g.bsdf(Base_Color=col, Roughness=rough, IOR=1.52, Normal=g.bump(g.noise(g.obj(), 0.45, 2, 0.4), 0.10, 0.10), **k)

def bowl():
    sc = studio(); g = G("bowl"); o = g.obj(); x, y, z = g.xyz(o); r = (x * x + y * y) ** 0.5; w = g.noise(o, 0.55, 2) * 0.03 + 0.050; d = (r - (6.29 + (g.noise(o, 0.12, 1) - 0.5) * 0.03)).abs(); inside = z.to(5.0, 5.1)
    band = (1.0 - d.to(w, w + 0.026, smooth=True)) * inside; col = g.mix(lin((246, 245, 241)), g.mix(lin(VIOLET), lin("#4A2A66"), g.noise(o, 1.4, 3).to(0.45, 0.8)), band)
    g.bsdf(Base_Color=col, Roughness=0.11, IOR=1.52, Subsurface_Weight=0.12, Subsurface_Radius=(1.0, 0.9, 0.8), Subsurface_Scale=0.12, Normal=g.bump(g.noise(o, 0.45, 2, 0.4), 0.10, 0.10))
    prof = [(0, 0.35), (2.6, 0.35), (3.0, 0.02), (3.25, 0.0), (3.45, 0.10), (4.3, 0.75), (5.3, 2.0), (5.95, 3.5), (6.30, 4.75), (6.42, 5.18), (6.40, 5.33), (6.29, 5.38), (6.18, 5.30), (6.05, 4.85), (5.72, 3.6), (5.05, 2.2), (3.9, 1.1), (2.0, 0.7), (0, 0.65)]
    put(lathe("bowl", prof, g.m, seg=400, n=360), name="bowl")
    # yoghurt, stirred round once and left: a soft spiral ridge, a little lip where it meets the bowl
    R_ = 5.93; n = 460; ax = np.linspace(-R_, R_, n); X_, Y_ = np.meshgrid(ax, ax, indexing="ij"); RR = np.hypot(X_, Y_); TH = np.arctan2(Y_, X_); P0 = np.stack([X_, Y_, 0 * X_], -1)
    warp = 0.16 * noise3(P0, 0.16, 5, 2); u = RR / 1.62 - TH / (2 * np.pi) + warp; f = u - np.floor(u); ridge = np.exp(-((f - 0.50) / 0.17) ** 2) + 0.35 * np.exp(-((f - 0.74) / 0.09) ** 2)
    A = 0.21 * smoothstep(0.1, 1.3, RR) * (1 - smoothstep(4.1, 5.5, RR)) * (0.75 + 0.45 * noise3(P0, 0.22, 9, 2)); Z = 4.02 + A * ridge + 0.055 * noise3(P0, 0.24, 11, 2) + 0.012 * noise3(P0, 1.3, 12, 2) + 0.26 * np.exp(-(RR / 0.42) ** 2) + 0.10 * smoothstep(5.55, 5.93, RR) ** 2
    Z = ndimage.gaussian_filter(Z, 1.5); keep = RR < R_ - 0.02; idx = -np.ones(X_.size, int); m = keep.ravel(); idx[m] = np.arange(m.sum()); F = grid_faces(n, n); F = F[m[F].all(1)]; V = np.stack([X_, Y_, Z], -1).reshape(-1, 3)[m]
    y_ = G("yoghurt"); yo = y_.obj(); y_.bsdf(Base_Color=y_.mix((0.930, 0.895, 0.810), (0.950, 0.925, 0.860), y_.noise(yo, 0.5, 2)), Roughness=0.27, IOR=1.42, Subsurface_Weight=0.35, Subsurface_Radius=(1.0, 0.92, 0.78), Subsurface_Scale=0.10, Coat_Weight=0.35, Coat_Roughness=0.10, Normal=y_.bump(y_.noise(yo, 2.4, 3), 0.10, 0.03))
    put(mesh_np("yoghurt", V, idx[F], y_.m), name="yoghurt")
    shoot("bowl", (-7.6, -10.6, 12.6, 7.6), spp=128, meta=dict(points=dict(centre=[0, 0]), lengths=dict(outer_radius=6.42, yoghurt_radius=5.80, safe_radius_for_berries=5.0)))

def blueberry(turn, lean, seed):
    """One berry: a slightly flat ball with its star-shaped crown, dusted with pale wax that has rubbed off in places. The crown leans by `lean` toward `turn`."""
    rng = np.random.default_rng(seed); g = G("blueberry"); o = g.obj(); dust = g.attr("dust"); dry = g.attr("dry"); n = g.noise(o, 1.5, 5, 0.62, 0.6); sp = g.noise(o, 14.0, 3, 0.6); d = (dust * 0.62 + n.to(0.32, 0.68) * 0.62 + (sp - 0.5) * 0.35 - 0.12).clamp()
    skin = g.mix(lin("#1B1A45"), lin("#2B2459"), g.noise(o, 1.0, 2)); c = g.mix(skin, lin("#8A9AC8"), d * 0.86); c = g.mix(c, lin("#3B2A3C"), dry * 0.75)
    g.bsdf(Base_Color=c, Roughness=d.to(0, 1, 0.30, 0.62), IOR=1.45, Subsurface_Weight=0.12, Subsurface_Radius=(0.5, 0.25, 1.0), Subsurface_Scale=0.05, Normal=g.bump(g.noise(o, 5.0, 4, 0.6) + sp * 0.25, 0.22, 0.02))
    ph, th = np.meshgrid(np.r_[np.linspace(0, 0.62, 90), np.linspace(0.64, math.pi, 90)], np.linspace(0, 2 * np.pi, 240, endpoint=False), indexing="ij"); D = np.stack([np.sin(ph) * np.cos(th), np.sin(ph) * np.sin(th), np.cos(ph)], -1)
    star = 0.5 + 0.5 * np.cos(5 * th + 0.4 * np.sin(2 * th + seed)); star = star ** 0.7 * (1 + 0.25 * np.sin(3 * th + seed)); edge = 0.33 + 0.12 * star; r = 1 + 0.02 * noise3(D, 0.8, seed, 2) + 0.004 * noise3(D, 4.0, seed + 1, 2)
    cup = 1 - smoothstep(0.13, 0.27, ph); lip = np.exp(-((ph - 0.31) / 0.052) ** 2); r = r - 0.155 * cup + (0.045 + 0.055 * star) * lip - 0.03 * np.exp(-((ph - 0.50) / 0.07) ** 2) * (1 - star) + 0.030 * np.exp(-(ph / 0.035) ** 2)
    P = D * r[..., None] * np.array([1, 1, 0.86]); dust = np.clip(0.75 * np.exp(-((ph - 0.55) / 0.35) ** 2) + 0.30 * noise3(D, 1.1, seed + 3, 2) + 0.30, 0, 1); dry = np.clip(lip * 0.9 + 0.55 * cup, 0, 1); M = Matrix.Rotation(turn, 4, "Z") @ Matrix.Rotation(lean, 4, "Y") @ Matrix.Rotation(rng.uniform(0, 6.28), 4, "Z"); ob = [surf("berry", P, g.m, wrap_v=True, attrs=dict(dust=dust, dry=dry))]
    leaf = G("sepal"); lo = leaf.obj(); leaf.bsdf(Base_Color=leaf.mix(lin("#4A3B58"), lin("#8C93B4"), leaf.noise(lo, 4.0, 3).to(0.35, 0.7)), Roughness=0.65, Normal=leaf.bump(leaf.noise(lo, 9.0, 3), 0.4, 0.02))
    for k in range(5):                                     # the five dry tips of the crown, folded outward
        a0 = (2 * np.pi * k - 0.0) / 5 + rng.uniform(-0.09, 0.09); L_ = rng.uniform(0.20, 0.29); t, u = np.meshgrid(np.linspace(0, 1, 14), np.linspace(-1, 1, 13), indexing="ij"); wd = 0.155 * (1 - t ** 1.6) * (1 + 0.10 * np.sin(6 * t + k)); q = 0.27 + L_ * t; lift = 0.90 - 0.03 * t + rng.uniform(0.02, 0.10) * np.sin(np.pi * t * 0.8) + 0.05 * u ** 2 * (1 - t)
        aa = a0 + u * wd / q; S_ = np.stack([q * np.cos(aa), q * np.sin(aa), lift + 0.012 * noise3(np.stack([t, u, 0 * t + k], -1), 1.4, seed + k, 2)], -1); me = surf(f"sepal{k}", S_, leaf.m); ob.append(me)
    return ob, M

def berry_picture(name, turn, lean, seed):
    sc = studio(); r = 0.70; parts, M = blueberry(turn, lean, seed); B = Matrix.Translation((0, 0, r * 0.93)) @ M @ Matrix.Diagonal((r, r, r, 1))
    for me in parts: put(me, matrix=B, name="berry")
    shoot(name, (-1.0, -1.55, 2.05, 1.0), ppc=114.4, spp=256, meta=dict(points=dict(centre=[0, 0]), lengths=dict(radius=r), note="2.6 times the scale of the main set"))
def berry(): berry_picture("berry", R(215), R(17), 4)
def berry2(): berry_picture("berry2", R(38), R(40), 9)
def berry3(): berry_picture("berry3", R(292), R(58), 15)


# ====================================================================================================================
# 3. the mug
def mug():
    sc = studio(); g = G("mug"); o = g.obj(); x, y, z = g.xyz(o); r = (x * x + y * y) ** 0.5; inner = g.attr("inside"); n = g.noise(o, 0.8, 3)
    violet = g.mix(lin("#2C1246"), lin("#3C1C5C"), n.to(0.3, 0.75)); lip = g.attr("lip"); col = g.mix(violet, lin("#8E7197"), lip * 0.65); col = g.mix(col, lin((246, 245, 241)), inner)
    g.bsdf(Base_Color=col, Roughness=0.20, IOR=1.40, Normal=g.bump(g.noise(o, 0.5, 2, 0.4), 0.16, 0.10))
    out = [(0, 0.25), (3.2, 0.25), (3.5, 0.02), (3.8, 0.0), (4.1, 0.14), (4.7, 1.0), (5.12, 2.5), (5.24, 4.0), (5.12, 5.5), (4.82, 6.7), (4.46, 7.6), (4.22, 8.25), (4.12, 8.80)]; top = [(4.09, 9.00), (4.00, 9.09), (3.90, 9.06)]; inn = [(3.81, 8.9), (3.86, 8.2), (4.12, 7.3), (4.52, 6.2), (4.78, 4.6), (4.70, 3.0), (4.1, 1.4), (3.2, 0.8), (0, 0.6)]
    p = smooth_path(out + top + inn, 420); k = int(np.argmin(np.hypot(p[:, 0] - 3.95, p[:, 1] - 9.085))); s = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]; s = s - s[k]
    put(lathe("mug", p, g.m, seg=360, attrs=dict(inside=lambda q: smoothstep(-0.02, 0.05, s), lip=lambda q: np.exp(-((s + 0.09) / 0.07) ** 2))), name="mug")
    path = smooth_path([(4.55, 0, 6.55), (5.4, 0, 7.05), (6.7, 0, 7.15), (7.85, 0, 6.55), (8.35, 0, 5.2), (8.05, 0, 3.7), (7.05, 0, 2.6), (5.8, 0, 2.15), (4.75, 0, 2.0)], 90)
    wide = 0.43 + 0.14 * np.abs(np.linspace(-1, 1, 90)) ** 3; put(tube("handle", path, wide, g.m, 48, flat=1.72, up=(0.001, 1, 0)), name="handle")
    # tea
    R_ = 4.00; nr, na = 120, 300; rr = R_ * np.linspace(0, 1, nr) ** 0.7; th = np.linspace(0, 2 * np.pi, na, endpoint=False); RR, TH = np.meshgrid(rr, th, indexing="ij"); X_, Y_ = RR * np.cos(TH), RR * np.sin(TH); P0 = np.stack([X_, Y_, 0 * X_], -1)
    Z = 7.70 + 0.13 * np.exp(-(R_ - RR) / 0.10) + 0.010 * noise3(P0, 0.28, 3, 2); t = G("tea"); q = t.attr("deep"); tn = t.noise(t.obj(), 0.45, 3, 0.55, 0.5)
    col = t.ramp((q + (tn - 0.5) * 0.10).clamp(), [(0.0, lin("#E79A3A")), (0.10, lin("#C76E1E")), (0.32, lin("#A34B12")), (0.75, lin("#83340C")), (1.0, lin("#74290A"))]); t.bsdf(Base_Color=col, Roughness=0.03, IOR=1.34, Specular_IOR_Level=0.6, Coat_Weight=0.3, Coat_Roughness=0.02)
    put(surf("tea", np.stack([X_, Y_, Z], -1), t.m, wrap_v=True, attrs=dict(deep=np.clip((R_ - RR) / 2.6, 0, 1) ** 0.8)), name="tea")
    b = G("bubble"); b.bsdf(Base_Color=lin("#C98A48"), Roughness=0.03, IOR=1.33, Coat_Weight=1.0, Coat_Roughness=0.02); rng = np.random.default_rng(4); u = np.linspace(0, math.pi / 2, 12); v = np.linspace(0, 2 * np.pi, 24, endpoint=False); U, V_ = np.meshgrid(u, v, indexing="ij")
    dome = surf("bubble", np.stack([np.sin(U) * np.cos(V_), np.sin(U) * np.sin(V_), 0.55 * np.cos(U)], -1), b.m, wrap_v=True); spots = []
    for _ in range(400):
        c = rng.choice([2.2, 3.4, 5.35], p=[0.5, 0.3, 0.2]); a_ = c + rng.normal() * 0.16; rad = 0.035 + 0.085 * rng.random() ** 2.4; q_ = R_ - rad - 0.05 - abs(rng.normal()) * 0.16; x_, y_ = q_ * math.cos(a_), q_ * math.sin(a_)
        if all(math.hypot(x_ - i, y_ - j) > 0.92 * (rad + k_) for i, j, k_ in spots): spots.append((x_, y_, rad)); put(dome, (x_, y_, 7.71 + 0.10 * math.exp(-(R_ - q_) / 0.10)), (0, 0, 0), rad, name="bubble")
        if len(spots) > 46: break
    shoot("mug", (-6.4, -11.4, 18.4, 6.4), spp=160, meta=dict(points=dict(centre=[0, 0]), lengths=dict(rim_radius=4.12)))


# ====================================================================================================================
# ====================================================================================================================
# solids cut from a picture of distances
def solid(name, d2, x, y, half, rnd, mat, step=0.05, warp=None, attrs=None):
    """A flat thing with rounded edges. d2: distance to its outline on the grid x, y (negative inside); half: half its thickness."""
    z = np.arange(-half - 3 * step, half + 3.5 * step, step); a = d2[..., None] + rnd; b = np.abs(z)[None, None] - half + rnd; vol = np.hypot(np.maximum(a, 0), np.maximum(b, 0)) + np.minimum(np.maximum(a, b), 0) - rnd
    V, F, _, _ = measure.marching_cubes(vol.astype(np.float32), 0.0, spacing=(x[1] - x[0], y[1] - y[0], step)); V = V + np.array([x[0], y[0], z[0]])
    if warp: V = warp(V)
    return mesh_np(name, V, F[:, ::-1], mat, {k: f(V) for k, f in (attrs or {}).items()})

def ground(x0, x1, y0, y1, step): x, y = np.arange(x0, x1 + step / 2, step), np.arange(y0, y1 + step / 2, step); X_, Y_ = np.meshgrid(x, y, indexing="ij"); return x, y, X_, Y_
def round_box(X_, Y_, w, h, r): qx, qy = np.abs(X_) - w / 2 + r, np.abs(Y_) - h / 2 + r; return np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) + np.minimum(np.maximum(qx, qy), 0) - r
def melt(a, b, k): h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1); return b * (1 - h) + a * h - k * h * (1 - h)          # smooth union

def clear(name, tint=(0.985, 0.985, 0.99), strength=1.0, rough=0.03, normal=None, floor=0.0):
    """Thin clear plastic or glass: what is behind it stays visible, only the reflections are added."""
    g = G(name); f = g.node("ShaderNodeFresnel", 0, IOR=1.5) * strength + floor; gl = g.node("ShaderNodeBsdfAnisotropic", 0, Color=(1, 1, 1), Roughness=rough); tr = g.node("ShaderNodeBsdfTransparent", 0, Color=tint)
    if normal: n = normal(g); [g.put(q.inputs["Normal"], n) for q in g.nt.nodes if q.bl_idname in ("ShaderNodeFresnel", "ShaderNodeBsdfAnisotropic")]
    mx = g.nt.nodes.new("ShaderNodeMixShader"); g.put(mx.inputs[0], f.clamp()); g.put(mx.inputs[1], tr); g.put(mx.inputs[2], gl); return g.surface(X(g, mx.outputs[0]))


# ====================================================================================================================
# 4. reading glasses, folded, front up
def lens_outline(X_, Y_, side):
    """Distance to the lens opening: a soft, round-cornered shape, fuller at the top."""
    u = (X_ - side * 3.30) * side; v = Y_ + 0.05; t = 0.5 + 0.5 * np.tanh(v / 1.1); a = 2.40 + 0.10 * t; b = 2.22 - 0.22 * t; p = 2.35 + 0.50 * t; q = (np.abs((u - 0.05 * v) / a) ** p + np.abs(v / b) ** p) ** (1 / p); return (q - 1) * 2.15

def glasses():
    sc = studio(); x, y, X_, Y_ = ground(-7.6, 7.6, -3.4, 3.2, 0.035); L1, L2 = lens_outline(X_, Y_, -1), lens_outline(X_, Y_, 1)
    def true(f): gx, gy = np.gradient(f, 0.035); return np.clip(f / np.maximum(np.hypot(gx, gy), 0.25), -2.5, 2.5)      # a level set made into a distance, near its edge
    L1, L2 = true(L1), true(L2); rim = 0.40 + 0.10 * smoothstep(0.5, 2.2, Y_); bridge = np.maximum(np.abs(X_) - 1.1, np.abs(Y_ - 0.86 - 0.10 * (1 - (X_ / 1.0) ** 2)) - 0.27); lug = round_box(np.abs(X_) - 6.08, Y_ - 1.32, 1.36, 0.74, 0.16)
    body = melt(melt(melt(L1 - rim, L2 - rim, 0.25), bridge, 0.55), lug, 0.45); d = true(np.maximum(body, -np.minimum(L1, L2))); d = ndimage.gaussian_filter(d, 0.8)
    curve = lambda V: V + np.stack([0 * V[:, 0], 0 * V[:, 0], -0.0125 * V[:, 0] ** 2], 1)
    g = G("tortoise"); o = g.obj(); n1 = g.noise(o, 1.15, 2, 0.45, 0.35); n2 = g.noise(o, 4.0, 2, 0.5)
    col = g.ramp(n1 + (n2 - 0.5) * 0.12, [(0.40, lin("#140907")), (0.49, lin("#2A1009")), (0.555, lin("#6A300E")), (0.62, lin("#A65817")), (0.74, lin("#CB8433"))]); mat = g.bsdf(Base_Color=col, Roughness=0.16, IOR=1.5, Subsurface_Weight=0.15, Subsurface_Radius=(1.0, 0.45, 0.15), Subsurface_Scale=0.12, Coat_Weight=1.0, Coat_Roughness=0.035)
    T = Matrix.Translation((0, 0, 1.62)) @ Matrix.Rotation(R(-3), 4, "Z") @ Matrix.Rotation(R(3.5), 4, "X")
    put(solid("front", d, x, y, 0.21, 0.12, mat, 0.035, curve), matrix=T, name="front")
    # two arms folded behind the front, each crossing to the other side, the ear ends bending down
    for sgn, zz, dy in ((1, -0.62, 0.0), (-1, -1.02, -0.06)):
        path = smooth_path([(sgn * 6.75, 1.32 + dy, zz + 0.10), (sgn * 5.0, 1.26 + dy, zz), (sgn * 1.0, 1.10 + dy, zz - 0.02), (-sgn * 2.2, 0.90 + dy, zz - 0.04), (-sgn * 3.6, 0.52 + dy, zz - 0.06), (-sgn * 4.7, -0.35 + dy, zz - 0.10), (-sgn * 5.5, -1.55 + dy, zz - 0.14), (-sgn * 5.85, -2.35 + dy, zz - 0.16)], 150)
        t = np.linspace(0, 1, 150); wd = np.interp(t, [0, 0.03, 0.3, 0.62, 0.85, 0.97, 1.0], [0.34, 0.44, 0.33, 0.27, 0.36, 0.33, 0.12]); put(tube("arm", path, wd, mat, 28, flat=0.46), matrix=T, name="arm")
        h = G("hinge"); h.bsdf(Base_Color=(0.75, 0.70, 0.60), Metallic=1.0, Roughness=0.25); put(mesh_box("hinge", (0.42, 0.34, 0.5), h.m, 0.05), matrix=T @ Matrix.Translation((sgn * 6.35, 1.30, -0.35 - 0.0125 * 40)), name="hinge")
    glass = clear("lens", (0.965, 0.972, 0.975), 1.15, 0.02)
    for side, L_ in ((-1, L1), (1, L2)):
        cx = side * 3.30; rr, th = np.meshgrid(np.linspace(0, 1, 40), np.linspace(0, 2 * np.pi, 160, endpoint=False), indexing="ij"); far = []
        for t in th[0]:                                    # how far the opening reaches in each direction
            q = np.linspace(0.5, 3.4, 400); val = ndimage.map_coordinates(L_, [((cx + q * np.cos(t)) - x[0]) / 0.035, ((q * np.sin(t)) - y[0]) / 0.035], order=1); far.append(q[np.argmax(val > 0.03)] if (val > 0.03).any() else 2.4)
        far = ndimage.gaussian_filter1d(np.array(far), 1.5, mode="wrap") + 0.05; gx, gy = cx + rr * far * np.cos(th), rr * far * np.sin(th); r2 = (gx - cx) ** 2 + gy ** 2
        put(surf("lens", np.stack([gx, gy, -0.0125 * gx ** 2 + 0.14 - r2 / (2 * 8.0)], -1), glass, wrap_v=True), matrix=T, name="lens")
    shoot("glasses", (-8.3, -5.4, 10.6, 4.4), spp=256, grade=dict(glass=True))

def mesh_box(name, size, mat, bevel=0.05, seg=4):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0); bmesh.ops.scale(bm, vec=size, verts=bm.verts); bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bevel, segments=seg, affect="EDGES", profile=0.5); me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); me.materials.append(mat)
    for p in me.polygons: p.use_smooth = True
    return me


# ====================================================================================================================
# 5. the blister pack
def pills_scene():
    sc = studio(); rng = np.random.default_rng(21); W_, H_ = 5.0, 10.0; cols, rows = (-1.18, 1.18), [3.78 - 1.89 * k for k in range(5)]; RB, HB = 0.90, 0.62; step = 0.03
    bend = lambda X_, Y_: 0.10 + 0.012 * (Y_ / 5) ** 2 * 12 + 0.02 * np.sin(X_ * 0.9 + 0.4) + 0.015 * np.sin(Y_ * 1.1 + X_ * 0.6)     # a pack never lies quite flat
    x, y, X_, Y_ = ground(-W_ / 2 - 0.1, W_ / 2 + 0.1, -H_ / 2 - 0.1, H_ / 2 + 0.1, step); sheet = round_box(X_, Y_, W_, H_, 0.42)
    # foil: a hole torn under every empty bubble, its edges bent down and curled
    holes = np.full_like(X_, 9.0); hx = cols[1]; F_ = []
    for k, cy in enumerate(rows):
        th = np.arctan2(Y_ - cy, X_ - hx); q = np.hypot(X_ - hx, Y_ - cy); jag = 0.56 + 0.10 * noise3(np.stack([np.cos(th) * 1.0, np.sin(th) * 1.0, 0 * th + k], -1), 1.5, 40 + k, 3, 0.7) + 0.05 * noise3(np.stack([np.cos(th) * 1.0, np.sin(th) * 1.0, 0 * th + k], -1), 6.0, 60 + k, 2); holes = np.minimum(holes, q - jag)
    keep = (sheet < 0) & (holes > 0); g = G("foil"); o = g.obj(); ex, ey, _ = g.xyz(o); a_, b_ = ((ex + ey) * 7.2).fract() - 0.5, ((ex - ey) * 7.2).fract() - 0.5; emboss = (1.0 - (a_.abs().min(b_.abs()) * 5.0).clamp()); flat = g.attr("flat"); wr = g.noise(o, 1.3, 4, 0.6, 0.8)
    g.bsdf(Base_Color=(0.80, 0.80, 0.815), Metallic=1.0, Roughness=0.34, Normal=g.bump(emboss * flat * 0.5 + wr * 0.8, 0.30, 0.03))
    near = np.exp(-(np.maximum(holes, 0) / 0.10) ** 2); Zf = bend(X_, Y_) - 0.16 * near - 0.02; bub = np.min([np.hypot(X_ - cx, Y_ - cy) for cx in cols for cy in rows], 0); flat_ = smoothstep(RB + 0.02, RB + 0.12, bub)
    def sheet_mesh(name, Z, keep, mat, **at):
        idx = -np.ones(X_.size, int); m = keep.ravel(); idx[m] = np.arange(m.sum()); F = grid_faces(len(x), len(y)); F = F[m[F].all(1)]; return mesh_np(name, np.stack([X_, Y_, Z], -1).reshape(-1, 3)[m], idx[F], mat, {k: v.ravel()[m] for k, v in at.items()})
    put(sheet_mesh("foil", Zf, keep, g.m, flat=flat_), name="foil")
    tear = G("torn foil"); to = tear.obj(); tear.bsdf(Base_Color=(0.84, 0.84, 0.85), Metallic=1.0, Roughness=0.30, Normal=tear.bump(tear.noise(to, 5.0, 4, 0.7), 0.5, 0.03))
    for k, cy in enumerate(rows):                          # flaps pushed through, hanging below, and a couple standing up at the edge
        for j in range(rng.integers(5, 8)):
            a0 = rng.uniform(0, 6.28); w0 = rng.uniform(0.22, 0.50); l0 = rng.uniform(0.16, 0.42); t, u = np.meshgrid(np.linspace(0, 1, 9), np.linspace(-1, 1, 11), indexing="ij"); q = 0.62 - l0 * t * 0.9; aa = a0 + u * w0 * (1 - t ** 1.3) / 0.62
            z = 0.10 - 0.55 * l0 * t ** 1.4 * rng.uniform(0.3, 1.0) + 0.06 * noise3(np.stack([t * 1.3, u, 0 * t + 7 * k + j], -1), 1.6, 80, 3, 0.7); z = np.maximum(z, 0.012); put(surf("flap", np.stack([hx + q * np.cos(aa), cy + q * np.sin(aa), z + bend(hx, cy) * 0.55], -1), tear.m), name="flap")
    # the clear sheet: whole bubbles on the left, crushed ones on the right
    dome = lambda q: np.where(q < 1, (1 - np.clip(q, 0, 1) ** 5.0) ** 0.62, 0.0); Zp = bend(X_, Y_) + 0.035
    from scipy.interpolate import LinearNDInterpolator
    for cy in rows:
        q = np.hypot(X_ - cols[0], Y_ - cy) / RB; Zp = Zp + HB * dome(q)
        q = np.hypot(X_ - hx, Y_ - cy) / RB; m = q < 1.0; n = 26; a = rng.uniform(0, 6.28, n); r = RB * np.sqrt(rng.uniform(0, 0.72, n)); px, py = r * np.cos(a), r * np.sin(a); pz = rng.uniform(0.06, 0.62, n) * (0.35 + 0.65 * (r / RB)); b = np.linspace(0, 2 * np.pi, 20, endpoint=False)
        pts = np.r_[np.c_[px, py], np.c_[RB * 0.86 * np.cos(b), RB * 0.86 * np.sin(b)], np.c_[RB * 1.01 * np.cos(b), RB * 1.01 * np.sin(b)]]; vals = np.r_[pz, HB * rng.uniform(0.40, 0.90, 20), np.zeros(20)]; f = LinearNDInterpolator(pts, vals, 0.0)
        c = np.zeros_like(X_); c[m] = f(np.c_[X_[m] - hx, Y_[m] - cy]); Zp = Zp + np.where(q < 1.05, ndimage.gaussian_filter(c, 1.1), 0)
    pvc = clear("pvc", (0.985, 0.988, 0.992), 1.25, 0.045, floor=0.006); put(sheet_mesh("plastic", Zp, sheet < 0, pvc), name="plastic")
    # tablets: round, domed, scored across
    t = G("tablet"); to = t.obj(); t.bsdf(Base_Color=t.mix(lin("#FFA910"), lin("#FFBA2E"), t.noise(to, 3.0, 4)), Roughness=0.42, IOR=1.40, Subsurface_Weight=0.0, Subsurface_Radius=(1.0, 0.6, 0.2), Subsurface_Scale=0.06, Coat_Weight=0.25, Coat_Roughness=0.2, Normal=t.bump(t.noise(to, 16.0, 3, 0.6), 0.12, 0.01))
    rr, th = np.meshgrid(np.r_[np.linspace(0, 0.90, 60), 0.90 + 0.10 * np.sin(np.linspace(0.08, math.pi / 2, 12))], np.linspace(0, 2 * np.pi, 200, endpoint=False), indexing="ij"); top = 0.16 * (1 - (rr / 0.92) ** 2) + 0.20; top = np.where(rr > 0.90, 0.10 + 0.1068 * np.cos(np.arcsin(np.clip((rr - 0.90) / 0.10, 0, 1))), top); sx = rr * np.cos(th); top = top - 0.055 * np.exp(-(sx / 0.055) ** 2) * smoothstep(0.98, 0.86, rr)
    P = np.stack([rr * np.cos(th), rr * np.sin(th), top], -1); side = P[-1:].repeat(2, 0).copy(); side[0, :, 2] = -0.05; side[1, :, 2] = -0.18; side[1, :, :2] *= 0.9; me = surf("tablet", np.concatenate([P, side]), t.m, wrap_v=True)
    for cy in rows: put(me, (cols[0] + rng.uniform(-0.05, 0.07), cy + rng.uniform(-0.08, 0.05), float(bend(cols[0], cy)) + 0.15), (rng.uniform(-0.03, 0.03), rng.uniform(-0.03, 0.03), rng.uniform(-1.4, 1.4)), 0.735, name="tablet")

def pills(): pills_scene(); shoot("pills", (-3.3, -6.3, 4.9, 5.8), spp=256, grade=dict(glass=True))
def pills_large(): pills_scene(); shoot("pills-large", (-3.3, -6.3, 4.9, 5.8), ppc=132, spp=96, grade=dict(glass=True), meta=dict(note="the same pack at 3 times the scale"))


# ====================================================================================================================
# 6. the phone
def phone():
    sc = studio(); W_, H_, T_, RC = 7.4, 15.4, 0.80, 1.16; x, y, X_, Y_ = ground(-W_ / 2 - 0.15, W_ / 2 + 0.15, -H_ / 2 - 0.15, H_ / 2 + 0.15, 0.03)
    g = G("frame"); o = g.obj(); g.bsdf(Base_Color=(0.30, 0.275, 0.33), Metallic=1.0, Roughness=0.26); d = round_box(X_, Y_, W_, H_, RC); put(solid("frame", d, x, y, T_ / 2 - 0.02, 0.17, g.m, 0.03), (0, 0, T_ / 2), name="frame")
    k = G("glass face"); o = k.obj(); px, py, _ = k.xyz(o); bez = 0.10; sw, sh, sr = W_ - 2 * 0.36, H_ - 2 * 0.36, RC - 0.30
    qx, qy = (px.abs() - (sw / 2 - sr)), (py.abs() - (sh / 2 - sr)); dist = ((qx.max(0.0) ** 2 + qy.max(0.0) ** 2) ** 0.5) + qx.max(qy).min(0.0) - sr; screen = 1.0 - dist.to(-0.012, 0.012); sheen = (px * 0.075 - py * 0.045 + 0.5).to(-0.1, 1.1, 1.0, 0.0, smooth=True)
    k.bsdf(Base_Color=k.mix((0.0022, 0.0020, 0.0026), k.mix((0.0040, 0.0034, 0.0056), (0.017, 0.014, 0.023), sheen), screen), Roughness=0.045, IOR=1.5, Specular_IOR_Level=0.22)
    d2 = round_box(X_, Y_, W_ - 2 * bez, H_ - 2 * bez, RC - bez); put(solid("face", d2, x, y, 0.075, 0.065, k.m, 0.025), (0, 0, T_ - 0.045), name="face")
    for yy, ln in ((2.6, 1.05), ): put(mesh_box("button", (0.10, ln, 0.26), g.m, 0.045), (W_ / 2 + 0.008, yy, T_ / 2), name="button")
    for yy in (3.3, 2.0): put(mesh_box("button", (0.10, 0.95, 0.26), g.m, 0.045), (-W_ / 2 - 0.008, yy, T_ / 2), name="button")
    shoot("phone", (-4.9, -9.2, 6.5, 8.9), spp=112, meta=dict(rects=dict(screen=[-sw / 2, -sh / 2, sw / 2, sh / 2]), lengths=dict(screen_corner_radius=sr, phone_corner_radius=RC)))


# ====================================================================================================================
# 7. the clock, with all its numbers on one side
def font_file():
    """Gabarito at weight 700, as a TTF Pillow can open."""
    f = WORK / "gabarito-700.ttf"
    if not f.exists():
        from fontTools.ttLib import TTFont
        from fontTools.varLib.instancer import instantiateVariableFont
        t = TTFont(FONT); t = instantiateVariableFont(t, dict(wght=700)); t.flavor = None; t.save(f)
    return str(f)

def clock():
    sc = studio(); N_ = 2600; HALF = 11.6; img = Image.new("L", (N_, N_), 0); dr = ImageDraw.Draw(img); rng = np.random.default_rng(5); at = {}
    for i, n in enumerate([12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]):
        a = R(90 - (5.5 + i * 15.35)); rad = 9.35 + rng.uniform(-0.12, 0.10); x, y = rad * math.cos(a), rad * math.sin(a); at[n] = a; f = ImageFont.truetype(font_file(), int(2.02 / (2 * HALF) * N_)); px, py = (x + HALF) / (2 * HALF) * N_, (HALF - y) / (2 * HALF) * N_; t = Image.new("L", (400, 400), 0); ImageDraw.Draw(t).text((200, 200), str(n), font=f, fill=255, anchor="mm"); t = t.rotate(rng.uniform(-2.0, 2.0), Image.BICUBIC); img.paste(255, (int(px - 200), int(py - 200)), t)
    ink = np.asarray(img).astype(np.float32) / 255; g = G("clock face"); o = g.obj(); uv = g.scale(o, (1 / (2 * HALF), 1 / (2 * HALF), 1), (0.5, 0.5, 0)); m = g.image(ink, uv, data=True); g.bsdf(Base_Color=g.mix(lin((247, 246, 243)), lin(VIOLET), m), Roughness=0.55, Specular_IOR_Level=0.3)
    put(lathe("face", [(0, 1.9), (11.5, 1.9), (11.55, 1.85)], g.m, seg=256), name="face")
    v = G("clock violet"); vo = v.obj(); v.bsdf(Base_Color=v.mix(lin("#2C1246"), lin("#371853"), v.noise(vo, 0.5, 2)), Roughness=0.24, IOR=1.42, Coat_Weight=0.35, Coat_Roughness=0.06)
    put(lathe("rim", [(11.42, 1.7), (11.40, 2.6), (11.46, 3.15), (11.62, 3.40), (11.86, 3.46), (12.18, 3.36), (12.40, 3.05), (12.5, 2.5), (12.5, 0.5), (12.44, 0.12), (12.3, 0.0), (11.0, 0.0)], v.m, seg=512, n=260), name="rim")
    def hand(angle, length, wide, z, tail=1.5):
        xx, yy, A_, B_ = ground(-tail - 0.3, length + 0.3, -0.6, 0.6, 0.03); taper = wide * (1 - 0.22 * np.clip(A_ / length, 0, 1)); c = (A_ - (length - tail) / 2 * 1.0); hl = (length + tail) / 2; dd = np.hypot(np.maximum(np.abs(c) - hl + taper / 2, 0), B_) - taper / 2; put(solid("hand", dd, xx, yy, 0.055, 0.05, v.m, 0.022), (0, 0, z), (0, 0, angle), name="hand")
    hand(at[11], 5.7, 0.62, 2.42); hand(at[2], 8.1, 0.44, 2.62)                                              # ten past eleven: the time every clock-drawing test asks for
    c = G("cap"); c.bsdf(Base_Color=lin(MARIGOLD), Roughness=0.25, Coat_Weight=0.4, Coat_Roughness=0.05); put(lathe("cap", [(0, 2.98), (0.22, 2.97), (0.42, 2.92), (0.52, 2.82), (0.54, 2.3)], c.m, seg=96, n=60), name="cap")
    shoot("clock", (-14.0, -16.2, 18.4, 14.0), spp=112, meta=dict(points=dict(centre=[0, 0]), lengths=dict(radius=12.5, face_radius=11.42)))


# ====================================================================================================================
# 8. the book, with the reading strip down its left margin
def printed_page(w, h, seed, number, side, px=110):
    """A page of text as a grey rhythm: one soft bar for every word, so nobody tries to read it. Returns ink, 0..1."""
    rng = np.random.default_rng(seed); k = 2; W_, H_ = int(w * px * k), int(h * px * k); im = Image.new("L", (W_, H_), 0); d = ImageDraw.Draw(im); left, right = (2.80, 1.70) if side < 0 else (1.90, 1.75); lead, tall, gap = 0.640, 0.165, 0.185; y = 2.35; line = 0
    bar = lambda x0, x1, yy, t, v: d.rounded_rectangle((x0 * px * k, (yy - t) * px * k, x1 * px * k, yy * px * k), radius=t * px * k / 2, fill=v)
    if side < 0: bar(left, left + 4.6, y + 0.10, 0.34, 255); y += 1.45
    lines = int(rng.integers(5, 8))
    while y < h - 2.0:
        x = left + (0.70 if line == 0 else 0); stop = w - right - (rng.uniform(0.35, 0.65) * (w - left - right) if line == lines - 1 else rng.uniform(0.0, 0.10))
        while x < stop - 0.30:
            n = float(np.clip(rng.gamma(3.4, 0.26), 0.26, 2.1)); e = min(x + n, stop); e = stop if stop - e < 0.42 else e; bar(x, e, y, tall, 158); x = e + gap
        y += lead; line += 1
        if line == lines: line = 0; lines = int(rng.integers(4, 9)); y += 0.12
    d.text(((w / 2 + 0.3 * side) * px * k, (h - 1.10) * px * k), str(number), font=ImageFont.truetype(font_file(), int(0.42 * px * k)), fill=235, anchor="mm")
    a = np.asarray(im.resize((W_ // k, H_ // k), Image.LANCZOS)).astype(np.float32) / 255; return np.clip(a * (0.96 + 0.06 * noise2(a.shape, 60, seed, 3)), 0, 1)

def book():
    sc = studio(); PW, PH = 13.6, 19.8; rng = np.random.default_rng(3)
    cover = G("cover"); co = cover.obj(); cover.bsdf(Base_Color=cover.mix(lin("#2A1140"), lin("#341A4E"), cover.noise(co, 1.2, 3)), Roughness=0.55, Normal=cover.bump(cover.noise(co, 22.0, 3), 0.25, 0.01)); x, y, X_, Y_ = ground(-14.6, 14.6, -10.6, 10.6, 0.07)
    put(solid("cover", round_box(X_, Y_, 28.5, 20.7, 0.22), x, y, 0.16, 0.07, cover.m, 0.05), (0, 0, 0.16), name="cover"); edge = G("page edges"); edge.bsdf(Base_Color=lin((240, 234, 222)), Roughness=0.85)
    prof = {1: smooth_path([(0.0, 0.42), (0.10, 0.72), (0.45, 1.16), (1.2, 1.52), (2.6, 1.70), (5.0, 1.66), (9.0, 1.44), (13.6, 1.14)], 200), -1: smooth_path([(0.0, 0.42), (0.10, 0.66), (0.45, 1.02), (1.2, 1.30), (2.6, 1.42), (5.0, 1.38), (9.0, 1.20), (13.6, 0.96)], 200)}
    for side in (1, -1):
        pr = prof[side]
        for k in range(10, -1, -1):                        # the sheets under the open one, each a hair further out
            ext = PW + 0.034 * k + (0.012 * math.sin(k * 2.3)); q = np.linspace(0, 1, 90) ** 1.5; xx = np.r_[q * ext]; zz = np.interp(xx, pr[:, 0], pr[:, 1]) - 0.055 * k; v = np.linspace(-1, 1, 40); hh = PH / 2 + 0.010 * k * math.cos(k * 1.7); XX, VV = np.meshgrid(xx, v, indexing="ij"); ZZ = np.repeat(np.maximum(zz, 0.34)[:, None], 40, 1)
            if k == 0: ZZ = ZZ + 0.035 * noise3(np.stack([XX * side, VV * hh, 0 * XX], -1), 0.12, 6 + side, 2) * smoothstep(0.5, 3, XX) + 0.10 * smoothstep(0.86, 1.0, VV * (1 if side > 0 else -1)) * smoothstep(0.8, 1.0, XX / PW) ** 2 * (1.6 if side > 0 else 0.4)
            P = np.stack([side * XX, VV * hh, ZZ], -1); U = np.stack([XX / PW if side > 0 else 1 - XX / PW, (VV + 1) / 2], -1)
            if k == 0:
                g = G("page"); u = g.uv(); ink = g.image(printed_page(PW, PH, 11 + side, 42 if side < 0 else 43, side), u, data=True); fib = g.noise(g.obj(), 9.0, 4, 0.6); m = g.bsdf(Base_Color=g.mix(g.mix(lin((250, 247, 240)), lin((246, 241, 231)), fib), lin("#575060"), ink * 1.0), Roughness=0.72, Specular_IOR_Level=0.25, Normal=g.bump(fib, 0.10, 0.01))
            else: m = edge.m
            put(surf("page", P, m, flip=side < 0, uv=U), name="page")
    # the strip of card
    pr = prof[-1]; sx = np.linspace(-PW + 0.80, -PW + 2.25, 14); sy = np.linspace(-9.05, 8.75, 60); SX, SY = np.meshgrid(sx, sy, indexing="ij"); base = np.interp(-SX, pr[:, 0], pr[:, 1]); SZ = base + 0.055 + 0.16 * smoothstep(6.0, 8.75, SY) ** 2 + 0.05 * smoothstep(-7.0, -9.05, SY) ** 2; rot = R(0.7); c = np.array([-PW + 1.5, 0]); RX = c[0] + (SX - c[0]) * math.cos(rot) - (SY - c[1]) * math.sin(rot); RY = c[1] + (SX - c[0]) * math.sin(rot) + (SY - c[1]) * math.cos(rot)
    st = G("strip"); so = st.obj(); st.bsdf(Base_Color=lin("#FFAE12"), Roughness=0.62, Specular_IOR_Level=0.3, Normal=st.bump(st.noise(so, 14.0, 3), 0.12, 0.01)); me = surf("strip", np.stack([RX, RY, SZ], -1), st.m); ob = put(me, name="strip"); md = ob.modifiers.new("thick", "SOLIDIFY"); md.thickness = 0.05; md.offset = 1.0; bv = ob.modifiers.new("edge", "BEVEL"); bv.width = 0.012; bv.segments = 2
    shoot("book", (-15.4, -12.0, 17.0, 11.4), spp=96, meta=dict(rects=dict(strip=[-PW + 0.80, -9.05, -PW + 2.25, 8.75])))


# ====================================================================================================================
# 9. the drawing: a daisy copied by somebody who does not see its left side
def pencil_lines(w, h, px=120):
    """The daisy as pencil strokes on paper. Returns how much graphite lies where, 0..1."""
    from scipy.spatial import cKDTree
    rng = np.random.default_rng(17); W_, H_ = int(w * px), int(h * px); ink = np.zeros((H_, W_)); ax, ay = (np.arange(W_) + 0.5) / px - w / 2, h / 2 - (np.arange(H_) + 0.5) / px; tooth = noise2((H_, W_), 620, 3, 3, 0.75)
    def wob(n, amp, k): return amp * ndimage.gaussian_filter1d(rng.normal(size=n + 200), k, mode="wrap")[100:-100] * math.sqrt(k) * 1.9
    def stroke(pts, press=0.85, width=0.034, shake=0.030, ends=(0.5, 0.35)):
        nonlocal ink
        p = smooth_path(pts, max(60, int(60 * sum(math.dist(a, b) for a, b in zip(pts, pts[1:]))))); n = len(p); p = p + np.stack([wob(n, shake, 26) + wob(n, shake * 0.30, 7), wob(n, shake, 26) + wob(n, shake * 0.30, 7)], 1); s = np.linspace(0, 1, n)
        pr = press * (1 + wob(n, 0.16, 40)) * (ends[0] + (1 - ends[0]) * smoothstep(0, 0.10, s)) * (ends[1] + (1 - ends[1]) * (1 - smoothstep(0.86, 1.0, s))); i0, i1 = np.searchsorted(-ay, [-(p[:, 1].max() + 0.2), -(p[:, 1].min() - 0.2)]); j0, j1 = np.searchsorted(ax, [p[:, 0].min() - 0.2, p[:, 0].max() + 0.2]); XX, YY = np.meshgrid(ax[j0:j1], ay[i0:i1])
        d, i = cKDTree(p).query(np.stack([XX.ravel(), YY.ravel()], 1), distance_upper_bound=0.16); ok = np.isfinite(d); v = np.zeros(d.shape); v[ok] = pr[i[ok]] * np.exp(-(d[ok] / (1.38 * width * (0.75 + 0.45 * pr[i[ok]]))) ** 2.4); v = v.reshape(XX.shape); ink[i0:i1, j0:j1] = 1 - (1 - ink[i0:i1, j0:j1]) * (1 - np.clip(v, 0, 0.97))
    cx, cy = -1.15, 3.00; r = 1.55
    a = np.linspace(R(100), R(100 + 378), 26); stroke([(cx + r * (1 + 0.035 * math.sin(2 * q + 1)) * math.cos(q) * (1 + 0.012 * i / 5), cy + r * 0.97 * math.sin(q) + 0.012 * i / 3) for i, q in enumerate(a)], 0.95, 0.036)
    for q in range(60):                                    # the seeds in the middle, dabbed in, fewer toward the left
        x_, y_ = rng.normal(0.36, 0.60), rng.normal(0, 0.62)
        if math.hypot(x_, y_) < 1.18 and x_ > -0.65: stroke([(cx + x_, cy + y_), (cx + x_ + rng.uniform(-0.07, 0.07), cy + y_ - rng.uniform(0.03, 0.10))], rng.uniform(0.5, 0.9), 0.034, 0.006, (0.8, 0.5))
    for deg, L_, wd in ((83, 3.25, 0.84), (57, 3.50, 0.92), (32, 3.35, 0.90), (7, 3.62, 0.94), (-18, 3.35, 0.88), (-43, 3.45, 0.90), (-67, 3.10, 0.80)):
        q = R(deg + rng.uniform(-3, 3)); c, s_ = math.cos(q), math.sin(q); L_ *= rng.uniform(0.95, 1.05); o_ = r * 1.02; pts = [(o_, -0.30 * wd), (o_ + 0.38 * L_, -0.80 * wd), (o_ + 0.78 * L_, -0.74 * wd), (o_ + 0.99 * L_, -0.18 * wd), (o_ + 0.93 * L_, 0.42 * wd), (o_ + 0.62 * L_, 0.82 * wd), (o_ + 0.26 * L_, 0.66 * wd), (o_ - 0.04, 0.30 * wd)]
        stroke([(cx + u * c - v * s_, cy + u * s_ + v * c) for u, v in pts], rng.uniform(0.80, 0.98), 0.036, 0.034)
        for v in ((-0.12, 0.16) if rng.random() < 0.6 else (0.04,)): stroke([(cx + u * c - (v * wd) * s_, cy + u * s_ + (v * wd) * c) for u in (o_ + 0.18, o_ + 0.34 * L_, o_ + rng.uniform(0.48, 0.62) * L_)], 0.48, 0.028, 0.018, (0.7, 0.2))
    stroke([(cx - 0.22, cy - r + 0.01), (cx - 0.10, cy - 3.5), (cx - 0.32, cy - 5.9), (cx + 0.02, cy - 8.3), (cx - 0.12, cy - 10.4)], 0.95, 0.040, 0.040); stroke([(cx + 0.12, cy - r - 0.01), (cx + 0.22, cy - 3.4), (cx + 0.00, cy - 5.8), (cx + 0.34, cy - 8.2), (cx + 0.22, cy - 10.3)], 0.88, 0.036, 0.040)
    lx, ly = cx + 0.12, cy - 7.4; stroke([(lx, ly), (lx + 0.9, ly + 1.25), (lx + 2.2, ly + 1.75), (lx + 3.2, ly + 1.45), (lx + 2.7, ly + 0.55), (lx + 1.5, ly - 0.05), (lx + 0.05, ly - 0.10)], 0.88, 0.036, 0.034); stroke([(lx + 0.15, ly + 0.05), (lx + 1.3, ly + 0.75), (lx + 2.6, ly + 1.22)], 0.6, 0.030, 0.025, (0.7, 0.2))
    g = np.clip((ink * 1.70 - 0.32 - 0.46 * (tooth * 0.5 + 0.5)) * 2.1, 0, 1); g = ndimage.gaussian_filter(g, 0.7); return np.clip(0.90 * g + 0.12 * ndimage.gaussian_filter(ink, 3), 0, 0.96).astype(np.float32)

def pencil(at, angle, length=13.2, z=0.36):
    """A six-sided pencil in the brand's yellow, sharpened, its far end dipped in violet. The point is at `at`; the body runs off along `angle`."""
    ap = 0.35; n = 700; q = np.r_[np.linspace(0, 2.6, 420), np.linspace(2.62, length - 0.12, 240), length - 0.12 + 0.12 * np.sin(np.linspace(0, math.pi / 2, 14))]; th = np.linspace(0, 2 * np.pi, 180, endpoint=False); f = (th + np.pi / 6) % (np.pi / 3) - np.pi / 6; hexa = ap / np.cos(f); hexa = -np.log(np.exp(-28 * hexa) + math.exp(-28 * ap * 1.105)) / 28 + 0.012; cone = (q * math.tan(R(10.8)))[:, None] + 0.018
    end = np.where(q > length - 0.12, np.sqrt(np.clip(1 - ((q - length + 0.12) / 0.12) ** 2, 0, 1)) * 0.10 + 0.90, 1.0)[:, None]; end[-1] = 0.0; rr = np.minimum(hexa[None] * end, cone); paint = smoothstep(-0.004, 0.006, cone - hexa[None]); lead_ = 1 - smoothstep(0.118, 0.124, cone); QQ = np.repeat(q[:, None], 180, 1)
    P = np.stack([QQ, rr * np.cos(th), rr * np.sin(th)], -1); g = G("pencil"); o = g.obj(); pa, le, px = g.attr("paint"), g.attr("lead"), g.xyz(o)[0]; wood = g.mix(lin("#E3B98A"), lin("#CF9C68"), g.noise(g.scale(o, (1.0, 9.0, 9.0)), 3.0, 4, 0.6).to(0.35, 0.7)); body = g.mix(lin("#FFAA0C"), lin("#2C1246"), px.to(length - 1.52, length - 1.50)); ring = px.to(length - 1.74, length - 1.73) * (1.0 - px.to(length - 1.52, length - 1.51)); body = g.mix(body, lin((248, 246, 242)), ring)
    g.bsdf(Base_Color=g.mix(g.mix(wood, body, pa), lin("#3B3940"), le), Roughness=pa.to(0, 1, 0.62, 0.22), IOR=1.5, Coat_Weight=pa * 0.6, Coat_Roughness=0.06, Metallic=0.0, Normal=g.bump(g.noise(g.scale(o, (0.6, 14.0, 14.0)), 2.0, 3) * (1.0 - pa), 0.25, 0.01))
    return put(surf("pencil", P, g.m, wrap_v=True, flip=True, attrs=dict(paint=np.broadcast_to(paint, QQ.shape), lead=np.broadcast_to(lead_, QQ.shape))), matrix=Matrix.Translation((at[0], at[1], z)) @ Matrix.Rotation(angle, 4, "Z") @ Matrix.Rotation(R(0.35), 4, "Y") @ Matrix.Rotation(R(30), 4, "X"), name="pencil")

def drawing():
    sc = studio(); W_, H_ = 15.0, 19.0; ink = pencil_lines(W_, H_); u = np.linspace(-0.5, 0.5, 120); v = np.linspace(-0.5, 0.5, 150); U, V = np.meshgrid(u, v, indexing="ij"); X_, Y_ = U * W_, V * H_; P0 = np.stack([X_, Y_, 0 * X_], -1)
    Z = 0.035 + 0.030 * (1 + noise3(P0, 0.07, 4, 2)); corner = lambda sx, sy, k, reach: k * np.clip(1 - ((sx * W_ / 2 - X_) * sx + (sy * H_ / 2 - Y_) * sy) / reach, 0, 1) ** 2.2; Z = Z + corner(1, 1, 0.75, 5.2) + corner(-1, -1, 0.42, 4.2) + corner(-1, 1, 0.12, 4.0)
    g = G("paper"); uv = g.uv(); a = g.image(ink, uv, data=True); o = g.obj(); fib = g.noise(o, 16.0, 4, 0.65); g.bsdf(Base_Color=g.mix(g.mix(lin((251, 250, 246)), lin((246, 244, 238)), fib), lin("#3A383E"), a), Roughness=0.86, Specular_IOR_Level=0.2, Normal=g.bump(fib, 0.22, 0.012))
    ob = put(surf("sheet", np.stack([X_, Y_, Z], -1), g.m, uv=np.stack([U + 0.5, V + 0.5], -1)), (0, 0, 0), (0, 0, R(-1.6)), name="sheet"); md = ob.modifiers.new("thick", "SOLIDIFY"); md.thickness = 0.022; md.offset = -1
    pencil((5.05, -3.4), R(-60.5), 13.2, 0.47); shoot("drawing", (-8.9, -16.4, 13.7, 10.7), spp=128)


# ====================================================================================================================
# 10. the daisy: the brand's own flower. Eight broad petals, none of them on the middle line
def daisy_petal(mat, seed, length=2.52, width=0.93, torn=False, root=0.46):
    """One petal lying along +x from the edge of the middle. With torn, only a ragged stub of it is left."""
    rng = np.random.default_rng(seed); nu, nv = 130, 91; u, v = np.linspace(0, 1, nu)[:, None], np.sin(np.linspace(-math.pi / 2, math.pi / 2, nv))[None]; notch = rng.uniform(0.008, 0.026)
    tip = 1 - 0.385 * (1 - np.sqrt(np.clip(1 - np.abs(v) ** 2.25, 0, 1))) - notch * np.exp(-((v - rng.uniform(-0.25, 0.25)) / 0.13) ** 2) - rng.uniform(0.0, 0.012) * np.exp(-((v - rng.choice([-0.45, 0.45])) / 0.12) ** 2) + 0.012 * np.sin(2.2 * v + seed)
    stop = tip if not torn else rng.uniform(0.17, 0.25) + 0.05 * noise3(np.stack([v * 1.0, 0 * v, 0 * v + seed], -1), 1.6, seed, 3, 0.75) - 0.06 * np.abs(v)
    uu = u * stop; shape = 0.40 + 0.60 * smoothstep(0.0, 0.62, uu) ** 0.9; skew = rng.uniform(-0.05, 0.05); y = v * width * shape + skew * np.sin(np.pi * uu); x = root + uu * length
    lift = 0.44 + rng.uniform(0.10, 0.17) * np.sin(np.pi * np.clip(uu, 0, 1) ** 0.85) - rng.uniform(0.10, 0.20) * uu ** 2.2; cup = 0.075 * (v ** 2) * smoothstep(0.05, 0.5, uu); groove = -0.050 * (np.exp(-((v - 0.32 - 0.04 * np.sin(3 * uu)) / 0.10) ** 2) + np.exp(-((v + 0.32 + 0.04 * np.sin(3 * uu)) / 0.10) ** 2)) * smoothstep(0.02, 0.25, uu) * (1 - smoothstep(0.80, 1.0, uu)); mid = 0.030 * np.exp(-(v / 0.16) ** 2) * (1 - smoothstep(0.7, 1.0, uu))
    P0 = np.stack([np.broadcast_to(uu * 2.5, (nu, nv)), np.broadcast_to(v * 1.0, (nu, nv)), np.zeros((nu, nv)) + seed * 0.37], -1); frill = 0.060 * noise3(P0, 0.75, seed, 2) * (0.25 + np.abs(v) ** 2) * smoothstep(0.25, 0.9, uu) - 0.05 * smoothstep(0.90, 1.0, uu) + 0.030 * noise3(P0, 0.45, seed + 5, 2)
    z = lift + cup + groove + mid + frill
    if torn: z = z + 0.10 * (uu / stop) ** 2 * (0.5 + 0.5 * np.sin(5 * v + seed)); 
    P = np.stack([np.broadcast_to(x, (nu, nv)), np.broadcast_to(y, (nu, nv)), np.broadcast_to(z, (nu, nv))], -1); wound = np.broadcast_to(smoothstep(0.80, 1.0, uu / stop) if torn else 0 * uu, (nu, nv)); return surf("petal", P, mat, uv=np.stack([np.broadcast_to(uu, (nu, nv)), np.broadcast_to((v + 1) / 2, (nu, nv))], -1), attrs=dict(wound=wound))

def petal_material(lit):
    g = G("petal"); uv = g.uv(); u, v, _ = g.xyz(uv); r = g.rand(); lines = g.noise(g.vec(u * 1.3, v * 17.0, r * 9.0), 2.0, 4, 0.6, 0.25); fine = g.noise(g.vec(u * 3.0, v * 60.0, r * 5.0), 2.0, 3, 0.6); base = 1.0 - u.to(0.02, 0.34, smooth=True)
    if lit: c = g.mix(lin("#FFAE14"), lin("#F98F05"), lines.to(0.35, 0.72)); c = g.mix(c, lin("#E56A00"), base * 0.85); c = g.mix(c, lin("#FFC23A"), u.to(0.72, 1.0) * 0.45)
    else: c = g.mix((0.925, 0.925, 0.915), (0.865, 0.868, 0.885), lines.to(0.38, 0.74)); c = g.mix(c, lin("#DDE0A8"), base * 0.62)
    c = g.mix(c, lin("#C98A2B" if lit else "#D9C795"), g.attr("wound") * 0.75)
    return g.bsdf(Base_Color=c, Roughness=0.52, IOR=1.42, Thin_Wall=True, Subsurface_Weight=0.42, Sheen_Weight=0.05, Normal=g.bump(lines * 0.8 + fine * 0.35, 0.42, 0.022))

def daisy_heart(M):
    """The domed middle: some hundreds of tiny florets on the golden-angle spiral, open at the rim, still buds at the top."""
    rng = np.random.default_rng(8); RD, N_ = 0.80, 430; dome = lambda q: 0.50 + 0.40 * np.sqrt(np.clip(1 - (q / (RD * 1.10)) ** 2, 0, 1)); b = G("heart"); b.bsdf(Base_Color=lin("#C97A08"), Roughness=0.7); put(lathe("heart", [(0, dome(0) - 0.05)] + [(q, float(dome(q)) - 0.05) for q in np.linspace(0.05, RD, 20)] + [(RD + 0.02, 0.45), (RD - 0.1, 0.30)], b.m, seg=96, n=60), matrix=M, name="heart")
    g = G("floret"); at = g.attr("tip"); r = g.rand(); o_ = g.mix(lin("#F2980A"), lin("#FFB81E"), r); g.bsdf(Base_Color=g.mix(o_, lin("#FFD04A"), at * 0.75), Roughness=0.48, Subsurface_Weight=0.25, Subsurface_Radius=(1.0, 0.6, 0.15), Subsurface_Scale=0.02); g2 = G("bud"); at = g2.attr("tip"); g2.bsdf(Base_Color=g2.mix(g2.mix(lin("#D98C0A"), lin("#EBAA1A"), g2.rand()), lin("#F3CB45"), at * 0.7), Roughness=0.42, Subsurface_Weight=0.25, Subsurface_Radius=(1.0, 0.6, 0.15), Subsurface_Scale=0.02)
    u, v = np.meshgrid(np.linspace(0, math.pi * 0.62, 12), np.linspace(0, 2 * np.pi, 20, endpoint=False), indexing="ij"); bud = surf("bud", np.stack([np.sin(u) * np.cos(v) * (1 + 0.10 * np.cos(5 * v) * np.sin(u)), np.sin(u) * np.sin(v) * (1 + 0.10 * np.cos(5 * v) * np.sin(u)), 1.35 * np.cos(u) - 0.18 * np.exp(-(u / 0.22) ** 2)], -1), g2.m, wrap_v=True, attrs=dict(tip=1 - smoothstep(0.1, 0.9, u))); opens = []
    for k in range(4):                                     # an open floret: a little cup with five points turned out
        t, v = np.meshgrid(np.linspace(0, 1, 16), np.linspace(0, 2 * np.pi, 60, endpoint=False), indexing="ij"); star = 0.5 + 0.5 * np.cos(5 * v + k); q = 0.16 + 0.55 * t ** 1.1 + 0.62 * np.clip(t - 0.55, 0, 1) * (star ** 1.3) * 1.7; z = 1.1 * np.sin(np.clip(t, 0, 1) * 1.75) - 0.35 * np.clip(t - 0.75, 0, 1) * star; hole = 0.75 * np.exp(-((t) / 0.25) ** 2); opens.append(surf(f"open{k}", np.stack([q * np.cos(v), q * np.sin(v), z + 0.2 - hole * 0], -1), g.m, wrap_v=True, attrs=dict(tip=smoothstep(0.45, 1.0, t))))
    for i in range(N_):
        q = RD * math.sqrt((i + 0.5) / N_); a = i * math.pi * (3 - math.sqrt(5)); x, y = q * math.cos(a), q * math.sin(a); z = float(dome(q)); sl = (float(dome(q + 0.01)) - float(dome(max(0, q - 0.01)))) / 0.02; sl = max(sl, -1.4); openness = smoothstep(0.46, 0.72, q / RD + rng.uniform(-0.05, 0.05)); rad = 0.0375 * (0.80 + 0.45 * q / RD) * rng.uniform(0.92, 1.1); me = opens[rng.integers(4)] if openness > 0.5 else bud; k = 1.12 if openness > 0.5 else 1.0
        put(me, matrix=M @ tilt(sl * math.cos(a), sl * math.sin(a), rng.uniform(0, 6.28), z - 0.02, x, y, rad * k), name="floret")

def daisy_scene(missing=(), lit=False, mirror=False):
    sc = studio(); rng = np.random.default_rng(6); M = Matrix.Diagonal((-1 if mirror else 1, 1, 1, 1)); mat = petal_material(lit)
    for k in range(8):
        a = 22.5 + 45 * k; turn = R(a + rng.uniform(-1.6, 1.6)); L_, w = 2.50 * rng.uniform(0.97, 1.03), 0.955 * rng.uniform(0.96, 1.04); lean = R(6.5 + rng.uniform(-1.5, 1.5)); dip = R(rng.uniform(-2.0, 2.5)); gone = a in missing; me = daisy_petal(mat, 30 + k, L_, w, torn=gone)
        put(me, matrix=M @ Matrix.Rotation(turn, 4, "Z") @ Matrix.Rotation(dip, 4, "Y") @ Matrix.Rotation(lean, 4, "X"), name="petal")
    daisy_heart(M)

DAISY_BOX = (-3.35, -4.05, 4.45, 3.35); DAISY_META = dict(points=dict(centre=[0, 0]), lengths=dict(radius=3.0), note="3 times the scale of the main set")
def daisy(): daisy_scene(); shoot("daisy", DAISY_BOX, ppc=132, spp=112, meta=DAISY_META)
def daisy_left(): daisy_scene(missing=(157.5, 202.5, 247.5)); shoot("daisy-broken-left", DAISY_BOX, ppc=132, spp=112, meta=DAISY_META)
def daisy_right(): daisy_scene(missing=(157.5, 202.5, 247.5), mirror=True); shoot("daisy-broken-right", DAISY_BOX, ppc=132, spp=112, meta=DAISY_META)
def daisy_lit(): daisy_scene(lit=True); shoot("daisy-lit", DAISY_BOX, ppc=132, spp=112, meta=DAISY_META)


def sheet(cols=5, tile=320):
    """Everything on the brand's colours, on one page."""
    names = [n for n in ORDER if (OUT / f"{n}.png").exists()]; info = json.loads((OUT / "kit.json").read_text())["pictures"]; rows = -(-len(names) // cols); page = Image.new("RGB", (cols * tile, rows * tile), "#FFFFFF"); f = ImageFont.truetype(font_file(), 15)
    colours = [MARIGOLD, LILAC, VIOLET, CREAM, WHITE]
    for i, n in enumerate(names):
        c = colours[(i + 2 * (i // cols)) % 5]; r, q = divmod(i, cols); im = Image.open(OUT / f"{n}.png").convert("RGBA"); k = min((tile - 30) / im.width, (tile - 44) / im.height); im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
        t = Image.new("RGBA", (tile, tile), c); t.alpha_composite(im, ((tile - im.width) // 2, 10 + (tile - 44 - im.height) // 2)); ImageDraw.Draw(t).text((12, tile - 12), n + ("" if info.get(n, {}).get("status") == "final" else "  (rough)"), font=f, fill="#FFFFFF" if c == VIOLET else VIOLET, anchor="ls"); page.paste(t.convert("RGB"), (q * tile, r * tile))
    page.save(OUT / "sheet.jpg", quality=90); print("sheet", page.size, len(names))

ORDER = ["plate", "bowl", "berry", "berry2", "berry3", "mug", "glasses", "pills", "pills-large", "phone", "clock", "book", "drawing", "daisy", "daisy-broken-left", "daisy-broken-right", "daisy-lit", "plate-full", "plate-clean"]
KIT = dict(plate=plate, bowl=bowl, berry=berry, berry2=berry2, berry3=berry3, mug=mug, glasses=glasses, pills=pills, phone=phone, clock=clock)
KIT.update({"turn": turn, "eat": eat, "plate-from-turn": plate_from_turn, "pills-large": pills_large, "book": book, "drawing": drawing, "daisy": daisy, "daisy-broken-left": daisy_left, "daisy-broken-right": daisy_right, "daisy-lit": daisy_lit})
if __name__ == "__main__" and "--sheet" in sys.argv: sheet()
elif __name__ == "__main__":
    names = arg("--only"); names = names.split(",") if names else [n for n in KIT if n not in ("turn", "eat", "plate-from-turn")]
    for n in names:
        t = time.time()
        if REGRADE:
            for f in sorted(WORK.glob(f"{n}.npz")): develop(f.stem); publish(f.stem)
        else: KIT[n](); print(f"{n}: {(time.time() - t) / 60:.1f} min in all", flush=True)
