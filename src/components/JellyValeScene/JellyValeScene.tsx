import { type MutableRefObject, useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { LANDMARKS_3D, type Landmark3D, type LightingPreset } from '../../data/server'
import { getLightingPalette } from './voxelBuilder'

export type RenderStyleMode = 'pbr' | 'wireframe'

interface JellyValeSceneProps {
  activeLandmark: Landmark3D['id']
  lightingPreset: LightingPreset
  renderMode: RenderStyleMode
  burstSignal: number
  scrollProgressRef: MutableRefObject<number>
  scrollStoryActive: boolean
  onSelectLandmark: (id: Landmark3D['id']) => void
  onUserOrbitStart?: () => void
  onModelReady?: (stats: { meshes: number; source: 'blender-glb' | 'fallback' }) => void
}

function detectWebGL(): boolean {
  if (typeof document === 'undefined') return true
  try {
    const canvas = document.createElement('canvas')
    return Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'))
  } catch {
    return false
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

function seededRandom(seed: number): () => number {
  let s = seed % 2147483647
  if (s <= 0) s += 2147483646
  return () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
}

export function JellyValeScene({
  activeLandmark,
  lightingPreset,
  renderMode,
  burstSignal,
  scrollProgressRef,
  scrollStoryActive,
  onSelectLandmark,
  onUserOrbitStart,
  onModelReady,
}: JellyValeSceneProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [webglSupported] = useState<boolean>(() => detectWebGL())

  const cameraGoalRef = useRef<{
    pos: THREE.Vector3
    target: THREE.Vector3
    active: boolean
  }>({
    pos: new THREE.Vector3(...LANDMARKS_3D[0].cameraPos),
    target: new THREE.Vector3(...LANDMARKS_3D[0].targetPos),
    active: false,
  })

  const lightingModeRef = useRef<LightingPreset>(lightingPreset)
  const renderModeRef = useRef<RenderStyleMode>(renderMode)
  const scrollStoryActiveRef = useRef<boolean>(scrollStoryActive)
  const burstFnRef = useRef<((origin?: THREE.Vector3) => void) | null>(null)
  const applyWireframeRef = useRef<((wire: boolean) => void) | null>(null)
  const onSelectRef = useRef(onSelectLandmark)
  const onUserOrbitStartRef = useRef(onUserOrbitStart)
  const onModelReadyRef = useRef(onModelReady)

  useEffect(() => {
    onSelectRef.current = onSelectLandmark
  }, [onSelectLandmark])

  useEffect(() => {
    onUserOrbitStartRef.current = onUserOrbitStart
  }, [onUserOrbitStart])

  useEffect(() => {
    onModelReadyRef.current = onModelReady
  }, [onModelReady])

  useEffect(() => {
    lightingModeRef.current = lightingPreset
  }, [lightingPreset])

  useEffect(() => {
    renderModeRef.current = renderMode
    applyWireframeRef.current?.(renderMode === 'wireframe')
  }, [renderMode])

  useEffect(() => {
    scrollStoryActiveRef.current = scrollStoryActive
  }, [scrollStoryActive])

  useEffect(() => {
    if (scrollStoryActive) return
    const lm = LANDMARKS_3D.find((item) => item.id === activeLandmark) ?? LANDMARKS_3D[0]
    cameraGoalRef.current.pos.set(...lm.cameraPos)
    cameraGoalRef.current.target.set(...lm.targetPos)
    cameraGoalRef.current.active = true
  }, [activeLandmark, scrollStoryActive])

  useEffect(() => {
    if (burstSignal > 0) {
      burstFnRef.current?.()
    }
  }, [burstSignal])

  useEffect(() => {
    const container = containerRef.current
    if (!container || !webglSupported) return

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const rand = seededRandom(20261203)

    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: false,
        powerPreference: 'high-performance',
      })
    } catch {
      return
    }

    const width = Math.max(1, container.clientWidth || window.innerWidth)
    const height = Math.max(1, container.clientHeight || window.innerHeight)

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setSize(width, height)
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 0.92
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFShadowMap
    renderer.domElement.style.display = 'block'
    renderer.domElement.style.width = '100%'
    renderer.domElement.style.height = '100%'
    renderer.domElement.setAttribute('role', 'img')
    renderer.domElement.setAttribute(
      'aria-label',
      'Mô hình 3D Blender PBR đảo nổi hoa anh đào JellyVale có hiệu ứng bloom và đường bay camera theo cuộn trang'
    )
    container.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    const initialPalette = getLightingPalette(lightingModeRef.current)
    scene.background = initialPalette.fogColor.clone()
    const fog = new THREE.FogExp2(initialPalette.fogColor, 0.0145)
    scene.fog = fog

    // PBR Studio Environment Reflections (PMREM RoomEnvironment)
    const pmremGenerator = new THREE.PMREMGenerator(renderer)
    const roomEnv = new RoomEnvironment()
    const envRT = pmremGenerator.fromScene(roomEnv, 0.04)
    scene.environment = envRT.texture
    scene.environmentIntensity = 0.32
    roomEnv.dispose()

    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 140)
    camera.position.set(19.2, 11.8, 20.2)
    camera.lookAt(0.4, 3.8, -0.3)

    // Selective Emissive Bloom Post-Processing Pipeline (only bright emissives bloom!)
    const composer = new EffectComposer(renderer)
    composer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    composer.setSize(width, height)
    const renderPass = new RenderPass(scene, camera)
    const bloomPass = new UnrealBloomPass(new THREE.Vector2(width, height), 0.24, 0.42, 1.08)
    const outputPass = new OutputPass()
    composer.addPass(renderPass)
    composer.addPass(bloomPass)
    composer.addPass(outputPass)

    // Smooth CatmullRom spline paths for continuous Scrollytelling camera choreography
    const cameraPath = new THREE.CatmullRomCurve3([
      new THREE.Vector3(19.2, 11.8, 20.2), // Chapter 1: Balanced wide museum shot
      new THREE.Vector3(-10.4, 8.6, 12.4), // Chapter 2: Underneath glowing Sakura World Tree
      new THREE.Vector3(13.4, 13.6, 9.6), // Chapter 3: High altitude beside Montgolfier Cherry Airship
      new THREE.Vector3(10.8, 5.6, 12.6), // Chapter 4: Low hero swoop at Armillary Beacon Sanctuary
    ])

    const targetPath = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.4, 3.8, -0.3),
      new THREE.Vector3(-1.4, 5.6, -1.4),
      new THREE.Vector3(4.0, 8.8, -2.5),
      new THREE.Vector3(2.4, 2.6, 2.4),
    ])

    // Cinematic 3-Point + Lantern Lighting Rig
    const ambientLight = new THREE.AmbientLight(initialPalette.ambientColor, initialPalette.ambientIntensity * 0.7)
    const hemiLight = new THREE.HemisphereLight(
      initialPalette.hemiSky,
      initialPalette.hemiGround,
      initialPalette.hemiIntensity * 0.85
    )
    const dirLight = new THREE.DirectionalLight(initialPalette.dirColor, initialPalette.dirIntensity)
    dirLight.position.copy(initialPalette.dirPos)
    dirLight.castShadow = true
    dirLight.shadow.mapSize.set(1024, 1024)
    dirLight.shadow.camera.near = 2
    dirLight.shadow.camera.far = 52
    dirLight.shadow.camera.left = -13
    dirLight.shadow.camera.right = 13
    dirLight.shadow.camera.top = 15
    dirLight.shadow.camera.bottom = -11
    dirLight.shadow.bias = -0.0006

    const rimLight = new THREE.DirectionalLight('#f472b6', 0.9)
    rimLight.position.set(-14, 9, -14)

    scene.add(ambientLight, hemiLight, dirLight, rimLight)

    // Warm local point lights matching Blender lanterns
    const treeGlowLight = new THREE.PointLight('#f472b6', 26, 17, 1.5)
    treeGlowLight.position.set(-1.5, 6.4, -1.5)
    const beaconGlowLight = new THREE.PointLight('#fbbf24', 20, 14, 1.5)
    beaconGlowLight.position.set(2.5, 3.4, 2.5)
    const airshipGlowLight = new THREE.PointLight('#fde68a', 16, 11, 1.6)
    airshipGlowLight.position.set(4.4, 8.2, -2.6)
    scene.add(treeGlowLight, beaconGlowLight, airshipGlowLight)
    const lanternLights = [treeGlowLight, beaconGlowLight, airshipGlowLight]

    // Shared disposable pools for procedural atmosphere & volumetric effects
    const localGeos: THREE.BufferGeometry[] = []
    const localMats: THREE.Material[] = []
    const localTexs: THREE.Texture[] = []

    // Volumetric Beacon Light Beam rising from Sanctuary
    const beamGeo = new THREE.CylinderGeometry(0.24, 0.44, 24, 20, 1, true)
    const beamMat = new THREE.MeshBasicMaterial({
      color: '#f9a8d4',
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
    localGeos.push(beamGeo)
    localMats.push(beamMat)
    const beaconBeam = new THREE.Mesh(beamGeo, beamMat)
    beaconBeam.position.set(2.5, 14.5, 2.5)
    scene.add(beaconBeam)

    // Particle System 1: Drifting Sakura Petals (320 particles)
    const petalCount = 320
    const petalPos = new Float32Array(petalCount * 3)
    const petalBase = new Float32Array(petalCount * 3)
    const petalVel = new Float32Array(petalCount * 3)
    for (let i = 0; i < petalCount; i++) {
      const angle = rand() * Math.PI * 2
      const rad = 1.2 + rand() * 11
      const x = Math.cos(angle) * rad
      const y = rand() * 14 - 1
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
      size: 0.32,
      map: petalTex,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
    localGeos.push(petalGeo)
    localMats.push(petalMat)
    localTexs.push(petalTex)
    const petals = new THREE.Points(petalGeo, petalMat)
    scene.add(petals)

    // Particle System 2: Golden Fireflies (150 particles)
    const fireflyCount = 150
    const fireflyPos = new Float32Array(fireflyCount * 3)
    const fireflyBase = new Float32Array(fireflyCount * 3)
    for (let i = 0; i < fireflyCount; i++) {
      const angle = rand() * Math.PI * 2
      const rad = 1.5 + rand() * 9
      const x = Math.cos(angle) * rad
      const y = 0.8 + rand() * 10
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
      size: 0.22,
      map: fireflyTex,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
    localGeos.push(fireflyGeo)
    localMats.push(fireflyMat)
    localTexs.push(fireflyTex)
    const fireflies = new THREE.Points(fireflyGeo, fireflyMat)
    scene.add(fireflies)

    // Particle System 3: Starlight Dome (260 stars)
    const starCount = 260
    const starPos = new Float32Array(starCount * 3)
    for (let i = 0; i < starCount; i++) {
      const theta = rand() * Math.PI * 2
      const phi = Math.acos(rand() * 0.85)
      const r = 36 + rand() * 16
      starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta)
      starPos[i * 3 + 1] = r * Math.cos(phi) + 2
      starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta)
    }
    const starGeo = new THREE.BufferGeometry()
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3))
    const starMat = new THREE.PointsMaterial({
      size: 0.24,
      color: '#f5f3ef',
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    })
    localGeos.push(starGeo)
    localMats.push(starMat)
    const stars = new THREE.Points(starGeo, starMat)
    scene.add(stars)

    // Interactive Petal Gust Burst callback
    burstFnRef.current = (origin = new THREE.Vector3(-1.5, 6.8, -1.5)) => {
      const attr = petalGeo.getAttribute('position') as THREE.BufferAttribute
      const arr = attr.array as Float32Array
      for (let i = 0; i < 95; i++) {
        const idx = Math.floor(rand() * petalCount)
        const angle = rand() * Math.PI * 2
        const speed = 1.6 + rand() * 2.8
        arr[idx * 3] = origin.x + (rand() - 0.5) * 2.2
        arr[idx * 3 + 1] = origin.y + (rand() - 0.5) * 1.6
        arr[idx * 3 + 2] = origin.z + (rand() - 0.5) * 2.2
        petalVel[idx * 3] = Math.cos(angle) * speed
        petalVel[idx * 3 + 1] = 1.5 + rand() * 2.2
        petalVel[idx * 3 + 2] = Math.sin(angle) * speed
      }
      attr.needsUpdate = true
    }

    // Invisible Raycast Hit Volumes + Hover Ring
    const hitMat = new THREE.MeshBasicMaterial({ visible: false })
    localMats.push(hitMat)
    const hitTargets: THREE.Object3D[] = []
    const makeHit = (landmarkId: Landmark3D['id'], radius: number, pos: [number, number, number]) => {
      const g = new THREE.SphereGeometry(radius, 12, 10)
      localGeos.push(g)
      const m = new THREE.Mesh(g, hitMat)
      m.position.set(...pos)
      m.userData = { landmarkId }
      scene.add(m)
      hitTargets.push(m)
      return m
    }
    makeHit('world-tree', 4.4, [-1.5, 7.2, -1.5])
    makeHit('sky-airship', 2.8, [4.4, 9.4, -2.6])
    makeHit('beacon-plaza', 2.4, [2.5, 2.5, 2.5])

    const hoverRingGeo = new THREE.RingGeometry(1.5, 1.72, 36)
    const hoverRingMat = new THREE.MeshBasicMaterial({
      color: '#f472b6',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    })
    localGeos.push(hoverRingGeo)
    localMats.push(hoverRingMat)
    const hoverRing = new THREE.Mesh(hoverRingGeo, hoverRingMat)
    hoverRing.rotation.x = -Math.PI / 2
    scene.add(hoverRing)

    // References to animated hierarchy nodes from Blender 5.3 GLB
    let loadedRoot: THREE.Object3D | null = null
    let islandNode: THREE.Object3D | null = null
    let airshipNode: THREE.Object3D | null = null
    let beaconCoreNode: THREE.Object3D | null = null
    let haloOuterNode: THREE.Object3D | null = null
    let haloInnerNode: THREE.Object3D | null = null
    let satANode: THREE.Object3D | null = null
    let satBNode: THREE.Object3D | null = null
    const glbMaterials: THREE.MeshStandardMaterial[] = []

    const applyWireframe = (wire: boolean) => {
      glbMaterials.forEach((mat) => {
        mat.wireframe = wire
      })
    }
    applyWireframeRef.current = applyWireframe

    let disposed = false
    const loader = new GLTFLoader()
    loader.load(
      '/models/jellyvale_island.glb',
      (gltf) => {
        if (disposed) {
          gltf.scene.traverse((obj) => {
            if ((obj as THREE.Mesh).isMesh) {
              const mesh = obj as THREE.Mesh
              mesh.geometry.dispose()
              const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
              mats.forEach((m) => m.dispose())
            }
          })
          return
        }

        loadedRoot = gltf.scene
        let meshCount = 0
        loadedRoot.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            meshCount++
            const mesh = obj as THREE.Mesh
            const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
            const isEmissiveOnly =
              mesh.name.includes('Lantern') ||
              mesh.name.includes('BeaconCore') ||
              mesh.name.includes('Water')
            mesh.castShadow = !isEmissiveOnly
            mesh.receiveShadow = !isEmissiveOnly
            mats.forEach((m) => {
              if ((m as THREE.MeshStandardMaterial).isMeshStandardMaterial) {
                const std = m as THREE.MeshStandardMaterial
                std.wireframe = renderModeRef.current === 'wireframe'
                glbMaterials.push(std)
              }
            })
          }
        })

        islandNode = loadedRoot.getObjectByName('JV_IslandRoot') ?? null
        airshipNode = loadedRoot.getObjectByName('JV_Airship') ?? null
        beaconCoreNode = loadedRoot.getObjectByName('JV_BeaconCore') ?? null
        haloOuterNode = loadedRoot.getObjectByName('JV_BeaconHaloOuter') ?? null
        haloInnerNode = loadedRoot.getObjectByName('JV_BeaconHaloInner') ?? null
        satANode = loadedRoot.getObjectByName('JV_SatelliteA') ?? null
        satBNode = loadedRoot.getObjectByName('JV_SatelliteB') ?? null

        scene.add(loadedRoot)
        onModelReadyRef.current?.({ meshes: meshCount, source: 'blender-glb' })
      },
      undefined,
      () => {
        // Fallback if GLB fails to load
        onModelReadyRef.current?.({ meshes: 0, source: 'fallback' })
      }
    )

    // OrbitControls (zoom disabled so page Lenis scrollytelling stays effortless!)
    const controls = new OrbitControls(camera, renderer.domElement)
    controls.target.set(0.4, 3.8, -0.3)
    controls.enableDamping = true
    controls.dampingFactor = 0.055
    controls.enablePan = false
    controls.enableZoom = false
    controls.maxPolarAngle = Math.PI * 0.58
    controls.minPolarAngle = Math.PI * 0.14
    controls.autoRotate = false

    const handleControlStart = () => {
      cameraGoalRef.current.active = false
      if (scrollStoryActiveRef.current) {
        scrollStoryActiveRef.current = false
        onUserOrbitStartRef.current?.()
      }
    }
    controls.addEventListener('start', handleControlStart)

    // Shared Raycaster
    const raycaster = new THREE.Raycaster()
    const pointerNdc = new THREE.Vector2(99, 99)
    let pointerInside = false
    let hoveredLandmark: Landmark3D['id'] | null = null
    let pointerDownPos = { x: 0, y: 0 }

    const updatePointer = (ev: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect()
      pointerNdc.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1
      pointerNdc.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1
      pointerInside = true
    }

    const handlePointerLeave = () => {
      pointerInside = false
      hoveredLandmark = null
      renderer.domElement.style.cursor = 'grab'
    }

    const handlePointerDown = (ev: PointerEvent) => {
      pointerDownPos = { x: ev.clientX, y: ev.clientY }
    }

    const handlePointerUp = (ev: PointerEvent) => {
      const moved = Math.hypot(ev.clientX - pointerDownPos.x, ev.clientY - pointerDownPos.y)
      if (moved > 7) return
      updatePointer(ev)
      raycaster.setFromCamera(pointerNdc, camera)
      const hits = raycaster.intersectObjects(hitTargets, true)
      if (hits.length > 0) {
        const hitId = hits[0].object.userData?.landmarkId as Landmark3D['id'] | undefined
        if (hitId) {
          onSelectRef.current(hitId)
          burstFnRef.current?.(hits[0].point)
        }
      }
    }

    renderer.domElement.style.cursor = 'grab'
    renderer.domElement.addEventListener('pointermove', updatePointer)
    renderer.domElement.addEventListener('pointerleave', handlePointerLeave)
    renderer.domElement.addEventListener('pointerdown', handlePointerDown)
    renderer.domElement.addEventListener('pointerup', handlePointerUp)

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(1, entry.contentRect.width)
        const h = Math.max(1, entry.contentRect.height)
        camera.aspect = w / h
        camera.updateProjectionMatrix()
        renderer.setSize(w, h, false)
        composer.setSize(w, h)
        bloomPass.setSize(w, h)
      }
    })
    resizeObserver.observe(container)

    let lastTimeMs = performance.now()
    let elapsed = 0
    let smoothProgress = 0
    const tempWorldPos = new THREE.Vector3()
    const splineCamPos = new THREE.Vector3()
    const splineTargetPos = new THREE.Vector3()
    const baseLanternIntensities = [16, 12, 10]

    const renderFrame = () => {
      const nowMs = performance.now()
      const dt = Math.min(Math.max(0, (nowMs - lastTimeMs) / 1000), 0.05)
      lastTimeMs = nowMs
      const motionScale = reducedMotion ? 0.15 : 1
      elapsed += dt * motionScale

      // Smoothly transition sky, fog & lighting mood
      const targetPal = getLightingPalette(lightingModeRef.current)
      const lightLerp = Math.min(1, dt * 2.8)
      fog.color.lerp(targetPal.fogColor, lightLerp)
      if (scene.background instanceof THREE.Color) {
        scene.background.lerp(targetPal.fogColor, lightLerp)
      }
      ambientLight.color.lerp(targetPal.ambientColor, lightLerp)
      ambientLight.intensity += (targetPal.ambientIntensity * 0.7 - ambientLight.intensity) * lightLerp
      hemiLight.color.lerp(targetPal.hemiSky, lightLerp)
      hemiLight.groundColor.lerp(targetPal.hemiGround, lightLerp)
      hemiLight.intensity += (targetPal.hemiIntensity * 0.85 - hemiLight.intensity) * lightLerp
      dirLight.color.lerp(targetPal.dirColor, lightLerp)
      dirLight.intensity += (targetPal.dirIntensity - dirLight.intensity) * lightLerp
      dirLight.position.lerp(targetPal.dirPos, lightLerp)

      lanternLights.forEach((light, idx) => {
        const pulse = 1 + Math.sin(elapsed * 2.2 + idx * 1.7) * 0.09
        const goal = baseLanternIntensities[idx] * targetPal.lanternMul * pulse
        light.intensity += (goal - light.intensity) * lightLerp
      })

      starMat.opacity += (targetPal.starOpacity - starMat.opacity) * lightLerp

      // Continuous Scroll-Driven Camera Progress
      const rawScroll = THREE.MathUtils.clamp(scrollProgressRef.current, 0, 1)
      smoothProgress += (rawScroll - smoothProgress) * Math.min(1, dt * 5.2)

      // Animate Blender-sculpted hierarchy nodes independently!
      if (islandNode) {
        islandNode.position.y = Math.sin(elapsed * 0.82) * 0.24
        islandNode.rotation.y = reducedMotion ? 0 : smoothProgress * 0.34
      }
      if (airshipNode) {
        airshipNode.position.y =
          8.6 + Math.sin(elapsed * 1.1 + 0.9) * 0.48 + Math.sin(smoothProgress * Math.PI) * 0.42
        airshipNode.rotation.y = Math.sin(elapsed * 0.45) * 0.22 - smoothProgress * 0.45
        airshipNode.rotation.z = Math.sin(elapsed * 0.9) * 0.045
      }
      if (beaconCoreNode) {
        beaconCoreNode.position.y = 2.55 + Math.sin(elapsed * 2.2) * 0.14
        beaconCoreNode.rotation.y = elapsed * 0.95
      }
      if (haloOuterNode) {
        haloOuterNode.rotation.z = elapsed * (0.55 + smoothProgress * 0.8)
        haloOuterNode.rotation.x = 0.35 + Math.sin(elapsed * 0.7) * 0.18
      }
      if (haloInnerNode) {
        haloInnerNode.rotation.y = -elapsed * (0.95 + smoothProgress * 1.1)
        haloInnerNode.rotation.x = -0.55 + Math.cos(elapsed * 0.8) * 0.22
      }
      if (satANode) {
        satANode.position.y = 3.2 + Math.sin(elapsed * 1.05 + 2.1) * 0.36
        satANode.rotation.y = elapsed * 0.14
      }
      if (satBNode) {
        satBNode.position.y = 1.4 + Math.cos(elapsed * 0.95 + 0.4) * 0.32
        satBNode.rotation.y = -elapsed * 0.12
      }

      beamMat.opacity = 0.16 + smoothProgress * 0.14 + Math.sin(elapsed * 2.4) * 0.035

      // Update falling sakura petals
      const petalAttr = petalGeo.getAttribute('position') as THREE.BufferAttribute
      const pArr = petalAttr.array as Float32Array
      for (let i = 0; i < petalCount; i++) {
        const i3 = i * 3
        petalVel[i3] += (Math.sin(elapsed * 0.7 + i) * 0.32 - petalVel[i3]) * dt * 1.4
        petalVel[i3 + 1] += (-0.62 - petalVel[i3 + 1]) * dt * 1.2
        petalVel[i3 + 2] += (Math.cos(elapsed * 0.6 + i * 0.5) * 0.28 - petalVel[i3 + 2]) * dt * 1.4

        pArr[i3] += petalVel[i3] * dt * motionScale
        pArr[i3 + 1] += petalVel[i3 + 1] * dt * motionScale
        pArr[i3 + 2] += petalVel[i3 + 2] * dt * motionScale

        if (pArr[i3 + 1] < -2.6) {
          pArr[i3] = petalBase[i3]
          pArr[i3 + 1] = 12.0 + (i % 5) * 0.5
          pArr[i3 + 2] = petalBase[i3 + 2]
        }
      }
      petalAttr.needsUpdate = true

      // Update fireflies
      const ffAttr = fireflyGeo.getAttribute('position') as THREE.BufferAttribute
      const ffArr = ffAttr.array as Float32Array
      for (let i = 0; i < fireflyCount; i++) {
        const i3 = i * 3
        ffArr[i3] = fireflyBase[i3] + Math.sin(elapsed * 0.9 + i * 0.7) * 0.55
        ffArr[i3 + 1] = fireflyBase[i3 + 1] + Math.cos(elapsed * 1.1 + i * 0.9) * 0.45
        ffArr[i3 + 2] = fireflyBase[i3 + 2] + Math.sin(elapsed * 0.8 + i * 1.3) * 0.55
      }
      ffAttr.needsUpdate = true

      // Camera Rig vs Free-Orbit
      if (scrollStoryActiveRef.current) {
        cameraPath.getPointAt(smoothProgress, splineCamPos)
        targetPath.getPointAt(smoothProgress, splineTargetPos)
        if (!reducedMotion && pointerInside) {
          splineCamPos.x += pointerNdc.x * 0.75
          splineCamPos.y += pointerNdc.y * 0.4
        }
        const rigLerp = Math.min(1, dt * 6.5)
        camera.position.lerp(splineCamPos, rigLerp)
        controls.target.lerp(splineTargetPos, rigLerp)
      } else if (cameraGoalRef.current.active) {
        const camLerp = Math.min(1, dt * 4.2)
        camera.position.lerp(cameraGoalRef.current.pos, camLerp)
        controls.target.lerp(cameraGoalRef.current.target, camLerp)
        if (
          camera.position.distanceTo(cameraGoalRef.current.pos) < 0.08 &&
          controls.target.distanceTo(cameraGoalRef.current.target) < 0.08
        ) {
          cameraGoalRef.current.active = false
        }
      }

      // Raycasting hover indicator
      if (pointerInside) {
        raycaster.setFromCamera(pointerNdc, camera)
        const hits = raycaster.intersectObjects(hitTargets, true)
        if (hits.length > 0) {
          const hitObj = hits[0].object
          const hitId = hitObj.userData?.landmarkId as Landmark3D['id'] | undefined
          if (hitId) {
            hoveredLandmark = hitId
            renderer.domElement.style.cursor = 'pointer'
            hitObj.getWorldPosition(tempWorldPos)
            hoverRing.position.set(tempWorldPos.x, tempWorldPos.y - 1.2, tempWorldPos.z)
            hoverRingMat.opacity += (0.75 - hoverRingMat.opacity) * Math.min(1, dt * 10)
          }
        } else {
          if (hoveredLandmark !== null) {
            hoveredLandmark = null
            renderer.domElement.style.cursor = 'grab'
          }
          hoverRingMat.opacity += (0 - hoverRingMat.opacity) * Math.min(1, dt * 10)
        }
      } else {
        hoverRingMat.opacity += (0 - hoverRingMat.opacity) * Math.min(1, dt * 10)
      }

      controls.update()
      composer.render()
    }

    let isInView = true
    const syncLoop = () => {
      if (document.hidden || !isInView) {
        renderer.setAnimationLoop(null)
      } else {
        lastTimeMs = performance.now()
        renderer.setAnimationLoop(renderFrame)
      }
    }

    const visibilityObserver = new IntersectionObserver(
      (entries) => {
        isInView = entries[0]?.isIntersecting ?? true
        syncLoop()
      },
      { threshold: 0.02 }
    )
    visibilityObserver.observe(container)
    document.addEventListener('visibilitychange', syncLoop)
    syncLoop()

    return () => {
      disposed = true
      document.removeEventListener('visibilitychange', syncLoop)
      visibilityObserver.disconnect()
      resizeObserver.disconnect()
      controls.removeEventListener('start', handleControlStart)
      controls.dispose()
      renderer.domElement.removeEventListener('pointermove', updatePointer)
      renderer.domElement.removeEventListener('pointerleave', handlePointerLeave)
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown)
      renderer.domElement.removeEventListener('pointerup', handlePointerUp)
      renderer.setAnimationLoop(null)
      localGeos.forEach((g) => g.dispose())
      localMats.forEach((m) => m.dispose())
      localTexs.forEach((t) => t.dispose())
      if (loadedRoot) {
        loadedRoot.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            const mesh = obj as THREE.Mesh
            mesh.geometry.dispose()
            const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
            mats.forEach((m) => m.dispose())
          }
        })
      }
      envRT.dispose()
      pmremGenerator.dispose()
      composer.dispose()
      renderer.dispose()
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement)
      }
    }
  }, [webglSupported, scrollProgressRef])

  if (!webglSupported) {
    return (
      <div className="relative h-full w-full overflow-hidden">
        <img
          src="/media/spawn-plaza.jpg"
          alt="Quảng trường hoa anh đào JellyVale lúc hoàng hôn"
          fetchPriority="high"
          className="h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#050507]/90 via-[#050507]/45 to-transparent" />
      </div>
    )
  }

  return <div ref={containerRef} className="h-full w-full select-none" />
}
