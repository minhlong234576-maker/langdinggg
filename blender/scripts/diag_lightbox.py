import bpy
import math

scene = bpy.context.scene
cam = scene.camera
mw = cam.matrix_world
fwd = -(mw.to_3x3() @ __import__("mathutils").Vector((0, 0, 1)))
print("CAMERA loc:", tuple(round(v, 2) for v in cam.location))
print("CAMERA forward(local +Z neg):", tuple(round(v, 3) for v in fwd))
print("CAMERA rot:", tuple(round(math.degrees(a), 1) for a in cam.rotation_euler))

for name in ("JVSL_Sky", "JVSL_Frame", "JVSL_SlimeBody", "JVSL_HaloRing", "JVSL_Pedestal_Bottom"):
    o = bpy.data.objects.get(name)
    if not o:
        print("MISSING", name)
        continue
    bb = [o.matrix_world @ __import__("mathutils").Vector(c) for c in o.bound_box]
    xs = [v.x for v in bb]
    ys = [v.y for v in bb]
    zs = [v.z for v in bb]
    print(name, "x:", round(min(xs), 2), "..", round(max(xs), 2),
          "y:", round(min(ys), 2), "..", round(max(ys), 2),
          "z:", round(min(zs), 2), "..", round(max(zs), 2),
          "faces:", len(o.data.polygons) if o.type == 'MESH' else "-")

fr = bpy.data.objects.get("JVSL_Frame")
if fr:
    print("frame material:", fr.data.materials[0].name if fr.data.materials else None)

# quick isolation render: hide frame, render 640x480
for n in ("JVSL_Frame", "JVSL_ArchTrim"):
    o = bpy.data.objects.get(n)
    if o:
        o.hide_render = True
scene.render.resolution_x = 640
scene.render.resolution_y = 480
scene.render.filepath = r"E:\new\langdinggg\blender\renders\diag_no_frame.png"
bpy.ops.render.render(write_still=True)

# and with frame only
for n in ("JVSL_Frame", "JVSL_ArchTrim"):
    o = bpy.data.objects.get(n)
    if o:
        o.hide_render = False
for o in scene.collection.all_objects:
    if o.type == 'MESH' and o.name not in ("JVSL_Frame", "JVSL_ArchTrim"):
        o.hide_render = True
scene.render.filepath = r"E:\new\langdinggg\blender\renders\diag_frame_only.png"
bpy.ops.render.render(write_still=True)
