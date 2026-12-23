"""
طفّيها — the home-page hero for vape and argileh users, built procedurally and rendered in layers.

  vape     assets/hero/vape-off.webp, vape-on.webp  (the LED and the coil lit while drawing)
  argileh  assets/hero/argileh-idle.webp, argileh-hot.webp (coals glowing / blazing while drawing)
           assets/hero/argileh-bubbles.webp: a sprite sheet of the water bubbling, cropped to the vase

Where the smoke leaves and where the bubble crop sits are written to js/hero-layout.js, so the page
always matches the renders.

Run (from blender/):
  blender.exe -b --factory-startup -P make_heroes.py -- [test|final] [vape,argileh]
"""
import bpy
import bmesh
import json
import math
import os
import random
import subprocess
import sys
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view

argv = sys.argv
args = argv[argv.index("--") + 1:] if "--" in argv else []
MODE = args[0] if args else "final"
ONLY = args[1].split(",") if len(args) > 1 else ["vape", "argileh"]
NOBUB = "nobub" in args[2:]
BUBONLY = "bubonly" in args[2:]
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
OUT = os.path.join(ROOT, "assets", "hero")
TMP = os.path.join(os.path.dirname(__file__), "_frames")
os.makedirs(OUT, exist_ok=True)
os.makedirs(TMP, exist_ok=True)
LAYOUT_JS = os.path.join(ROOT, "blender", "hero", "hero-layout.js")
TEST = MODE == "test"


# ---------------------------------------------------------------- helpers
def hex_rgb(h, a=1.0):
    h = h.lstrip("#")
    r, g, b = (int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))

    def lin(v):
        return v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4
    return (lin(r), lin(g), lin(b), a)


def setin(node, name, val):
    s = node.inputs.get(name)
    if s is not None:
        s.default_value = val


def new_mat(name):
    m = bpy.data.materials.new(name)
    try:
        m.use_nodes = True
    except Exception:
        pass
    nt = m.node_tree
    b = nt.nodes.get("Principled BSDF")
    return m, nt, b


def node(nt, kind, **inputs):
    n = nt.nodes.new(kind)
    for k, v in inputs.items():
        if k in n.inputs:
            n.inputs[k].default_value = v
    return n


def math_node(nt, op, a=None, b=None):
    n = nt.nodes.new("ShaderNodeMath")
    n.operation = op
    for i, v in enumerate((a, b)):
        if v is None:
            continue
        if isinstance(v, (int, float)):
            n.inputs[i].default_value = v
        else:
            nt.links.new(v, n.inputs[i])
    return n.outputs[0]


def ramp(nt, stops):
    r = nt.nodes.new("ShaderNodeValToRGB")
    el = r.color_ramp.elements
    el[0].position, el[0].color = stops[0]
    el[1].position, el[1].color = stops[-1]
    for p, c in stops[1:-1]:
        e = el.new(p)
        e.color = c
    return r


def noise(nt, vec, scale, detail=4.0, rough=0.5):
    n = nt.nodes.new("ShaderNodeTexNoise")
    n.inputs["Scale"].default_value = scale
    n.inputs["Detail"].default_value = detail
    n.inputs["Roughness"].default_value = rough
    if vec is not None:
        nt.links.new(vec, n.inputs["Vector"])
    return n


def bump(nt, height, strength, distance=0.05):
    b = nt.nodes.new("ShaderNodeBump")
    b.inputs["Strength"].default_value = strength
    b.inputs["Distance"].default_value = distance
    nt.links.new(height, b.inputs["Height"])
    return b.outputs["Normal"]


def coords(nt, kind="Object"):
    return nt.nodes.new("ShaderNodeTexCoord").outputs[kind]


def look_at(obj, target):
    d = Vector(target) - obj.location
    obj.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()


def link(ob):
    bpy.context.scene.collection.objects.link(ob)
    return ob


def smooth(ob, angle=40):
    for p in ob.data.polygons:
        p.use_smooth = True
    try:
        ob.modifiers.new("Smooth", "SMOOTH_BY_ANGLE")
    except Exception:
        pass


def rounded_box(name, size, bevel, segs=8, mat=None, loc=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    ob = bpy.context.active_object
    ob.name = name
    ob.scale = size
    bpy.ops.object.transform_apply(scale=True)
    md = ob.modifiers.new("Bevel", "BEVEL")
    md.width = bevel
    md.segments = segs
    md.limit_method = "NONE"
    bpy.ops.object.shade_smooth()
    if mat:
        ob.data.materials.append(mat)
    return ob


def lathe(name, profile, mat=None, steps=96, closed=False, thickness=0.0):
    """Spin a (radius, z) profile round the Z axis."""
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    vs = [bm.verts.new((r, 0, z)) for r, z in profile]
    for a, b in zip(vs, vs[1:]):
        bm.edges.new((a, b))
    if closed:
        bm.edges.new((vs[-1], vs[0]))
    bm.to_mesh(me)
    bm.free()
    ob = link(bpy.data.objects.new(name, me))
    sc = ob.modifiers.new("Screw", "SCREW")
    sc.steps = steps
    sc.render_steps = steps
    sc.use_merge_vertices = True
    sc.merge_threshold = 1e-4
    sc.use_smooth_shade = True
    sc.use_normal_calculate = True
    if thickness:
        so = ob.modifiers.new("Solid", "SOLIDIFY")
        so.thickness = thickness
        so.offset = 0
        so.use_even_offset = True
    if mat:
        me.materials.append(mat)
    return ob


def cylinder(name, r, z0, z1, mat=None, verts=64, x=0, y=0):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=z1 - z0, location=(x, y, (z0 + z1) / 2))
    ob = bpy.context.active_object
    ob.name = name
    bpy.ops.object.shade_smooth()
    if mat:
        ob.data.materials.append(mat)
    return ob


# ---------------------------------------------------------------- materials
def mat_plastic(name, color, rough=0.25, coat=0.6):
    m, nt, b = new_mat(name)
    setin(b, "Base Color", hex_rgb(color))
    setin(b, "Roughness", rough)
    setin(b, "Coat Weight", coat)
    setin(b, "Coat Roughness", 0.08)
    return m


def mat_metal(name, color, rough=0.22, brushed=0.0, axis="Z"):
    m, nt, b = new_mat(name)
    setin(b, "Base Color", hex_rgb(color))
    setin(b, "Metallic", 1.0)
    setin(b, "Roughness", rough)
    if brushed:
        setin(b, "Anisotropic", brushed)
        co = coords(nt)
        n = noise(nt, co, 1.0, 2.0, 0.5)
        # stretched noise along the brushing direction: fine streaks
        mp = nt.nodes.new("ShaderNodeMapping")
        nt.links.new(co, mp.inputs["Vector"])
        mp.inputs["Scale"].default_value = (600, 600, 6) if axis == "Z" else (6, 600, 600)
        nt.links.new(mp.outputs[0], n.inputs["Vector"])
        r = ramp(nt, [(0.35, (rough * 0.7,) * 3 + (1,)), (0.65, (rough * 1.4,) * 3 + (1,))])
        nt.links.new(n.outputs["Fac"], r.inputs["Fac"])
        nt.links.new(r.outputs["Color"], b.inputs["Roughness"])
    return m


def mat_anodized():
    """The vape's body: anodised aluminium in a red-to-ember gradient with fine brushing."""
    m, nt, b = new_mat("Anodized")
    co = coords(nt, "Generated")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(co, sep.inputs[0])
    col = ramp(nt, [(0.0, hex_rgb("#8A140E")), (0.35, hex_rgb("#C21C14")), (0.72, hex_rgb("#E1261C")),
                    (1.0, hex_rgb("#FF6A2B"))])
    nt.links.new(sep.outputs["X"], col.inputs["Fac"])
    nt.links.new(col.outputs["Color"], b.inputs["Base Color"])
    setin(b, "Metallic", 1.0)
    setin(b, "Roughness", 0.3)
    setin(b, "Anisotropic", 0.55)
    setin(b, "Coat Weight", 0.35)
    setin(b, "Coat Roughness", 0.12)
    mp = nt.nodes.new("ShaderNodeMapping")
    nt.links.new(coords(nt), mp.inputs["Vector"])
    mp.inputs["Scale"].default_value = (5, 500, 500)
    n = noise(nt, mp.outputs[0], 1.0, 3.0, 0.6)
    nt.links.new(bump(nt, n.outputs["Fac"], 0.08, 0.01), b.inputs["Normal"])
    return m


def mat_glass(name, tint="#FFFFFF", rough=0.0, ior=1.5):
    m, nt, b = new_mat(name)
    setin(b, "Base Color", hex_rgb(tint))
    setin(b, "Transmission Weight", 1.0)
    setin(b, "Roughness", rough)
    setin(b, "IOR", ior)
    return m


def mat_water():
    m, nt, b = new_mat("Water")
    setin(b, "Base Color", hex_rgb("#F4FBFF"))
    setin(b, "Transmission Weight", 1.0)
    setin(b, "Roughness", 0.0)
    setin(b, "IOR", 1.333)
    out = nt.nodes.get("Material Output")
    vol = nt.nodes.new("ShaderNodeVolumeAbsorption")
    vol.inputs["Color"].default_value = hex_rgb("#BFE3EC")
    vol.inputs["Density"].default_value = 0.18
    nt.links.new(vol.outputs[0], out.inputs["Volume"])
    return m


def mat_led():
    """Frosted polymer with an LED behind it; LED['on'] drives the glow."""
    m, nt, b = new_mat("Led")
    setin(b, "Base Color", hex_rgb("#F2F2F2"))
    setin(b, "Roughness", 0.45)
    setin(b, "Transmission Weight", 0.6)
    setin(b, "Subsurface Weight", 0.4)
    setin(b, "Emission Color", hex_rgb("#FF5A2A"))
    setin(b, "Emission Strength", 0.0)
    return m


def mat_clay():
    m, nt, b = new_mat("Clay")
    co = coords(nt)
    n = noise(nt, co, 9.0, 6.0, 0.6)
    col = ramp(nt, [(0.3, hex_rgb("#7A3A1E")), (0.7, hex_rgb("#A2532C"))])
    nt.links.new(n.outputs["Fac"], col.inputs["Fac"])
    nt.links.new(col.outputs["Color"], b.inputs["Base Color"])
    setin(b, "Roughness", 0.55)
    setin(b, "Coat Weight", 0.5)
    setin(b, "Coat Roughness", 0.2)
    fine = noise(nt, co, 60.0, 4.0, 0.5)
    nt.links.new(bump(nt, fine.outputs["Fac"], 0.15, 0.02), b.inputs["Normal"])
    return m


def mat_foil():
    m, nt, b = new_mat("Foil")
    setin(b, "Base Color", hex_rgb("#D9DBDE"))
    setin(b, "Metallic", 1.0)
    co = coords(nt)
    n = noise(nt, co, 14.0, 8.0, 0.65)
    r = ramp(nt, [(0.3, (0.12,) * 3 + (1,)), (0.7, (0.42,) * 3 + (1,))])
    nt.links.new(n.outputs["Fac"], r.inputs["Fac"])
    nt.links.new(r.outputs["Color"], b.inputs["Roughness"])
    nt.links.new(bump(nt, n.outputs["Fac"], 0.6, 0.03), b.inputs["Normal"])
    return m


COAL_GLOW = []  # emission strength nodes of the coals, set per render


def mat_coal(seed):
    """Charcoal briquette: grey ash skin, cracks that glow orange."""
    m, nt, b = new_mat(f"Coal{seed}")
    co = coords(nt)
    mp = nt.nodes.new("ShaderNodeMapping")
    nt.links.new(co, mp.inputs["Vector"])
    mp.inputs["Location"].default_value = (seed * 3.1, seed * 1.7, seed * 2.3)
    vor = nt.nodes.new("ShaderNodeTexVoronoi")
    vor.feature = "DISTANCE_TO_EDGE"
    vor.inputs["Scale"].default_value = 3.2
    nt.links.new(mp.outputs[0], vor.inputs["Vector"])
    crack = ramp(nt, [(0.0, (1, 1, 1, 1)), (0.035, (0, 0, 0, 1))])
    nt.links.new(vor.outputs["Distance"], crack.inputs["Fac"])
    n = noise(nt, mp.outputs[0], 5.0, 6.0, 0.7)
    ash = ramp(nt, [(0.45, hex_rgb("#4A4542")), (0.62, hex_rgb("#9A948F")), (0.8, hex_rgb("#D2CDC8"))])
    nt.links.new(n.outputs["Fac"], ash.inputs["Fac"])
    hot = ramp(nt, [(0.0, hex_rgb("#C81000")), (0.55, hex_rgb("#FF3304")), (1.0, hex_rgb("#FF6A12"))])
    n2 = noise(nt, mp.outputs[0], 3.0, 3.0, 0.5)
    nt.links.new(n2.outputs["Fac"], hot.inputs["Fac"])
    # glow mask: the cracks, and a little in the deepest unashed patches
    dark = math_node(nt, "SUBTRACT", 1.0, n.outputs["Fac"])
    patches = ramp(nt, [(0.3, (1, 1, 1, 1)), (0.37, (0, 0, 0, 1))])
    nt.links.new(n.outputs["Fac"], patches.inputs["Fac"])
    mask = math_node(nt, "MAXIMUM", crack.outputs["Color"], patches.outputs["Color"])
    base = nt.nodes.new("ShaderNodeMix")
    base.data_type = "RGBA"
    nt.links.new(mask, base.inputs["Factor"])
    nt.links.new(ash.outputs["Color"], base.inputs[6])
    base.inputs[7].default_value = hex_rgb("#1A0E0A")
    nt.links.new(base.outputs[2], b.inputs["Base Color"])
    nt.links.new(hot.outputs["Color"], b.inputs["Emission Color"])
    strength = math_node(nt, "MULTIPLY", mask, 0.0)
    nt.links.new(strength, b.inputs["Emission Strength"])
    COAL_GLOW.append(strength.node)
    setin(b, "Roughness", 0.95)
    nt.links.new(bump(nt, n.outputs["Fac"], 0.7, 0.05), b.inputs["Normal"])
    return m


def mat_hose():
    """Braided leather-look hose: dark with a fine diagonal weave."""
    m, nt, b = new_mat("Hose")
    co = coords(nt, "UV")
    wave = nt.nodes.new("ShaderNodeTexWave")
    wave.wave_type = "BANDS"
    wave.bands_direction = "DIAGONAL"
    wave.inputs["Scale"].default_value = 140.0
    wave.inputs["Distortion"].default_value = 0.5
    nt.links.new(co, wave.inputs["Vector"])
    col = ramp(nt, [(0.0, hex_rgb("#141213")), (1.0, hex_rgb("#2C2628"))])
    nt.links.new(wave.outputs["Fac"], col.inputs["Fac"])
    nt.links.new(col.outputs["Color"], b.inputs["Base Color"])
    setin(b, "Roughness", 0.5)
    setin(b, "Sheen Weight", 0.4)
    nt.links.new(bump(nt, wave.outputs["Fac"], 0.35, 0.01), b.inputs["Normal"])
    return m


# ---------------------------------------------------------------- scene
def setup_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    try:
        prefs = bpy.context.preferences.addons["cycles"].preferences
        prefs.compute_device_type = "CUDA"
        prefs.get_devices()
        if any(d.type == "CUDA" for d in prefs.devices):
            for d in prefs.devices:
                d.use = d.type == "CUDA"
            sc.cycles.device = "GPU"
    except Exception:
        pass
    print("DEVICE", sc.cycles.device)
    sc.cycles.use_denoising = True
    try:
        sc.cycles.denoiser = "OPENIMAGEDENOISE"
    except Exception:
        pass
    sc.cycles.max_bounces = 16
    sc.cycles.transmission_bounces = 16
    sc.cycles.transparent_max_bounces = 16
    sc.cycles.caustics_reflective = False
    sc.cycles.caustics_refractive = False
    sc.cycles.blur_glossy = 1.0
    sc.render.film_transparent = True
    try:
        sc.cycles.film_transparent_glass = True
        sc.cycles.film_transparent_roughness = 0.05
    except Exception:
        pass
    for vt in ("AgX", "Khronos PBR Neutral", "Standard"):
        try:
            sc.view_settings.view_transform = vt
            break
        except Exception:
            continue
    try:
        sc.view_settings.look = "AgX - Medium High Contrast"
    except Exception:
        pass

    world = bpy.data.worlds.new("World")
    sc.world = world
    try:
        world.use_nodes = True
    except Exception:
        pass
    nt = world.node_tree
    bg = nt.nodes.get("Background") or nt.nodes.new("ShaderNodeBackground")
    out = nt.nodes.get("World Output") or nt.nodes.new("ShaderNodeOutputWorld")
    nt.links.new(bg.outputs[0], out.inputs["Surface"])
    # a soft studio gradient: brighter above, so glass and metal get a horizon to reflect
    grad_tc = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(grad_tc.outputs["Generated"], sep.inputs[0])
    r = nt.nodes.new("ShaderNodeValToRGB")
    r.color_ramp.elements[0].position = 0.45
    r.color_ramp.elements[0].color = hex_rgb("#C8C4C0")
    r.color_ramp.elements[1].position = 0.6
    r.color_ramp.elements[1].color = hex_rgb("#FFFFFF")
    nt.links.new(sep.outputs["Z"], r.inputs["Fac"])
    nt.links.new(r.outputs["Color"], bg.inputs["Color"])
    bg.inputs["Strength"].default_value = 0.5

    cam = link(bpy.data.objects.new("Cam", bpy.data.cameras.new("Cam")))
    sc.camera = cam
    return sc, cam


def add_light(name, loc, target, power, size, color="#FFFFFF", size_y=None):
    ld = bpy.data.lights.new(name, type="AREA")
    ld.energy = power
    ld.color = hex_rgb(color)[:3]
    ld.size = size
    if size_y:
        ld.shape = "RECTANGLE"
        ld.size_y = size_y
    ob = link(bpy.data.objects.new(name, ld))
    ob.location = loc
    look_at(ob, target)
    return ob


def catcher(z, size=60):
    """An invisible floor that only takes the shadow."""
    bpy.ops.mesh.primitive_plane_add(size=size, location=(0, 0, z))
    pl = bpy.context.active_object
    pl.name = "ShadowCatcher"
    pl.is_shadow_catcher = True
    return pl


def render(sc, path, w, h, samples):
    sc.render.resolution_x = w
    sc.render.resolution_y = h
    sc.render.resolution_percentage = 50 if TEST else 100
    sc.cycles.samples = max(16, samples // 6) if TEST else samples
    ext = os.path.splitext(path)[1].lower()
    ims = sc.render.image_settings
    ims.file_format = "WEBP" if ext == ".webp" else "PNG"
    ims.color_mode = "RGBA"
    if ext == ".webp":
        ims.quality = 90
    sc.render.filepath = path
    bpy.ops.render.render(write_still=True)
    print("RENDERED", path)


def project(sc, cam, p):
    """World point → image fraction (x right, y down)."""
    v = world_to_camera_view(sc, cam, Vector(p))
    return [round(v.x, 4), round(1 - v.y, 4)]


LAYOUT = {}
if os.path.exists(LAYOUT_JS):
    try:
        txt = open(LAYOUT_JS, encoding="utf-8").read()
        LAYOUT = json.loads(txt[txt.index("{"):txt.rindex("}") + 1])
    except Exception:
        LAYOUT = {}


def write_layout():
    with open(LAYOUT_JS, "w", encoding="utf-8", newline="\n") as f:
        f.write("// Written by blender/make_heroes.py: where things sit in the hero renders (image fractions,\n"
                "// x from the left, y from the top). Don't edit by hand; render again instead.\n")
        f.write("export const HERO = " + json.dumps(LAYOUT, indent=2) + ";\n")


# ---------------------------------------------------------------- vape
def stadium(a, r, n=18):
    """A stadium (pill) cross-section in the YZ plane: straight part ±a along Y, round ends of radius r."""
    pts = []
    for i in range(n + 1):
        t = -math.pi / 2 + math.pi * i / n
        pts.append((a + r * math.cos(t), r * math.sin(t)))
    for i in range(n + 1):
        t = math.pi / 2 + math.pi * i / n
        pts.append((-a + r * math.cos(t), r * math.sin(t)))
    return pts


def loft(name, rings, mat=None, cap0=True, cap1=True, sub=1):
    """Bridge stadium rings [(x, a, r), ...] along X into one smooth solid."""
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    loops = []
    for x, a, r in rings:
        loops.append([bm.verts.new((x, y, z)) for y, z in stadium(a, r)])
    n = len(loops[0])
    for l0, l1 in zip(loops, loops[1:]):
        for i in range(n):
            j = (i + 1) % n
            bm.faces.new((l0[i], l0[j], l1[j], l1[i]))
    if cap0:
        c = bm.verts.new((rings[0][0], 0, 0))
        for i in range(n):
            bm.faces.new((loops[0][(i + 1) % n], loops[0][i], c))
    if cap1:
        c = bm.verts.new((rings[-1][0], 0, 0))
        for i in range(n):
            bm.faces.new((loops[-1][i], loops[-1][(i + 1) % n], c))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    ob = link(bpy.data.objects.new(name, me))
    for p in me.polygons:
        p.use_smooth = True
    if sub:
        m = ob.modifiers.new("Sub", "SUBSURF")
        m.levels = sub
        m.render_levels = sub + 1
    if mat:
        me.materials.append(mat)
    return ob


def rounded_end(x0, x1, a, r, e, steps=8, start=True, end=True):
    """Rings for a stadium tube from x0 to x1 whose ends are rounded by radius e."""
    rings = []
    if start:
        for i in range(steps + 1):
            t = math.pi / 2 * (1 - i / steps)
            rings.append((x0 + e * (1 - math.cos(t)), a, r - e * math.sin(t) if i < steps else r))
    else:
        rings.append((x0, a, r))
    rings.append(((x0 + x1) / 2, a, r))
    if end:
        for i in range(steps + 1):
            t = math.pi / 2 * i / steps
            rings.append((x1 - e * (1 - math.cos(t)), a, r - e * math.sin(t) if i > 0 else r))
    else:
        rings.append((x1, a, r))
    return rings


def build_vape():
    """A flat disposable with a pill-shaped section: anodised body, a frosted LED foot, a glossy
    mouthpiece that narrows to an oval slot, and a window onto the e-liquid.
    Long axis along +X (mouthpiece on the right); the wide faces look along ±Z."""
    L, A, R = 8.0, 0.62, 0.62          # body length, half-straight, end radius (section 2.48 × 1.24)
    parts = []
    body = loft("VapeBody", rounded_end(-L / 2, L / 2, A, R, 0.22, 6, True, False) +
                [(L / 2 + 0.001, A * 0.985, R * 0.985)], mat_anodized(), cap1=True, sub=2)
    parts.append(body)
    # the seam: a dark gap where the mouthpiece meets the body
    parts.append(loft("Seam", [(L / 2, A * 0.97, R * 0.97), (L / 2 + 0.07, A * 0.97, R * 0.97)],
                      mat_plastic("Seam", "#0A0A0B", 0.5, 0.0), sub=1))
    # mouthpiece: narrows and flattens, rounded at the top
    mx = L / 2 + 0.07
    rings = []
    for i in range(9):
        k = i / 8
        e = k * k
        rings.append((mx + 1.7 * k, A * (0.95 - 0.36 * e), R * (0.95 - 0.5 * e)))
    tipx = mx + 1.7
    for i in range(1, 6):
        t = math.pi / 2 * i / 5
        rings.append((tipx + 0.16 * math.sin(t), A * 0.59, R * 0.45 * math.cos(t) + 0.02 * (1 - math.cos(t))))
    mouth = loft("Mouth", rings, mat_plastic("Mouth", "#0E0E10", 0.1, 1.0), sub=2)
    slot = rounded_box("Slot", (0.6, 0.78, 0.12), 0.055, 6, None, loc=(tipx + 0.2, 0, 0))
    bo = mouth.modifiers.new("Slot", "BOOLEAN")
    bo.operation = "DIFFERENCE"
    bo.object = slot
    slot.hide_render = True
    slot.hide_viewport = True
    parts.append(mouth)
    # LED foot: a frosted ring at the far end, then a dark base with airflow holes
    led_mat = mat_led()
    parts.append(loft("Foot", [(-L / 2 - 0.34, A * 0.99, R * 0.99), (-L / 2 + 0.002, A * 0.99, R * 0.99)],
                      led_mat, cap0=False, cap1=False, sub=1))
    base = loft("Base", rounded_end(-L / 2 - 0.62, -L / 2 - 0.34, A * 0.99, R * 0.99, 0.16, 5, True, False),
                mat_plastic("Base", "#141416", 0.45, 0.3), cap1=True, sub=2)
    parts.append(base)
    # the window onto the liquid: a clear lens set into the front face, amber liquid behind it
    wl, ww = 2.3, 0.5
    # tinted lens over the empty part of the tank, glossy amber liquid in the lower part
    em_, ent, eb = new_mat("TankEmpty")
    setin(eb, "Base Color", hex_rgb("#2B2422"))
    setin(eb, "Roughness", 0.05)
    setin(eb, "Coat Weight", 1.0)
    setin(eb, "Coat Roughness", 0.02)
    win = rounded_box("Window", (wl, 2 * ww, 0.03), 0.014, 6, em_, loc=(1.2, 0, -R - 0.002))
    parts.append(win)
    lm, nt, lb = new_mat("Eliquid")
    co = coords(nt, "Generated")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(co, sep.inputs[0])
    col = ramp(nt, [(0.0, hex_rgb("#B8650F")), (0.5, hex_rgb("#F2A13A")), (1.0, hex_rgb("#FFD27A"))])
    nt.links.new(sep.outputs["Y"], col.inputs["Fac"])
    nt.links.new(col.outputs["Color"], lb.inputs["Base Color"])
    setin(lb, "Roughness", 0.04)
    setin(lb, "Coat Weight", 1.0)
    setin(lb, "Coat Roughness", 0.02)
    setin(lb, "Emission Color", hex_rgb("#FFB24A"))
    setin(lb, "Emission Strength", 0.25)
    liquid = rounded_box("Liquid", (wl * 0.64, 2 * ww * 0.9, 0.03), 0.012, 4, lm, loc=(1.2 - wl * 0.17, 0, -R - 0.006))
    parts.append(liquid)
    rim = rounded_box("WinRim", (wl + 0.12, 2 * ww + 0.12, 0.02), 0.07, 6, mat_metal("WinRim", "#E8E8EA", 0.15),
                      loc=(1.2, 0, -R + 0.002))
    parts.append(rim)
    root = link(bpy.data.objects.new("Vape", None))
    for p in parts:
        p.parent = root
    return root, led_mat, (tipx + 0.16, 0, 0), (-L / 2 - 0.17, 0, 0)


def vape_main():
    sc, cam = setup_scene()
    root, led_mat, mouth, led_at = build_vape()
    # the front face (-Z) turned towards the camera, tilted up to the right like the cigarette
    root.rotation_euler = (math.radians(-74), math.radians(-7), math.radians(-4))
    root.location = (0, 0, 1.2)
    bpy.context.view_layer.update()
    target = (0.2, 0, 1.0)
    add_light("Key", (-8, -9, 12), target, 1300, 7)
    add_light("Fill", (10, -7, 4), target, 420, 7)
    add_light("Rim", (3, 11, 6), target, 1500, 3, color="#FFE2C4", size_y=12)
    add_light("Top", (0, -1, 15), target, 380, 12)
    add_light("Strip", (0, -12, 9), target, 700, 18, size_y=0.7)
    cam.data.lens = 90
    cam.location = (0.2, -34, 9.5)
    look_at(cam, target)
    bpy.context.view_layer.update()

    b = led_mat.node_tree.nodes.get("Principled BSDF")
    W, H = 1600, 800
    setin(b, "Emission Strength", 0.0)
    render(sc, os.path.join(OUT, "vape-off.webp"), W, H, 192)
    setin(b, "Emission Strength", 22.0)
    render(sc, os.path.join(OUT, "vape-on.webp"), W, H, 192)
    mw = root.matrix_world @ Vector(mouth)
    led = root.matrix_world @ Vector(led_at)
    LAYOUT["vape"] = {"w": W, "h": H, "mouth": project(sc, cam, mw), "led": project(sc, cam, led)}
    write_layout()


# ---------------------------------------------------------------- argileh
VASE = [(0.0, 0.0), (1.05, 0.02), (1.7, 0.18), (2.2, 0.6), (2.5, 1.25), (2.58, 1.95), (2.45, 2.7),
        (2.05, 3.45), (1.45, 4.1), (0.95, 4.65), (0.72, 5.15), (0.68, 5.55), (0.74, 5.75)]
WATER_Z = 2.55
STEM_X = 0.0


def radius_at(z):
    for (r0, z0), (r1, z1) in zip(VASE, VASE[1:]):
        if z0 <= z <= z1:
            return r0 + (r1 - r0) * (z - z0) / max(1e-6, z1 - z0)
    return VASE[-1][0]


def build_argileh():
    glass = mat_glass("Glass", "#F6B2A8", 0.0, 1.5)
    vase = lathe("Vase", VASE, glass, 128, thickness=0.07)
    # water: the vase's inside up to the waterline, closed at the axis
    inner = [(0.0, 0.07)] + [(max(0.0, r - 0.075), z) for r, z in VASE[1:] if z < WATER_Z]
    inner.append((radius_at(WATER_Z) - 0.075, WATER_Z))
    inner.append((0.0, WATER_Z))
    water = lathe("Water", inner, mat_water(), 128, closed=False)
    steel = mat_metal("Steel", "#C9CBCE", 0.18, brushed=0.5)
    brass = mat_metal("Brass", "#C99A4A", 0.22)
    dark = mat_metal("DarkSteel", "#3A3C40", 0.3)
    parts = [vase, water]
    # the grommet and base plate on the neck
    parts.append(lathe("Grommet", [(0.0, 5.55), (0.8, 5.55), (0.86, 5.7), (0.8, 5.85), (0.0, 5.85)], dark, 64))
    # stem: a column with turned beads and a brass collar
    stem = [(0.0, 5.85), (0.55, 5.85), (0.6, 6.0), (0.32, 6.25), (0.26, 6.6), (0.42, 6.85), (0.26, 7.1),
            (0.22, 8.3), (0.36, 8.5), (0.22, 8.7), (0.21, 9.55), (0.34, 9.7), (0.24, 9.85), (0.24, 10.45),
            (0.4, 10.55), (0.0, 10.55)]
    parts.append(lathe("Stem", stem, steel, 96))
    parts.append(lathe("Collar", [(0.0, 7.3), (0.34, 7.3), (0.4, 7.45), (0.34, 7.6), (0.0, 7.6)], brass, 64))
    # downstem in the water, visible through the glass
    parts.append(cylinder("Downstem", 0.13, 1.25, 5.6, steel, 32))
    parts.append(cylinder("DiffuserTip", 0.16, 1.15, 1.35, dark, 32))
    # tray
    tray = [(0.25, 9.35), (1.9, 9.35), (2.15, 9.5), (2.2, 9.62), (2.05, 9.58), (1.8, 9.45), (0.25, 9.45)]
    parts.append(lathe("Tray", tray, steel, 128, closed=True))
    # clay bowl, foil and three coals
    bowl = [(0.28, 10.5), (0.45, 10.56), (0.62, 10.75), (0.82, 11.05), (1.05, 11.45), (1.25, 11.82),
            (1.36, 12.0), (1.38, 12.08), (1.26, 12.12), (0.3, 11.95)]
    parts.append(lathe("Bowl", bowl, mat_clay(), 96, closed=True))
    bpy.ops.mesh.primitive_circle_add(vertices=64, radius=1.36, fill_type="NGON", location=(0, 0, 12.1))
    foil = bpy.context.active_object
    foil.name = "Foil"
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.subdivide(number_cuts=18)
    bpy.ops.object.mode_set(mode="OBJECT")
    tex = bpy.data.textures.new("FoilDents", "CLOUDS")
    tex.noise_scale = 0.18
    dm = foil.modifiers.new("Dents", "DISPLACE")
    dm.texture = tex
    dm.strength = 0.06
    foil.data.materials.append(mat_foil())
    smooth(foil)
    parts.append(foil)
    random.seed(7)
    coals = []
    # three coals sitting on the foil, well inside the rim (radius 1.36)
    for i, (x, y, rz) in enumerate([(-0.52, 0.18, 14), (0.5, 0.28, -28), (0.0, -0.5, 41)]):
        c = rounded_box(f"Coal{i}", (0.56, 0.56, 0.5), 0.1, 4, mat_coal(i + 1))
        # the cube's vertices are baked at the world origin: move them round the coal's own centre,
        # so the small tilt below turns it in place instead of swinging it off the bowl
        c.location = (x, y, 12.36)
        c.rotation_euler = (math.radians(random.uniform(-6, 6)), math.radians(random.uniform(-6, 6)), math.radians(rz))
        sub = c.modifiers.new("Sub", "SUBSURF")
        sub.levels = 2
        sub.render_levels = 3
        tex2 = bpy.data.textures.new(f"CoalRough{i}", "VORONOI")
        tex2.noise_scale = 0.25
        d2 = c.modifiers.new("Rough", "DISPLACE")
        d2.texture = tex2
        d2.strength = 0.05
        coals.append(c)
    parts += coals
    # hose port and the hose: out of the stem, down to the floor, round to the front
    parts.append(cylinder("Port", 0.13, 0, 0.7, steel, 32))
    port = parts[-1]
    port.rotation_euler = (0, math.radians(90), math.radians(-25))
    port.location = (0.55 * math.cos(math.radians(-25)), 0.55 * math.sin(math.radians(-25)), 7.95)
    pts = [(0.95, -0.42, 7.95), (2.3, -1.0, 7.6), (3.4, -1.6, 5.8), (3.7, -2.0, 3.0), (3.3, -2.4, 0.9),
           (2.3, -3.2, 0.35), (0.6, -3.9, 0.32), (-1.2, -3.8, 0.5)]
    cu = bpy.data.curves.new("HoseCurve", "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth = 0.2
    cu.bevel_resolution = 6
    cu.resolution_u = 24
    cu.use_fill_caps = True
    sp = cu.splines.new("BEZIER")
    sp.bezier_points.add(len(pts) - 1)
    for bp, p in zip(sp.bezier_points, pts):
        bp.co = p
        bp.handle_left_type = bp.handle_right_type = "AUTO"
    hose = link(bpy.data.objects.new("Hose", cu))
    cu.materials.append(mat_hose())
    try:
        cu.use_uv_as_generated = True
    except Exception:
        pass
    parts.append(hose)
    # mouthpiece handle at the end of the hose, pointing along it
    end, before = Vector(pts[-1]), Vector(pts[-2])
    dirv = (end - before).normalized()
    handle = lathe("Mouthpiece", [(0.0, 0.0), (0.24, 0.0), (0.27, 0.2), (0.2, 0.5), (0.2, 1.5), (0.28, 1.7),
                                  (0.15, 2.3), (0.11, 2.5), (0.0, 2.5)], steel, 64)
    handle.location = end
    handle.rotation_euler = dirv.to_track_quat("Z", "Y").to_euler()
    parts.append(handle)
    tip = end + dirv * 2.5
    return parts, coals, tip


def argileh_main():
    sc, cam = setup_scene()
    parts, coals, mouth_tip = build_argileh()
    target = (0.6, -0.8, 6.0)
    add_light("Key", (-10, -12, 16), target, 2600, 9)
    add_light("Fill", (13, -9, 7), target, 900, 9)
    add_light("Rim", (2, 13, 9), target, 2400, 4, color="#FFE2C4", size_y=16)
    add_light("Back", (-6, 10, 3), (0, 0, 2), 900, 5)
    add_light("Top", (0, -1, 22), target, 500, 14)
    cam.data.lens = 66
    cam.location = (3.2, -36, 12.5)
    look_at(cam, target)
    bpy.context.view_layer.update()

    W, H = 1600, 1280
    if not BUBONLY:
        for n in COAL_GLOW:
            n.inputs[1].default_value = 1.2
        render(sc, os.path.join(OUT, "argileh-idle.webp"), W, H, 384)
        for n in COAL_GLOW:
            n.inputs[1].default_value = 4.0
        render(sc, os.path.join(OUT, "argileh-hot.webp"), W, H, 384)
    for n in COAL_GLOW:
        n.inputs[1].default_value = 1.2

    if NOBUB:
        write_layout()
        return
    # bubbles: a loop of frames cropped to the vase, rising from the diffuser to the waterline
    corners = []
    for z in (0.0, WATER_Z + 0.5):
        for a in range(0, 360, 30):
            r = 2.65
            corners.append(project(sc, cam, (r * math.cos(math.radians(a)), r * math.sin(math.radians(a)), z)))
    x0 = max(0.0, min(c[0] for c in corners) - 0.01)
    x1 = min(1.0, max(c[0] for c in corners) + 0.01)
    y0 = max(0.0, min(c[1] for c in corners) - 0.01)
    y1 = min(1.0, max(c[1] for c in corners) + 0.01)
    r_ = sc.render
    r_.use_border = True
    r_.use_crop_to_border = True
    r_.border_min_x, r_.border_max_x = x0, x1
    r_.border_min_y, r_.border_max_y = 1 - y1, 1 - y0
    bub_mat = mat_glass("Bubble", "#FFFFFF", 0.0, 1.0 / 1.333)
    random.seed(11)
    N = 40
    specs = []
    for i in range(N):
        specs.append({
            "phase": i / N + random.uniform(-0.015, 0.015),
            "r": random.uniform(0.06, 0.16),
            "wob": random.uniform(0.06, 0.2),
            "f": random.uniform(2.0, 4.0),
            "a": random.uniform(0, math.tau),
        })
    bubbles = []
    for i, s in enumerate(specs):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=12, radius=1.0)
        b = bpy.context.active_object
        b.name = f"Bubble{i}"
        bpy.ops.object.shade_smooth()
        b.data.materials.append(bub_mat)
        bubbles.append(b)
    F = 12 if TEST else 24
    z_start, z_end = 1.15, WATER_Z - 0.05
    frames = []
    for f in range(F):
        t = f / F
        for b, s in zip(bubbles, specs):
            k = (t + s["phase"]) % 1.0
            z = z_start + (z_end - z_start) * (k ** 1.25)
            # bubbles grow a little as they rise, wobble side to side, and flatten near the top
            rr = s["r"] * (0.8 + 0.35 * k)
            spread = 0.35 + 1.3 * k
            b.location = (STEM_X + math.cos(s["a"]) * spread * 0.75 + math.sin(t * math.tau * s["f"] + s["a"]) * s["wob"],
                          -abs(math.sin(s["a"])) * spread * 0.55,
                          z)
            b.scale = (rr * 1.08, rr * 1.08, rr * (0.92 - 0.2 * k))
            b.hide_render = k > 0.985
        p = os.path.join(TMP, f"bub_{f:03d}.png")
        render(sc, p, W, H, 192)
        frames.append(p)
    r_.use_border = False
    cols = 6
    rows = math.ceil(F / cols)
    sheet = os.path.join(OUT, "argileh-bubbles.webp")
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-framerate", "1", "-i", os.path.join(TMP, "bub_%03d.png"),
                    "-vf", f"scale=iw*0.75:-1,tile={cols}x{rows}", "-frames:v", "1", "-c:v", "libwebp", "-quality", "72",
                    "-pix_fmt", "yuva420p", sheet], check=True)
    for p in frames:
        os.remove(p)
    LAYOUT["argileh"] = {
        "w": W, "h": H,
        "mouth": project(sc, cam, mouth_tip),
        "bowl": project(sc, cam, (0, 0, 12.8)),
        "bubbles": {"x": round(x0, 4), "y": round(y0, 4), "w": round(x1 - x0, 4), "h": round(y1 - y0, 4),
                    "frames": F, "cols": cols, "rows": rows},
    }
    write_layout()


if "vape" in ONLY:
    vape_main()
if "argileh" in ONLY:
    argileh_main()
print("DONE")
