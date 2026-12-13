import bpy
import math

scene = bpy.context.scene


# ---------- banner camera: fit the whole 4:3 frame inside 16:9 ----------
cam2 = bpy.data.objects["JVSL_Camera_169"]
cam2.location = (0, 13.45, 0)


# ---------- true crescent moon mesh ----------
R1 = 0.37          # outer radius
R2 = 0.33          # bite radius
D = 0.16           # bite offset to +x
x_i = (D * D + R1 * R1 - R2 * R2) / (2 * D)
y_i = math.sqrt(max(R1 * R1 - x_i * x_i, 0.0))
a1 = math.atan2(y_i, x_i)                 # intersection angle on big circle
a2 = math.atan2(y_i, x_i - D)             # relative to bite center

N = 40
pts = []
# outer arc: from +a1 counter-clockwise through 180deg to 360-a1
for i in range(N + 1):
    t = a1 + (2 * math.pi - 2 * a1) * i / N
    pts.append((R1 * math.cos(t) - R1, R1 * math.sin(t)))
# inner arc: bite circle, from its lower intersection clockwise through 180deg
start = 2 * math.pi - a2
end = a2
for i in range(1, N):
    t = start + (end - start) * i / N
    pts.append((R2 * math.cos(t) + D - R1, R2 * math.sin(t)))

me = bpy.data.meshes.new("JVSL_Moon")
me.from_pydata([(p[0], 0.0, p[1]) for p in pts], [], [list(range(len(pts)))])
me.update()
me.materials.append(bpy.data.materials["JVSL_MoonGold"])

old = bpy.data.objects.get("JVSL_Moon")
if old:
    old.data = me
    moon = old
else:
    moon = bpy.data.objects.new("JVSL_Moon", me)
    bpy.data.collections["JVSL_Background"].objects.link(moon)

moon.location = (1.47, -2.28, 1.66)
moon.rotation_euler = (math.radians(90), math.radians(12), 0)
moon.scale = (1, 1, 1)

cut = bpy.data.objects.get("JVSL_MoonCut")
if cut:
    bpy.data.objects.remove(cut, do_unlink=True)

mm = bpy.data.materials.get("JVSL_MoonGold")
if mm:
    b = mm.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (0.98, 0.85, 0.42, 1)
    b.inputs["Emission Color"].default_value = (0.98, 0.85, 0.42, 1)
    b.inputs["Emission Strength"].default_value = 0.78

# soft gold halo behind the crescent
mg = bpy.data.materials.get("JVSL_MoonHalo")
if mg is None:
    mg = bpy.data.materials.new("JVSL_MoonHalo")
    mg.use_nodes = True
nt = mg.node_tree
bsdf = nt.nodes["Principled BSDF"]
bsdf.inputs["Base Color"].default_value = (1.0, 0.86, 0.55, 1)
bsdf.inputs["Emission Color"].default_value = (1.0, 0.82, 0.50, 1)
bsdf.inputs["Emission Strength"].default_value = 0.45
mg.blend_method = 'BLEND'
mg.use_backface_culling = False

# rebuild halo disc geometry (radius 1.9 * R1)
seg = 64
verts = [(0, 0, 0)]
for i in range(seg):
    t = 2 * math.pi * i / seg
    verts.append((1.9 * R1 * math.cos(t), 0, 1.9 * R1 * math.sin(t)))
faces = [(0, i + 1, (i + 1) % seg + 1) for i in range(seg)]
hme = bpy.data.meshes.new("JVSL_MoonHalo")
hme.from_pydata(verts, [], faces)
hme.materials.append(mg)
halo_ob = bpy.data.objects.get("JVSL_MoonHalo")
if halo_ob:
    halo_ob.data = hme
else:
    halo_ob = bpy.data.objects.new("JVSL_MoonHalo", hme)
    bpy.data.collections["JVSL_Background"].objects.link(halo_ob)
halo_ob.location = (1.47 - R1, -2.30, 1.66)
halo_ob.rotation_euler = (math.radians(90), 0, 0)

# radial alpha gradient for the halo (local XZ radius -> alpha)
lx = nt.nodes.new("ShaderNodeTexCoord")
sub = nt.nodes.new("ShaderNodeVectorMath")
sub.operation = 'SUBTRACT'
sub.inputs[1].default_value = (0.0, 0.0, 0.0)
ln = nt.nodes.new("ShaderNodeVectorMath")
ln.operation = 'LENGTH'
mr = nt.nodes.new("ShaderNodeMapRange")
mr.inputs["From Min"].default_value = 0.20
mr.inputs["From Max"].default_value = 1.9 * R1
mr.inputs["To Min"].default_value = 1.0
mr.inputs["To Max"].default_value = 0.0
mul = nt.nodes.new("ShaderNodeMath")
mul.operation = 'MULTIPLY'
mul.inputs[1].default_value = 0.55
nt.links.new(lx.outputs["Object"], sub.inputs[0])
nt.links.new(sub.outputs["Vector"], ln.inputs[0])
nt.links.new(ln.outputs["Value"], mr.inputs["Value"])
nt.links.new(mr.outputs["Result"], mul.inputs[0])
nt.links.new(mul.outputs["Value"], bsdf.inputs["Alpha"])


# ---------- soft radial gradient for the slime glow disc ----------
gob = bpy.data.objects.get("JVSL_Glow")
if gob and gob.data.materials:
    gm = gob.data.materials[0]
    gt = gm.node_tree
    gb = gt.nodes["Principled BSDF"]
    for n in list(gt.nodes):
        if n.type in {'TEX_COORD', 'MAP_RANGE', 'MATH', 'VECTOR_MATH'} and n.name.startswith("JVSLG_"):
            gt.nodes.remove(n)
    gtcoord = gt.nodes.new("ShaderNodeTexCoord")
    gtcoord.name = "JVSLG_Tex"
    gsub = gt.nodes.new("ShaderNodeVectorMath")
    gsub.name = "JVSLG_Sub"
    gsub.operation = 'SUBTRACT'
    gsub.inputs[1].default_value = (0.5, 0.5, 0.0)
    glen = gt.nodes.new("ShaderNodeVectorMath")
    glen.name = "JVSLG_Len"
    glen.operation = 'LENGTH'
    gmap = gt.nodes.new("ShaderNodeMapRange")
    gmap.name = "JVSLG_Map"
    gmap.inputs["From Min"].default_value = 0.18
    gmap.inputs["From Max"].default_value = 0.5
    gmap.inputs["To Min"].default_value = 1.0
    gmap.inputs["To Max"].default_value = 0.0
    gmul = gt.nodes.new("ShaderNodeMath")
    gmul.name = "JVSLG_Mul"
    gmul.operation = 'MULTIPLY'
    gmul.inputs[1].default_value = 0.42
    gt.links.new(gtcoord.outputs["Generated"], gsub.inputs[0])
    gt.links.new(gsub.outputs["Vector"], glen.inputs[0])
    gt.links.new(glen.outputs["Value"], gmap.inputs["Value"])
    gt.links.new(gmap.outputs["Result"], gmul.inputs[0])
    gt.links.new(gmul.outputs["Value"], gb.inputs["Alpha"])
    gb.inputs["Emission Strength"].default_value = 1.15

bpy.ops.wm.save_as_mainfile(filepath=r"E:\new\langdinggg\blender\jellyvale_slime_lightbox.blend")

cam1 = bpy.data.objects["JVSL_Camera_43"]


def render(path, rx, ry, cam):
    scene.render.resolution_x = rx
    scene.render.resolution_y = ry
    scene.camera = cam
    scene.render.filepath = path
    bpy.ops.render.render(write_still=True)


render(r"E:\new\langdinggg\blender\renders\jellyvale_slime_lightbox_4x3.png", 1600, 1200, cam1)
render(r"E:\new\langdinggg\blender\renders\jellyvale_slime_banner_16x9.png", 1920, 1080, cam2)
print("FIX V8 DONE")
