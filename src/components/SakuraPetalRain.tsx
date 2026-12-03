import { useEffect, useRef } from 'react'

interface SakuraPetalRainProps {
  enabled: boolean
}

interface Petal {
  x: number
  y: number
  size: number
  speedY: number
  driftX: number
  swayAmp: number
  swayFreq: number
  phase: number
  rotation: number
  rotSpeed: number
  tiltPhase: number
  tiltSpeed: number
  opacity: number
  color: string
}

const SAKURA_PALETTE = ['#f472b6', '#f9a8d4', '#fbcfe8', '#f5d0e6']

function createPetal(width: number, height: number, scatterY: boolean): Petal {
  const depth = 0.55 + Math.random() * 0.75
  return {
    x: Math.random() * width,
    y: scatterY ? Math.random() * height : -20 - Math.random() * 90,
    size: (5.5 + Math.random() * 6.5) * depth,
    speedY: (22 + Math.random() * 28) * depth,
    driftX: -12 - Math.random() * 18,
    swayAmp: 18 + Math.random() * 26,
    swayFreq: 0.7 + Math.random() * 0.9,
    phase: Math.random() * Math.PI * 2,
    rotation: Math.random() * Math.PI * 2,
    rotSpeed: (Math.random() - 0.5) * 1.4,
    tiltPhase: Math.random() * Math.PI * 2,
    tiltSpeed: 1.2 + Math.random() * 1.6,
    opacity: 0.24 + Math.random() * 0.34,
    color: SAKURA_PALETTE[Math.floor(Math.random() * SAKURA_PALETTE.length)],
  }
}

function drawSakuraPetal(ctx: CanvasRenderingContext2D, size: number) {
  // Authentic notched cherry-blossom petal silhouette
  ctx.beginPath()
  ctx.moveTo(0, size * 0.9)
  ctx.bezierCurveTo(size * 0.78, size * 0.45, size * 0.82, -size * 0.55, size * 0.22, -size * 0.85)
  ctx.lineTo(0, -size * 0.56)
  ctx.lineTo(-size * 0.22, -size * 0.85)
  ctx.bezierCurveTo(-size * 0.82, -size * 0.55, -size * 0.78, size * 0.45, 0, size * 0.9)
  ctx.closePath()
  ctx.fill()
}

/**
 * Ambient GPU-lightweight falling sakura petals across the viewport.
 * Adapts count for mobile screens, pauses on tab hide, and disables under prefers-reduced-motion.
 */
export function SakuraPetalRain({ enabled }: SakuraPetalRainProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    if (!enabled) return
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduceMotion) return

    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d', { alpha: true })
    if (!ctx) return

    let width = window.innerWidth
    let height = window.innerHeight
    const isMobile = window.matchMedia('(max-width: 1023px)').matches
    const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.5)
    const count = isMobile ? 13 : 28

    const resize = () => {
      width = window.innerWidth
      height = window.innerHeight
      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()

    const petals: Petal[] = Array.from({ length: count }, () =>
      createPetal(width, height, true)
    )

    // Subtle wind reaction to pointer on desktop & scroll inertia
    const pointer = { x: -9999, y: -9999, active: false }
    const hasFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches
    let lastScrollY = window.scrollY
    let scrollBreeze = 0

    const onPointerMove = (ev: PointerEvent) => {
      pointer.x = ev.clientX
      pointer.y = ev.clientY
      pointer.active = true
    }
    const onPointerLeave = () => {
      pointer.active = false
    }
    const onScroll = () => {
      const delta = window.scrollY - lastScrollY
      lastScrollY = window.scrollY
      scrollBreeze = Math.max(-45, Math.min(45, scrollBreeze + delta * 0.12))
    }

    window.addEventListener('resize', resize, { passive: true })
    window.addEventListener('scroll', onScroll, { passive: true })
    if (hasFinePointer) {
      window.addEventListener('pointermove', onPointerMove, { passive: true })
      window.addEventListener('pointerleave', onPointerLeave, { passive: true })
    }

    let rafId = 0
    let lastTime = performance.now()
    let elapsed = 0

    const tick = (now: number) => {
      const dt = Math.min(Math.max(0, (now - lastTime) / 1000), 0.05)
      lastTime = now
      elapsed += dt
      scrollBreeze *= Math.max(0, 1 - dt * 3.5)

      ctx.clearRect(0, 0, width, height)

      for (let i = 0; i < petals.length; i++) {
        const p = petals[i]
        const swayX = Math.sin(elapsed * p.swayFreq + p.phase) * p.swayAmp
        p.x += (p.driftX + swayX * 0.45) * dt
        p.y += (p.speedY + Math.abs(scrollBreeze) * 0.65) * dt
        p.rotation += p.rotSpeed * dt
        p.tiltPhase += p.tiltSpeed * dt

        // Gentle cursor breeze repulsion on desktop
        if (pointer.active) {
          const dx = p.x - pointer.x
          const dy = p.y - pointer.y
          const distSq = dx * dx + dy * dy
          if (distSq < 11000 && distSq > 1) {
            const dist = Math.sqrt(distSq)
            const push = ((105 - dist) / 105) * 65 * dt
            p.x += (dx / dist) * push
            p.y += (dy / dist) * push * 0.5
          }
        }

        // Wrap smoothly when exiting viewport
        if (p.y > height + 24) {
          petals[i] = createPetal(width, height, false)
          continue
        }
        if (p.x < -30) {
          p.x = width + 24
        } else if (p.x > width + 30) {
          p.x = -24
        }

        // Simulated 3D flutter fold
        const flutterY = 0.35 + Math.abs(Math.cos(p.tiltPhase)) * 0.65

        ctx.save()
        ctx.translate(p.x, p.y)
        ctx.rotate(p.rotation)
        ctx.scale(1, flutterY)
        ctx.globalAlpha = p.opacity
        ctx.fillStyle = p.color
        drawSakuraPetal(ctx, p.size)
        ctx.restore()
      }

      rafId = window.requestAnimationFrame(tick)
    }

    const start = () => {
      if (!rafId) {
        lastTime = performance.now()
        rafId = window.requestAnimationFrame(tick)
      }
    }
    const stop = () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId)
        rafId = 0
      }
    }

    const onVisibilityChange = () => {
      if (document.hidden) {
        stop()
      } else {
        start()
      }
    }

    document.addEventListener('visibilitychange', onVisibilityChange)
    start()

    return () => {
      stop()
      document.removeEventListener('visibilitychange', onVisibilityChange)
      window.removeEventListener('resize', resize)
      window.removeEventListener('scroll', onScroll)
      if (hasFinePointer) {
        window.removeEventListener('pointermove', onPointerMove)
        window.removeEventListener('pointerleave', onPointerLeave)
      }
    }
  }, [enabled])

  if (!enabled) return null

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-40"
    />
  )
}

