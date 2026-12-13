import bpy
import math

scene = bpy.context.scene

# --- cameras: look -Y with up +Z ---
for name in ("JVSL_Camera_43", "JVSL_Camera_169"):
    o = bpy.data.objects.get(name)
    if o:
        o.rotation_euler = (math.radians(90), 0, math.radians(180))

# --- EEVEE raytracing for glass/transmission ---
try:
    scene.eevee.use_raytracing = True
except Exception as ex:
    print("raytracing:", ex)

# --- glow disc: warmer, softer ---
g = bpy.data.objects.get("JVSL_Glow")
if g:
    gm = g.data.materials[0]
    bs = gm.node_tree.nodes["Principled BSDF"]
    bs.inputs["Emission Color"].default_value = (1.0, 0.72, 0.42, 1)
    bs.inputs["Emission Strength"].default_value = 1.4
    bs.inputs["Alpha"].default_value = 0.4
    g.data.materials[0].blend_method = 'BLEND'

# --- jelly: readable translucency ---
mj = bpy.data.materials.get("JVSL_Jelly")
if mj:
    b = mj.node_tree.nodes["Principled BSDF"]
    b.inputs["Transmission Weight"].default_value = 0.6
    b.inputs["Roughness"].default_value = 0.18

# --- orb glass ---
mo = bpy.data.materials.get("JVSL_OrbGlass")
if mo:
    b = mo.node_tree.nodes["Principled BSDF"]
    b.inputs["Transmission Weight"].default_value = 0.8
    b.inputs["Roughness"].default_value = 0.08
    b.inputs["Base Color"].default_value = (0.65, 0.55, 0.95, 1)

# --- bloom through 5.x compositor node group API ---
try:
    ng = bpy.data.node_groups.new("JVSL_Compositor", 'CompositorNodeTree')
    rl = ng.nodes.new("CompositorNodeRLayers")
    gl = ng.nodes.new("CompositorNodeGlare")
    gl.glare_type = 'BLOOM'
    gl.threshold = 0.8
    gl.size = 8
    out = ng.nodes.new("NodeGroupOutput")
    ng.interface.new_socket(name="Image", in_out='OUTPUT', socket_type='NodeSocketColor')
    ng.links.new(rl.outputs["Image"], gl.inputs[0])
    ng.links.new(gl.outputs[0], out.inputs[0])
    scene.compositing_node_group = ng
    scene.render.use_compositing = True
    print("compositor OK")
except Exception as ex:
    print("compositor skip:", ex)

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
