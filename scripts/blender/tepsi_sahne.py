"""SON BARDAK sahnesi: tepsi, içecekler, lounge ışığı ve gerçek fizikle devrilme.

Çalıştırma (arka planda, eklenti ve kredi gerekmez):
  blender -b -P scripts/blender/tepsi_sahne.py -- <çıktı klasörü> kare|yalpa|katman|devril [genişlik] [örnek] [tepsi.glb] [arkaplan] [garson.glb]

Tepsi Meshy modeli, arka plan Flow görselidir; verilmezse düz tepsi ve ışık
topları çizilir. Camlar bilerek Blender'da: üretilen modellerde cam saydam olmaz.

`kare` dolu tepsinin tek karesi; `yalpa` garsonun dengesini kaybettiği an; `devril` sallanma + devrilme kareleri (png).
`katman` TV ekranının parçaları: boş mekân, garsonun her eğimi, her tepsi yeri
için ayrı bardak (saydam) ve konum listesi. TV bunları gerçek hamlelere göre
birleştirir (paketleme: scripts/blender/tepsi_paketle.sh).
1 birim = 10 cm (katı cisim fiziği gerçek bardak ölçeğinde kararsız).
"""

import json
import math
import os
import random
import sys

import bpy
from mathutils import Matrix, Quaternion, Vector

argv = sys.argv[sys.argv.index("--") + 1 :]
OUT, MODE = argv[0], argv[1]
WIDTH = int(argv[2]) if len(argv) > 2 else 1280
SAMPLES = int(argv[3]) if len(argv) > 3 else 64
TRAY_GLB = argv[4] if len(argv) > 4 else ""
PLATE = argv[5] if len(argv) > 5 else ""
WAITER_GLB = argv[6] if len(argv) > 6 else ""

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
bpy.ops.preferences.addon_enable(module="cycles")
scene.render.engine = "CYCLES"
scene.cycles.samples = SAMPLES
scene.cycles.use_denoising = True
scene.cycles.max_bounces = 10
scene.cycles.transmission_bounces = 10
scene.cycles.caustics_reflective = False
scene.cycles.caustics_refractive = False
scene.cycles.sample_clamp_indirect = 4
scene.render.resolution_x, scene.render.resolution_y = WIDTH, WIDTH * 9 // 16
scene.render.fps = 24
scene.view_settings.view_transform = "AgX"
scene.view_settings.look = "AgX - Medium High Contrast"


def material(name, color, rough=0.3, metal=0.0, trans=0.0, ior=1.45, emit=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    n = next(x for x in m.node_tree.nodes if x.type == "BSDF_PRINCIPLED")
    n.inputs["Base Color"].default_value = (*color, 1)
    n.inputs["Roughness"].default_value = rough
    n.inputs["Metallic"].default_value = metal
    n.inputs["Transmission Weight"].default_value = trans
    n.inputs["IOR"].default_value = ior
    if emit:
        n.inputs["Emission Color"].default_value = (*color, 1)
        n.inputs["Emission Strength"].default_value = emit
    return m


GLASS = material("cam", (0.97, 0.99, 1.0), 0.02, trans=1.0, ior=1.45)
BRASS = material("pirinc", (0.78, 0.47, 0.17), 0.24, metal=1.0)
DARK = material("koyu", (0.012, 0.010, 0.011), 0.35)
CHINA = material("porselen", (0.83, 0.80, 0.74), 0.12)
ICE = material("buz", (0.96, 0.98, 1.0), 0.08, trans=1.0, ior=1.31)
PEEL = material("kabuk", (1.0, 0.30, 0.01), 0.45)
PULP = material("dilim", (1.0, 0.50, 0.06), 0.30, trans=0.25, ior=1.35)
PITH = material("zar", (1.0, 0.86, 0.62), 0.5)
LEAF = material("yaprak", (0.07, 0.30, 0.05), 0.42)
CREMA = material("krema", (0.46, 0.21, 0.07), 0.55)
CHERRY = material("kiraz", (0.40, 0.004, 0.012), 0.10)
# Hafif öz ışıma: loş sahnede içeceğin rengi 3-4 m'den seçilsin.
LIQUIDS = {
    "cay": material("cay", (0.86, 0.16, 0.015), 0.03, trans=0.8, ior=1.33, emit=0.14),
    "portakal": material("portakal", (1.0, 0.36, 0.02), 0.12, trans=0.4, ior=1.33, emit=0.12),
    "nar": material("nar", (0.85, 0.02, 0.06), 0.04, trans=0.7, ior=1.33, emit=0.16),
    "kopuk": material("sampanya", (1.0, 0.68, 0.22), 0.03, trans=0.8, ior=1.33, emit=0.10),
    "nane": material("nane", (0.22, 0.60, 0.16), 0.08, trans=0.75, ior=1.33, emit=0.05),
    "kahve": material("kahve", (0.055, 0.018, 0.006), 0.25),
}


def lathe(name, profile, mat, steps=128):
    """(yarıçap, yükseklik) profilini z ekseninde döndürür."""
    verts, faces = [], []
    for r, z in profile:
        for i in range(steps):
            a = 2 * math.pi * i / steps
            verts.append((max(r, 1e-4) * math.cos(a), max(r, 1e-4) * math.sin(a), z))
    for j in range(len(profile) - 1):
        for i in range(steps):
            k = (i + 1) % steps
            faces.append((j * steps + i, j * steps + k, (j + 1) * steps + k, (j + 1) * steps + i))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    mesh.validate()
    mesh.shade_smooth()
    obj = bpy.data.objects.new(name, mesh)
    obj.data.materials.append(mat)
    scene.collection.objects.link(obj)
    return obj


# Dış duvar profilleri; iç duvar ve sıvı bunlardan türetilir.
SHAPES = {
    "cay": ([(0.0, 0), (0.20, 0), (0.25, 0.05), (0.27, 0.22), (0.20, 0.52), (0.21, 0.72), (0.29, 0.98)], 0.80),
    "uzun": ([(0.0, 0), (0.29, 0), (0.31, 0.06), (0.35, 1.45)], 1.20),
    "kadeh": ([(0.0, 0), (0.34, 0), (0.34, 0.03), (0.06, 0.09), (0.045, 0.80), (0.16, 0.92), (0.40, 1.12), (0.47, 1.34)], 1.26),
    "flut": ([(0.0, 0), (0.28, 0), (0.28, 0.03), (0.05, 0.09), (0.045, 0.62), (0.17, 0.80), (0.23, 1.15), (0.20, 1.78)], 1.52),
    "viski": ([(0.0, 0), (0.36, 0), (0.39, 0.06), (0.40, 0.82)], 0.42),
}
WALL = 0.028


def smooth(profile, n=6):
    """Catmull-Rom: bardak dış hattı köşesiz aksın; düz taban korunur."""
    out = list(profile[:2])
    for i in range(1, len(profile) - 1):
        p0, p1, p2 = profile[i - 1], profile[i], profile[i + 1]
        p3 = profile[min(i + 2, len(profile) - 1)]
        for k in range(1, n + 1):
            t = k / n
            q = [
                0.5 * (2 * p1[c] + (p2[c] - p0[c]) * t + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * t * t
                       + (3 * p1[c] - p0[c] - 3 * p2[c] + p3[c]) * t ** 3)
                for c in (0, 1)
            ]
            lo, hi = sorted((p1[0], p2[0]))
            out.append((min(max(q[0], lo * 0.97), hi * 1.03), min(max(q[1], p1[1]), p2[1])))
    return out


def prop(obj, parent, loc, rot=(0, 0, 0)):
    obj.parent, obj.location, obj.rotation_euler = parent, loc, rot
    return obj


def ice(parent, z, r, count, seed):
    rnd = random.Random(seed)
    for i in range(count):
        bpy.ops.mesh.primitive_cube_add(size=0.21)
        c = bpy.context.object
        c.data.materials.append(ICE)
        b = c.modifiers.new("b", "BEVEL")
        b.width, b.segments = 0.035, 4
        a = 2 * math.pi * i / count + rnd.random()
        prop(c, parent, (r * math.cos(a), r * math.sin(a), z + rnd.uniform(-0.10, 0.07)), [rnd.uniform(-0.6, 0.6) for _ in range(3)])


def citrus(parent, loc, rot):
    """Bardağın ağzına takılı portakal dilimi."""
    peel = prop(lathe("kabuk", [(0.205, -0.022), (0.23, -0.018), (0.235, 0), (0.23, 0.018), (0.205, 0.022)], PEEL, 64), parent, loc, rot)
    prop(lathe("zar", [(0, -0.019), (0.206, -0.019), (0.206, 0.019), (0, 0.019)], PITH, 64), peel, (0, 0, 0))
    for k in range(8):
        a0, a1 = math.pi / 4 * k + 0.05, math.pi / 4 * (k + 1) - 0.05
        rim = [(0.185 * math.cos(a0 + (a1 - a0) * j / 8), 0.185 * math.sin(a0 + (a1 - a0) * j / 8)) for j in range(9)]
        mid = (a0 + a1) / 2
        flat = [(0.022 * math.cos(mid), 0.022 * math.sin(mid))] + rim
        n = len(flat)
        mesh = bpy.data.meshes.new("dilim")
        mesh.from_pydata([(x, y, z) for z in (-0.024, 0.024) for x, y in flat], [],
                         [tuple(range(n))[::-1], tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)])
        o = bpy.data.objects.new("dilim", mesh)
        mesh.materials.append(PULP)
        scene.collection.objects.link(o)
        prop(o, peel, (0, 0, 0))


def mint(parent, z):
    for k in range(6):
        w, h = 0.085, 0.26
        pts = [(0, 0, 0)] + [(w * math.sin(math.pi * t) * side, h * t, 0.05 * math.sin(math.pi * t)) for side in (1, -1) for t in (0.2, 0.4, 0.6, 0.8)] + [(0, h, 0), (0, h / 2, 0.01)]
        mesh = bpy.data.meshes.new("yaprak")
        mesh.from_pydata(pts, [], [(0, 1, 10), (1, 2, 10), (2, 3, 10), (3, 4, 10), (4, 9, 10), (0, 10, 5), (5, 10, 6), (6, 10, 7), (7, 10, 8), (8, 10, 9)])
        mesh.shade_smooth()
        mesh.materials.append(LEAF)
        o = bpy.data.objects.new("yaprak", mesh)
        scene.collection.objects.link(o)
        o.modifiers.new("s", "SUBSURF").render_levels = 2
        prop(o, parent, (0.06, 0.02, z), (0.5 + 0.25 * (k % 3), 0, math.pi / 3 * k))


def radius_at(outer, z):
    for (r0, z0), (r1, z1) in zip(outer, outer[1:]):
        if z0 <= z <= z1 and z1 > z0:
            return r0 + (r1 - r0) * (z - z0) / (z1 - z0)
    return outer[-1][0]


def drink(kind, liquid, x, y):
    outer, fill = SHAPES[kind]
    bowl = next(i for i, (r, z) in enumerate(outer) if z > (0.7 if kind in ("kadeh", "flut") else 0.01))
    floor = outer[bowl][1] + 0.05
    heights = [floor + (outer[-1][1] - floor) * i / 14 for i in range(15)]
    inner = [(max(radius_at(outer, z) - WALL, 0.02), z) for z in heights]
    top_r, top_z = outer[-1]
    rim = [
        (top_r - WALL / 2 + WALL / 2 * math.cos(a), top_z + WALL / 2 * math.sin(a))
        for a in [math.pi * k / 8 for k in range(1, 8)]
    ]
    g = lathe(kind, smooth(outer) + rim + inner[::-1] + [(0.0, floor)], GLASS)
    g.location = (x, y, 0.13)
    wet = [(r - 0.006, z) for r, z in inner if z < fill] + [(radius_at(outer, fill) - WALL - 0.006, fill)]
    juice = lathe(kind + "_sivi", [(0.0, floor + 0.004)] + wet + [(0.0, fill)], LIQUIDS[liquid])
    juice.parent = g
    if kind == "uzun":
        ice(g, fill - 0.06, 0.16, 3, len(scene.objects))
        ice(g, fill - 0.34, 0.14, 2, len(scene.objects))
    if liquid == "portakal":
        citrus(g, (0.30, -0.12, outer[-1][1] + 0.06), (math.radians(90), 0, math.radians(25)))
    if liquid == "nane":
        mint(g, fill + 0.10)
    if kind == "viski":
        ice(g, fill - 0.02, 0.16, 3, 5)
    if kind == "kadeh":
        ball = [(0.085 * math.sin(math.pi * k / 16), -0.085 * math.cos(math.pi * k / 16)) for k in range(17)]
        prop(lathe("kiraz", ball, CHERRY, 48), g, (0.07, -0.05, fill - 0.02))
    if kind == "cay":
        # Çay tabağı, bardakla birlikte hareket eder.
        prop(lathe("tabak", smooth([(0, 0), (0.22, 0), (0.36, 0.035), (0.43, 0.085)]) + [(0.42, 0.095), (0.35, 0.052), (0.22, 0.02), (0, 0.02)], CHINA), g, (0, 0, -0.028))
        g.location.z += 0.03
    return g


def cup(x, y):
    c = lathe("fincan", [(0.0, 0), (0.17, 0), (0.27, 0.16), (0.31, 0.46), (0.285, 0.46), (0.245, 0.17), (0.0, 0.09)], CHINA)
    c.location = (x, y, 0.13)
    coffee = lathe("kahve", [(0.0, 0.37), (0.268, 0.37)], LIQUIDS["kahve"])
    coffee.parent = c
    prop(lathe("krema", [(0.16, 0.372), (0.268, 0.374), (0.269, 0.371)], CREMA), c, (0, 0, 0))
    # Kulp
    bpy.ops.mesh.primitive_torus_add(major_radius=0.105, minor_radius=0.026, major_segments=48, minor_segments=20)
    ear = bpy.context.object
    ear.data.materials.append(CHINA)
    ear.data.shade_smooth()
    prop(ear, c, (0.34, 0, 0.27), (math.radians(90), 0, 0))
    c.rotation_euler.z = math.radians(-28)
    return c


# --- Tepsi ------------------------------------------------------------------
tray = lathe("tepsi", [(0, 0), (2.15, 0), (2.34, 0.05), (2.42, 0.26), (2.36, 0.27), (2.27, 0.12), (2.12, 0.085), (0, 0.085)], BRASS, 96)
mat_top = lathe("kece", [(0, 0.088), (2.02, 0.088), (2.02, 0.10), (0, 0.10)], DARK, 96)
mat_top.parent = tray

if TRAY_GLB:
    # Fizik gövdesi düz tepsi olarak kalır (1 M üçgenle çarpışma hesaplanmaz),
    # görünen Meshy modelidir: yarıçapı 2,45'e ölçeklenir, düz ortası 0,10'a oturur.
    before = set(scene.objects)
    bpy.ops.import_scene.gltf(filepath=TRAY_GLB)
    new = [o for o in scene.objects if o not in before]
    holder = bpy.data.objects.new("meshy_tepsi", None)
    scene.collection.objects.link(holder)
    for o in new:
        if o.parent is None:
            o.parent = holder
    meshes = [o for o in new if o.type == "MESH"]
    bpy.context.view_layer.update()
    pts = [o.matrix_world @ v.co for o in meshes for v in list(o.data.vertices)[::23]]
    cx, cy = [(min(q[c] for q in pts) + max(q[c] for q in pts)) / 2 for c in (0, 1)]
    depth = max(q.y for q in pts) - min(q.y for q in pts)  # kulpsuz yön = çap
    k = 4.9 / depth
    flat = sorted(q.z for q in pts if math.hypot(q.x - cx, q.y - cy) < depth * 0.18)
    holder.scale = (k, k, k)
    holder.location = (-cx * k, -cy * k, 0.10 - flat[int(len(flat) * 0.9)] * k)
    print("TEPSI olcek", round(k, 3), "ust yuzey", round(flat[int(len(flat) * 0.9)], 4))
    holder.parent = tray
    tray.visible_camera = tray.visible_shadow = tray.visible_diffuse = tray.visible_glossy = tray.visible_transmission = False
    mat_top.hide_render = True

# Tepsideki 15 yer, dolma sırasıyla. Ortadan dışa: az bardak da ortada dursun.
SLOTS = [
    (0.0, -0.40), (-0.50, 0.48), (0.50, 0.48), (-0.86, -0.42), (0.86, -0.42), (0.0, 1.32), (0.0, -1.36), (-1.42, 0.42),
    (1.42, 0.42), (-0.92, 1.24), (0.92, 1.24), (-0.92, -1.28), (0.92, -1.28), (-1.68, -0.46), (1.68, -0.46),
]
HEAVY = [("uzun", "portakal"), ("viski", "kopuk"), ("uzun", "nane"), ("kadeh", "nar")]
MAX_TILT = 8  # TV ara eğimlerde iki kareyi harmanlar; adım 1 derece.

drinks = [] if MODE == "katman" else [
    drink("uzun", "portakal", -1.15, 0.95),
    drink("flut", "kopuk", -0.28, 1.35),
    drink("uzun", "nane", 0.52, 1.20),
    drink("kadeh", "nar", 1.16, 0.72),
    drink("cay", "cay", -1.62, -0.10),
    drink("viski", "kopuk", -0.45, 0.22),
    drink("cay", "cay", 0.45, 0.10),
    cup(1.45, -0.50),
    drink("cay", "cay", -0.85, -0.95),
    cup(0.42, -1.15),
]

# --- Mekân: koyu zemin, uzakta sıcak ışık topları ----------------------------
floor = lathe("zemin", [(0, 0), (40, 0)], material("masa", (0.020, 0.012, 0.009), 0.16), 64)
floor.location.z = -3.2
if not PLATE:
    random.seed(7)
    for i in range(120):
        warm = random.random()
        color = (1.0, 0.30 + 0.22 * warm, 0.04 + 0.10 * warm) if i % 6 else (0.95, 0.16, 0.10)
        s = random.uniform(0.05, 0.13)
        ball = lathe("isik", [(s * math.sin(math.pi * k / 10), -s * math.cos(math.pi * k / 10)) for k in range(11)], material("isik", color, emit=random.uniform(3, 9)), 16)
        ball.location = (random.uniform(-17, 17), random.uniform(12, 24), random.uniform(-2.4, 6.5))


def area(name, loc, target, power, size, color):
    data = bpy.data.lights.new(name, "AREA")
    data.energy, data.size, data.color = power, size, color
    o = bpy.data.objects.new(name, data)
    o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    scene.collection.objects.link(o)


area("ana", (-5.5, -3.0, 7.5), (0, 0, 0.5), 620, 2.6, (1.0, 0.80, 0.58))
area("kenar", (5.5, 6.0, 4.2), (0, 0, 0.8), 900, 1.6, (1.0, 0.60, 0.30))
area("arka", (-4.5, 6.5, 2.2), (0, 0, 0.8), 480, 3.0, (0.55, 0.68, 1.0))
# Camın arkasındaki geniş sıcak yüzey: bardak kenarı siyaha düşmesin.
area("perde", (0, 10, 6.5), (0, 0, 0.8), 950, 7.0, (1.0, 0.50, 0.22))
area("on", (2.0, -8.0, 2.0), (0, 0, 0.5), 70, 4.0, (1.0, 0.88, 0.75))
world = bpy.data.worlds.new("w")
scene.world = world
world.use_nodes = True
bg = next(n for n in world.node_tree.nodes if n.type == "BACKGROUND")
bg.inputs[0].default_value = (0.010, 0.008, 0.012, 1)

cam_data = bpy.data.cameras.new("kamera")
cam = bpy.data.objects.new("kamera", cam_data)
scene.collection.objects.link(cam)
scene.camera = cam
cam_data.lens = 58 if MODE == "kare" else 44
cam.location = (0.4, -9.3, 3.9)
cam.rotation_euler = (Vector((0.0, 0, 0.55 if MODE == "kare" else 0.0)) - cam.location).to_track_quat("-Z", "Y").to_euler()
if WAITER_GLB:
    cam_data.lens = 40
    cam.location = (0.5, -17.0, 6.0)
    cam.rotation_euler = (Vector((0, 1.5, 3.35)) - cam.location).to_track_quat("-Z", "Y").to_euler()
for o in scene.objects:
    if o.type == "LIGHT":
        o.visible_camera = False
cam_data.dof.use_dof = True
cam_data.dof.focus_distance = (Vector((0, -0.4, 0.7)) - cam.location).length
# Tepsinin tamamı net, yalnız arka plan flu.
cam_data.dof.aperture_fstop = 1.1

if PLATE:
    # Plaka kameraya bağlı ve ışık saçar: cam ve pirinç gerçekten bu mekânı yansıtır.
    mat = bpy.data.materials.new("plaka")
    mat.use_nodes = True
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    nodes.clear()
    tex, glow, out = nodes.new("ShaderNodeTexImage"), nodes.new("ShaderNodeEmission"), nodes.new("ShaderNodeOutputMaterial")
    tex.image = bpy.data.images.load(PLATE)
    glow.inputs["Strength"].default_value = 1.5
    links.new(tex.outputs["Color"], glow.inputs["Color"])
    links.new(glow.outputs["Emission"], out.inputs["Surface"])
    dist = 26
    w = dist * 36 / cam_data.lens * 1.12
    mesh = bpy.data.meshes.new("plaka")
    mesh.from_pydata([(-w / 2, -w * 9 / 32, 0), (w / 2, -w * 9 / 32, 0), (w / 2, w * 9 / 32, 0), (-w / 2, w * 9 / 32, 0)], [], [(0, 1, 2, 3)])
    uv = mesh.uv_layers.new()
    for c, q in zip(uv.data, [(0, 0), (1, 0), (1, 1), (0, 1)]):
        c.uv = q
    mesh.materials.append(mat)
    plate = bpy.data.objects.new("plaka", mesh)
    scene.collection.objects.link(plate)
    plate.parent, plate.location = cam, (0, 0, -dist)
    # Zemin plakayı kesmesin; devrilmede bardaklar yine ona çarpar.
    floor.visible_camera = False

if WAITER_GLB:
    # Garson (Meshy + iskelet) tepsinin arkasında; bilekleri IK ile kulplara bağlı,
    # tepsi yalpalayınca kolları kendiliğinden izler. 1 m = 10 birim.
    before = set(scene.objects)
    bpy.ops.import_scene.gltf(filepath=WAITER_GLB)
    new = [o for o in scene.objects if o not in before]
    for o in [o for o in new if o.name.startswith("Icosphere")]:
        new.remove(o)
        bpy.data.objects.remove(o)
    rig = next(o for o in new if o.type == "ARMATURE")
    root = rig
    while root.parent:
        root = root.parent
    stand = bpy.data.objects.new("garson", None)
    scene.collection.objects.link(stand)
    root.parent = stand
    stand.scale = (10, 10, 10)
    stand.location = (0, 3.85, 0.1 - 11.2)
    bpy.context.view_layer.update()
    bones, pose, rest = rig.data.bones, rig.pose.bones, rig.matrix_world.copy()
    for side, sx, index in (("Left", 1, "Thumb"), ("Right", -1, "Index")):
        # İskeleti kuran servis sol elde başparmak/işaret adlarını yer değiştirmiş.
        thumb = "Index" if side == "Left" else "Thumb"
        b = lambda n: bones[f"mixamorig:{side}{n}"]
        at = lambda n: rest @ b(n).head_local
        d = (at("HandMiddle1") - at("Hand")).normalized()
        across = at("HandPinky1") - at(f"Hand{index}1")
        across = (across - d * across.dot(d)).normalized()
        palm = across.cross(d) * sx
        rest_frame = Matrix((d, palm, d.cross(palm))).transposed()
        d2 = Vector((-0.75 * sx, -0.65, 0.12)).normalized()
        palm2 = (Vector((0, 0, 1)) - d2 * d2.z).normalized()
        turn = Matrix((d2, palm2, d2.cross(palm2))).transposed() @ rest_frame.inverted()
        grip = bpy.data.objects.new(f"tutus_{side}", None)
        scene.collection.objects.link(grip)
        grip.parent = tray
        grip.location = (3.15 * sx, 0.75, -0.12)
        grip.rotation_mode = "QUATERNION"
        grip.rotation_quaternion = (turn @ (rest @ b("Hand").matrix_local).to_3x3().normalized()).to_quaternion()
        pole = bpy.data.objects.new(f"dirsek_{side}", None)
        scene.collection.objects.link(pole)
        pole.location = (5.5 * sx, 6.0, -4.0)
        ik = pose[f"mixamorig:{side}ForeArm"].constraints.new("IK")
        ik.target, ik.chain_count, ik.pole_target = grip, 2, pole
        # Kutup açısı kemiğin kendi dönüşüne bağlı; dirseği en aşağıda tutan açı seçilir.
        best = None
        for deg in range(-180, 180, 15):
            ik.pole_angle = math.radians(deg)
            bpy.context.view_layer.update()
            elbow = rig.matrix_world @ pose[f"mixamorig:{side}ForeArm"].head
            miss = (elbow - pole.location).length
            if best is None or miss < best[0]:
                best = (miss, deg, tuple(round(v, 2) for v in elbow))
        ik.pole_angle = math.radians(best[1])
        bpy.context.view_layer.update()
        print("KOL", side, best, "bilek", [round(v, 2) for v in rig.matrix_world @ pose[f"mixamorig:{side}Hand"].head], "hedef", [round(v, 2) for v in grip.matrix_world.translation])
        turn_c = pose[f"mixamorig:{side}Hand"].constraints.new("COPY_ROTATION")
        turn_c.target = grip
        curl_world = d.cross(palm)
        for finger in ("Thumb", "Index", "Middle", "Ring", "Pinky"):
            for j in (1, 2, 3):
                pb = pose[f"mixamorig:{side}Hand{finger}{j}"]
                axis = (rest @ pb.bone.matrix_local).to_3x3().normalized().inverted() @ curl_world
                pb.rotation_mode = "QUATERNION"
                pb.rotation_quaternion = Quaternion(axis, math.radians(12 if finger == thumb else 22))
    # Yüze yumuşak ışık: ifade salonun arkasından okunmalı.
    area("yuz", (-3.5, -5.0, 8.5), (0, 3.6, 6.2), 420, 3.0, (1.0, 0.86, 0.70))
    area("tepsi_isik", (1.5, -6.0, 6.5), (0, 0, 0.6), 520, 2.2, (1.0, 0.84, 0.62))
    for name in ("yuz", "tepsi_isik"):
        scene.objects[name].visible_camera = False

scene.render.image_settings.file_format = "PNG"



def lean(tilt, down=0.0, frame=None):
    """Garsonu tepsinin eğimine göre yaslar: gövde ters yöne, baş bardaklara.

    `down`: her omurga kemiğine eklenen öne eğilme (derece)."""
    if not WAITER_GLB:
        return
    k = tilt / 12
    stand.location.x, stand.location.z = 0.3 * k, -11.1 - 0.15 * abs(k)
    if frame:
        stand.keyframe_insert("location", frame=frame)
    for name, side_deg, nod in (("Spine", -3, 2), ("Spine1", -3, 1), ("Spine2", -2, 0), ("Neck", 4, 4), ("Head", 7, 7)):
        pb = pose[f"mixamorig:{name}"]
        m = (rest @ pb.bone.matrix_local).to_3x3().normalized().inverted()
        pb.rotation_mode = "QUATERNION"
        pb.rotation_quaternion = Quaternion(m @ Vector((0, 1, 0)), math.radians(side_deg * k)) @ Quaternion(m @ Vector((1, 0, 0)), math.radians(nod * min(1, abs(k)) + down))
        if frame:
            pb.keyframe_insert("rotation_quaternion", frame=frame)


def grip_miss():
    bpy.context.view_layer.update()
    return [round((rig.matrix_world @ pose[f"mixamorig:{n}Hand"].head - scene.objects[f"tutus_{n}"].matrix_world.translation).length, 2) for n in ("Left", "Right")]


if MODE == "yalpa":
    for d in drinks:
        d.parent = tray
    tray.rotation_euler = (0, math.radians(8), 0)
    lean(8)
    print("KAVRAMA", grip_miss())

if MODE == "katman":
    from bpy_extras.object_utils import world_to_camera_view

    W, H = scene.render.resolution_x, scene.render.resolution_y

    def pixels(points):
        uv = [world_to_camera_view(scene, cam, Vector(q)) for q in points]
        return [(u.x * W, (1 - u.y) * H) for u in uv]

    def shoot(name, box=None):
        """Kareyi (ya da yalnız kutuyu) çizer; kutu tam piksele oturur."""
        if box:
            x0, y0, x1, y1 = box
            rd = scene.render
            rd.use_border = rd.use_crop_to_border = True
            rd.border_min_x, rd.border_max_x = x0 / W, x1 / W
            rd.border_min_y, rd.border_max_y = 1 - y1 / H, 1 - y0 / H
        scene.render.filepath = f"{OUT}/{name}.png"
        bpy.ops.render.render(write_still=True)
        print("KATMAN", name, box, flush=True)

    waiter = [o for o in new if o.type == "MESH"]
    trays = [o for o in holder.children_recursive if o.type == "MESH"]

    for o in waiter + trays:
        o.hide_render = True
    if not os.environ.get("EGIMLER"):
        shoot("mekan")

    # Bundan sonrası saydam: mekân yalnız camda ve pirinçte yansır.
    plate.visible_camera = False
    scene.render.film_transparent = True
    scene.render.image_settings.color_mode = "RGBA"
    for o in waiter + trays:
        o.hide_render = False
    body_box = (int(W * 0.24), 0, int(W * 0.76), H)
    # EGIMLER="-7,-5": yalnız bu garson karelerini çizer (kare ekleme/yenileme).
    only = os.environ.get("EGIMLER")
    for tilt in [int(v) for v in only.split(",")] if only else range(-MAX_TILT, MAX_TILT + 1):
        tray.rotation_euler = (0, math.radians(tilt), 0)
        lean(tilt)
        print("KAVRAMA", tilt, grip_miss())
        shoot(f"garson{tilt:+d}", body_box)
    if only:
        sys.exit(0)

    tray.rotation_euler = (0, 0, 0)
    for o in waiter:
        o.hide_render = True
    # Tepsi kamerada yok ama camın içinden görünür; gölgeyi TV çizer (metalde
    # gölge katmanı siyah leke bırakıyor).
    for o in trays:
        o.visible_camera = False
    px, py = pixels([(0, 0, 0.1)])[0]
    layers = {"width": W, "height": H, "pivot": [round(px), round(py)], "waiter": list(body_box), "slots": []}
    for i, (x, y) in enumerate(SLOTS):
        entry = {}
        for weight in ("light", "heavy"):
            g = (cup(x, y) if i % 3 == 2 else drink("cay", "cay", x, y)) if weight == "light" else drink(*HEAVY[i % 4], x, y)
            parts = [g, *g.children_recursive]
            bpy.context.view_layer.update()
            uv = pixels([o.matrix_world @ Vector(c) for o in parts for c in o.bound_box])
            pad = W // 50
            box = (max(0, int(min(u[0] for u in uv)) - pad), int(min(u[1] for u in uv)) - 4, int(max(u[0] for u in uv)) + pad, int(max(u[1] for u in uv)) + pad // 2)
            shoot(f"bardak-{i}-{weight}", box)
            entry[weight] = list(box)
            for o in parts:
                bpy.data.objects.remove(o)
        layers["slots"].append({"depth": y, "base": [round(v) for v in pixels([(x, y, 0.1)])[0]], **entry})
    with open(f"{OUT}/katman.json", "w", encoding="utf-8") as f:
        json.dump(layers, f)
    sys.exit(0)

if MODE in ("kare", "yalpa"):
    scene.render.filepath = f"{OUT}/{MODE}.png"
    bpy.ops.render.render(write_still=True)
    sys.exit(0)

# --- Devrilme: tepsi anahtar karelerle sallanır, bardaklar gerçek fizikle düşer
END = 60
scene.frame_start, scene.frame_end = 1, END
scene.gravity = (0, 0, -32)
bpy.ops.rigidbody.world_add()
scene.rigidbody_world.point_cache.frame_end = END
scene.rigidbody_world.substeps_per_frame = 20


def body(o, kind, shape, mass, friction):
    bpy.context.view_layer.objects.active = o
    bpy.ops.rigidbody.object_add(type=kind)
    o.rigid_body.collision_shape = shape
    o.rigid_body.mass, o.rigid_body.friction = mass, friction
    o.rigid_body.collision_margin = 0.004
    o.rigid_body.restitution = 0.15


body(tray, "ACTIVE", "MESH", 5, 0.32)
tray.rigid_body.kinematic = True
body(floor, "PASSIVE", "BOX", 1, 0.5)
for d in drinks:
    body(d, "ACTIVE", "CONVEX_HULL", 0.4, 0.32)
# Tepsi ellerde kalır; bardaklar kayıp dökülür, garson dökülenlere bakar.
for frame, tilt_y, tilt_x, drop, down in [(1, 3, 0, 0, 0), (7, -7, 0, 0, 0), (14, 10, -1, 0, 1), (22, 21, -3, 0, 2), (30, 31, -5, 0, 3), (42, 33, -5, 0, 5), (60, 27, -3, 0, 6)]:
    tray.rotation_euler = (math.radians(tilt_x), math.radians(tilt_y), 0)
    tray.location = (0, 0, drop)
    tray.keyframe_insert("rotation_euler", frame=frame)
    tray.keyframe_insert("location", frame=frame)
    lean(min(tilt_y, 20), down, frame)
for f in range(1, END + 1):
    scene.frame_set(f)
    # KARE_ARALIGI: önizlemede seyrek kare.
    if f % int(os.environ.get("KARE_ARALIGI", "1")) == 0:
        scene.render.filepath = f"{OUT}/d{f:03d}.png"
        bpy.ops.render.render(write_still=True)
        print("KARE", f, flush=True)
