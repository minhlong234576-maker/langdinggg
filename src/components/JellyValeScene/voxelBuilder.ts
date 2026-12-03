import * as THREE from 'three'
import type { Landmark3D, LightingPreset } from '../../data/server'

interface VoxelEntry {
  x: number
  y: number
  z: number
  scale?: number
}

export interface BuiltJellyValeWorld {
  root: THREE.Group
  islandGroup: THREE.Group
  airshipGroup: THREE.Group
  satelliteA: THREE.Group
  satelliteB: THREE.Group
  beaconBeam: THREE.Mesh
  beaconRing: THREE.Mesh
  lanternLights: THREE.PointLight[]
  petals: THREE.Points
  petalBase: Float32Array
  petalVel: Float32Array
  fireflies: THREE.Points
  fireflyBase: Float32Array
  stars: THREE.Points
  hitTargets: THREE.Object3D[]
  hoverRing: THREE.Mesh
  triggerBurst: (origin?: THREE.Vector3) => void
  dispose: () => void
}

function seededRandom(seed: number): () => number {
  let s = seed % 2147483647
  if (s <= 0) s += 2147483646
  return () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
}

function createSoftCircleTexture(innerColor: string, outerColor: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 64
  canvas.height = 64
  const ctx = canvas.getContext('2d')
  if (ctx) {
    const grad = ctx.createRadialGradient(32, 32, 4, 32, 32, 30)
    grad.addColorStop(0, innerColor)
    grad.addColorStop(0.55, outerColor)
    grad.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, 64, 64)
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

function createInstancedVoxels(
  sharedGeo: THREE.BoxGeometry,
  material: THREE.Material,
  entries: VoxelEntry[],
  castShadow = true,
  receiveShadow = true
): THREE.InstancedMesh {
  const mesh = new THREE.InstancedMesh(sharedGeo, material, entries.length)
  const dummy = new THREE.Object3D()
  entries.forEach((v, i) => {
    dummy.position.set(v.x, v.y, v.z)
    const sc = v.scale ?? 1
    dummy.scale.set(sc, sc, sc)
    dummy.updateMatrix()
    mesh.setMatrixAt(i, dummy.matrix)
  })
  mesh.instanceMatrix.needsUpdate = true
  mesh.castShadow = castShadow
  mesh.receiveShadow = receiveShadow
  return mesh
}

export function buildJellyValeWorld(): BuiltJellyValeWorld {
  const rand = seededRandom(20260420)
  const root = new THREE.Group()
  const islandGroup = new THREE.Group()
  root.add(islandGroup)

  const geometriesToDispose: THREE.BufferGeometry[] = []
  const materialsToDispose: THREE.Material[] = []
  const texturesToDispose: THREE.Texture[] = []

  const voxelGeo = new THREE.BoxGeometry(0.98, 0.98, 0.98)
  geometriesToDispose.push(voxelGeo)

  // Shared materials matching JellyVale's Sakura Fantasy voxel aesthetic
  const matGrass = new THREE.MeshStandardMaterial({ color: '#4f8c55', roughness: 0.88, metalness: 0.04 })
  const matMoss = new THREE.MeshStandardMaterial({ color: '#64a35d', roughness: 0.9, metalness: 0.02 })
  const matDirt = new THREE.MeshStandardMaterial({ color: '#6b4c3b', roughness: 0.92, metalness: 0.03 })
  const matStone = new THREE.MeshStandardMaterial({ color: '#4d5061', roughness: 0.86, metalness: 0.08 })
  const matDeepslate = new THREE.MeshStandardMaterial({ color: '#2b2c3a', roughness: 0.85, metalness: 0.12 })
  const matCherryBark = new THREE.MeshStandardMaterial({ color: '#3b242c', roughness: 0.9, metalness: 0.05 })
  const matCherryPlank = new THREE.MeshStandardMaterial({ color: '#e6a8ba', roughness: 0.72, metalness: 0.05 })
  const matSakuraLight = new THREE.MeshStandardMaterial({
    color: '#fbcfe8',
    emissive: '#9d174d',
    emissiveIntensity: 0.14,
    roughness: 0.72,
  })
  const matSakuraMid = new THREE.MeshStandardMaterial({
    color: '#f472b6',
    emissive: '#831843',
    emissiveIntensity: 0.18,
    roughness: 0.74,
  })
  const matSakuraDeep = new THREE.MeshStandardMaterial({
    color: '#db2777',
    emissive: '#6d1239',
    emissiveIntensity: 0.2,
    roughness: 0.78,
  })
  const matLantern = new THREE.MeshStandardMaterial({
    color: '#fef08a',
    emissive: '#fbbf24',
    emissiveIntensity: 2.1,
    roughness: 0.25,
  })
  const matCrimsonGlow = new THREE.MeshStandardMaterial({
    color: '#fda4af',
    emissive: '#e11d48',
    emissiveIntensity: 1.5,
    roughness: 0.3,
  })
  const matAmethyst = new THREE.MeshStandardMaterial({
    color: '#c084fc',
    emissive: '#9333ea',
    emissiveIntensity: 0.8,
    roughness: 0.2,
    metalness: 0.25,
  })
  const matQuartz = new THREE.MeshStandardMaterial({ color: '#efe9f4', roughness: 0.42, metalness: 0.15 })
  const matWater = new THREE.MeshStandardMaterial({
    color: '#38bdf8',
    emissive: '#0c4a6e',
    emissiveIntensity: 0.35,
    roughness: 0.15,
    metalness: 0.2,
    transparent: true,
    opacity: 0.84,
  })

  materialsToDispose.push(
    matGrass,
    matMoss,
    matDirt,
    matStone,
    matDeepslate,
    matCherryBark,
    matCherryPlank,
    matSakuraLight,
    matSakuraMid,
    matSakuraDeep,
    matLantern,
    matCrimsonGlow,
    matAmethyst,
    matQuartz,
    matWater
  )

  const buckets = {
    grass: [] as VoxelEntry[],
    moss: [] as VoxelEntry[],
    dirt: [] as VoxelEntry[],
    stone: [] as VoxelEntry[],
    deepslate: [] as VoxelEntry[],
    bark: [] as VoxelEntry[],
    plank: [] as VoxelEntry[],
    sakuraLight: [] as VoxelEntry[],
    sakuraMid: [] as VoxelEntry[],
    sakuraDeep: [] as VoxelEntry[],
    lantern: [] as VoxelEntry[],
    crimson: [] as VoxelEntry[],
    amethyst: [] as VoxelEntry[],
    quartz: [] as VoxelEntry[],
    water: [] as VoxelEntry[],
  }

  // 1. Floating Layered Voxel Island + Crystal Pond
  const islandRadius = 6.3
  for (let x = -7; x <= 7; x++) {
    for (let z = -7; z <= 7; z++) {
      const dist = Math.hypot(x * 0.96, z * 1.04)
      const edgeNoise = Math.sin(x * 0.7) * 0.65 + Math.cos(z * 0.65) * 0.65
      const r = islandRadius + edgeNoise
      if (dist > r) continue

      // Pond carving at front-left (-3..-1, 2..4)
      const inPond = x >= -3 && x <= 0 && z >= 2 && z <= 4 && Math.hypot(x + 1.5, z - 3) < 2.1
      // Plaza cobblestone path at front-right (1..4, 1..4)
      const inPlaza = x >= 1 && x <= 4 && z >= 1 && z <= 4

      if (inPond) {
        buckets.water.push({ x, y: -0.1, z })
        buckets.stone.push({ x, y: -1, z })
      } else if (inPlaza) {
        buckets.stone.push({ x, y: 0, z })
      } else if (rand() > 0.72) {
        buckets.moss.push({ x, y: 0, z })
      } else {
        buckets.grass.push({ x, y: 0, z })
      }

      const depth = Math.max(1, Math.round((r - dist) * 1.18 + (rand() * 0.9 - 0.3)))
      for (let dy = 1; dy <= depth; dy++) {
        if (dy === 1 && !inPond) {
          buckets.dirt.push({ x, y: -dy, z })
        } else if (dy <= 3) {
          buckets.stone.push({ x, y: -dy, z })
        } else {
          buckets.deepslate.push({ x, y: -dy, z })
        }
      }

      // Hanging amethyst crystal shards beneath island rim
      if (depth >= 4 && dist < 3.5 && rand() > 0.88) {
        buckets.amethyst.push({ x, y: -(depth + 1), z, scale: 0.72 })
      }
    }
  }

  // Amethyst cluster beside the crystal pond
  buckets.amethyst.push(
    { x: -3.6, y: 0.85, z: 2.3, scale: 0.7 },
    { x: -3.2, y: 1.45, z: 2.0, scale: 0.52 },
    { x: -2.8, y: 0.75, z: 4.5, scale: 0.62 }
  )

  // 2. Signature Giant Glowing Sakura World Tree (center-back at -1.5, 1, -1.5)
  const tx = -1.5
  const tz = -1.5
  // Flared roots
  for (const [rx, rz] of [
    [-1.4, 0],
    [1.4, 0],
    [0, -1.4],
    [0, 1.4],
    [-1, -1],
    [1, 1],
  ]) {
    buckets.bark.push({ x: tx + rx, y: 0.7, z: tz + rz, scale: 0.92 })
  }
  // Trunk curving slightly upwards
  for (let y = 1; y <= 6; y++) {
    const leanX = y > 3 ? (y - 3) * 0.16 : 0
    buckets.bark.push(
      { x: tx + leanX, y, z: tz },
      { x: tx + 0.7 + leanX, y, z: tz },
      { x: tx + leanX, y, z: tz + 0.7 }
    )
  }
  // Sweeping main branches
  const branchDirs = [
    [-1.6, 0.8],
    [1.8, 0.7],
    [0.2, -1.7],
    [-1.2, -1.4],
    [1.4, -1.3],
    [0.6, 1.5],
  ]
  for (const [bx, bz] of branchDirs) {
    buckets.bark.push(
      { x: tx + bx * 0.6, y: 6.4, z: tz + bz * 0.6, scale: 0.85 },
      { x: tx + bx * 1.15, y: 7.2, z: tz + bz * 1.15, scale: 0.78 }
    )
  }
  // Massive tiered glowing Sakura canopy
  for (let x = -4; x <= 4; x++) {
    for (let z = -4; z <= 4; z++) {
      for (let y = 6; y <= 10; y++) {
        const dy = (y - 8) * 1.35
        const d = Math.hypot(x * 0.88, dy, z * 0.88)
        if (d > 3.9 + (rand() * 0.55 - 0.25)) continue
        // Hollow bottom center slightly so trunk shows
        if (y === 6 && Math.hypot(x, z) < 1.3) continue

        const wx = tx + x * 0.92
        const wy = y * 0.92 + 0.6
        const wz = tz + z * 0.92
        const r = rand()
        if (r > 0.92) {
          buckets.lantern.push({ x: wx, y: wy, z: wz, scale: 0.72 })
        } else if (r > 0.62) {
          buckets.sakuraLight.push({ x: wx, y: wy, z: wz })
        } else if (r > 0.26) {
          buckets.sakuraMid.push({ x: wx, y: wy, z: wz })
        } else {
          buckets.sakuraDeep.push({ x: wx, y: wy, z: wz })
        }
      }
    }
  }
  // Hanging crimson & golden lantern vines under the canopy (iconic from world-sakura-tree.jpg!)
  const vineSpots: Array<[number, number, number]> = [
    [tx - 2.6, 5.8, tz + 1.2],
    [tx + 2.5, 5.9, tz + 1.5],
    [tx - 1.9, 5.5, tz - 2.2],
    [tx + 1.9, 5.7, tz - 1.9],
    [tx + 0.3, 5.4, tz + 2.4],
  ]
  for (const [vx, vy, vz] of vineSpots) {
    buckets.crimson.push({ x: vx, y: vy, z: vz, scale: 0.42 })
    buckets.crimson.push({ x: vx, y: vy - 0.65, z: vz, scale: 0.38 })
    buckets.lantern.push({ x: vx, y: vy - 1.3, z: vz, scale: 0.48 })
  }

  // 3. Beacon Spire & Sakura Lantern Plaza (at +2.5, 1, +2.5)
  const px = 2.5
  const pz = 2.5
  for (let dx = -1; dx <= 1; dx++) {
    for (let dz = -1; dz <= 1; dz++) {
      buckets.quartz.push({ x: px + dx * 0.85, y: 0.85, z: pz + dz * 0.85, scale: 0.86 })
    }
  }
  buckets.quartz.push({ x: px, y: 1.65, z: pz, scale: 0.92 })
  buckets.lantern.push({ x: px, y: 2.35, z: pz, scale: 0.72 })

  // Cherry-wood lantern posts flanking the plaza (inspired by spawn-plaza.jpg)
  const postCoords: Array<[number, number]> = [
    [0.5, 4.4],
    [4.4, 0.5],
    [4.4, 4.4],
  ]
  for (const [lx, lz] of postCoords) {
    buckets.plank.push(
      { x: lx, y: 0.85, z: lz, scale: 0.36 },
      { x: lx, y: 1.55, z: lz, scale: 0.36 },
      { x: lx, y: 2.25, z: lz, scale: 0.36 }
    )
    buckets.lantern.push({ x: lx, y: 2.72, z: lz, scale: 0.46 })
  }

  // Add all instanced meshes to islandGroup
  const addBucket = (entries: VoxelEntry[], mat: THREE.Material, cast = true, receive = true) => {
    if (entries.length === 0) return
    islandGroup.add(createInstancedVoxels(voxelGeo, mat, entries, cast, receive))
  }

  addBucket(buckets.grass, matGrass)
  addBucket(buckets.moss, matMoss)
  addBucket(buckets.dirt, matDirt)
  addBucket(buckets.stone, matStone)
  addBucket(buckets.deepslate, matDeepslate)
  addBucket(buckets.bark, matCherryBark)
  addBucket(buckets.plank, matCherryPlank)
  addBucket(buckets.sakuraLight, matSakuraLight)
  addBucket(buckets.sakuraMid, matSakuraMid)
  addBucket(buckets.sakuraDeep, matSakuraDeep)
  addBucket(buckets.lantern, matLantern, false, false)
  addBucket(buckets.crimson, matCrimsonGlow, false, false)
  addBucket(buckets.amethyst, matAmethyst, true, true)
  addBucket(buckets.quartz, matQuartz)
  addBucket(buckets.water, matWater, false, true)

  // Vertical volumetric Beacon Light Beam
  const beamGeo = new THREE.CylinderGeometry(0.28, 0.42, 22, 16, 1, true)
  const beamMat = new THREE.MeshBasicMaterial({
    color: '#f9a8d4',
    transparent: true,
    opacity: 0.24,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  })
  geometriesToDispose.push(beamGeo)
  materialsToDispose.push(beamMat)
  const beaconBeam = new THREE.Mesh(beamGeo, beamMat)
  beaconBeam.position.set(px, 13.3, pz)
  islandGroup.add(beaconBeam)

  // Glowing rotating ring around beacon spire
  const ringGeo = new THREE.TorusGeometry(1.15, 0.045, 10, 40)
  const ringMat = new THREE.MeshBasicMaterial({
    color: '#fbcfe8',
    transparent: true,
    opacity: 0.55,
  })
  geometriesToDispose.push(ringGeo)
  materialsToDispose.push(ringMat)
  const beaconRing = new THREE.Mesh(ringGeo, ringMat)
  beaconRing.position.set(px, 2.35, pz)
  beaconRing.rotation.x = Math.PI / 2
  islandGroup.add(beaconRing)

  // 4. Floating Cherry-Blossom Hot Air Balloon / Sky Airship (separate bobbing group)
  const airshipGroup = new THREE.Group()
  airshipGroup.position.set(4.3, 8.6, -2.6)
  root.add(airshipGroup)

  const shipSakura: VoxelEntry[] = []
  const shipLight: VoxelEntry[] = []
  const shipPlank: VoxelEntry[] = []
  const shipLantern: VoxelEntry[] = []
  const shipQuartz: VoxelEntry[] = []

  // Sculpted voxel hot-air balloon envelope
  for (let x = -2; x <= 2; x++) {
    for (let y = -2; y <= 2; y++) {
      for (let z = -2; z <= 2; z++) {
        const d = Math.hypot(x * 0.95, y * 0.82, z * 0.95)
        if (d < 1.35 || d > 2.35) continue
        const vx = x * 0.62
        const vy = y * 0.62 + 1.5
        const vz = z * 0.62
        if (y === 0) {
          shipQuartz.push({ x: vx, y: vy, z: vz, scale: 0.64 })
        } else if ((x + z) % 2 === 0) {
          shipSakura.push({ x: vx, y: vy, z: vz, scale: 0.64 })
        } else {
          shipLight.push({ x: vx, y: vy, z: vz, scale: 0.64 })
        }
      }
    }
  }
  // Gondola ropes + wooden basket + hanging lanterns
  for (const [rx, rz] of [
    [-0.55, -0.55],
    [0.55, -0.55],
    [-0.55, 0.55],
    [0.55, 0.55],
  ]) {
    shipPlank.push({ x: rx, y: -0.35, z: rz, scale: 0.22 })
    shipPlank.push({ x: rx, y: -0.9, z: rz, scale: 0.22 })
  }
  for (let bx = -1; bx <= 1; bx++) {
    for (let bz = -1; bz <= 1; bz++) {
      shipPlank.push({ x: bx * 0.52, y: -1.45, z: bz * 0.52, scale: 0.52 })
    }
  }
  shipLantern.push(
    { x: 0, y: -0.9, z: 0, scale: 0.42 },
    { x: -1.6, y: 0.2, z: 0, scale: 0.32 },
    { x: 1.6, y: 0.2, z: 0, scale: 0.32 }
  )

  airshipGroup.add(
    createInstancedVoxels(voxelGeo, matSakuraMid, shipSakura, true, true),
    createInstancedVoxels(voxelGeo, matSakuraLight, shipLight, true, true),
    createInstancedVoxels(voxelGeo, matCherryPlank, shipPlank, true, true),
    createInstancedVoxels(voxelGeo, matQuartz, shipQuartz, true, true),
    createInstancedVoxels(voxelGeo, matLantern, shipLantern, false, false)
  )

  // 5. Two floating mini satellite islands
  const buildSatellite = (pos: [number, number, number], crystalOffset: number): THREE.Group => {
    const g = new THREE.Group()
    g.position.set(...pos)
    const gGrass: VoxelEntry[] = []
    const gStone: VoxelEntry[] = []
    const gSakura: VoxelEntry[] = []
    const gGlow: VoxelEntry[] = []
    for (let x = -1; x <= 1; x++) {
      for (let z = -1; z <= 1; z++) {
        if (Math.abs(x) + Math.abs(z) <= 2) {
          gGrass.push({ x: x * 0.72, y: 0, z: z * 0.72, scale: 0.72 })
          gStone.push({ x: x * 0.72, y: -0.72, z: z * 0.72, scale: 0.68 })
        }
      }
    }
    gStone.push({ x: 0, y: -1.4, z: 0, scale: 0.56 })
    gSakura.push(
      { x: 0, y: 0.9, z: 0, scale: 0.62 },
      { x: 0.45, y: 1.1, z: 0, scale: 0.5 },
      { x: -0.4, y: 1.15, z: 0.3, scale: 0.5 }
    )
    gGlow.push({ x: crystalOffset, y: 0.65, z: -0.35, scale: 0.4 })
    g.add(
      createInstancedVoxels(voxelGeo, matGrass, gGrass, false, true),
      createInstancedVoxels(voxelGeo, matStone, gStone, false, true),
      createInstancedVoxels(voxelGeo, matSakuraLight, gSakura, false, false),
      createInstancedVoxels(voxelGeo, matAmethyst, gGlow, false, false)
    )
    root.add(g)
    return g
  }

  const satelliteA = buildSatellite([-8.8, 3.2, -4.4], 0.35)
  const satelliteB = buildSatellite([8.4, 1.4, 5.2], -0.35)

  // Warm point lights for real 3D lantern glow
  const treeGlowLight = new THREE.PointLight('#f472b6', 24, 16, 1.6)
  treeGlowLight.position.set(tx, 6.2, tz)
  islandGroup.add(treeGlowLight)

  const beaconGlowLight = new THREE.PointLight('#fbbf24', 18, 12, 1.6)
  beaconGlowLight.position.set(px, 3.4, pz)
  islandGroup.add(beaconGlowLight)

  const airshipGlowLight = new THREE.PointLight('#fde68a', 14, 10, 1.7)
  airshipGlowLight.position.set(0, -0.8, 0)
  airshipGroup.add(airshipGlowLight)

  // 6. Particle System 1: Drifting Sakura Petals (320 particles)
  const petalCount = 320
  const petalPos = new Float32Array(petalCount * 3)
  const petalBase = new Float32Array(petalCount * 3)
  const petalVel = new Float32Array(petalCount * 3)
  for (let i = 0; i < petalCount; i++) {
    const angle = rand() * Math.PI * 2
    const rad = 1 + rand() * 10.5
    const x = Math.cos(angle) * rad
    const y = rand() * 13 - 1
    const z = Math.sin(angle) * rad
    petalPos[i * 3] = x
    petalPos[i * 3 + 1] = y
    petalPos[i * 3 + 2] = z
    petalBase[i * 3] = x
    petalBase[i * 3 + 1] = y
    petalBase[i * 3 + 2] = z
    petalVel[i * 3] = (rand() - 0.5) * 0.4
    petalVel[i * 3 + 1] = -(0.45 + rand() * 0.55)
    petalVel[i * 3 + 2] = (rand() - 0.5) * 0.4
  }
  const petalGeo = new THREE.BufferGeometry()
  petalGeo.setAttribute('position', new THREE.BufferAttribute(petalPos, 3))
  const petalTex = createSoftCircleTexture('rgba(255,220,240,1)', 'rgba(244,114,182,0.85)')
  const petalMat = new THREE.PointsMaterial({
    size: 0.34,
    map: petalTex,
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  })
  geometriesToDispose.push(petalGeo)
  materialsToDispose.push(petalMat)
  texturesToDispose.push(petalTex)
  const petals = new THREE.Points(petalGeo, petalMat)
  root.add(petals)

  // 7. Particle System 2: Warm Fireflies / Spores (140 particles)
  const fireflyCount = 140
  const fireflyPos = new Float32Array(fireflyCount * 3)
  const fireflyBase = new Float32Array(fireflyCount * 3)
  for (let i = 0; i < fireflyCount; i++) {
    const angle = rand() * Math.PI * 2
    const rad = 1.5 + rand() * 8.5
    const x = Math.cos(angle) * rad
    const y = 0.8 + rand() * 9.5
    const z = Math.sin(angle) * rad
    fireflyPos[i * 3] = x
    fireflyPos[i * 3 + 1] = y
    fireflyPos[i * 3 + 2] = z
    fireflyBase[i * 3] = x
    fireflyBase[i * 3 + 1] = y
    fireflyBase[i * 3 + 2] = z
  }
  const fireflyGeo = new THREE.BufferGeometry()
  fireflyGeo.setAttribute('position', new THREE.BufferAttribute(fireflyPos, 3))
  const fireflyTex = createSoftCircleTexture('rgba(255,250,210,1)', 'rgba(251,191,36,0.75)')
  const fireflyMat = new THREE.PointsMaterial({
    size: 0.24,
    map: fireflyTex,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  })
  geometriesToDispose.push(fireflyGeo)
  materialsToDispose.push(fireflyMat)
  texturesToDispose.push(fireflyTex)
  const fireflies = new THREE.Points(fireflyGeo, fireflyMat)
  root.add(fireflies)

  // 8. Particle System 3: Starlight Sky Dome (260 crisp stars)
  const starCount = 260
  const starPos = new Float32Array(starCount * 3)
  for (let i = 0; i < starCount; i++) {
    const theta = rand() * Math.PI * 2
    const phi = Math.acos(rand() * 0.85)
    const r = 34 + rand() * 14
    starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta)
    starPos[i * 3 + 1] = r * Math.cos(phi) + 2
    starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta)
  }
  const starGeo = new THREE.BufferGeometry()
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3))
  const starMat = new THREE.PointsMaterial({
    size: 0.26,
    color: '#f5ebff',
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
  })
  geometriesToDispose.push(starGeo)
  materialsToDispose.push(starMat)
  const stars = new THREE.Points(starGeo, starMat)
  root.add(stars)

  // 9. Invisible Raycast Hit Volumes for interactive 3D Landmark Clicking
  const hitMat = new THREE.MeshBasicMaterial({ visible: false })
  materialsToDispose.push(hitMat)

  const createHitVolume = (
    landmarkId: Landmark3D['id'],
    radius: number,
    position: [number, number, number],
    parent: THREE.Object3D
  ): THREE.Mesh => {
    const geo = new THREE.SphereGeometry(radius, 12, 10)
    geometriesToDispose.push(geo)
    const mesh = new THREE.Mesh(geo, hitMat)
    mesh.position.set(...position)
    mesh.userData = { landmarkId }
    parent.add(mesh)
    return mesh
  }

  const hitTargets: THREE.Object3D[] = [
    createHitVolume('world-tree', 4.3, [tx, 6.8, tz], islandGroup),
    createHitVolume('sky-airship', 2.6, [0, 0.6, 0], airshipGroup),
    createHitVolume('beacon-plaza', 2.4, [px, 2.2, pz], islandGroup),
  ]

  // Subtle hover indicator halo
  const hoverRingGeo = new THREE.RingGeometry(1.5, 1.72, 32)
  const hoverRingMat = new THREE.MeshBasicMaterial({
    color: '#f472b6',
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  })
  geometriesToDispose.push(hoverRingGeo)
  materialsToDispose.push(hoverRingMat)
  const hoverRing = new THREE.Mesh(hoverRingGeo, hoverRingMat)
  hoverRing.rotation.x = -Math.PI / 2
  root.add(hoverRing)

  const triggerBurst = (origin = new THREE.Vector3(tx, 6.5, tz)) => {
    const attr = petalGeo.getAttribute('position') as THREE.BufferAttribute
    const arr = attr.array as Float32Array
    for (let i = 0; i < 90; i++) {
      const idx = Math.floor(rand() * petalCount)
      const angle = rand() * Math.PI * 2
      const speed = 1.4 + rand() * 2.6
      arr[idx * 3] = origin.x + (rand() - 0.5) * 2
      arr[idx * 3 + 1] = origin.y + (rand() - 0.5) * 1.6
      arr[idx * 3 + 2] = origin.z + (rand() - 0.5) * 2
      petalVel[idx * 3] = Math.cos(angle) * speed
      petalVel[idx * 3 + 1] = 1.4 + rand() * 2.1
      petalVel[idx * 3 + 2] = Math.sin(angle) * speed
    }
    attr.needsUpdate = true
  }

  const dispose = () => {
    geometriesToDispose.forEach((g) => g.dispose())
    materialsToDispose.forEach((m) => m.dispose())
    texturesToDispose.forEach((t) => t.dispose())
  }

  return {
    root,
    islandGroup,
    airshipGroup,
    satelliteA,
    satelliteB,
    beaconBeam,
    beaconRing,
    lanternLights: [treeGlowLight, beaconGlowLight, airshipGlowLight],
    petals,
    petalBase,
    petalVel,
    fireflies,
    fireflyBase,
    stars,
    hitTargets,
    hoverRing,
    triggerBurst,
    dispose,
  }
}

export function getLightingPalette(mode: LightingPreset) {
  switch (mode) {
    case 'sunset':
      return {
        fogColor: new THREE.Color('#231326'),
        ambientColor: new THREE.Color('#f7c6b8'),
        ambientIntensity: 0.72,
        hemiSky: new THREE.Color('#fb923c'),
        hemiGround: new THREE.Color('#27172d'),
        hemiIntensity: 0.9,
        dirColor: new THREE.Color('#fdba74'),
        dirIntensity: 2.35,
        dirPos: new THREE.Vector3(-16, 11, 14),
        lanternMul: 1.05,
        starOpacity: 0.35,
      }
    case 'dawn':
      return {
        fogColor: new THREE.Color('#1d172c'),
        ambientColor: new THREE.Color('#fce7f3'),
        ambientIntensity: 0.85,
        hemiSky: new THREE.Color('#f9a8d4'),
        hemiGround: new THREE.Color('#2a233d'),
        hemiIntensity: 1.05,
        dirColor: new THREE.Color('#ffe4e6'),
        dirIntensity: 2.2,
        dirPos: new THREE.Vector3(15, 16, 12),
        lanternMul: 0.85,
        starOpacity: 0.25,
      }
    case 'aurora':
    default:
      return {
        fogColor: new THREE.Color('#0c0b16'),
        ambientColor: new THREE.Color('#c4b5fd'),
        ambientIntensity: 0.56,
        hemiSky: new THREE.Color('#38bdf8'),
        hemiGround: new THREE.Color('#1b1224'),
        hemiIntensity: 0.72,
        dirColor: new THREE.Color('#f9a8d4'),
        dirIntensity: 1.55,
        dirPos: new THREE.Vector3(12, 18, 10),
        lanternMul: 1.35,
        starOpacity: 0.88,
      }
  }
}

