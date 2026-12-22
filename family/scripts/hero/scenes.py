"""The other pictures on Purna's public pages, path-traced with the same table, lamps and light as the home page's.

    python scenes.py                     # all four, full size
    python scenes.py --only bell         # one of: lamps, bell, search, day
    python scenes.py --quick             # small and noisy: for judging a composition

Each picture is a few lights kept apart (the moon or the day, the hint, the lit lamps); draw.mjs adds them up with the
page's own light mixer, so these stills and the live table look like one place. Run prepare_scenes.py in between.
"""
import json, math, os, sys, time
from pathlib import Path
import hero as H
import bpy, bmesh
import numpy as np
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view

QUICK = "--quick" in sys.argv
ONLY = H.arg("--only")
OUT = Path(os.environ.get("SCENES_OUT", Path(__file__).resolve().parent / "scenes"))
R = math.radians


def lathe(name, profile, seg=96):
    bm = bmesh.new(); rings = []
    for r, z in profile:
        rings.append([bm.verts.new((0, 0, z))] if r == 0 else [bm.verts.new((r * math.cos(2 * math.pi * k / seg), r * math.sin(2 * math.pi * k / seg), z)) for k in range(seg)])
    for a, b in zip(rings, rings[1:]):
        for k in range(seg):
            if len(a) == 1: bm.faces.new((a[0], b[k], b[(k + 1) % seg]))
            elif len(b) == 1: bm.faces.new((a[k], b[0], a[(k + 1) % seg]))
            else: bm.faces.new((a[k], b[k], b[(k + 1) % seg], a[(k + 1) % seg]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); return me


def mug(x, y, turn):
    glaze = H.simple("glaze", (0.62, 0.66, 0.68), 0.22, Coat_Weight=0.5, Coat_Roughness=0.05)
    tea = H.simple("tea", (0.09, 0.028, 0.008), 0.05)
    root = bpy.data.objects.new("mug", None); bpy.context.scene.collection.objects.link(root); root.location = (x, y, 0); root.rotation_euler = (0, 0, turn)
    H.new_obj("mug", lathe("mug", [(0, 0), (0.030, 0), (0.0365, 0.003), (0.0385, 0.012), (0.0395, 0.05), (0.0400, 0.086), (0.0392, 0.0885), (0.0378, 0.087), (0.0368, 0.05), (0.0350, 0.012), (0.026, 0.008), (0, 0.008)]), glaze, root)
    H.new_obj("tea", lathe("tea", [(0, 0.0722), (0.0374, 0.0722)]), tea, root)
    bm = bmesh.new(); rings = []
    for i in range(33):                                              # the handle: a tube along a half loop
        a = -R(78) + R(156) * i / 32; c = Vector((0.0385 + 0.0265 * math.cos(a), 0, 0.047 + 0.0275 * math.sin(a)))
        t = Vector((-math.sin(a), 0, math.cos(a))); u = Vector((0, 1, 0)); v = t.cross(u)
        rings.append([bm.verts.new(c + u * 0.0058 * math.cos(2 * math.pi * k / 20) + v * 0.0042 * math.sin(2 * math.pi * k / 20)) for k in range(20)])
    for a, b in zip(rings, rings[1:]):
        for k in range(20): bm.faces.new((a[k], b[k], b[(k + 1) % 20], a[(k + 1) % 20]))
    me = bpy.data.meshes.new("handle"); bm.to_mesh(me); bm.free(); H.new_obj("handle", me, glaze, root)


def fruit_bowl(x, y):
    """A shallow stoneware bowl of oranges: something plainly real on the same table."""
    stone = H.simple("stone", (0.43, 0.40, 0.36), 0.62)
    m, nt, b = H.node_mat("orange"); b.inputs["Base Color"].default_value = (0.80, 0.235, 0.022, 1); b.inputs["Roughness"].default_value = 0.42
    b.inputs["Subsurface Weight"].default_value = 0.08; b.inputs["Subsurface Radius"].default_value = (0.01, 0.004, 0.001)
    tc = H.N(nt, "ShaderNodeTexCoord"); vo = H.N(nt, "ShaderNodeTexVoronoi"); vo.inputs["Scale"].default_value = 70.0; H.L(nt, tc.outputs["Object"], vo.inputs["Vector"])
    bump = H.N(nt, "ShaderNodeBump"); bump.inputs["Strength"].default_value = 0.35; bump.inputs["Distance"].default_value = 0.0012; H.L(nt, vo.outputs["Distance"], bump.inputs["Height"]); H.L(nt, bump.outputs["Normal"], b.inputs["Normal"])
    root = bpy.data.objects.new("bowl", None); bpy.context.scene.collection.objects.link(root); root.location = (x, y, 0)
    H.new_obj("dish", lathe("dish", [(0, 0), (0.050, 0), (0.056, 0.004), (0.095, 0.020), (0.128, 0.046), (0.138, 0.066), (0.1355, 0.0685), (0.132, 0.066), (0.121, 0.047), (0.09, 0.026), (0.05, 0.011), (0, 0.010)]), stone, root)
    for i, (ox, oy, oz, s) in enumerate([(-0.047, -0.022, 0.055, 0.0385), (0.036, -0.040, 0.055, 0.037), (0.012, 0.046, 0.056, 0.0385), (0.000, -0.002, 0.108, 0.037), (0.075, 0.026, 0.066, 0.035)]):
        bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=48, v_segments=28, radius=s); bmesh.ops.scale(bm, vec=(1, 1, 0.94), verts=bm.verts)
        me = bpy.data.meshes.new("fruit"); bm.to_mesh(me); bm.free(); o = H.new_obj("fruit", me, m, root); o.location = (ox, oy, oz); o.rotation_euler = (i * 1.1, i * 0.7, i * 2.0)


def scene(pid, layout, lit, cam, W, H_, moon_at=None, beam_at=None, beam_to=None, day=None, extras=None, path=None, rings=None, spp=(56, 80)):
    if ONLY and pid not in ONLY: return
    if QUICK: W, H_ = W // 3, H_ // 3
    H.PREVIEW = QUICK
    t0 = time.time(); sc, mats, lamps, moon, beam = H.build(layout, W, H_)
    cameraman = H.camera(sc, **cam)
    if W == H_ or W < H_: cameraman.data.sensor_fit = "VERTICAL" if W < H_ else "HORIZONTAL"
    bars = H.gobo(sc, mats, moon, **moon_at) if moon_at else []
    if beam_at: beam.location = beam_at; H.look_at(beam, beam_to)
    if extras: extras()
    sky = next(n for n in sc.world.node_tree.nodes if n.bl_idname == "ShaderNodeBackground")
    bpy.context.view_layer.update()
    folder = OUT / (pid + ("-quick" if QUICK else "")); folder.mkdir(parents=True, exist_ok=True)
    whole = [l for l in lamps if l["whole"]]; shown = [whole[i] for i in lit]; lights = [l["light"] for l in whole]
    def px(p):
        v = world_to_camera_view(sc, cameraman, Vector(p)); return [round(v.x, 5), round(1 - v.y, 5)]
    def flame(l):
        m = l["root"].matrix_world; b, t = px(m @ H.WICK), px(m @ (H.WICK + Vector((0, 0, H.FLAME_H)))); c = px(m @ Vector((0, 0, 0.012)))
        return {"x": b[0], "y": b[1], "h": round(max(0.004, b[1] - t[1]), 5), "cx": c[0], "cy": c[1], "r": 0.02, "side": "R"}
    meta = {"id": pid, "aspect": round(W / H_, 5), "lamps": [flame(l) for l in shown], "path": [], "rings": []}
    if path:                                                          # the order they were found, drawn on the table between the bowls
        pts = [Vector((whole[i]["x"], whole[i]["y"], 0.0008)) for i in path]
        for a, b in zip(pts, pts[1:]):
            d = (b - a).normalized(); meta["path"].append([px(a + d * 0.046 + (b - a - d * 0.092) * k / 16) for k in range(17)])
    for i in rings or []:
        c = whole[i]; meta["rings"].append([px((c["x"] + 0.060 * math.cos(2 * math.pi * k / 72), c["y"] + 0.060 * math.sin(2 * math.pi * k / 72), 0.0008)) for k in range(73)])
    (folder / "meta.json").write_text(json.dumps(meta) + "\n")
    def only(objs, daylight=False):
        for o in lights + [moon, beam]: o.hide_render = True
        for o in objs: o.hide_render = False
        for b in bars: b.hide_render = moon not in objs
        sky.inputs["Color"].default_value = (0.72, 0.84, 1.0, 1) if daylight else (0, 0, 0, 1); sky.inputs["Strength"].default_value = day["sky"] if daylight else 0.0
    H.CACHE = folder if not QUICK else None
    raw = {}
    if day:
        moon.data.color = (1.0, 0.95, 0.86); moon.data.energy = day["sun"]; moon.data.angle = R(1.2)
        only([moon], True); raw["day"] = H.render_pass(sc, "day", spp[1], W, H_)
    elif moon_at: only([moon]); raw["moon"] = H.render_pass(sc, "moon", spp[1], W, H_)
    if beam_at: only([beam]); raw["beam"] = H.render_pass(sc, "beam", spp[1], W, H_)
    only([l["light"] for l in shown]); raw["lit"] = H.render_pass(sc, "lit", spp[0], W, H_)
    if QUICK:
        gold = np.array([1.0, 0.56, 0.22]); L = H.lum; norm = lambda a, to, q: a * (to / max(1e-9, np.percentile(L(a), q)))
        x = norm(raw["lit"], 1.0, 98.0) * gold
        if "moon" in raw: x = x + norm(raw["moon"], 0.06, 99.5) * np.array([0.5, 0.66, 1.0])
        if "beam" in raw: x = x + norm(raw["beam"], 0.5, 99.0) * gold
        if "day" in raw: x = norm(raw["day"], 0.9, 90) + norm(raw["lit"], 0.35, 99.0) * gold
        H.Image.fromarray((H.tonemap(x) * 255).astype(np.uint8)).save(folder / "_look.jpg", quality=92)
    print(f"{pid}: {(time.time() - t0) / 60:.1f} min", flush=True)


MOON = dict(target=(-0.50, 0.56, 0.44), size=(0.34, 0.56), direction=(0.62, 0.78, -0.50))
if __name__ == "__main__":
    # 1. Whole lamps, one broken on the left and one broken on the right.
    scene("lamps", [(-0.085, -0.020, True, None), (0.200, 0.190, True, None), (-0.165, 0.225, True, None), (0.060, 0.335, True, None), (0.080, 0.030, False, R(-128)), (-0.005, 0.165, False, R(-48))],
          [0, 1, 2, 3], dict(loc=(0.03, -0.45, 0.235), target=(0.020, 0.060, 0.016), lens=47, fstop=5.6, focus=(0.0, 0.0, 0.02)), 1080, 1080, moon_at=MOON)
    # 2. The left end of the table, still dark, and the light coming in from beyond it.
    scene("bell", [(-0.330, 0.050, True, None), (-0.215, 0.235, True, None), (-0.150, -0.030, True, None), (0.205, 0.215, True, None), (0.315, 0.030, True, None), (-0.030, 0.130, False, R(-70))],
          [3, 4], dict(loc=(-0.035, -0.74, 0.385), target=(-0.035, 0.115, 0.075), lens=40, fstop=5.0, focus=(-0.16, 0.08, 0.02)), 1080, 1080, moon_at=MOON,
          beam_at=(-0.62, 0.08, 0.17), beam_to=(0.4, 0.14, 0.02))
    # 3. The search, seen from above: found lamps joined in order, missed ones ringed.
    scene("search", [(0.205, 0.275, True, None), (0.300, 0.110, True, None), (0.150, 0.065, True, None), (0.265, -0.080, True, None), (0.035, 0.215, True, None), (-0.035, -0.060, True, None),
                     (-0.215, 0.235, True, None), (-0.300, 0.055, True, None), (-0.195, -0.085, True, None), (-0.110, 0.105, False, R(-120)), (0.105, -0.120, False, R(-70)), (0.090, 0.360, False, R(-100))],
          [0, 1, 2, 3, 4, 5], dict(loc=(0.0, -0.50, 0.98), target=(0.0, 0.062, 0.0), lens=47, fstop=8.0, focus=(0.0, 0.08, 0.02)), 1080, 1080, moon_at=MOON,
          path=[0, 1, 2, 3, 5, 4], rings=[6, 7, 8])
    # 4. The same lamps by day, on somebody's own table.
    scene("day", [(-0.300, 0.040, True, None), (-0.120, 0.190, True, None), (0.050, -0.010, True, None), (0.200, 0.180, True, None), (-0.455, 0.215, True, None), (0.360, 0.000, True, None), (-0.150, -0.110, False, R(-120)), (0.245, -0.120, False, R(-60))],
          [2, 3, 5], dict(loc=(0.02, -1.05, 0.52), target=(0.02, 0.10, 0.105), lens=36, fstop=4.5, focus=(0.0, 0.05, 0.03)), 1600, 900,
          moon_at=dict(target=(0.10, 0.30, 0.0), size=(0.85, 0.80), direction=(0.60, 0.42, -0.62)), day=dict(sun=6.0, sky=1.1),
          extras=lambda: (mug(-0.505, -0.020, R(205)), fruit_bowl(0.590, 0.285)), spp=(48, 110))
