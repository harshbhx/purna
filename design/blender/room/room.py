"""The evening room, all the way round: where someone sits when a headset can't show their own room, or when they'd rather not see it.

    python room.py --look [--spp 24] [--wide 1024]   # look/room.jpg, all of it as one flat picture, and how even its two sides are
    python room.py --render [--spp 96] [--resume]    # work/<face>-<part>.exr: the six sides of a cube, in parts; a stopped run goes on
    python room.py --cast                            # web/room.bin: a rough cast of the room, for the picture to hang on
    python room.py --develop                         # web/room.avif and room.webp: no rendering, the kept light toned again

It is the house from the film on the home page, after dark: its violet and its oak, a flower for a rug, plants, books, a lamp on
each side, somebody still up in the hall. 1 Blender unit is 1 cm, x to the right, y away from the person, z up from the floor. The
eyes are at (0, 0, 105), and the table stands where the headset draws it (components/purna/xr/table.ts): it's in here only as a shadow.

For people who don't notice one side, both sides have to weigh the same: the same light, as much to look at, no pretty thing on one
side alone. Each lamp's light is therefore kept by itself, evened out at the end, and measured (weigh). Nothing in front of them is
brighter than what's on the table, and there are no faces, words, clocks or flames.
"""
import json, math, os, sys, time
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "home"))
import home as H
from home import K, Matrix, Vector, R, aim, arg, at, block, bpy, disc, flag, group, lathe, mat, ndimage, np, plain, put, slab, surf, tube, wood
from kitlib import G, X, l2s, lin, mesh_np, noise3, s2l, smooth_path, smoothstep
from PIL import Image, ImageDraw

WORK, LOOK, WEB = HERE / "work", HERE / "look", HERE / "web"
for d in (WORK, LOOK, WEB): d.mkdir(exist_ok=True)
EYES = 105.0                                                          # from the floor to the eyes: the table's top is 30 below them
SIDE, AHEAD, BEHIND, TOP = 350.0, 370.0, -330.0, 292.0                # the walls and the boards of the ceiling
WINDOW, DOOR = (-150.0, 150.0, 82.0, 240.0), (-52.0, 52.0, 0.0, 214.0)   # from, to, bottom, top
TABLE = (0.0, 64.5)                                                   # the middle of the live table: 144 x 81, 75 high
LIGHTS = ("dusk", "left", "right", "hall", "flames")                  # each kept by itself in the render
LAMP = (328.0, 165.0, 133.0)                                          # the middle of each shade, left and right
H.COVERS[:] = ["#5b2f8f", "#2f1a48", "#9c84b8", "#b8a892", "#7a5fa6", "#8c7a62", "#3c4f5f", "#77897f", "#8d7fa2", "#74455f", "#a89a86", "#56657c", "#41306a", "#b0823c", "#6f7f8a", "#4e6152"]      # the house's books in the evening: none of them white


# ====================================================================================================================
# what things are made of
def pos(g): return g.node("ShaderNodeNewGeometry", "Position")

def lime():
    """Lime-washed plaster, plum below and cream above, with a dark line between them at the height of the eyes. Its unevenness is small:
    a lamp close to the wall would otherwise draw long streaks, and other ones on each side."""
    def make():
        g = G("lime"); p = pos(g); z = g.xyz(p)[2]; n, f = g.noise(p, 0.010, 4, 0.6), g.noise(p, 0.08, 4, 0.65); brush = g.noise(g.scale(p, (0.05, 0.05, 0.014)), 1.0, 4, 0.7); t = (n * 0.9 + f * 0.4 + brush * 0.4 - 0.35).clamp()
        c = g.mix(g.mix(lin("#4a3160"), lin("#735389"), t), g.mix(lin("#d8c5ab"), lin("#f4e9d8"), t), z.to(99.8, 100.4)); c = g.mix(c, lin("#2a1740"), z.to(99.2, 99.6) * z.to(102.0, 101.6))
        g.bsdf(Base_Color=c, Roughness=0.92, Specular_IOR_Level=0.12, Normal=g.bump(g.noise(p, 0.35, 4, 0.7), 0.22, 0.10)); return H.for_the_eye(g, g.mix(lin("#5f4273"), lin("#e8dac5"), z.to(99.8, 100.4)))
    return mat("lime", make)

def oxide():
    """A polished clay floor, the kind that's laid as one skin: no joints, a soft shine, worn paler where people walk. Brown rather than
    the usual red, which looks like something else in the dark."""
    def make():
        g = G("oxide"); p = pos(g); n, f = g.noise(p, 0.012, 5, 0.6, 0.6), g.noise(p, 0.11, 4, 0.7); c = g.mix(lin("#5d4030"), lin("#a17a5c"), (n * 1.3 + f * 0.35 - 0.42).clamp())
        g.bsdf(Base_Color=c, Roughness=(n * 0.22 + f * 0.10 + 0.17), IOR=1.5, Specular_IOR_Level=0.5, Normal=g.bump(g.noise(p, 0.05, 3), 0.10, 0.10)); return H.for_the_eye(g, "#7b5a45")
    return mat("oxide", make)

def teak(axis="x", light="#8a5a34", dark="#4f2e18", rough=0.36, name="teak"):
    def make():
        g = G(f"{name} {axis}"); o = g.obj(); x, y, z = g.xyz(o); r = g.rand(); L, W = {"x": (x, y + z), "y": (y, x + z), "z": (z, x + y)}[axis]; c, fib, pore, late = H.oak_colour(g, L, W, r, light, dark, 1.1, 0.16, 1.0, H.between(light, "#a8743f"), "#2c180c")
        g.bsdf(Base_Color=c, Roughness=fib * 0.15 + rough, IOR=1.48, Specular_IOR_Level=0.4, Normal=g.bump(fib * 0.5 - pore * 0.6, 0.18, 0.02)); return H.for_the_eye(g, H.between(light, dark, 0.4))
    return mat(f"{name} {axis} {light}", make)

def linen(name, light, dark, through=0.0):
    """Heavy cloth. through: how much light comes out on its other side."""
    def make():
        g = G(name); o = g.obj(); n, f = g.noise(o, 0.05, 3, 0.6), g.noise(g.scale(o, (1.0, 1.0, 0.25)), 1.1, 3, 0.7); c = g.mix(lin(dark), lin(light), (n * 0.7 + f * 0.55 - 0.12).clamp()); b = g.bump(f, 0.35, 0.10)
        if not through: g.bsdf(Base_Color=c, Roughness=0.9, Specular_IOR_Level=0.1, Sheen_Weight=0.25, Sheen_Roughness=0.4, Sheen_Tint=lin(light), Normal=b); return H.for_the_eye(g, H.between(light, dark))
        m = g.nt.nodes.new("ShaderNodeMixShader"); g.put(m.inputs[0], through); g.put(m.inputs[1], g.node("ShaderNodeBsdfDiffuse", 0, Color=c, Normal=b)); g.put(m.inputs[2], g.node("ShaderNodeBsdfTranslucent", 0, Color=c)); return g.surface(X(g, m.outputs[0]))
    return mat(name, make)

def cane():
    def make(): g = G("cane"); p = pos(g); f = g.noise(p, 0.9, 3, 0.7); return g.bsdf(Base_Color=g.mix(lin("#9a7a4e"), lin("#d3b27e"), f.to(0.3, 0.7)), Roughness=0.7, Specular_IOR_Level=0.25, Normal=g.bump(f, 0.5, 0.2))
    return mat("cane", make)

def glazed(name, light, dark, rough=0.18):
    def make(): g = G(name); n = g.noise(g.obj(), 0.12, 4, 0.6); return g.bsdf(Base_Color=g.mix(lin(dark), lin(light), n.to(0.3, 0.7)), Roughness=rough, Coat_Weight=0.4, Coat_Roughness=0.08)
    return mat(name, make)
def old_brass(): return plain((0.62, 0.40, 0.16), 0.30, name="old brass", Metallic=1.0)
def lit(o, name): o.lightgroup = name; return o


# ====================================================================================================================
# the room itself
def shell():
    w, f = lime(), oxide(); x0, x1, z0, z1 = WINDOW; d0, d1, _, dz = DOOR; T = 30.0
    block("floor", -SIDE - T, BEHIND - 260, SIDE + T, AHEAD + T, -4, 0, f, 0.05, 1)
    for s in (-1, 1): block("wall", *sorted((s * SIDE, s * (SIDE + T)))[:1], BEHIND - T, sorted((s * SIDE, s * (SIDE + T)))[1], AHEAD + T, 0, TOP, w, 0.05, 1)
    for a, b, lo, hi in ((-SIDE, x0, 0, TOP), (x1, SIDE, 0, TOP), (x0, x1, 0, z0 - 3), (x0, x1, z1, TOP)): block("wall ahead", a, AHEAD, b, AHEAD + T, lo, hi, w, 0.6 if hi < TOP or lo > 0 else 0.05, 2)
    for a, b, lo, hi in ((-SIDE, d0, 0, TOP), (d1, SIDE, 0, TOP), (d0, d1, dz, TOP)): block("wall behind", a, BEHIND - 12, b, BEHIND, lo, hi, w, 0.05, 1)
    dark = teak("y", name="skirting")
    for s in (-1, 1): block("skirting", *(sorted((s * SIDE, s * (SIDE - 1.6)))[0], BEHIND, sorted((s * SIDE, s * (SIDE - 1.6)))[1], AHEAD), 0, 10, dark, 0.5, 2); block("skirting", *((d1 + 9, BEHIND, SIDE, BEHIND + 1.6) if s > 0 else (-SIDE, BEHIND, d0 - 9, BEHIND + 1.6)), 0, 10, teak("x", name="skirting"), 0.5, 2); block("skirting", *((x1, AHEAD - 1.6, SIDE, AHEAD) if s > 0 else (-SIDE, AHEAD - 1.6, x0, AHEAD)), 0, 10, teak("x", name="skirting"), 0.5, 2)
    # the ceiling: pale boards over seven dark beams that run toward the window
    def boards():
        g = G("ceiling"); p = pos(g); x, y, z = g.xyz(p); b = y / 15.5; i = b.floor(); k = g.node("ShaderNodeTexWhiteNoise", 0, dict(noise_dimensions="1D"), W=i); n = g.noise(g.vec(x * 0.03, y * 0.6, k * 30.0), 1.0, 4, 0.6); gap = (b.fract() - 0.5).abs().to(0.470, 0.492); c = g.mix(lin("#b8a48b"), lin("#dccdb7"), (n * 0.8 + k * 0.45 - 0.2).clamp()); c = g.mix(c, lin("#3b2a22"), gap * 0.85)
        g.bsdf(Base_Color=c, Roughness=0.8, Specular_IOR_Level=0.2, Normal=g.bump(n * 0.4 - gap * 2.0, 0.4, 0.25)); return H.for_the_eye(g, "#c9b9a2")
    X.floor = lambda a: a.op("FLOOR"); block("ceiling", -SIDE - T, BEHIND - T, SIDE + T, AHEAD + T, TOP, TOP + 4, mat("ceiling", boards), 0.05, 1)
    for i in range(-3, 4): block("beam", i * 100 - 7.5, BEHIND, i * 100 + 7.5, AHEAD, TOP - 20, TOP + 1, teak("y", "#7a4c2c", "#41240f", 0.55, "beam"), 1.2, 3)
    for y in (AHEAD - 5, BEHIND + 5): block("wall plate", -SIDE, y - 5, SIDE, y + 5, TOP - 24, TOP - 17, teak("x", "#7a4c2c", "#41240f", 0.55, "beam"), 1.0, 2)

def window():
    x0, x1, z0, z1 = WINDOW; t, u = teak("z"), teak("x"); y = AHEAD + 17
    for a, b in ((x0, x0 + 7), (x1 - 7, x1), (-54.5, -45.5), (45.5, 54.5)): block("frame", a, y - 4, b, y + 4, z0, z1, t, 0.8, 3)
    for a, b in ((z0, z0 + 7), (z1 - 7, z1), (194, 201)): block("frame", x0, y - 3.6, x1, y + 3.6, a, b, u, 0.8, 3)
    block("sill", x0 - 9, AHEAD - 7, x1 + 9, AHEAD + 26, z0 - 3.4, z0, teak("x", "#93603a", "#5b3519"), 1.2, 3)
    # small pots in a row, dark against the sky, none in the middle
    c1, c2, c3 = H.terracotta(), glazed("glaze violet", "#6d55a0", "#3d2a68"), glazed("glaze cream", "#e2d6c2", "#bfae95"); leaf = H.leafy("#23421f", "#4d7538")
    for x, r, h, m, n, L, seed in ((-124, 7.6, 12, c1, 26, 15, 1), (-101, 5.4, 8.5, c3, 18, 9, 2), (-80, 6.4, 10, c2, 22, 13, 3), (82, 6.0, 9.5, c1, 24, 11, 4), (103, 7.4, 12, c2, 26, 15, 5), (127, 5.4, 9, c3, 20, 10, 6)):
        H.pot(x, AHEAD + 7, z0, r, h, m); H.rosette(x, AHEAD + 7, z0 + h - 3, L * 1.55, n, seed, leaf, 0.24, (34, 86), 0.30, 9.0)
    # the curtains, and the rail they hang from
    m = linen("curtain", "#b9a1b8", "#8d7595", 0.32)
    for s in (-1, 1): drapery(s * 148, s * 208, AHEAD - 9, 1.5, 258, m, 5 + s)
    put(tube("rail", [(-222, AHEAD - 9, 262), (222, AHEAD - 9, 262)], 1.5, old_brass(), 20), name="rail")
    for s in (-1, 1): put(lathe("finial", [(0, -3.2), (2.4, -1.9), (3.1, 0), (2.4, 1.9), (0, 3.2)], old_brass(), seg=32), (s * 224, AHEAD - 9, 262), name="finial"); block("bracket", s * 214 - 0.8, AHEAD - 9, s * 214 + 0.8, AHEAD, 260.6, 263.4, old_brass(), 0.3)

def drapery(x0, x1, y, z0, z1, m, seed, folds=8):
    """Cloth that hangs: narrow pleats at the rail that open into deep, uneven folds."""
    q = np.random.default_rng(seed); n, k = 460, 60; u, v = np.meshgrid(np.linspace(0, 1, n), np.linspace(0, 1, k), indexing="ij"); a = 2 * np.pi * folds * (u + 0.036 * np.sin(2 * np.pi * u * 1.4 + seed) + 0.017 * np.sin(2 * np.pi * u * 3.3 + 2 * seed) + 0.016 * (1 - v) * np.sin(2 * np.pi * u * 2.1 + 3 * seed)); down = 1 - v
    deep = 1.4 + 4.0 * down ** 0.7 * (1 + 0.5 * np.sin(2 * np.pi * u * 1.7 + seed * 1.3 + 0.8 * v)); w = np.sin(a) + 0.22 * down * np.sin(2 * a + 1.1 + seed); x = x0 + (x1 - x0) * u + np.sign(x1 - x0) * 0.42 * deep * np.sin(2 * a) * (0.4 + 0.6 * down); d = y + deep * w + 0.5 * down * np.sin(v * 9 + u * 21)
    ob = put(surf("curtain", np.stack([x, d, z0 + (z1 - z0) * v], -1), m), name="curtain"); return ob

def upright(me, x, y, z, high, turn=0.0, lean=14.0, m=None):
    """A cushion stood on its edge and leaning back. It faces -y before it's turned."""
    o = put(me, matrix=Matrix.Translation((x, y, z + high / 2 * math.cos(R(lean)))) @ Matrix.Rotation(R(turn), 4, "Z") @ Matrix.Rotation(R(90 - lean), 4, "X"), name="cushion"); return H.soft(o, 1)

SEW = dict(A=(44, 44, 1.2, 11, 2.4), B=(46, 46, 1.1, 13, 2.4), C=(40, 40, 1.2, 15, 2.4))
def sewn(which, m): w, d, puff, seed, step = SEW[which]; return H.pillow_mesh(w, d, puff, seed, step, m, name=f"cush{which}")
PLUM, CREAM, OCHRE, ROSE = (lambda: linen("plum", "#7b5a94", "#4b3163")), (lambda: linen("cream", "#dccbb2", "#b09d84")), (lambda: linen("ochre", "#c98a34", "#8f5a18")), (lambda: linen("rose", "#a96f78", "#74454f"))

def seat():
    """A bench under the window with a long cushion: the kind of place where somebody has just been reading."""
    t, u = teak("z"), teak("x"); y = AHEAD - 52; block("bench", -145, y + 1.5, 145, AHEAD, 7, 37, teak("x", "#7d5030", "#472814"), 0.3); block("lid", -147, y - 1.5, 147, AHEAD, 37, 39.6, u, 0.9, 3); block("foot", -142, y + 6, 142, AHEAD, 0, 7, plain("#1d120c", 0.8), 0.2)
    for i in range(4):
        a = -145 + 72.5 * i
        for b0, b1, c0, c1, m in ((a + 0.4, a + 7, 7.4, 36.6, t), (a + 65.5, a + 72.1, 7.4, 36.6, t), (a + 7, a + 65.5, 7.4, 13, u), (a + 7, a + 65.5, 31, 36.6, u)): block("rail", b0, y - 0.6, b1, y + 2, c0, c1, m, 0.35)
        put(lathe("knob", [(0, 0), (1.0, 0), (0.9, 1.2), (1.5, 2.2), (1.3, 3.0), (0, 3.3)], old_brass(), seg=24), matrix=Matrix.Translation((a + (61 if i % 2 == 0 else 11.5), y - 0.6, 27)) @ Matrix.Rotation(R(90), 4, "X"), name="knob")
    c = linen("seat cloth", "#6f5096", "#46306a")
    for i in range(3): put(slab("cushion", H.ring_round(95.4, 50, 4.5, 6), 0, 8.2, c, 3.6, 6, 1.6, 5), ((i - 1) * 96.2, AHEAD - 26, 39.6), name="cushion")
    z = 48.2
    for which, m, x, turn, lean in (("B", PLUM(), -122, 8, 17), ("A", CREAM(), -86, -10, 20), ("C", ROSE(), 82, 9, 20), ("B", PLUM(), 117, -7, 16)): upright(sewn(which, m), x, AHEAD - 12 - (3 if which == "C" else 0), z, SEW[which][1], turn, lean)
    H.pile(-36, AHEAD - 24, z, [(22, 30, 3.0, "#41306a"), (20, 27, 2.4, "#74455f")], 3, 80)                         # two books on one side, a folded blanket on the other
    for i, w in enumerate((1.0, 0.97, 0.95)): put(slab("blanket", H.ring_round(40 * w, 28 * w, 3, 5), 0, 2.5, CREAM(), 1.2, 4, 0.5, 3), (38 + 0.6 * i, AHEAD - 25, z + 2.5 * i), (0, 0, R(5 + 2 * i)), name="blanket")


# ====================================================================================================================
# the two sides: a low cupboard with a lamp on each, two pictures over it, a big plant toward the window, an armchair behind
def shade_cloth():
    """Linen with a light in it: brightest level with the bulb. It gives its own light; the bulb's comes out above and below."""
    def make():
        g = G("shade"); z = g.xyz(g.obj())[2]; k = ((z - 12.0) / 15.0); glow = (k * k * -1.0).op("EXPONENT"); f = g.noise(g.scale(g.obj(), (1, 1, 0.3)), 1.3, 3, 0.7); e = g.node("ShaderNodeEmission", 0, Color=(1.0, 0.60, 0.27), Strength=(glow * 1.0 + 0.30) * (f * 0.25 + 0.86) * SHADE)
        a = g.nt.nodes.new("ShaderNodeAddShader"); g.put(a.inputs[0], e); g.put(a.inputs[1], g.node("ShaderNodeBsdfDiffuse", 0, Color=lin("#d8c3a0"))); return g.surface(X(g, a.outputs[0]))
    return mat("shade", make)
SHADE, BULB, HALL = 1.10, 1.18e6, 1.15e5
def table_lamp(s, foot):
    x, y, z = s * LAMP[0], LAMP[1], LAMP[2]; name = "left" if s < 0 else "right"; r0, r1, h = 21.0, 16.5, 25.0
    o = put(lathe("shade", [(r0, 0), (r0 + 0.25, 0.3), (r1 + 0.2, h), (r1, h + 0.2), (r1 - 0.2, h), (r0 - 0.2, 0.3), (r0, 0)], shade_cloth(), seg=96), (x, y, z - h / 2), name="shade"); lit(o, name)
    d = bpy.data.lights.new("bulb", "POINT"); d.energy, d.color, d.shadow_soft_size = BULB, (1.0, 0.60, 0.27), 3.0; b = bpy.data.objects.new("bulb", d); bpy.context.scene.collection.objects.link(b); b.location = (x, y, z); b.visible_camera = False; lit(b, name)
    put(lathe("lamp foot", foot[0], foot[1], seg=72, n=90), (x, y, 82), name="lamp foot"); put(tube("stem", [(x, y, 82 + foot[0][-1][1] - 1), (x, y, z - 1)], 0.6, old_brass(), 10), name="stem")

def frame(s, y, z, w, h, seed):
    """A pressed branch behind glass, in a dark frame, on a side wall."""
    M = Matrix.Translation((s * SIDE, y, z)) @ Matrix.Rotation(R(90 if s < 0 else -90), 4, "Z") @ Matrix.Rotation(R(90), 4, "X"); t, q = teak("x", "#6b4226", "#38200f"), np.random.default_rng(seed)          # local: x along the wall, y up it, z out of it
    def make():
        for a, b, c, d in ((-w / 2, -h / 2, w / 2, -h / 2 + 3), (-w / 2, h / 2 - 3, w / 2, h / 2), (-w / 2, -h / 2 + 3, -w / 2 + 3, h / 2 - 3), (w / 2 - 3, -h / 2 + 3, w / 2, h / 2 - 3)): block("frame", a, b, c, d, 0, 2.6, t, 0.5, 3)
        block("paper", -w / 2 + 2, -h / 2 + 2, w / 2 - 2, h / 2 - 2, 0, 0.8, plain("#cfc0a6", 0.9), 0.05, 1); k = min(w, h) / 44; st = plain("#3d2d4d", 0.8); p = smooth_path([(-3 * k, -h * 0.33, 1), (1 * k, -h * 0.05, 1), (2.5 * k, h * 0.30, 1)], 40); put(tube("twig", p, np.linspace(0.36, 0.16, 40) * k, st, 8, flat=0.4), name="twig"); m = plain(("#41305c", "#5c4a3a", "#3f4d3c", "#5b3a4c")[seed % 4], 0.8); leaf = [H.leaf_mesh(13 * k, 4.6 * k, 0.0, 0.0, i, 14, 5, m) for i in range(3)]
        for i in range(11): c = p[3 + i * 3]; put(leaf[i % 3], matrix=Matrix.Translation((c[0], c[1], 1.0)) @ Matrix.Rotation(R(90 + (1 if i % 2 else -1) * (52 - 2.4 * i) + q.uniform(-7, 7)), 4, "Z") @ Matrix.Scale(q.uniform(0.8, 1.1) * (1 - 0.035 * i), 4), name="leaf")
    group(make, M)

def left_side():
    t, u, v = teak("y"), teak("z"), teak("x"); a, b, x = 52.0, 268.0, -SIDE
    block("top", x, a - 2, x + 41, b + 2, 78.6, 82, teak("y", "#93603a", "#5b3519"), 1.0, 3); block("back", x, a, x + 1, b, 6, 79, plain("#3a2212", 0.7), 0.1); block("foot", x, a + 2, x + 36, b - 2, 0, 6, plain("#1d120c", 0.8), 0.2)
    for y in (a, a + 71, a + 142.5, b - 2.4): block("side", x, y, x + 38.5, y + 2.4, 6, 78.6, u, 0.5)
    for z in (6, 41): block("shelf", x, a, x + 38, b, z, z + 2.4, t, 0.5)
    H.books_row(x + 3, a + 3, x + 33, a + 70, 8.4, "y", 21, (22, 30)); H.books_row(x + 3, a + 74, x + 33, a + 130, 8.4, "y", 22, (21, 29)); H.books_row(x + 3, a + 3, x + 33, a + 52, 43.4, "y", 23, (21, 30)); H.books_row(x + 3, a + 92, x + 33, a + 141, 43.4, "y", 24, (21, 30)); H.books_row(x + 3, a + 146, x + 33, a + 190, 43.4, "y", 25, (21, 29))
    H.pile(x + 20, a + 80, 43.4, [(22, 29, 3.4, "#74455f"), (21, 27, 2.2, "#d8cfe8"), (19, 25, 3.0, "#3c5a6b")], 6, 84); H.basket(x + 19, a + 178, 8.4, 15, 24); H.heap_of_cloth(x + 19, a + 178, 27, 14, ["#cdbca3", "#7c5b95"], 4, 8)
    table_lamp(-1, ([(0, 0), (9, 0), (9.6, 1.2), (6, 3), (10.5, 10), (12, 17), (8.5, 25), (3.0, 31), (2.4, 36), (0, 36.5)], glazed("glaze plum", "#6b4a86", "#38224f")))
    z = H.pile(x + 21, 88, 82, [(23, 31, 3.2, "#2a1140"), (21, 28, 2.6, "#b98a4a"), (20, 26, 2.8, "#74455f")], 9, 86); cup(x + 21, 88, z + 0.1); H.pot(x + 22, 238, 82, 9, 14, glazed("glaze cream", "#e2d6c2", "#bfae95")); H.rosette(x + 22, 238, 93, 17, 30, 8, H.leafy("#2c5228", "#5f8d45"), 0.36, (-8, 76), 0.5, 4.0)
    frame(-1, 112, 184, 46, 60, 1); frame(-1, 218, 184, 46, 60, 2)
    H.monstera(-284, 306, 0, 1.36, 17, 2, (21, 32), 0.92, None, (-346, -400, 400, 352))

def cup(x, y, z): c = glazed("glaze cream", "#e2d6c2", "#bfae95"); put(lathe("saucer", [(0, 0.4), (3, 0.4), (7.2, 1.5), (7.3, 1.2), (3.2, 0), (0, 0)], c, seg=64), (x, y, z), name="saucer"); put(lathe("cup", [(0, 0.8), (2.6, 0.8), (3.9, 3.4), (4.3, 7.0), (4.05, 7.0), (3.6, 3.6), (2.2, 1.5), (0, 1.4)], c, seg=64), (x, y, z), name="cup"); put(tube("ear", smooth_path([(4.0, 0, 6.0), (5.9, 0, 5.8), (6.0, 0, 3.8), (3.8, 0, 2.7)], 20), 0.42, c, 10, up=(0, 1, 0)), matrix=at(x, y, z, -70), name="ear")

def right_side():
    t, u = teak("y"), teak("z"); a, b, x = 52.0, 268.0, SIDE; block("top", x - 43, a - 2, x, b + 2, 78.6, 82, teak("y", "#93603a", "#5b3519"), 1.0, 3); block("body", x - 39, a, x, b, 15, 78.6, t, 0.6)
    for y in (a + 6, b - 6):
        for q in (x - 35, x - 5): put(lathe("leg", [(0, 0), (1.5, 0), (2.4, 15), (0, 15)], u, seg=24), (q, y, 0), name="leg")
    for i in range(3):                                                # three doors with woven cane in them
        y = a + 1.5 + 71.2 * i; block("door", x - 40.6, y, x - 39, y + 70, 17, 76.6, t, 0.4)
        for y0, y1, z0, z1, m in ((y, y + 7, 17, 76.6, u), (y + 63, y + 70, 17, 76.6, u), (y + 7, y + 63, 17, 24, t), (y + 7, y + 63, 69.6, 76.6, t)): block("rail", x - 41.8, y0, x - 40.4, y1, z0, z1, m, 0.45)
        block("cane", x - 41.0, y + 7, x - 40.5, y + 63, 24, 69.6, cane(), 0.05, 1); put(lathe("knob", [(0, 0), (1.0, 0), (0.9, 1.2), (1.6, 2.3), (1.3, 3.1), (0, 3.4)], old_brass(), seg=24), matrix=Matrix.Translation((x - 41.8, y + (66.5 if i < 2 else 3.5), 48)) @ Matrix.Rotation(R(-90), 4, "Y"), name="knob")
    table_lamp(1, ([(0, 0), (10, 0), (10.4, 1.4), (4, 3), (3.2, 7), (7.2, 12), (7.8, 16), (4.2, 21), (2.8, 26), (4.2, 30), (2.2, 33), (2.0, 36), (0, 36.5)], teak("z", "#8f5b33", "#4b2a14", 0.28)))
    put(lathe("water pot", [(0, 0), (6, 0.2), (12.5, 7), (13.4, 13), (10.4, 20), (5.6, 23), (5.4, 26), (7.4, 28.4), (6.8, 28.6), (4.8, 26), (0, 24)], H.terracotta(), seg=96, n=110), (x - 21, 86, 82), name="water pot"); put(lathe("tumbler", [(0, 0.3), (3.0, 0.3), (3.5, 5), (4.2, 9.5), (4.0, 9.5), (3.2, 5), (0, 1.0)], old_brass(), seg=48), (x - 22, 111, 82), name="tumbler")
    H.pot(x - 22, 238, 82, 9, 13.5, glazed("glaze violet", "#6d55a0", "#3d2a68")); H.rosette(x - 22, 238, 92.5, 17, 30, 12, H.leafy("#35552d", "#74974f"), 0.30, (-4, 80), 0.42, 4.0)
    frame(1, 112, 184, 46, 60, 3); frame(1, 218, 184, 46, 60, 4); rubber_plant(284, 306, 7)

def rubber_plant(x, y, seed):
    """Three stems of big plain leaves: as much green as the plant across the room, and another kind."""
    q = np.random.default_rng(seed); H.pot(x, y, 0, 21, 33); m = H.leafy("#1f3f25", "#4f7f45", "#86a56a", 0.30); leaf = [H.leaf_mesh(31, 14.5, 0.16, 0.30, i, 20, 9, m, name="big leaf") for i in range(4)]; st = plain("#4b3626", 0.7)
    for k, (dx, dy, tall) in enumerate(((-6, 4, 168), (7, 2, 142), (1, -8, 112))):
        p = smooth_path([(x + dx * 0.6, y + dy * 0.6, 29), (x + dx * 1.6, y + dy * 1.4, 29 + (tall - 29) * 0.5), (x + dx * 3.4, y + dy * 2.6, tall)], 40); put(tube("stem", p, np.linspace(1.5, 0.7, 40), st, 12), name="stem"); n = int((tall - 40) / 8.6)
        for i in range(n):
            c = p[int(6 + 33 * i / (n - 1))]; a = i * 137.5 + k * 50; far = min(1.0, (346 - c[0]) / max(1e-3, 33 * math.cos(R(a)))) if math.cos(R(a)) > 0 else 1.0; far = min(far, (352 - c[1]) / max(1e-3, 33 * math.sin(R(a)))) if math.sin(R(a)) > 0 else far
            put(leaf[i % 4], matrix=aim(tuple(c), a + q.uniform(-14, 14), 8 + 46 * i / n + q.uniform(-10, 10) + 40 * (1 - max(0.2, far)), q.uniform(-20, 20), q.uniform(0.82, 1.1) * max(0.55, far)), name="big leaf")

def armchair(cloth):
    """Deep, round-shouldered, a bit too soft. Whoever sits in it looks along +y; the middle of its foot is the origin."""
    m = teak("z", "#6b4226", "#38200f")
    for sx in (-1, 1):
        for sy in (-1, 1): put(tube("leg", [(sx * 33, sy * 33, 0), (sx * 30, sy * 30, 15)], [1.5, 2.6], m, 16), name="leg")
        put(slab("arm", H.ring_round(17, 80, 8, 8), 14, 60, cloth, 7.6, 8, 1.2, 4), (sx * 37, 0, 0), name="arm")
    put(slab("base", H.ring_round(66, 78, 8, 6), 13, 31, cloth, 3, 5), name="base"); put(slab("seat", H.ring_round(58, 66, 10, 8), 29, 45, cloth, 6.8, 8, 3.2, 6), (0, 6, 0), name="seat")
    put(slab("back", H.ring_round(84, 70, 20, 12), 0, 21, cloth, 9.5, 9, 2.6, 6), matrix=Matrix.Translation((0, -26, 60)) @ Matrix.Rotation(R(97), 4, "X") @ Matrix.Translation((0, 0, -8)), name="back")

def throw(cloth, x0, x1, seed):
    """A shawl over the back of the armchair, one end lower than the other."""
    p = smooth_path([(-14.2, 50), (-15.6, 72), (-18.5, 93), (-26, 100.5), (-36, 96), (-40, 76), (-42, 52), (-42.5, 34)], 90); n = 60; u = np.linspace(0, 1, n)[:, None]; f = noise3(np.stack([np.repeat(u * 60, 90, 1), np.repeat(np.arange(90)[None] * 1.0, n, 0) * 0.35, np.full((n, 90), seed * 1.0)], -1), 0.09, seed, 2); w = 1.5 * np.sin(u * 31 + 0.03 * np.arange(90)[None]) * np.linspace(0.8, 1.1, 90)[None] + f * 1.6; t = np.gradient(p, axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True); nx = np.stack([-t[:, 1], t[:, 0]], 1) * -1
    P = np.stack([x0 + (x1 - x0) * u + 1.5 * f, p[None, :, 0] - nx[None, :, 0] * (1.6 + w * 0.6), p[None, :, 1] - nx[None, :, 1] * (1.6 + w * 0.6)], -1); H.soft(put(surf("shawl", P, cloth), name="shawl"), 1, 0.7, 0.0)

def armchairs():
    velvet = H.velvet("armchair", "#6b4a94", "#38234f", 0.45); rust = H.velvet("armchair 2", "#7c4a5c", "#45222f", 0.45)
    def one(cloth, over, x0, x1, pillow, col, seed): armchair(cloth); throw(over, x0, x1, seed); upright(sewn(pillow, col), 2, -9, 46, SEW[pillow][1], 180 + 6, 18)
    group(lambda: one(velvet, CREAM(), -34, 4, "C", OCHRE(), 3), at(-226, -46, 0, -64)); group(lambda: one(rust, PLUM(), -4, 34, "A", CREAM(), 5), at(230, -40, 0, 66))
    H.basket(-292, -122, 0, 19, 25); H.heap_of_cloth(-292, -122, 19, 17, ["#c9a24e", "#8c6aa6", "#d9cdb9"], 7, 10); H.basket(294, -118, 0, 19, 27, ("#a57a4c", "#6a4726")); H.heap_of_cloth(294, -118, 21, 17, ["#d9cdb9", "#9c6470", "#6b5590"], 11, 10)


# ====================================================================================================================
# behind them: two doors standing open on a hall with a lamp in it, books on one side and the good dishes on the other
def behind():
    d0, d1, _, dz = DOOR; y = BEHIND; t, u = teak("z", "#85532e", "#482712"), teak("x", "#85532e", "#482712")
    for a, b in ((d0 - 9, d0), (d1, d1 + 9)): block("casing", a, y - 13, b, y + 2.2, 0, dz + 9, t, 0.8, 3)
    block("casing", d0 - 12, y - 13, d1 + 12, y + 3.2, dz, dz + 11, u, 1.0, 3)
    for s in (-1, 1):                                                 # each leaf: a frame with three sunk panels
        def leaf():
            block("leaf", 0, -1.2, 50, 1.2, 1, dz - 1, t, 0.3)
            for a, b, c, d in ((0, 7, 1, dz - 1), (43, 50, 1, dz - 1), (7, 43, 1, 20), (7, 43, 78, 88), (7, 43, 146, 154), (7, 43, dz - 12, dz - 1)): block("stile", a, -2.6, b, 2.6, c, d, t, 0.5, 3)
        group(leaf, at(s * 52, y - 13, 0, -90 + s * 16)) if s > 0 else group(leaf, at(-52, y - 13, 0, -90 - 16))
    w = lime(); hx, hy = 118.0, y - 250
    for s in (-1, 1): block("hall wall", *(sorted((s * hx, s * (hx + 8)))[0], hy, sorted((s * hx, s * (hx + 8)))[1], y - 12), 0, TOP, w, 0.05, 1)
    block("hall end", -hx, hy - 8, hx, hy, 0, TOP, w, 0.05, 1); block("hall ceiling", -hx, hy, hx, y - 12, 262, 266, plain("#d9cbb6", 0.9), 0.05, 1)
    block("console", -48, hy, 48, hy + 32, 78, 81.5, u, 0.8, 3); [block("leg", sx * 44 - 2, hy + sy, sx * 44 + 2, hy + sy + 4, 0, 78, t, 0.5) for sx in (-1, 1) for sy in (1, 26)]
    o = put(lathe("shade", [(15, 0), (15.2, 0.3), (11.2, 18), (10.8, 18), (14.8, 0.3), (15, 0)], shade_cloth(), seg=72), (0, hy + 16, 108), name="shade"); lit(o, "hall"); put(lathe("lamp foot", [(0, 0), (7, 0), (7.4, 1), (3, 2.4), (6.4, 10), (5, 17), (1.6, 22), (1.2, 27), (0, 27.4)], glazed("glaze cream", "#e2d6c2", "#bfae95"), seg=60, n=70), (0, hy + 16, 81.5), name="lamp foot")
    for px, power, z in ((0, HALL * 0.5, 118), (0, HALL, 240)):
        d = bpy.data.lights.new("hall", "POINT"); d.energy, d.color, d.shadow_soft_size = power, (1.0, 0.62, 0.30), 6.0; b = bpy.data.objects.new("hall", d); bpy.context.scene.collection.objects.link(b); b.location = (px, hy + (16 if z < 200 else 120), z); b.visible_camera = False; lit(b, "hall")
    garland()
    shelves(-318, -92, True); shelves(92, 318, False)
    # by the door: a stick, and slippers put down side by side
    put(tube("stick", smooth_path([(-79, y + 16, 0), (-76, y + 7, 60), (-74.6, y + 3.4, 86), (-73.6, y + 3.0, 91), (-71, y + 5.4, 93.4), (-68.6, y + 9.4, 91.4)], 60), 1.05, teak("z", "#7a4826", "#41230f", 0.25), 16), name="stick"); H.pair_of_shoes(77, y + 24, 6, "#7a5a92", "#cbb99c", 25, 10.5, False, (4, -3), True, "#c8b8a0")

def garland():
    """Marigolds and mango leaves on a string over the door, as people hang them for a feast and then leave up."""
    d0, d1, _, dz = DOOR; y = BEHIND + 4.2; q = np.random.default_rng(5); fl = [H.pompom(3.0, i, ("#e08a14", "#f0ae3c")) for i in range(3)]; leaf = [H.leaf_mesh(13.5, 3.8, 0.2, 0.18, i, 14, 7, H.leafy("#2b5026", "#58863f")) for i in range(3)]; st = plain("#6b5a3a", 0.8); a, b = d0 - 8, d1 + 8; n = 4
    for i in range(n):
        u = np.linspace(0, 1, 9); x = a + (b - a) * (i + u) / n; z = dz + 9 - 12.5 * (1 - (2 * u - 1) ** 2); put(tube("string", np.stack([x, np.full(9, y), z], 1), 0.2, st, 6), name="string")
        for j in range(1, 8): put(fl[(i + j) % 3], matrix=Matrix.Translation((x[j], y + 0.6, z[j])) @ Matrix.Rotation(R(-78 + q.uniform(-14, 14)), 4, "X") @ Matrix.Rotation(q.uniform(0, 6), 4, "Z") @ Matrix.Scale(q.uniform(0.85, 1.12), 4), name="marigold")
    for i in range(n + 1):
        x = a + (b - a) * i / n
        for j, dx in enumerate((-2.8, 0, 2.8)): put(leaf[j], matrix=aim((x + dx * 0.4, y, dz + 9), 90, -84 - abs(dx), 90 + dx * 9, q.uniform(0.9, 1.1)) @ Matrix.Rotation(R(dx * 4), 4, "Z"), name="leaf")
        if i in (0, n):
            for j in range(9): put(fl[j % 3], matrix=Matrix.Translation((x, y + 0.6, dz + 5 - 5.1 * j)) @ Matrix.Rotation(R(-78 + q.uniform(-14, 14)), 4, "X") @ Matrix.Rotation(q.uniform(0, 6), 4, "Z") @ Matrix.Scale(q.uniform(0.85, 1.1), 4), name="marigold")

def shelves(x0, x1, books):
    """Two cases of the same size, one full of books and one of pots and plates."""
    y0, y1, top = BEHIND, BEHIND + 34, 206.0; t, u = teak("z", "#7a4c2b", "#40230f"), teak("x", "#7a4c2b", "#40230f"); mid = (x0 + x1) / 2; block("back", x0, y0, x1, y0 + 1.2, 0, top, plain("#33200f" if books else "#3b2a4a", 0.8), 0.1); block("crown", x0 - 3, y0, x1 + 3, y1 + 3, top, top + 5, u, 1.2, 3)
    for x in (x0, mid - 1.5, x1 - 3): block("side", x, y0, x + 3, y1, 0, top, t, 0.5)
    rows = (8, 46, 84, 122, 162)
    for z in rows: block("shelf", x0, y0, x1, y1 - 0.8, z - 2.6, z, u, 0.4)
    q = np.random.default_rng(41 if books else 43); clay, plum, cream, brass_ = H.terracotta(), glazed("glaze plum", "#6b4a86", "#38224f"), glazed("glaze cream", "#e2d6c2", "#bfae95"), old_brass()
    for r, z in enumerate(rows):
        for k, (a, b) in enumerate(((x0 + 3.5, mid - 2), (mid + 2, x1 - 3.5))):
            if books:
                if (r, k) == (0, 1): H.basket(a + 28, y0 + 17, z, 14, 23); H.basket(a + 76, y0 + 17, z, 14, 23, ("#a57a4c", "#6a4726")); continue
                if (r, k) == (3, 0): b -= 34; H.pot(b + 17, y0 + 18, z, 7.5, 12, plum); H.rosette(b + 17, y0 + 18, z + 9, 13, 24, 31, H.leafy("#2c5228", "#5f8d45"), 0.34, (-20, 78), 0.6, 3.0)
                if (r, k) == (2, 1): H.pile(b - 16, y0 + 18, z, [(23, 30, 3.4, "#3c5a6b"), (22, 28, 2.6, "#c8a9f0"), (20, 27, 3.2, "#74455f")], 13, 88); b -= 34
                H.books_row(a, y0 + 3, b, y1 - 4, z, "x", 60 + r * 2 + k, (22, 33) if r != 1 else (21, 31), 0.16)
            else:
                n = 4 + (r + k) % 2; step = (b - a) / n
                for i in range(n):
                    x = a + step * (i + 0.5); w = step * 0.43; m = (clay, cream, brass_, cream, plum)[(i + r + 2 * k) % 5]; kind = (i + 2 * r + k) % 4; h = 15 + 9 * q.random()
                    if kind == 0: put(lathe("jar", [(0, 0), (w * 0.62, 0), (w * 0.98, h * 0.35), (w * 0.95, h * 0.62), (w * 0.52, h * 0.86), (w * 0.62, h), (w * 0.52, h), (w * 0.4, h * 0.86), (0, h * 0.8)], m, seg=64, n=70), (x, y0 + 17, z), name="jar")
                    elif kind == 1: put(lathe("plate", [(0, 0), (w * 0.6, 0.2), (w * 1.1, 2.2), (w * 1.12, 1.6), (w * 0.62, -0.8), (0, -0.9)], m, seg=72), matrix=Matrix.Translation((x, y0 + 7, z + w * 1.12)) @ Matrix.Rotation(R(-80), 4, "X"), name="plate")
                    elif kind == 2:
                        for j in range(3): put(lathe("bowl", [(0, 0.6), (w * 0.45, 0), (w * 0.8, 3), (w * 0.98, 7), (w * 0.93, 7), (w * 0.74, 3.4), (0, 1.4)], m, seg=60), (x, y0 + 17, z + 3.1 * j), name="bowl")
                    else: put(lathe("pot", [(0, 0), (w * 0.8, 0), (w * 0.86, 1), (w * 0.9, h * 0.62), (w * 0.98, h * 0.66), (w * 0.9, h * 0.72), (w * 0.3, h * 0.86), (w * 0.22, h * 0.95), (0, h)], m, seg=64), (x, y0 + 17, z), name="pot")
    H.basket(x0 + 52, y0 + 17, top + 5, 21, 24, ("#a57a4c", "#6a4726") if books else ("#c9a06a", "#8a6536")); H.basket(x1 - 50, y0 + 17, top + 5, 19, 20)


# ====================================================================================================================
# above and below
def fan():
    """Four wooden blades that stand still."""
    x, y = 0.0, 24.0; br = old_brass(); put(tube("rod", [(x, y, TOP), (x, y, 262)], 1.3, br, 16), name="rod"); put(lathe("cup", [(0, 0), (7, 0), (4.4, -6), (1.6, -8), (0, -8)], br, seg=48), (x, y, TOP), name="cup"); put(lathe("motor", [(0, 8), (4, 8), (12.5, 5), (13.6, 0), (12.6, -4.4), (6, -6.6), (3, -9), (0, -9.4)], br, seg=80, n=90), (x, y, 256), name="motor")
    for i in range(4):
        def blade(): r = np.linspace(17, 74, 40); w = np.interp(r, [17, 24, 60, 70, 74], [3.2, 5.6, 7.6, 6.4, 2.0]); out = np.concatenate([np.stack([r, w], 1), np.stack([r, -w], 1)[::-1]]); put(slab("blade", out, -0.5, 0.5, teak("x", "#8a5a34", "#4f2e18"), 0.35, 3), name="blade"); block("arm", 10, -1.6, 25, 1.6, 0.4, 1.2, br, 0.3)
        group(blade, Matrix.Translation((x, y, 254)) @ Matrix.Rotation(R(45 + 90 * i), 4, "Z") @ Matrix.Rotation(R(11), 4, "X"))

def rug():
    """The flower, in wool: eight petals of one colour, round the table and the chair."""
    def make():
        g = G("rug"); p = pos(g); cut, n = g.attr("cut"), g.noise(p, 0.02, 3, 0.6); f = g.noise(p, 2.4, 4, 0.8); c = g.mix(lin("#46305f"), lin("#85669f"), (n * 0.7 + (f - 0.5) * 2.2 + 0.18).clamp()); g.bsdf(Base_Color=g.mix(c, lin("#33204a"), cut * 0.75), Roughness=0.95, Specular_IOR_Level=0.08, Sheen_Weight=0.35, Sheen_Roughness=0.4, Sheen_Tint=lin("#a68bc8"), Normal=g.bump(f, 0.6, 0.35)); return H.for_the_eye(g, "#624780")
    r, a = np.meshgrid(np.r_[0.0, np.linspace(0.30, 0.97, 60), np.linspace(0.975, 1.0, 12)], np.linspace(0, 2 * np.pi, 960, endpoint=False), indexing="ij"); edge = H.rug_radius(a) * 1.12; rr = r * edge; seam = np.abs(((a / (2 * np.pi / 8)) % 1.0 + 0.5) % 1.0 - 0.5) * (2 * np.pi / 8) * rr; cut = np.exp(-(seam / 1.7) ** 2) * smoothstep(70, 96, rr); z = 1.5 * np.sqrt(np.clip((1 - r) * edge / 1.6, 0, 1)) * (1 - 0.6 * cut) + 0.05
    put(surf("rug", np.stack([rr * np.cos(a), rr * np.sin(a), z], -1), mat("rug", make), wrap_v=True, attrs=dict(cut=cut)), (TABLE[0], TABLE[1] - 8, 0), name="rug")

def unseen():
    """The live table, and whoever sits at it: they throw a shadow here, and the headset draws the rest."""
    x, y = TABLE; m = plain("#1b100a", 0.6); n = len(H.MADE); block("table", x - 72, y - 40.5, x + 72, y + 40.5, 71.6, 75, m, 0.2); [block("leg", x + sx * 66 - 2.5, y + sy * 34.5 - 2.5, x + sx * 66 + 2.5, y + sy * 34.5 + 2.5, 0, 72, m, 0.1) for sx in (-1, 1) for sy in (-1, 1)]
    block("seat", -21, -24, 21, 18, 42, 46, m, 1); put(lathe("sitter", [(0, 46), (15, 47), (17, 60), (16, 85), (8, 96), (0, 98)], plain("#4a3a50", 0.9), seg=40, n=40), (0, -8, 0), name="sitter"); block("lap", -17, -6, 17, 36, 46, 57, m, 4)
    for o in H.MADE[n:]: o.visible_camera = False


# ====================================================================================================================
# outside: the last light over a garden and some hills. Painted, not modelled: it's seen only through the window, and from further
# away than the two eyes can tell, so the headset keeps it apart and lets it slide behind the bars when the head moves.
OUT = (0.64, -0.30, 0.66)                                             # how far it reaches: to each side, down and up, for one step ahead
SKY = [(-6, "#e9a877"), (1.5, "#e09470"), (5, "#b8707f"), (9.5, "#83588f"), (15, "#54427f"), (23, "#363063"), (40, "#24224a")]
def sky(el, az):
    """Linear light for degrees up and degrees round. The glow lies straight ahead, so it belongs to neither side."""
    c = np.stack([np.interp(el + 0.055 * np.abs(az), [e for e, _ in SKY], [s2l(h)[i] for _, h in SKY]) for i in range(3)], -1); return c * (0.62 + 0.38 * np.exp(-(az / 42.0) ** 2))[..., None]
def around(w=512, h=256):
    """The same sky as a light, for the room."""
    v, u = np.meshgrid((np.arange(h) + 0.5) / h, (np.arange(w) + 0.5) / w, indexing="ij"); el, az = 90 - 180 * v, (u - 0.5) * 360; a = sky(np.maximum(el, 0), np.clip(az, -90, 90)); return np.where((el < 0)[..., None], np.array([0.010, 0.008, 0.016]), a).astype(np.float32)
def garden(W=1280, dark=1.0):
    """The picture behind the window, linear."""
    k, lo, hi = OUT; Hh = int(round(W * (hi - lo) / (2 * k))); S = 2; w, h = W * S, Hh * S; tx, ty = np.meshgrid(((np.arange(w) + 0.5) / w * 2 - 1) * k, hi - (np.arange(h) + 0.5) / h * (hi - lo)); az = np.degrees(np.arctan(tx)); el = np.degrees(np.arctan2(ty, np.hypot(1, tx))); per = w / (2 * k) * math.pi / 180           # pixels to a degree, in the middle
    c = sky(el, az); P = np.stack([az * 0.05, el * 0.55, 0 * az], -1)[::4, ::4]; cl = ndimage.zoom(noise3(P, 1.0, 3, 5, 0.55), 4, order=1)[:h, :w]; band = np.exp(-((el - 8) / 5.5) ** 2); c = c * (1 + 0.42 * smoothstep(0.05, 0.75, cl) * band)[..., None] * np.array([1.0, 0.965, 0.98])
    x = az[0]; ridge = lambda seed, base, amp, f: base + amp * noise3(np.stack([x * f, 0 * x, 0 * x + seed], -1), 1.0, seed, 5, 0.5)
    def over(c, mask, colour): return c * (1 - mask[..., None]) + s2l(colour) * mask[..., None]
    for r, colour in ((ridge(2, 2.1, 1.7, 0.07), "#7c5777"), (ridge(5, 0.9, 1.5, 0.10), "#4f3b62")): c = over(c, np.clip((r[None] - el) * per * 0.5 + 0.5, 0, 1), colour)
    q = np.random.default_rng(12); im = Image.new("L", (w, h), 0); d = ImageDraw.Draw(im); px = lambda a, e: ((math.tan(R(a)) / k + 1) / 2 * w, (hi - math.tan(R(e)) / math.cos(R(a))) / (hi - lo) * h)
    # bushes along the garden's end, and two trees that lean in from the sides, leaf by leaf
    def leaf(a, e, size, turn): x_, y_ = px(a, e); b = size * per; u = np.linspace(0, 2 * np.pi, 9)[:-1]; lx, ly = b * np.cos(u), 0.36 * b * np.sin(u); c_, s_ = math.cos(turn), math.sin(turn); d.polygon([(x_ + p * c_ - r * s_, y_ + p * s_ + r * c_) for p, r in zip(lx, ly)], fill=255)
    def bough(a, e, way, long_, thick, depth):
        n = 7
        for i in range(n):
            way += q.normal(0, 0.16) - 0.05 * math.cos(way) * (3 - depth); a2, e2 = a + long_ / n * math.cos(way), e + long_ / n * math.sin(way); d.line([px(a, e), px(a2, e2)], fill=255, width=max(1, int(thick * per * (1 - 0.6 * i / n)))); a, e = a2, e2
            if depth and i > 1 and q.random() < 0.80: bough(a, e, way + q.choice((-1, 1)) * q.uniform(0.45, 1.05), long_ * q.uniform(0.45, 0.68), thick * 0.55, depth - 1)
            if depth < 2:
                for _ in range(6): leaf(a + q.normal(0, 0.42), e + q.normal(0, 0.34), q.uniform(0.20, 0.42), q.uniform(-0.9, 0.9) + 1.2)
    for a in np.arange(-34, 34.1, 0.42):
        top = -3.0 + 0.45 * math.sin(a * 0.83) + 0.35 * math.sin(a * 2.1 + 1) + 0.0020 * a * a
        for _ in range(16): leaf(a + q.normal(0, 0.4), top + q.normal(-0.5, 0.5), q.uniform(0.14, 0.30), q.uniform(0, 3.1))
    for s, seed in ((-1, 5), (1, 16)):
        q = np.random.default_rng(seed); t = np.linspace(0, 1, 60); trunk = [(s * (25.2 - 2.4 * v_ + 0.5 * math.sin(v_ * 7 + seed)), -14 + 50 * v_) for v_ in t]; [d.line([px(*trunk[i]), px(*trunk[i + 1])], fill=255, width=max(2, int((1.7 - 1.35 * t[i]) * per))) for i in range(59)]
        for e0, up in ((3, 0.18), (6.5, 0.42), (9.5, 0.22), (13, 0.5), (16.5, 0.35), (20, 0.2)):
            for t in (-1, 1): bough(s * (24.6 - 0.06 * e0), e0, math.pi / 2 + (math.pi / 2 - up) * t * s, q.uniform(6.5, 9.5), 0.42, 2)
    d.rectangle([0, px(0, -3.6)[1], w, h], fill=255); m = np.asarray(im, np.float32) / 255; disc_ = lambda r: (lambda y_, x_: (np.hypot(x_, y_) <= r).astype(np.float32))(*np.mgrid[-int(r) - 1:int(r) + 2, -int(r) - 1:int(r) + 2]); blur = disc_(0.13 * per); m = ndimage.uniform_filter(m, 2); m = np.stack([ndimage.convolve(m, blur / blur.sum(), mode="nearest")], 0)[0]
    # windows a long way off, out of focus, as many on one side as on the other
    glow = np.zeros((h, w), np.float32)
    for i in range(11):
        a, e, r, b = q.uniform(1.2, 15), q.uniform(-1.2, 1.7), q.uniform(0.20, 0.34), q.uniform(0.45, 1.0)
        for s in (-1, 1): x_, y_ = px(s * (a + q.uniform(-0.7, 0.7)), e + q.uniform(-0.5, 0.5)); rr = r * per; X_, Y_ = np.meshgrid(np.arange(int(x_ - rr - 3), int(x_ + rr + 4)), np.arange(int(y_ - rr - 3), int(y_ + rr + 4))); ok = (X_ >= 0) & (X_ < w) & (Y_ >= 0) & (Y_ < h); glow[Y_[ok], X_[ok]] += (b * np.clip(rr - np.hypot(X_ - x_, Y_ - y_) + 0.5, 0, 1))[ok]
    c = c + glow[..., None] * np.array([1.0, 0.47, 0.13]) * 0.62; c = over(c, np.clip(m, 0, 1), "#1c1330"); return c.reshape(Hh, S, W, S, 3).mean((1, 3)).astype(np.float32)


# ====================================================================================================================
# the picture: six sides of a cube, the way a graphics card looks one up by direction. Forward is squeezed (WARP) before it's looked
# up, so the side ahead covers 74 degrees instead of 90 and gets a third more points for each. The rest is seen less, and is rendered
# coarser and enlarged. Every side is rendered a little past its edges, so the denoiser never works at one.
WARP, FACE, PAST = 0.75, 1280, 16
#        name    forward     right       up          points   how a point lies on the picture as the card wants it: across, down
FACES = dict(ahead=((0, 1, 0), (1, 0, 0), (0, 0, 1), 1280, (-1, 0), (0, -1)), right=((1, 0, 0), (0, -1, 0), (0, 0, 1), 1088, (-1, 0), (0, -1)), left=((-1, 0, 0), (0, 1, 0), (0, 0, 1), 1088, (-1, 0), (0, -1)),
             behind=((0, -1, 0), (-1, 0, 0), (0, 0, 1), 896, (-1, 0), (0, -1)), below=((0, 0, -1), (1, 0, 0), (0, 1, 0), 896, (1, 0), (0, -1)), above=((0, 0, 1), (1, 0, 0), (0, -1, 0), 896, (1, 0), (0, -1)))
ORDER = ("right", "left", "above", "below", "behind", "ahead")        # +x, -x, +y, -y, +z, -z in the headset's space, where forward is -z
def cuts(name):
    """The parts of one side: (column, row, width, height, from left, to right, from bottom, to top), the last four in steps to the side for one ahead."""
    f, a, b, n, _, _ = FACES[name]; reach = lambda axis: (1 / WARP if axis[1] < 0 else 1.0, 1 / WARP if axis[1] > 0 else 1.0) if name not in ("ahead", "behind") else ((WARP, WARP) if name == "ahead" else (1.0, 1.0)); (l, r_), (d, u) = reach(a), reach(b); half = n // 2; out = []
    # one half of a side can be denser than the other: each is laid out by itself, from the middle outward
    def spans(lo, hi): return [(-(half + PAST) + i * (half + PAST) // m, (half + PAST) // m if i < m - 1 else (half + PAST) - (m - 1) * ((half + PAST) // m), lo / half) for m in (1 if half < 560 else 2,) for i in range(m)] + [(i * ((half + PAST) // m), (half + PAST) // m if i < m - 1 else (half + PAST) - (m - 1) * ((half + PAST) // m), hi / half) for m in (1 if half < 560 else 2,) for i in range(m)]
    for y, h, ky in spans(u, d):
        for x, w, kx in spans(l, r_): out.append((x + half + PAST, y + half + PAST, w, h, x * kx, (x + w) * kx, -(y + h) * ky, -y * ky))
    return out

def point(c, name, part):
    """Turns the camera to one part of one side."""
    f, a, b = (Vector(v) for v in FACES[name][:3]); x, y, w, h, x0, x1, y0, y1 = part; r = bpy.context.scene.render; d = c.data; d.type = "PERSP"; d.sensor_fit = "HORIZONTAL"; d.sensor_width = 36.0; d.lens = 36.0 / (x1 - x0); d.shift_x, d.shift_y = (x0 + x1) / 2 / (x1 - x0), (y0 + y1) / 2 / (x1 - x0)
    k = (y1 - y0) / (x1 - x0) * w / h; r.pixel_aspect_x, r.pixel_aspect_y = max(1.0, 1 / k), max(1.0, k); c.matrix_world = Matrix.Translation((0, 0, EYES)) @ Matrix((a, b, -f)).transposed().to_4x4()

def render():
    """Every part is kept with what the denoiser needs; with --resume those that are there stay. --faces ahead,left for some of them."""
    spp = int(arg("--spp", 64)); tag = arg("--tag", "room"); todo = [(n, i, p) for n in arg("--faces", "ahead,left,right,behind,above,below").split(",") for i, p in enumerate(cuts(n)) if not (flag("--resume") and (WORK / f"{tag}-{n}-{i}.exr").exists())]; sc = scene(); t0 = time.time()
    for k, (n, i, p) in enumerate(todo): t = time.time(); point(sc.camera, n, p); shoot(WORK / f"{tag}-{n}-{i}.exr", p[2], p[3], spp, float(arg("--noise", 0.025))); print(f"{n} {i}: {p[2]}x{p[3]}, {time.time() - t:.0f} s; {k + 1} of {len(todo)}, {time.time() - t0:.0f} s in all, {H.peak()} MB", flush=True)

def joined(name, tag="room"):
    """One side whole: each lamp's light without its grain, and how solid it is (nothing, where the garden shows)."""
    keep = WORK / f"{tag}-{name}.npz"; parts = cuts(name); files = [WORK / f"{tag}-{name}-{i}.exr" for i in range(len(parts))]
    if keep.exists() and keep.stat().st_mtime > max(f.stat().st_mtime for f in files): return np.load(keep)
    size = FACES[name][3] + 2 * PAST; whole = {}
    for (x, y, w, h, *_), f in zip(parts, files):
        for k, v in H.read_exr(f).items(): whole.setdefault(k, np.zeros((size, size), np.float32))[y:y + h, x:x + w] = v
    L, a, _ = light_of(whole); np.savez(keep, a=a.astype(np.float16), **{n: v.astype(np.float16) for n, v in L.items()}); return np.load(keep)


# ====================================================================================================================
# what the headset gets: one picture with everything in it, and a cast to hang it on
def cast(most=5200):
    """web/room.bin: the walls, the floor and what stands there, as a net of triangles at the distance the eyes had from each point. A
    picture on a ball puts a floor that's a metre down twenty metres away, because that's what the two eyes say; on this it lies where
    it is. Fine all over first, then as few triangles as keep its shape. Starts with what the picture needs to be read (web/src/
    components/purna/xr/room.ts): WARP and OUT, then how many points and corners; then the points in millimetres, x right, y up, z back."""
    z = np.load(WORK / "look.npz"); P = z["P"].astype(np.float32) - np.array([0, 0, EYES], np.float32); a = z["a"].astype(np.float32); h, w = a.shape; v, u = np.meshgrid((np.arange(h) + 0.5) / h, (np.arange(w) + 0.5) / w, indexing="ij"); el, az = (0.5 - v) * np.pi, (u - 0.5) * 2 * np.pi; d = np.stack([np.cos(el) * np.sin(az), np.cos(el) * np.cos(az), np.sin(el)], -1)
    r = np.where(a < 0.5, (AHEAD + 17) / np.maximum(d[..., 1], 0.2), np.linalg.norm(P, axis=-1)); r = ndimage.median_filter(r, 3, mode="nearest"); n, m = 260, 130; i, j = np.meshgrid(np.arange(1, m), np.arange(n), indexing="ij"); e, q = (0.5 - i / m) * np.pi, (j / n - 0.5) * 2 * np.pi; D = np.stack([np.cos(e) * np.sin(q), np.cos(e) * np.cos(q), np.sin(e)], -1); near = r[np.clip((i / m * h).astype(int), 0, h - 1), (j / n * w).astype(int) % w]
    V = np.concatenate([[[0, 0, r[0].mean()]], (D * near[..., None]).reshape(-1, 3), [[0, 0, -r[-1].mean()]]]); at_ = lambda i, j: 1 + (i - 1) * n + j % n; F = [(0, at_(1, j), at_(1, j + 1)) for j in range(n)] + [(at_(i, j), at_(i + 1, j), at_(i + 1, j + 1), at_(i, j + 1)) for i in range(1, m - 1) for j in range(n)] + [(len(V) - 1, at_(m - 1, j + 1), at_(m - 1, j)) for j in range(n)]
    bpy.ops.wm.read_factory_settings(use_empty=True); me = bpy.data.meshes.new("cast"); me.from_pydata([tuple(float(c) for c in p) for p in V], [], F); o = bpy.data.objects.new("cast", me); bpy.context.scene.collection.objects.link(o); t = o.modifiers.new("t", "TRIANGULATE"); k = o.modifiers.new("fewer", "DECIMATE"); k.ratio = most / (2 * n * (m - 1)); g = bpy.context.evaluated_depsgraph_get(); q = o.evaluated_get(g).to_mesh(); V, T = np.array([v.co[:] for v in q.vertices]), np.array([f.vertices[:] for f in q.polygons])
    from mathutils.bvhtree import BVHTree
    tree = BVHTree.FromPolygons([tuple(v) for v in V], [tuple(int(c) for c in f) for f in T]); rng = np.random.default_rng(2); ys, xs = rng.integers(0, h, 9000), rng.integers(0, w, 9000); keep = rng.uniform(0, 1, 9000) < np.cos(el[ys, xs]); ys, xs = ys[keep], xs[keep]; hit = np.array([(tree.ray_cast(Vector((0, 0, 0)), Vector(d[y, x]))[3] or np.nan) for y, x in zip(ys, xs)]); off = np.degrees(6.3 * np.abs(1 / hit - 1 / r[ys, xs])); print(f"cast: {len(V)} points, {len(T)} triangles; how far the two eyes would be off, in degrees: half under {np.nanmedian(off):.3f}, 95 in 100 under {np.nanpercentile(off, 95):.3f}; holes: {int(np.isnan(hit).sum())}", flush=True)
    M = np.round(np.stack([V[:, 0], V[:, 2], -V[:, 1]], 1) * 10).astype("<i2"); (WEB / "room.bin").write_bytes(np.array([WARP, *OUT], "<f4").tobytes() + np.array([len(M), T.size], "<u4").tobytes() + M.tobytes() + b"\0" * (M.size % 2 * 2) + T.astype("<u2").tobytes()); print(WEB / "room.bin", (WEB / "room.bin").stat().st_size, "bytes", flush=True)

def side(name, tag="room", mix=None):
    """One side as it will be seen, toned, with nothing where the garden is: FACE x FACE x 4, the way the graphics card wants it."""
    z = joined(name, tag); c = mixed({n: z[n].astype(np.float32) for n in LIGHTS}, mix); a = np.clip(z["a"].astype(np.float32), 0, 1); n = FACES[name][3]; o = np.concatenate([tone(c / np.maximum(a, 1e-3)[..., None]) * a[..., None], a[..., None]], -1).astype(np.float32); box_ = (PAST, PAST, PAST + n, PAST + n)
    o = np.stack([np.asarray(Image.fromarray(o[..., i], "F").resize((FACE, FACE), Image.BICUBIC, box_)) for i in range(4)], -1).clip(0, 1); return o[::-1] if name in ("above", "below") else o[:, ::-1]

def all_round(cube, garden_, W=2048):
    """The packed sides opened out again into one flat picture, looked up the way the headset does it."""
    H_ = W // 2; v, u = np.meshgrid((np.arange(H_) + 0.5) / H_, (np.arange(W) + 0.5) / W, indexing="ij"); el, az = (0.5 - v) * np.pi, (u - 0.5) * 2 * np.pi; x, y, z = np.cos(el) * np.sin(az), np.sin(el), -np.cos(el) * np.cos(az); f = z < 0; z_ = np.where(f, z * WARP, z); m = np.argmax(np.abs(np.stack([x, y, z_], -1)), -1); big = np.take_along_axis(np.stack([x, y, z_], -1), m[..., None], -1)[..., 0]; k = m * 2 + (big < 0); q = np.abs(big)
    s = np.choose(k, [-z_, z_, x, x, x, -x]) / q; t = np.choose(k, [-y, -y, z_, -z_, -y, -y]) / q; o = np.zeros((H_, W, 4), np.float32)
    for i in range(6): on = k == i; o[on] = np.stack([ndimage.map_coordinates(cube[i][..., c], [(t[on] + 1) / 2 * FACE - 0.5, (s[on] + 1) / 2 * FACE - 0.5], order=1, mode="nearest") for c in range(4)], -1)
    kk, lo, hi = OUT; g = np.stack([ndimage.map_coordinates(garden_[..., c], [(hi - y / np.maximum(-z, 1e-3)) / (hi - lo) * garden_.shape[0] - 0.5, (x / np.maximum(-z, 1e-3) / kk + 1) / 2 * garden_.shape[1] - 0.5], order=1, mode="nearest") for c in range(3)], -1); return o[..., :3] + (1 - o[..., 3:]) * g * f[..., None]

def develop(tag="room"):
    """web/room.avif and room.webp: the six sides one under another and the garden below them. Colours are kept as their square roots: the
    dark half of this picture gets twice the steps that way, and a shadow on a wall doesn't break into bands."""
    keep = WORK / "garden.npy"
    if not keep.exists() or flag("--garden"): np.save(keep, garden())
    g = tone(np.load(keep) * GARDEN).astype(np.float32); cube = [side(n, tag) for n in ORDER]; flat = all_round(cube, g); weigh(flat, "room"); Image.fromarray((flat * 255 + 0.5).astype(np.uint8)).save(LOOK / "all-round.jpg", quality=93); views(flat, "all-round-views"); rng = np.random.default_rng(3)
    whole = np.concatenate(cube + [np.concatenate([g, np.ones_like(g[..., :1])], -1)], 0); del cube; whole[..., :3] = np.sqrt(np.maximum(whole[..., :3], 0)); im = Image.fromarray(np.clip(whole * 255 + rng.uniform(0, 1, (*whole.shape[:2], 1)), 0, 255).astype(np.uint8), "RGBA"); im.save(WORK / "room.png", compress_level=1)
    im.save(WEB / "room.avif", quality=int(arg("--avif", 62)), alpha_quality=80, speed=4, subsampling="4:4:4"); im.save(WEB / "room.webp", quality=int(arg("--webp", 80)), alpha_quality=80, method=5); print(im.size, {f: f"{(WEB / f).stat().st_size / 1000:.0f} kB" for f in ("room.avif", "room.webp", "room.bin") if (WEB / f).exists()}, flush=True)


# ====================================================================================================================
# the scene, the camera and the light that's kept
def scene():
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; r, cy = sc.render, sc.cycles; r.engine = "CYCLES"; H.MADE.clear(); H._mats.clear(); cy.device = "CPU"; r.threads_mode = "FIXED"; r.threads = int(arg("--threads", 1)); r.use_persistent_data = True; r.film_transparent = True; r.resolution_percentage = 100
    cy.max_bounces, cy.diffuse_bounces, cy.glossy_bounces, cy.transmission_bounces, cy.transparent_max_bounces = 7, 6, 3, 3, 8; cy.caustics_reflective = cy.caustics_refractive = False; cy.sample_clamp_indirect = 6.0; cy.blur_glossy = 1.0; cy.pixel_filter_type = "BLACKMAN_HARRIS"; cy.filter_width = 1.5; cy.use_denoising = False; cy.use_light_tree = True; cy.debug_use_compact_bvh = True; cy.debug_bvh_type = "STATIC_BVH"
    im = r.image_settings; im.media_type = "MULTI_LAYER_IMAGE"; im.file_format = "OPEN_EXR_MULTILAYER"; im.color_depth = "16"; im.exr_codec = "ZIP"; im.use_exr_interleave = True
    v = bpy.context.view_layer; v.cycles.denoising_store_passes = True; v.use_pass_position = True; [v.lightgroups.add(name=n) for n in LIGHTS]
    w = bpy.data.worlds.new("dusk"); sc.world = w; w.lightgroup = "dusk"; nt = w.node_tree or (setattr(w, "use_nodes", True), w.node_tree)[1]; bg = next(n for n in nt.nodes if n.bl_idname == "ShaderNodeBackground"); a = around(); h_, w_ = a.shape[:2]; i = bpy.data.images.new("dusk", w_, h_, float_buffer=True, is_data=True); i.pixels.foreach_set(np.concatenate([a, np.ones((h_, w_, 1), np.float32)], -1)[::-1].ravel()); i.pack(); e = nt.nodes.new("ShaderNodeTexEnvironment"); e.image = i; t = nt.nodes.new("ShaderNodeTexCoord"); m = nt.nodes.new("ShaderNodeMapping"); m.inputs["Rotation"].default_value = (0, 0, R(-90)); nt.links.new(t.outputs["Generated"], m.inputs["Vector"]); nt.links.new(m.outputs[0], e.inputs[0]); nt.links.new(e.outputs[0], bg.inputs["Color"]); w.cycles.sampling_method = "MANUAL"; w.cycles.sample_map_resolution = 256
    for f in (shell, window, seat, left_side, right_side, armchairs, behind, fan, rug, unseen): t = time.time(); n = len(H.MADE); f(); print(f"  {f.__name__}: {len(H.MADE) - n} things, {time.time() - t:.1f} s, {H.peak()} MB", flush=True)
    # what the lamps on the table give the room when they're lit: no more than a warm breath, and the same to both sides
    d = bpy.data.lights.new("flames", "AREA"); d.shape = "RECTANGLE"; d.size, d.size_y, d.energy, d.color = 70, 45, 30000.0, (1.0, 0.56, 0.22); o = bpy.data.objects.new("flames", d); sc.collection.objects.link(o); o.location = (TABLE[0], TABLE[1], 80); o.rotation_euler = (R(180), 0, 0); o.visible_camera = False; lit(o, "flames")
    def soft_light(name, group_, at_, to, w_, h_, power, colour): d = bpy.data.lights.new(name, "AREA"); d.shape = "RECTANGLE"; d.size, d.size_y, d.energy, d.color = w_, h_, power, colour; o = bpy.data.objects.new(name, d); sc.collection.objects.link(o); o.location = at_; o.rotation_euler = (Vector(to) - Vector(at_)).to_track_quat("-Z", "Y").to_euler(); o.visible_camera = o.visible_glossy = False; lit(o, group_)
    soft_light("dusk", "dusk", (0, AHEAD - 20, 164), (0, 30, 0), 290, 150, 3.2e5, (0.47, 0.44, 0.72)); soft_light("behind", "hall", (0, -150, TOP - 26), (0, BEHIND, 120), 300, 16, 1.5e5, (1.0, 0.68, 0.40))
    c = bpy.data.objects.new("eyes", bpy.data.cameras.new("eyes")); sc.collection.objects.link(c); c.location = (0, 0, EYES); c.data.clip_start, c.data.clip_end = 1, 5000; sc.camera = c; return sc

def shoot(path, W, Hh, spp, noise=0.03):
    sc = bpy.context.scene; r = sc.render; sc.cycles.samples = spp; sc.cycles.use_adaptive_sampling = True; sc.cycles.adaptive_threshold = noise; sc.cycles.adaptive_min_samples = max(8, spp // 3); r.resolution_x, r.resolution_y = W, Hh; r.filepath = str(path) + ".part.exr"; bpy.ops.render.render(write_still=True); os.replace(r.filepath, path)

def light_of(paths):
    """Joins the parts of a picture side by side or whole, and takes the grain out of each lamp's light: {name: H x W x 3}, how solid, where."""
    z = H.read_exr(paths) if not isinstance(paths, dict) else paths; get = lambda what, cs: np.stack([next(v for k, v in z.items() if k.endswith(f"{what}.{c}")) for c in cs], -1).astype(np.float32); A, N = get("Denoising Albedo", "RGB"), get("Denoising Normal", "XYZ")
    return {n: H.denoise(np.nan_to_num(get(f"Combined_{n}", "RGB")), A, N, 700) for n in LIGHTS}, get("Combined", "A")[..., 0], get("Position", "XYZ")

def tone(c):
    """The curve the live table is shown with (web/src/lib/gl.ts, TONE), so the two are one place."""
    c = np.maximum(c, 0); mx = c.max(-1, keepdims=True); t = np.clip((mx - 3) / 27, 0, 1); c = c + (mx - c) * (t * t * (3 - 2 * t) * 0.55); return np.clip(c * (2.51 * c + 0.03) / (c * (2.43 * c + 0.59) + 0.14), 0, 1) ** (1 / 2.2)

# how much of each light is let in, after the render
MIX = dict(dusk=1.0, left=1.0, right=1.0, hall=1.0, flames=0.0); GARDEN = 0.30
def mixed(L, mix=None): m = {**MIX, **(mix or {})}; return sum(L[n] * np.asarray(m[n], np.float32) for n in LIGHTS)

def weigh(rgb, name="look"):
    """How even the two sides are. rgb: the toned picture, all the way round, as wide as twice its height. For what's in view when they
    look at the table (52 degrees to each side) and for each side as a whole: light, colour and detail, left against right."""
    h, w = rgb.shape[:2]; el = 90 - (np.arange(h) + 0.5) / h * 180; az = (np.arange(w) + 0.5) / w * 360 - 180; E, A = np.meshgrid(el, az, indexing="ij"); W_ = np.cos(np.radians(E)); Y = rgb @ np.array([0.30, 0.59, 0.11]); warm = rgb[..., 0] - rgb[..., 2]; f = sum(np.abs(ndimage.gaussian_filter(Y, s) - ndimage.gaussian_filter(Y, 2 * s)) for s in (w / 1024, w / 512, w / 256)); out = {}
    for what, (a0, a1, e0, e1) in dict(table=(0, 52, -18, 32), side=(20, 130, -45, 45), all=(0, 180, -80, 80)).items():
        m = lambda s: (s * A > a0) & (s * A < a1) & (E > e0) & (E < e1); L_, R_ = m(-1), m(1); q = {k: [float((v * W_)[s].sum() / W_[s].sum()) for s in (L_, R_)] for k, v in dict(light=Y, warmth=warm, detail=f).items()}; out[what] = {k: round(100 * (b / a - 1), 1) for k, (a, b) in q.items()}
    print("right against left, in per cent:", json.dumps(out), flush=True); return out

def look():
    W = int(arg("--wide", 1024)); f = WORK / "look.exr"
    if not flag("--again"):
        sc = scene(); c = sc.camera; c.data.type = "PANO"; c.data.panorama_type = "EQUIRECTANGULAR"; c.rotation_euler = (R(90), 0, 0); t = time.time(); shoot(f, W, W // 2, int(arg("--spp", 24)), 0.08); print(f"{W}x{W // 2}: {time.time() - t:.0f} s, {H.peak()} MB", flush=True)
    L, a, P = light_of(f); np.savez(WORK / "look.npz", a=a.astype(np.float16), P=P.astype(np.float16), **{n: v.astype(np.float16) for n, v in L.items()}); show()

def views(rgb, name="views"):
    """Six looks into it, as someone turning their head would see them: at the table, left, right, behind, up, down."""
    h, w = rgb.shape[:2]; n = 520; out = []; y, x = np.mgrid[1:-1:n * 1j, -1:1:n * 1j]
    for yaw, pitch, fov in ((0, -8, 92), (62, 0, 80), (-62, 0, 80), (180, 0, 88), (0, 72, 92), (0, -72, 92)):
        t = math.tan(R(fov / 2)); d = np.stack([x * t, np.ones_like(x), y * t], -1); c, s = math.cos(R(pitch)), math.sin(R(pitch)); d = np.stack([d[..., 0], d[..., 1] * c - d[..., 2] * s, d[..., 1] * s + d[..., 2] * c], -1); c, s = math.cos(R(yaw)), math.sin(R(yaw)); d = np.stack([d[..., 0] * c - d[..., 1] * s, d[..., 0] * s + d[..., 1] * c, d[..., 2]], -1); d /= np.linalg.norm(d, axis=-1, keepdims=True)
        v, u = (0.5 - np.arcsin(d[..., 2]) / np.pi) * h - 0.5, (np.arctan2(d[..., 0], d[..., 1]) / (2 * np.pi) + 0.5) * w - 0.5; out.append(np.stack([ndimage.map_coordinates(rgb[..., i], [v, u], order=1, mode="grid-wrap") for i in range(3)], -1))
    Image.fromarray((np.concatenate([np.concatenate(out[:3], 1), np.concatenate(out[3:], 1)], 0) * 255 + 0.5).astype(np.uint8)).save(LOOK / f"{name}.jpg", quality=92); print(LOOK / f"{name}.jpg", flush=True)

def show(mix=None, name="room", garden_=None):
    """The quick picture, toned, with the garden behind the window."""
    z = np.load(WORK / "look.npz"); L = {n: z[n].astype(np.float32) for n in LIGHTS}; c = mixed(L, mix); h, w = c.shape[:2]; v, u = np.meshgrid((np.arange(h) + 0.5) / h, (np.arange(w) + 0.5) / w, indexing="ij"); el, az = np.radians(90 - 180 * v), (u - 0.5) * 2 * np.pi; k, lo, hi = OUT; keep = WORK / "garden.npy"
    if not keep.exists() or flag("--garden"): np.save(keep, garden())
    g = np.load(keep); f = np.cos(az) > 0.3; tx, ty = np.tan(az), np.tan(el) / np.maximum(np.cos(az), 1e-3); gy, gx = (hi - ty) / (hi - lo) * g.shape[0] - 0.5, (tx / k + 1) / 2 * g.shape[1] - 0.5; o = np.stack([ndimage.map_coordinates(ndimage.gaussian_filter(g[..., i], g.shape[1] / 64 / (w / 1024) * 0.05), [gy, gx], order=1, mode="nearest") for i in range(3)], -1) * f[..., None]
    c = c + o * GARDEN * (1 - z["a"].astype(np.float32))[..., None]; rgb = tone(c); weigh(rgb, name); Image.fromarray((rgb * 255 + 0.5).astype(np.uint8)).save(LOOK / f"{name}.jpg", quality=93); print(LOOK / f"{name}.jpg", flush=True); views(rgb, f"{name}-views"); return rgb


if __name__ == "__main__":
    if flag("--look"): look()
    if flag("--render"): render()
    if flag("--cast"): cast()
    if flag("--develop"): develop(arg("--tag", "room"))
