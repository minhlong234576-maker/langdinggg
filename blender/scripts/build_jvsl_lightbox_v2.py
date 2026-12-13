# JellyVale Slime King — Upgraded 3D Illuminated Paper-Cut Lightbox (Blender 5.3 / Cycles)
# Faithful 3D mascot recreation + multi-layer twilight diorama + brushed-gold arch frame.
# Run:
#   & 'C:\Program Files\Blender Foundation\Blender 5.3\blender.exe' --background --factory-startup --python 'E:\new\langdinggg\blender\scripts\build_jvsl_lightbox_v2.py'

import bpy
import bmesh
import math
import os
import random
from mathutils import Vector, Euler, Matrix

OUT_DIR = r"E:\new\langdinggg\blender\renders"
BLEND_PATH = r"E:\new\langdinggg\blender\jellyvale_slime_lightbox.blend"
PUBLIC_MEDIA = r"E:\new\langdinggg\public\media"

os.makedirs(OUT_DIR, exist_ok=True)
os.makedirs(PUBLIC_MEDIA, exist_ok=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

# ============================================================================
# RENDER ENGINE & COLOR MANAGEMENT (Cycles + OIDN + AgX)
# ============================================================================
scene.render.engine = 'CYCLES'
scene.cycles.device = 'CPU'
# Try GPU if available (CUDA/OPTIX/HIP/METAL) for faster high-sample renders
try:
    prefs = bpy.context.preferences.addons['cycles'].preferences
    for backend in ('OPTIX', 'CUDA', 'HIP', 'ONEAPI'):
        try:
            prefs.compute_device_type = backend
            prefs.get_devices()
            gpu_found = False
            for d in prefs.devices:
                if d.type != 'CPU':
                    d.use = True
                    gpu_found = True
                else:
                    d.use = False
            if gpu_found:
                scene.cycles.device = 'GPU'
                print(f"[JVSL] Using Cycles GPU backend: {backend}")
                break
        except Exception:
            continue
except Exception as e:
    print(f"[JVSL] Cycles GPU probe skipped, using CPU: {e}")

scene.cycles.samples = 64
scene.cycles.use_adaptive_sampling = True
scene.cycles.adaptive_threshold = 0.02
scene.cycles.use_denoising = True
scene.cycles.max_bounces = 8
scene.cycles.diffuse_bounces = 4
scene.cycles.glossy_bounces = 4
scene.cycles.transmission_bounces = 8
scene.cycles.transparent_max_bounces = 8

try:
    scene.view_settings.view_transform = 'AgX'
    scene.view_settings.look = 'AgX - Punchy'
except Exception:
    scene.view_settings.view_transform = 'Standard'
scene.view_settings.exposure = 0.15
scene.view_settings.gamma = 1.0

# World background (deep twilight obsidian-violet)
world = bpy.data.worlds.new("JVSL_World")
scene.world = world
world.use_nodes = True
wnt = world.node_tree
bg = wnt.nodes.get("Background")
if bg:
    bg.inputs["Color"].default_value = (0.018, 0.010, 0.042, 1.0)
    bg.inputs["Strength"].default_value = 0.35

# ============================================================================
# COLLECTIONS
# ============================================================================
def get_col(name):
    c = bpy.data.collections.get(name)
    if c is None:
        c = bpy.data.collections.new(name)
        scene.collection.children.link(c)
    return c

COL_BG = get_col("JVSL_Background")
COL_SLIME = get_col("JVSL_Slime")
COL_FG = get_col("JVSL_Foreground")
COL_FRAME = get_col("JVSL_Frame")
COL_LIGHT = get_col("JVSL_Lights")

def link_obj(obj, col):
    for cc in list(obj.users_collection):
        cc.objects.unlink(obj)
    col.objects.link(obj)
    return obj

def shade_smooth(obj):
    if obj.type == 'MESH' and obj.data:
        for p in obj.data.polygons:
            p.use_smooth = True

def add_subsurf(obj, levels=2):
    mod = obj.modifiers.new("Subsurf", 'SUBSURF')
    mod.levels = levels
    mod.render_levels = levels
    return mod

def add_bevel(obj, width=0.015, segments=2):
    mod = obj.modifiers.new("Bevel", 'BEVEL')
    mod.width = width
    mod.segments = segments
    return mod

def set_bsdf_input(bsdf, name, value):
    inp = bsdf.inputs.get(name)
    if inp is not None:
        inp.default_value = value

# ============================================================================
# MATERIALS (PBR + Procedural Cosmic Shaders)
# ============================================================================
def make_pbr_mat(name, color, rough=0.45, metal=0.0, emis_color=None, emis=0.0,
                 coat=0.0, coat_rough=0.05, trans=0.0, ior=1.45, alpha=1.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes["Principled BSDF"]
    set_bsdf_input(bsdf, "Base Color", (*color, 1.0))
    set_bsdf_input(bsdf, "Roughness", rough)
    set_bsdf_input(bsdf, "Metallic", metal)
    set_bsdf_input(bsdf, "Coat Weight", coat)
    set_bsdf_input(bsdf, "Coat Roughness", coat_rough)
    set_bsdf_input(bsdf, "Transmission Weight", trans)
    set_bsdf_input(bsdf, "IOR", ior)
    set_bsdf_input(bsdf, "Alpha", alpha)
    if emis > 0.0:
        ec = emis_color if emis_color is not None else color
        set_bsdf_input(bsdf, "Emission Color", (*ec, 1.0))
        set_bsdf_input(bsdf, "Emission Strength", emis)
    return m

def make_cosmic_jelly_mat():
    """Translucent royal-blue/violet cosmic jelly with glossy clearcoat, Fresnel rim glow, and internal stardust."""
    m = bpy.data.materials.new("JVSL_CosmicJelly")
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")

    texco = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(texco.outputs["Generated"], sep.inputs[0])

    # Vertical gradient from deep royal-indigo bottom to vivid cosmic cobalt-violet top
    grad_ramp = nt.nodes.new("ShaderNodeValToRGB")
    grad_ramp.color_ramp.elements[0].position = 0.05
    grad_ramp.color_ramp.elements[0].color = (0.06, 0.05, 0.45, 1.0)
    e1 = grad_ramp.color_ramp.elements.new(0.48)
    e1.color = (0.12, 0.20, 0.82, 1.0)
    grad_ramp.color_ramp.elements[1].position = 0.95
    grad_ramp.color_ramp.elements[1].color = (0.28, 0.36, 0.96, 1.0)
    nt.links.new(sep.outputs["Z"], grad_ramp.inputs[0])

    # Fresnel rim glow (bright lavender-sky edge like anime/crystal jelly)
    lw = nt.nodes.new("ShaderNodeLayerWeight")
    lw.inputs["Blend"].default_value = 0.36
    rim_ramp = nt.nodes.new("ShaderNodeValToRGB")
    rim_ramp.color_ramp.elements[0].position = 0.30
    rim_ramp.color_ramp.elements[0].color = (0.02, 0.03, 0.16, 1.0)
    e_mid = rim_ramp.color_ramp.elements.new(0.72)
    e_mid.color = (0.28, 0.32, 0.98, 1.0)
    rim_ramp.color_ramp.elements[1].position = 0.96
    rim_ramp.color_ramp.elements[1].color = (0.72, 0.56, 1.0, 1.0)
    nt.links.new(lw.outputs["Facing"], rim_ramp.inputs[0])

    # Subtle internal cosmic star speckles via Voronoi
    vor = nt.nodes.new("ShaderNodeTexVoronoi")
    vor.inputs["Scale"].default_value = 34.0
    nt.links.new(texco.outputs["Object"], vor.inputs["Vector"])
    star_ramp = nt.nodes.new("ShaderNodeValToRGB")
    star_ramp.color_ramp.elements[0].position = 0.0
    star_ramp.color_ramp.elements[0].color = (0.95, 0.92, 1.0, 1.0)
    star_ramp.color_ramp.elements[1].position = 0.085
    star_ramp.color_ramp.elements[1].color = (0.0, 0.0, 0.0, 1.0)
    nt.links.new(vor.outputs["Distance"], star_ramp.inputs[0])

    # Combine rim glow + stardust into Emission Color
    mix_em = nt.nodes.new("ShaderNodeMix")
    mix_em.data_type = 'RGBA'
    mix_em.blend_type = 'ADD'
    mix_em.inputs["Factor"].default_value = 0.9
    nt.links.new(rim_ramp.outputs["Color"], mix_em.inputs["A"])
    nt.links.new(star_ramp.outputs["Color"], mix_em.inputs["B"])

    nt.links.new(grad_ramp.outputs["Color"], bsdf.inputs["Base Color"])
    set_bsdf_input(bsdf, "Roughness", 0.07)
    set_bsdf_input(bsdf, "IOR", 1.38)
    set_bsdf_input(bsdf, "Transmission Weight", 0.48)
    set_bsdf_input(bsdf, "Coat Weight", 1.0)
    set_bsdf_input(bsdf, "Coat Roughness", 0.025)
    set_bsdf_input(bsdf, "Coat IOR", 1.52)
    set_bsdf_input(bsdf, "Subsurface Weight", 0.28)
    set_bsdf_input(bsdf, "Subsurface Scale", 0.14)
    nt.links.new(mix_em.outputs["Result"], bsdf.inputs["Emission Color"])
    set_bsdf_input(bsdf, "Emission Strength", 0.65)

    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return m

def make_orb_bubble_mat():
    """Glossy translucent glowing cosmic orb bubble with bright Fresnel rim."""
    m = bpy.data.materials.new("JVSL_OrbBubble")
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    lw = nt.nodes.new("ShaderNodeLayerWeight")
    lw.inputs["Blend"].default_value = 0.45

    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.15
    ramp.color_ramp.elements[0].color = (0.28, 0.38, 0.95, 1.0)
    ramp.color_ramp.elements[1].position = 0.88
    ramp.color_ramp.elements[1].color = (0.85, 0.65, 1.0, 1.0)
    nt.links.new(lw.outputs["Facing"], ramp.inputs[0])

    alpha_ramp = nt.nodes.new("ShaderNodeValToRGB")
    alpha_ramp.color_ramp.elements[0].position = 0.0
    alpha_ramp.color_ramp.elements[0].color = (0.24, 0.24, 0.24, 1.0)
    alpha_ramp.color_ramp.elements[1].position = 0.85
    alpha_ramp.color_ramp.elements[1].color = (0.92, 0.92, 0.92, 1.0)
    nt.links.new(lw.outputs["Facing"], alpha_ramp.inputs[0])

    nt.links.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])
    nt.links.new(ramp.outputs["Color"], bsdf.inputs["Emission Color"])
    set_bsdf_input(bsdf, "Emission Strength", 1.35)
    set_bsdf_input(bsdf, "Roughness", 0.04)
    set_bsdf_input(bsdf, "Coat Weight", 1.0)
    set_bsdf_input(bsdf, "Coat Roughness", 0.02)
    nt.links.new(alpha_ramp.outputs["Color"], bsdf.inputs["Alpha"])
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return m

def make_radial_glow_mat(name, inner_col, outer_col, strength=2.2, falloff=0.92):
    """Soft radial emission plane with zero hard edges."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    mix_sh = nt.nodes.new("ShaderNodeMixShader")
    trans = nt.nodes.new("ShaderNodeBsdfTransparent")
    em = nt.nodes.new("ShaderNodeEmission")

    texco = nt.nodes.new("ShaderNodeTexCoord")
    vlen = nt.nodes.new("ShaderNodeVectorMath")
    vlen.operation = 'LENGTH'
    nt.links.new(texco.outputs["Object"], vlen.inputs[0])

    mr = nt.nodes.new("ShaderNodeMapRange")
    mr.clamp = True
    mr.interpolation_type = 'SMOOTHERSTEP'
    mr.inputs["From Min"].default_value = 0.0
    mr.inputs["From Max"].default_value = falloff
    mr.inputs["To Min"].default_value = 1.0
    mr.inputs["To Max"].default_value = 0.0
    nt.links.new(vlen.outputs["Value"], mr.inputs["Value"])

    col_ramp = nt.nodes.new("ShaderNodeValToRGB")
    col_ramp.color_ramp.elements[0].position = 0.0
    col_ramp.color_ramp.elements[0].color = (*outer_col, 1.0)
    col_ramp.color_ramp.elements[1].position = 1.0
    col_ramp.color_ramp.elements[1].color = (*inner_col, 1.0)
    nt.links.new(mr.outputs["Result"], col_ramp.inputs[0])

    nt.links.new(col_ramp.outputs["Color"], em.inputs["Color"])
    em.inputs["Strength"].default_value = strength

    nt.links.new(mr.outputs["Result"], mix_sh.inputs["Fac"])
    nt.links.new(trans.outputs["BSDF"], mix_sh.inputs[1])
    nt.links.new(em.outputs["Emission"], mix_sh.inputs[2])
    nt.links.new(mix_sh.outputs["Shader"], out.inputs["Surface"])
    return m

# Instantiate shared materials
MAT_JELLY = make_cosmic_jelly_mat()
MAT_ORB = make_orb_bubble_mat()
MAT_MINI_BUBBLE = make_orb_bubble_mat()
MAT_GOLD = make_pbr_mat("JVSL_GoldRoyal", (0.98, 0.74, 0.18), rough=0.16, metal=0.94,
                        emis_color=(1.0, 0.76, 0.20), emis=0.18, coat=0.5)
MAT_FRAME_GOLD = make_pbr_mat("JVSL_FrameGold", (0.96, 0.76, 0.26), rough=0.22, metal=0.88,
                              emis_color=(1.0, 0.80, 0.34), emis=0.55)
MAT_GEM_AMETHYST = make_pbr_mat("JVSL_GemAmethyst", (0.48, 0.06, 0.92), rough=0.05, metal=0.08,
                                emis_color=(0.56, 0.10, 0.98), emis=1.05, coat=1.0, trans=0.30, ior=1.55)
MAT_CROWN_ENAMEL = make_pbr_mat("JVSL_CrownEnamel", (0.16, 0.04, 0.38), rough=0.20, metal=0.18, coat=0.8)
MAT_CAPE_OUTER = make_pbr_mat("JVSL_CapeOuter", (0.10, 0.03, 0.26), rough=0.58, metal=0.04)
MAT_CAPE_INNER = make_pbr_mat("JVSL_CapeInner", (0.28, 0.08, 0.66), rough=0.45,
                              emis_color=(0.34, 0.10, 0.72), emis=0.18)
MAT_HALO = make_pbr_mat("JVSL_HaloCosmic", (0.58, 0.28, 1.0), rough=0.12,
                        emis_color=(0.64, 0.32, 1.0), emis=2.8, alpha=0.82)
MAT_ORB_RING = make_pbr_mat("JVSL_OrbRing", (0.68, 0.38, 1.0), rough=0.1,
                            emis_color=(0.74, 0.42, 1.0), emis=3.2, alpha=0.88)
MAT_PIXEL_CROWN = make_pbr_mat("JVSL_PixelCrown", (0.98, 0.88, 1.0), rough=0.1,
                               emis_color=(0.98, 0.84, 1.0), emis=5.5)

# Face materials
MAT_EYE_DARK = make_pbr_mat("JVSL_EyeDark", (0.04, 0.02, 0.16), rough=0.06, coat=1.0, coat_rough=0.02)
MAT_EYE_IRIS = make_pbr_mat("JVSL_EyeIris", (0.32, 0.36, 0.98), rough=0.1,
                            emis_color=(0.40, 0.44, 1.0), emis=1.5)
MAT_EYE_IRIS_LO = make_pbr_mat("JVSL_EyeIrisLow", (0.58, 0.45, 1.0), rough=0.1,
                               emis_color=(0.65, 0.52, 1.0), emis=2.4)
MAT_WHITE_GLOW = make_pbr_mat("JVSL_WhiteSparkle", (1.0, 1.0, 1.0), rough=0.05,
                              emis_color=(1.0, 0.98, 1.0), emis=3.2)
MAT_CHEEK = make_pbr_mat("JVSL_CheekPink", (0.98, 0.36, 0.68), rough=0.35,
                         emis_color=(1.0, 0.40, 0.70), emis=0.85)
MAT_MOUTH_DARK = make_pbr_mat("JVSL_MouthDark", (0.28, 0.05, 0.22), rough=0.25)
MAT_TONGUE = make_pbr_mat("JVSL_TonguePink", (0.98, 0.38, 0.62), rough=0.25,
                          emis_color=(1.0, 0.42, 0.66), emis=0.55)
MAT_INNER_BUBBLE = make_pbr_mat("JVSL_InnerBubble", (0.75, 0.88, 1.0), rough=0.05,
                                emis_color=(0.68, 0.82, 1.0), emis=1.3, alpha=0.55)

# Diorama & crystal materials
MAT_CRYSTAL_MAIN = make_pbr_mat("JVSL_CrystalMain", (0.64, 0.32, 0.98), rough=0.10,
                                emis_color=(0.66, 0.32, 1.0), emis=0.95, coat=1.0, trans=0.45, ior=1.54)
MAT_CRYSTAL_PINK = make_pbr_mat("JVSL_CrystalPink", (0.92, 0.44, 0.86), rough=0.12,
                                emis_color=(0.95, 0.46, 0.88), emis=0.85, coat=1.0, trans=0.38, ior=1.54)
MAT_CRYSTAL_DEEP = make_pbr_mat("JVSL_CrystalDeep", (0.36, 0.16, 0.78), rough=0.14,
                                emis_color=(0.44, 0.20, 0.88), emis=0.55, coat=0.9, trans=0.30, ior=1.54)
MAT_SAKURA_PETAL = make_pbr_mat("JVSL_SakuraPetal", (0.98, 0.62, 0.82), rough=0.35,
                                emis_color=(1.0, 0.64, 0.84), emis=1.2)
MAT_FRAME_WOOD = make_pbr_mat("JVSL_FrameWood", (0.045, 0.028, 0.095), rough=0.72, metal=0.05)

# ============================================================================
# GEOMETRY HELPERS
# ============================================================================
def create_uvsphere(name, loc, scale=(1, 1, 1), rot=(0, 0, 0), r=1.0, u=48, v=32, col=COL_SLIME, mat=None):
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=u, v_segments=v, radius=r)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    o.location = loc
    o.scale = scale
    o.rotation_euler = rot
    if mat:
        o.data.materials.append(mat)
    shade_smooth(o)
    link_obj(o, col)
    return o

def create_cube(name, loc, scale=(1, 1, 1), rot=(0, 0, 0), col=COL_BG, mat=None, bevel=0.0):
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    o.location = loc
    o.scale = scale
    o.rotation_euler = rot
    if mat:
        o.data.materials.append(mat)
    if bevel > 0:
        add_bevel(o, width=bevel, segments=2)
    link_obj(o, col)
    return o

def create_cone(name, loc, r1=1.0, r2=0.0, d=1.0, seg=24, rot=(0, 0, 0), col=COL_BG, mat=None, smooth=True):
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r1, radius2=r2, depth=d)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    o.location = loc
    o.rotation_euler = rot
    if mat:
        o.data.materials.append(mat)
    if smooth:
        shade_smooth(o)
    link_obj(o, col)
    return o

def create_curve_tube(name, points, bevel_depth=0.03, col=COL_SLIME, mat=None, cyclic=False, res=16):
    cd = bpy.data.curves.new(name + "_curve", 'CURVE')
    cd.dimensions = '3D'
    cd.resolution_u = res
    cd.bevel_depth = bevel_depth
    cd.bevel_resolution = 8
    cd.use_fill_caps = True
    sp = cd.splines.new('NURBS')
    sp.points.add(len(points) - 1)
    for i, p in enumerate(points):
        sp.points[i].co = (p[0], p[1], p[2], 1.0)
    sp.use_cyclic_u = cyclic
    if not cyclic:
        sp.use_endpoint_u = True
    sp.order_u = min(4, len(points))
    o = bpy.data.objects.new(name, cd)
    if mat:
        o.data.materials.append(mat)
    link_obj(o, col)
    return o

def create_diamond_gem(name, loc, scale=(0.12, 0.06, 0.16), rot=(0, 0, 0), col=COL_SLIME, mat=MAT_GEM_AMETHYST):
    """Faceted 3D rhombus/diamond crystal gem (flat-shaded facets for sparkling reflections)."""
    me = bpy.data.meshes.new(name)
    verts = [
        (0, 0, 1.0),     # top
        (0.72, 0, 0.0),  # right
        (0, 0, -1.0),    # bottom
        (-0.72, 0, 0.0), # left
        (0, 1.0, 0.0),   # front peak
        (0, -0.5, 0.0),  # back
    ]
    faces = [
        (0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4),
        (1, 0, 5), (2, 1, 5), (3, 2, 5), (0, 3, 5),
    ]
    me.from_pydata(verts, [], faces)
    me.update()
    o = bpy.data.objects.new(name, me)
    o.location = loc
    o.scale = scale
    o.rotation_euler = rot
    if mat:
        o.data.materials.append(mat)
    link_obj(o, col)
    return o

def create_star_4pt(name, loc, r_outer=0.10, r_inner=0.028, thickness=0.025, rot=(0, 0, 0), col=COL_SLIME, mat=MAT_GOLD):
    """Crisp 4-pointed star charm/sparkle mesh."""
    me = bpy.data.meshes.new(name)
    verts = []
    for i in range(8):
        ang = i * math.pi / 4.0
        r = r_outer if i % 2 == 0 else r_inner
        verts.append((r * math.cos(ang), 0.0, r * math.sin(ang)))
    verts.append((0.0, thickness, 0.0))   # 8: front center
    verts.append((0.0, -thickness, 0.0))  # 9: back center
    faces = []
    for i in range(8):
        j = (i + 1) % 8
        faces.append((i, j, 8))
        faces.append((j, i, 9))
    me.from_pydata(verts, [], faces)
    me.update()
    o = bpy.data.objects.new(name, me)
    o.location = loc
    o.rotation_euler = rot
    if mat:
        o.data.materials.append(mat)
    link_obj(o, col)
    return o

def create_crystal_pillar(name, loc, radius=0.22, height=1.1, tip_h=0.35, rot=(0, 0, 0), col=COL_FG, mat=MAT_CRYSTAL_MAIN):
    """Hexagonal pointed amethyst crystal pillar with crisp faceted pyramid tip."""
    me = bpy.data.meshes.new(name)
    sides = 6
    verts = []
    # bottom ring
    for i in range(sides):
        a = i * 2 * math.pi / sides
        verts.append((radius * math.cos(a), radius * math.sin(a), 0.0))
    # shoulder ring (slightly tapered)
    for i in range(sides):
        a = i * 2 * math.pi / sides
        verts.append((radius * 0.92 * math.cos(a), radius * 0.92 * math.sin(a), height))
    # tip vertex
    verts.append((0.0, 0.0, height + tip_h))
    tip_idx = 2 * sides
    faces = []
    # bottom cap
    faces.append(tuple(reversed(range(sides))))
    # sides + tip
    for i in range(sides):
        j = (i + 1) % sides
        faces.append((i, j, sides + j, sides + i))
        faces.append((sides + i, sides + j, tip_idx))
    me.from_pydata(verts, [], faces)
    me.update()
    o = bpy.data.objects.new(name, me)
    o.location = loc
    o.rotation_euler = rot
    if mat:
        o.data.materials.append(mat)
    add_bevel(o, width=0.012, segments=2)
    link_obj(o, col)
    return o

# ============================================================================
# COORDINATE SYSTEM (Camera at +Y looking toward -Y, X right, Z up)
# Note: Cameras have normal orientation (no X-mirror hack!) so X > 0 is viewer's RIGHT!
# Wait: Camera at (0, +Y, 0) looking at (0, 0, 0) with rotation_euler = (pi/2, 0, 0):
#   Local +X = World +X (RIGHT on screen!)
#   Local +Y = World +Z (UP on screen!)
#   Local -Z = World -Y (FORWARD into scene!)
# That's 100% natural, zero mirroring!
# ============================================================================

Y_SKY    = -2.65
Y_CASTLE2 = -2.25
Y_CASTLE1 = -2.02
Y_HILLB  = -1.85
Y_HILLF  = -1.62
Y_SLIME  = -0.95
Y_FG     = -0.42
Y_FRAME  = -0.05

# ============================================================================
# 1. BACKGROUND SKY, MOON, STARS & LAYERED TWILIGHT DIORAMA
# ============================================================================
sky_me = bpy.data.meshes.new("JVSL_Sky_mesh")
sky_me.from_pydata([(-6.5, 0, -4.2), (6.5, 0, -4.2), (6.5, 0, 4.2), (-6.5, 0, 4.2)], [], [(0, 1, 2, 3)])
sky = bpy.data.objects.new("JVSL_Sky", sky_me)
sky.location = (0, Y_SKY, 0)
link_obj(sky, COL_BG)

msky = bpy.data.materials.new("JVSL_SkyGrad")
msky.use_nodes = True
nt = msky.node_tree
nt.nodes.clear()
out = nt.nodes.new("ShaderNodeOutputMaterial")
em = nt.nodes.new("ShaderNodeEmission")
texco = nt.nodes.new("ShaderNodeTexCoord")
sep = nt.nodes.new("ShaderNodeSeparateXYZ")
ramp = nt.nodes.new("ShaderNodeValToRGB")
nt.links.new(texco.outputs["Generated"], sep.inputs[0])
nt.links.new(sep.outputs["Z"], ramp.inputs[0])
ramp.color_ramp.elements[0].position = 0.0
ramp.color_ramp.elements[0].color = (0.14, 0.06, 0.30, 1.0)
for pos, c_ in [
    (0.28, (0.76, 0.44, 0.62)),   # warm twilight rose-peach horizon
    (0.45, (0.42, 0.24, 0.68)),   # royal lavender mid-sky
    (0.70, (0.15, 0.08, 0.36)),   # deep amethyst upper sky
    (1.00, (0.045, 0.025, 0.14)), # midnight obsidian zenith
]:
    e = ramp.color_ramp.elements.new(pos)
    e.color = (*c_, 1.0)
nt.links.new(ramp.outputs["Color"], em.inputs["Color"])
em.inputs["Strength"].default_value = 1.65
nt.links.new(em.outputs["Emission"], out.inputs["Surface"])
sky.data.materials.append(msky)

# Soft warm-lavender backlight glow behind slime & castle
def create_glow_plane(name, loc, size, mat, col=COL_BG):
    me = bpy.data.meshes.new(name)
    me.from_pydata([(-1, 0, -1), (1, 0, -1), (1, 0, 1), (-1, 0, 1)], [], [(0, 1, 2, 3)])
    o = bpy.data.objects.new(name, me)
    o.location = loc
    o.scale = (size, 1.0, size)
    o.data.materials.append(mat)
    link_obj(o, col)
    return o

mat_back_glow = make_radial_glow_mat("JVSL_BackGlow", (1.0, 0.78, 0.56), (0.62, 0.32, 0.92), strength=1.8, falloff=0.95)
create_glow_plane("JVSL_BackGlow", (0.0, Y_SKY + 0.06, -0.15), 3.4, mat_back_glow)

# True Crescent Moon (upper right, X > 0)
def create_crescent_moon(name, loc, r_out=0.42, r_in=0.35, offset_x=-0.18, offset_z=0.11, segs=64, col=COL_BG):
    """True razor-sharp crescent moon built as a clean quad strip (no concave n-gon artifacts)."""
    d = math.hypot(offset_x, offset_z)
    a = (r_out**2 - r_in**2 + d**2) / (2 * d)
    h = math.sqrt(max(r_out**2 - a**2, 1e-6))
    xm = a * offset_x / d
    zm = a * offset_z / d
    rx = -offset_z * (h / d)
    rz = offset_x * (h / d)
    p1 = (xm + rx, zm + rz)
    p2 = (xm - rx, zm - rz)

    def arc_pts(cx, cz, r, start_p, end_p, want_inside_other, ox, oz, orad):
        a1 = math.atan2(start_p[1] - cz, start_p[0] - cx)
        a2 = math.atan2(end_p[1] - cz, end_p[0] - cx)
        a2_ccw = a2 if a2 > a1 else a2 + 2 * math.pi
        mid_ccw = 0.5 * (a1 + a2_ccw)
        mx = cx + r * math.cos(mid_ccw)
        mz = cz + r * math.sin(mid_ccw)
        is_inside = math.hypot(mx - ox, mz - oz) < orad
        if is_inside == want_inside_other:
            a_end = a2_ccw
        else:
            a_end = a2 if a2 < a1 else a2 - 2 * math.pi
        return [(cx + r * math.cos(a1 + (a_end - a1) * i / segs), 0.0,
                 cz + r * math.sin(a1 + (a_end - a1) * i / segs)) for i in range(segs + 1)]

    # Both arcs sweep from p1 -> p2 so outer[i] pairs directly with inner[i]!
    outer_pts = arc_pts(0.0, 0.0, r_out, p1, p2, False, offset_x, offset_z, r_in)
    inner_pts = arc_pts(offset_x, offset_z, r_in, p1, p2, True, 0.0, 0.0, r_out)

    me = bpy.data.meshes.new(name)
    verts = outer_pts + inner_pts
    n = segs + 1
    faces = []
    for i in range(segs):
        if i == 0:
            faces.append((0, 1, n + 1))
        elif i == segs - 1:
            faces.append((i, i + 1, n + i))
        else:
            faces.append((i, i + 1, n + i + 1, n + i))
    me.from_pydata(verts, [], faces)
    me.update()
    o = bpy.data.objects.new(name, me)
    o.location = loc
    m_moon = make_pbr_mat("JVSL_MoonGold", (1.0, 0.92, 0.68), rough=0.2,
                          emis_color=(1.0, 0.91, 0.62), emis=4.0)
    o.data.materials.append(m_moon)
    link_obj(o, col)
    return o

moon_loc = (-1.85, Y_SKY + 0.14, 1.48)
create_crescent_moon("JVSL_Moon", moon_loc, r_out=0.40, r_in=0.35, offset_x=-0.17, offset_z=0.10)
mat_moon_halo = make_radial_glow_mat("JVSL_MoonHalo", (1.0, 0.92, 0.65), (0.78, 0.54, 1.0), strength=2.0, falloff=0.95)
create_glow_plane("JVSL_MoonHalo", (moon_loc[0] + 0.04, Y_SKY + 0.10, moon_loc[2] - 0.02), 1.35, mat_moon_halo)

# Starfield + 4-point twinkling stars
random.seed(42)
mat_star_warm = make_pbr_mat("JVSL_StarWarm", (1.0, 0.96, 0.82), emis_color=(1.0, 0.95, 0.78), emis=5.5)
mat_star_cool = make_pbr_mat("JVSL_StarCool", (0.82, 0.88, 1.0), emis_color=(0.78, 0.85, 1.0), emis=5.0)
for i in range(52):
    sx = random.uniform(-3.4, 3.4)
    sz = random.uniform(0.15, 2.25)
    if math.hypot(sx - moon_loc[0], sz - moon_loc[2]) < 0.72:
        continue
    sy = Y_SKY + 0.16 + random.uniform(0.0, 0.06)
    st_mat = mat_star_warm if i % 3 != 0 else mat_star_cool
    if i % 7 == 0:
        r_s = random.uniform(0.055, 0.095)
        create_star_4pt(f"JVSL_Star4_{i:02d}", (sx, sy, sz), r_outer=r_s, r_inner=r_s * 0.22,
                        thickness=0.01, col=COL_BG, mat=st_mat)
    else:
        r_s = random.uniform(0.012, 0.028)
        create_uvsphere(f"JVSL_Star_{i:02d}", (sx, sy, sz), r=r_s, u=10, v=8, col=COL_BG, mat=st_mat)

# Layered Paper-Cut Castle Silhouettes (Left & Right fairy-tale spires + glowing windows)
mat_castle_far = make_pbr_mat("JVSL_CastleFar", (0.20, 0.11, 0.42), rough=0.82)
mat_castle_near = make_pbr_mat("JVSL_CastleNear", (0.14, 0.07, 0.32), rough=0.80)
mat_win = make_pbr_mat("JVSL_WindowGold", (1.0, 0.86, 0.44), emis_color=(1.0, 0.85, 0.40), emis=5.2)

def build_tower(prefix, x, y, base_z, w, h, roof_h, mat_body, windows=None):
    create_cube(f"{prefix}_Body", (x, y, base_z + h / 2), (w, 0.20, h), col=COL_BG, mat=mat_body, bevel=0.012)
    create_cone(f"{prefix}_Roof", (x, y, base_z + h + roof_h / 2), r1=w * 0.76, r2=0.0, d=roof_h,
                seg=4, rot=(0, 0, math.pi / 4), col=COL_BG, mat=mat_body, smooth=False)
    # Tiny spire finial
    create_cone(f"{prefix}_Spire", (x, y, base_z + h + roof_h + 0.10), r1=0.025, r2=0.0, d=0.22,
                seg=8, col=COL_BG, mat=mat_body)
    if windows:
        for idx, (wx, wz) in enumerate(windows):
            create_cube(f"{prefix}_Win{idx}", (x + wx, y + 0.115, wz), (0.085, 0.02, 0.16),
                        col=COL_BG, mat=mat_win, bevel=0.008)

# Left Castle Cluster
build_tower("JVSL_CastleL1", -2.65, Y_CASTLE1, -1.75, 0.56, 1.75, 0.72, mat_castle_near,
            windows=[(0.0, -0.45), (0.0, -0.90)])
build_tower("JVSL_CastleL2", -2.02, Y_CASTLE2, -1.75, 0.48, 2.28, 0.80, mat_castle_far,
            windows=[(0.0, 0.05), (0.0, -0.50)])
build_tower("JVSL_CastleL3", -1.46, Y_CASTLE2 - 0.06, -1.75, 0.36, 1.55, 0.55, mat_castle_far,
            windows=[(0.0, -0.60)])
# Connecting wall
create_cube("JVSL_CastleL_Wall", (-2.15, Y_CASTLE1 - 0.04, -1.15), (1.35, 0.16, 0.95),
            col=COL_BG, mat=mat_castle_near)

# Right Castle Cluster
build_tower("JVSL_CastleR1", 2.08, Y_CASTLE2, -1.75, 0.50, 2.05, 0.74, mat_castle_far,
            windows=[(0.0, -0.15), (0.0, -0.65)])
build_tower("JVSL_CastleR2", 2.68, Y_CASTLE1, -1.75, 0.56, 1.58, 0.66, mat_castle_near,
            windows=[(0.0, -0.58)])
create_cube("JVSL_CastleR_Wall", (2.35, Y_CASTLE1 - 0.04, -1.25), (1.15, 0.16, 0.85),
            col=COL_BG, mat=mat_castle_near)

# Paper-cut layered hills (extruded with Solidify so they cast lush depth shadows)
def create_paper_hill(name, y, base_z, amp1, amp2, freq1, freq2, phase, color):
    me = bpy.data.meshes.new(name)
    N = 96
    x0, x1 = -4.6, 4.6
    top, bot = [], []
    for i in range(N + 1):
        x = x0 + (x1 - x0) * i / N
        z = (base_z
             + amp1 * math.sin(x * freq1 + phase)
             + amp2 * math.cos(x * freq2 + phase * 1.7)
             + 0.18 * (abs(x) / 4.2) ** 1.6)  # gently rises at edges to frame the slime!
        top.append((x, 0.0, z))
        bot.append((x, 0.0, -3.5))
    faces = [(i, i + 1, (N + 1) + i + 1, (N + 1) + i) for i in range(N)]
    me.from_pydata(top + bot, [], faces)
    me.update()
    o = bpy.data.objects.new(name, me)
    o.location = (0, y, 0)
    o.data.materials.append(make_pbr_mat(f"JVSL_{name}_Mat", color, rough=0.82))
    sol = o.modifiers.new("Solidify", 'SOLIDIFY')
    sol.thickness = 0.08
    sol.offset = 0.0
    link_obj(o, COL_BG)
    return o

create_paper_hill("HillBack", Y_HILLB, -0.78, 0.18, 0.10, 1.05, 2.3, 0.6, (0.16, 0.08, 0.36))
create_paper_hill("HillFront", Y_HILLF, -1.06, 0.22, 0.09, 0.85, 1.9, 2.1, (0.11, 0.055, 0.26))

# ============================================================================
# 2. THE JELLYVALE SLIME KING MASCOT (FAITHFUL TO REFERENCE)
# ============================================================================
# Root empty so the entire mascot can be nudged cleanly
slime_root = bpy.data.objects.new("JVSL_SlimeRoot", None)
slime_root.location = (0.12, Y_SLIME, -0.22)
link_obj(slime_root, COL_SLIME)

def parent_to(obj, parent):
    obj.parent = parent
    return obj

# --- 2A. Pedestal (Glowing twilight rune plinth) ---
ped_bot = create_cone("JVSL_Pedestal_Base", (0.0, 0.0, -1.46), r1=1.42, r2=1.28, d=0.14, seg=64,
                      col=COL_SLIME, mat=make_pbr_mat("JVSL_PedBase", (0.14, 0.06, 0.34), rough=0.45, metal=0.15))
ped_bot.scale = (1.0, 0.65, 1.0)
parent_to(ped_bot, slime_root)

ped_top = create_cone("JVSL_Pedestal_Top", (0.0, 0.0, -1.36), r1=1.18, r2=1.12, d=0.08, seg=64,
                      col=COL_SLIME, mat=make_pbr_mat("JVSL_PedTop", (0.28, 0.14, 0.62), rough=0.35,
                                                      emis_color=(0.35, 0.18, 0.78), emis=0.35))
ped_top.scale = (1.0, 0.62, 1.0)
parent_to(ped_top, slime_root)

# Thin glowing ring around pedestal
ped_ring_pts = [(1.17 * math.cos(a), 0.73 * math.sin(a), -1.33) for a in [i * 2 * math.pi / 48 for i in range(48)]]
ped_ring = create_curve_tube("JVSL_Pedestal_Ring", ped_ring_pts, bevel_depth=0.016, col=COL_SLIME,
                             mat=MAT_HALO, cyclic=True)
parent_to(ped_ring, slime_root)

# --- 2B. Sculpted Organic Chubby Jelly Body (Head + Lower Belly + Cute Feet + Arms) ---
# Head: big soft round-squishy dome
head = create_uvsphere("JVSL_SlimeHead", (0.0, 0.0, 0.24), scale=(1.04, 0.88, 0.90), r=0.88,
                       u=64, v=48, col=COL_SLIME, mat=MAT_JELLY)
parent_to(head, slime_root)

# Lower belly/body peeking below cape
belly = create_uvsphere("JVSL_SlimeBelly", (0.0, -0.02, -0.68), scale=(0.86, 0.76, 0.74), r=0.84,
                        u=64, v=48, col=COL_SLIME, mat=MAT_JELLY)
parent_to(belly, slime_root)

# Two cute round jelly feet peeking at the bottom
foot_l = create_uvsphere("JVSL_FootL", (-0.36, 0.16, -1.16), scale=(0.34, 0.28, 0.22), r=1.0,
                         u=32, v=24, col=COL_SLIME, mat=MAT_JELLY)
foot_l.rotation_euler = (0.0, -0.15, 0.25)
parent_to(foot_l, slime_root)

foot_r = create_uvsphere("JVSL_FootR", (0.34, 0.22, -1.20), scale=(0.36, 0.30, 0.20), r=1.0,
                         u=32, v=24, col=COL_SLIME, mat=MAT_JELLY)
foot_r.rotation_euler = (0.0, 0.10, -0.20)
parent_to(foot_r, slime_root)

# Cute left arm resting on front-left belly (viewer's left = +X)
arm_l = create_uvsphere("JVSL_ArmL", (0.54, 0.44, -0.58), scale=(0.24, 0.20, 0.30), r=1.0,
                        u=32, v=24, col=COL_SLIME, mat=MAT_JELLY)
arm_l.rotation_euler = (0.25, 0.45, 0.35)
parent_to(arm_l, slime_root)

# Cute right arm raised gracefully to hold the glowing cosmic orb! (viewer's right = -X)
arm_r = create_uvsphere("JVSL_ArmR", (-0.88, 0.26, -0.12), scale=(0.24, 0.22, 0.44), r=1.0,
                        u=36, v=24, col=COL_SLIME, mat=MAT_JELLY)
arm_r.rotation_euler = (0.18, 0.62, -0.25)
parent_to(arm_r, slime_root)

# Internal air bubbles inside the translucent belly & head
inner_bubbles = [
    (-0.22, 0.48, -0.78, 0.085),
    (0.18, 0.52, -0.68, 0.070),
    (0.02, 0.56, -0.92, 0.055),
    (-0.42, 0.36, -0.95, 0.060),
    (0.38, 0.42, -0.86, 0.095),
    (0.48, 0.34, -0.58, 0.050),
    (-0.68, 0.38, 0.52, 0.075),
    (-0.52, 0.50, 0.72, 0.055),
    (0.55, 0.44, 0.65, 0.050),
]
for idx, (bx, by, bz, br) in enumerate(inner_bubbles):
    b = create_uvsphere(f"JVSL_InnerBubble_{idx:02d}", (bx, by, bz), r=br, u=20, v=14,
                        col=COL_SLIME, mat=MAT_INNER_BUBBLE)
    parent_to(b, slime_root)

# --- 2C. Expressive Cute Winking Face (hugging front of head smoothly) ---
# Head front surface at z=0.24 is around y = 0.88*0.88 = 0.774
FY = 0.765

# Left Eye (big starry cosmic oval, viewer's left -> +X)
eye_l = create_uvsphere("JVSL_EyeL_Base", (0.33, FY, 0.22), scale=(0.205, 0.085, 0.235), r=1.0,
                        u=36, v=24, col=COL_SLIME, mat=MAT_EYE_DARK)
eye_l.rotation_euler = (0.0, 0.0, -0.16)
parent_to(eye_l, slime_root)

# Glowing violet-blue iris crescent inside left eye
eye_iris = create_uvsphere("JVSL_EyeL_Iris", (0.32, FY + 0.048, 0.17), scale=(0.145, 0.055, 0.155), r=1.0,
                           u=28, v=20, col=COL_SLIME, mat=MAT_EYE_IRIS)
eye_iris.rotation_euler = (0.0, 0.0, -0.16)
parent_to(eye_iris, slime_root)

eye_iris_lo = create_uvsphere("JVSL_EyeL_IrisGlow", (0.31, FY + 0.068, 0.11), scale=(0.095, 0.04, 0.075), r=1.0,
                              u=24, v=16, col=COL_SLIME, mat=MAT_EYE_IRIS_LO)
parent_to(eye_iris_lo, slime_root)

# Big + medium white eye sparkles
sp1 = create_uvsphere("JVSL_EyeL_Spark1", (0.39, FY + 0.088, 0.31), scale=(0.068, 0.035, 0.072), r=1.0,
                      u=18, v=14, col=COL_SLIME, mat=MAT_WHITE_GLOW)
parent_to(sp1, slime_root)

sp2 = create_uvsphere("JVSL_EyeL_Spark2", (0.23, FY + 0.085, 0.14), scale=(0.032, 0.025, 0.032), r=1.0,
                      u=14, v=10, col=COL_SLIME, mat=MAT_WHITE_GLOW)
parent_to(sp2, slime_root)

sp3 = create_uvsphere("JVSL_EyeL_Spark3", (0.37, FY + 0.086, 0.19), scale=(0.020, 0.020, 0.020), r=1.0,
                      u=12, v=8, col=COL_SLIME, mat=MAT_WHITE_GLOW)
parent_to(sp3, slime_root)

# Cute tiny outer eyelash on left eye
lash_l = create_curve_tube("JVSL_EyeL_Lash", [
    (0.50, FY - 0.04, 0.30),
    (0.55, FY - 0.06, 0.34),
    (0.59, FY - 0.09, 0.37),
], bevel_depth=0.022, col=COL_SLIME, mat=MAT_EYE_DARK)
parent_to(lash_l, slime_root)

# Subtle cute eyebrows above eyes
brow_l = create_curve_tube("JVSL_BrowL", [
    (0.46, FY - 0.06, 0.56),
    (0.34, FY - 0.02, 0.61),
    (0.22, FY - 0.03, 0.58),
], bevel_depth=0.014, col=COL_SLIME, mat=MAT_EYE_DARK)
parent_to(brow_l, slime_root)

brow_r = create_curve_tube("JVSL_BrowR", [
    (-0.24, FY - 0.03, 0.57),
    (-0.36, FY - 0.02, 0.60),
    (-0.47, FY - 0.07, 0.54),
], bevel_depth=0.014, col=COL_SLIME, mat=MAT_EYE_DARK)
parent_to(brow_r, slime_root)

# Right Eye: Smooth rounded winking '<' curve (viewer's right -> -X)
wink = create_curve_tube("JVSL_EyeR_Wink", [
    (-0.49, FY - 0.07, 0.38),
    (-0.38, FY + 0.01, 0.31),
    (-0.28, FY + 0.05, 0.24),
    (-0.39, FY + 0.01, 0.16),
    (-0.51, FY - 0.08, 0.11),
], bevel_depth=0.032, col=COL_SLIME, mat=MAT_EYE_DARK)
parent_to(wink, slime_root)

# Cute Open Happy Cat-Smile Mouth
mouth_bg = create_uvsphere("JVSL_Mouth_Bg", (-0.04, FY + 0.02, 0.06), scale=(0.145, 0.06, 0.145), r=1.0,
                           u=28, v=20, col=COL_SLIME, mat=MAT_MOUTH_DARK)
parent_to(mouth_bg, slime_root)

tongue = create_uvsphere("JVSL_Mouth_Tongue", (-0.04, FY + 0.045, 0.02), scale=(0.125, 0.055, 0.115), r=1.0,
                         u=24, v=18, col=COL_SLIME, mat=MAT_TONGUE)
parent_to(tongue, slime_root)

# Cute 'w' upper lip curve over mouth
lip = create_curve_tube("JVSL_Mouth_Lip", [
    (0.12, FY + 0.05, 0.15),
    (0.04, FY + 0.075, 0.115),
    (-0.04, FY + 0.08, 0.155),
    (-0.12, FY + 0.07, 0.115),
    (-0.20, FY + 0.04, 0.155),
], bevel_depth=0.018, col=COL_SLIME, mat=MAT_EYE_DARK)
parent_to(lip, slime_root)

# Rosy Blush Cheeks + crisp white diagonal anime dashes (//)
cheek_l = create_uvsphere("JVSL_CheekL", (-0.54, FY - 0.10, 0.00), scale=(0.135, 0.05, 0.072), r=1.0,
                          u=24, v=16, col=COL_SLIME, mat=MAT_CHEEK)
cheek_l.rotation_euler = (0.0, 0.0, 0.36)
parent_to(cheek_l, slime_root)

cheek_r = create_uvsphere("JVSL_CheekR", (0.56, FY - 0.11, -0.01), scale=(0.135, 0.05, 0.072), r=1.0,
                          u=24, v=16, col=COL_SLIME, mat=MAT_CHEEK)
cheek_r.rotation_euler = (0.0, 0.0, -0.36)
parent_to(cheek_r, slime_root)

for side, cx, sgn in [("L", -0.54, 1), ("R", 0.56, -1)]:
    for j, dx in enumerate((-0.032, 0.032)):
        dash = create_curve_tube(f"JVSL_CheekDash_{side}{j}", [
            (cx + dx - 0.015, FY - 0.06, -0.025),
            (cx + dx + 0.015, FY - 0.06, 0.022),
        ], bevel_depth=0.009, col=COL_SLIME, mat=MAT_WHITE_GLOW)
        parent_to(dash, slime_root)

# --- 2D. Royal Sculpted 3D Golden Crown with Amethyst Diamond Gems ---
crown_root = bpy.data.objects.new("JVSL_CrownRoot", None)
crown_root.location = (0.28, 0.12, 0.98)
crown_root.rotation_euler = (0.14, 0.28, 0.10)  # adorable royal tilt to viewer's left (+X)!
link_obj(crown_root, COL_SLIME)
parent_to(crown_root, slime_root)

def build_royal_crown():
    # Outer gold band + 5 flared jagged peaks
    N_ring = 40
    R_bot = 0.42
    R_top = 0.52
    H_base = 0.12
    H_valley = 0.28
    H_peak_main = 0.54
    H_peak_side = 0.44

    # 1. Smooth gold base ring torus
    ring_pts = [(R_bot * math.cos(a), R_bot * math.sin(a), 0.0) for a in [i * 2 * math.pi / 48 for i in range(48)]]
    band = create_curve_tube("JVSL_Crown_BaseBand", ring_pts, bevel_depth=0.048, col=COL_SLIME, mat=MAT_GOLD, cyclic=True)
    parent_to(band, crown_root)

    # 2. Purple royal enamel crown body (flared jagged wall)
    me_en = bpy.data.meshes.new("JVSL_Crown_Enamel")
    bm = bmesh.new()
    bot_v, top_v = [], []
    peaks = 5
    for i in range(N_ring):
        a = i * 2 * math.pi / N_ring - math.pi / 2.0  # put peak 0 right in front (+Y? Wait: +Y is front -> pi/2!)
        a = i * 2 * math.pi / N_ring + math.pi / 2.0
        # triangle wave for 5 sharp peaks
        phase = ((i / N_ring) * peaks) % 1.0
        tri = 1.0 - abs(2.0 * phase - 1.0)  # 0 at valley, 1 at peak? Wait: at phase=0, tri=0; shift so phase=0 is peak!
        phase_s = (((i / N_ring) * peaks) + 0.5) % 1.0
        tri = 1.0 - abs(2.0 * phase_s - 1.0)
        # Front peak taller!
        is_front = (abs(math.sin(a) - 1.0) < 0.35 and math.sin(a) > 0)
        h_pk = H_peak_main if is_front else H_peak_side
        z_top = H_valley + (h_pk - H_valley) * (tri ** 1.15)
        r_top_i = R_bot + (R_top - R_bot) * (z_top / H_peak_main)
        bot_v.append(bm.verts.new((R_bot * 0.96 * math.cos(a), R_bot * 0.96 * math.sin(a), 0.02)))
        top_v.append(bm.verts.new((r_top_i * 0.96 * math.cos(a), r_top_i * 0.96 * math.sin(a), z_top)))
    for i in range(N_ring):
        j = (i + 1) % N_ring
        bm.faces.new((bot_v[i], bot_v[j], top_v[j], top_v[i]))
    bm.to_mesh(me_en)
    bm.free()
    en_obj = bpy.data.objects.new("JVSL_Crown_Enamel", me_en)
    en_obj.data.materials.append(MAT_CROWN_ENAMEL)
    sol = en_obj.modifiers.new("Solidify", 'SOLIDIFY')
    sol.thickness = 0.045
    shade_smooth(en_obj)
    link_obj(en_obj, COL_SLIME)
    parent_to(en_obj, crown_root)

    # 3. Crisp golden jagged top rim tracing the exact 5 peaks!
    rim_pts = []
    for i in range(N_ring):
        a = i * 2 * math.pi / N_ring + math.pi / 2.0
        phase_s = (((i / N_ring) * peaks) + 0.5) % 1.0
        tri = 1.0 - abs(2.0 * phase_s - 1.0)
        is_front = (abs(math.sin(a) - 1.0) < 0.35 and math.sin(a) > 0)
        h_pk = H_peak_main if is_front else H_peak_side
        z_top = H_valley + (h_pk - H_valley) * (tri ** 1.15)
        r_top_i = R_bot + (R_top - R_bot) * (z_top / H_peak_main)
        rim_pts.append((r_top_i * math.cos(a), r_top_i * math.sin(a), z_top))
    rim_obj = create_curve_tube("JVSL_Crown_GoldRim", rim_pts, bevel_depth=0.032, col=COL_SLIME, mat=MAT_GOLD, cyclic=True)
    parent_to(rim_obj, crown_root)

    # 4. Large center amethyst diamond gem + gold bezel on front peak (+Y)
    bez = create_diamond_gem("JVSL_Crown_CenterBezel", (0.0, R_bot + 0.055, 0.26),
                             scale=(0.16, 0.055, 0.21), rot=(-0.20, 0, 0), col=COL_SLIME, mat=MAT_GOLD)
    parent_to(bez, crown_root)
    gem = create_diamond_gem("JVSL_Crown_CenterGem", (0.0, R_bot + 0.085, 0.26),
                             scale=(0.115, 0.055, 0.155), rot=(-0.20, 0, 0), col=COL_SLIME, mat=MAT_GEM_AMETHYST)
    parent_to(gem, crown_root)

    # 5. Side smaller amethyst diamond gems
    for sgn, name_s in [(-1, "L"), (1, "R")]:
        ang = math.pi / 2.0 + sgn * 0.72
        gx = (R_bot + 0.05) * math.cos(ang)
        gy = (R_bot + 0.05) * math.sin(ang)
        sbez = create_diamond_gem(f"JVSL_Crown_SideBezel_{name_s}", (gx, gy, 0.20),
                                  scale=(0.085, 0.04, 0.11), rot=(-0.15, 0, sgn * 0.72), col=COL_SLIME, mat=MAT_GOLD)
        parent_to(sbez, crown_root)
        sgem = create_diamond_gem(f"JVSL_Crown_SideGem_{name_s}", (gx * 1.05, gy * 1.05, 0.20),
                                  scale=(0.06, 0.04, 0.08), rot=(-0.15, 0, sgn * 0.72), col=COL_SLIME, mat=MAT_GEM_AMETHYST)
        parent_to(sgem, crown_root)

build_royal_crown()

# --- 2E. Flowing Royal Purple Cape + Gold Trim + Diamond Brooch & Hanging Star ---
def build_flowing_cape():
    # Sculpted pleated cape fanning out behind & to the sides of the slime
    me = bpy.data.meshes.new("JVSL_Cape_Mesh")
    nu, nv = 44, 16
    verts = []
    # Sweep from viewer's right front shoulder -> around back -> to viewer's left front shoulder
    # Front is +Y (angle = pi/2). Open gap in front around angle = pi/2 (+-0.38 rad)
    a_start = math.pi / 2.0 + 0.34   # viewer's left shoulder
    a_end   = math.pi / 2.0 + 2 * math.pi - 0.34  # viewer's right shoulder
    for j in range(nv + 1):
        v = j / nv  # 0 = collar, 1 = bottom flowing hem
        z = -0.34 - v * 0.96
        for i in range(nu + 1):
            u = i / nu
            a = a_start + (a_end - a_start) * u
            # Flare dramatically outward at the sides like a heroic billowing royal cape!
            side_flare = abs(math.cos(a)) ** 1.3
            r = 0.62 + v * (0.48 + 0.68 * side_flare) + (v ** 1.6) * 0.16 * math.sin(u * 6 * math.pi)
            x = r * math.cos(a)
            y = r * math.sin(a) - 0.14 * v  # sweeps gently backward
            # Slight dynamic wave lift at the outer hem corners
            z_wave = z + 0.14 * (v ** 1.5) * (side_flare ** 2) + 0.04 * v * math.sin(u * 5 * math.pi)
            verts.append((x, y, z_wave))

    faces = []
    for j in range(nv):
        for i in range(nu):
            p0 = j * (nu + 1) + i
            p1 = p0 + 1
            p2 = p1 + (nu + 1)
            p3 = p0 + (nu + 1)
            faces.append((p0, p1, p2, p3))

    me.from_pydata(verts, [], faces)
    me.update()
    cape = bpy.data.objects.new("JVSL_Cape", me)
    cape.data.materials.append(MAT_CAPE_OUTER)
    cape.data.materials.append(MAT_CAPE_INNER)
    sol = cape.modifiers.new("Solidify", 'SOLIDIFY')
    sol.thickness = 0.055
    sol.offset = 0.0
    sol.material_offset = 1  # inner lining uses bright royal violet!
    add_subsurf(cape, levels=1)
    shade_smooth(cape)
    link_obj(cape, COL_SLIME)
    parent_to(cape, slime_root)

    # Golden trim along the cape's bottom hem + front edges!
    hem_pts = [verts[nv * (nu + 1) + i] for i in range(nu + 1)]
    left_edge = [verts[j * (nu + 1) + 0] for j in range(nv, -1, -1)]
    right_edge = [verts[j * (nu + 1) + nu] for j in range(nv + 1)]
    trim_pts = left_edge + right_edge  # we'll make 3 crisp trim curves
    t_hem = create_curve_tube("JVSL_Cape_GoldHem", hem_pts, bevel_depth=0.026, col=COL_SLIME, mat=MAT_GOLD)
    t_l = create_curve_tube("JVSL_Cape_GoldEdgeL", left_edge, bevel_depth=0.024, col=COL_SLIME, mat=MAT_GOLD)
    t_r = create_curve_tube("JVSL_Cape_GoldEdgeR", right_edge, bevel_depth=0.024, col=COL_SLIME, mat=MAT_GOLD)
    parent_to(t_hem, slime_root)
    parent_to(t_l, slime_root)
    parent_to(t_r, slime_root)

    # Draped Collar Mantle wrapping under the chin/cheeks
    collar_pts = []
    for i in range(33):
        t = i / 32.0
        a = math.pi * 0.08 + t * math.pi * 0.84  # front semicircle around neck
        r_c = 0.84
        cx = r_c * math.cos(a)
        cy = r_c * math.sin(a) * 0.82
        cz = -0.30 - 0.12 * math.sin(a)  # dips down gracefully at front center for brooch
        collar_pts.append((cx, cy, cz))
    collar = create_curve_tube("JVSL_Collar_Mantle", collar_pts, bevel_depth=0.11, col=COL_SLIME, mat=MAT_CAPE_OUTER)
    parent_to(collar, slime_root)

    collar_trim_pts = [(p[0] * 1.04, p[1] * 1.05 + 0.03, p[2] - 0.085) for p in collar_pts]
    collar_trim = create_curve_tube("JVSL_Collar_GoldTrim", collar_trim_pts, bevel_depth=0.020, col=COL_SLIME, mat=MAT_GOLD)
    parent_to(collar_trim, slime_root)

    # Center Golden Diamond Brooch + Amethyst Gem + Dangling 4-pt Gold Star
    brooch_y = 0.78
    brooch_z = -0.44
    b_frame = create_diamond_gem("JVSL_Brooch_Frame", (0.04, brooch_y, brooch_z),
                                 scale=(0.165, 0.055, 0.195), col=COL_SLIME, mat=MAT_GOLD)
    b_gem = create_diamond_gem("JVSL_Brooch_Gem", (0.04, brooch_y + 0.035, brooch_z),
                               scale=(0.11, 0.055, 0.135), col=COL_SLIME, mat=MAT_GEM_AMETHYST)
    b_star = create_star_4pt("JVSL_Brooch_Star", (-0.02, brooch_y + 0.02, brooch_z - 0.25),
                             r_outer=0.095, r_inner=0.030, thickness=0.022, col=COL_SLIME, mat=MAT_GOLD)
    parent_to(b_frame, slime_root)
    parent_to(b_gem, slime_root)
    parent_to(b_star, slime_root)

build_flowing_cape()

# --- 2F. Glowing Cosmic Orb with 3D Pixel Crown & Tilted Planetary Ring ---
orb_root = bpy.data.objects.new("JVSL_OrbRoot", None)
orb_root.location = (-1.16, 0.34, 0.42)
link_obj(orb_root, COL_SLIME)
parent_to(orb_root, slime_root)

orb_sphere = create_uvsphere("JVSL_Orb_Sphere", (0, 0, 0), r=0.40, u=48, v=32, col=COL_SLIME, mat=MAT_ORB)
parent_to(orb_sphere, orb_root)

# Tilted planetary halo ring around the orb
orb_ring_pts = []
for i in range(48):
    a = i * 2 * math.pi / 48
    orb_ring_pts.append((0.55 * math.cos(a), 0.55 * math.sin(a), 0.0))
orb_ring = create_curve_tube("JVSL_Orb_Ring", orb_ring_pts, bevel_depth=0.020, col=COL_SLIME, mat=MAT_ORB_RING, cyclic=True)
orb_ring.rotation_euler = (math.radians(22), math.radians(16), math.radians(8))
parent_to(orb_ring, orb_root)

# 3D Pixel-Art Crown inside the orb (exact cute voxel crown pattern!)
pixel_crown_grid = [
    "....X....",
    "X...X...X",
    "X.X.X.X.X",
    "XXXXXXXXX",
    "XXXXXXXXX",
]
px_size = 0.042
rows = len(pixel_crown_grid)
cols = len(pixel_crown_grid[0])
for r_i, row in enumerate(pixel_crown_grid):
    for c_i, ch in enumerate(row):
        if ch == 'X':
            px = (c_i - (cols - 1) / 2.0) * px_size
            pz = ((rows - 1) / 2.0 - r_i) * px_size + 0.01
            vox = create_cube(f"JVSL_OrbPixel_{r_i}_{c_i}", (px, 0.0, pz),
                              scale=(px_size * 0.96, px_size * 0.96, px_size * 0.96),
                              col=COL_SLIME, mat=MAT_PIXEL_CROWN)
            parent_to(vox, orb_root)

# Tiny sparkle stars inside orb
orb_sp1 = create_star_4pt("JVSL_OrbSpark1", (-0.21, 0.06, -0.06), r_outer=0.06, r_inner=0.016,
                          thickness=0.012, col=COL_SLIME, mat=MAT_WHITE_GLOW)
orb_sp2 = create_star_4pt("JVSL_OrbSpark2", (0.20, 0.06, 0.14), r_outer=0.045, r_inner=0.012,
                          thickness=0.010, col=COL_SLIME, mat=MAT_WHITE_GLOW)
parent_to(orb_sp1, orb_root)
parent_to(orb_sp2, orb_root)

# --- 2G. Swooping Cosmic Halo Behind Slime Head + Floating Orbiting Jelly Bubbles ---
halo_pts = []
for i in range(64):
    a = i * 2 * math.pi / 64
    halo_pts.append((1.65 * math.cos(a), 0.62 * math.sin(a), 0.0))
halo = create_curve_tube("JVSL_CosmicHalo", halo_pts, bevel_depth=0.042, col=COL_SLIME, mat=MAT_HALO, cyclic=True)
halo.location = (0.14, -0.58, 0.06)
halo.rotation_euler = (math.radians(16), math.radians(-12), math.radians(4))
parent_to(halo, slime_root)

float_bubbles = [
    (-1.42, 0.08, -0.38, 0.16),
    (-1.18, 0.18, 0.04, 0.095),
    (-1.26, 0.12, -0.78, 0.085),
    (1.48, 0.16, -0.18, 0.145),
    (1.22, 0.22, -1.04, 0.115),
    (0.88, 0.26, -1.24, 0.070),
    (-0.96, 0.12, 0.72, 0.075),
]
for idx, (fx, fy, fz, fr) in enumerate(float_bubbles):
    fb = create_uvsphere(f"JVSL_FloatBubble_{idx:02d}", (fx, fy, fz), r=fr, u=28, v=20,
                         col=COL_SLIME, mat=MAT_MINI_BUBBLE)
    parent_to(fb, slime_root)

# ============================================================================
# 3. FOREGROUND AMETHYST CRYSTAL CLUSTERS & FLOATING SAKURA PETALS
# ============================================================================
# Left cluster
create_crystal_pillar("JVSL_CrystalL_1", (-2.68, Y_FG - 0.12, -2.30), radius=0.22, height=0.88, tip_h=0.34,
                      rot=(0.08, 0.14, 0.25), col=COL_FG, mat=MAT_CRYSTAL_MAIN)
create_crystal_pillar("JVSL_CrystalL_2", (-2.30, Y_FG + 0.04, -2.35), radius=0.17, height=0.68, tip_h=0.28,
                      rot=(0.10, -0.18, 0.60), col=COL_FG, mat=MAT_CRYSTAL_PINK)
create_crystal_pillar("JVSL_CrystalL_3", (-2.98, Y_FG - 0.02, -2.38), radius=0.16, height=0.58, tip_h=0.24,
                      rot=(0.05, 0.28, 0.90), col=COL_FG, mat=MAT_CRYSTAL_DEEP)
create_crystal_pillar("JVSL_CrystalL_4", (-2.00, Y_FG - 0.10, -2.40), radius=0.12, height=0.40, tip_h=0.18,
                      rot=(0.12, -0.32, 0.10), col=COL_FG, mat=MAT_CRYSTAL_MAIN)

# Right cluster
create_crystal_pillar("JVSL_CrystalR_1", (2.66, Y_FG - 0.10, -2.30), radius=0.23, height=0.92, tip_h=0.36,
                      rot=(0.08, -0.15, 0.40), col=COL_FG, mat=MAT_CRYSTAL_MAIN)
create_crystal_pillar("JVSL_CrystalR_2", (2.28, Y_FG + 0.05, -2.36), radius=0.16, height=0.62, tip_h=0.26,
                      rot=(0.06, 0.20, 0.15), col=COL_FG, mat=MAT_CRYSTAL_PINK)
create_crystal_pillar("JVSL_CrystalR_3", (3.00, Y_FG - 0.04, -2.38), radius=0.17, height=0.60, tip_h=0.25,
                      rot=(0.05, -0.28, 0.75), col=COL_FG, mat=MAT_CRYSTAL_DEEP)
create_crystal_pillar("JVSL_CrystalR_4", (1.96, Y_FG - 0.08, -2.40), radius=0.11, height=0.38, tip_h=0.16,
                      rot=(0.10, 0.30, 0.50), col=COL_FG, mat=MAT_CRYSTAL_MAIN)

# Delicate glowing floating sakura petals in midground/foreground
petal_coords = [
    (-1.85, -0.70, 0.85, (0.4, 0.6, 0.3)),
    (-2.35, -0.85, 0.20, (0.8, -0.4, 0.5)),
    (1.80, -0.68, 0.95, (-0.5, 0.7, -0.3)),
    (2.38, -0.78, -0.15, (0.3, -0.8, 0.4)),
    (-1.15, -0.62, 1.35, (0.6, 0.3, -0.5)),
    (0.75, -0.65, 1.55, (-0.4, -0.5, 0.6)),
    (-1.55, -0.52, -1.15, (0.5, 0.4, 0.2)),
    (1.62, -0.55, -1.05, (-0.6, 0.3, -0.4)),
]
for idx, (px, py, pz, prot) in enumerate(petal_coords):
    pt = create_uvsphere(f"JVSL_SakuraPetal_{idx:02d}", (px, py, pz), scale=(0.075, 0.014, 0.042),
                         r=1.0, u=14, v=10, rot=prot, col=COL_FG, mat=MAT_SAKURA_PETAL)

# ============================================================================
# 4. ARCHITECTURAL ARCHED LIGHTBOX FRAME + SMOOTH BRUSHED-GOLD TRIM
# ============================================================================
def arch_path_smooth():
    """Smooth wide Gothic/Renaissance arch opening: width ~6.9m, height ~4.7m."""
    pts = []
    xs = 3.42
    z_bot = -2.28
    z_spring = 0.78
    z_top = 2.38

    # Right vertical side (bottom to spring)
    for i in range(14):
        pts.append((xs, z_bot + (z_spring - z_bot) * i / 13.0))
    # Smooth arch dome from right spring to left spring (cosine/elliptical curve for silky smoothness)
    n_arch = 64
    for i in range(1, n_arch):
        t = i / n_arch
        ang = t * math.pi  # 0 (right) -> pi (left)
        x = xs * math.cos(ang)
        z = z_spring + (z_top - z_spring) * (math.sin(ang) ** 0.88)
        pts.append((x, z))
    # Left vertical side (spring to bottom)
    for i in range(14):
        pts.append((-xs, z_spring + (z_bot - z_spring) * i / 13.0))
    # Bottom horizontal edge (left to right)
    for i in range(1, 20):
        pts.append((-xs + (2 * xs) * i / 20.0, z_bot))
    return pts

def resample_closed(pts, n):
    segs = []
    total = 0.0
    for i in range(len(pts)):
        a, b = pts[i], pts[(i + 1) % len(pts)]
        d = math.hypot(b[0] - a[0], b[1] - a[1])
        segs.append(d)
        total += d
    out = []
    step = total / n
    acc = 0.0
    idx = 0
    for k in range(n):
        target = k * step
        while acc + segs[idx] < target:
            acc += segs[idx]
            idx = (idx + 1) % len(pts)
        a, b = pts[idx], pts[(idx + 1) % len(pts)]
        t = (target - acc) / max(segs[idx], 1e-9)
        out.append((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t))
    return out

N_FRAME = 128
inner_n = resample_closed(arch_path_smooth(), N_FRAME)
# Align start to bottom-center so outer quad mapping has zero twist
k0 = min(range(N_FRAME), key=lambda k: inner_n[k][0]**2 + (inner_n[k][1] + 2.28)**2)
inner_n = inner_n[k0:] + inner_n[:k0]

HX_OUT, HZ_OUT = 11.5, 9.0
outer_corners = [(-HX_OUT, -HZ_OUT), (HX_OUT, -HZ_OUT), (HX_OUT, HZ_OUT), (-HX_OUT, HZ_OUT)]
outer_pts = []
per = N_FRAME // 4
for e in range(4):
    a, b = outer_corners[e], outer_corners[(e + 1) % 4]
    for i in range(per):
        t = i / per
        outer_pts.append((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t))
# Align outer start to bottom-center as well
k0_out = min(range(N_FRAME), key=lambda k: outer_pts[k][0]**2 + (outer_pts[k][1] + HZ_OUT)**2)
outer_pts = outer_pts[k0_out:] + outer_pts[:k0_out]

frame_verts = [(x, Y_FRAME, z) for x, z in outer_pts] + [(x, Y_FRAME, z) for x, z in inner_n]
frame_faces = [(i, (i + 1) % N_FRAME, N_FRAME + (i + 1) % N_FRAME, N_FRAME + i) for i in range(N_FRAME)]
frame_me = bpy.data.meshes.new("JVSL_Frame_Mesh")
frame_me.from_pydata(frame_verts, [], frame_faces)
frame_me.update()
frame_obj = bpy.data.objects.new("JVSL_Frame", frame_me)
frame_obj.data.materials.append(MAT_FRAME_WOOD)
sol_f = frame_obj.modifiers.new("Solidify", 'SOLIDIFY')
sol_f.thickness = 0.28
sol_f.offset = -1.0  # extrudes inward into the box for crisp recessed depth!
link_obj(frame_obj, COL_FRAME)

# Smooth brushed-gold inner arch molding trim (recessed cleanly along the arch opening!)
trim_pts_3d = [(x, Y_FRAME + 0.015, z) for x, z in inner_n]
arch_trim = create_curve_tube("JVSL_ArchGoldTrim", trim_pts_3d, bevel_depth=0.042, col=COL_FRAME,
                              mat=MAT_FRAME_GOLD, cyclic=True, res=24)

# Inner shadowbox side walls & floor so no background light leaks weirdly
create_cube("JVSL_BoxFloor", (0, -1.35, -2.42), (7.4, 2.8, 0.16), col=COL_FRAME,
            mat=make_pbr_mat("JVSL_BoxFloorMat", (0.08, 0.04, 0.20), rough=0.75))

# ============================================================================
# 5. STUDIO & DIORAMA LIGHTING (3-Point Mascot + Internal Paper-Cut Backlight)
# ============================================================================
def add_area_light(name, loc, target, energy, color, size, size_y=None):
    ld = bpy.data.lights.new(name, 'AREA')
    ld.energy = energy
    ld.color = color
    ld.shape = 'RECTANGLE' if size_y else 'DISK'
    ld.size = size
    if size_y:
        ld.size_y = size_y
    lo = bpy.data.objects.new(name, ld)
    lo.location = loc
    direction = Vector(target) - Vector(loc)
    lo.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()
    link_obj(lo, COL_LIGHT)
    return lo

def add_point_light(name, loc, energy, color, radius=0.18):
    ld = bpy.data.lights.new(name, 'POINT')
    ld.energy = energy
    ld.color = color
    ld.shadow_soft_size = radius
    lo = bpy.data.objects.new(name, ld)
    lo.location = loc
    link_obj(lo, COL_LIGHT)
    return lo

# Key light (soft cool-white studio key from upper front-left -> creates gorgeous speculars on jelly & gold crown!)
add_area_light("JVSL_KeyLight", (-2.4, 2.8, 2.4), (0.0, Y_SLIME, -0.1), 165.0, (0.94, 0.96, 1.0), 2.4)

# Fill light (soft lavender-sakura fill from front-right)
add_area_light("JVSL_FillLight", (2.8, 2.6, 1.0), (0.0, Y_SLIME, -0.2), 75.0, (0.96, 0.72, 1.0), 2.8)

# Warm golden top-back rim light (sculpts the crown, cape edges, and slime silhouette!)
add_area_light("JVSL_RimWarm", (0.8, -1.65, 2.2), (0.0, Y_SLIME, 0.1), 140.0, (1.0, 0.84, 0.56), 2.2, 0.8)

# Internal lightbox upward LED glow between hills and slime (authentic paper-cut diorama warmth!)
add_area_light("JVSL_InternalLED", (0.0, -1.78, -1.65), (0.0, -1.78, 1.0), 110.0, (1.0, 0.68, 0.86), 5.6, 0.5)

# Orb magic accent light (illuminates the slime's raised right hand and face edge with cosmic violet!)
add_point_light("JVSL_OrbLight", (-1.04, Y_SLIME + 0.34, 0.20), 28.0, (0.72, 0.56, 1.0), radius=0.22)

# Foreground crystal rim accents
add_point_light("JVSL_CrystalGlowL", (-2.45, Y_FG + 0.30, -1.65), 14.0, (0.82, 0.44, 1.0), radius=0.25)
add_point_light("JVSL_CrystalGlowR", (2.45, Y_FG + 0.30, -1.65), 14.0, (0.82, 0.44, 1.0), radius=0.25)

# Subtle front wash on the matte obsidian-violet outer frame so it has rich depth gradient
add_area_light("JVSL_FrameWash", (0.0, 4.8, 1.4), (0.0, 0.0, 0.0), 42.0, (0.58, 0.42, 0.95), 6.0, 4.0)

# ============================================================================
# 6. CAMERAS (4:3 Lightbox Portrait & 16:9 Wide Banner)
# ============================================================================
def add_camera(name, loc, lens=40.0):
    cd = bpy.data.cameras.new(name)
    cd.lens = lens
    cd.sensor_width = 36.0
    cd.clip_start = 0.1
    cd.clip_end = 100.0
    co = bpy.data.objects.new(name, cd)
    co.location = loc
    co.rotation_euler = (math.pi / 2.0, 0.0, math.pi)  # +Y looking straight toward -Y, Z up!
    link_obj(co, COL_LIGHT)
    return co

# 4:3 (1600x1200): Shows entire arched lightbox cleanly with balanced dark margin
cam_43 = add_camera("JVSL_Camera_43", (0.0, 8.75, 0.05), lens=38.0)

# 16:9 (1920x1080): Balanced wide framing showing the full golden arch cleanly!
cam_169 = add_camera("JVSL_Camera_169", (0.0, 9.65, 0.05), lens=41.0)

scene.camera = cam_43

# ============================================================================
# SAVE .BLEND & RENDER BOTH FORMATS (PNG)
# ============================================================================
bpy.ops.wm.save_as_mainfile(filepath=BLEND_PATH)
print(f"[JVSL] Saved upgraded scene to: {BLEND_PATH}")

def render_still(filepath, rx, ry, cam):
    scene.render.resolution_x = rx
    scene.render.resolution_y = ry
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = 'PNG'
    scene.camera = cam
    scene.render.filepath = filepath
    bpy.ops.render.render(write_still=True)
    print(f"[JVSL] Rendered {rx}x{ry} -> {filepath}")

render_still(os.path.join(OUT_DIR, "jellyvale_slime_lightbox_4x3.png"), 1600, 1200, cam_43)
render_still(os.path.join(OUT_DIR, "jellyvale_slime_banner_16x9.png"), 1920, 1080, cam_169)

print("[JVSL] ALL RENDERS COMPLETE!")

