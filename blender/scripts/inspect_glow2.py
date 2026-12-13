import bpy

ob = bpy.data.objects.get("JVSL_Glow")
print("OBJ", ob, ob.data.materials[:] if ob else None)
if ob:
    for m in ob.data.materials:
        print("MAT", m.name if m else None)
        if m:
            for n in m.node_tree.nodes:
                print("NODE", n.type, n.name)
                for i in n.inputs:
                    try:
                        v = i.default_value
                        print("   in", i.name, tuple(round(x, 3) for x in v) if hasattr(v, "__len__") else round(v, 3))
                    except Exception:
                        pass
            for l in m.node_tree.links:
                print("LINK", l.from_node.name, l.from_socket.name, "->", l.to_node.name, l.to_socket.name)
