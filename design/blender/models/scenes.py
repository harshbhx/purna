"""Blender pictures around Purna's models (models.py makes the models themselves, and needs no Blender).

    $PY models.py --look lamp,daisy [--quick]        # look/<thing>-seat.jpg and -turn.jpg: the finished GLBs, as judged from a chair
    $PY models.py --table wide,tall [--quick]        # look/on-your-table-*.png: "Next, on your own table"
    $PY models.py --room [--quick]                   # web/room.webp and .avif: the evening room, all the way round

1 Blender unit is 1 cm, x is right, y is away from the person, z is up. The table's top is z = 0.
"""
import math, os, sys, time
from pathlib import Path
import bpy, bmesh
import numpy as np
from mathutils import Matrix, Vector
from PIL import Image
from models import HERE, LOOK, QUICK, R, SNAP, WEB, WORK, arg, col, l2s, ndimage, s2l, smooth_path, ss, to8, unit

LIN = lambda c: tuple(float(v) for v in col(c))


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
    def fract(a): return a.op("FRACT")
    def floor(a): return a.op("FLOOR")
    def to(a, f0, f1, t0=0.0, t1=1.0, smooth=False):
        n = a.g.nt.nodes.new("ShaderNodeMapRange"); n.interpolation_type = "SMOOTHSTEP" if smooth else "LINEAR"
        for k, v in zip(range(5), (a, f0, f1, t0, t1)): a.g.put(n.inputs[k], v)
        return X(a.g, n.outputs[0])

class G:
    """One material."""
    def __init__(self, name): self.m = bpy.data.materials.new(name); self.open(self.m)
    def open(self, m):
        self.m = m; self.nt = m.node_tree
        if self.nt is None: m.use_nodes = True; self.nt = m.node_tree
        self.b = next((n for n in self.nt.nodes if n.bl_idname == "ShaderNodeBsdfPrincipled"), None); self.out = next(n for n in self.nt.nodes if n.bl_idname == "ShaderNodeOutputMaterial"); return self
    @staticmethod
    def of(m): return G.__new__(G).open(m)
    def put(self, sock, v):
        if isinstance(v, X): self.nt.links.new(v.s, sock)
        elif isinstance(v, (tuple, list, np.ndarray)) and sock.type == "RGBA" and len(v) == 3: sock.default_value = (*[float(q) for q in v], 1.0)
        else: sock.default_value = v
    def node(self, kind, out=0, props=None, **inputs):
        n = self.nt.nodes.new(kind)
        for k, v in (props or {}).items(): setattr(n, k, v)
        for k, v in inputs.items(): self.put(n.inputs[k.replace("_", " ")], v)
        return X(self, n.outputs[out])
    def bsdf(self, **inputs):
        for k, v in inputs.items(): self.put(self.b.inputs[k.replace("_", " ")], v)
        return self
    def surface(self, sh): self.nt.links.new(sh.s, self.out.inputs["Surface"]); return self
    def obj(self): return self.node("ShaderNodeTexCoord", "Object")
    def xyz(self, v):
        n = self.nt.nodes.new("ShaderNodeSeparateXYZ"); self.put(n.inputs[0], v); return [X(self, o) for o in n.outputs]
    def vec(self, x=0.0, y=0.0, z=0.0):
        n = self.nt.nodes.new("ShaderNodeCombineXYZ")
        for i, v in enumerate((x, y, z)): self.put(n.inputs[i], v)
        return X(self, n.outputs[0])
    def noise(self, v, scale, detail=2.0, rough=0.5, distort=0.0): return self.node("ShaderNodeTexNoise", 0, Vector=v, Scale=scale, Detail=detail, Roughness=rough, Distortion=distort)
    def ramp(self, x, stops):
        n = self.nt.nodes.new("ShaderNodeValToRGB"); cr = n.color_ramp; self.put(n.inputs[0], x)
        while len(cr.elements) < len(stops): cr.elements.new(0.5)
        for e, (p, c) in zip(cr.elements, stops): e.position = p; e.color = (*(LIN(c) if isinstance(c, str) else c), 1.0)
        return X(self, n.outputs[0])
    def mix(self, a, b, f=0.5, blend="MIX"):
        n = self.nt.nodes.new("ShaderNodeMix"); n.data_type = "RGBA"; n.blend_type = blend; n.clamp_factor = True; pick = lambda name, t: next(i for i in n.inputs if i.name == name and i.type == t); lit = lambda c: LIN(c) if isinstance(c, str) else c
        self.put(pick("Factor", "VALUE"), f); self.put(pick("A", "RGBA"), lit(a)); self.put(pick("B", "RGBA"), lit(b)); return X(self, next(o for o in n.outputs if o.type == "RGBA"))
    def bump(self, h, dist, normal=None):
        n = self.nt.nodes.new("ShaderNodeBump"); self.put(n.inputs["Height"], h); n.inputs["Strength"].default_value = 1.0; n.inputs["Distance"].default_value = dist
        if normal: self.put(n.inputs["Normal"], normal)
        return X(self, n.outputs[0])
    def add(self, a, b): n = self.nt.nodes.new("ShaderNodeAddShader"); self.put(n.inputs[0], a); self.put(n.inputs[1], b); return X(self, n.outputs[0])
    def blend(self, a, b, f): n = self.nt.nodes.new("ShaderNodeMixShader"); self.put(n.inputs[0], f); self.put(n.inputs[1], a); self.put(n.inputs[2], b); return X(self, n.outputs[0])

def plain(name, c, rough=0.6, **k): return G(name).bsdf(Base_Color=LIN(c), Roughness=rough, **k)
def shine(name, c, strength): g = G(name); return g.surface(g.node("ShaderNodeEmission", 0, Color=LIN(c), Strength=strength))


# ====================================================================================================================
# scene, shapes, camera
def fresh(depth=6):
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = "CYCLES"; c = sc.cycles; c.device = "CPU"; c.use_adaptive_sampling = True; c.adaptive_threshold = 0.04 if QUICK else 0.012; c.adaptive_min_samples = 12 if QUICK else 48; c.use_denoising = True; c.denoiser = "OPENIMAGEDENOISE"; c.denoising_input_passes = "RGB_ALBEDO_NORMAL"; c.denoising_prefilter = "ACCURATE"
    c.max_bounces = depth; c.diffuse_bounces = depth; c.glossy_bounces = 4; c.transmission_bounces = 6; c.transparent_max_bounces = 40; c.caustics_reflective = c.caustics_refractive = False; c.sample_clamp_indirect = 6.0; c.blur_glossy = 0.6; sc.render.threads_mode = "FIXED"; sc.render.threads = 2
    sc.render.image_settings.file_format = "OPEN_EXR"; sc.render.image_settings.color_mode = "RGBA"; sc.render.image_settings.color_depth = "32"; w = bpy.data.worlds.new("world"); sc.world = w
    if w.node_tree is None: w.use_nodes = True
    return sc
def world(color=(0, 0, 0), picture=None):
    nt = bpy.context.scene.world.node_tree; bg = next(n for n in nt.nodes if n.bl_idname == "ShaderNodeBackground"); bg.inputs["Strength"].default_value = 1.0
    if picture is None: bg.inputs["Color"].default_value = (*color, 1); return
    h, w = picture.shape[:2]; im = bpy.data.images.new("around", w, h, float_buffer=True, is_data=True); im.pixels.foreach_set(np.concatenate([picture, np.ones((h, w, 1))], -1).astype(np.float32)[::-1].ravel()); im.pack(); e = nt.nodes.new("ShaderNodeTexEnvironment"); e.image = im; nt.links.new(e.outputs[0], bg.inputs["Color"])

def mesh(name, V, F, mat=None, smooth=False):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(float(q) for q in v) for v in V], [], [tuple(int(i) for i in f) for f in F]); me.polygons.foreach_set("use_smooth", np.full(len(me.polygons), smooth)); me.update()
    if mat: me.materials.append(mat.m)
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); return o
def box(name, at, size, mat, bevel=0.6, turn=0.0):
    """at: the middle of its foot."""
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0); bmesh.ops.scale(bm, vec=size, verts=bm.verts); bevel = min(bevel, 0.45 * min(size))
    if bevel > 0: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bevel, segments=3, affect="EDGES", profile=0.5)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); me.polygons.foreach_set("use_smooth", np.full(len(me.polygons), True)); me.materials.append(mat.m); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); o.location = (at[0], at[1], at[2] + size[2] / 2); o.rotation_euler = (0, 0, R(turn)); return o
def lathe(name, pts, mat, at=(0, 0, 0), seg=96, n=120):
    p = smooth_path(pts, n); th = np.linspace(0, 2 * np.pi, seg, endpoint=False); r = np.maximum(p[:, :1], 1e-4); P = np.stack([r * np.cos(th), r * np.sin(th), np.broadcast_to(p[:, 1:], (n, seg))], -1).reshape(-1, 3); F = [(i * seg + j, i * seg + (j + 1) % seg, (i + 1) * seg + (j + 1) % seg, (i + 1) * seg + j) for i in range(n - 1) for j in range(seg)]; o = mesh(name, P, F, mat, True); o.location = at; return o
def tube(name, path, rad, mat, seg=20, flat=1.0, up=(0, 0, 1), closed=False):
    P = np.asarray(path, float); n = len(P); rad = np.broadcast_to(np.asarray(rad, float), (n,)); T_ = np.gradient(P, axis=0) if not closed else np.roll(P, -1, 0) - np.roll(P, 1, 0); T_ = unit(T_); S = unit(np.cross(T_, np.asarray(up, float))); Q = np.cross(S, T_); a = np.linspace(0, 2 * np.pi, seg, endpoint=False); ring = P[:, None] + rad[:, None, None] * (np.cos(a)[None, :, None] * S[:, None] + flat * np.sin(a)[None, :, None] * Q[:, None]); m = n if closed else n - 1
    F = [(i * seg + j, ((i + 1) % n) * seg + j, ((i + 1) % n) * seg + (j + 1) % seg, i * seg + (j + 1) % seg) for i in range(m) for j in range(seg)] + ([] if closed else [tuple(range(seg)), tuple(range(n * seg - 1, (n - 1) * seg - 1, -1))]); return mesh(name, ring.reshape(-1, 3), F, mat, True)
def lamp_light(kind, at, power, color=(1, 1, 1), size=1.0, to=None, size_y=None, name="light"):
    d = bpy.data.lights.new(name, kind); d.energy = power; d.color = color; o = bpy.data.objects.new(name, d); bpy.context.scene.collection.objects.link(o); o.location = at; o.visible_camera = False
    if kind == "AREA": d.shape = "RECTANGLE"; d.size, d.size_y = size, size_y or size
    elif kind == "SUN": d.angle = size
    else: d.shadow_soft_size = size
    if to is not None: o.rotation_euler = (Vector(to) - Vector(at)).to_track_quat("-Z", "Y").to_euler()
    return o

def camera(eye, to=None, wide=50.0, across=None, focus=None, iris=0.0, name="cam"):
    """wide: degrees from left to right. across: cm from left to right, without perspective. iris: how wide the eye is open (cm)."""
    c = bpy.data.cameras.new(name); o = bpy.data.objects.new(name, c); bpy.context.scene.collection.objects.link(o); bpy.context.scene.camera = o; c.sensor_fit = "HORIZONTAL"; c.clip_end, c.clip_start = 4000, 0.5
    if across: c.type = "ORTHO"; c.ortho_scale = across
    else: c.angle = R(wide)
    if iris: c.lens = 1000.0 * iris; c.sensor_width = 2 * c.lens * math.tan(R(wide) / 2); c.dof.use_dof = True; c.dof.focus_distance = focus; c.dof.aperture_fstop = 1.0       # a lens of iris metres at f/1 opens just `iris` units wide
    o.location = eye; o.rotation_euler = (Vector(to) - Vector(eye)).to_track_quat("-Z", "Y").to_euler() if to is not None else (R(90), 0, 0); return o

def shoot(W, H, spp, clear=False):
    """Renders; returns linear light (H, W, 4), row 0 at the top."""
    sc = bpy.context.scene; sc.cycles.samples = spp; sc.render.film_transparent = clear; sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = W, H, 100; f = f"/tmp/purna-{os.getpid()}.exr"; sc.render.filepath = f; t = time.time(); bpy.ops.render.render(write_still=True)
    im = bpy.data.images.load(f); a = np.empty(W * H * 4, np.float32); im.pixels.foreach_get(a); bpy.data.images.remove(im); os.remove(f); print(f"  {W}x{H}, {spp} samples: {time.time() - t:.0f} s", flush=True); return a.reshape(H, W, 4)[::-1].copy()

def neutral(c):
    """Khronos PBR Neutral, the curve the browser version uses: keeps the colours of things true, and rolls only the highlights off to white."""
    x = c.min(-1, keepdims=True); c = c - np.where(x < 0.08, x - 6.25 * x * x, 0.04); peak = np.maximum(c.max(-1, keepdims=True), 1e-9); start, d = 0.76, 0.24; new = 1 - d * d / (peak + d - start); t = c * (new / peak); g = 1 - 1 / (0.15 * (peak - new) + 1); return np.clip(np.where(peak < start, c, t * (1 - g) + new * g), 0, 1)
def save(rgb, path, exposure=1.0, quality=93): im = Image.fromarray(to8(l2s(neutral(np.maximum(rgb.astype(float), 0) * exposure)), 0.5), "RGB"); im.save(path, **({} if str(path).endswith("png") else dict(quality=quality))); print(path, flush=True)


# ====================================================================================================================
# the finished things
def things(kind, web=True):
    """The GLB, read back by Blender's own importer, in cm: mesh datas by name."""
    before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=str((WEB if web else SNAP) / f"{kind}.glb")); new = [o for o in bpy.data.objects if o not in before]; out = {}
    for o in new:
        if o.type == "MESH": o.data.transform(Matrix.Scale(100, 4) @ o.matrix_world); out[o.name] = o.data
    for o in new: bpy.data.objects.remove(o)
    if "lamp_flame" in out:                                # light that is added to whatever is behind it
        g = G("flame, added"); e = g.node("ShaderNodeEmission", 0, Color=g.node("ShaderNodeVertexColor", "Color", dict(layer_name=out["lamp_flame"].color_attributes[0].name)), Strength=FLAME[0]); out["lamp_flame"].materials.clear(); out["lamp_flame"].materials.append(g.surface(g.add(e, g.node("ShaderNodeBsdfTransparent", 0, Color=(1, 1, 1)))).m)
    return out
FLAME = [1.0]
def stand(me, x=0.0, y=0.0, turn=0.0, size=1.0, z=0.0, name=None): o = bpy.data.objects.new(name or me.name, me); bpy.context.scene.collection.objects.link(o); o.matrix_world = Matrix.Translation((x, y, z)) @ Matrix.Rotation(R(turn), 4, "Z") @ Matrix.Scale(size, 4); return o


# ====================================================================================================================
# oak
def oak(board=11.5, light="#C99C68", dark="#9A6B3C", gloss=0.42, seed=0.0, along="x"):
    """A kitchen table: boards of oiled oak, their arches, pores and flecks, a little uneven sheen."""
    g = G("oak"); o = g.obj(); x, y, z = g.xyz(o)
    if along == "y": x, y = y, x
    b = y / board + 0.37 + seed; k = b.floor(); r1, r2, r3 = (g.node("ShaderNodeTexWhiteNoise", 0, dict(noise_dimensions="1D"), W=k + s) for s in (0.13, 17.7, 41.9)); u = x + r1 * 400.0; v = (b.fract() - 0.5) * board
    slow = g.noise(g.vec(u * 0.018, v * 0.10, r2 * 30.0), 1.0, 3, 0.5); wob = g.noise(g.vec(u * 0.10, v * 0.55, r2 * 30.0), 1.0, 3, 0.55); d = ((v + (r3 - 0.5) * board * 1.1 + (wob - 0.5) * 0.9) ** 2.0 + ((slow - 0.5) * 16.0 + (r1 - 0.5) * 3.0) ** 2.0 + 0.4) ** 0.5; ring = (d / 0.42 + (g.noise(g.vec(u * 0.05, v * 1.2, r1 * 9.0), 1.0, 2) - 0.5) * 0.8).fract()
    late = ring.to(0.05, 0.85, 0.0, 1.0) * ring.to(1.0, 0.90, 0.0, 1.0); fibre = g.noise(g.vec(u * 0.22, v * 7.5, r1 * 11.0), 1.0, 4, 0.62); pore = g.noise(g.vec(u * 0.55, v * 26.0, r2 * 7.0), 1.0, 2, 0.6).to(0.60, 0.74); early = ring.to(0.30, 0.02, 0.0, 1.0); fleck = g.noise(g.vec(u * 0.9, v * 1.5, r3 * 5.0), 1.0, 3, 0.7).to(0.64, 0.76)
    c = g.mix(light, dark, (1.0 - late) * 0.62); c = g.mix(c, g.mix(c, dark, 0.75), fibre.to(0.45, 0.80) * 0.55); c = g.mix(c, "#5E3C1E", pore * (early * 0.75 + 0.15) * 0.75); c = g.mix(c, "#E0BC8C", fleck * 0.22); c = g.mix(c, g.mix(c, (0.0, 0.0, 0.0), 0.22), r2.to(0.0, 1.0) * 0.8); c = g.mix(c, "#D6A874", r3.to(0.55, 1.0) * 0.28)
    gap = (b.fract() - 0.5).abs().to(0.4925, 0.4985, smooth=True); c = g.mix(c, "#2B190C", gap * 0.9); worn = g.noise(o, 0.045, 4, 0.55); g.bsdf(Base_Color=c, Roughness=worn.to(0.3, 0.7, gloss - 0.09, gloss + 0.10) + pore * 0.12, IOR=1.48, Normal=g.bump(fibre * 0.25 - pore * early * 0.9 + late * 0.18 - gap * 2.6 + g.noise(o, 0.35, 2) * 0.5, 0.020)); return g


# ====================================================================================================================
# pictures to judge the models by
def window_light(w=512, h=256, az=150.0, el=42.0, key=26.0, size=13.0, soft=6.0, left=0.85, right=0.20, top=0.55, floor=0.35):
    """A room with a big window at the upper left, as a picture of everything around."""
    v, u = np.meshgrid((np.arange(h) + 0.5) / h, (np.arange(w) + 0.5) / w, indexing="ij"); a = (0.5 - u) * 2 * np.pi; pol = v * np.pi; d = np.stack([np.sin(pol) * np.cos(a), np.sin(pol) * np.sin(a), np.cos(pol)], -1); k = np.array([math.cos(R(el)) * math.cos(R(az)), math.cos(R(el)) * math.sin(R(az)), math.sin(R(el))])
    side = unit(np.cross([0, 0, 1], k)); upv = np.cross(k, side); t = 0.5 + 0.5 * (d[..., 0] * math.cos(R(az)) + d[..., 1] * math.sin(R(az))); f = right + (left - right) * ss(0.05, 0.95, t); f = f * (1 - ss(0.55, 1.0, d[..., 2])) + top * ss(0.55, 1.0, d[..., 2]); f = np.where(d[..., 2] < 0, floor, f)
    front = d @ k; ax, ay = np.degrees(np.arctan2(d @ side, front)), np.degrees(np.arctan2(d @ upv, front)); q = np.hypot(np.maximum(np.abs(ax) - (size - soft), 0), np.maximum(np.abs(ay) - (size - soft), 0)); f = f + key * np.where(front > 0, 1 - ss(0, soft, q), 0); return np.stack([f * 1.02, f, f * 0.96], -1)

def look(kind):
    """From the chair: whole, broken on the left, broken on the right. Then each turned on the spot."""
    small = 0.4 if QUICK else 1.0; spp = 16 if QUICK else 160; names = [f"{kind}_{k}" for k in ("whole", "broken_left", "broken_right")]
    def set_up(): fresh(); world(picture=window_light()); s = 90.0; mesh("table", [(-s, -s, 0), (s, -s, 0), (s, s, 0), (-s, s, 0)], [(0, 1, 2, 3)], oak()); return things(kind)
    m = set_up(); w = max(v.co.x for v in m[names[0]].vertices) * 2 if names[0] in m else 11
    if names[0] not in m: stand(m[kind]); names = None
    else: [stand(m[n], x) for n, x in zip(names, (0, -1.55 * w, 1.55 * w))]
    camera((0, -45, 24), (0, 0.4, 1.2), 2 * math.degrees(math.atan(2.55 * w / 51))); save(shoot(int(1500 * small), int(540 * small), spp), LOOK / f"{kind}-seat{'-quick' if QUICK else ''}.jpg", 0.85)
    if names is None or QUICK: return
    m = set_up(); w += 2.6; e = R(32)
    for j, n in enumerate(names): [stand(m[n], (i - 3.5) * w, (1 - j) * w * 1.55, i * 45) for i in range(8)]
    camera((0, -100 * math.cos(e), 100 * math.sin(e) + 1.2), (0, 0, 1.2), across=8.2 * w); save(shoot(2000, round(2000 * 3.1 * 1.55 * math.sin(e) / 8.2 + 60), spp), LOOK / f"{kind}-turn.jpg", 0.85)


# ====================================================================================================================
# "Next, on your own table": what someone wearing the glasses would see. The room, the table, the mug and the reading glasses are
# meant as real; the lamps and the flower are ours.
EYE, FLOOR = (0.0, -80.0, 47.0), -74.0
LAMPS = [("whole", 24, 22, 1), ("whole", 33.5, 9, 1), ("whole", 25, -5, 1), ("whole", 9.5, 34, 1), ("broken_right", 41, 28, 0), ("whole", -15, 33, 1), ("broken_left", -27, 13, 0), ("whole", -38, 28, 0), ("whole", -28.5, -4, 0), ("whole", -47, 8, 0)]
FLOWER = dict(at=(0, 8), size=34.0, white=(22.5, 67.5, 337.5, 292.5), marigold=(112.5, 247.5), missing=(157.5, 202.5))

def kitchen():
    """Somebody's kitchen in the morning: a big window on the left, a plain wall, a worktop with the things of every day. Seen only as a blur."""
    wall, white, wood_, tile = plain("wall", "#EFE4D4", 0.9), plain("white", "#F4EFE6", 0.6), plain("worktop", "#B98A58", 0.45), plain("tiles", "#C9B7A2", 0.5); green, steel, cream, blue, clay = plain("cupboards", "#8FA39A", 0.55), plain("steel", "#C8C6C0", 0.25, Metallic=1.0), plain("cream", "#EADFC9", 0.4), plain("blue", "#5F7F98", 0.6), plain("pot", "#B8704A", 0.8); leaf, dark = plain("leaves", "#4E7A3C", 0.6), plain("dark", "#3B3230", 0.5)
    box("floor", (40, 60, FLOOR - 4), (460, 560, 4), tile, 0); box("far wall", (40, 287, FLOOR), (460, 4, 260), wall, 0); box("right wall", (262, 60, FLOOR), (4, 560, 260), wall, 0); box("near wall", (40, -212, FLOOR), (460, 4, 260), wall, 0); box("ceiling", (40, 60, 186), (460, 560, 4), white, 0)
    # the left wall, with the window cut out of it, its bars and its sill
    for at, size in (((-167, -110, FLOOR), (4, 200, 260)), ((-167, 220, FLOOR), (4, 140, 260)), ((-167, 70, FLOOR), (4, 160, 80)), ((-167, 70, 138), (4, 160, 48))): box("left wall", at, size, wall, 0)
    for y in (-9, 43, 96, 149): box("bar", (-166, y, 6), (5, 3.4, 132), white, 0.4)
    for z in (6, 92, 135): box("bar", (-166, 70, z), (5, 160, 3.4), white, 0.4)
    box("sill", (-158, 70, 2), (22, 172, 4), white, 0.6); lathe("pot", [(0, 0), (6, 0), (8, 14), (8.5, 15), (7.5, 15), (7, 12), (0, 12)], clay, (-156, 120, 6)); rng = np.random.default_rng(4)
    for i in range(26): a, t = rng.uniform(0, 6.28), rng.uniform(0.3, 1.2); d = np.array([math.cos(a) * math.sin(t), math.sin(a) * math.sin(t), math.cos(t)]); q = np.array([-156, 120, 19]) + d * rng.uniform(9, 22); o = lathe("leaf", [(0, -5), (2.6, -1), (0, 6)], leaf, tuple(q), 8, 8); o.scale = (1, 0.25, 1); o.rotation_euler = (rng.uniform(-1, 1), rng.uniform(-1, 1), a)
    for y0 in (-14, 152): [box("curtain", (-160 + 2.5 * math.sin(i * 1.9), y0 + i * 3.2, FLOOR + 6), (5, 4.4, 232), cream, 1.6) for i in range(7)]
    # the worktop on the right, and what stands on it
    for x in (52, 114, 176, 236): box("cupboard", (x, 256, FLOOR + 8), (59, 58, 78), green, 1.0); box("handle", (x + 18, 225.5, 2), (12, 2, 1.6), steel, 0.6)
    box("worktop", (146, 255, 12), (254, 62, 4), wood_, 0.6); box("splash", (146, 284, 16), (254, 1.5, 48), white, 0); box("oven", (114, 226.4, FLOOR + 14), (52, 2, 58), dark, 1.0); box("towel", (102, 224.2, -36), (18, 1.6, 34), blue, 0.6)
    lathe("kettle", [(0, 0), (9, 0), (10, 4), (9, 14), (5, 19), (2, 21), (1.5, 23), (0, 23.5)], steel, (72, 250, 16)); lathe("jar", [(0, 0), (6, 0), (6.4, 12), (6, 15), (5.4, 15), (5, 2), (0, 2)], cream, (128, 258, 16)); [box("spoon", (126 + 2.2 * i, 258 + (i % 2) * 2, 20), (1.2, 1.0, 24 + 3 * (i % 3)), wood_, 0.5, 20 * i) for i in range(5)]; box("board", (156, 279, 16), (30, 2.4, 42), wood_, 1.0)
    lathe("bowl", [(0, 0), (5, 0), (12, 6), (14, 9), (13, 9), (11, 6.5), (0, 2)], blue, (186, 250, 16)); [lathe("fruit", [(0, 0), (3, 0.6), (3.8, 3.6), (2.4, 6.6), (0, 6.4)], plain(f"fruit{i}", c, 0.4), (182 + 5 * (i % 3), 247 + 4 * (i // 3), 22 + (i // 3)), 24, 24) for i, c in enumerate(("#C6452C", "#D9A93A", "#7F9F3E", "#D07A2C"))]; lathe("plates", [(0, 0), (11, 0), (11, 7), (0, 7)], white, (214, 256, 16))
    for i in range(3): box("shelf", (150, 276, 66 + 34 * i), (170, 20, 2.6), wood_, 0.3); [lathe("cup", [(0, 0), (3.4, 0), (4.2, 8.5), (3.9, 8.5), (3.2, 1), (0, 1)], (cream, blue, white, clay)[(i + j) % 4], (78 + 14 * j, 275, 68.6 + 34 * i), 24, 24) for j in range(5 + 3 * (i % 2))]
    # a chair pushed in on the far side, a cardigan over its back
    for x in (38, 74): box("post", (x, 84, FLOOR), (3.4, 3.4, 92), wood_, 1.2)
    for z in (-8, 2, 11): box("rail", (56, 84, z), (36, 2.2, 6.5), wood_, 1.0)
    box("seat", (56, 66, FLOOR + 44), (42, 40, 3.5), wood_, 1.4); box("cardigan", (52, 84.5, -20), (27, 7.5, 40), plain("wool", "#7F9BA8", 0.95), 3.2, 3)

def mug(at, turn):
    """An everyday mug, speckled cream, half full of coffee."""
    g = G("stoneware"); o = g.obj(); n = g.noise(o, 0.7, 3); sp = g.node("ShaderNodeTexVoronoi", 0, dict(feature="F1"), Vector=o, Scale=2.6); g.bsdf(Base_Color=g.mix(g.mix("#E9DFCD", "#DCCFB8", n.to(0.35, 0.7)), "#7A614A", sp.to(0.10, 0.05) * 0.8), Roughness=0.24, IOR=1.5, Normal=g.bump(g.noise(o, 0.5, 2), 0.02)); out = [(0, 0.3), (3.2, 0.3), (3.5, 0.02), (3.8, 0.0), (4.1, 0.2), (4.35, 1.2), (4.42, 4.0), (4.40, 7.6), (4.36, 9.1), (4.28, 9.42), (4.12, 9.48), (3.98, 9.30), (3.95, 8.6), (3.98, 4.0), (3.7, 1.2), (2.8, 0.75), (0, 0.7)]
    body = lathe("mug", out, g, seg=160, n=240); path = smooth_path([(4.2, 0, 7.9), (5.3, 0, 8.3), (6.7, 0, 7.8), (7.35, 0, 6.2), (7.2, 0, 4.3), (6.2, 0, 2.7), (4.9, 0, 2.2), (4.2, 0, 2.3)], 70); handle = tube("handle", path, 0.42 + 0.12 * np.abs(np.linspace(-1, 1, 70)) ** 3, g, 32, 1.7, (0.001, 1, 0)); k = G("coffee"); q = k.obj(); x, y, z = k.xyz(q); rr = (x * x + y * y) ** 0.5; k.bsdf(Base_Color=k.mix("#2A1408", "#8A5A30", rr.to(3.35, 3.95, smooth=True) * 0.9), Roughness=0.06, IOR=1.34); th = np.linspace(0, 2 * np.pi, 96, endpoint=False); top = mesh("coffee", [(3.97 * math.cos(a), 3.97 * math.sin(a), 7.2) for a in th], [tuple(range(96))], k)
    for o in (body, handle, top): o.matrix_world = Matrix.Translation((*at, 0)) @ Matrix.Rotation(R(turn), 4, "Z")

def reading_glasses(at, turn):
    """The picture kit's folded glasses, stood into this scene instead of its own."""
    import importlib.util; spec = importlib.util.spec_from_file_location("kit", str(Path(__file__).resolve().parents[1] / "kit" / "kit.py")); kit = importlib.util.module_from_spec(spec); spec.loader.exec_module(kit); before = set(bpy.data.objects); kit.studio, kit.shoot = lambda **k: bpy.context.scene, lambda *a, **k: None; kit.glasses(); new = [o for o in bpy.data.objects if o not in before]; bpy.context.view_layer.update(); M = Matrix.Translation((*at, 0)) @ Matrix.Rotation(R(turn), 4, "Z"); low = min((o.matrix_world @ v.co).z for o in new if o.type == "MESH" for v in o.data.vertices)
    for o in new: o.matrix_world = M @ Matrix.Translation((0, 0, -low)) @ o.matrix_world

def ours(meshes, tint=None, glow=0.0, through=0.0):
    """A copy of a thing's mesh with its own copy of the material: tinted, faintly lit from inside, with light coming through."""
    me = meshes.copy(); m = me.materials[0].copy(); me.materials[0] = m; g = G.of(m); link = next(l for l in g.nt.links if l.to_socket == g.b.inputs["Base Color"]); c = X(g, link.from_socket)
    if tint is not None: c = g.mix(c, tint, 1.0, "MULTIPLY"); g.put(g.b.inputs["Base Color"], c)
    if glow: g.put(g.b.inputs["Emission Color"], c); g.b.inputs["Emission Strength"].default_value = glow
    if through: g.b.inputs["Subsurface Weight"].default_value = through; g.b.inputs["Subsurface Radius"].default_value = (1.0, 0.92, 0.82); g.b.inputs["Subsurface Scale"].default_value = 0.30
    return me

def our_things():
    """Ten lamps, five of them lit, and the flower half grown."""
    import json
    FLAME[0] = 2.6; m = things("lamp"); lamps = {k: ours(m[f"lamp_{k}"], glow=0.05) for k in ("whole", "broken_left", "broken_right")}; out = []; warm = LIN("#FFB35C")
    for i, (k, x, y, lit) in enumerate(LAMPS):
        out.append(stand(lamps[k], x, y, 0, 1.0))
        if lit: out.append(stand(m["lamp_flame"], x, y, 37 * i, 1.0, 0)); lamp_light("POINT", (x, y, 4.0), 420.0, warm, 0.55, name="flame light")
    d = things("daisy"); note = json.loads((WORK / "daisy.json").read_text())["flower"]; k = FLOWER["size"] / 100 / note["width"]; (fx, fy) = FLOWER["at"]; petal = {c: ours(d["daisy_petal"], t, g, 0.45) for c, t, g in (("white", None, 0.05), ("marigold", (1.0, 0.445, 0.030), 0.30))}; out.append(stand(ours(d["daisy_heart"], glow=0.06), fx, fy, 0, k))
    for c in ("white", "marigold"): out += [stand(petal[c], fx, fy, a + 90, k) for a in FLOWER[c]]
    line = np.array(note["petal_outline"]) * 100 * k; line = np.stack([line[:, 0], -line[:, 2], 0 * line[:, 0] + 0.16], 1); line = line[np.hypot(line[:, 0], line[:, 1]) > 4.6]; path = smooth_path(line, 260); path[:, 2] = 0.16; ray = shine("outline", "#FFC04A", 1.9)
    for a in FLOWER["missing"]: o = tube("outline", path, 0.13, ray, 10); o.matrix_world = Matrix.Translation((fx, fy, 0)) @ Matrix.Rotation(R(a + 90), 4, "Z"); o.visible_shadow = False; out.append(o)
    return out

def table_picture(names):
    fresh(7); world((0.020, 0.022, 0.026)); kitchen(); room = [o for o in bpy.context.scene.objects if o.type == "MESH"]
    sun = lamp_light("SUN", (-300, 0, 200), 7.0, (1.0, 0.86, 0.68), R(1.6), name="sun"); d = Vector((0.83, 0.02, -0.50)); sun.rotation_euler = d.to_track_quat("-Z", "Y").to_euler(); lamp_light("AREA", (-163, 70, 72), 210000.0, (0.88, 0.94, 1.0), 150, (0, 60, 40), 124, name="sky through the window"); lamp_light("AREA", (120, -150, 170), 30000.0, (1.0, 0.95, 0.88), 160, (0, 20, 0), name="the rest of the room")
    top = box("table", (0, 5, -4), (152, 96, 4), oak(), 0.9); [box("leg", (sx * 68, 5 + sy * 40, FLOOR), (7, 7, 70), plain("leg", "#B68A58", 0.5), 0.6) for sx in (-1, 1) for sy in (-1, 1)]; mug((21, 44), 24); reading_glasses((-16.5, -14), -12); added = our_things(); everything = [o for o in bpy.context.scene.objects if o.type == "MESH"]; focus = (Vector((*FLOWER["at"], 0)) - Vector(EYE)).length; spp = 12 if QUICK else 200
    for name in names:
        W, H, wide, to = dict(wide=(2400, 1350, 67.0, -17.3), tall=(1200, 1500, 47.0, -21.0))[name]; f = 0.166 if QUICK else 1.0; w, h = int(W * f) // 2 * 2, int(H * f) // 2 * 2; aim = (EYE[0], EYE[1] + 100, EYE[2] + 100 * math.tan(R(to)))
        for o in everything: o.visible_camera = o in room
        camera(EYE, aim, wide, focus=focus, iris=2.0); back_ = shoot(max(w // 2, 200), max(h // 2, 200 * h // w), spp)[..., :3]                    # the room behind, far out of focus
        for o in everything: o.visible_camera = o not in room
        camera(EYE, aim, wide, focus=focus, iris=0.32); front = shoot(w, h, spp, clear=True)
        for o in everything: o.hide_render = o not in added                                                                                                    # ours alone, to know what glows
        only = shoot(max(w // 2, 200), max(h // 2, 200 * h // w), max(spp // 3, 12), clear=True)
        for o in everything: o.hide_render = False
        np.savez(WORK / f"table-{name}{'-quick' if QUICK else ''}.npz", back=back_.astype(np.float16), front=front.astype(np.float16), only=np.clip(only, 0, 60).astype(np.float16)); finish_table(name)

def larger(a, w, h): return np.stack([np.asarray(Image.fromarray(a[..., i].astype(np.float32), "F").resize((w, h), Image.BICUBIC)) for i in range(a.shape[2])], -1)
def finish_table(name):
    """The sharp things over the soft room, and round each added thing a breath of its own light."""
    z = np.load(WORK / f"table-{name}{'-quick' if QUICK else ''}.npz"); front = z["front"].astype(float); h, w = front.shape[:2]; a = np.clip(front[..., 3:], 0, 1); rgb = front[..., :3] + larger(z["back"].astype(float), w, h) * (1 - a); own = z["only"][..., :3].astype(float); k = own.shape[1] / 1200.0
    glow = sum(g * np.stack([ndimage.gaussian_filter(np.minimum(own[..., i], 3.0), r * k) for i in range(3)], -1) for r, g in ((4, 0.10), (14, 0.09), (44, 0.07))); rgb = rgb + larger(glow, w, h) * np.array([1.0, 0.90, 0.78]); save(rgb, LOOK / f"on-your-table-{name}{'-quick' if QUICK else ''}.png", TABLE_EXPOSURE)
TABLE_EXPOSURE = 1.0


# ====================================================================================================================
# the evening room: for people who do not want to see their own. Seen from a chair at the table, all the way round.
def dusk_window():
    """The last light over some dark trees."""
    g = G("dusk"); x, y, z = g.xyz(g.obj()); sky = g.ramp(z.to(-40.0, 95.0), [(0.0, "#E39A6C"), (0.16, "#C87A78"), (0.42, "#7F5A93"), (0.75, "#44397A"), (1.0, "#2B2857")]); hills = (z + 12.0 - g.noise(g.vec(x * 0.022, 0.0, 3.0), 1.0, 4, 0.55) * 34.0).to(-0.8, 0.8); return g.surface(g.node("ShaderNodeEmission", 0, Color=g.mix("#17102A", sky, hills), Strength=DUSK))
DUSK = 0.50
def evening_room():
    fresh(8); world((0.0012, 0.0009, 0.0024)); F = -118.0; wall, dark, wood_, plum = plain("wall", "#5A4285", 0.95), plain("ceiling", "#443266", 0.95), plain("floor", "#4A342B", 0.55), plain("sofa", "#50346B", 0.95); cloth, cloth2, brass, leaf = plain("curtain", "#4C3570", 0.95), plain("throw", "#8A5D86", 0.95), plain("brass", "#8A6B3E", 0.35, Metallic=1.0), plain("leaves", "#23332B", 0.7)
    box("floor", (-10, 55, F - 4), (520, 560, 4), wood_, 0); box("ceiling", (-10, 55, 132), (520, 560, 4), dark, 0); box("rug", (0, 60, F), (300, 330, 1.2), plain("rug", "#3C2A58", 1.0), 0.5)
    for at, size in (((-262, 55, F), (4, 560, 250)), ((242, 55, F), (4, 560, 250)), ((-10, -223, F), (520, 4, 250))): box("wall", at, size, wall, 0)
    x0, x1, z0, z1 = -165, -45, -28, 92                      # the window, in the wall ahead and to the left
    for at, size in ((((-262 + x0) / 2, 333, F), (x0 + 262, 4, 250)), (((x1 + 242) / 2, 333, F), (242 - x1, 4, 250)), (((x0 + x1) / 2, 333, F), (x1 - x0, 4, z0 - F)), (((x0 + x1) / 2, 333, z1), (x1 - x0, 4, 132 - z1))): box("wall ahead", at, size, wall, 0)
    mesh("sky", [(x0 - 40, 350, z0 - 30), (x1 + 40, 350, z0 - 30), (x1 + 40, 350, z1 + 30), (x0 - 40, 350, z1 + 30)], [(0, 1, 2, 3)], dusk_window()); bar = plain("bar", "#3A2B57", 0.7)
    for x in (x0, (x0 + x1) / 2, x1): box("bar", (x, 332, z0), (4, 5, z1 - z0), bar, 0.6)
    for z in (z0, z0 + 78, z1): box("bar", ((x0 + x1) / 2, 332, z - 2), (x1 - x0, 5, 4), bar, 0.6)
    for a, n in ((x0 - 34, 11), (x1 + 2, 9)): [box("fold", (a + 3.6 * i, 324 + 2.4 * math.sin(1.9 * i), F + 3), (4.8, 6, 236), cloth, 2.0) for i in range(n)]
    # the lamp on the left, the sofa beside it
    lx, ly = -186, 128; lathe("shade", [(17, 14), (24, -18), (23.4, -18), (16.4, 14)], shade_cloth(), (lx, ly, 26), 64, 40); lathe("pole", [(0, 0), (15, 0), (15, 2), (1.4, 3), (1.1, 60), (1.1, 140), (0, 140)], brass, (lx, ly, F), 32, 60); lamp_light("POINT", (lx, ly, 27), 52000.0, LIN("#FFA558"), 6.0, name="lamp")
    box("sofa seat", (-205, 40, F + 8), (84, 190, 34), plum, 9); box("sofa back", (-243, 40, F + 20), (30, 196, 66), plum, 11); [box("sofa arm", (-205, y, F + 8), (86, 24, 52), plum, 9) for y in (-62, 142)]; [box("cushion", (-222, y, F + 44), (18, 46, 40), c, 8, t) for y, c, t in ((10, cloth2, 6), (74, plain("cushion", "#6B4A8C", 0.95), -5))]; box("throw", (-196, 96, F + 41.5), (70, 44, 3), cloth2, 1.4)
    # the right side stays quiet: a low cupboard, a dark picture, a plant, all in shade
    box("cupboard", (214, 150, F + 10), (44, 170, 58), plain("cupboard", "#37264A", 0.6), 1.5); box("picture", (238.6, 150, -6), (2, 84, 62), plain("picture", "#3F2D5E", 0.8), 0.8); lathe("pot", [(0, 0), (12, 0), (16, 26), (14, 26), (11, 4), (0, 4)], plain("pot", "#4A3148", 0.8), (196, 288, F)); rng = np.random.default_rng(8)
    for i in range(34): a, t = rng.uniform(0, 6.28), rng.uniform(0.15, 1.0); d = np.array([math.cos(a) * math.sin(t), math.sin(a) * math.sin(t), math.cos(t)]); o = lathe("leaf", [(0, -16), (4.6, -3), (3, 9), (0, 18)], leaf, tuple(np.array([196, 288, F + 34]) + d * rng.uniform(16, 74)), 10, 12); o.scale = (1, 0.10, 1); o.rotation_euler = (rng.uniform(-0.8, 0.8), rng.uniform(-0.8, 0.8), a)
    c = bpy.data.cameras.new("eye"); o = bpy.data.objects.new("eye", c); bpy.context.scene.collection.objects.link(o); bpy.context.scene.camera = o; o.rotation_euler = (R(90), 0, 0); c.type = "PANO"; c.clip_start, c.clip_end = 0.5, 4000
    try: c.panorama_type = "EQUIRECTANGULAR"
    except AttributeError: c.cycles.panorama_type = "EQUIRECTANGULAR"
    k = 400 if QUICK else 2048; a = shoot(k, k // 2, 16 if QUICK else 300)[..., :3]; np.save(WORK / f"room{'-quick' if QUICK else ''}.npy", a.astype(np.float32)); finish_room()

def shade_cloth(): g = G("shade"); return g.surface(g.add(g.node("ShaderNodeBsdfTranslucent", 0, Color=LIN("#B98552")), g.node("ShaderNodeEmission", 0, Color=LIN("#FF9E4E"), Strength=0.10)))

def soften(a, deg):
    """Out of focus, evenly in every direction of a picture that goes all the way round."""
    h, w = a.shape[:2]; s = deg / 180 * h; out = np.zeros_like(a, float); lat = np.abs((np.arange(h) + 0.5) / h - 0.5) * np.pi; a = np.stack([ndimage.gaussian_filter1d(a[..., i].astype(float), s, axis=0, mode="nearest") for i in range(3)], -1)
    for y in range(h): out[y] = ndimage.gaussian_filter1d(a[y], min(s / max(math.cos(lat[y]), 0.02), w / 6), axis=0, mode="wrap")
    return out

def finish_room():
    a = soften(np.load(WORK / f"room{'-quick' if QUICK else ''}.npy"), 0.75); W = 1024 if QUICK else 4096; a = np.stack([np.asarray(Image.fromarray(np.concatenate([a[..., i], a[:, :4, i]], 1).astype(np.float32), "F").resize((round(W * (a.shape[1] + 4) / a.shape[1]), W // 2), Image.BICUBIC))[:, :W] for i in range(3)], -1); rgb = l2s(neutral(np.maximum(a, 0) * ROOM_EXPOSURE)); rng = np.random.default_rng(3); grain = ndimage.gaussian_filter(rng.normal(size=rgb.shape[:2]), 0.6) * 1.5 / 255
    im = Image.fromarray(to8(rgb + grain[..., None], 0.5), "RGB")
    if QUICK: im.save(LOOK / "room-quick.jpg", quality=92); return
    im.save(WEB / "room.webp", quality=86, method=6); im.save(WEB / "room.avif", quality=66, speed=4); im.resize((2048, 1024), Image.LANCZOS).save(LOOK / "room.jpg", quality=90); print({f.name: f"{f.stat().st_size / 1000:.0f} kB" for f in (WEB / "room.webp", WEB / "room.avif")}, flush=True)
ROOM_EXPOSURE = 1.0


def main():
    if "--look" in sys.argv: [look(k) for k in arg("--look").split(",")]
    if "--table" in sys.argv: table_picture(arg("--table").split(","))
    if "--room" in sys.argv: evening_room()
