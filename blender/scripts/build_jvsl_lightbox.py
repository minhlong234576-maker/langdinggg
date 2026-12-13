# JellyVale Slime — ASCII 3D Lightbox recreation (paper-cut diorama)
# Run: blender --background --factory-startup --python build_jvsl_lightbox.py

import bpy
import bmesh
import math
import os
import random

OUT_DIR = r"E:\new\langdinggg\blender\renders"
BLEND_PATH = r"E:\new\langdinggg\blender\jellyvale_slime_lightbox.blend"

FRAME_W, FRAME_H = 7.8, 5.85
HX, HZ = FRAME_W / 2, FRAME_H / 2
Y_SKY, Y_CASTLE, Y_HILLB, Y_HILLF = -2.5, -2.05, -2.02, -1.90
Y_SLIME, Y_FG, Y_FRAME = -1.10, -0.55, -0.05
FACE_Y = -0.15          # face plane (proud of body front surface -0.24)

os.makedirs(OUT_DIR, exist_ok=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene


def col(name):
    c = bpy.data.collections.get(name)
    if c is None:
        c = bpy.data.collections.new(name)
        scene.collection.children.link(c)
    return c


COL_BG = col("JVSL_Background")
COL_SLIME = col("JVSL_Slime")
COL_FG = col("JVSL_Foreground")
COL_FRAME = col("JVSL_Frame")
COL_LIGHT = col("JVSL_Lights")


def link(obj, c):
    for cc in list(obj.users_collection):
        cc.objects.unlink(obj)
    c.objects.link(obj)
    return obj


def mat(name, color, emis=0.0, alpha=1.0, rough=0.5, metal=0.0):
    m = bpy.data.materials.get(name)
    if m:
        return m
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*color, 1.0)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    if emis > 0:
        b.inputs["Emission Color"].default_value = (*color, 1.0)
        b.inputs["Emission Strength"].default_value = emis
    if alpha < 1.0:
        b.inputs["Alpha"].default_value = alpha
        m.blend_method = 'BLEND'
    return m


def prim(name, kind, loc, scale=(1, 1, 1), rot=(0, 0, 0), c=COL_BG, m=None, **kw):
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    if kind == "cube":
        bmesh.ops.create_cube(bm, size=1)
    elif kind == "uvsphere":
        bmesh.ops.create_uvsphere(bm, u_segments=kw.get("u", 24), v_segments=kw.get("v", 16),
                                  radius=kw.get("r", 1))
    elif kind == "circle":
        bmesh.ops.create_circle(bm, cap_ends=kw.get("cap", True), radius=kw.get("r", 1),
                                segments=kw.get("seg", 48))
    elif kind == "cone":
        bmesh.ops.create_cone(bm, cap_ends=True, segments=kw.get("seg", 4),
                              radius1=kw.get("r1", 1), radius2=kw.get("r2", 0),
                              depth=kw.get("d", 1))
    elif kind == "cyl":
        bmesh.ops.create_cone(bm, cap_ends=True, segments=kw.get("seg", 24),
                              radius1=kw.get("r", 1), radius2=kw.get("r", 1),
                              depth=kw.get("d", 1))
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    o.location = loc
    o.scale = scale
    o.rotation_euler = rot
    if m:
        o.data.materials.append(m)
    link(o, c)
    return o


def torus(name, R, r, loc, rot=(0, 0, 0), c=COL_SLIME, m=None, segs=48, angle=2 * math.pi):
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    verts = []
    for i in range(16):
        a = i / 16 * 2 * math.pi
        verts.append(bm.verts.new((R + r * math.cos(a), 0, r * math.sin(a))))
    for i in range(16):
        bm.edges.new((verts[i], verts[(i + 1) % 16]))
    bmesh.ops.spin(bm, geom=list(bm.verts) + list(bm.edges),
                   cent=(0, 0, 0), axis=(0, 1, 0), angle=angle, steps=segs)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    o.location = loc
    o.rotation_euler = rot
    if m:
        o.data.materials.append(m)
    link(o, c)
    return o


# ================================================================ BACKGROUND
mesh = bpy.data.meshes.new("JVSL_Sky_mesh")
sky = bpy.data.objects.new("JVSL_Sky", mesh)
mesh.from_pydata([(-5, 0, -3.5), (5, 0, -3.5), (5, 0, 3.5), (-5, 0, 3.5)], [], [(0, 1, 2, 3)])
sky.location = (0, Y_SKY, 0)
link(sky, COL_BG)

msky = bpy.data.materials.new("JVSL_SkyGrad")
msky.use_nodes = True
nt = msky.node_tree
for n in list(nt.nodes):
    if n.type != 'OUTPUT_MATERIAL':
        nt.nodes.remove(n)
em = nt.nodes.new("ShaderNodeEmission")
texco = nt.nodes.new("ShaderNodeTexCoord")
sep = nt.nodes.new("ShaderNodeSeparateXYZ")
ramp = nt.nodes.new("ShaderNodeValToRGB")
nt.links.new(texco.outputs["Generated"], sep.inputs[0])
nt.links.new(sep.outputs["Y"], ramp.inputs[0])
ramp.color_ramp.elements[0].position = 0.0
ramp.color_ramp.elements[0].color = (0.231, 0.114, 0.478, 1)
for pos, c_ in [(0.12, (0.965, 0.788, 0.478)), (0.32, (0.494, 0.341, 0.761)),
                (0.62, (0.243, 0.133, 0.471)), (1.0, (0.109, 0.063, 0.239))]:
    e = ramp.color_ramp.elements.new(pos)
    e.color = (*c_, 1)
nt.links.new(ramp.outputs["Color"], em.inputs[0])
em.inputs[1].default_value = 1.5
nt.links.new(em.outputs[0], nt.nodes["Material Output"].inputs[0])
sky.data.materials.append(msky)

ROT_FACE = (math.pi / 2, 0, 0)   # circle in XY -> rotate to face camera

glow = prim("JVSL_Glow", "circle", (0, -2.3, -0.3), rot=ROT_FACE, r=3.1,
            m=mat("JVSL_GlowWarm", (1.0, 0.86, 0.55), emis=2.2))
gm = glow.data.materials[0]
gm.blend_method = 'BLEND'
gm.node_tree.nodes["Principled BSDF"].inputs["Alpha"].default_value = 0.5

prim("JVSL_Moon", "circle", (1.47, -2.28, 1.66), rot=ROT_FACE, r=0.37,
     m=mat("JVSL_MoonGold", (0.992, 0.902, 0.541), emis=3.2))
prim("JVSL_MoonCut", "circle", (1.68, -2.26, 1.79), rot=ROT_FACE, r=0.33,
     m=mat("JVSL_MoonCut", (0.192, 0.102, 0.38)))

random.seed(7)
mstar = mat("JVSL_Star", (1.0, 0.953, 0.769), emis=4.0)
for i in range(34):
    x = -3.5 + random.random() * 7.0
    z = 0.35 + random.random() * 1.95
    if abs(x - 1.47) < 0.75 and abs(z - 1.66) < 0.7:
        continue
    prim(f"JVSL_Star_{i:02d}", "uvsphere", (x, -2.27 + random.random() * 0.05, z),
         r=0.012 + (i % 3) * 0.011, u=8, v=6, m=mstar)

msil = mat("JVSL_Silhouette", (0.247, 0.137, 0.463), rough=0.9)
mwin = mat("JVSL_WindowGold", (0.992, 0.878, 0.278), emis=3.0)
Yc = Y_CASTLE
prim("JVSL_CastleL_T1", "cube", (-2.27, Yc, -0.85), (0.57, 0.25, 1.63), m=msil)
prim("JVSL_CastleL_T2", "cube", (-1.66, Yc, -0.61), (0.44, 0.25, 2.11), m=msil)
prim("JVSL_CastleL_R1", "cone", (-2.27, Yc, 0.28), r1=0.46, d=0.68, rot=(0, 0, math.pi / 4), m=msil)
prim("JVSL_CastleL_R2", "cone", (-1.66, Yc, 0.72), r1=0.36, d=0.60, rot=(0, 0, math.pi / 4), m=msil)
prim("JVSL_CastleL_W1", "cube", (-1.66, Yc - 0.15, -0.35), (0.11, 0.02, 0.2), m=mwin)
prim("JVSL_CastleL_W2", "cube", (-2.27, Yc - 0.15, -0.90), (0.11, 0.02, 0.2), m=mwin)
prim("JVSL_CastleR_T1", "cube", (1.74, Yc, -0.78), (0.48, 0.25, 1.74), m=msil)
prim("JVSL_CastleR_T2", "cube", (2.36, Yc, -0.95), (0.53, 0.25, 1.41), m=msil)
prim("JVSL_CastleR_R1", "cone", (1.74, Yc, 0.45), r1=0.40, d=0.64, rot=(0, 0, math.pi / 4), m=msil)
prim("JVSL_CastleR_W1", "cube", (1.74, Yc - 0.15, -0.55), (0.11, 0.02, 0.2), m=mwin)


def hill(name, y, base_z, amp, wave_len, color):
    me = bpy.data.meshes.new(name)
    N = 64
    x0, x1 = -5.0, 5.0
    top, bot = [], []
    for i in range(N + 1):
        x = x0 + (x1 - x0) * i / N
        z = (base_z + amp * math.sin(x / wave_len * 2 * math.pi)
             + amp * 0.5 * math.sin(x / (wave_len * 0.37) * 2 * math.pi + 1.3))
        top.append((x, 0, z))
        bot.append((x, 0, -3.6))
    faces = [(i, i + 1, N + 2 + i + 1, N + 1 + i) for i in range(N)]
    me.from_pydata(top + bot, [], faces)
    o = bpy.data.objects.new(name, me)
    o.location = (0, y, 0)
    o.data.materials.append(mat("JVSL_" + name, color, rough=0.9))
    link(o, COL_BG)


hill("HillBack", Y_HILLB, -0.75, 0.20, 1.9, (0.227, 0.125, 0.44))
hill("HillFront", Y_HILLF, -0.95, 0.28, 2.6, (0.298, 0.157, 0.537))

# ================================================================ SLIME
mjelly = bpy.data.materials.new("JVSL_Jelly")
mjelly.use_nodes = True
jb = mjelly.node_tree.nodes["Principled BSDF"]
jb.inputs["Base Color"].default_value = (0.231, 0.514, 0.965, 1)
jb.inputs["Roughness"].default_value = 0.12
try:
    jb.inputs["Transmission Weight"].default_value = 0.85
    jb.inputs["IOR"].default_value = 1.33
except Exception:
    pass
try:
    mjelly.surface_render_method = 'RAYTRACED'
except Exception:
    pass

mped1 = mat("JVSL_PedestalDark", (0.357, 0.196, 0.659), rough=0.55)
mped2 = mat("JVSL_PedestalLight", (0.545, 0.361, 0.965), rough=0.45)
mgold = mat("JVSL_GoldTrim", (0.980, 0.800, 0.082), emis=1.2, metal=0.6, rough=0.3)
mcape = mat("JVSL_Cape", (0.145, 0.067, 0.302), rough=0.8)
mcollar = mat("JVSL_Collar", (0.180, 0.063, 0.396), rough=0.6)
mgem = mat("JVSL_Gem", (0.753, 0.149, 0.827), emis=0.8, rough=0.2)
mveg = mat("JVSL_GemViolet", (0.659, 0.333, 0.969), emis=0.6, rough=0.2)
mhand = mat("JVSL_Hand", (0.376, 0.647, 0.980), rough=0.25)
mhalo = mat("JVSL_Halo", (0.753, 0.518, 0.988), emis=2.4)
mdark = mat("JVSL_FaceDark", (0.090, 0.043, 0.231), rough=0.4)
miris = mat("JVSL_Iris", (0.388, 0.400, 0.945), emis=0.3)
mwhite = mat("JVSL_Sparkle", (1, 1, 1), emis=1.5)
mcheek = mat("JVSL_Cheek", (0.957, 0.447, 0.714), rough=0.5)
mmouth = mat("JVSL_Mouth", (0.957, 0.247, 0.369), rough=0.4)
mshad = mat("JVSL_Wink", (0.118, 0.106, 0.294), rough=0.4)

ROT_DISK = (math.pi / 2, 0, 0)   # vertical cylinder -> flat disk (thickness along Y)

prim("JVSL_Pedestal_Bottom", "cyl", (0, Y_SLIME, -1.35), (1.35, 0.5, 0.14),
     rot=ROT_DISK, c=COL_SLIME, m=mped1, seg=48)
prim("JVSL_Pedestal_Top", "cyl", (0, Y_SLIME, -1.22), (1.05, 0.5, 0.11),
     rot=ROT_DISK, c=COL_SLIME, m=mped2, seg=48)

prim("JVSL_SlimeBody", "uvsphere", (0, Y_SLIME, -0.50), (1.08, 0.82, 1.02), r=1.05,
     u=48, v=32, c=COL_SLIME, m=mjelly)

torus("JVSL_HaloRing", 1.75, 0.075, (0, -1.35, -0.10), rot=(math.radians(72), 0, 0),
      c=COL_SLIME, m=mhalo, segs=64)

prim("JVSL_Cape", "cyl", (0, Y_SLIME - 0.35, -0.45), (1.28, 1.0, 1.85),
     c=COL_SLIME, m=mcape, seg=48)
torus("JVSL_CapeTrim", 1.28, 0.035, (0, Y_SLIME - 0.35, -1.36), c=COL_SLIME, m=mgold, segs=64)

col_o = torus("JVSL_Collar", 0.62, 0.09, (0, FACE_Y, -1.00), c=COL_SLIME, m=mcollar)
col_o.scale = (1.0, 0.45, 0.55)
trim_o = torus("JVSL_CollarTrim", 0.62, 0.028, (0, FACE_Y, -1.06), c=COL_SLIME, m=mgold)
trim_o.scale = (1.0, 0.45, 0.55)

prim("JVSL_BroochTop", "cone", (0, FACE_Y + 0.05, -0.80), (0.11, 0.11, 0.12),
     c=COL_SLIME, m=mgem)
b1 = prim("JVSL_BroochBot", "cone", (0, FACE_Y + 0.05, -0.80), (0.11, 0.11, 0.12),
          c=COL_SLIME, m=mgem)
b1.rotation_euler = (math.pi, 0, 0)

prim("JVSL_EyeL", "uvsphere", (-0.42, FACE_Y, -0.28), (0.25, 0.12, 0.29), r=1.0,
     u=24, v=16, c=COL_SLIME, m=mdark)
prim("JVSL_EyeL_Iris", "uvsphere", (-0.42, FACE_Y + 0.07, -0.27), (0.13, 0.07, 0.15), r=1.0,
     u=20, v=14, c=COL_SLIME, m=miris)
prim("JVSL_EyeL_Spark1", "uvsphere", (-0.49, FACE_Y + 0.10, -0.13), (0.075, 0.05, 0.075),
     r=1.0, u=12, v=8, c=COL_SLIME, m=mwhite)
prim("JVSL_EyeL_Spark2", "uvsphere", (-0.34, FACE_Y + 0.10, -0.40), (0.035, 0.03, 0.035),
     r=1.0, u=10, v=6, c=COL_SLIME, m=mwhite)

prim("JVSL_Wink1", "cyl", (0.56, FACE_Y, -0.25), (0.035, 0.035, 0.19),
     rot=(0, math.radians(-40), 0), c=COL_SLIME, m=mshad)
prim("JVSL_Wink2", "cyl", (0.56, FACE_Y, -0.40), (0.035, 0.035, 0.19),
     rot=(0, math.radians(40), 0), c=COL_SLIME, m=mshad)

prim("JVSL_CheekL", "uvsphere", (-0.68, FACE_Y, -0.55), (0.16, 0.07, 0.09), r=1.0,
     u=16, v=12, c=COL_SLIME, m=mcheek)
prim("JVSL_CheekR", "uvsphere", (0.66, FACE_Y, -0.55), (0.16, 0.07, 0.09), r=1.0,
     u=16, v=12, c=COL_SLIME, m=mcheek)

torus("JVSL_Smile", 0.20, 0.045, (0, FACE_Y, -0.62), rot=(0, 0, math.pi),
      c=COL_SLIME, m=mshad, segs=24, angle=math.pi)

crown_cx, crown_cy, crown_y = -0.24, 0.62, -0.75
prim("JVSL_CrownRing", "cyl", (crown_cx, crown_y, crown_cy), (0.30, 0.30, 0.16),
     c=COL_SLIME, m=mgold, seg=6)
for k in range(5):
    a = k / 5 * 2 * math.pi + 0.3
    prim(f"JVSL_CrownSpike_{k}", "cone",
         (crown_cx + 0.28 * math.cos(a), crown_y + 0.28 * math.sin(a), crown_cy + 0.16),
         (0.06, 0.06, 0.16), c=COL_SLIME, m=mgold, seg=6)
prim("JVSL_CrownGem", "uvsphere", (crown_cx, crown_y - 0.26, crown_cy + 0.05),
     (0.09, 0.06, 0.11), r=1.0, u=12, v=8, c=COL_SLIME, m=mveg)

prim("JVSL_Arm", "uvsphere", (1.02, -0.45, -0.50), (0.30, 0.18, 0.20), r=1.0,
     u=16, v=12, c=COL_SLIME, m=mhand)

orb_m = mat("JVSL_OrbGlass", (0.769, 0.710, 0.992), rough=0.05)
try:
    ob = orb_m.node_tree.nodes["Principled BSDF"]
    ob.inputs["Transmission Weight"].default_value = 0.95
    ob.inputs["IOR"].default_value = 1.45
    orb_m.surface_render_method = 'RAYTRACED'
except Exception:
    pass
prim("JVSL_MagicOrb", "uvsphere", (1.38, -0.55, 0.02), r=0.42, u=32, v=24,
     c=COL_SLIME, m=orb_m)
prim("JVSL_OrbCore", "uvsphere", (1.38, -0.55, 0.02), r=0.13, u=16, v=12,
     c=COL_SLIME, m=mat("JVSL_OrbCore", (0.95, 0.9, 1.0), emis=3.0))
prim("JVSL_OrbCrown", "cyl", (1.38, -0.55, -0.10), (0.10, 0.10, 0.08),
     c=COL_SLIME, m=mgold, seg=6)

# ================================================================ FOREGROUND
mc1 = mat("JVSL_Crystal1", (0.659, 0.333, 0.969), emis=0.35, rough=0.15)
mc2 = mat("JVSL_Crystal2", (0.753, 0.518, 0.988), emis=0.3, rough=0.15)
mc3 = mat("JVSL_Crystal3", (0.494, 0.133, 0.808), emis=0.3, rough=0.15)

for cx, flip, side in [(-2.85, 1, "L"), (2.85, -1, "R")]:
    defs = [(0, 0, 0.20, -0.35, 1.0, mc1), (0.34 * flip, 0.12, 0.15, 0.12, 0.75, mc2),
            (-0.26 * flip, 0.20, 0.14, -0.30, 0.65, mc3)]
    for j, (dx, dz, rr, tilt, hgt, mm) in enumerate(defs):
        prim(f"JVSL_Crystal_{side}_{j}", "cyl",
             (cx + dx, Y_FG, -2.55 + hgt / 2 + dz), (rr, rr, hgt),
             rot=(tilt * flip, 0, 0), c=COL_FG, m=mm, seg=6)

mbub = mat("JVSL_Bubble", (0.655, 0.545, 0.980), emis=0.5, alpha=0.35, rough=0.1)
for i in range(12):
    bx = -3.2 + ((i * 67) % 64) / 10.0
    bz = -2.2 + ((i * 53) % 46) / 14.0
    br = 0.07 + (i % 4) * 0.045
    prim(f"JVSL_Bubble_{i:02d}", "uvsphere", (bx, Y_FG - random.random() * 0.25, bz),
         r=br, u=16, v=12, c=COL_FG, m=mbub)


# ================================================================ ARCH FRAME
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


inner = arch_path()

# resample inner loop to N_o points (uniform arc length, closed)
def resample_closed(pts, n):
    seg = []
    total = 0.0
    for i in range(len(pts)):
        a, b = pts[i], pts[(i + 1) % len(pts)]
        d = math.hypot(b[0] - a[0], b[1] - a[1])
        seg.append(d)
        total += d
    out = []
    step = total / n
    target = 0.0
    acc = 0.0
    idx = 0
    for k in range(n):
        target = k * step
        while acc + seg[idx] < target:
            acc += seg[idx]
            idx = (idx + 1) % len(pts)
        a, b = pts[idx], pts[(idx + 1) % len(pts)]
        t = (target - acc) / max(seg[idx], 1e-9)
        out.append((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t))
    return out


N_o = 72
inner_n = resample_closed(inner, N_o)

# gold trim curve along inner arch edge
cu = bpy.data.curves.new("JVSL_ArchTrimCurve", 'CURVE')
cu.dimensions = '3D'
sp = cu.splines.new('POLY')
sp.points.add(len(inner) - 1)
for i, (x, z) in enumerate(inner):
    sp.points[i].co = (x, Y_FRAME + 0.13, z, 1)
sp.use_cyclic_u = True
cu.bevel_depth = 0.05
cu.bevel_resolution = 4
trim_obj = bpy.data.objects.new("JVSL_ArchTrim", cu)
trim_obj.data.materials.append(mgold)
link(trim_obj, COL_FRAME)

# frame plate: outer rect ring + inner arch loop (both CCW), quad strip
outer = [(-HX, -HZ), (HX, -HZ), (HX, HZ), (-HX, HZ)]
outer_pts = []
for e in range(4):
    a, b = outer[e], outer[(e + 1) % 4]
    per = N_o // 4
    for i in range(per):
        t = i / per
        outer_pts.append((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t))

verts = [(x, Y_FRAME, z) for x, z in outer_pts] + [(x, Y_FRAME, z) for x, z in inner_n]
faces = []
for i in range(N_o):
    faces.append((i, (i + 1) % N_o, N_o + (i + 1) % N_o, N_o + i))
me = bpy.data.meshes.new("JVSL_Frame_mesh")
me.from_pydata(verts, [], faces)
frame = bpy.data.objects.new("JVSL_Frame", me)
frame.data.materials.append(mat("JVSL_FrameWood", (0.149, 0.071, 0.310), rough=0.7))
link(frame, COL_FRAME)
sol = frame.modifiers.new("Solidify", 'SOLIDIFY')
sol.thickness = 0.3

# ================================================================ LIGHTS
world = bpy.data.worlds.new("JVSL_World")
world.use_nodes = True
wb = world.node_tree.nodes["Background"]
wb.inputs[0].default_value = (0.043, 0.024, 0.094, 1)
wb.inputs[1].default_value = 0.3
scene.world = world


def light(name, kind, loc, energy, color, size=1.0, rot=(0, 0, 0)):
    ld = bpy.data.lights.new(name, kind)
    ld.energy = energy
    ld.color = color
    if kind == 'AREA':
        ld.size = size
    lo = bpy.data.objects.new(name, ld)
    lo.location = loc
    lo.rotation_euler = rot
    link(lo, COL_LIGHT)
    return lo


light("JVSL_Lamp_Warm", 'POINT', (0, -0.9, -0.35), 300, (1.0, 0.82, 0.55))
light("JVSL_Lamp_Violet", 'AREA', (0, 2.6, 2.2), 180, (0.655, 0.545, 0.980),
      size=3.2, rot=(math.radians(-55), 0, 0))
light("JVSL_Lamp_Fill", 'AREA', (0, 2.9, -0.4), 90, (0.769, 0.710, 0.992),
      size=4.0, rot=(math.radians(90), 0, 0))

# ================================================================ CAMERAS
cam = bpy.data.cameras.new("JVSL_Cam43")
cam.lens = 36
cam1 = bpy.data.objects.new("JVSL_Camera_43", cam)
cam1.location = (0, 8.05, 0)
cam1.rotation_euler = (math.radians(90), 0, 0)
link(cam1, COL_LIGHT)

cam2d = bpy.data.cameras.new("JVSL_Cam169")
cam2d.lens = 42
cam2 = bpy.data.objects.new("JVSL_Camera_169", cam2d)
cam2.location = (0, 6.6, 0)
cam2.rotation_euler = (math.radians(90), 0, 0)
link(cam2, COL_LIGHT)
scene.camera = cam1

# ================================================================ RENDER
engines = [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items_static]
for eng in ('BLENDER_EEVEE_NEXT', 'BLENDER_EEVEE'):
    if eng in engines:
        scene.render.engine = eng
        break
else:
    scene.render.engine = 'BLENDER_EEVEE'
try:
    scene.eevee.taa_render_samples = 32
except Exception:
    pass
scene.render.resolution_x = 1600
scene.render.resolution_y = 1200
scene.view_settings.view_transform = 'Standard'
scene.view_settings.exposure = 0.35

try:
    scene.use_nodes = True
    nt2 = scene.node_tree
    nt2.nodes.clear()
    rl = nt2.nodes.new("CompositorNodeRLayers")
    gl = nt2.nodes.new("CompositorNodeGlare")
    gl.glare_type = 'BLOOM'
    gl.threshold = 0.9
    gl.size = 8
    comp = nt2.nodes.new("CompositorNodeComposite")
    nt2.links.new(rl.outputs["Image"], gl.inputs[0])
    nt2.links.new(gl.outputs[0], comp.inputs[0])
    scene.render.use_compositing = True
except Exception as ex:
    print("compositor skip:", ex)


def do_render(path, rx, ry, cam_obj):
    scene.render.resolution_x = rx
    scene.render.resolution_y = ry
    scene.camera = cam_obj
    scene.render.filepath = path
    try:
        bpy.ops.render.render(write_still=True)
    except Exception as ex:
        print("engine failed:", ex)
        scene.render.engine = 'CYCLES'
        scene.cycles.samples = 48
        scene.cycles.device = 'CPU'
        bpy.ops.render.render(write_still=True)


bpy.ops.wm.save_as_mainfile(filepath=BLEND_PATH)
do_render(os.path.join(OUT_DIR, "jellyvale_slime_lightbox_4x3.png"), 1600, 1200, cam1)
do_render(os.path.join(OUT_DIR, "jellyvale_slime_banner_16x9.png"), 1920, 1080, cam2)

print("BUILD OK:", BLEND_PATH)
print("OBJECTS:", len(scene.collection.all_objects))
