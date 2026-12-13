import bpy

for ob in sorted(bpy.data.objects, key=lambda o: o.name):
    if ob.type not in {'MESH', 'CURVE'}:
        continue
    if ob.name.startswith("JVSL_"):
        print(ob.name, "| loc", tuple(round(v, 2) for v in ob.location),
              "| dims", tuple(round(v, 2) for v in ob.dimensions))
