import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'

export type SlimeAtmosphere = 'cosmic' | 'sakura' | 'royal'

interface SlimeKingScene3DProps {
  atmosphere: SlimeAtmosphere
  wireframe: boolean
  autoRotate: boolean
  pokeSignal: number
  magicSignal: number
  resetCameraSignal: number
  rotateStepSignal: { dir: -1 | 1; seq: number }
  onSlimeClicked?: () => void
}

function detectWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas')
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') || canvas.getContext('webgl'))
    )
  } catch {
    return false
  }
}

const ATMOSPHERE_PALETTES: Record<
  SlimeAtmosphere,
  {
    bg: string
    key: string
    rim: string
    fill: string
    orb: string
    ring: string
  }
> = {
  cosmic: {
    bg: '#090614',
    key: '#eef4ff',
    rim: '#a855f7',
    fill: '#f472b6',
    orb: '#8b5cf6',
    ring: '#a855f7',
  },
  sakura: {
    bg: '#100712',
    key: '#fff0f6',
    rim: '#f472b6',
    fill: '#fb923c',
    orb: '#f472b6',
    ring: '#f472b6',
  },
  royal: {
    bg: '#0c0812',
    key: '#fff4d6',
    rim: '#f5c542',
    fill: '#8b5cf6',
    orb: '#fbbf24',
    ring: '#f5c542',
  },
}

interface BurstParticle {
  mesh: THREE.Mesh
  vel: THREE.Vector3
  life: number
  maxLife: number
}

export function SlimeKingScene3D({
  atmosphere,
  wireframe,
  autoRotate,
  pokeSignal,
  magicSignal,
  resetCameraSignal,
  rotateStepSignal,
  onSlimeClicked,
}: SlimeKingScene3DProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [webglSupported] = useState<boolean>(() => detectWebGL())
  const [loaded, setLoaded] = useState(false)

  const atmosphereRef = useRef(atmosphere)
  const wireframeRef = useRef(wireframe)
  const autoRotateRef = useRef(autoRotate)
  const onSlimeClickedRef = useRef(onSlimeClicked)

  const applyAtmosphereRef = useRef<((mode: SlimeAtmosphere) => void) | null>(null)
  const applyWireframeRef = useRef<((wire: boolean) => void) | null>(null)
  const triggerPokeRef = useRef<(() => void) | null>(null)
  const triggerMagicRef = useRef<(() => void) | null>(null)
  const resetCamRef = useRef<(() => void) | null>(null)
  const stepRotateRef = useRef<((dir: -1 | 1) => void) | null>(null)

  useEffect(() => {
    onSlimeClickedRef.current = onSlimeClicked
  }, [onSlimeClicked])

  useEffect(() => {
    atmosphereRef.current = atmosphere
    applyAtmosphereRef.current?.(atmosphere)
  }, [atmosphere])

  useEffect(() => {
    wireframeRef.current = wireframe
    applyWireframeRef.current?.(wireframe)
  }, [wireframe])

  useEffect(() => {
    autoRotateRef.current = autoRotate
  }, [autoRotate])

  useEffect(() => {
    if (pokeSignal > 0) triggerPokeRef.current?.()
  }, [pokeSignal])

  useEffect(() => {
    if (magicSignal > 0) triggerMagicRef.current?.()
  }, [magicSignal])

  useEffect(() => {
    if (resetCameraSignal > 0) resetCamRef.current?.()
  }, [resetCameraSignal])

  useEffect(() => {
    if (rotateStepSignal.seq > 0) stepRotateRef.current?.(rotateStepSignal.dir)
  }, [rotateStepSignal])

  useEffect(() => {
    if (!webglSupported) return
    const container = containerRef.current
    if (!container) return

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const width = Math.max(1, container.clientWidth)
    const height = Math.max(1, container.clientHeight)

    const initialPal = ATMOSPHERE_PALETTES[atmosphereRef.current]
    const scene = new THREE.Scene()
    scene.background = new THREE.Color(initialPal.bg)
    scene.fog = new THREE.FogExp2(initialPal.bg, 0.045)

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 60)
    const defaultCamPos = new THREE.Vector3(0.35, 0.72, 5.45)
    const defaultTarget = new THREE.Vector3(0, 0.12, 0)
    camera.position.copy(defaultCamPos)

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.setSize(width, height, false)
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.05
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.domElement.style.display = 'block'
    renderer.domElement.style.width = '100%'
    renderer.domElement.style.height = '100%'
    renderer.domElement.style.cursor = 'grab'
    container.appendChild(renderer.domElement)

    // Studio IBL environment for glossy jelly & royal metallic gold
    const pmrem = new THREE.PMREMGenerator(renderer)
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04)
    scene.environment = envRT.texture
    scene.environmentIntensity = 0.55

    // Lighting rig
    const ambient = new THREE.AmbientLight('#e8dcff', 0.45)
    scene.add(ambient)

    const keyLight = new THREE.DirectionalLight(initialPal.key, 2.0)
    keyLight.position.set(-3.2, 4.8, 4.5)
    scene.add(keyLight)

    const rimLight = new THREE.DirectionalLight(initialPal.rim, 1.85)
    rimLight.position.set(2.4, 3.2, -4.6)
    scene.add(rimLight)

    const fillLight = new THREE.DirectionalLight(initialPal.fill, 0.95)
    fillLight.position.set(3.8, 1.5, 3.2)
    scene.add(fillLight)

    const orbLight = new THREE.PointLight(initialPal.orb, 4.5, 8, 1.6)
    orbLight.position.set(1.2, 0.65, 0.45)
    scene.add(orbLight)

    const localGeos: THREE.BufferGeometry[] = []
    const localMats: THREE.Material[] = []

    // Subtle twilight stage floor + glowing holographic rune ring
    const floorGeo = new THREE.CircleGeometry(7.5, 64)
    const floorMat = new THREE.MeshStandardMaterial({
      color: '#0c081a',
      roughness: 0.72,
      metalness: 0.18,
    })
    localGeos.push(floorGeo)
    localMats.push(floorMat)
    const floorMesh = new THREE.Mesh(floorGeo, floorMat)
    floorMesh.rotation.x = -Math.PI / 2
    floorMesh.position.y = -1.26
    scene.add(floorMesh)

    const runeRingGeo = new THREE.RingGeometry(1.52, 1.58, 72)
    const runeRingMat = new THREE.MeshBasicMaterial({
      color: initialPal.ring,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    })
    localGeos.push(runeRingGeo)
    localMats.push(runeRingMat)
    const runeRing = new THREE.Mesh(runeRingGeo, runeRingMat)
    runeRing.rotation.x = -Math.PI / 2
    runeRing.position.y = -1.24
    scene.add(runeRing)

    // Magic shockwave ring (expands on Cast Magic)
    const waveGeo = new THREE.RingGeometry(0.42, 0.52, 48)
    const waveMat = new THREE.MeshBasicMaterial({
      color: '#c084fc',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    })
    localGeos.push(waveGeo)
    localMats.push(waveMat)
    const magicWave = new THREE.Mesh(waveGeo, waveMat)
    magicWave.position.set(1.15, 0.52, 0.32)
    scene.add(magicWave)

    // Ambient orbiting cosmic stardust + sakura motes
    const moteCount = 64
    const motePositions = new Float32Array(moteCount * 3)
    const moteColors = new Float32Array(moteCount * 3)
    const c1 = new THREE.Color('#f472b6')
    const c2 = new THREE.Color('#a855f7')
    const c3 = new THREE.Color('#fde68a')
    for (let i = 0; i < moteCount; i++) {
      const r = 1.9 + Math.random() * 2.8
      const theta = Math.random() * Math.PI * 2
      const y = -1.0 + Math.random() * 3.2
      motePositions[i * 3] = Math.cos(theta) * r
      motePositions[i * 3 + 1] = y
      motePositions[i * 3 + 2] = Math.sin(theta) * r
      const chosen = i % 3 === 0 ? c1 : i % 3 === 1 ? c2 : c3
      moteColors[i * 3] = chosen.r
      moteColors[i * 3 + 1] = chosen.g
      moteColors[i * 3 + 2] = chosen.b
    }
    const moteGeo = new THREE.BufferGeometry()
    moteGeo.setAttribute('position', new THREE.BufferAttribute(motePositions, 3))
    moteGeo.setAttribute('color', new THREE.BufferAttribute(moteColors, 3))
    const moteMat = new THREE.PointsMaterial({
      size: 0.065,
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    })
    localGeos.push(moteGeo)
    localMats.push(moteMat)
    const motes = new THREE.Points(moteGeo, moteMat)
    scene.add(motes)

    // Interactive burst particle pool
    const burstGeo = new THREE.OctahedronGeometry(0.055, 0)
    localGeos.push(burstGeo)
    const burstParticles: BurstParticle[] = []

    const spawnBurst = (origin: THREE.Vector3, count: number, paletteHexes: string[]) => {
      for (let i = 0; i < count; i++) {
        const bMat = new THREE.MeshBasicMaterial({
          color: paletteHexes[i % paletteHexes.length],
          transparent: true,
          opacity: 1,
        })
        const mesh = new THREE.Mesh(burstGeo, bMat)
        mesh.position.copy(origin)
        const theta = Math.random() * Math.PI * 2
        const phi = Math.random() * Math.PI * 0.75
        const speed = 1.2 + Math.random() * 2.2
        const vel = new THREE.Vector3(
          Math.sin(phi) * Math.cos(theta) * speed,
          0.6 + Math.cos(phi) * speed,
          Math.sin(phi) * Math.sin(theta) * speed
        )
        scene.add(mesh)
        burstParticles.push({
          mesh,
          vel,
          life: 0,
          maxLife: 0.75 + Math.random() * 0.45,
        })
      }
    }

    // OrbitControls
    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true
    controls.dampingFactor = 0.06
    controls.enablePan = false
    controls.minDistance = 2.8
    controls.maxDistance = 8.5
    controls.minPolarAngle = Math.PI * 0.18
    controls.maxPolarAngle = Math.PI * 0.58
    controls.target.copy(defaultTarget)
    controls.update()

    // Loaded GLB references
    const mascotPivot = new THREE.Group()
    scene.add(mascotPivot)

    let slimeRootObj: THREE.Object3D | null = null
    let crownRootObj: THREE.Object3D | null = null
    let orbRootObj: THREE.Object3D | null = null
    let pixelPivotObj: THREE.Object3D | null = null
    let orbRingObj: THREE.Object3D | null = null
    let haloObj: THREE.Object3D | null = null
    const floatBubbleObjs: Array<{ obj: THREE.Object3D; baseY: number; phase: number }> = []
    const allMeshes: THREE.Mesh[] = []

    // Animation reaction states
    let pokeTimer = 0
    let magicTimer = 0

    const triggerPoke = () => {
      pokeTimer = 1.15
      spawnBurst(new THREE.Vector3(0, 0.35, 0.2), 24, ['#f472b6', '#a855f7', '#fde68a', '#93c5fd'])
    }

    const triggerMagic = () => {
      magicTimer = 1.35
      const orbWorld = new THREE.Vector3(1.15, 0.52, 0.32)
      if (orbRootObj) orbRootObj.getWorldPosition(orbWorld)
      magicWave.position.copy(orbWorld)
      spawnBurst(orbWorld, 30, ['#c084fc', '#fde68a', '#ffffff', '#60a5fa'])
    }

    triggerPokeRef.current = triggerPoke
    triggerMagicRef.current = triggerMagic

    resetCamRef.current = () => {
      camera.position.copy(defaultCamPos)
      controls.target.copy(defaultTarget)
      controls.update()
    }

    stepRotateRef.current = (dir: -1 | 1) => {
      const offset = camera.position.clone().sub(controls.target)
      offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), dir * (Math.PI / 6))
      camera.position.copy(controls.target).add(offset)
      controls.update()
    }

    applyAtmosphereRef.current = (mode: SlimeAtmosphere) => {
      const pal = ATMOSPHERE_PALETTES[mode]
      scene.background = new THREE.Color(pal.bg)
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.set(pal.bg)
      }
      keyLight.color.set(pal.key)
      rimLight.color.set(pal.rim)
      fillLight.color.set(pal.fill)
      orbLight.color.set(pal.orb)
      runeRingMat.color.set(pal.ring)
    }

    applyWireframeRef.current = (wire: boolean) => {
      for (const m of allMeshes) {
        const mats = Array.isArray(m.material) ? m.material : [m.material]
        for (const mat of mats) {
          if ('wireframe' in mat) {
            ;(mat as THREE.MeshStandardMaterial).wireframe = wire
          }
        }
      }
    }

    // Load exported Blender GLB
    const loader = new GLTFLoader()
    let disposed = false
    loader.load(
      '/models/jellyvale_slime_king.glb',
      (gltf) => {
        if (disposed) return
        const root = gltf.scene
        mascotPivot.add(root)

        root.traverse((child) => {
          if (child.name === 'JVSL_SlimeRoot') slimeRootObj = child
          if (child.name === 'JVSL_CrownRoot') crownRootObj = child
          if (child.name === 'JVSL_OrbRoot') orbRootObj = child
          if (child.name === 'JVSL_OrbPixelPivot') pixelPivotObj = child
          if (child.name.startsWith('JVSL_Orb_Ring')) orbRingObj = child
          if (child.name.startsWith('JVSL_CosmicHalo')) haloObj = child
          if (child.name.startsWith('JVSL_FloatBubble_')) {
            floatBubbleObjs.push({
              obj: child,
              baseY: child.position.y,
              phase: floatBubbleObjs.length * 0.9,
            })
          }

          if (child instanceof THREE.Mesh) {
            allMeshes.push(child)
            const mats = Array.isArray(child.material) ? child.material : [child.material]
            for (const mat of mats) {
              if (mat instanceof THREE.MeshStandardMaterial) {
                // Enhance glossy translucent cosmic jelly & orb bubble in real-time WebGL
                if (mat.name === 'JVSL_CosmicJelly') {
                  mat.color.set('#3b62f6')
                  mat.emissive.set('#282480')
                  mat.emissiveIntensity = 0.55
                  mat.roughness = 0.08
                  mat.metalness = 0.08
                  mat.transparent = true
                  mat.opacity = 0.88
                } else if (mat.name === 'JVSL_OrbBubble') {
                  mat.color.set('#7c9aff')
                  mat.emissive.set('#6d4aff')
                  mat.emissiveIntensity = 0.45
                  mat.roughness = 0.05
                  mat.transparent = true
                  mat.opacity = 0.42
                  mat.depthWrite = false
                } else if (mat.name === 'JVSL_GoldRoyal') {
                  mat.metalness = 0.92
                  mat.roughness = 0.18
                }
                if (wireframeRef.current) {
                  mat.wireframe = true
                }
              }
            }
          }
        })

        setLoaded(true)
      },
      undefined,
      () => {
        if (!disposed) setLoaded(true)
      }
    )

    // Pointer click raycasting on Slime King (distinguish click from orbit drag!)
    const raycaster = new THREE.Raycaster()
    const pointer = new THREE.Vector2()
    let downPos = { x: 0, y: 0 }

    const onPointerDown = (ev: PointerEvent) => {
      downPos = { x: ev.clientX, y: ev.clientY }
      renderer.domElement.style.cursor = 'grabbing'
    }

    const onPointerUp = (ev: PointerEvent) => {
      renderer.domElement.style.cursor = 'grab'
      const dist = Math.hypot(ev.clientX - downPos.x, ev.clientY - downPos.y)
      if (dist > 6 || allMeshes.length === 0) return

      const rect = renderer.domElement.getBoundingClientRect()
      pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1
      pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1
      raycaster.setFromCamera(pointer, camera)
      const hits = raycaster.intersectObjects(allMeshes, false)
      if (hits.length > 0) {
        const hitName = hits[0].object.name
        if (hitName.includes('Orb')) {
          triggerMagic()
        } else {
          triggerPoke()
        }
        onSlimeClickedRef.current?.()
      }
    }

    renderer.domElement.addEventListener('pointerdown', onPointerDown)
    renderer.domElement.addEventListener('pointerup', onPointerUp)

    // ResizeObserver
    const ro = new ResizeObserver(() => {
      const w = Math.max(1, container.clientWidth)
      const h = Math.max(1, container.clientHeight)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      renderer.setSize(w, h, false)
    })
    ro.observe(container)

    // Pause render loop when offscreen
    let isVisible = true
    const io = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true
      },
      { threshold: 0.05 }
    )
    io.observe(container)

    // Main 60fps animation loop
    const clock = new THREE.Clock()
    let rafId = 0

    const animate = () => {
      rafId = window.requestAnimationFrame(animate)
      if (!isVisible) return

      const dt = Math.min(clock.getDelta(), 0.05)
      const t = clock.elapsedTime

      controls.autoRotate = autoRotateRef.current && !reducedMotion
      controls.autoRotateSpeed = 1.15
      controls.update()

      if (!reducedMotion) {
        // Gentle floating + breathing idle
        let bounceY = 0
        let squash = 0.025 * Math.sin(t * 2.4)
        let extraSpin = 0

        if (pokeTimer > 0) {
          pokeTimer = Math.max(0, pokeTimer - dt)
          const p = 1.15 - pokeTimer
          bounceY = Math.abs(Math.sin(p * 6.5)) * 0.42 * Math.exp(-p * 2.8)
          squash += Math.sin(p * 18.0) * 0.16 * Math.exp(-p * 3.2)
          extraSpin = Math.sin(p * 6.0) * 0.35 * Math.exp(-p * 2.5)
        }

        if (magicTimer > 0) {
          magicTimer = Math.max(0, magicTimer - dt)
          const m = 1.35 - magicTimer
          const prog = m / 1.35
          magicWave.scale.setScalar(1 + prog * 4.2)
          magicWave.lookAt(camera.position)
          waveMat.opacity = Math.max(0, (1 - prog) * 0.85)
          orbLight.intensity = 4.5 + Math.sin(prog * Math.PI) * 10.0
        } else {
          waveMat.opacity = 0
          orbLight.intensity = 4.5 + Math.sin(t * 2.8) * 0.8
        }

        mascotPivot.position.y = Math.sin(t * 1.65) * 0.08 + bounceY
        mascotPivot.scale.set(1 - squash * 0.55, 1 + squash, 1 - squash * 0.55)
        if (slimeRootObj) {
          slimeRootObj.rotation.y = Math.sin(t * 0.9) * 0.08 + extraSpin
        }

        if (crownRootObj) {
          crownRootObj.rotation.z = 0.28 + Math.sin(t * 1.9 + 0.5) * 0.045
        }

        if (pixelPivotObj) {
          pixelPivotObj.rotation.y += dt * (magicTimer > 0 ? 7.5 : 1.45)
        }

        if (orbRingObj) {
          orbRingObj.rotation.z += dt * (magicTimer > 0 ? 5.2 : 0.95)
        }

        if (haloObj) {
          haloObj.rotation.z = Math.sin(t * 1.2) * 0.06
        }

        for (const fb of floatBubbleObjs) {
          fb.obj.position.y = fb.baseY + Math.sin(t * 1.9 + fb.phase) * 0.09
        }

        motes.rotation.y = t * 0.08
        runeRing.rotation.z = -t * 0.25
      }

      // Update burst particles
      for (let i = burstParticles.length - 1; i >= 0; i--) {
        const bp = burstParticles[i]
        bp.life += dt
        if (bp.life >= bp.maxLife) {
          scene.remove(bp.mesh)
          ;(bp.mesh.material as THREE.Material).dispose()
          burstParticles.splice(i, 1)
          continue
        }
        bp.vel.y -= 2.4 * dt
        bp.mesh.position.addScaledVector(bp.vel, dt)
        bp.mesh.rotation.x += dt * 5
        bp.mesh.rotation.y += dt * 4
        const alpha = 1 - bp.life / bp.maxLife
        ;(bp.mesh.material as THREE.MeshBasicMaterial).opacity = alpha
        bp.mesh.scale.setScalar(0.5 + alpha * 0.8)
      }

      renderer.render(scene, camera)
    }

    rafId = window.requestAnimationFrame(animate)

    return () => {
      disposed = true
      window.cancelAnimationFrame(rafId)
      io.disconnect()
      ro.disconnect()
      renderer.domElement.removeEventListener('pointerdown', onPointerDown)
      renderer.domElement.removeEventListener('pointerup', onPointerUp)
      controls.dispose()
      for (const bp of burstParticles) {
        scene.remove(bp.mesh)
        ;(bp.mesh.material as THREE.Material).dispose()
      }
      for (const g of localGeos) g.dispose()
      for (const m of localMats) m.dispose()
      envRT.dispose()
      pmrem.dispose()
      renderer.dispose()
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement)
      }
    }
  }, [webglSupported])

  if (!webglSupported) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-[#090614]">
        <img
          src="/media/jellyvale-slime-banner.jpg"
          alt="Hộp đèn 3D Slime King JellyVale"
          className="h-full w-full object-contain"
        />
      </div>
    )
  }

  return (
    <div ref={containerRef} className="relative h-full w-full overflow-hidden bg-[#090614]">
      {!loaded && (
        <div
          role="status"
          aria-busy="true"
          aria-label="Đang tải mô hình 3D Slime King"
          className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[#090614]"
        >
          <img
            src="/media/jellyvale-slime-banner.jpg"
            alt=""
            className="h-full w-full object-contain opacity-65"
          />
          <span className="absolute rounded-full border border-white/20 bg-[#050507]/85 px-4 py-1.5 font-mono text-xs text-[#f472b6] backdrop-blur-md">
            Đang tải mô hình 3D...
          </span>
        </div>
      )}
    </div>
  )
}

