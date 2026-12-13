import bpy

scene = bpy.context.scene
print("MOON OBJECTS")
for ob in bpy.data.objects:
    if "Moon" in ob.name:
        print("  ", ob.name, ob.type,
              "loc", tuple(round(v, 3) for v in ob.location),
              "dims", tuple(round(v, 3) for v in ob.dimensions),
              "mats", [m.name if m else None for m in ob.data.materials] if hasattr(ob.data, "materials") else None)

print("MOON MATERIALS")
for m in bpy.data.materials:
    if "Moon" in m.name:
        print("  ", m.name)
        if m.use_nodes:
            for n in m.node_tree.nodes:
                if n.type == 'BSDF_PRINCIPLED':
                    for k in ("Base Color", "Emission Color", "Emission Strength", "Alpha", "Roughness", "Metallic"):
                        try:
                            v = n.inputs[k].default_value
                            print("     ", k, tuple(round(x, 3) for x in v) if hasattr(v, "__len__") else round(v, 3))
                        except Exception:
                            pass
print("GLOW")
for ob in bpy.data.objects:
    if "Glow" in ob.name:
        print("  ", ob.name, tuple(round(v, 3) for v in ob.location), tuple(round(v, 3) for v in ob.dimensions))
