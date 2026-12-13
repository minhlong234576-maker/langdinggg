import bpy

scene = bpy.context.scene

# banner camera: pull back to fit full frame width
cam2 = bpy.data.objects["JVSL_Camera_169"]
cam2.location = (0, 10.2, 0)

# moon: keep gold readable
mm = bpy.data.materials.get("JVSL_MoonGold")
if mm:
    b = mm.node_tree.nodes["Principled BSDF"]
    b.inputs["Emission Strength"].default_value = 1.6

# moon cut blends with backdrop
mc = bpy.data.materials.get("JVSL_MoonCut")
if mc:
    b = mc.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (0.93, 0.80, 0.88, 1)
    b.inputs["Emission Color"].default_value = (0.93, 0.80, 0.88, 1)
    b.inputs["Emission Strength"].default_value = 0.4

# orb core: violet magic
moc = bpy.data.materials.get("JVSL_OrbCore")
if moc:
    b = moc.node_tree.nodes["Principled BSDF"]
    b.inputs["Emission Color"].default_value = (0.85, 0.72, 1.0, 1)
    b.inputs["Emission Strength"].default_value = 2.2
oc = bpy.data.objects.get("JVSL_OrbCore")
if oc:
    oc.scale = (0.77, 0.77, 0.77)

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
print("FIX V7 DONE")
