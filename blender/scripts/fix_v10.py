import bpy
import math

scene = bpy.context.scene

# ---------- banner camera slightly closer ----------
bpy.data.objects["JVSL_Camera_169"].location = (0, 12.85, 0)

# ---------- frame: extend front wall so nothing escapes beside the box ----------
HX, HZ = 10.0, 10.0
Y_FRAME = -0.05
N_o = 96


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
fr = bpy.data.objects["JVSL_Frame"]
fr.data.clear_geometry()
fr.data.from_pydata(verts, [], faces)
fr.data.update()
for m in fr.modifiers:
    if m.type == 'SOLIDIFY':
        m.thickness = 0.2

# wall colour: deep violet, matte, close to the world background
mf = bpy.data.materials.get("JVSL_FrameWood")
if mf:
    b = mf.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (0.085, 0.048, 0.175, 1)
    b.inputs["Emission Color"].default_value = (0.10, 0.06, 0.20, 1)
    b.inputs["Emission Strength"].default_value = 0.08
    b.inputs["Roughness"].default_value = 0.85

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
print("FIX V10 DONE")
