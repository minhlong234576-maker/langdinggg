import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { ADMIN_MEMBERS, type AdminMember } from '../../data/server'

export type AdminViewMode = 'solo' | 'shelf'

interface AdminScene3DProps {
  activeAdminId: string
  viewMode: AdminViewMode
  wireframe: boolean
  onSelectAdmin: (adminId: string) => void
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

export function AdminScene3D({
  activeAdminId,
  viewMode,
  wireframe,
  onSelectAdmin,
}: AdminScene3DProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [webglSupported] = useState<boolean>(() => detectWebGL())

  const activeAdminIdRef = useRef(activeAdminId)
  const viewModeRef = useRef<AdminViewMode>(viewMode)
  const wireframeRef = useRef(wireframe)
  const onSelectAdminRef = useRef(onSelectAdmin)

  const syncStageRef = useRef<((triggerPop: boolean) => void) | null>(null)
  const applyWireframeRef = useRef<((wire: boolean) => void) | null>(null)

  useEffect(() => {
    onSelectAdminRef.current = onSelectAdmin
  }, [onSelectAdmin])

  useEffect(() => {
    const changed = activeAdminIdRef.current !== activeAdminId
    activeAdminIdRef.current = activeAdminId
    syncStageRef.current?.(changed)
  }, [activeAdminId])

  useEffect(() => {
    viewModeRef.current = viewMode
    syncStageRef.current?.(true)
  }, [viewMode])

  useEffect(() => {
    wireframeRef.current = wireframe
    applyWireframeRef.current?.(wireframe)
  }, [wireframe])

  useEffect(() => {
    if (!webglSupported) return
    const container = containerRef.current
    if (!container) return

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const width = Math.max(1, container.clientWidth)
    const height = Math.max(1, container.clientHeight)

    const scene = new THREE.Scene()
    scene.background = new THREE.Color('#060609')
    scene.fog = new THREE.FogExp2('#060609', 0.022)

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 80)
    camera.position.set(1.25, 1.85, 5.1)

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.setSize(width, height, false)
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFShadowMap
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 0.86
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.domElement.style.display = 'block'
    renderer.domElement.style.width = '100%'
    renderer.domElement.style.height = '100%'
    container.appendChild(renderer.domElement)

    // Studio IBL PBR reflections for glossy vinyl figurines
    const pmrem = new THREE.PMREMGenerator(renderer)
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04)
    scene.environment = envRT.texture
    scene.environmentIntensity = 0.36

    // 3-Point Museum Studio Lighting (rich satin vinyl contrast on obsidian)
    const ambient = new THREE.AmbientLight('#f4eef8', 0.22)
    scene.add(ambient)

    const hemi = new THREE.HemisphereLight('#fff5f9', '#0a0910', 0.38)
    scene.add(hemi)

    const keyLight = new THREE.DirectionalLight('#fff7f0', 1.75)
    keyLight.position.set(4.8, 7.5, 6.2)
    keyLight.castShadow = true
    keyLight.shadow.mapSize.set(1024, 1024)
    keyLight.shadow.camera.near = 1
    keyLight.shadow.camera.far = 26
    const s = 6.2
    keyLight.shadow.camera.left = -s
    keyLight.shadow.camera.right = s
    keyLight.shadow.camera.top = s
    keyLight.shadow.camera.bottom = -s
    keyLight.shadow.bias = -0.0005
    scene.add(keyLight)

    const rimLight = new THREE.DirectionalLight('#f472b6', 1.25)
    rimLight.position.set(-5.2, 5.0, -5.8)
    scene.add(rimLight)

    const accentSpot = new THREE.PointLight('#f472b6', 6.5, 10, 1.8)
    accentSpot.position.set(0, 2.8, 2.2)
    scene.add(accentSpot)

    const localGeos: THREE.BufferGeometry[] = []
    const localMats: THREE.Material[] = []

    // Subtle Obsidian Museum Floor Disc + Glowing Accent Turntable Ring
    const floorGeo = new THREE.CircleGeometry(9.5, 64)
    const floorMat = new THREE.MeshStandardMaterial({
      color: '#06050b',
      roughness: 0.78,
      metalness: 0.14,
    })
    localGeos.push(floorGeo)
    localMats.push(floorMat)
    const floorMesh = new THREE.Mesh(floorGeo, floorMat)
    floorMesh.rotation.x = -Math.PI / 2
    floorMesh.position.y = -0.18
    floorMesh.receiveShadow = true
    scene.add(floorMesh)

    // Floating holographic showcase halo ring (tracks active admin!)
    const ringGeo = new THREE.RingGeometry(0.76, 0.88, 48)
    const ringMat = new THREE.MeshBasicMaterial({
      color: '#f472b6',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    })
    localGeos.push(ringGeo)
    localMats.push(ringMat)
    const accentRing = new THREE.Mesh(ringGeo, ringMat)
    accentRing.rotation.x = -Math.PI / 2
    accentRing.position.set(0, 0.02, 0)
    scene.add(accentRing)

    const outerTickGeo = new THREE.RingGeometry(1.16, 1.185, 64)
    const outerTickMat = new THREE.MeshBasicMaterial({
      color: '#ffffff',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
    })
    localGeos.push(outerTickGeo)
    localMats.push(outerTickMat)
    const outerTickRing = new THREE.Mesh(outerTickGeo, outerTickMat)
    outerTickRing.rotation.x = -Math.PI / 2
    outerTickRing.position.set(0, 0.01, 0)
    scene.add(outerTickRing)

    // OrbitControls (zoom disabled so page scrolling remains silky smooth)
    const controls = new OrbitControls(camera, renderer.domElement)
    controls.target.set(0, 1.18, 0)
    controls.enableDamping = true
    controls.dampingFactor = 0.06
    controls.enablePan = false
    controls.enableZoom = false
    controls.minPolarAngle = Math.PI * 0.18
    controls.maxPolarAngle = Math.PI * 0.56
    controls.autoRotate = !reducedMotion
    controls.autoRotateSpeed = 1.15

    // State for loaded GLB nodes
    let loadedRoot: THREE.Object3D | null = null
    let shelfNode: THREE.Object3D | null = null
    const adminNodes = new Map<string, { node: THREE.Object3D; homePos: THREE.Vector3; member: AdminMember }>()
    const glbMaterials: THREE.MeshStandardMaterial[] = []

    const camGoalPos = new THREE.Vector3(1.25, 1.85, 5.1)
    const camGoalTarget = new THREE.Vector3(0, 1.18, 0)
    let camTransitionActive = false
    let popProgress = 1
    const targetAccentColor = new THREE.Color('#f472b6')
    const currentAccentColor = new THREE.Color('#f472b6')

    const handleControlStart = () => {
      camTransitionActive = false
    }
    controls.addEventListener('start', handleControlStart)

    const syncStage = (triggerPop: boolean) => {
      const currentMember =
        ADMIN_MEMBERS.find((m) => m.id === activeAdminIdRef.current) ?? ADMIN_MEMBERS[0]
      targetAccentColor.set(currentMember.accentHex)

      const isSolo = viewModeRef.current === 'solo'
      if (shelfNode) {
        shelfNode.visible = !isSolo
      }
      floorMesh.position.y = isSolo ? -0.02 : -0.18
      outerTickRing.visible = isSolo

      adminNodes.forEach(({ node, homePos, member }) => {
        if (isSolo) {
          const isSelected = member.id === currentMember.id
          node.visible = isSelected
          if (isSelected) {
            node.position.set(0, 0, 0)
          }
        } else {
          node.visible = true
          node.position.copy(homePos)
          node.rotation.y = 0
          node.scale.setScalar(1)
        }
      })

      if (isSolo) {
        accentRing.position.set(0, 0.02, 0)
        camGoalPos.set(1.25, 1.88, 5.15)
        camGoalTarget.set(0, 1.18, 0)
        controls.autoRotate = !reducedMotion
        controls.autoRotateSpeed = 1.15
      } else {
        accentRing.position.set(
          currentMember.shelfPos[0],
          currentMember.shelfPos[1] + 0.02,
          currentMember.shelfPos[2]
        )
        camGoalPos.set(currentMember.shelfPos[0] * 0.1, 4.15, 13.6)
        camGoalTarget.set(0, 1.35, 0)
        controls.autoRotate = false
      }

      camTransitionActive = true
      if (triggerPop && !reducedMotion) {
        popProgress = 0
      }
    }
    syncStageRef.current = syncStage

    const applyWireframe = (wire: boolean) => {
      glbMaterials.forEach((m) => {
        m.wireframe = wire
      })
    }
    applyWireframeRef.current = applyWireframe

    let disposed = false
    const loader = new GLTFLoader()
    loader.load('/models/admins_showcase.glb', (gltf) => {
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
      loadedRoot.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh
          mesh.castShadow = true
          mesh.receiveShadow = true
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
          mats.forEach((m) => {
            if ((m as THREE.MeshStandardMaterial).isMeshStandardMaterial) {
              const std = m as THREE.MeshStandardMaterial
              std.wireframe = wireframeRef.current
              glbMaterials.push(std)
            }
          })
        }
      })

      shelfNode = loadedRoot.getObjectByName('JV_DisplayShelf') ?? null
      ADMIN_MEMBERS.forEach((member) => {
        const node = loadedRoot?.getObjectByName(member.nodeName)
        if (node) {
          node.userData.adminId = member.id
          node.traverse((child) => {
            child.userData.adminId = member.id
          })
          adminNodes.set(member.id, {
            node,
            homePos: node.position.clone(),
            member,
          })
        }
      })

      scene.add(loadedRoot)
      syncStage(false)
    })

    // Raycasting: click any figurine on the shelf to select them!
    const raycaster = new THREE.Raycaster()
    const pointerNdc = new THREE.Vector2(99, 99)
    let pointerDownPos = { x: 0, y: 0 }

    const updateNdc = (ev: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect()
      pointerNdc.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1
      pointerNdc.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1
    }

    const findHitAdminId = (): string | null => {
      if (!loadedRoot || viewModeRef.current !== 'shelf') return null
      raycaster.setFromCamera(pointerNdc, camera)
      const targets: THREE.Object3D[] = []
      adminNodes.forEach(({ node }) => {
        if (node.visible) targets.push(node)
      })
      const hits = raycaster.intersectObjects(targets, true)
      if (hits.length > 0) {
        const id = hits[0].object.userData?.adminId as string | undefined
        if (id) return id
      }
      return null
    }

    const onPointerMove = (ev: PointerEvent) => {
      updateNdc(ev)
      if (viewModeRef.current === 'shelf') {
        const hitId = findHitAdminId()
        renderer.domElement.style.cursor = hitId ? 'pointer' : 'grab'
      } else {
        renderer.domElement.style.cursor = 'grab'
      }
    }

    const onPointerDown = (ev: PointerEvent) => {
      pointerDownPos = { x: ev.clientX, y: ev.clientY }
    }

    const onPointerUp = (ev: PointerEvent) => {
      const moved = Math.hypot(ev.clientX - pointerDownPos.x, ev.clientY - pointerDownPos.y)
      if (moved > 7) return
      updateNdc(ev)
      const hitId = findHitAdminId()
      if (hitId) {
        onSelectAdminRef.current(hitId)
      }
    }

    renderer.domElement.style.cursor = 'grab'
    renderer.domElement.addEventListener('pointermove', onPointerMove)
    renderer.domElement.addEventListener('pointerdown', onPointerDown)
    renderer.domElement.addEventListener('pointerup', onPointerUp)

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(1, entry.contentRect.width)
        const h = Math.max(1, entry.contentRect.height)
        camera.aspect = w / h
        camera.updateProjectionMatrix()
        renderer.setSize(w, h, false)
      }
    })
    resizeObserver.observe(container)

    let lastTimeMs = performance.now()
    let elapsed = 0
    let isInView = true

    const renderFrame = () => {
      const nowMs = performance.now()
      const dt = Math.min(Math.max(0, (nowMs - lastTimeMs) / 1000), 0.05)
      lastTimeMs = nowMs
      elapsed += dt * (reducedMotion ? 0.2 : 1)

      // Smoothly tint spotlight & floor ring to active admin's signature accent color
      const colorLerp = Math.min(1, dt * 5)
      currentAccentColor.lerp(targetAccentColor, colorLerp)
      ringMat.color.copy(currentAccentColor)
      accentSpot.color.copy(currentAccentColor)

      // Subtle holographic ring pulse
      const ringPulse = 1 + Math.sin(elapsed * 2.4) * 0.035
      accentRing.scale.set(ringPulse, ringPulse, 1)
      outerTickRing.rotation.z = elapsed * 0.18

      // Pop-in spring & gentle idle breathing on selected figurine
      if (popProgress < 1) {
        popProgress = Math.min(1, popProgress + dt * 3.8)
      }
      const easeOutBack = 1 - Math.pow(1 - popProgress, 3)

      const activeEntry = adminNodes.get(activeAdminIdRef.current)
      if (activeEntry) {
        if (viewModeRef.current === 'solo') {
          const bob = reducedMotion ? 0 : Math.sin(elapsed * 1.9) * 0.045
          activeEntry.node.position.y = bob
          const sScale = 0.88 + easeOutBack * 0.12
          activeEntry.node.scale.setScalar(sScale)
        } else {
          // Subtle lively hop on the selected figurine on the shelf
          const hop = reducedMotion ? 0 : Math.abs(Math.sin(elapsed * 2.4)) * 0.08
          activeEntry.node.position.y = activeEntry.homePos.y + hop
        }
      }

      // Reset other shelf figurines smoothly to their resting height
      if (viewModeRef.current === 'shelf') {
        adminNodes.forEach(({ node, homePos, member }) => {
          if (member.id !== activeAdminIdRef.current) {
            node.position.y += (homePos.y - node.position.y) * Math.min(1, dt * 8)
          }
        })
      }

      if (camTransitionActive) {
        const camLerp = Math.min(1, dt * 4.8)
        camera.position.lerp(camGoalPos, camLerp)
        controls.target.lerp(camGoalTarget, camLerp)
        if (
          camera.position.distanceTo(camGoalPos) < 0.04 &&
          controls.target.distanceTo(camGoalTarget) < 0.04
        ) {
          camTransitionActive = false
        }
      }

      controls.update()
      renderer.render(scene, camera)
    }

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
      { threshold: 0.05 }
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
      renderer.domElement.removeEventListener('pointermove', onPointerMove)
      renderer.domElement.removeEventListener('pointerdown', onPointerDown)
      renderer.domElement.removeEventListener('pointerup', onPointerUp)
      renderer.setAnimationLoop(null)
      localGeos.forEach((g) => g.dispose())
      localMats.forEach((m) => m.dispose())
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
      pmrem.dispose()
      renderer.dispose()
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement)
      }
    }
  }, [webglSupported])

  const activeMember =
    ADMIN_MEMBERS.find((m) => m.id === activeAdminId) ?? ADMIN_MEMBERS[0]

  if (!webglSupported) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-[#060609] p-6">
        <img
          src={activeMember.portrait}
          alt={activeMember.alt}
          className="h-full max-h-[380px] w-auto object-contain"
        />
      </div>
    )
  }

  return <div ref={containerRef} className="h-full w-full select-none" />
}
