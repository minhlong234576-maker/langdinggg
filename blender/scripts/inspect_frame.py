import bpy

for nm in ("JVSL_Frame", "JVSL_ArchTrim"):
    ob = bpy.data.objects.get(nm)
    print(nm, ob.type if ob else None,
          [m.name if m else None for m in ob.data.materials] if ob and hasattr(ob.data, "materials") else None)

m = bpy.data.materials.get("JVSL_FrameMat")
if m is None:
    for mm in bpy.data.materials:
        if "Frame" in mm.name:
            print("candidate", mm.name)
print("world bg", bpy.context.scene.world.node_tree.nodes["Background"].inputs[0].default_value[:])
