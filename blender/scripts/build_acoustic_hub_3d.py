# JellyVale Acoustic Hub — Exact 101x101 Datapack (.mcfunction) -> 3D Blender Scene, GLB & Motion Video
# Parses all 11 mcfunction modules from JellyVale_Acoustic_Hub, performs hidden-face culling,
# assigns rich Japanese twilight-sakura PBR & emissive materials, exports GLB for Three.js,
# and renders a 5-second seamless cinematic 3D flyover MP4 + high-res poster!
#
# Run:
#   & 'C:\Program Files\Blender Foundation\Blender 5.3\blender.exe' --background --factory-startup --python 'E:\new\langdinggg\blender\scripts\build_acoustic_hub_3d.py'

import bpy
import math
import os
import re
from mathutils import Vector

FUNC_DIR = r"C:\Users\Admin\Documents\JellyVale_Acoustic_Hub\data\jellyvale\function"
BLEND_PATH = r"E:\new\langdinggg\blender\jellyvale_acoustic_hub.blend"
GLB_PATH = r"E:\new\langdinggg\public\models\jellyvale_acoustic_hub.glb"
MP4_PATH = r"E:\new\langdinggg\public\media\jellyvale-acoustic-hub-motion.mp4"
POSTER_PATH = r"E:\new\langdinggg\public\media\jellyvale-acoustic-hub-poster.jpg"

os.makedirs(os.path.dirname(BLEND_PATH), exist_ok=True)
os.makedirs(os.path.dirname(GLB_PATH), exist_ok=True)
os.makedirs(os.path.dirname(MP4_PATH), exist_ok=True)

MODULES = [
    "foundation",
    "plaza",
    "ponds",
    "main_hall",
    "acoustic_stage",
    "tea_house",
    "shop",
    "utility",
    "spawn_gate",
    "cherry_trees",
    "lighting",
]

# ============================================================================
# 1. PARSE ALL 11 MCFUNCTION FILES INTO 3D VOXEL GRID
# ============================================================================
def parse_coord(tok):
    if tok == "~":
        return 0
    if tok.startswith("~"):
        return int(tok[1:])
    return int(tok)

def clean_block_id(tok):
    b = tok.split("[", 1)[0].split("{", 1)[0]
    if b.startswith("minecraft:"):
        b = b[len("minecraft:"):]
    return b

grid = {}  # (x, y, z) -> block_id
cmd_count = 0

for mod in MODULES:
    path = os.path.join(FUNC_DIR, f"{mod}.mcfunction")
    if not os.path.exists(path):
        print(f"[HUB] Warning: missing {path}")
        continue
    with open(path, "r", encoding="utf-8") as f:
        for raw in f:
            line = raw.strip()
            if not line or line.startswith("#"):
                continue
            parts = line.split()
            op = parts[0]
            if op == "fill" and len(parts) >= 8:
                x1, y1, z1 = parse_coord(parts[1]), parse_coord(parts[2]), parse_coord(parts[3])
                x2, y2, z2 = parse_coord(parts[4]), parse_coord(parts[5]), parse_coord(parts[6])
                blk = clean_block_id(parts[7])
                mode = parts[8] if len(parts) > 8 else "replace"
                rx1, rx2 = (x1, x2) if x1 <= x2 else (x2, x1)
                ry1, ry2 = (y1, y2) if y1 <= y2 else (y2, y1)
                rz1, rz2 = (z1, z2) if z1 <= z2 else (z2, z1)
                is_air = blk in ("air", "cave_air", "void_air", "light")
                for x in range(rx1, rx2 + 1):
                    for y in range(ry1, ry2 + 1):
                        for z in range(rz1, rz2 + 1):
                            if mode == "keep" and (x, y, z) in grid:
                                continue
                            if is_air:
                                grid.pop((x, y, z), None)
                            else:
                                grid[(x, y, z)] = blk
                cmd_count += 1
            elif op == "setblock" and len(parts) >= 5:
                x, y, z = parse_coord(parts[1]), parse_coord(parts[2]), parse_coord(parts[3])
                blk = clean_block_id(parts[4])
                if blk in ("air", "cave_air", "void_air", "light"):
                    grid.pop((x, y, z), None)
                else:
                    grid[(x, y, z)] = blk
                cmd_count += 1

print(f"[HUB] Parsed {cmd_count} commands -> {len(grid)} solid/transparent blocks!")

# ============================================================================
# 2. CLASSIFY BLOCKS INTO RICH VISUAL MATERIAL GROUPS
# ============================================================================
# Each material group: (color_rgb, roughness, metallic, emis_rgb, emis_strength, alpha)
MAT_DEFS = {
    "cherry_leaves":  ((0.96, 0.56, 0.78), 0.72, 0.0, (0.98, 0.52, 0.78), 0.22, 1.0),
    "cherry_wood":    ((0.88, 0.64, 0.68), 0.62, 0.0, None, 0.0, 1.0),
    "cherry_log":     ((0.28, 0.16, 0.22), 0.78, 0.0, None, 0.0, 1.0),
    "dark_timber":    ((0.22, 0.13, 0.09), 0.72, 0.0, None, 0.0, 1.0),
    "spruce_wood":    ((0.46, 0.29, 0.18), 0.68, 0.0, None, 0.0, 1.0),
    "warm_wood":      ((0.68, 0.52, 0.34), 0.65, 0.0, None, 0.0, 1.0),
    "deepslate_roof": ((0.14, 0.15, 0.22), 0.55, 0.12, None, 0.0, 1.0),
    "stone_brick":    ((0.52, 0.53, 0.58), 0.76, 0.04, None, 0.0, 1.0),
    "quartz_paper":   ((0.94, 0.91, 0.86), 0.45, 0.0, (1.0, 0.92, 0.80), 0.10, 1.0),
    "grass_moss":     ((0.28, 0.54, 0.30), 0.85, 0.0, None, 0.0, 1.0),
    "water":          ((0.14, 0.48, 0.82), 0.08, 0.05, (0.12, 0.42, 0.76), 0.18, 0.82),
    "lantern_warm":   ((1.00, 0.84, 0.46), 0.20, 0.0, (1.00, 0.78, 0.38), 3.6, 1.0),
    "stage_purple":   ((0.64, 0.24, 0.98), 0.15, 0.0, (0.68, 0.28, 1.00), 2.4, 0.92),
    "stage_pink":     ((0.98, 0.36, 0.72), 0.15, 0.0, (1.00, 0.40, 0.76), 2.5, 0.92),
    "warp_obsidian":  ((0.36, 0.12, 0.78), 0.25, 0.20, (0.58, 0.22, 1.00), 2.8, 1.0),
    "gold_accent":    ((0.96, 0.76, 0.22), 0.22, 0.88, (1.00, 0.78, 0.25), 0.45, 1.0),
    "red_accent":     ((0.76, 0.16, 0.24), 0.58, 0.0, None, 0.0, 1.0),
    "soil_base":      ((0.26, 0.19, 0.14), 0.90, 0.0, None, 0.0, 1.0),
}

TRANSPARENT_GROUPS = {"water", "stage_purple", "stage_pink"}

def classify_block(blk):
    if "cherry_leaves" in blk or "pink_petals" in blk or "pink_tulip" in blk or "peony" in blk or "flowering_azalea" in blk:
        return "cherry_leaves"
    if "cherry_log" in blk or "cherry_wood" in blk:
        return "cherry_log"
    if "cherry" in blk:
        return "cherry_wood"
    if "lantern" in blk or "glowstone" in blk or "shroomlight" in blk or "ochre_froglight" in blk or "pearlescent_froglight" in blk or "torch" in blk or "campfire" in blk or "end_rod" in blk or "beacon" in blk:
        return "lantern_warm"
    if "magenta" in blk or "pink_stained" in blk or "pink_concrete" in blk or "pink_wool" in blk or "pink_carpet" in blk:
        return "stage_pink"
    if "purple" in blk or "amethyst" in blk:
        return "stage_purple"
    if "crying_obsidian" in blk or "obsidian" in blk or "nether_portal" in blk:
        return "warp_obsidian"
    if "water" in blk:
        return "water"
    if "gold" in blk or "bell" in blk or "gilded" in blk or "jukebox" in blk or "note_block" in blk or "lectern" in blk:
        return "gold_accent"
    if "deepslate" in blk or "blackstone" in blk or "basalt" in blk or "anvil" in blk or "chain" in blk or "iron_bars" in blk:
        return "deepslate_roof"
    if "dark_oak" in blk or "mangrove" in blk:
        return "dark_timber"
    if "spruce" in blk or "barrel" in blk or "bookshelf" in blk or "chest" in blk or "composter" in blk:
        return "spruce_wood"
    if "oak" in blk or "birch" in blk or "bamboo" in blk or "scaffolding" in blk or "sign" in blk or "trapdoor" in blk or "door" in blk or "fence" in blk:
        return "warm_wood"
    if "quartz" in blk or "calcite" in blk or "white" in blk or "bone" in blk or "snow" in blk or "glass" in blk:
        return "quartz_paper"
    if "red" in blk or "crimson" in blk or "brick" in blk and "stone" not in blk and "deepslate" not in blk:
        return "red_accent"
    if "grass" in blk or "moss" in blk or "lily" in blk or "azalea" in blk or "fern" in blk or "leaves" in blk or "vine" in blk or "green" in blk or "lime" in blk:
        return "grass_moss"
    if "dirt" in blk or "mud" in blk or "podzol" in blk or "coarse" in blk or "gravel" in blk:
        return "soil_base"
    return "stone_brick"

# Skip underground dirt below Y = -2 to save triangles while keeping pond floors & foundation solid!
filtered_grid = {}
for (x, y, z), blk in grid.items():
    if y < -2:
        continue
    filtered_grid[(x, y, z)] = classify_block(blk)

print(f"[HUB] Filtered visible volume (Y >= -2): {len(filtered_grid)} blocks")

# ============================================================================
# 3. BUILD FACE-CULLED MESHES IN BLENDER (COORDINATE MAPPING: MC(x,y,z) -> BL(x, -z, y))
# Note: Mapping MC (x, y, z) -> Blender (x * S, -z * S, y * S) makes:
#   +X = East (Tea House)
#   -X = West (Shop)
#   +Y = North (-Z in MC = Acoustic Stage & Main Hall!)
#   -Y = South (+Z in MC = Spawn Gate & Ponds!)
#   +Z = Up (Y in MC)
# ============================================================================
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

SCALE = 0.20  # 101 blocks -> 20.2 meters wide!

# Neighbor offsets & unit cube face quads (CCW outward normals in Blender space!)
# In MC space: dx, dy, dz -> Blender space: (dx, -dz, dy)
FACES = [
    # (+X East) -> BL +X
    ((1, 0, 0),  [(1, 0, 0), (1, 1, 0), (1, 1, 1), (1, 0, 1)]),
    # (-X West) -> BL -X
    ((-1, 0, 0), [(0, 1, 0), (0, 0, 0), (0, 0, 1), (0, 1, 1)]),
    # (+Y Up) -> BL +Z
    ((0, 1, 0),  [(0, 0, 1), (1, 0, 1), (1, 1, 1), (0, 1, 1)]),
    # (-Y Down) -> BL -Z
    ((0, -1, 0), [(0, 1, 0), (1, 1, 0), (1, 0, 0), (0, 0, 0)]),
    # (-Z North) -> BL +Y
    ((0, 0, -1), [(1, 1, 0), (0, 1, 0), (0, 1, 1), (1, 1, 1)]),
    # (+Z South) -> BL -Y
    ((0, 0, 1),  [(0, 0, 0), (1, 0, 0), (1, 0, 1), (0, 0, 1)]),
]

group_verts = {g: [] for g in MAT_DEFS}
group_faces = {g: [] for g in MAT_DEFS}

for (mx, my, mz), grp in filtered_grid.items():
    bx = mx * SCALE
    by = -mz * SCALE
    bz = my * SCALE
    is_trans = grp in TRANSPARENT_GROUPS
    gv = group_verts[grp]
    gf = group_faces[grp]

    for (dx, dy, dz), corners in FACES:
        nb = filtered_grid.get((mx + dx, my + dy, mz + dz))
        if nb is not None:
            if nb == grp:
                continue
            if not is_trans and nb not in TRANSPARENT_GROUPS:
                continue
        # Water top surface slightly recessed for realism
        z_top_adj = -0.025 if (grp == "water" and dy == 1) else 0.0
        base_idx = len(gv)
        for (cx, cy, cz) in corners:
            gv.append((
                bx + cx * SCALE,
                by + (cy - 1.0) * SCALE,
                bz + cz * SCALE + (z_top_adj if cz == 1 else 0.0),
            ))
        gf.append((base_idx, base_idx + 1, base_idx + 2, base_idx + 3))

# Create Blender materials
def make_mat(name, spec):
    col, rough, metal, emis_col, emis, alpha = spec
    m = bpy.data.materials.new(f"JVHUB_{name}")
    bsdf = m.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = (*col, 1.0)
    bsdf.inputs["Roughness"].default_value = rough
    bsdf.inputs["Metallic"].default_value = metal
    if emis > 0.0 and emis_col:
        bsdf.inputs["Emission Color"].default_value = (*emis_col, 1.0)
        bsdf.inputs["Emission Strength"].default_value = emis
    if alpha < 1.0:
        bsdf.inputs["Alpha"].default_value = alpha
    return m

hub_col = bpy.data.collections.new("JVHUB_Geometry")
scene.collection.children.link(hub_col)

hub_root = bpy.data.objects.new("JVHUB_Root", None)
hub_col.objects.link(hub_root)

total_faces = 0
for grp, spec in MAT_DEFS.items():
    verts = group_verts[grp]
    faces = group_faces[grp]
    if not faces:
        continue
    total_faces += len(faces)
    me = bpy.data.meshes.new(f"JVHUB_{grp}_mesh")
    me.from_pydata(verts, [], faces)
    me.update()
    obj = bpy.data.objects.new(f"JVHUB_{grp}", me)
    obj.data.materials.append(make_mat(grp, spec))
    obj.parent = hub_root
    hub_col.objects.link(obj)

print(f"[HUB] Built face-culled 3D Hub: {total_faces} exposed quads across {len(hub_col.objects)-1} material meshes!")

# ============================================================================
# 4. EXPORT LIGHTWEIGHT GLB FOR THREE.JS INTERACTIVE HERO
# ============================================================================
bpy.ops.object.select_all(action='DESELECT')
for obj in hub_col.objects:
    obj.select_set(True)

bpy.ops.export_scene.gltf(
    filepath=GLB_PATH,
    export_format='GLB',
    use_selection=True,
    export_materials='EXPORT',
    export_animations=False,
)
print(f"[HUB] Exported interactive GLB -> {GLB_PATH}")

# ============================================================================
# 5. TWILIGHT SAKURA LIGHTING + 5-SECOND CINEMATIC FLYOVER CAMERA FOR MOTION VIDEO
# ============================================================================
# World twilight sky
world = bpy.data.worlds.new("JVHUB_World")
scene.world = world
wnt = world.node_tree
wnt.nodes.clear()
wout = wnt.nodes.new("ShaderNodeOutputWorld")
wbg = wnt.nodes.new("ShaderNodeBackground")
wtex = wnt.nodes.new("ShaderNodeTexCoord")
wsep = wnt.nodes.new("ShaderNodeSeparateXYZ")
wramp = wnt.nodes.new("ShaderNodeValToRGB")
wnt.links.new(wtex.outputs["Generated"], wsep.inputs[0])
wnt.links.new(wsep.outputs["Z"], wramp.inputs[0])
wramp.color_ramp.elements[0].position = 0.0
wramp.color_ramp.elements[0].color = (0.04, 0.02, 0.09, 1.0)
e_h = wramp.color_ramp.elements.new(0.48)
e_h.color = (0.16, 0.07, 0.28, 1.0)
e_s = wramp.color_ramp.elements.new(0.60)
e_s.color = (0.42, 0.16, 0.42, 1.0)
wramp.color_ramp.elements[1].position = 0.92
wramp.color_ramp.elements[1].color = (0.02, 0.015, 0.06, 1.0)
wnt.links.new(wramp.outputs["Color"], wbg.inputs["Color"])
wbg.inputs["Strength"].default_value = 0.85
wnt.links.new(wbg.outputs["Background"], wout.inputs["Surface"])

light_col = bpy.data.collections.new("JVHUB_Lights")
scene.collection.children.link(light_col)

def add_sun(name, rot_deg, energy, color):
    ld = bpy.data.lights.new(name, 'SUN')
    ld.energy = energy
    ld.color = color
    lo = bpy.data.objects.new(name, ld)
    lo.rotation_euler = tuple(math.radians(a) for a in rot_deg)
    light_col.objects.link(lo)
    return lo

def add_point(name, loc, energy, color, radius=1.2):
    ld = bpy.data.lights.new(name, 'POINT')
    ld.energy = energy
    ld.color = color
    ld.shadow_soft_size = radius
    lo = bpy.data.objects.new(name, ld)
    lo.location = loc
    light_col.objects.link(lo)
    return lo

# Cool twilight moonlight key + warm sakura horizon rim
add_sun("JVHUB_MoonSun", (48, 18, -32), 2.1, (0.76, 0.82, 1.0))
add_sun("JVHUB_SakuraRim", (26, -15, 145), 1.35, (1.0, 0.62, 0.82))

# Glowing stage & plaza accents
add_point("JVHUB_StageGlow", (0.0, 5.2, 2.4), 1200.0, (0.95, 0.42, 1.0), radius=1.8)
add_point("JVHUB_PlazaWarm", (0.0, 0.0, 2.8), 650.0, (1.0, 0.82, 0.56), radius=2.0)
add_point("JVHUB_WarpGlow", (-7.4, 7.2, 2.2), 550.0, (0.62, 0.26, 1.0), radius=1.4)
add_point("JVHUB_TeaGlow", (6.8, 0.0, 2.0), 420.0, (1.0, 0.80, 0.50), radius=1.5)
add_point("JVHUB_ShopGlow", (-6.8, 0.0, 2.0), 420.0, (1.0, 0.78, 0.52), radius=1.5)

# Camera + Track-To target for silky cinematic flyover
target = bpy.data.objects.new("JVHUB_CamTarget", None)
target.location = (0.0, 1.2, 1.4)
light_col.objects.link(target)

cam_data = bpy.data.cameras.new("JVHUB_Cam")
cam_data.lens = 34.0
cam_data.clip_end = 250.0
cam = bpy.data.objects.new("JVHUB_Cam", cam_data)
light_col.objects.link(cam)
t_con = cam.constraints.new('TRACK_TO')
t_con.target = target
t_con.track_axis = 'TRACK_NEGATIVE_Z'
t_con.up_axis = 'UP_Y'
scene.camera = cam

# Seamless 120-frame (5.0s @ 24fps) cinematic sweeping orbit from South-East across the Ponds, Plaza, and Acoustic Stage!
FPS = 24
FRAMES = 120
scene.frame_start = 1
scene.frame_end = FRAMES
scene.render.fps = FPS

for f in list(range(1, FRAMES + 1, 5)) + [FRAMES + 1]:
    t = (f - 1) / float(FRAMES)
    ang = 2.0 * math.pi * t
    # Wide sweeping ellipse from South-East -> South-West -> North-West -> North-East
    rx = 16.5 + 1.8 * math.sin(ang * 2.0)
    ry = 16.5
    # Start facing front-right of Spawn Gate & Acoustic Stage (angle = -pi/2 + 0.55)
    a = -math.pi / 2.0 + 0.55 + ang
    cam.location = (rx * math.cos(a), ry * math.sin(a), 8.2 + 1.9 * math.sin(ang))
    cam.keyframe_insert("location", frame=f)

    target.location = (0.8 * math.sin(ang), 1.4 + 1.0 * math.cos(ang), 1.35 + 0.35 * math.sin(ang * 2.0))
    target.keyframe_insert("location", frame=f)

scene.frame_set(1)

# Configure EEVEE GPU & AgX
for eng in ('BLENDER_EEVEE', 'BLENDER_EEVEE_NEXT'):
    try:
        scene.render.engine = eng
        break
    except Exception:
        continue

try:
    scene.eevee.taa_render_samples = 24
    scene.eevee.use_raytracing = True
except Exception:
    pass

try:
    scene.view_settings.view_transform = 'AgX'
    scene.view_settings.look = 'AgX - Punchy'
except Exception:
    pass
scene.view_settings.exposure = 0.25

bpy.ops.wm.save_as_mainfile(filepath=BLEND_PATH)
print(f"[HUB] Saved scene -> {BLEND_PATH}")

# 1. Render crisp 16:9 poster image at frame 1
scene.render.resolution_x = 1600
scene.render.resolution_y = 900
scene.render.image_settings.media_type = 'IMAGE'
scene.render.image_settings.file_format = 'JPEG'
scene.render.image_settings.quality = 92
scene.render.filepath = POSTER_PATH
bpy.ops.render.render(write_still=True)
print(f"[HUB] Rendered poster -> {POSTER_PATH}")

# 2. Render 5-second seamless looping 3D Motion Video (1280x720 @ 24fps H.264 MP4)
scene.render.resolution_x = 1280
scene.render.resolution_y = 720
scene.render.image_settings.media_type = 'VIDEO'
scene.render.ffmpeg.format = 'MPEG4'
scene.render.ffmpeg.codec = 'H264'
scene.render.ffmpeg.constant_rate_factor = 'HIGH'
scene.render.ffmpeg.ffmpeg_preset = 'GOOD'
scene.render.ffmpeg.audio_codec = 'NONE'
scene.render.filepath = MP4_PATH
bpy.ops.render.render(animation=True)
print(f"[HUB] Rendered 5s motion video -> {MP4_PATH}")

