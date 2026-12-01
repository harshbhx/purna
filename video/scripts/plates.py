"""The night table the film is set on: a wooden table with clay lamps, path-traced in Blender Cycles.

    python scripts/plates.py                  # every plate, full size (slow: about an hour on two cores)
    python scripts/plates.py --only hero      # one plate
    python scripts/plates.py --preview        # quarter size, few samples: for checking a change in a minute
    python scripts/plates.py --meta           # no rendering: only rewrite each plate's meta.json and depth.png

Needs Blender as a Python module (`pip install bpy pillow numpy`, Python 3.13 for bpy 5.3). No GPU needed.

The picture is rendered once per light, not once per frame. Light adds up, so the film can then turn any
lamp up or down, flicker it or tint it by weighting that lamp's own picture (src/stage/). Each plate is a
folder in public/plates/ holding one picture per light; src/stage/meta/<plate>.json says where every flame,
sheet corner and screen is in it (the same for the preview and the full-size pictures).

This is an illustration of the room, drawn in 3D. It is not what the glasses show: the film labels it so,
and uses the Lens Studio Preview recording wherever it shows the Lens itself.
"""
import json, math, os, random, sys, time
from pathlib import Path
import bpy, bmesh
import numpy as np
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public/plates"          # the pictures: big, made here, not kept in git
META = ROOT / "src/stage/meta"        # where everything is in them: small, kept in git, read by the film
PREVIEW = "--preview" in sys.argv
ONLY = sys.argv[sys.argv.index("--only") + 1].split(",") if "--only" in sys.argv else None
PASSES = sys.argv[sys.argv.index("--passes") + 1].split(",") if "--passes" in sys.argv else None
META_ONLY = "--meta" in sys.argv
W, H = (640, 360) if PREVIEW else (1920, 1080)
SPP_LAMP, SPP_AMBIENT = (24, 32) if PREVIEW else (40, 80)

TW, TD, TH = 1.7, 0.95, 0.045           # table: width (x), depth (y), thickness; the top is z = 0
VMAX = {"lamp": 5.0, "moon": 1.5, "room": 2.5, "bokeh": 8.0, "screen": 4.0}   # brightest value each kind keeps


# ---------------------------------------------------------------- small helpers
def new_obj(name, mesh, mat=None, parent=None, smooth=True):
    ob = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(ob)
    if mat: ob.data.materials.append(mat)
    if parent: ob.parent = parent
    if smooth:
        for p in mesh.polygons: p.use_smooth = True
    return ob


def node_mat(name):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    bsdf = next(n for n in nt.nodes if n.bl_idname == "ShaderNodeBsdfPrincipled")
    return m, nt, bsdf


def N(nt, kind, **props):
    n = nt.nodes.new(kind)
    for k, v in props.items():
        if k.startswith("in_"):
            n.inputs[k[3:].replace("_", " ")].default_value = v
        else:
            setattr(n, k, v)
    return n


def L(nt, a, b):
    nt.links.new(a, b)


def fac(node):
    return next(o for o in node.outputs if o.name in ("Fac", "Factor"))


def mix(nt, blend, a=None, b=None, f=None):
    """A colour Mix node; returns (node, factor socket, A socket, B socket, result socket)."""
    n = nt.nodes.new("ShaderNodeMix"); n.data_type = "RGBA"; n.blend_type = blend
    F = next(i for i in n.inputs if i.name == "Factor" and i.type == "VALUE")
    A = next(i for i in n.inputs if i.name == "A" and i.type == "RGBA"); B = next(i for i in n.inputs if i.name == "B" and i.type == "RGBA")
    R = next(o for o in n.outputs if o.type == "RGBA")
    for sock, v in ((F, f), (A, a), (B, b)):
        if v is None: continue
        if isinstance(v, (int, float)): sock.default_value = v
        elif isinstance(v, tuple): sock.default_value = v
        else: nt.links.new(v, sock)
    return R


def ramp(nt, stops, interp="LINEAR"):
    r = nt.nodes.new("ShaderNodeValToRGB")
    cr = r.color_ramp
    cr.interpolation = interp
    while len(cr.elements) < len(stops): cr.elements.new(0.5)
    for e, (pos, col) in zip(cr.elements, stops):
        e.position = pos
        e.color = (*col, 1.0) if len(col) == 3 else col
    return r


def look_at(ob, target):
    d = Vector(target) - ob.location
    ob.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()


# ---------------------------------------------------------------- materials
def wood():
    """Dark oiled teak in planks along x: grain from stretched noise, a gap between boards, a soft sheen."""
    m, nt, b = node_mat("wood")
    tc = N(nt, "ShaderNodeTexCoord")
    sep = N(nt, "ShaderNodeSeparateXYZ"); L(nt, tc.outputs["Object"], sep.inputs[0])
    PW = 0.158
    # which board: floor(y / PW)
    yb = N(nt, "ShaderNodeMath", operation="DIVIDE"); L(nt, sep.outputs["Y"], yb.inputs[0]); yb.inputs[1].default_value = PW
    board = N(nt, "ShaderNodeMath", operation="FLOOR"); L(nt, yb.outputs[0], board.inputs[0])
    rnd = N(nt, "ShaderNodeTexWhiteNoise", noise_dimensions="1D"); L(nt, board.outputs[0], rnd.inputs["W"])
    # each board's grain starts somewhere else along its length
    off = N(nt, "ShaderNodeMath", operation="MULTIPLY"); L(nt, rnd.outputs["Value"], off.inputs[0]); off.inputs[1].default_value = 7.0
    gx = N(nt, "ShaderNodeMath", operation="ADD"); L(nt, sep.outputs["X"], gx.inputs[0]); L(nt, off.outputs[0], gx.inputs[1])
    gz = N(nt, "ShaderNodeMath", operation="MULTIPLY"); L(nt, rnd.outputs["Value"], gz.inputs[0]); gz.inputs[1].default_value = 3.0
    comb = N(nt, "ShaderNodeCombineXYZ"); L(nt, gx.outputs[0], comb.inputs[0]); L(nt, sep.outputs["Y"], comb.inputs[1]); L(nt, gz.outputs[0], comb.inputs[2])
    mp = N(nt, "ShaderNodeMapping"); mp.inputs["Scale"].default_value = (1.1, 30.0, 6.0); L(nt, comb.outputs[0], mp.inputs["Vector"])
    grain = N(nt, "ShaderNodeTexNoise", noise_dimensions="3D"); L(nt, mp.outputs[0], grain.inputs["Vector"])
    grain.inputs["Scale"].default_value = 2.6; grain.inputs["Detail"].default_value = 9.0; grain.inputs["Roughness"].default_value = 0.62; grain.inputs["Distortion"].default_value = 1.4
    mp2 = N(nt, "ShaderNodeMapping"); mp2.inputs["Scale"].default_value = (3.0, 240.0, 20.0); L(nt, comb.outputs[0], mp2.inputs["Vector"])
    pores = N(nt, "ShaderNodeTexNoise", noise_dimensions="3D"); L(nt, mp2.outputs[0], pores.inputs["Vector"])
    pores.inputs["Scale"].default_value = 9.0; pores.inputs["Detail"].default_value = 3.0; pores.inputs["Roughness"].default_value = 0.7
    col = ramp(nt, [(0.28, (0.020, 0.0085, 0.0034)), (0.47, (0.058, 0.026, 0.0105)), (0.62, (0.105, 0.050, 0.020)), (0.8, (0.16, 0.082, 0.034))])
    L(nt, fac(grain), col.inputs[0])
    pr = ramp(nt, [(0.35, (0.62, 0.62, 0.62)), (0.7, (1, 1, 1))]); L(nt, fac(pores), pr.inputs[0])
    c1 = mix(nt, "MULTIPLY", col.outputs["Color"], pr.outputs["Color"], 1.0)
    # each board a touch lighter or darker
    tint = N(nt, "ShaderNodeMapRange"); L(nt, rnd.outputs["Value"], tint.inputs["Value"]); tint.inputs["To Min"].default_value = 0.72; tint.inputs["To Max"].default_value = 1.22
    c2 = N(nt, "ShaderNodeVectorMath", operation="SCALE"); L(nt, c1, c2.inputs[0]); L(nt, tint.outputs["Result"], c2.inputs["Scale"])
    # the gap between boards
    fr = N(nt, "ShaderNodeMath", operation="FRACT"); L(nt, yb.outputs[0], fr.inputs[0])
    d0 = N(nt, "ShaderNodeMath", operation="SUBTRACT"); L(nt, fr.outputs[0], d0.inputs[0]); d0.inputs[1].default_value = 0.5
    d1 = N(nt, "ShaderNodeMath", operation="ABSOLUTE"); L(nt, d0.outputs[0], d1.inputs[0])
    gap = N(nt, "ShaderNodeMapRange", interpolation_type="SMOOTHSTEP"); L(nt, d1.outputs[0], gap.inputs["Value"])
    gap.inputs["From Min"].default_value = 0.5 - 0.016; gap.inputs["From Max"].default_value = 0.5 - 0.004; gap.inputs["To Min"].default_value = 0.0; gap.inputs["To Max"].default_value = 1.0
    c3 = mix(nt, "MIX", c2.outputs["Vector"], (0.004, 0.002, 0.001, 1), gap.outputs["Result"])
    L(nt, c3, b.inputs["Base Color"])
    # sheen: a waxed top, patchy where hands and cloths have been
    sm = N(nt, "ShaderNodeTexNoise", noise_dimensions="3D"); L(nt, tc.outputs["Object"], sm.inputs["Vector"])
    sm.inputs["Scale"].default_value = 5.5; sm.inputs["Detail"].default_value = 5.0; sm.inputs["Roughness"].default_value = 0.6
    ro = N(nt, "ShaderNodeMapRange"); L(nt, fac(sm), ro.inputs["Value"]); ro.inputs["From Min"].default_value = 0.3; ro.inputs["From Max"].default_value = 0.72
    ro.inputs["To Min"].default_value = 0.2; ro.inputs["To Max"].default_value = 0.46
    ro2 = N(nt, "ShaderNodeMath", operation="ADD"); L(nt, ro.outputs["Result"], ro2.inputs[0])
    gr = N(nt, "ShaderNodeMath", operation="MULTIPLY"); L(nt, fac(grain), gr.inputs[0]); gr.inputs[1].default_value = 0.14
    L(nt, gr.outputs[0], ro2.inputs[1]); L(nt, ro2.outputs[0], b.inputs["Roughness"])
    b.inputs["Coat Weight"].default_value = 0.22; b.inputs["Coat Roughness"].default_value = 0.16
    # relief: the grain you can feel, and the dip at each gap
    hsum = N(nt, "ShaderNodeMath", operation="SUBTRACT"); L(nt, fac(grain), hsum.inputs[0]); L(nt, gap.outputs["Result"], hsum.inputs[1])
    h2 = N(nt, "ShaderNodeMath", operation="MULTIPLY_ADD"); L(nt, fac(pores), h2.inputs[0]); h2.inputs[1].default_value = 0.35; L(nt, hsum.outputs[0], h2.inputs[2])
    bump = N(nt, "ShaderNodeBump"); bump.inputs["Strength"].default_value = 0.42; bump.inputs["Distance"].default_value = 0.0006
    L(nt, h2.outputs[0], bump.inputs["Height"]); L(nt, bump.outputs["Normal"], b.inputs["Normal"])
    return m


def clay():
    """Fired terracotta: uneven colour, soot near the lip, hand-thrown ridges, a paler face where it broke."""
    m, nt, b = node_mat("clay")
    tc = N(nt, "ShaderNodeTexCoord")
    info = N(nt, "ShaderNodeObjectInfo")
    sh = N(nt, "ShaderNodeVectorMath", operation="ADD"); L(nt, tc.outputs["Object"], sh.inputs[0]); L(nt, info.outputs["Random"], sh.inputs[1])
    n1 = N(nt, "ShaderNodeTexNoise", noise_dimensions="3D"); L(nt, sh.outputs["Vector"], n1.inputs["Vector"])
    n1.inputs["Scale"].default_value = 38.0; n1.inputs["Detail"].default_value = 6.0; n1.inputs["Roughness"].default_value = 0.6
    col = ramp(nt, [(0.3, (0.17, 0.052, 0.024)), (0.52, (0.27, 0.092, 0.040)), (0.75, (0.37, 0.145, 0.064))])
    L(nt, fac(n1), col.inputs[0])
    # soot where the flame sits (the lip points along +x in the lamp's own space)
    sep = N(nt, "ShaderNodeSeparateXYZ"); L(nt, tc.outputs["Object"], sep.inputs[0])
    so = N(nt, "ShaderNodeMapRange", interpolation_type="SMOOTHSTEP"); L(nt, sep.outputs["X"], so.inputs["Value"])
    so.inputs["From Min"].default_value = 0.026; so.inputs["From Max"].default_value = 0.052; so.inputs["To Min"].default_value = 0.0; so.inputs["To Max"].default_value = 0.78
    c1 = mix(nt, "MIX", col.outputs["Color"], (0.035, 0.022, 0.016, 1), so.outputs["Result"])
    # the broken face is raw, paler clay (a vertex attribute painted by diya_mesh)
    at = N(nt, "ShaderNodeAttribute", attribute_name="chip")
    c2 = mix(nt, "MIX", c1, (0.50, 0.27, 0.16, 1), fac(at))
    L(nt, c2, b.inputs["Base Color"])
    b.inputs["Roughness"].default_value = 0.86
    b.inputs["Subsurface Weight"].default_value = 0.04; b.inputs["Subsurface Radius"].default_value = (0.004, 0.0015, 0.0008)
    n2 = N(nt, "ShaderNodeTexNoise", noise_dimensions="3D"); L(nt, sh.outputs["Vector"], n2.inputs["Vector"])
    n2.inputs["Scale"].default_value = 520.0; n2.inputs["Detail"].default_value = 2.0
    wv = N(nt, "ShaderNodeTexWave", wave_type="BANDS", bands_direction="Z"); L(nt, tc.outputs["Object"], wv.inputs["Vector"])
    wv.inputs["Scale"].default_value = 260.0; wv.inputs["Distortion"].default_value = 1.5
    h = N(nt, "ShaderNodeMath", operation="MULTIPLY_ADD"); L(nt, fac(wv), h.inputs[0]); h.inputs[1].default_value = 0.35; L(nt, fac(n2), h.inputs[2])
    h2 = N(nt, "ShaderNodeMath", operation="MULTIPLY_ADD"); L(nt, fac(n1), h2.inputs[0]); h2.inputs[1].default_value = 1.2; L(nt, h.outputs[0], h2.inputs[2])
    bump = N(nt, "ShaderNodeBump"); bump.inputs["Strength"].default_value = 0.5; bump.inputs["Distance"].default_value = 0.00045
    L(nt, h2.outputs[0], bump.inputs["Height"]); L(nt, bump.outputs["Normal"], b.inputs["Normal"])
    return m


def simple(name, color, rough=0.5, **inputs):
    m, nt, b = node_mat(name)
    b.inputs["Base Color"].default_value = (*color, 1)
    b.inputs["Roughness"].default_value = rough
    for k, v in inputs.items(): b.inputs[k.replace("_", " ")].default_value = v
    return m


def emit(name, color, strength):
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree
    for n in list(nt.nodes): nt.nodes.remove(n)
    e = N(nt, "ShaderNodeEmission"); e.inputs["Color"].default_value = (*color, 1); e.inputs["Strength"].default_value = strength
    o = N(nt, "ShaderNodeOutputMaterial"); L(nt, e.outputs[0], o.inputs["Surface"])
    return m


# ---------------------------------------------------------------- the lamp
PROFILE = [  # (radius, height) of a diya's wall, outside then inside, in metres
    (0.0, 0.0), (0.011, 0.0), (0.0185, 0.0012), (0.026, 0.0052), (0.0325, 0.0115), (0.0365, 0.0185), (0.038, 0.0245),
    (0.0375, 0.0268), (0.0358, 0.0272), (0.0342, 0.0258),
    (0.0325, 0.0205), (0.0285, 0.0135), (0.022, 0.0082), (0.012, 0.0058), (0.0, 0.0052),
]
RIM = 0.0272
SEG = 112


def lip(r, th, z, seed):
    """The pinched lip a diya's wick rests in (along +x), and the slight unevenness of a hand-made bowl."""
    hf = min(1.0, max(0.0, z / RIM)) ** 1.25
    w = math.exp(-(th / 0.40) ** 2) * hf
    r2 = r * (1 + 0.022 * math.sin(3 * th + seed) + 0.012 * math.sin(5 * th + 2.3 * seed)) + 0.0165 * w * (r / 0.038)
    th2 = th * (1 - 0.36 * w)
    z2 = z - 0.0022 * w + 0.0007 * math.sin(2 * th + 1.7 * seed) * hf
    return r2 * math.cos(th2), r2 * math.sin(th2), z2


def diya_mesh(name, seed, chip_at=None):
    """A lathe-turned bowl. `chip_at` (radians) breaks a jagged bite out of the rim there."""
    rng = random.Random(seed)
    bm = bmesh.new()
    layer = bm.verts.layers.float.new("chip")
    rings = []
    jag = [rng.uniform(-1, 1) for _ in range(SEG)]
    for (r, z) in PROFILE:
        if r == 0.0:
            rings.append([bm.verts.new((0, 0, z))]); continue
        ring = []
        for k in range(SEG):
            th = -math.pi + 2 * math.pi * k / SEG
            x, y, zz = lip(r, th, z, seed)
            c = 0.0
            if chip_at is not None:
                d = (th - chip_at + math.pi) % (2 * math.pi) - math.pi
                half = 0.50
                if abs(d) < half:
                    t = 1 - abs(d) / half
                    floor_z = RIM - (0.0165 * (t ** 0.55)) * (1 + 0.28 * jag[k]) - 0.001
                    if zz > floor_z:
                        zz = floor_z + 0.0006 * jag[(k * 7) % SEG]
                        c = 1.0
            v = bm.verts.new((x, y, zz)); v[layer] = c
            ring.append(v)
        rings.append(ring)
    for a, b in zip(rings, rings[1:]):
        if len(a) == 1 or len(b) == 1:
            one, ring = (a[0], b) if len(a) == 1 else (b[0], a)
            for k in range(SEG):
                f = (one, ring[k], ring[(k + 1) % SEG]) if len(a) == 1 else (ring[k], one, ring[(k + 1) % SEG])
                bm.faces.new(f)
        else:
            for k in range(SEG):
                bm.faces.new((a[k], b[k], b[(k + 1) % SEG], a[(k + 1) % SEG]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    return me


def oil_mesh(name, seed):
    bm = bmesh.new()
    z, r = 0.0196, 0.0318
    c = bm.verts.new((0, 0, z - 0.0004))
    ring = [bm.verts.new(lip(r, -math.pi + 2 * math.pi * k / 64, z, seed)) for k in range(64)]
    for k in range(64): bm.faces.new((c, ring[k], ring[(k + 1) % 64]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    return me


def wick_mesh(name):
    bm = bmesh.new()
    a, b = Vector((0.020, 0, 0.0195)), Vector((0.0492, 0, 0.0292))
    bmesh.ops.create_cone(bm, cap_ends=True, segments=12, radius1=0.0021, radius2=0.0016, depth=(b - a).length)
    rot = (b - a).to_track_quat("Z", "Y").to_matrix().to_4x4()
    bmesh.ops.transform(bm, matrix=rot, verts=bm.verts)
    bmesh.ops.translate(bm, vec=(a + b) / 2, verts=bm.verts)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    return me


WICK_TIP = Vector((0.0496, 0.0, 0.0298))     # in the lamp's own space
FLAME_H = 0.024                              # a small oil flame, metres


def add_lamp(i, x, y, yaw, whole, mats, seed):
    """One lamp on the table. Returns what the film needs to know about it."""
    root = bpy.data.objects.new(f"lamp{i:02d}", None); bpy.context.scene.collection.objects.link(root)
    root.location = (x, y, 0.0); root.rotation_euler = (0, 0, yaw)
    chip_at = None if whole else (seed * 2.399) % (2 * math.pi) - math.pi
    if chip_at is not None and abs(chip_at) < 0.9: chip_at = 0.9 if chip_at >= 0 else -0.9     # never on the lip itself
    bowl = new_obj(f"bowl{i:02d}", diya_mesh(f"bowl{i:02d}", seed, chip_at), mats["clay"], root)
    light = None
    if whole:
        new_obj(f"oil{i:02d}", oil_mesh(f"oil{i:02d}", seed), mats["oil"], root)
        new_obj(f"wick{i:02d}", wick_mesh(f"wick{i:02d}"), mats["wick"], root)
        ld = bpy.data.lights.new(f"flame{i:02d}", "POINT")
        ld.energy = 1.0; ld.color = (1, 1, 1); ld.shadow_soft_size = 0.0045
        light = bpy.data.objects.new(f"flame{i:02d}", ld); bpy.context.scene.collection.objects.link(light)
        light.parent = root; light.location = WICK_TIP + Vector((0.0, 0, FLAME_H * 0.42))
    return {"i": i, "root": root, "bowl": bowl, "light": light, "whole": whole, "x": x, "y": y, "yaw": yaw}


# ---------------------------------------------------------------- the room
def build(lamps_xy, with_paper=False, devices=False):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    cy = sc.cycles
    cy.device = "CPU"; cy.use_adaptive_sampling = True; cy.adaptive_threshold = 0.02 if not PREVIEW else 0.06; cy.adaptive_min_samples = 12
    cy.use_denoising = True
    try: cy.denoiser = "OPENIMAGEDENOISE"; cy.denoising_input_passes = "RGB_ALBEDO_NORMAL"
    except Exception as e: print("denoiser:", e)
    cy.max_bounces = 5; cy.diffuse_bounces = 2; cy.glossy_bounces = 3; cy.transmission_bounces = 2; cy.volume_bounces = 0
    cy.caustics_reflective = False; cy.caustics_refractive = False; cy.sample_clamp_indirect = 6.0
    sc.render.use_persistent_data = True
    sc.render.threads_mode = "FIXED"; sc.render.threads = os.cpu_count() or 2
    sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = W, H, 100
    sc.render.image_settings.file_format = "OPEN_EXR"; sc.render.image_settings.color_depth = "32"
    world = bpy.data.worlds.new("night"); sc.world = world; world.use_nodes = True
    bg = next(n for n in world.node_tree.nodes if n.bl_idname == "ShaderNodeBackground")
    bg.inputs["Color"].default_value = (0, 0, 0, 1); bg.inputs["Strength"].default_value = 0.0

    mats = {
        "wood": wood(), "clay": clay(),
        "oil": simple("oil", (0.035, 0.014, 0.003), 0.035, Coat_Weight=0.6, Coat_Roughness=0.02, Specular_IOR_Level=0.8),
        "wick": simple("wick", (0.5, 0.46, 0.38), 0.95),
        "dark": simple("dark", (0.01, 0.008, 0.007), 0.7),
    }
    # the table
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=(TW, TD, TH), verts=bm.verts); bmesh.ops.translate(bm, vec=(0, 0, -TH / 2), verts=bm.verts)
    bmesh.ops.bevel(bm, geom=bm.edges[:], offset=0.0035, segments=3, affect="EDGES")
    me = bpy.data.meshes.new("table"); bm.to_mesh(me); bm.free()
    table = new_obj("table", me, mats["wood"])
    try: me.set_sharp_from_angle(angle=math.radians(35))
    except Exception: pass
    # the floor far below, so nothing is lit from under the table
    bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=12); bmesh.ops.translate(bm, vec=(0, 4, -0.78), verts=bm.verts)
    me = bpy.data.meshes.new("floor"); bm.to_mesh(me); bm.free(); new_obj("floor", me, mats["dark"], smooth=False)

    lamps = []
    for i, (x, y, yaw, whole) in enumerate(lamps_xy):
        lamps.append(add_lamp(i, x, y, yaw, whole, mats, seed=11 + i * 7))

    amb = {}
    # moonlight from the window side: cool, from behind and to the left, so the wax on the table catches it
    md = bpy.data.lights.new("moon", "AREA"); md.shape = "DISK"; md.size = 1.6; md.energy = 60; md.color = (0.50, 0.66, 1.0)
    moon = bpy.data.objects.new("moon", md); sc.collection.objects.link(moon); moon.location = (-1.9, 2.6, 1.55); look_at(moon, (0.1, 0.0, 0.0)); amb["moon"] = [moon]
    # the room's own lamp: warm and soft, from the front right. Off in the night scenes.
    rd = bpy.data.lights.new("room", "AREA"); rd.shape = "DISK"; rd.size = 2.2; rd.energy = 90; rd.color = (1.0, 0.80, 0.60)
    room = bpy.data.objects.new("room", rd); sc.collection.objects.link(room); room.location = (1.9, -1.6, 2.1); look_at(room, (0.0, 0.0, 0.0)); amb["room"] = [room]
    # far lights, out of focus: rows of other lamps on a ledge across the room
    rng = random.Random(5)
    bok = []
    sph = bpy.data.meshes.new("bk"); bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=16, v_segments=8, radius=1.0); bm.to_mesh(sph); bm.free()
    cols = [(1.0, 0.56, 0.20), (1.0, 0.44, 0.12), (1.0, 0.66, 0.30), (1.0, 0.36, 0.14), (1.0, 0.74, 0.46)]
    emats = [emit(f"bk{k}", c, 1.0) for k, c in enumerate(cols)]
    for k in range(230):
        yy = 3.4 + 11.0 * rng.random() ** 1.5
        x = rng.uniform(-0.62, 0.62) * yy
        z = -0.76 + rng.choice([0.0, 0.0, 0.0, 0.16, 0.16, 0.32, 0.5, 0.9, 1.3, 1.8]) + rng.uniform(0, 0.05)   # on the floor, on steps, on ledges
        ob = bpy.data.objects.new(f"bk{k}", sph.copy()); sc.collection.objects.link(ob)
        mm = emats[rng.randrange(len(emats))].copy(); ob.data.materials.append(mm)
        mm.node_tree.nodes["Emission"].inputs["Strength"].default_value = rng.uniform(5, 26) * (1.6 if rng.random() < 0.15 else 1.0)
        s_ = rng.uniform(0.007, 0.013); ob.scale = (s_, s_, s_)
        ob.location = (x, yy, z)
        bok.append(ob)
    amb["bokeh"] = bok

    extra = {}
    if with_paper:
        extra.update(add_paper(mats))
    if devices:
        extra.update(add_devices(mats, amb))
    return sc, lamps, amb, extra


def sheet_image():
    """The paper test, drawn fresh: small rings to find among rings with a gap. Our own layout, not a published test."""
    S = 4
    w, h = 297 * 4 * S, 210 * 4 * S
    from PIL import ImageDraw
    im = Image.new("RGB", (w, h), (247, 242, 232)); d = ImageDraw.Draw(im)
    rng = random.Random(21)
    pts = []
    cols, rows = 13, 8
    for r in range(rows):
        for c in range(cols):
            x = (c + 0.5 + rng.uniform(-0.3, 0.3)) / cols * (w * 0.88) + w * 0.06
            y = (r + 0.5 + rng.uniform(-0.3, 0.3)) / rows * (h * 0.80) + h * 0.12
            pts.append((x, y, rng.random() < 0.5, rng.uniform(0, 6.28)))
    R, T = 13 * S, 3 * S
    for (x, y, whole, a) in pts:
        d.ellipse((x - R, y - R, x + R, y + R), outline=(52, 40, 32), width=T)
        if not whole:
            gx, gy = x + R * math.cos(a), y + R * math.sin(a)
            d.ellipse((gx - R * 0.5, gy - R * 0.5, gx + R * 0.5, gy + R * 0.5), fill=(247, 242, 232))
    d.line((w * 0.06, h * 0.07, w * 0.42, h * 0.07), fill=(150, 138, 124), width=S * 2)
    im = im.resize((w // S, h // S), Image.LANCZOS)
    return im, [(x / w, y / h, whole) for (x, y, whole, a) in pts]


def add_paper(mats):
    """An A4 sheet and a pencil near the front edge: the clinic's test, brought home."""
    im, pts = sheet_image()
    path = "/tmp/purna-sheet.png"; im.save(path)
    img = bpy.data.images.load(path)
    m, nt, b = node_mat("paper")
    tex = N(nt, "ShaderNodeTexImage"); tex.image = img
    n = N(nt, "ShaderNodeTexNoise"); n.inputs["Scale"].default_value = 900.0
    bump = N(nt, "ShaderNodeBump"); bump.inputs["Strength"].default_value = 0.08; bump.inputs["Distance"].default_value = 0.0002
    L(nt, fac(n), bump.inputs["Height"]); L(nt, bump.outputs["Normal"], b.inputs["Normal"])
    L(nt, tex.outputs["Color"], b.inputs["Base Color"]); b.inputs["Roughness"].default_value = 0.72
    b.inputs["Sheen Weight"].default_value = 0.15
    pw, ph = 0.297, 0.210
    bm = bmesh.new(); uv = bm.loops.layers.uv.new()
    vs = [bm.verts.new((sx * pw / 2, sy * ph / 2, 0.0006)) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    f = bm.faces.new(vs)
    for lp, (u, v) in zip(f.loops, ((0, 0), (1, 0), (1, 1), (0, 1))): lp[uv].uv = (u, v)
    bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=12, use_grid_fill=True)
    for v in bm.verts:   # one corner lifts a little, as paper does
        t = max(0.0, (v.co.x / (pw / 2) + v.co.y / (ph / 2)) - 1.25)
        v.co.z += 0.016 * t * t
    me = bpy.data.meshes.new("paper"); bm.to_mesh(me); bm.free()
    paper = new_obj("paper", me, m)
    paper.location = (-0.02, -0.19, 0.0); paper.rotation_euler = (0, 0, math.radians(-5))
    # a pencil beside it
    pm = simple("pencil", (0.62, 0.30, 0.03), 0.38, Coat_Weight=0.5, Coat_Roughness=0.15)
    wm_ = simple("pencilwood", (0.55, 0.38, 0.22), 0.8)
    gm = simple("graphite", (0.03, 0.03, 0.035), 0.35, Metallic=0.6)
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=6, radius1=0.0036, radius2=0.0036, depth=0.16)
    me = bpy.data.meshes.new("pencil"); bm.to_mesh(me); bm.free(); body = new_obj("pencil", me, pm, smooth=False)
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=6, radius1=0.0036, radius2=0.0009, depth=0.016); bmesh.ops.translate(bm, vec=(0, 0, 0.088), verts=bm.verts)
    me = bpy.data.meshes.new("ptip"); bm.to_mesh(me); bm.free(); tip = new_obj("ptip", me, wm_, body, smooth=False)
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=6, radius1=0.0009, radius2=0.0001, depth=0.004); bmesh.ops.translate(bm, vec=(0, 0, 0.098), verts=bm.verts)
    me = bpy.data.meshes.new("plead"); bm.to_mesh(me); bm.free(); new_obj("plead", me, gm, body, smooth=False)
    body.location = (0.20, -0.21, 0.0036); body.rotation_euler = (math.radians(90), 0, math.radians(22))
    corners = [Vector((sx * pw / 2, sy * ph / 2, 0.0006)) for sx, sy in ((-1, 1), (1, 1), (1, -1), (-1, -1))]  # tl tr br bl of the print, on the sheet
    return {"paper": paper, "paper_corners": corners, "paper_pts": pts}


def add_devices(mats, amb):
    """A phone lying on the table and a laptop behind it, their screens left blank: the film lays the real
    screenshots of Purna Family on them and uses each screen's own light picture for its glow."""
    body = simple("alu", (0.05, 0.05, 0.055), 0.32, Metallic=0.9)
    glass = simple("glass", (0.004, 0.004, 0.005), 0.06, Coat_Weight=1.0, Coat_Roughness=0.03)
    out = {}

    def slab(name, w, d, h, mat, r):
        """A flat box with rounded corners (seen from above), w by d by h."""
        r = min(r, w / 2 - 1e-4, d / 2 - 1e-4)
        pts = []
        for cx, cy, a0 in ((w / 2 - r, d / 2 - r, 0), (-w / 2 + r, d / 2 - r, 90), (-w / 2 + r, -d / 2 + r, 180), (w / 2 - r, -d / 2 + r, 270)):
            for k in range(9):
                a = math.radians(a0 + 90 * k / 8)
                pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
        bm = bmesh.new()
        top = [bm.verts.new((x, y, h / 2)) for x, y in pts]; bot = [bm.verts.new((x, y, -h / 2)) for x, y in pts]
        bm.faces.new(top); bm.faces.new(list(reversed(bot)))
        n = len(pts)
        for k in range(n): bm.faces.new((top[k], bot[k], bot[(k + 1) % n], top[(k + 1) % n]))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
        me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
        ob = new_obj(name, me, mat)
        try: me.set_sharp_from_angle(angle=math.radians(40))
        except Exception: pass
        return ob

    def screen(name, w, h, parent, loc, rot=(0, 0, 0)):
        bm = bmesh.new(); vs = [bm.verts.new((sx * w / 2, sy * h / 2, 0)) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; bm.faces.new(vs)
        me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
        m = emit(name + "_m", (1, 1, 1), 1.0)
        ob = new_obj(name, me, m, parent, smooth=False); ob.location = loc; ob.rotation_euler = rot
        amb[name] = [ob]
        return ob, (w, h)

    # phone: 72 x 150 mm, leaning back on a small wooden rest, turned a little toward the seat
    rest = slab("rest", 0.062, 0.034, 0.05, mats["wood"], 0.004); rest.location = (-0.152, -0.018, 0.025)
    ph = slab("phone", 0.072, 0.150, 0.0082, body, 0.010)
    lean = math.radians(70)
    ph.rotation_euler = (lean, 0, math.radians(10)); ph.location = (-0.15, -0.062, 0.075 * math.sin(lean) + 0.0045)
    g = slab("phone_glass", 0.0705, 0.1485, 0.0006, glass, 0.0095); g.parent = ph; g.location = (0, 0, 0.0043)
    ps, psz = screen("screen_phone", 0.066, 0.143, ph, (0, 0, 0.0048))
    # laptop: 310 x 215 base, the lid open at 105 degrees
    base = slab("lap_base", 0.310, 0.215, 0.012, body, 0.012); base.location = (0.145, 0.07, 0.006); base.rotation_euler = (0, 0, math.radians(-3))
    keys = slab("lap_keys", 0.27, 0.105, 0.0012, mats["dark"], 0.004); keys.parent = base; keys.location = (0, 0.035, 0.0062)
    pad = slab("lap_pad", 0.11, 0.065, 0.0006, simple("pad", (0.035, 0.035, 0.04), 0.25, Metallic=0.9), 0.004); pad.parent = base; pad.location = (0, -0.062, 0.0061)
    hinge = bpy.data.objects.new("hinge", None); bpy.context.scene.collection.objects.link(hinge); hinge.parent = base; hinge.location = (0, 0.1075, 0.012)
    hinge.rotation_euler = (math.radians(-(105 - 90)), 0, 0)
    lid = slab("lap_lid", 0.310, 0.212, 0.006, body, 0.010); lid.parent = hinge; lid.location = (0, 0.003, 0.106); lid.rotation_euler = (math.radians(90), 0, 0)
    lg = slab("lap_glass", 0.302, 0.200, 0.0006, glass, 0.007); lg.parent = hinge; lg.location = (0, -0.0003, 0.107); lg.rotation_euler = (math.radians(90), 0, 0)
    ls, lsz = screen("screen_laptop", 0.292, 0.1825, hinge, (0, -0.0009, 0.110), (math.radians(90), 0, 0))
    out["screens"] = {"phone": (ps, psz), "laptop": (ls, lsz)}
    return out


# ---------------------------------------------------------------- cameras and layouts
def scatter(seed, n_left, n_right, chipped_left, chipped_right, xr, yr, gap=0.118):
    """Lamps set down by hand: a loose scatter with no two too close, the same on every run."""
    rng = random.Random(seed)
    pts = []

    def place(side, whole):
        for _ in range(4000):
            y = rng.uniform(*yr)
            half = xr[0] + (xr[1] - xr[0]) * (y - yr[0]) / (yr[1] - yr[0])     # the table looks narrower near the camera
            x = rng.uniform(0.07, half) * side
            if all((x - px) ** 2 + (y - py) ** 2 > gap * gap for px, py, _, _ in pts):
                yaw = math.radians(-90 + rng.uniform(-70, 70))                # the lip faces the viewer, more or less
                pts.append((x, y, yaw, whole)); return
        raise SystemExit("no room for a lamp")
    order = [(-1, True)] * n_left + [(1, True)] * n_right + [(-1, False)] * chipped_left + [(1, False)] * chipped_right
    rng.shuffle(order)
    for side, whole in order: place(side, whole)
    return pts


def camera(sc, loc, target, lens, fstop, focus):
    cd = bpy.data.cameras.new("cam"); cam = bpy.data.objects.new("cam", cd); sc.collection.objects.link(cam); sc.camera = cam
    cd.lens = lens; cd.sensor_width = 36.0; cd.clip_start = 0.05; cd.clip_end = 60
    cam.location = loc; look_at(cam, target)
    if fstop:
        cd.dof.use_dof = True; cd.dof.aperture_fstop = fstop
        cd.dof.focus_distance = (Vector(focus) - Vector(loc)).length
    return cam


def px(sc, cam, p):
    v = world_to_camera_view(sc, cam, Vector(p))
    return [round(v.x * 1920, 2), round((1 - v.y) * 1080, 2), round(v.z, 4)]     # always in full-size pixels


def coc_px(cam, dist):
    """Blur disc diameter in full-size pixels for something `dist` metres from the lens."""
    cd = cam.data
    if not cd.dof.use_dof: return 0.0
    f, n, s = cd.lens / 1000, cd.dof.aperture_fstop, cd.dof.focus_distance
    return round(abs(f * f / (n * (s - f)) * (dist - s) / dist) / (cd.sensor_width / 1000) * 1920, 2)


# ---------------------------------------------------------------- rendering one light at a time
def render_pass(sc, name, spp):
    sc.cycles.samples = spp
    path = f"/tmp/purna-pass-{name}.exr"
    sc.render.filepath = path
    t = time.time(); bpy.ops.render.render(write_still=True)
    img = bpy.data.images.load(path)
    a = np.empty(W * H * 4, dtype=np.float32); img.pixels.foreach_get(a); bpy.data.images.remove(img)
    a = a.reshape(H, W, 4)[::-1, :, :3].copy()
    print(f"  pass {name}: {time.time() - t:.0f} s, max {a.max():.3f}", flush=True)
    return a


def lum(a): return a[..., 0] * 0.2126 + a[..., 1] * 0.7152 + a[..., 2] * 0.0722


def save_pass(folder, name, a, vmax):
    """Keep a pass in 8 bits without losing the dark end: store the cube root, with a little dither."""
    rng = np.random.default_rng(abs(hash(name)) % (2 ** 31))
    t = np.cbrt(np.clip(a / vmax, 0, 1)) * 255.0 + rng.uniform(-0.5, 0.5, a.shape)
    Image.fromarray(np.clip(np.round(t), 0, 255).astype(np.uint8)).save(folder / f"{name}.png", optimize=True)


def tonemap(x):
    x = np.maximum(x, 0) * 1.0
    y = (x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14)      # the ACES fit, for the look-check picture only
    return np.clip(y, 0, 1) ** (1 / 2.2)


def plate(pid, lamps_xy, cam_args, with_paper=False, devices=False, lamp_groups=None, ambient=("moon", "room", "bokeh")):
    if ONLY and pid not in ONLY: return
    t0 = time.time()
    sc, lamps, amb, extra = build(lamps_xy, with_paper, devices)
    cam = camera(sc, **cam_args)
    bpy.context.view_layer.update()
    folder = OUT / (pid + ("-preview" if PREVIEW else "")); folder.mkdir(parents=True, exist_ok=True)
    whole = [l for l in lamps if l["whole"]]
    groups = lamp_groups or [[k] for k in range(len(whole))]          # which lamps share a picture (default: one each)
    lights = [l["light"] for l in whole]
    amb_objs = [o for v in amb.values() for o in v]

    def only(objs):
        for o in lights + amb_objs: o.hide_render = True
        for o in objs: o.hide_render = False

    kind_of = lambda n: "lamp" if n.startswith("l") and n[1:].isdigit() else ("screen" if n.startswith("screen") else n)
    raw, meta_passes = {}, []
    amb_names = list(ambient) + [k for k in amb if k.startswith("screen")]
    for a_name in amb_names:
        if META_ONLY or (PASSES and a_name not in PASSES): continue
        only(amb[a_name]); raw[a_name] = render_pass(sc, a_name, SPP_AMBIENT)
    for gi, g in enumerate(groups):
        name = f"l{gi:02d}"
        if META_ONLY or (PASSES and name not in PASSES): continue
        only([lights[k] for k in g]); raw[name] = render_pass(sc, name, SPP_LAMP)
    if META_ONLY: meta_passes = [{"name": n, "kind": kind_of(n), "max": VMAX[kind_of(n)]} for n in amb_names + [f"l{gi:02d}" for gi in range(len(groups))]]

    # one common scale per kind of light, so a weight of 1 always means "as designed"
    lamp_names = [n for n in raw if n.startswith("l")]
    if lamp_names:
        s_all = sum(raw[n] for n in lamp_names)
        k_lamp = 1.0 / max(1e-9, np.percentile(lum(s_all), 99.0))
    scales = {}
    for n, a in raw.items():
        kind = kind_of(n)
        if kind == "lamp": k = k_lamp
        elif kind == "moon": k = 0.10 / max(1e-9, np.percentile(lum(a), 99.0))
        elif kind == "room": k = 0.85 / max(1e-9, np.percentile(lum(a), 99.0))
        elif kind == "bokeh": k = 2.4 / max(1e-9, np.percentile(lum(a), 99.9))
        else: k = 2.2 / max(1e-9, np.percentile(lum(a), 99.9))
        raw[n] = a * k; scales[n] = VMAX[kind]
        save_pass(folder, n, raw[n], VMAX[kind])
        meta_passes.append({"name": n, "kind": kind, "max": VMAX[kind]})

    # where things are, in full-size pixels from the top left
    def flame(l):
        m = l["root"].matrix_world
        base, tip = m @ WICK_TIP, m @ (WICK_TIP + Vector((0, 0, FLAME_H)))
        b, t = px(sc, cam, base), px(sc, cam, tip)
        return {"x": b[0], "y": b[1], "h": round(math.hypot(t[0] - b[0], t[1] - b[1]), 2), "dist": b[2], "blur": coc_px(cam, b[2]),
                "side": "L" if l["x"] < 0 else "R", "tx": round(l["x"], 4), "ty": round(l["y"], 4)}
    meta = {
        "id": pid, "w": 1920, "h": 1080, "passes": meta_passes,
        "lamps": [dict(flame(l), **{"pass": next(f"l{gi:02d}" for gi, g in enumerate(groups) if k in g)}) for k, l in enumerate(whole)],
        "chipped": [{"x": px(sc, cam, l["root"].matrix_world @ Vector((0, 0, 0.02)))[0], "y": px(sc, cam, l["root"].matrix_world @ Vector((0, 0, 0.02)))[1],
                     "side": "L" if l["x"] < 0 else "R"} for l in lamps if not l["whole"]],
        "table": [px(sc, cam, p)[:2] for p in ((-TW / 2, TD / 2, 0), (TW / 2, TD / 2, 0), (TW / 2, -TD / 2, 0), (-TW / 2, -TD / 2, 0))],
        "centre": [px(sc, cam, (0, TD / 2, 0))[:2], px(sc, cam, (0, -TD / 2, 0))[:2]],
        "camera": {"lens": cam.data.lens, "fstop": cam.data.dof.aperture_fstop if cam.data.dof.use_dof else None},
    }
    if "paper_corners" in extra:
        meta["paper"] = {"corners": [px(sc, cam, extra["paper"].matrix_world @ c)[:2] for c in extra["paper_corners"]], "marks": [[round(u, 4), round(v, 4), int(w_)] for u, v, w_ in extra["paper_pts"]]}
    if "screens" in extra:
        meta["screens"] = {}
        for k, (ob, (w_, h_)) in extra["screens"].items():
            m = ob.matrix_world
            meta["screens"][k] = {"corners": [px(sc, cam, m @ Vector((sx * w_ / 2, sy * h_ / 2, 0)))[:2] for sx, sy in ((-1, 1), (1, 1), (1, -1), (-1, -1))], "pass": f"screen_{k}"}

    # how far each pixel is (for the slow camera drift): the table is a plane, everything else is far away
    vf = [cam.matrix_world @ v for v in cam.data.view_frame(scene=sc)]       # tr, br, bl, tl at unit depth
    tr, br, bl, tl = [np.array(v) for v in vf]
    u = (np.arange(W) + 0.5) / W; v = (np.arange(H) + 0.5) / H
    P = tl[None, None, :] + (tr - tl)[None, None, :] * u[None, :, None] + (bl - tl)[None, None, :] * v[:, None, None]
    o = np.array(cam.location); d = P - o; d /= np.linalg.norm(d, axis=2, keepdims=True)
    t = np.where(d[..., 2] < -1e-5, -o[2] / np.minimum(d[..., 2], -1e-5), 1e9)
    hit = o + d * t[..., None]
    on = (np.abs(hit[..., 0]) < TW / 2) & (np.abs(hit[..., 1]) < TD / 2)
    dist = np.where(on, t, 9.0)
    inv = np.clip((1 / dist - 1 / 9.0) / (1 / 0.5 - 1 / 9.0), 0, 1)
    Image.fromarray((inv * 255).astype(np.uint8)).save(folder / "depth.png", optimize=True)
    META.mkdir(parents=True, exist_ok=True)
    (META / f"{pid}.json").write_text(json.dumps(meta, indent=1) + "\n")

    # a look-check picture: everything on
    if not PASSES and not META_ONLY:
        mix = sum(raw[n] for n in lamp_names) * np.array([1.0, 0.56, 0.22]) * 1.15 if lamp_names else 0
        mix = mix + raw.get("moon", 0) + raw.get("bokeh", 0) * 0.8
        Image.fromarray((tonemap(mix) * 255).astype(np.uint8)).save(folder / "_check.jpg", quality=90)
        if "room" in raw: Image.fromarray((tonemap(raw["room"] + raw.get("moon", 0)) * 255).astype(np.uint8)).save(folder / "_check_room.jpg", quality=90)
    print(f"plate {pid}: {len(raw)} passes in {(time.time() - t0) / 60:.1f} min", flush=True)


# ---------------------------------------------------------------- the plates
HERO_CAM = dict(loc=(0.0, -1.12, 0.40), target=(0.0, 0.0, 0.0), lens=38, fstop=2.8, focus=(0.0, 0.02, 0.02))
HERO_LAMPS = scatter(seed=4, n_left=6, n_right=6, chipped_left=4, chipped_right=4, xr=(0.33, 0.60), yr=(-0.20, 0.34), gap=0.112)

if __name__ == "__main__":
    # the table as you sit at it: twelve whole lamps and eight chipped ones, six whole on each side
    plate("hero", HERO_LAMPS, HERO_CAM)
    # before the lamps: the paper test and a pencil, a little closer
    plate("paper", [], dict(loc=(0.0, -0.82, 0.46), target=(0.0, -0.17, 0.0), lens=40, fstop=4.0, focus=(0.0, -0.19, 0.0)), with_paper=True, ambient=("moon", "room"))
    # one lamp, close: the flame the film opens and ends on
    plate("macro", [(0.0, 0.0, math.radians(-128), True), (-0.26, 0.24, math.radians(-60), True), (0.22, 0.30, math.radians(-100), True), (0.34, 0.12, math.radians(-80), False)],
          dict(loc=(0.02, -0.40, 0.125), target=(0.02, 0.0, 0.032), lens=70, fstop=4.0, focus=(-0.03, -0.04, 0.04)), lamp_groups=[[0], [1, 2]])
    # a whole lamp beside a chipped one
    plate("pair", [(-0.066, 0.0, math.radians(-120), True), (0.07, 0.005, math.radians(-70), False), (-0.3, 0.3, math.radians(-90), True), (0.33, 0.27, math.radians(-90), True)],
          dict(loc=(0.0, -0.46, 0.16), target=(0.0, 0.0, 0.02), lens=60, fstop=4.5, focus=(0.0, -0.02, 0.02)), lamp_groups=[[0], [1, 2]])
    # the family's phone and the therapist's laptop on the same table, lamps beside them
    plate("desk", [(-0.34, 0.13, math.radians(-40), True), (0.40, -0.10, math.radians(-150), True), (-0.02, 0.36, math.radians(-90), True)],
          dict(loc=(0.0, -0.64, 0.29), target=(0.02, 0.05, 0.087), lens=45, fstop=4.0, focus=(0.14, 0.17, 0.11)), devices=True, lamp_groups=[[0], [1], [2]])
