import bpy
import bmesh
import math

scene = bpy.context.scene
HX, HZ = 3.9, 2.925
Y_FRAME = -0.05

# ---------------- rebuild frame ring with aligned loops ----------------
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


inner = arch_path()
N_o = 72
inner_n = resample_closed(inner, N_o)
# rotate so inner loop starts at its bottom-left point (matches outer BL corner)
lb = (-3.293, -2.535)
k0 = min(range(len(inner_n)), key=lambda k: (inner_n[k][0] - lb[0]) ** 2 + (inner_n[k][1] - lb[1]) ** 2)
inner_n = inner_n[k0:] + inner_n[:k0]

outer = [(-HX, -HZ), (HX, -HZ), (HX, HZ), (-HX, HZ)]
outer_pts = []
for e in range(4):
    a, b = outer[e], outer[(e + 1) % 4]
    per = N_o // 4
    for i in range(per):
        t = i / per
        outer_pts.append((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t))
# rotate outer so index 0 lands exactly on BL corner start (already is)
verts = [(x, Y_FRAME, z) for x, z in outer_pts] + [(x, Y_FRAME, z) for x, z in inner_n]
faces = []
for i in range(N_o):
    faces.append((i, (i + 1) % N_o, N_o + (i + 1) % N_o, N_o + i))

old = bpy.data.objects.get("JVSL_Frame")
if old:
    me = old.data
    me.clear_geometry()
    me.from_pydata(verts, [], faces)
    me.update()
    old.modifiers.clear()
    sol = old.modifiers.new("Solidify", 'SOLIDIFY')
    sol.thickness = 0.3

# ---------------- camera mirror + fixes ----------------
for name in ("JVSL_Camera_43", "JVSL_Camera_169"):
    o = bpy.data.objects.get(name)
    if o:
        o.scale.x = -1.0

# ---------------- halo: lower, behind, softer ----------------
h = bpy.data.objects.get("JVSL_HaloRing")
if h:
    h.location = (0, -1.30, -0.45)
    h.rotation_euler = (math.radians(85), 0, 0)
    h.scale = (1.55 / 1.75, 1.55 / 1.75, 1.55 / 1.75)
if "JVSL_Halo" in bpy.data.materials:
    bpy.data.materials["JVSL_Halo"].node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = 1.5

# ---------------- glow softer & warmer ----------------
g = bpy.data.objects.get("JVSL_Glow")
if g:
    bs = g.data.materials[0].node_tree.nodes["Principled BSDF"]
    bs.inputs["Emission Color"].default_value = (1.0, 0.66, 0.36, 1)
    bs.inputs["Emission Strength"].default_value = 1.1
    bs.inputs["Alpha"].default_value = 0.3

# ---------------- jelly body brighter ----------------
mj = bpy.data.materials.get("JVSL_Jelly")
if mj:
    b = mj.node_tree.nodes["Principled BSDF"]
    b.inputs["Transmission Weight"].default_value = 0.5
    b.inputs["Emission Color"].default_value = (0.25, 0.45, 0.95, 1)
    b.inputs["Emission Strength"].default_value = 0.15

# ---------------- orb slight glow ----------------
mo = bpy.data.materials.get("JVSL_OrbGlass")
if mo:
    b = mo.node_tree.nodes["Principled BSDF"]
    b.inputs["Transmission Weight"].default_value = 0.75
    b.inputs["Emission Color"].default_value = (0.65, 0.55, 1.0, 1)
    b.inputs["Emission Strength"].default_value = 0.25

# ---------------- fill light stronger ----------------
f = bpy.data.objects.get("JVSL_Lamp_Fill")
if f:
    f.data.energy = 140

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
print("FIX V2 DONE")
