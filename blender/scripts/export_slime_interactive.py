# Animate JellyVale Slime King Lightbox, export interactive GLB for Three.js,
# and render a seamless 4-second looping Cycles OPTIX MP4 showcase video!
# Run:
#   & 'C:\Program Files\Blender Foundation\Blender 5.3\blender.exe' --background 'E:\new\langdinggg\blender\jellyvale_slime_lightbox.blend' --python 'E:\new\langdinggg\blender\scripts\export_slime_interactive.py'

import bpy
import math
import os

BLEND_PATH = r"E:\new\langdinggg\blender\jellyvale_slime_lightbox.blend"
GLB_PATH = r"E:\new\langdinggg\public\models\jellyvale_slime_king.glb"
MP4_PATH = r"E:\new\langdinggg\public\media\jellyvale-slime-showcase.mp4"

os.makedirs(os.path.dirname(GLB_PATH), exist_ok=True)
os.makedirs(os.path.dirname(MP4_PATH), exist_ok=True)

scene = bpy.context.scene
FPS = 24
FRAMES = 96  # 4.0 seconds seamless loop

scene.frame_start = 1
scene.frame_end = FRAMES
scene.render.fps = FPS

# ============================================================================
# 1. KEYFRAME SEAMLESS 4-SECOND LOOPING ANIMATION
# ============================================================================
slime_root = bpy.data.objects.get("JVSL_SlimeRoot")
crown_root = bpy.data.objects.get("JVSL_CrownRoot")
orb_root = bpy.data.objects.get("JVSL_OrbRoot")
orb_ring = bpy.data.objects.get("JVSL_Orb_Ring")
halo = bpy.data.objects.get("JVSL_CosmicHalo")
cam_169 = bpy.data.objects.get("JVSL_Camera_169")

# Clear any existing animation data on these objects
for obj in bpy.data.objects:
    if obj.animation_data:
        obj.animation_data_clear()

base_slime_loc = slime_root.location.copy() if slime_root else None
base_crown_rot = crown_root.rotation_euler.copy() if crown_root else None
base_orb_loc = orb_root.location.copy() if orb_root else None
base_halo_rot = halo.rotation_euler.copy() if halo else None
base_cam_loc = cam_169.location.copy() if cam_169 else None
base_cam_rot = cam_169.rotation_euler.copy() if cam_169 else None

float_bubbles = [o for o in bpy.data.objects if o.name.startswith("JVSL_FloatBubble_")]
bubble_bases = {o.name: o.location.copy() for o in float_bubbles}

petals = [o for o in bpy.data.objects if o.name.startswith("JVSL_SakuraPetal_")]
petal_bases = {o.name: (o.location.copy(), o.rotation_euler.copy()) for o in petals}

orb_pixels = [o for o in bpy.data.objects if o.name.startswith("JVSL_OrbPixel_")]
# Create an inner pivot for the pixel crown so it spins smoothly inside the orb!
pixel_pivot = bpy.data.objects.get("JVSL_OrbPixelPivot")
if pixel_pivot is None and orb_root:
    pixel_pivot = bpy.data.objects.new("JVSL_OrbPixelPivot", None)
    pixel_pivot.location = (0, 0, 0)
    orb_root.users_collection[0].objects.link(pixel_pivot)
    pixel_pivot.parent = orb_root
    for p in orb_pixels:
        p.parent = pixel_pivot

# Sample keyframes every 4 frames (including frame 1 and FRAMES+1 for exact seamless loop)
key_frames = list(range(1, FRAMES + 1, 4)) + [FRAMES + 1]

for f in key_frames:
    t = (f - 1) / float(FRAMES)  # 0.0 -> 1.0 exact periodic phase
    ang = 2.0 * math.pi * t
    ang2 = 4.0 * math.pi * t

    if slime_root:
        # Gentle floating bob + cute jelly squash-and-stretch breathing!
        bob = 0.085 * math.sin(ang)
        slime_root.location = (base_slime_loc.x, base_slime_loc.y, base_slime_loc.z + bob)
        slime_root.keyframe_insert("location", frame=f)

        squash = 0.028 * math.sin(ang2 - 0.5)
        slime_root.scale = (1.0 - squash * 0.6, 1.0 - squash * 0.6, 1.0 + squash)
        slime_root.keyframe_insert("scale", frame=f)

        slime_root.rotation_euler = (0.0, 0.0, 0.055 * math.sin(ang))
        slime_root.keyframe_insert("rotation_euler", frame=f)

    if crown_root:
        crown_root.rotation_euler = (
            base_crown_rot.x + 0.04 * math.cos(ang),
            base_crown_rot.y + 0.05 * math.sin(ang),
            base_crown_rot.z,
        )
        crown_root.keyframe_insert("rotation_euler", frame=f)

    if orb_root:
        orb_root.location = (
            base_orb_loc.x + 0.04 * math.cos(ang),
            base_orb_loc.y + 0.03 * math.sin(ang),
            base_orb_loc.z + 0.09 * math.sin(ang + 0.6),
        )
        orb_root.keyframe_insert("location", frame=f)

    if pixel_pivot:
        pixel_pivot.rotation_euler = (0.0, 0.0, ang)  # full 360° spin!
        pixel_pivot.keyframe_insert("rotation_euler", frame=f)

    if orb_ring:
        orb_ring.rotation_euler = (
            math.radians(22) + 0.08 * math.sin(ang),
            math.radians(16) + 0.08 * math.cos(ang),
            ang,
        )
        orb_ring.keyframe_insert("rotation_euler", frame=f)

    if halo:
        halo.rotation_euler = (
            base_halo_rot.x + 0.04 * math.sin(ang),
            base_halo_rot.y + 0.05 * math.cos(ang),
            base_halo_rot.z + ang * 0.0,  # subtle tilt sway
        )
        halo.keyframe_insert("rotation_euler", frame=f)

    for idx, b in enumerate(float_bubbles):
        bl = bubble_bases[b.name]
        phase = idx * 0.9
        b.location = (
            bl.x + 0.05 * math.cos(ang + phase),
            bl.y + 0.03 * math.sin(ang + phase),
            bl.z + 0.11 * math.sin(ang + phase),
        )
        b.keyframe_insert("location", frame=f)

    for idx, pt in enumerate(petals):
        pl, pr = petal_bases[pt.name]
        phase = idx * 0.8
        pt.location = (
            pl.x + 0.08 * math.sin(ang + phase),
            pl.y,
            pl.z + 0.09 * math.cos(ang + phase),
        )
        pt.rotation_euler = (pr.x + 0.4 * math.sin(ang + phase), pr.y + 0.3 * math.cos(ang), pr.z)
        pt.keyframe_insert("location", frame=f)
        pt.keyframe_insert("rotation_euler", frame=f)

    if cam_169:
        # Subtle silky 3D parallax camera sway showing off the paper-cut depth!
        cam_x = 0.42 * math.sin(ang)
        cam_z = base_cam_loc.z + 0.12 * math.sin(ang2)
        cam_169.location = (cam_x, base_cam_loc.y - 0.18 * math.cos(ang), cam_z)
        cam_169.rotation_euler = (
            base_cam_rot.x - 0.012 * math.sin(ang2),
            0.0,
            base_cam_rot.z + 0.042 * math.sin(ang),
        )
        cam_169.keyframe_insert("location", frame=f)
        cam_169.keyframe_insert("rotation_euler", frame=f)

# Reset to frame 1 & save animated .blend!
scene.frame_set(1)
bpy.ops.wm.save_as_mainfile(filepath=BLEND_PATH)
print(f"[JVSL] Saved animated scene to {BLEND_PATH}")

# ============================================================================
# 2. EXPORT INTERACTIVE 3D SLIME KING MASCOT AS GLB FOR THREE.JS
# ============================================================================
# Select only JVSL_Slime collection objects for a super clean, lightweight interactive 3D figurine!
bpy.ops.object.select_all(action='DESELECT')
col_slime = bpy.data.collections.get("JVSL_Slime")
if col_slime:
    for obj in col_slime.all_objects:
        obj.select_set(True)

# Temporarily optimize curve resolution for fast web GLB loading (~1MB instead of 6.5MB)
if col_slime:
    for obj in col_slime.all_objects:
        if obj.type == 'CURVE' and obj.data:
            obj.data.resolution_u = min(obj.data.resolution_u, 10)
            obj.data.bevel_resolution = min(obj.data.bevel_resolution, 4)

# Note: glTF exporter automatically converts Curve objects to meshes when exporting!
# Let's temporarily center slime_root at origin (0,0,0) for clean Three.js OrbitControls!
orig_loc = slime_root.location.copy()
orig_rot = slime_root.rotation_euler.copy()
orig_scale = slime_root.scale.copy()
# Temporarily mute animation on slime_root during GLB export so it exports cleanly at origin
if slime_root.animation_data:
    slime_root.animation_data.action = None
slime_root.location = (0.0, 0.0, 0.28)
slime_root.rotation_euler = (0.0, 0.0, math.pi)  # Face +Z in glTF/Three.js!
slime_root.scale = (1.0, 1.0, 1.0)
bpy.context.view_layer.update()

bpy.ops.export_scene.gltf(
    filepath=GLB_PATH,
    export_format='GLB',
    use_selection=True,
    export_apply=True,
    export_materials='EXPORT',
    export_animations=False,  # Three.js drives procedural + interactive spring animations!
)
print(f"[JVSL] Exported interactive 3D GLB -> {GLB_PATH}")

# Restore slime_root transform & reload saved animated .blend cleanly before video render!
bpy.ops.wm.open_mainfile(filepath=BLEND_PATH)
scene = bpy.context.scene

# ============================================================================
# 3. RENDER 4-SECOND SEAMLESS LOOPING MP4 VIDEO (BLENDER 5.3 EEVEE GPU — FAST & SILKY!)
# ============================================================================
# Use EEVEE for real-time 96-frame 24fps video rendering (~0.4s/frame = < 45s total!)
for eng in ('BLENDER_EEVEE', 'BLENDER_EEVEE_NEXT'):
    try:
        scene.render.engine = eng
        break
    except Exception:
        continue

try:
    scene.eevee.taa_render_samples = 32
    scene.eevee.use_raytracing = True
except Exception:
    pass

scene.camera = bpy.data.objects["JVSL_Camera_169"]
scene.render.resolution_x = 1280
scene.render.resolution_y = 720
scene.render.resolution_percentage = 100
scene.render.fps = FPS
scene.frame_start = 1
scene.frame_end = FRAMES

scene.render.image_settings.media_type = 'VIDEO'
scene.render.ffmpeg.format = 'MPEG4'
scene.render.ffmpeg.codec = 'H264'
scene.render.ffmpeg.constant_rate_factor = 'HIGH'
scene.render.ffmpeg.ffmpeg_preset = 'GOOD'
scene.render.ffmpeg.audio_codec = 'NONE'
scene.render.filepath = MP4_PATH

bpy.ops.render.render(animation=True)
print(f"[JVSL] Rendered 4-second seamless looping MP4 -> {MP4_PATH}")
