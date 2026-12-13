import { Sparkle, X } from '@phosphor-icons/react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useEffect, useState } from 'react'
import { MuseumCorners } from './MuseumCorners'

interface IntroPreloaderProps {
  onComplete?: () => void
}

function getLoadingStageLabel(progress: number): string {
  if (progress < 35) return 'Đang thắp sáng hộp đèn JellyVale...'
  if (progress < 72) return 'Đang dựng Quảng trường Hoa Anh Đào & Acoustic Hub...'
  if (progress < 99) return 'Đang triệu hồi Slime King...'
  return 'Chào mừng đến với JellyVale!'
}

export function IntroPreloader({ onComplete }: IntroPreloaderProps) {
  const reduceMotion = useReducedMotion()
  const [visible, setVisible] = useState(true)
  const [progress, setProgress] = useState(0)

  // Lock body scroll while preloader is active
  useEffect(() => {
    if (!visible) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prevOverflow
    }
  }, [visible])

  // Escape key allows instant skip
  useEffect(() => {
    if (!visible) return
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') {
        setVisible(false)
        onComplete?.()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [visible, onComplete])

  // Smooth progress ramp synchronized with fonts / initial paint
  useEffect(() => {
    if (!visible) return

    const totalMs = reduceMotion ? 450 : 1850
    const startTime = performance.now()
    let rafId = 0
    let doneTimer = 0
    let cancelled = false

    const tick = (now: number) => {
      if (cancelled) return
      const elapsed = now - startTime
      const raw = Math.min(1, elapsed / totalMs)
      // Smooth ease-out curve so progress feels lively then settles at 100%
      const eased = 1 - Math.pow(1 - raw, 2.4)
      const pct = Math.min(100, Math.round(eased * 100))
      setProgress(pct)

      if (raw < 1) {
        rafId = window.requestAnimationFrame(tick)
      } else {
        doneTimer = window.setTimeout(() => {
          if (!cancelled) {
            setVisible(false)
            onComplete?.()
          }
        }, reduceMotion ? 120 : 280)
      }
    }

    rafId = window.requestAnimationFrame(tick)

    return () => {
      cancelled = true
      window.cancelAnimationFrame(rafId)
      window.clearTimeout(doneTimer)
    }
  }, [visible, reduceMotion, onComplete])

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="jv-preloader"
          role="dialog"
          aria-modal="true"
          aria-label="Đang tải trang JellyVale"
          initial={{ opacity: 1 }}
          exit={
            reduceMotion
              ? { opacity: 0, transition: { duration: 0.25 } }
              : {
                  opacity: 0,
                  scale: 1.03,
                  transition: { duration: 0.55, ease: [0.23, 1, 0.32, 1] },
                }
          }
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden bg-[#050507] px-4 py-8"
        >
          {/* Ambient Twilight Glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at 50% 44%, rgba(168, 85, 247, 0.22) 0%, rgba(244, 114, 182, 0.08) 36%, rgba(5, 5, 7, 0) 70%)',
            }}
          />

          {/* Skip Button */}
          <button
            type="button"
            onClick={() => {
              setVisible(false)
              onComplete?.()
            }}
            className="jv-btn absolute top-5 right-5 z-20 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#0c0b10]/85 px-3.5 py-1.5 text-xs font-medium text-[#a8a39d] backdrop-blur-md hover:border-[#f472b6]/60 hover:text-[#f5f3ef]"
          >
            <span>Bỏ qua</span>
            <X size={13} weight="bold" aria-hidden="true" />
          </button>

          {/* Centerpiece Ornate Slime King Lightbox Frame */}
          <div className="relative z-10 flex w-full max-w-[540px] flex-col items-center">
            <motion.div
              initial={reduceMotion ? { opacity: 1 } : { opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: 0.55, ease: [0.23, 1, 0.32, 1] }}
              className="relative w-full overflow-hidden border border-[#f5c542]/35 bg-[#0c0b10] p-2 shadow-[0_24px_80px_rgba(124,58,237,0.32)]"
            >
              <MuseumCorners />
              <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#090614]">
                <img
                  src="/media/jellyvale-loader-art.jpg"
                  alt="Hộp đèn Slime King JellyVale"
                  fetchPriority="high"
                  className="h-full w-full object-cover"
                />
                {/* Soft inner vignette */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0"
                  style={{
                    boxShadow: 'inset 0 0 42px rgba(5, 5, 7, 0.55)',
                  }}
                />
              </div>
            </motion.div>

            {/* Title & Live Loading Progress */}
            <div className="mt-6 w-full max-w-[420px]">
              <div className="flex items-center justify-between gap-3">
                <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#f5f3ef]">
                  <Sparkle size={14} weight="fill" className="text-[#f472b6]" aria-hidden="true" />
                  <span>{getLoadingStageLabel(progress)}</span>
                </p>
                <span className="font-mono text-xs font-semibold tabular-nums text-[#f472b6]">
                  {progress}%
                </span>
              </div>

              {/* Progress Track */}
              <div
                role="progressbar"
                aria-valuenow={progress}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Tiến trình tải trang JellyVale"
                className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10"
              >
                <div
                  style={{ transform: `scaleX(${progress / 100})` }}
                  className="h-full w-full origin-left rounded-full bg-gradient-to-r from-[#a855f7] via-[#f472b6] to-[#f5c542] transition-transform duration-100 ease-out"
                />
              </div>

              <p className="mt-3 text-center font-mono text-[10px] uppercase tracking-[0.22em] text-[#76716c]">
                JellyVale Editions · Mùa ’26 · Java &amp; Bedrock
              </p>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

