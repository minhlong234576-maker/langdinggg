import bpy

m = bpy.data.materials.get("JVSL_Glow")
print("GLOW MAT", m)
if m and m.use_nodes:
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
