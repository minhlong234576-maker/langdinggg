import bpy
import math

scene = bpy.context.scene

# ---------------- cape: open-front arc shell ----------------
old = bpy.data.objects.get("JVSL_Cape")
if old:
    bpy.data.objects.remove(old, do_unlink=True)

N_TH = 32
ths = [math.radians(140 + i * 260 / N_TH) for i in range(N_TH + 1)]
rows = [(0.22, 1.10), (-1.38, 1.32)]   # (z, radius)
verts = []
for z, r in rows:
    for th in ths:
        verts.append((r * math.cos(th), -1.10 + r * math.sin(th), z))
ncol = len(ths)
faces = []
for i in range(N_TH):
    faces.append((i, i + 1, ncol + i + 1, ncol + i))
me = bpy.data.meshes.new("JVSL_Cape")
me.from_pydata(verts, [], faces)
cape = bpy.data.objects.new("JVSL_Cape", me)
cape.data.materials.append(bpy.data.materials["JVSL_Cape"])
bpy.data.collections["JVSL_Slime"].objects.link(cape)
for p in me.polygons:
    p.use_smooth = False

# remove the old floating gold hoop
ct = bpy.data.objects.get("JVSL_CapeTrim")
if ct:
    bpy.data.objects.remove(ct, do_unlink=True)

# ---------------- smile: clean arc mesh ----------------
old = bpy.data.objects.get("JVSL_Smile")
if old:
    bpy.data.objects.remove(old, do_unlink=True)

NS = 24
a0, a1 = math.radians(-165), math.radians(-15)
ro, ri = 0.26, 0.15
pts_o = [(ro * math.cos(a0 + (a1 - a0) * i / NS), 0,
          ro * math.sin(a0 + (a1 - a0) * i / NS)) for i in range(NS + 1)]
pts_i = [(ri * math.cos(a0 + (a1 - a0) * i / NS), 0,
          ri * math.sin(a0 + (a1 - a0) * i / NS)) for i in range(NS + 1)]
verts = pts_o + pts_i
faces = []
for i in range(NS):
    faces.append((i, i + 1, NS + 2 + i, NS + 1 + i))
me = bpy.data.meshes.new("JVSL_Smile")
me.from_pydata(verts, [], faces)
smile = bpy.data.objects.new("JVSL_Smile", me)
smile.location = (0, -0.12, -0.52)
msh = bpy.data.materials.get("JVSL_Mouth")
if msh:
    smile.data.materials.append(msh)
bpy.data.collections["JVSL_Slime"].objects.link(smile)

# ---------------- frame: move seam to bottom center ----------------
arch_inner = []
for ob in bpy.data.objects:
    pass  # noop

# rebuild frame loop with seam at bottom mid
HX, HZ = 3.9, 2.925
Y_FRAME = -0.05


def arch_path():
    pts = []
    xs, z0, z1, zt = 3.293, -2.535, 0.93, 2.535
    for i in range(10):
        pts.append((xs, z0 + (z1 - z0) * i / 9))
    for i in range(1, 15):
        t = i / 14
        x = (1 - t) ** 2 * xs + 2 * (1 - t) * t * xs
        z = (1 - t) ** 2 * z1 + 2 * (1 - t) * t * zt + t ** 2 * zt
        pts.append((x, z))
    for i in range(1, 15):
        t = i / 14
        x = 2 * (1 - t) * t * (-xs) + t ** 2 * (-xs)
        z = (1 - t) ** 2 * zt + 2 * (1 - t) * t * zt + t ** 2 * z1
        pts.append((x, z))
    for i in range(1, 10):
        pts.append((-xs, z1 + (z0 - z1) * i / 9))
    pts.append((-xs, z0))
    pts.append((xs, z0))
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


N_o = 72
inner_n = resample_closed(arch_path(), N_o)
k0 = min(range(N_o), key=lambda k: inner_n[k][0] ** 2 + (inner_n[k][1] + 2.535) ** 2)
inner_n = inner_n[k0:] + inner_n[:k0]

outer = [(-HX, -HZ), (HX, -HZ), (HX, HZ), (-HX, HZ)]
outer_pts = []
for e in range(4):
    a, b = outer[e], outer[(e + 1) % 4]
    per = N_o // 4
    for i in range(per):
        t = i / per
        outer_pts.append((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t))
# rotate outer so index 0 is bottom-mid (index 9 of bottom edge)
outer_pts = outer_pts[9:] + outer_pts[:9]

verts = [(x, Y_FRAME, z) for x, z in outer_pts] + [(x, Y_FRAME, z) for x, z in inner_n]
faces = [(i, (i + 1) % N_o, N_o + (i + 1) % N_o, N_o + i) for i in range(N_o)]
fr = bpy.data.objects.get("JVSL_Frame")
if fr:
    fr.data.clear_geometry()
    fr.data.from_pydata(verts, [], faces)
    fr.data.update()
    fr.modifiers.clear()
    sol = fr.modifiers.new("Solidify", 'SOLIDIFY')
    sol.thickness = 0.3

# ---------------- pedestal a touch brighter ----------------
mp2 = bpy.data.materials.get("JVSL_PedestalLight")
if mp2:
    b = mp2.node_tree.nodes["Principled BSDF"]
    b.inputs["Emission Color"].default_value = (*[c for c in (0.545, 0.361, 0.965)], 1)
    b.inputs["Emission Strength"].default_value = 0.12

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
print("FIX V4 DONE")
