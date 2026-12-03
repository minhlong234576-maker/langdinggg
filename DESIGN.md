# JellyVale Design System (OpenDesign Aligned)

> Derived from OpenDesign skills (`design-taste-frontend`, `animate`, `threejs`) and JellyVale's in-game shader photography.

## Design Read
Interactive 3D Minecraft Survival SMP landing page for Vietnamese Java and Bedrock players, built with a twilight sakura-fantasy aesthetic, Tailwind CSS v4, Three.js interactive voxel diorama, Motion, and Phosphor Icons.

## Dials
- `DESIGN_VARIANCE`: 8 (asymmetric hero, mixed bento realm grid, cinema video split, horizontal scroll-snap gallery, interactive platform join panel)
- `MOTION_INTENSITY`: 7 (interactive WebGL voxel diorama, camera presets, raycasted landmarks, dynamic lighting cycles, spring transitions, CSS scroll progress)
- `VISUAL_DENSITY`: 4 (spacious visual storytelling letting photography and 3D render breathe)

## Color Tokens (Single Locked Theme: Deep Twilight Obsidian)
- `--bg-canvas`: `#0b0a12`
- `--bg-surface`: `#13111d`
- `--bg-elevated`: `#1b1829`
- `--border-subtle`: `rgba(244, 114, 182, 0.14)`
- `--border-default`: `rgba(255, 255, 255, 0.10)`
- `--text-primary`: `#f8f5fa`
- `--text-secondary`: `#bcb2cc`
- `--text-muted`: `#8b809e`
- `--accent-primary`: `#f472b6` (Sakura Blossom Rose, single UI accent locked across the entire page)
- `--accent-hover`: `#f9a8d4`
- `--accent-ink`: `#190913` (dark ink on Sakura Rose primary CTA, contrast > 8:1)
- `--status-online`: `#34d399` (semantic live server / 20.0 TPS indicator only)

## Typography
- Display and Body: `Be Vietnam Pro` (self-hosted via `@fontsource/be-vietnam-pro`) for crisp Vietnamese diacritics and modern geometric legibility.
- Technical / Coordinates / Server IP: `JetBrains Mono` (self-hosted via `@fontsource/jetbrains-mono`).

## Shape Consistency Lock
- Buttons and chips: `rounded-full`
- Cards, media frames, dialog panels: `rounded-xl` (12px)
- Code / IP copy fields: `rounded-lg` (8px)

## Motion Tokens (Emil Kowalski / OpenDesign `animate`)
- `--ease-out`: `cubic-bezier(0.23, 1, 0.32, 1)`
- `--ease-in-out`: `cubic-bezier(0.77, 0, 0.175, 1)`
- Hardware-accelerated `transform` and `opacity` only, wrapped in `prefers-reduced-motion` and `(hover: hover) and (pointer: fine)` guards.

