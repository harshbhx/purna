"""The lamp-lit table on Purna's home page, path-traced in Blender Cycles once per light.

    python hero.py                       # both pictures, full size (slow: most of an hour on two cores)
    python hero.py --only wide           # "wide" for computers, "tall" for phones
    python hero.py --preview             # small and noisy: for checking a change in a minute

Light adds up, so the page can then light, flicker or put out any lamp by weighting that lamp's own picture
(family/web/src/components/site/lamp-table/). Needs Blender as a Python module: pip install bpy pillow numpy.

The lamps are the ones in the game: round, with the wick standing in the middle, so nothing about a whole lamp
points left or right. Broken ones have a bite out of the rim and are never lit.
"""
import json, math, os, random, sys, time
from pathlib import Path
import bpy, bmesh
import numpy as np
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view
from PIL import Image

HERE = Path(__file__).resolve().parent
OUT = Path(os.environ.get("HERO_OUT", HERE / "out"))
PREVIEW = "--preview" in sys.argv or "--quick" in sys.argv
QUICK = "--quick" in sys.argv      # four grouped lights only: for judging a composition
def arg(name): return sys.argv[sys.argv.index(name) + 1].split(",") if name in sys.argv else None
ONLY, PASSES = arg("--only"), arg("--passes")
META_ONLY = "--meta" in sys.argv     # no rendering: only write where every lamp is in the picture
SPP_LAMP, SPP_AMB = (20, 24) if PREVIEW else (36, 72)
VMAX = {"lamp": 5.0, "moon": 1.5, "beam": 2.5}


# ------------------------------------------------------------ node helpers
def new_obj(name, mesh, mat=None, parent=None, smooth=True):
    ob = bpy.data.objects.new(name, mesh); bpy.context.scene.collection.objects.link(ob)
    if mat: ob.data.materials.append(mat)
    if parent: ob.parent = parent
    if smooth:
        for p in mesh.polygons: p.use_smooth = True
    return ob

def node_mat(name):
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree
    return m, nt, next(n for n in nt.nodes if n.bl_idname == "ShaderNodeBsdfPrincipled")

def N(nt, kind, **props):
    n = nt.nodes.new(kind)
    for k, v in props.items():
        if k.startswith("in_"): n.inputs[k[3:].replace("_", " ")].default_value = v
        else: setattr(n, k, v)
    return n

def L(nt, a, b): nt.links.new(a, b)
def fac(node): return next(o for o in node.outputs if o.name in ("Fac", "Factor"))

def mix(nt, blend, a=None, b=None, f=None):
    n = nt.nodes.new("ShaderNodeMix"); n.data_type = "RGBA"; n.blend_type = blend
    F = next(i for i in n.inputs if i.name == "Factor" and i.type == "VALUE")
    A = next(i for i in n.inputs if i.name == "A" and i.type == "RGBA"); B = next(i for i in n.inputs if i.name == "B" and i.type == "RGBA")
    R = next(o for o in n.outputs if o.type == "RGBA")
    for sock, v in ((F, f), (A, a), (B, b)):
        if v is None: continue
        if isinstance(v, (int, float, tuple)): sock.default_value = v
        else: nt.links.new(v, sock)
    return R

def ramp(nt, stops):
    r = nt.nodes.new("ShaderNodeValToRGB"); cr = r.color_ramp
    while len(cr.elements) < len(stops): cr.elements.new(0.5)
    for e, (pos, col) in zip(cr.elements, stops): e.position = pos; e.color = (*col, 1.0)
    return r

def look_at(ob, target): ob.rotation_euler = (Vector(target) - ob.location).to_track_quat("-Z", "Y").to_euler()


# ------------------------------------------------------------ materials
def wood():
    """Oiled hardwood in long planks: grain from stretched noise, a fine gap between boards, a soft uneven sheen."""
    m, nt, b = node_mat("wood")
    tc = N(nt, "ShaderNodeTexCoord"); sep = N(nt, "ShaderNodeSeparateXYZ"); L(nt, tc.outputs["Object"], sep.inputs[0])
    PW = 0.172
    yb = N(nt, "ShaderNodeMath", operation="DIVIDE"); L(nt, sep.outputs["Y"], yb.inputs[0]); yb.inputs[1].default_value = PW
    board = N(nt, "ShaderNodeMath", operation="FLOOR"); L(nt, yb.outputs[0], board.inputs[0])
    rnd = N(nt, "ShaderNodeTexWhiteNoise", noise_dimensions="1D"); L(nt, board.outputs[0], rnd.inputs["W"])
    off = N(nt, "ShaderNodeMath", operation="MULTIPLY"); L(nt, rnd.outputs["Value"], off.inputs[0]); off.inputs[1].default_value = 7.0
    gx = N(nt, "ShaderNodeMath", operation="ADD"); L(nt, sep.outputs["X"], gx.inputs[0]); L(nt, off.outputs[0], gx.inputs[1])
    gz = N(nt, "ShaderNodeMath", operation="MULTIPLY"); L(nt, rnd.outputs["Value"], gz.inputs[0]); gz.inputs[1].default_value = 3.0
    comb = N(nt, "ShaderNodeCombineXYZ"); L(nt, gx.outputs[0], comb.inputs[0]); L(nt, sep.outputs["Y"], comb.inputs[1]); L(nt, gz.outputs[0], comb.inputs[2])
    mp = N(nt, "ShaderNodeMapping"); mp.inputs["Scale"].default_value = (1.0, 26.0, 6.0); L(nt, comb.outputs[0], mp.inputs["Vector"])
    grain = N(nt, "ShaderNodeTexNoise", noise_dimensions="3D"); L(nt, mp.outputs[0], grain.inputs["Vector"])
    grain.inputs["Scale"].default_value = 2.6; grain.inputs["Detail"].default_value = 9.0; grain.inputs["Roughness"].default_value = 0.62; grain.inputs["Distortion"].default_value = 1.3
    mp2 = N(nt, "ShaderNodeMapping"); mp2.inputs["Scale"].default_value = (3.0, 240.0, 20.0); L(nt, comb.outputs[0], mp2.inputs["Vector"])
    pores = N(nt, "ShaderNodeTexNoise", noise_dimensions="3D"); L(nt, mp2.outputs[0], pores.inputs["Vector"])
    pores.inputs["Scale"].default_value = 9.0; pores.inputs["Detail"].default_value = 3.0; pores.inputs["Roughness"].default_value = 0.7
    col = ramp(nt, [(0.28, (0.040, 0.0175, 0.0075)), (0.47, (0.092, 0.044, 0.019)), (0.62, (0.155, 0.078, 0.034)), (0.8, (0.225, 0.122, 0.055))])
    L(nt, fac(grain), col.inputs[0])
    pr = ramp(nt, [(0.35, (0.62, 0.62, 0.62)), (0.7, (1, 1, 1))]); L(nt, fac(pores), pr.inputs[0])
    c1 = mix(nt, "MULTIPLY", col.outputs["Color"], pr.outputs["Color"], 1.0)
    tint = N(nt, "ShaderNodeMapRange"); L(nt, rnd.outputs["Value"], tint.inputs["Value"]); tint.inputs["To Min"].default_value = 0.78; tint.inputs["To Max"].default_value = 1.2
    c2 = N(nt, "ShaderNodeVectorMath", operation="SCALE"); L(nt, c1, c2.inputs[0]); L(nt, tint.outputs["Result"], c2.inputs["Scale"])
    fr = N(nt, "ShaderNodeMath", operation="FRACT"); L(nt, yb.outputs[0], fr.inputs[0])
    d0 = N(nt, "ShaderNodeMath", operation="SUBTRACT"); L(nt, fr.outputs[0], d0.inputs[0]); d0.inputs[1].default_value = 0.5
    d1 = N(nt, "ShaderNodeMath", operation="ABSOLUTE"); L(nt, d0.outputs[0], d1.inputs[0])
    gap = N(nt, "ShaderNodeMapRange", interpolation_type="SMOOTHSTEP"); L(nt, d1.outputs[0], gap.inputs["Value"])
    gap.inputs["From Min"].default_value = 0.5 - 0.012; gap.inputs["From Max"].default_value = 0.5 - 0.003; gap.inputs["To Min"].default_value = 0.0; gap.inputs["To Max"].default_value = 1.0
    L(nt, mix(nt, "MIX", c2.outputs["Vector"], (0.006, 0.003, 0.0015, 1), gap.outputs["Result"]), b.inputs["Base Color"])
    sm = N(nt, "ShaderNodeTexNoise", noise_dimensions="3D"); L(nt, tc.outputs["Object"], sm.inputs["Vector"])
    sm.inputs["Scale"].default_value = 5.5; sm.inputs["Detail"].default_value = 5.0; sm.inputs["Roughness"].default_value = 0.6
    ro = N(nt, "ShaderNodeMapRange"); L(nt, fac(sm), ro.inputs["Value"]); ro.inputs["From Min"].default_value = 0.3; ro.inputs["From Max"].default_value = 0.72
    ro.inputs["To Min"].default_value = 0.24; ro.inputs["To Max"].default_value = 0.46
    gr = N(nt, "ShaderNodeMath", operation="MULTIPLY_ADD"); L(nt, fac(grain), gr.inputs[0]); gr.inputs[1].default_value = 0.12; L(nt, ro.outputs["Result"], gr.inputs[2])
    L(nt, gr.outputs[0], b.inputs["Roughness"])
    b.inputs["Coat Weight"].default_value = 0.18; b.inputs["Coat Roughness"].default_value = 0.2
    gs = N(nt, "ShaderNodeMath", operation="MULTIPLY"); L(nt, gap.outputs["Result"], gs.inputs[0]); gs.inputs[1].default_value = 0.3
    hs = N(nt, "ShaderNodeMath", operation="SUBTRACT"); L(nt, fac(grain), hs.inputs[0]); L(nt, gs.outputs[0], hs.inputs[1])
    h2 = N(nt, "ShaderNodeMath", operation="MULTIPLY_ADD"); L(nt, fac(pores), h2.inputs[0]); h2.inputs[1].default_value = 0.35; L(nt, hs.outputs[0], h2.inputs[2])
    bump = N(nt, "ShaderNodeBump"); bump.inputs["Strength"].default_value = 0.42; bump.inputs["Distance"].default_value = 0.0006
    L(nt, h2.outputs[0], bump.inputs["Height"]); L(nt, bump.outputs["Normal"], b.inputs["Normal"])
    return m


def clay():
    """Fired terracotta: uneven colour, hand-thrown ridges, a little soot inside, a paler face where it broke."""
    m, nt, b = node_mat("clay")
    tc = N(nt, "ShaderNodeTexCoord"); info = N(nt, "ShaderNodeObjectInfo")
    sh = N(nt, "ShaderNodeVectorMath", operation="ADD"); L(nt, tc.outputs["Object"], sh.inputs[0]); L(nt, info.outputs["Random"], sh.inputs[1])
    n1 = N(nt, "ShaderNodeTexNoise", noise_dimensions="3D"); L(nt, sh.outputs["Vector"], n1.inputs["Vector"])
    n1.inputs["Scale"].default_value = 38.0; n1.inputs["Detail"].default_value = 6.0; n1.inputs["Roughness"].default_value = 0.6
    col = ramp(nt, [(0.3, (0.20, 0.066, 0.031)), (0.52, (0.31, 0.112, 0.050)), (0.75, (0.42, 0.172, 0.080))]); L(nt, fac(n1), col.inputs[0])
    at = N(nt, "ShaderNodeAttribute", attribute_name="chip")
    L(nt, mix(nt, "MIX", col.outputs["Color"], (0.52, 0.29, 0.18, 1), fac(at)), b.inputs["Base Color"])
    b.inputs["Roughness"].default_value = 0.84
    b.inputs["Subsurface Weight"].default_value = 0.05; b.inputs["Subsurface Radius"].default_value = (0.004, 0.0015, 0.0008)
    n2 = N(nt, "ShaderNodeTexNoise", noise_dimensions="3D"); L(nt, sh.outputs["Vector"], n2.inputs["Vector"]); n2.inputs["Scale"].default_value = 520.0; n2.inputs["Detail"].default_value = 2.0
    wv = N(nt, "ShaderNodeTexWave", wave_type="BANDS", bands_direction="Z"); L(nt, tc.outputs["Object"], wv.inputs["Vector"]); wv.inputs["Scale"].default_value = 220.0; wv.inputs["Distortion"].default_value = 1.6
    h = N(nt, "ShaderNodeMath", operation="MULTIPLY_ADD"); L(nt, fac(wv), h.inputs[0]); h.inputs[1].default_value = 0.3; L(nt, fac(n2), h.inputs[2])
    h2 = N(nt, "ShaderNodeMath", operation="MULTIPLY_ADD"); L(nt, fac(n1), h2.inputs[0]); h2.inputs[1].default_value = 1.2; L(nt, h.outputs[0], h2.inputs[2])
    bump = N(nt, "ShaderNodeBump"); bump.inputs["Strength"].default_value = 0.5; bump.inputs["Distance"].default_value = 0.00045
    L(nt, h2.outputs[0], bump.inputs["Height"]); L(nt, bump.outputs["Normal"], b.inputs["Normal"])
    return m


def plaster():
    """The wall behind the table: old lime plaster, trowelled by hand."""
    m, nt, b = node_mat("plaster")
    tc = N(nt, "ShaderNodeTexCoord")
    n1 = N(nt, "ShaderNodeTexNoise", noise_dimensions="3D"); L(nt, tc.outputs["Object"], n1.inputs["Vector"]); n1.inputs["Scale"].default_value = 2.3; n1.inputs["Detail"].default_value = 7.0; n1.inputs["Roughness"].default_value = 0.62; n1.inputs["Distortion"].default_value = 0.6
    col = ramp(nt, [(0.30, (0.150, 0.128, 0.112)), (0.55, (0.205, 0.178, 0.155)), (0.78, (0.262, 0.230, 0.200))]); L(nt, fac(n1), col.inputs[0])
    L(nt, col.outputs["Color"], b.inputs["Base Color"]); b.inputs["Roughness"].default_value = 0.9
    n2 = N(nt, "ShaderNodeTexNoise", noise_dimensions="3D"); L(nt, tc.outputs["Object"], n2.inputs["Vector"]); n2.inputs["Scale"].default_value = 9.0; n2.inputs["Detail"].default_value = 8.0; n2.inputs["Roughness"].default_value = 0.66; n2.inputs["Distortion"].default_value = 1.1
    bump = N(nt, "ShaderNodeBump"); bump.inputs["Strength"].default_value = 0.55; bump.inputs["Distance"].default_value = 0.006
    L(nt, fac(n2), bump.inputs["Height"]); L(nt, bump.outputs["Normal"], b.inputs["Normal"])
    return m


def simple(name, color, rough=0.5, **inputs):
    m, nt, b = node_mat(name)
    b.inputs["Base Color"].default_value = (*color, 1); b.inputs["Roughness"].default_value = rough
    for k, v in inputs.items(): b.inputs[k.replace("_", " ")].default_value = v
    return m


# ------------------------------------------------------------ the lamp: a round bowl, the wick upright in the middle
PROFILE = [  # (radius, height), outside then inside, metres
    (0.0, 0.0), (0.0125, 0.0), (0.0200, 0.0010), (0.0272, 0.0042), (0.0336, 0.0096), (0.0378, 0.0160), (0.0394, 0.0212),
    (0.0392, 0.0233), (0.0376, 0.0240), (0.0358, 0.0229),
    (0.0338, 0.0180), (0.0296, 0.0122), (0.0226, 0.0078), (0.0125, 0.0056), (0.0, 0.0052),
]
RIM, SEG = 0.0240, 120

def wobble(r, th, z, seed):
    """The slight unevenness of a hand-made bowl. No lip and no spout: a whole lamp points nowhere."""
    hf = min(1.0, max(0.0, z / RIM)) ** 1.2
    r2 = r * (1 + 0.014 * math.sin(3 * th + seed) + 0.009 * math.sin(5 * th + 2.3 * seed))
    return r2 * math.cos(th), r2 * math.sin(th), z + 0.0006 * math.sin(2 * th + 1.7 * seed) * hf

def bowl_mesh(name, seed, chip_at=None):
    rng = random.Random(seed); bm = bmesh.new(); layer = bm.verts.layers.float.new("chip")
    jag = [rng.uniform(-1, 1) for _ in range(SEG)]; rings = []
    for (r, z) in PROFILE:
        if r == 0.0: rings.append([bm.verts.new((0, 0, z))]); continue
        ring = []
        for k in range(SEG):
            th = -math.pi + 2 * math.pi * k / SEG
            x, y, zz = wobble(r, th, z, seed); c = 0.0
            if chip_at is not None:
                d = (th - chip_at + math.pi) % (2 * math.pi) - math.pi; half = 0.95
                if abs(d) < half:
                    t = 1 - abs(d) / half
                    floor_z = RIM - (0.0175 * (t ** 0.42)) * (1 + 0.20 * jag[k]) - 0.0006
                    if zz > floor_z: zz = max(0.0046, floor_z + 0.0006 * jag[(k * 7) % SEG]); c = 1.0
            v = bm.verts.new((x, y, zz)); v[layer] = c; ring.append(v)
        rings.append(ring)
    for a, b in zip(rings, rings[1:]):
        if len(a) == 1 or len(b) == 1:
            for k in range(SEG):
                bm.faces.new((a[0], b[k], b[(k + 1) % SEG]) if len(a) == 1 else (a[k], b[0], a[(k + 1) % SEG]))
        else:
            for k in range(SEG): bm.faces.new((a[k], b[k], b[(k + 1) % SEG], a[(k + 1) % SEG]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); return me

def disc(name, z, r, seed):
    bm = bmesh.new(); c = bm.verts.new((0, 0, z - 0.0003)); ring = [bm.verts.new(wobble(r, -math.pi + 2 * math.pi * k / 64, z, seed)) for k in range(64)]
    for k in range(64): bm.faces.new((c, ring[k], ring[(k + 1) % 64]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); return me

def cone(name, r1, r2, z0, z1, seg=20):
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r1, radius2=r2, depth=z1 - z0); bmesh.ops.translate(bm, vec=(0, 0, (z0 + z1) / 2), verts=bm.verts)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); return me

WICK = Vector((0.0, 0.0, 0.0305)); FLAME_H = 0.027

def add_lamp(i, x, y, whole, mats, seed, chip_at=None):
    root = bpy.data.objects.new(f"lamp{i:02d}", None); bpy.context.scene.collection.objects.link(root); root.location = (x, y, 0.0)
    root.rotation_euler = (0, 0, (seed * 1.7) % 6.283 if whole else 0.0)
    new_obj(f"bowl{i:02d}", bowl_mesh(f"bowl{i:02d}", seed, chip_at), mats["clay"], root)
    light = None
    if whole:
        new_obj(f"oil{i:02d}", disc(f"oil{i:02d}", 0.0186, 0.0338, seed), mats["oil"], root)
        new_obj(f"stem{i:02d}", cone(f"stem{i:02d}", 0.0052, 0.0034, 0.005, 0.0222), mats["clay"], root)
        new_obj(f"wick{i:02d}", cone(f"wick{i:02d}", 0.0019, 0.0013, 0.0200, WICK.z), mats["wick"], root)
        ld = bpy.data.lights.new(f"flame{i:02d}", "POINT"); ld.energy = 1.0; ld.color = (1, 1, 1); ld.shadow_soft_size = 0.0055
        light = bpy.data.objects.new(f"flame{i:02d}", ld); bpy.context.scene.collection.objects.link(light); light.parent = root; light.location = WICK + Vector((0, 0, FLAME_H * 0.5))
    return {"i": i, "root": root, "light": light, "whole": whole, "x": x, "y": y}


# ------------------------------------------------------------ the room
def build(layout, W, H):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene; sc.render.engine = "CYCLES"; cy = sc.cycles
    cy.device = "CPU"; cy.use_adaptive_sampling = True; cy.adaptive_threshold = 0.06 if PREVIEW else 0.02; cy.adaptive_min_samples = 12
    cy.use_denoising = True
    try: cy.denoiser = "OPENIMAGEDENOISE"; cy.denoising_input_passes = "RGB_ALBEDO_NORMAL"
    except Exception as e: print("denoiser:", e)
    cy.max_bounces = 5; cy.diffuse_bounces = 3; cy.glossy_bounces = 3; cy.transmission_bounces = 1; cy.volume_bounces = 0
    cy.caustics_reflective = False; cy.caustics_refractive = False; cy.sample_clamp_indirect = 6.0
    sc.render.use_persistent_data = True; sc.render.threads_mode = "FIXED"; sc.render.threads = os.cpu_count() or 2
    sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = W, H, 100
    sc.render.image_settings.file_format = "OPEN_EXR"; sc.render.image_settings.color_depth = "32"
    world = bpy.data.worlds.new("night"); sc.world = world; world.use_nodes = True
    bg = next(n for n in world.node_tree.nodes if n.bl_idname == "ShaderNodeBackground"); bg.inputs["Color"].default_value = (0, 0, 0, 1); bg.inputs["Strength"].default_value = 0.0
    mats = {"wood": wood(), "clay": clay(), "plaster": plaster(), "oil": simple("oil", (0.045, 0.018, 0.004), 0.04, Coat_Weight=0.6, Coat_Roughness=0.02, Specular_IOR_Level=0.8), "wick": simple("wick", (0.5, 0.46, 0.38), 0.95), "dark": simple("dark", (0.01, 0.008, 0.007), 0.8)}
    # table: long, set close to the wall
    TW, D0, D1, TH = 4.2, -1.30, 0.50, 0.05
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0); bmesh.ops.scale(bm, vec=(TW, D1 - D0, TH), verts=bm.verts); bmesh.ops.translate(bm, vec=(0, (D0 + D1) / 2, -TH / 2), verts=bm.verts)
    bmesh.ops.bevel(bm, geom=bm.edges[:], offset=0.004, segments=3, affect="EDGES"); me = bpy.data.meshes.new("table"); bm.to_mesh(me); bm.free()
    new_obj("table", me, mats["wood"])
    try: me.set_sharp_from_angle(angle=math.radians(35))
    except Exception: pass
    # wall
    bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=4.0); me = bpy.data.meshes.new("wall"); bm.to_mesh(me); bm.free()
    wall = new_obj("wall", me, mats["plaster"], smooth=False); wall.rotation_euler = (math.radians(90), 0, 0); wall.location = (0, 0.56, 1.4)
    bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=8); bmesh.ops.translate(bm, vec=(0, 0, -0.76), verts=bm.verts); me = bpy.data.meshes.new("floor"); bm.to_mesh(me); bm.free(); new_obj("floor", me, mats["dark"], smooth=False)
    lamps = [add_lamp(i, x, y, whole, mats, seed=11 + i * 7, chip_at=chip) for i, (x, y, whole, chip) in enumerate(layout)]
    # moonlight through a window far to the left, crossing the wall; the frame's bars throw the shadow of its panes
    md = bpy.data.lights.new("moon", "SUN"); md.energy = 2.4; md.color = (0.46, 0.62, 1.0); md.angle = math.radians(1.6)
    moon = bpy.data.objects.new("moon", md); sc.collection.objects.link(moon)
    # the hint: a tall soft light standing just past the left end of the view, as the beam does in the game
    bd = bpy.data.lights.new("beam", "AREA"); bd.shape = "RECTANGLE"; bd.size = 0.10; bd.size_y = 0.34; bd.energy = 6; bd.color = (1, 1, 1)
    beam = bpy.data.objects.new("beam", bd); sc.collection.objects.link(beam); beam.visible_glossy = False
    return sc, mats, lamps, moon, beam


def gobo(sc, mats, moon, target, size, direction):
    """A window: a big dark board with panes cut out, between the moon and the wall. Only what passes the panes lands."""
    d = Vector(direction).normalized(); moon.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    centre = Vector(target) - d * 2.4
    q = d.to_track_quat("-Z", "Y")
    w, h = size; bars = []
    def slab(cx, cz, sx, sz):
        bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=0.5); bmesh.ops.scale(bm, vec=(sx, sz, 1), verts=bm.verts)
        me = bpy.data.meshes.new("bar"); bm.to_mesh(me); bm.free(); o = new_obj("bar", me, mats["dark"], smooth=False)
        o.rotation_euler = q.to_euler(); o.location = centre + q @ Vector((cx, cz, 0)); o.visible_camera = False; o.visible_diffuse = False; o.visible_glossy = False; bars.append(o)
    B = 7.0
    slab(-(w / 2 + B / 2), 0, B, 2 * B); slab(w / 2 + B / 2, 0, B, 2 * B); slab(0, h / 2 + B / 2, w, B); slab(0, -(h / 2 + B / 2), w, B)      # around the window
    slab(0, 0, 0.035, h)                                                                                                                      # one upright
    for k in (-1, 1): slab(0, k * h / 6, w, 0.03)                                                                                              # two crossbars
    return bars


def camera(sc, loc, target, lens, fstop, focus):
    cd = bpy.data.cameras.new("cam"); cam = bpy.data.objects.new("cam", cd); sc.collection.objects.link(cam); sc.camera = cam
    cd.lens = lens; cd.sensor_width = 36.0; cd.sensor_fit = "HORIZONTAL"; cd.clip_start = 0.05; cd.clip_end = 60
    cam.location = loc; look_at(cam, target)
    if fstop: cd.dof.use_dof = True; cd.dof.aperture_fstop = fstop; cd.dof.focus_distance = (Vector(focus) - Vector(loc)).length
    return cam


CACHE = None
def render_pass(sc, name, spp, W, H):
    keep = CACHE / f"{name}.npy" if CACHE and not PREVIEW else None
    if keep and keep.exists(): return np.load(keep).astype(np.float32)
    a = render_now(sc, name, spp, W, H)
    if keep: tmp = keep.with_suffix(".part.npy"); np.save(tmp, a.astype(np.float16)); os.replace(tmp, keep)
    return a

def render_now(sc, name, spp, W, H):
    sc.cycles.samples = spp; path = f"/tmp/hero-pass-{os.getpid()}-{name}.exr"; sc.render.filepath = path
    t = time.time(); bpy.ops.render.render(write_still=True); img = bpy.data.images.load(path)
    a = np.empty(W * H * 4, dtype=np.float32); img.pixels.foreach_get(a); bpy.data.images.remove(img); os.remove(path)
    print(f"  {name}: {time.time() - t:.0f} s", flush=True)
    return a.reshape(H, W, 4)[::-1, :, :3].copy()


def lum(a): return a[..., 0] * 0.2126 + a[..., 1] * 0.7152 + a[..., 2] * 0.0722
def tonemap(x): x = np.maximum(x, 0); return np.clip((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0, 1) ** (1 / 2.2)


def plate(pid, layout, cam_args, W, H, window, beam_at):
    if ONLY and pid not in ONLY: return
    if PREVIEW: W, H = round(W / 3), round(H / 3)
    t0 = time.time(); sc, mats, lamps, moon, beam = build(layout, W, H); beam.location = beam_at; look_at(beam, (beam_at[0] + 1.0, beam_at[1] + 0.10, 0.08)); cam = camera(sc, **cam_args); bars = gobo(sc, mats, moon, **window)
    bpy.context.view_layer.update()
    folder = OUT / (pid + ("-preview" if PREVIEW else "")); folder.mkdir(parents=True, exist_ok=True)
    global CACHE; CACHE = folder / "cache"; CACHE.mkdir(exist_ok=True)
    whole = [l for l in lamps if l["whole"]]; lights = [l["light"] for l in whole]; raw = {}
    def px(p):
        v = world_to_camera_view(sc, cam, Vector(p)); return [round(v.x, 5), round(1 - v.y, 5), round(v.z, 4)]
    def flame(l):
        m = l["root"].matrix_world; b, t = px(m @ WICK), px(m @ (WICK + Vector((0, 0, FLAME_H)))); c, r = px(m @ Vector((0, 0, 0.012))), px(m @ Vector((0, 0, 0.012)) + Vector((0.04, 0, 0)))
        return {"x": b[0], "y": b[1], "h": round((b[1] - t[1]), 5), "cx": c[0], "cy": c[1], "r": round(r[0] - c[0], 5), "side": "L" if l["x"] < 0 else "R"}
    meta = {"id": pid, "aspect": round(W / H, 5), "lamps": [flame(l) for l in whole], "edge": px((0, 0.50, 0))[1]}
    (folder / "meta.json").write_text(json.dumps(meta, indent=1) + "\n")
    if META_ONLY: return
    def only(objs):
        for o in lights + [moon, beam]: o.hide_render = True
        for o in objs: o.hide_render = False
        for b in bars: b.hide_render = moon not in objs
    names = [f"l{k:02d}" for k in range(len(whole))]
    if not PASSES or "moon" in PASSES: only([moon]); raw["moon"] = render_pass(sc, "moon", SPP_AMB, W, H)
    if not PASSES or "beam" in PASSES: only([beam]); raw["beam"] = render_pass(sc, "beam", SPP_AMB, W, H)
    if QUICK:
        for n, sgn in (("L", -1), ("R", 1)): only([l["light"] for l in whole if l["x"] * sgn > 0]); raw[n] = render_pass(sc, n, SPP_LAMP, W, H)
        gold = np.array([1.0, 0.56, 0.22]); k = 1.0 / np.percentile(lum(raw["L"] + raw["R"]), 98.5)
        mo = raw["moon"] * (0.055 / max(1e-9, np.percentile(lum(raw["moon"]), 99.5))); be = raw["beam"] * (0.45 / max(1e-9, np.percentile(lum(raw["beam"]), 99.0)))
        for nm, x in (("half", raw["R"] * k * gold * 1.1 + mo), ("hint", raw["R"] * k * gold * 1.1 + mo + be * gold), ("all", (raw["L"] + raw["R"]) * k * gold * 1.1 + mo)):
            Image.fromarray((tonemap(x) * 255).astype(np.uint8)).save(folder / f"_{nm}.jpg", quality=92)
        print(f"quick {pid}: {(time.time() - t0) / 60:.1f} min", flush=True); return
    for k, n in enumerate(names):
        if PASSES and n not in PASSES: continue
        only([lights[k]]); raw[n] = render_pass(sc, n, SPP_LAMP, W, H)
    if not PASSES:
        k = 1.0 / np.percentile(lum(sum(raw[n] for n in names)), 98.5); gold = np.array([1.0, 0.56, 0.22])
        right = [n for n, l in zip(names, whole) if l["x"] > 0]
        mo = raw["moon"] * (0.16 / max(1e-9, np.percentile(lum(raw["moon"]), 99.5)))
        for nm, use in (("half", right), ("all", names)):
            Image.fromarray((tonemap(sum(raw[n] for n in use) * k * gold * 1.1 + mo) * 255).astype(np.uint8)).save(folder / f"_{nm}.jpg", quality=92)
    print(f"plate {pid}: {len(raw)} passes, {(time.time() - t0) / 60:.1f} min", flush=True)


# ------------------------------------------------------------ the two pictures. Each lamp: x, y, whole, where the bite is
R = math.radians
WIDE = [
    (-0.560, 0.180, True, None), (-0.430, 0.000, True, None), (-0.330, 0.270, True, None), (-0.225, 0.075, True, None), (-0.105, 0.265, True, None),
    (0.115, 0.215, True, None), (0.215, 0.010, True, None), (0.335, 0.275, True, None), (0.435, 0.085, True, None), (0.570, 0.225, True, None),
    (-0.470, 0.355, False, R(-125)), (-0.215, -0.120, False, R(-140)), (0.030, 0.060, False, R(-60)), (0.520, -0.085, False, R(-45)),
]
TALL = [
    (-0.205, 0.270, True, None), (-0.110, 0.060, True, None), (-0.215, -0.120, True, None),
    (0.100, 0.290, True, None), (0.215, 0.115, True, None), (0.110, -0.085, True, None),
    (-0.020, 0.185, False, R(-130)), (0.000, -0.190, False, R(-50)),
]
if __name__ == "__main__":
    plate("wide", WIDE, dict(loc=(0.0, -1.16, 0.45), target=(0.0, 0.10, 0.215), lens=34, fstop=4.0, focus=(0.0, 0.08, 0.03)), 1600, 900,
          dict(target=(-0.50, 0.56, 0.44), size=(0.34, 0.56), direction=(0.62, 0.78, -0.50)), (-0.98, 0.10, 0.20))
    plate("tall", TALL, dict(loc=(0.0, -1.20, 0.58), target=(0.0, 0.10, 0.300), lens=50, fstop=4.0, focus=(0.0, 0.06, 0.03)), 840, 1400,
          dict(target=(-0.12, 0.56, 0.62), size=(0.25, 0.46), direction=(0.62, 0.78, -0.50)), (-0.60, 0.10, 0.18))
