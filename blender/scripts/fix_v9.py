import bpy
import math

scene = bpy.context.scene

# ---------- remove old moon pieces ----------
for nm in ("JVSL_Moon", "JVSL_MoonHalo", "JVSL_MoonCut"):
    ob = bpy.data.objects.get(nm)
    if ob:
        bpy.data.objects.remove(ob, do_unlink=True)

# ---------- crescent mesh, centred at origin, facing -Y ----------
R1 = 0.37
R2 = 0.33
D = 0.16
x_i = (D * D + R1 * R1 - R2 * R2) / (2 * D)
y_i = math.sqrt(max(R1 * R1 - x_i * x_i, 0.0))
a1 = math.atan2(y_i, x_i)
a2 = math.atan2(y_i, x_i - D)

N = 44
pts = []
for i in range(N + 1):
    t = a1 + (2 * math.pi - 2 * a1) * i / N
    pts.append((R1 * math.cos(t), R1 * math.sin(t)))
start = 2 * math.pi - a2
for i in range(1, N):
    t = start + (a2 - start) * i / N
    pts.append((R2 * math.cos(t) + D, R2 * math.sin(t)))

me = bpy.data.meshes.new("JVSL_Moon")
me.from_pydata([(p[0], 0.0, p[1]) for p in pts], [], [list(range(len(pts)))])
me.update()
me.materials.append(bpy.data.materials["JVSL_MoonGold"])
moon = bpy.data.objects.new("JVSL_Moon", me)
bpy.data.collections["JVSL_Background"].objects.link(moon)
moon.location = (1.47, -2.28, 1.66)
moon.rotation_euler = (0.0, math.radians(14.0), 0.0)

# ---------- soft halo disc behind it ----------
mg = bpy.data.materials.get("JVSL_MoonHalo")
if mg is None:
    mg = bpy.data.materials.new("JVSL_MoonHalo")
    mg.use_nodes = True
nt = mg.node_tree
bsdf = nt.nodes["Principled BSDF"]
bsdf.inputs["Base Color"].default_value = (1.0, 0.86, 0.55, 1)
bsdf.inputs["Emission Color"].default_value = (1.0, 0.82, 0.50, 1)
bsdf.inputs["Emission Strength"].default_value = 0.5
mg.blend_method = 'BLEND'

seg = 64
RAD = 3.0 * R1
verts = [(0, 0, 0)]
for i in range(seg):
    t = 2 * math.pi * i / seg
    verts.append((RAD * math.cos(t), 0, RAD * math.sin(t)))
faces = [(0, i + 1, (i + 1) % seg + 1) for i in range(seg)]
hme = bpy.data.meshes.new("JVSL_MoonHalo")
hme.from_pydata(verts, [], faces)
hme.materials.append(mg)
halo = bpy.data.objects.new("JVSL_MoonHalo", hme)
bpy.data.collections["JVSL_Background"].objects.link(halo)
halo.location = (1.47, -2.31, 1.66)
halo.rotation_euler = (0, 0, 0)

# radial alpha on Object coords
for n in list(nt.nodes):
    if n.type in {'TEX_COORD', 'MAP_RANGE', 'MATH', 'VECTOR_MATH'}:
        nt.nodes.remove(n)
lx = nt.nodes.new("ShaderNodeTexCoord")
ln = nt.nodes.new("ShaderNodeVectorMath")
ln.operation = 'LENGTH'
mr = nt.nodes.new("ShaderNodeMapRange")
mr.inputs["From Min"].default_value = 0.10
mr.inputs["From Max"].default_value = RAD
mr.inputs["To Min"].default_value = 1.0
mr.inputs["To Max"].default_value = 0.0
mul = nt.nodes.new("ShaderNodeMath")
mul.operation = 'MULTIPLY'
mul.inputs[1].default_value = 0.45
nt.links.new(lx.outputs["Object"], ln.inputs[0])
nt.links.new(ln.outputs["Value"], mr.inputs["Value"])
nt.links.new(mr.outputs["Result"], mul.inputs[0])
nt.links.new(mul.outputs["Value"], bsdf.inputs["Alpha"])

# gold stays gold (not blown out)
mm = bpy.data.materials.get("JVSL_MoonGold")
if mm:
    b = mm.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (0.98, 0.85, 0.42, 1)
    b.inputs["Emission Color"].default_value = (0.98, 0.85, 0.42, 1)
    b.inputs["Emission Strength"].default_value = 0.8

# ---------- glow: brighter core, soft edge ----------
gob = bpy.data.objects.get("JVSL_Glow")
if gob and gob.data.materials:
    gt = gob.data.materials[0].node_tree
    gb = gt.nodes["Principled BSDF"]
    for n in gt.nodes:
        if n.name.startswith("JVSLG_"):
            if n.type == 'MAP_RANGE':
                n.inputs["From Min"].default_value = 0.22
                n.inputs["From Max"].default_value = 0.5
            elif n.type == 'MATH':
                n.inputs[1].default_value = 0.62
    gb.inputs["Emission Strength"].default_value = 1.3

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
print("FIX V9 DONE")
