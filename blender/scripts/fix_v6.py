import bpy
import math

scene = bpy.context.scene

# moon cut: match pale-pink glow backdrop
mc = bpy.data.materials.get("JVSL_MoonCut")
if mc:
    b = mc.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (0.95, 0.82, 0.90, 1)
    b.inputs["Emission Color"].default_value = (0.95, 0.82, 0.90, 1)
    b.inputs["Emission Strength"].default_value = 1.0

# halo: violet magic ring, slightly dimmer
mhalo = bpy.data.materials.get("JVSL_Halo")
if mhalo:
    b = mhalo.node_tree.nodes["Principled BSDF"]
    b.inputs["Emission Color"].default_value = (0.60, 0.38, 0.98, 1)
    b.inputs["Emission Strength"].default_value = 1.0

# exposure
scene.view_settings.exposure = 0.5

# frame slimmer
fr = bpy.data.objects.get("JVSL_Frame")
if fr:
    for m in fr.modifiers:
        if m.type == 'SOLIDIFY':
            m.thickness = 0.2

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
print("FIX V6 DONE")
