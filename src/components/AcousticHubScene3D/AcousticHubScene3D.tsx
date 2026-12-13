import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { ACOUSTIC_HUB_ZONES, type AcousticHubZoneId, type LightingPreset } from '../../data/server'

interface AcousticHubScene3DProps {
  activeZoneId: AcousticHubZoneId
  lightingPreset: LightingPreset
  wireframe: boolean
  autoRotate: boolean
  musicBurstSignal: number
  rotateStepSignal: { dir: -1 | 1; seq: number }
  onSelectZone: (zoneId: AcousticHubZoneId) => void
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

const LIGHTING_PALETTES: Record<
  LightingPreset,
  {
    bg: string
    fog: string
    sunColor: string
    sunInt: number
    rimColor: string
    rimInt: number
    hemiSky: string
    hemiGround: string
  }
> = {
  aurora: {
    bg: '#090714',
    fog: '#090714',
    sunColor: '#c7d2fe',
    sunInt: 1.65,
    rimColor: '#f472b6',
    rimInt: 1.35,
    hemiSky: '#c4b5fd',
    hemiGround: '#110d1f',
  },
  sunset: {
    bg: '#130914',
    fog: '#130914',
    sunColor: '#fdba74',
    sunInt: 2.15,
    rimColor: '#f472b6',
    rimInt: 1.55,
    hemiSky: '#fda4af',
    hemiGround: '#1a0d18',
  },
  dawn: {
    bg: '#110d1c',
    fog: '#110d1c',
    sunColor: '#fef3c7',
    sunInt: 2.25,
    rimColor: '#f9a8d4',
    rimInt: 1.15,
    hemiSky: '#fde68a',
    hemiGround: '#1b1428',
  },
}

interface AcousticNoteParticle {
  mesh: THREE.Mesh
  vel: THREE.Vector3
  life: number
  maxLife: number
}

export function AcousticHubScene3D({
  activeZoneId,
  lightingPreset,
  wireframe,
  autoRotate,
  musicBurstSignal,
  rotateStepSignal,
  onSelectZone,
}: AcousticHubScene3DProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [webglSupported] = useState<boolean>(() => detectWebGL())
  const [loaded, setLoaded] = useState(false)

  const activeZoneRef = useRef(activeZoneId)
  const lightingRef = useRef(lightingPreset)
  const wireframeRef = useRef(wireframe)
  const autoRotateRef = useRef(autoRotate)
  const onSelectZoneRef = useRef(onSelectZone)

  const flyToZoneRef = useRef<((id: AcousticHubZoneId) => void) | null>(null)
  const applyLightingRef = useRef<((preset: LightingPreset) => void) | null>(null)
  const applyWireframeRef = useRef<((wire: boolean) => void) | null>(null)
  const triggerMusicBurstRef = useRef<(() => void) | null>(null)
  const stepRotateRef = useRef<((dir: -1 | 1) => void) | null>(null)

  useEffect(() => {
    onSelectZoneRef.current = onSelectZone
  }, [onSelectZone])

  useEffect(() => {
    activeZoneRef.current = activeZoneId
    flyToZoneRef.current?.(activeZoneId)
  }, [activeZoneId])

  useEffect(() => {
    lightingRef.current = lightingPreset
    applyLightingRef.current?.(lightingPreset)
  }, [lightingPreset])

  useEffect(() => {
    wireframeRef.current = wireframe
    applyWireframeRef.current?.(wireframe)
  }, [wireframe])

  useEffect(() => {
    autoRotateRef.current = autoRotate
  }, [autoRotate])

  useEffect(() => {
    if (musicBurstSignal > 0) triggerMusicBurstRef.current?.()
  }, [musicBurstSignal])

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

    const initPal = LIGHTING_PALETTES[lightingRef.current]
    const scene = new THREE.Scene()
    scene.background = new THREE.Color(initPal.bg)
    scene.fog = new THREE.FogExp2(initPal.fog, 0.017)

    const initialZone =
      ACOUSTIC_HUB_ZONES.find((z) => z.id === activeZoneRef.current) ?? ACOUSTIC_HUB_ZONES[0]

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 140)
    camera.position.set(...initialZone.cameraPos)

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.setSize(width, height, false)
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.08
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.domElement.style.display = 'block'
    renderer.domElement.style.width = '100%'
    renderer.domElement.style.height = '100%'
    renderer.domElement.style.cursor = 'grab'
    container.appendChild(renderer.domElement)

    const pmrem = new THREE.PMREMGenerator(renderer)
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04)
    scene.environment = envRT.texture
    scene.environmentIntensity = 0.32

    // Lights
    const hemi = new THREE.HemisphereLight(initPal.hemiSky, initPal.hemiGround, 0.72)
    scene.add(hemi)

    const sunLight = new THREE.DirectionalLight(initPal.sunColor, initPal.sunInt)
    sunLight.position.set(14, 22, 16)
    scene.add(sunLight)

    const rimLight = new THREE.DirectionalLight(initPal.rimColor, initPal.rimInt)
    rimLight.position.set(-16, 12, -14)
    scene.add(rimLight)

    const stageLight = new THREE.PointLight('#e879f9', 14, 16, 1.5)
    stageLight.position.set(0, 2.2, -5.0)
    scene.add(stageLight)

    const plazaLight = new THREE.PointLight('#fde68a', 7.5, 14, 1.6)
    plazaLight.position.set(0, 2.6, 0)
    scene.add(plazaLight)

    const warpLight = new THREE.PointLight('#a855f7', 9.5, 11, 1.6)
    warpLight.position.set(-7.4, 2.0, -7.2)
    scene.add(warpLight)

    const localGeos: THREE.BufferGeometry[] = []
    const localMats: THREE.Material[] = []

    // OrbitControls
    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true
    controls.dampingFactor = 0.06
    controls.minDistance = 4.5
    controls.maxDistance = 30
    controls.minPolarAngle = Math.PI * 0.12
    controls.maxPolarAngle = Math.PI * 0.47
    controls.target.set(...initialZone.targetPos)
    controls.update()

    // Smooth camera transition state
    let camTransition: {
      startPos: THREE.Vector3
      endPos: THREE.Vector3
      startTarget: THREE.Vector3
      endTarget: THREE.Vector3
      progress: number
    } | null = null

    flyToZoneRef.current = (zoneId: AcousticHubZoneId) => {
      const z = ACOUSTIC_HUB_ZONES.find((item) => item.id === zoneId)
      if (!z) return
      if (reducedMotion) {
        camera.position.set(...z.cameraPos)
        controls.target.set(...z.targetPos)
        controls.update()
        return
      }
      camTransition = {
        startPos: camera.position.clone(),
        endPos: new THREE.Vector3(...z.cameraPos),
        startTarget: controls.target.clone(),
        endTarget: new THREE.Vector3(...z.targetPos),
        progress: 0,
      }
    }

    const onControlsStart = () => {
      camTransition = null
    }
    controls.addEventListener('start', onControlsStart)

    stepRotateRef.current = (dir: -1 | 1) => {
      camTransition = null
      const offset = camera.position.clone().sub(controls.target)
      offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), dir * (Math.PI / 6))
      camera.position.copy(controls.target).add(offset)
      controls.update()
    }

    applyLightingRef.current = (preset: LightingPreset) => {
      const pal = LIGHTING_PALETTES[preset]
      scene.background = new THREE.Color(pal.bg)
      if (scene.fog instanceof THREE.FogExp2) scene.fog.color.set(pal.fog)
      sunLight.color.set(pal.sunColor)
      sunLight.intensity = pal.sunInt
      rimLight.color.set(pal.rimColor)
      rimLight.intensity = pal.rimInt
      hemi.color.set(pal.hemiSky)
      hemi.groundColor.set(pal.hemiGround)
    }

    // Floating 3D interactive zone beacon markers
    const markerGeo = new THREE.OctahedronGeometry(0.24, 0)
    const ringGeo = new THREE.RingGeometry(0.32, 0.42, 32)
    localGeos.push(markerGeo, ringGeo)

    const markerMeshes: THREE.Mesh[] = []
    const markerMeta: Array<{
      id: AcousticHubZoneId
      mesh: THREE.Mesh
      ring: THREE.Mesh
      baseY: number
    }> = []

    ACOUSTIC_HUB_ZONES.filter((z) => z.id !== 'overview').forEach((z) => {
      const mMat = new THREE.MeshBasicMaterial({
        color: z.id === 'acoustic-stage' ? '#e879f9' : '#f472b6',
        transparent: true,
        opacity: 0.92,
      })
      const rMat = new THREE.MeshBasicMaterial({
        color: '#f5f3ef',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.45,
        depthWrite: false,
      })
      localMats.push(mMat, rMat)

      const mesh = new THREE.Mesh(markerGeo, mMat)
      const by = z.targetPos[1] + 2.3
      mesh.position.set(z.targetPos[0], by, z.targetPos[2])
      mesh.userData.zoneId = z.id
      scene.add(mesh)
      markerMeshes.push(mesh)

      const ring = new THREE.Mesh(ringGeo, rMat)
      ring.rotation.x = -Math.PI / 2
      ring.position.set(z.targetPos[0], by - 0.35, z.targetPos[2])
      scene.add(ring)

      markerMeta.push({ id: z.id, mesh, ring, baseY: by })
    })

    // Ambient floating sakura petals across the 101x101 Hub
    const petalCount = 120
    const petalPos = new Float32Array(petalCount * 3)
    for (let i = 0; i < petalCount; i++) {
      petalPos[i * 3] = (Math.random() - 0.5) * 20
      petalPos[i * 3 + 1] = 0.5 + Math.random() * 6.5
      petalPos[i * 3 + 2] = (Math.random() - 0.5) * 20
    }
    const petalGeo = new THREE.BufferGeometry()
    petalGeo.setAttribute('position', new THREE.BufferAttribute(petalPos, 3))
    const petalMat = new THREE.PointsMaterial({
      color: '#f9a8d4',
      size: 0.12,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    })
    localGeos.push(petalGeo)
    localMats.push(petalMat)
    const petals = new THREE.Points(petalGeo, petalMat)
    scene.add(petals)

    // Interactive Acoustic Stage music burst particles
    const noteGeo = new THREE.DodecahedronGeometry(0.11, 0)
    localGeos.push(noteGeo)
    const noteParticles: AcousticNoteParticle[] = []
    let stagePulse = 0

    const triggerMusicBurst = () => {
      stagePulse = 1.6
      const palette = ['#f472b6', '#c084fc', '#fde68a', '#38bdf8']
      for (let i = 0; i < 32; i++) {
        const nMat = new THREE.MeshBasicMaterial({
          color: palette[i % palette.length],
          transparent: true,
          opacity: 1,
        })
        const mesh = new THREE.Mesh(noteGeo, nMat)
        mesh.position.set(
          (Math.random() - 0.5) * 3.8,
          1.1 + Math.random() * 0.8,
          -5.0 + (Math.random() - 0.5) * 1.6
        )
        const vel = new THREE.Vector3(
          (Math.random() - 0.5) * 2.2,
          1.6 + Math.random() * 2.4,
          (Math.random() - 0.5) * 2.2
        )
        scene.add(mesh)
        noteParticles.push({
          mesh,
          vel,
          life: 0,
          maxLife: 1.1 + Math.random() * 0.7,
        })
      }
    }
    triggerMusicBurstRef.current = triggerMusicBurst

    // Load exact 101x101 JellyVale Acoustic Hub GLB
    const hubMeshes: THREE.Mesh[] = []
    applyWireframeRef.current = (wire: boolean) => {
      for (const m of hubMeshes) {
        const mats = Array.isArray(m.material) ? m.material : [m.material]
        for (const mat of mats) {
          if ('wireframe' in mat) {
            ;(mat as THREE.MeshStandardMaterial).wireframe = wire
          }
        }
      }
    }

    const loader = new GLTFLoader()
    let disposed = false
    loader.load(
      '/models/jellyvale_acoustic_hub.glb',
      (gltf) => {
        if (disposed) return
        scene.add(gltf.scene)
        gltf.scene.traverse((child) => {
          if (child instanceof THREE.Mesh) {
            hubMeshes.push(child)
            const mats = Array.isArray(child.material) ? child.material : [child.material]
            for (const mat of mats) {
              if (mat instanceof THREE.MeshStandardMaterial) {
                if (mat.name === 'JVHUB_water') {
                  mat.transparent = true
                  mat.opacity = 0.82
                  mat.roughness = 0.08
                }
                if (wireframeRef.current) mat.wireframe = true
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

    // Pointer raycasting for clicking 3D zone markers
    const raycaster = new THREE.Raycaster()
    const pointer = new THREE.Vector2()
    let downPos = { x: 0, y: 0 }

    const onPointerDown = (ev: PointerEvent) => {
      downPos = { x: ev.clientX, y: ev.clientY }
      renderer.domElement.style.cursor = 'grabbing'
    }

    const onPointerUp = (ev: PointerEvent) => {
      renderer.domElement.style.cursor = 'grab'
      if (Math.hypot(ev.clientX - downPos.x, ev.clientY - downPos.y) > 6) return
      const rect = renderer.domElement.getBoundingClientRect()
      pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1
      pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1
      raycaster.setFromCamera(pointer, camera)

      const hits = raycaster.intersectObjects(markerMeshes, false)
      if (hits.length > 0) {
        const zId = hits[0].object.userData.zoneId as AcousticHubZoneId | undefined
        if (zId) {
          onSelectZoneRef.current(zId)
          if (zId === 'acoustic-stage') triggerMusicBurst()
        }
      }
    }

    renderer.domElement.addEventListener('pointerdown', onPointerDown)
    renderer.domElement.addEventListener('pointerup', onPointerUp)

    const ro = new ResizeObserver(() => {
      const w = Math.max(1, container.clientWidth)
      const h = Math.max(1, container.clientHeight)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      renderer.setSize(w, h, false)
    })
    ro.observe(container)

    let isVisible = true
    const io = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true
      },
      { threshold: 0.05 }
    )
    io.observe(container)

    const clock = new THREE.Clock()
    let rafId = 0

    const animate = () => {
      rafId = window.requestAnimationFrame(animate)
      if (!isVisible) return

      const dt = Math.min(clock.getDelta(), 0.05)
      const t = clock.elapsedTime

      // Smooth camera glide
      if (camTransition) {
        camTransition.progress = Math.min(1, camTransition.progress + dt * 1.45)
        const e = 1 - Math.pow(1 - camTransition.progress, 3)
        camera.position.lerpVectors(camTransition.startPos, camTransition.endPos, e)
        controls.target.lerpVectors(camTransition.startTarget, camTransition.endTarget, e)
        if (camTransition.progress >= 1) camTransition = null
      }

      controls.autoRotate = autoRotateRef.current && !camTransition && !reducedMotion
      controls.autoRotateSpeed = 0.55
      controls.update()

      if (!reducedMotion) {
        // Animate glowing beacon markers
        for (let i = 0; i < markerMeta.length; i++) {
          const mk = markerMeta[i]
          const isAct = mk.id === activeZoneRef.current
          mk.mesh.position.y = mk.baseY + Math.sin(t * 2.2 + i) * 0.16
          mk.mesh.rotation.y = t * (isAct ? 2.4 : 1.1)
          mk.mesh.scale.setScalar(isAct ? 1.35 : 0.92)
          mk.ring.scale.setScalar(isAct ? 1.3 + Math.sin(t * 4) * 0.15 : 0.9)
        }

        // Gentle falling sakura petals
        const pAttr = petalGeo.getAttribute('position') as THREE.BufferAttribute
        for (let i = 0; i < petalCount; i++) {
          let y = pAttr.getY(i) - dt * 0.35
          let x = pAttr.getX(i) + Math.sin(t * 0.7 + i) * dt * 0.15
          if (y < 0.2) {
            y = 6.8
            x = (Math.random() - 0.5) * 20
          }
          pAttr.setXY(i, x, y)
        }
        pAttr.needsUpdate = true

        // Acoustic stage spotlight pulse
        if (stagePulse > 0) {
          stagePulse = Math.max(0, stagePulse - dt)
          stageLight.intensity = 14 + Math.sin(stagePulse * 12) * 12
        } else {
          stageLight.intensity = 14 + Math.sin(t * 2.5) * 2.5
        }
      }

      // Update music burst particles
      for (let i = noteParticles.length - 1; i >= 0; i--) {
        const np = noteParticles[i]
        np.life += dt
        if (np.life >= np.maxLife) {
          scene.remove(np.mesh)
          ;(np.mesh.material as THREE.Material).dispose()
          noteParticles.splice(i, 1)
          continue
        }
        np.mesh.position.addScaledVector(np.vel, dt)
        np.mesh.rotation.x += dt * 3.5
        np.mesh.rotation.y += dt * 4.2
        const alpha = 1 - np.life / np.maxLife
        ;(np.mesh.material as THREE.MeshBasicMaterial).opacity = alpha
      }

      renderer.render(scene, camera)
    }

    rafId = window.requestAnimationFrame(animate)

    return () => {
      disposed = true
      window.cancelAnimationFrame(rafId)
      io.disconnect()
      ro.disconnect()
      controls.removeEventListener('start', onControlsStart)
      renderer.domElement.removeEventListener('pointerdown', onPointerDown)
      renderer.domElement.removeEventListener('pointerup', onPointerUp)
      controls.dispose()
      for (const np of noteParticles) {
        scene.remove(np.mesh)
        ;(np.mesh.material as THREE.Material).dispose()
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
      <div className="h-full w-full bg-[#090714]">
        <img
          src="/media/jellyvale-acoustic-hub-poster.jpg"
          alt="JellyVale Acoustic Hub 101x101 3D"
          className="h-full w-full object-cover"
        />
      </div>
    )
  }

  return (
    <div ref={containerRef} className="relative h-full w-full overflow-hidden bg-[#090714]">
      {!loaded && (
        <div
          role="status"
          aria-busy="true"
          aria-label="Đang tải mô hình 3D JellyVale Acoustic Hub"
          className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[#090714]"
        >
          <img
            src="/media/jellyvale-acoustic-hub-poster.jpg"
            alt=""
            className="h-full w-full object-cover opacity-75"
          />
          <span className="absolute rounded-full border border-white/20 bg-[#050507]/85 px-4 py-1.5 font-mono text-xs text-[#f472b6] backdrop-blur-md">
            Đang tải Acoustic Hub 3D...
          </span>
        </div>
      )}
    </div>
  )
}

