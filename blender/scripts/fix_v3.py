import bpy
import bmesh
import math

scene = bpy.context.scene

# ---- cape: open tube, moved back, no caps ----
old = bpy.data.objects.get("JVSL_Cape")
if old:
    bpy.data.objects.remove(old, do_unlink=True)
me = bpy.data.meshes.new("JVSL_Cape")
bm = bmesh.new()
bmesh.ops.create_cone(bm, cap_ends=False, segments=48,
                      radius1=1.36, radius2=1.10, depth=1.65)
bm.to_mesh(me)
bm.free()
cape = bpy.data.objects.new("JVSL_Cape", me)
cape.location = (0, -1.30, -0.62)
cape.data.materials.append(bpy.data.materials["JVSL_Cape"])
coll = bpy.data.collections["JVSL_Slime"]
coll.objects.link(cape)

# cape trim hoop follows new bottom radius
t = bpy.data.objects.get("JVSL_CapeTrim")
if t:
    t.location = (0, -1.30, -1.46)
    t.scale = (1.36 / 1.28, 1.36 / 1.28, 1.36 / 1.28)

# ---- halo: behind body, subtle violet ----
h = bpy.data.objects.get("JVSL_HaloRing")
if h:
    h.location = (0, -1.55, -0.35)
    h.rotation_euler = (math.radians(88), 0, 0)
    h.scale = (1.5 / 1.75, 1.5 / 1.75, 1.5 / 1.75)
mhalo = bpy.data.materials.get("JVSL_Halo")
if mhalo:
    mhalo.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = 0.8

# ---- lights ----
w = bpy.data.objects.get("JVSL_Lamp_Warm")
if w:
    w.location = (0, -2.15, -0.15)
    w.data.energy = 260
f = bpy.data.objects.get("JVSL_Lamp_Fill")
if f:
    f.data.energy = 200

# ---- sky: less blown out ----
ms = bpy.data.materials.get("JVSL_SkyGrad")
if ms:
    for n in ms.node_tree.nodes:
        if n.type == 'EMISSION':
            n.inputs[1].default_value = 1.0

# ---- glow: higher, warmer, softer ----
g = bpy.data.objects.get("JVSL_Glow")
if g:
    g.location = (0, -2.35, 0.15)
    g.scale = (0.87, 0.87, 0.87)
    bs = g.data.materials[0].node_tree.nodes["Principled BSDF"]
    bs.inputs["Alpha"].default_value = 0.32
    bs.inputs["Emission Strength"].default_value = 1.2

# ---- crown more golden ----
for name in ("JVSL_GoldTrim",):
    mm = bpy.data.materials.get(name)
    if mm:
        b = mm.node_tree.nodes["Principled BSDF"]
        b.inputs["Emission Strength"].default_value = 1.8
        b.inputs["Metallic"].default_value = 0.2
crown = bpy.data.objects.get("JVSL_CrownRing")
if crown:
    crown.location = (crown.location.x, -0.70, 0.64)
    crown.rotation_euler = (0, 0, 0)
    crown.scale = (0.32, 0.32, 0.18)

# collar trim softer
ct = bpy.data.materials.get("JVSL_CollarTrim")
if ct:
    ct.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = 0.6

# ---- orb: translucent bubble ----
mo = bpy.data.materials.get("JVSL_OrbGlass")
if mo:
    b = mo.node_tree.nodes["Principled BSDF"]
    b.inputs["Transmission Weight"].default_value = 0.45
    b.inputs["Alpha"].default_value = 0.55
    b.inputs["Emission Color"].default_value = (0.72, 0.62, 1.0, 1)
    b.inputs["Emission Strength"].default_value = 0.3
    mo.blend_method = 'BLEND'

# ---- body slightly brighter ----
mj = bpy.data.materials.get("JVSL_Jelly")
if mj:
    b = mj.node_tree.nodes["Principled BSDF"]
    b.inputs["Emission Strength"].default_value = 0.25

# ---- mouth: bigger smile ----
mo_obj = bpy.data.objects.get("JVSL_Smile")
if mo_obj:
    mo_obj.location = (0, -0.10, -0.56)
    mo_obj.scale = (1.25, 1.25, 1.25)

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
print("FIX V3 DONE")
