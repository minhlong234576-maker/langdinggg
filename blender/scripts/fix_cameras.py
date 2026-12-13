import bpy
import math

scene = bpy.context.scene
for name in ("JVSL_Camera_43", "JVSL_Camera_169"):
    o = bpy.data.objects.get(name)
    if o:
        o.rotation_euler = (math.radians(-90), 0, 0)

# restore any hidden objects
for o in scene.collection.all_objects:
    if o is not None:
        o.hide_render = False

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
print("RENDER DONE")
