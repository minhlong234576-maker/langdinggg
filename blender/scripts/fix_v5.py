import bpy
import math

scene = bpy.context.scene

# ---------------- cape: curved cloth plane behind body ----------------
old = bpy.data.objects.get("JVSL_Cape")
if old:
    bpy.data.objects.remove(old, do_unlink=True)

NX = 28
xs = [-1.50 + 3.0 * i / NX for i in range(NX + 1)]
z_top, z_bot = 0.06, -1.42
ya = -1.62


def cape_y(x):
    return ya + 0.30 * (1.0 - (x / 1.5) ** 2)


verts = [(x, cape_y(x), z_top) for x in xs] + [(x, cape_y(x), z_bot) for x in xs]
faces = [(i, i + 1, NX + 2 + i, NX + 1 + i) for i in range(NX)]
me = bpy.data.meshes.new("JVSL_Cape")
me.from_pydata(verts, [], faces)
cape = bpy.data.objects.new("JVSL_Cape", me)
cape.data.materials.append(bpy.data.materials["JVSL_Cape"])
bpy.data.collections["JVSL_Slime"].objects.link(cape)

# gold trim along cape bottom edge
ct = bpy.data.objects.get("JVSL_CapeTrim")
if ct:
    bpy.data.objects.remove(ct, do_unlink=True)
cu = bpy.data.curves.new("JVSL_CapeTrimCurve", 'CURVE')
cu.dimensions = '3D'
sp = cu.splines.new('POLY')
sp.points.add(NX)
for i, x in enumerate(xs):
    sp.points[i].co = (x, cape_y(x) + 0.01, z_bot, 1)
cu.bevel_depth = 0.032
cu.bevel_resolution = 3
cto = bpy.data.objects.new("JVSL_CapeTrim", cu)
cto.data.materials.append(bpy.data.materials["JVSL_GoldTrim"])
bpy.data.collections["JVSL_Slime"].objects.link(cto)

# ---------------- halo softer/lower ----------------
h = bpy.data.objects.get("JVSL_HaloRing")
if h:
    h.location = (0, -1.58, -0.55)
    h.scale = (1.42 / 1.75, 1.42 / 1.75, 1.42 / 1.75)
mhalo = bpy.data.materials.get("JVSL_Halo")
if mhalo:
    b = mhalo.node_tree.nodes["Principled BSDF"]
    b.inputs["Emission Strength"].default_value = 0.55
    b.inputs["Emission Color"].default_value = (0.72, 0.55, 0.98, 1)

# ---------------- body: more opaque jelly ----------------
mj = bpy.data.materials.get("JVSL_Jelly")
if mj:
    b = mj.node_tree.nodes["Principled BSDF"]
    b.inputs["Transmission Weight"].default_value = 0.3
    b.inputs["Roughness"].default_value = 0.22

# ---------------- bubbles: smaller, subtler ----------------
mb = bpy.data.materials.get("JVSL_Bubble")
if mb:
    b = mb.node_tree.nodes["Principled BSDF"]
    b.inputs["Alpha"].default_value = 0.22
    b.inputs["Emission Strength"].default_value = 0.3
for o in scene.collection.all_objects:
    if o and o.name.startswith("JVSL_Bubble_"):
        o.scale = (0.75, 0.75, 0.75)

# ---------------- frame: finer resampling ----------------
N_o = 96
HX, HZ = 3.9, 2.925
Y_FRAME = -0.05


def arch_path():
    pts = []
    xs_, z0, z1, zt = 3.293, -2.535, 0.93, 2.535
    for i in range(10):
        pts.append((xs_, z0 + (z1 - z0) * i / 9))
    for i in range(1, 15):
        t = i / 14
        x = (1 - t) ** 2 * xs_ + 2 * (1 - t) * t * xs_
        z = (1 - t) ** 2 * z1 + 2 * (1 - t) * t * zt + t ** 2 * zt
        pts.append((x, z))
    for i in range(1, 15):
        t = i / 14
        x = 2 * (1 - t) * t * (-xs_) + t ** 2 * (-xs_)
        z = (1 - t) ** 2 * zt + 2 * (1 - t) * t * zt + t ** 2 * z1
        pts.append((x, z))
    for i in range(1, 10):
        pts.append((-xs_, z1 + (z0 - z1) * i / 9))
    pts.append((-xs_, z0))
    pts.append((xs_, z0))
    return pts


def resample_closed(pts, n):
    segs = []
    total = 0.0
    for i in range(len(pts)):
        a, b = pts[i], pts[(i + 1) % len(pts)]
        d = math.hypot(b[0] - a[0], b[1] - a[1])
        segs.append(d)
        total += d
    out = []
    step = total / n
    acc = 0.0
    idx = 0
    for k in range(n):
        target = k * step
        while acc + segs[idx] < target:
            acc += segs[idx]
            idx = (idx + 1) % len(pts)
        a, b = pts[idx], pts[(idx + 1) % len(pts)]
        t = (target - acc) / max(segs[idx], 1e-9)
        out.append((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t))
    return out


inner_n = resample_closed(arch_path(), N_o)
k0 = min(range(N_o), key=lambda k: inner_n[k][0] ** 2 + (inner_n[k][1] + 2.535) ** 2)
inner_n = inner_n[k0:] + inner_n[:k0]

outer = [(-HX, -HZ), (HX, -HZ), (HX, HZ), (-HX, HZ)]
outer_pts = []
per = N_o // 4
for e in range(4):
    a, b = outer[e], outer[(e + 1) % 4]
    for i in range(per):
        t = i / per
        outer_pts.append((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t))
outer_pts = outer_pts[per // 2:] + outer_pts[:per // 2]

verts = [(x, Y_FRAME, z) for x, z in outer_pts] + [(x, Y_FRAME, z) for x, z in inner_n]
faces = [(i, (i + 1) % N_o, N_o + (i + 1) % N_o, N_o + i) for i in range(N_o)]
fr = bpy.data.objects.get("JVSL_Frame")
if fr:
    fr.data.clear_geometry()
    fr.data.from_pydata(verts, [], faces)
    fr.data.update()

bpy.ops.wm.save_as_mainfile(filepath=r"E:\new\langdinggg\blender\jellyvale_slime_lightbox.blend")

cam1 = bpy.data.objects["JVSL_Camera_43"]
cam2 = bpy.data.objects["JVSL_Camera_169"]


def render(path, rx, ry, cam):
    scene.render.resolution_x = rx
    scene.render.resolution_y = ry
    scene.camera = cam
    scene.render.filepath = path
    bpy.ops.render.render(write_still=True)


render(r"E:\new\langdinggg\blender\renders\jellyvale_slime_lightbox_4x3.png", 1600, 1200, cam1)
render(r"E:\new\langdinggg\blender\renders\jellyvale_slime_banner_16x9.png", 1920, 1080, cam2)
print("FIX V5 DONE")
