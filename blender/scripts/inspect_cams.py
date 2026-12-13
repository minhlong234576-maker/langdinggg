import bpy

scene = bpy.context.scene
for name in ("JVSL_Camera_43", "JVSL_Camera_169"):
    ob = bpy.data.objects.get(name)
    if not ob:
        continue
    print("CAM", name)
    print("  loc", tuple(round(v, 4) for v in ob.location))
    print("  rot", tuple(round(v, 4) for v in ob.rotation_euler))
    print("  scale", tuple(round(v, 4) for v in ob.scale))
    print("  lens", ob.data.lens, "type", ob.data.type, "sensor", ob.data.sensor_width, ob.data.sensor_height, "fit", ob.data.sensor_fit)
print("RENDER", scene.render.resolution_x, scene.render.resolution_y, scene.render.resolution_percentage)
print("FRAME objects:")
for ob in bpy.data.objects:
    if ob.name.startswith("JVSL_Frame"):
        print("  ", ob.name, tuple(round(v, 3) for v in ob.dimensions), tuple(round(v, 3) for v in ob.location))
