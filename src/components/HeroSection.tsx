import {
  ArrowDownRight,
  Compass,
  Cube,
  DiscordLogo,
  HandGrabbing,
  Lightning,
  MoonStars,
  Path,
  Polygon,
  Sun,
  SunHorizon,
  Wind,
} from '@phosphor-icons/react'
import { motion, useReducedMotion, useScroll } from 'motion/react'
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import {
  SERVER_CONFIG,
  STORY_CHAPTERS,
  type Landmark3D,
  type LightingPreset,
} from '../data/server'
import { shouldUsePrerenderMode } from '../utils/deviceTier'
import type { RenderStyleMode } from './JellyValeScene/JellyValeScene'
import { MuseumCorners } from './MuseumCorners'
import { VitruvianGrid } from './VitruvianGrid'

const JellyValeScene = lazy(() =>
  import('./JellyValeScene/JellyValeScene').then((m) => ({ default: m.JellyValeScene }))
)

interface HeroSectionProps {
  onOpenPreview: (image: string, title: string, caption: string) => void
  onActiveChapterChange?: (sectionId: string) => void
}

const LIGHTING_OPTIONS: Array<{
  id: LightingPreset
  label: string
  icon: typeof MoonStars
}> = [
  { id: 'aurora', label: 'Cực quang', icon: MoonStars },
  { id: 'sunset', label: 'Hoàng hôn', icon: SunHorizon },
  { id: 'dawn', label: 'Bình minh', icon: Sun },
]

function detectNativeScrollTimeline(): boolean {
  if (typeof CSS === 'undefined' || typeof CSS.supports !== 'function') return false
  return (
    CSS.supports('animation-timeline', 'scroll()') &&
    CSS.supports('animation-range', '0% 100%')
  )
}

export function HeroSection({
  onOpenPreview,
  onActiveChapterChange,
}: HeroSectionProps) {
  const storyRootRef = useRef<HTMLElement>(null)
  const beatRefs = useRef<Array<HTMLDivElement | null>>([])
  const scrollProgressRef = useRef(0)

  const [activeChapterIdx, setActiveChapterIdx] = useState(0)
  const [scrollStoryActive, setScrollStoryActive] = useState(true)
  const [manualLighting, setManualLighting] = useState<LightingPreset | null>(null)
  const [renderMode, setRenderMode] = useState<RenderStyleMode>('pbr')
  const [live3DEnabled, setLive3DEnabled] = useState<boolean>(() => !shouldUsePrerenderMode())
  const userToggled3DRef = useRef(false)
  const [burstCount, setBurstCount] = useState(0)

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 1023px)')
    const sync = () => {
      if (!userToggled3DRef.current) {
        setLive3DEnabled(!shouldUsePrerenderMode())
      }
    }
    mq.addEventListener('change', sync)
    return () => mq.removeEventListener('change', sync)
  }, [])
  const [supportsNativeTimeline] = useState<boolean>(() => detectNativeScrollTimeline())
  const reduceMotion = useReducedMotion()

  const activeChapter = STORY_CHAPTERS[activeChapterIdx] ?? STORY_CHAPTERS[0]
  const effectiveLighting = manualLighting ?? activeChapter.lighting

  const { scrollYProgress } = useScroll({
    target: storyRootRef,
    offset: ['start start', 'end end'],
  })

  // Continuous 3D camera spline scrubbing without React re-renders per scroll pixel
  useEffect(() => {
    let lastIdx = 0
    const unsubscribe = scrollYProgress.on('change', (latest) => {
      scrollProgressRef.current = latest
      const nextIdx =
        latest < 0.22 ? 0 : latest < 0.52 ? 1 : latest < 0.8 ? 2 : 3
      if (nextIdx !== lastIdx) {
        lastIdx = nextIdx
        setActiveChapterIdx(nextIdx)
        setManualLighting(null)
        setScrollStoryActive(true)
        onActiveChapterChange?.(
          nextIdx === 0 ? 'top' : STORY_CHAPTERS[nextIdx].id
        )
        if (nextIdx === 1 || nextIdx === 2) {
          setBurstCount((c) => c + 1)
        }
      }
    })
    return () => unsubscribe()
  }, [scrollYProgress, onActiveChapterChange])

  // IntersectionObserver fallback sync when CSS view-timeline is unavailable
  useEffect(() => {
    if (supportsNativeTimeline) return
    const nodes = beatRefs.current.filter((n): n is HTMLDivElement => n !== null)
    if (nodes.length === 0) return

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.45) {
            const idx = Number(entry.target.getAttribute('data-beat-index'))
            if (!Number.isNaN(idx)) {
              setActiveChapterIdx(idx)
            }
          }
        }
      },
      { threshold: [0.45, 0.7] }
    )
    nodes.forEach((node) => observer.observe(node))
    return () => observer.disconnect()
  }, [supportsNativeTimeline])

  const jumpToChapter = useCallback((index: number) => {
    setActiveChapterIdx(index)
    setScrollStoryActive(true)
    const target = beatRefs.current[index]
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }
  }, [])

  const handleSelect3DLandmark = useCallback(
    (landmarkId: Landmark3D['id']) => {
      const idx = STORY_CHAPTERS.findIndex((ch) => ch.landmarkId === landmarkId)
      if (idx !== -1) {
        jumpToChapter(idx)
      }
    },
    [jumpToChapter]
  )

  const handleUserOrbitStart = useCallback(() => {
    setScrollStoryActive(false)
  }, [])

  return (
    <section
      id="top"
      ref={storyRootRef}
      className="jv-story-root relative w-full bg-[#050507]"
    >
      {/* Fixed/Sticky Da Vinci Golden-Ratio Vitruvian Background Grid */}
      <div className="pointer-events-none sticky top-0 z-0 h-0 w-full overflow-visible">
        <div className="h-[100dvh] w-full overflow-hidden">
          <VitruvianGrid opacity={activeChapterIdx === 0 ? 1 : 0.35} />
        </div>
      </div>

      <div className="relative z-10 mx-auto grid w-full max-w-[1320px] grid-cols-1 items-start gap-8 px-4 sm:px-6 lg:grid-cols-12 lg:gap-10 lg:px-10">
        {/* Sticky 3D Museum Aperture Frame (Expands subtly as user scrolls into story) */}
        <div className="sticky top-[64px] z-20 order-1 pt-3 lg:top-[84px] lg:order-2 lg:col-span-7 lg:pt-0">
          <div
            className={`relative h-[38dvh] min-h-[300px] w-full overflow-hidden border bg-[#060609]/90 transition-[border-color,padding] duration-500 sm:h-[46dvh] lg:h-[calc(100dvh-108px)] lg:max-h-[760px] ${
              activeChapterIdx === 0
                ? 'border-white/65'
                : 'border-white/20'
            }`}
          >
            {/* Classical 1px gallery corner crosshairs */}
            <MuseumCorners />

            {live3DEnabled ? (
              <Suspense
                fallback={
                  <div
                    role="status"
                    aria-busy="true"
                    aria-label="Đang tải mô hình 3D JellyVale"
                    className="relative h-full w-full overflow-hidden bg-[#060609]"
                  >
                    <img
                      src={activeChapter.prerenderImage}
                      alt={activeChapter.imageAlt}
                      fetchPriority="high"
                      className="h-full w-full object-cover opacity-85"
                    />
                  </div>
                }
              >
                <JellyValeScene
                  activeLandmark={activeChapter.landmarkId}
                  lightingPreset={effectiveLighting}
                  renderMode={renderMode}
                  burstSignal={burstCount}
                  scrollProgressRef={scrollProgressRef}
                  scrollStoryActive={scrollStoryActive}
                  onSelectLandmark={handleSelect3DLandmark}
                  onUserOrbitStart={handleUserOrbitStart}
                />
              </Suspense>
            ) : (
              <div className="relative h-full w-full overflow-hidden bg-[#060609]">
                {STORY_CHAPTERS.map((chapter, idx) => {
                  const isCurrent = idx === activeChapterIdx
                  return (
                    <img
                      key={chapter.id}
                      src={chapter.prerenderImage}
                      alt={chapter.imageAlt}
                      fetchPriority={idx === 0 ? 'high' : 'low'}
                      loading={idx === 0 ? 'eager' : 'lazy'}
                      decoding="async"
                      className={`absolute inset-0 h-full w-full object-cover transition-[opacity,transform] duration-700 ease-out ${
                        isCurrent
                          ? 'scale-100 opacity-100'
                          : 'pointer-events-none scale-[1.04] opacity-0'
                      }`}
                    />
                  )
                })}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 transition-opacity duration-500"
                  style={{
                    background:
                      effectiveLighting === 'sunset'
                        ? 'radial-gradient(circle at 75% 22%, rgba(251, 146, 60, 0.24), transparent 62%)'
                        : effectiveLighting === 'dawn'
                          ? 'radial-gradient(circle at 30% 25%, rgba(244, 114, 182, 0.22), transparent 62%)'
                          : 'radial-gradient(circle at 50% 18%, rgba(168, 85, 247, 0.16), transparent 64%)',
                  }}
                />
              </div>
            )}

            {/* Top-left Chapter Status & Free-Orbit Handoff */}
            <div className="pointer-events-none absolute top-3.5 left-3.5 flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-2 border border-white/15 bg-[#050507]/80 px-3 py-1.5 text-xs text-[#f5f3ef] backdrop-blur-md">
                {scrollStoryActive ? (
                  <>
                    <Path size={13} weight="bold" className="text-[#f472b6]" aria-hidden="true" />
                    <span className="font-mono text-[11px]">
                      {activeChapter.step}/04
                      <span className="hidden sm:inline"> · {activeChapter.chapterLabel}</span>
                    </span>
                  </>
                ) : (
                  <>
                    <HandGrabbing
                      size={13}
                      weight="duotone"
                      className="text-[#f472b6]"
                      aria-hidden="true"
                    />
                    <span>Tự do xoay 3D</span>
                  </>
                )}
              </div>

              {!scrollStoryActive && (
                <button
                  type="button"
                  onClick={() => setScrollStoryActive(true)}
                  className="jv-btn pointer-events-auto inline-flex items-center gap-1.5 rounded-full bg-[#f5f3ef] px-3 py-1.5 text-xs font-semibold text-[#050507] hover:bg-white"
                >
                  <Path size={12} weight="bold" aria-hidden="true" />
                  <span>Theo dõi cuộn</span>
                </button>
              )}
            </div>

            {/* Top-right Atmosphere Lighting & 3D Mode Switcher */}
            <div className="absolute top-3.5 right-3.5 flex items-center gap-1.5">
              <div
                role="group"
                aria-label="Chế độ ánh sáng bầu trời 3D"
                className="jv-glass flex items-center gap-1 rounded-full p-1"
              >
                {LIGHTING_OPTIONS.map((opt) => {
                  const Icon = opt.icon
                  const isActive = effectiveLighting === opt.id
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => setManualLighting(opt.id)}
                      className={`jv-btn inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-medium sm:px-3 ${
                        isActive
                          ? 'bg-[#f5f3ef] text-[#050507]'
                          : 'text-[#a8a39d] hover:text-[#f5f3ef]'
                      }`}
                    >
                      <Icon size={13} weight={isActive ? 'fill' : 'regular'} aria-hidden="true" />
                      <span className="hidden sm:inline">{opt.label}</span>
                    </button>
                  )
                })}
              </div>

              {live3DEnabled ? (
                <button
                  type="button"
                  aria-pressed={renderMode === 'wireframe'}
                  aria-label="Bật tắt chế độ khung lưới Blender 3D"
                  onClick={() =>
                    setRenderMode((prev) => (prev === 'pbr' ? 'wireframe' : 'pbr'))
                  }
                  className={`jv-glass jv-btn inline-flex h-[34px] items-center gap-1.5 rounded-full px-3 text-xs font-medium ${
                    renderMode === 'wireframe'
                      ? 'border-[#f472b6] bg-[#f472b6]/20 text-[#f472b6]'
                      : 'text-[#a8a39d] hover:text-[#f5f3ef]'
                  }`}
                >
                  <Polygon size={14} weight="bold" aria-hidden="true" />
                  <span className="hidden md:inline">Lưới 3D</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    userToggled3DRef.current = true
                    setLive3DEnabled(true)
                  }}
                  className="jv-glass jv-btn inline-flex h-[34px] items-center gap-1.5 rounded-full px-3 text-xs font-medium text-[#f5f3ef] hover:border-[#f472b6]/60"
                >
                  <Cube size={14} weight="bold" className="text-[#f472b6]" aria-hidden="true" />
                  <span>Bật 3D</span>
                </button>
              )}
            </div>

            {/* Bottom Controls: Single-line Chapter Stepper + Petal Gust + Synchronized Museum Photo Plate */}
            <div className="pointer-events-none absolute inset-x-3.5 bottom-3.5 flex flex-wrap items-end justify-between gap-2.5">
              <div className="pointer-events-auto flex flex-wrap items-center gap-1.5">
                <nav
                  aria-label="Chuyển nhanh chương kể chuyện"
                  className="jv-glass flex items-center gap-0.5 rounded-full p-1"
                >
                  {STORY_CHAPTERS.map((chapter, idx) => {
                    const active = activeChapterIdx === idx
                    return (
                      <button
                        key={chapter.id}
                        type="button"
                        aria-current={active ? 'step' : undefined}
                        aria-label={`Chương ${chapter.step}: ${chapter.chapterLabel}`}
                        onClick={() => jumpToChapter(idx)}
                        className={`jv-btn whitespace-nowrap rounded-full px-2.5 py-1.5 text-[11px] font-medium ${
                          active
                            ? 'bg-[#f472b6] text-[#190913]'
                            : 'text-[#a8a39d] hover:text-[#f5f3ef]'
                        }`}
                      >
                        <span className="font-mono">{chapter.step}</span>
                        {active && (
                          <span className="ml-1.5 hidden sm:inline">{chapter.chapterLabel}</span>
                        )}
                      </button>
                    )
                  })}
                </nav>

                {live3DEnabled ? (
                  <button
                    type="button"
                    onClick={() => setBurstCount((c) => c + 1)}
                    className="jv-glass jv-btn inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-[11px] font-medium text-[#f5f3ef] hover:border-[#f472b6]/60"
                  >
                    <Wind size={13} weight="bold" className="text-[#f472b6]" aria-hidden="true" />
                    <span>Thổi cánh hoa</span>
                  </button>
                ) : (
                  <span className="jv-glass inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-[11px] font-medium text-[#a8a39d]">
                    <Lightning size={12} weight="fill" className="text-[#f472b6]" aria-hidden="true" />
                    <span>Render sẵn · 60fps</span>
                  </span>
                )}
              </div>

              {/* Synchronized Real Shader Plate matching active chapter */}
              <button
                type="button"
                onClick={() =>
                  onOpenPreview(
                    activeChapter.image,
                    activeChapter.title,
                    `${activeChapter.coordinates} · ${activeChapter.body}`
                  )
                }
                className="jv-glass jv-btn pointer-events-auto hidden w-[248px] shrink-0 items-center gap-2.5 p-2 text-left hover:border-[#f472b6]/50 md:flex"
              >
                <img
                  src={activeChapter.image}
                  alt={activeChapter.imageAlt}
                  width={60}
                  height={44}
                  className="h-[44px] w-[60px] shrink-0 object-cover"
                />
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-[#f5f3ef]">
                    {activeChapter.chapterLabel}
                  </p>
                  <p className="mt-0.5 flex items-center gap-1 font-mono text-[10px] text-[#f472b6]">
                    <Compass size={11} weight="bold" aria-hidden="true" />
                    <span className="truncate">{activeChapter.coordinates}</span>
                  </p>
                </div>
              </button>
            </div>
          </div>
        </div>

        {/* Left Editorial Monograph Narrative Column */}
        <div className="relative z-10 order-2 flex flex-col lg:order-1 lg:col-span-5">
          {/* Chapter 01: Opening Renaissance Hero Stack (Strictly 4 elements max, fits viewport) */}
          <div
            ref={(el) => {
              beatRefs.current[0] = el
            }}
            data-beat="1"
            data-beat-index="0"
            className="jv-story-beat flex min-h-[54dvh] flex-col justify-center pb-12 pt-4 lg:min-h-[calc(100dvh-64px)] lg:pt-24"
          >
            <motion.div
              initial={
                reduceMotion ? { opacity: 1 } : { opacity: 0, transform: 'translateY(14px)' }
              }
              animate={{ opacity: 1, transform: 'translateY(0px)' }}
              transition={{ duration: 0.55, ease: [0.23, 1, 0.32, 1] }}
              className="flex flex-col items-start"
            >
              <p className="jv-eyebrow">
                Ấn Bản Mùa ’26 · Java &amp; Bedrock
              </p>

              <h1 className="mt-4 text-4xl font-bold leading-[1.08] tracking-tight text-[#f5f3ef] sm:text-5xl lg:text-[3.4rem]">
                Thế giới{' '}
                <span className="font-editorial text-[1.16em] font-normal text-[#f472b6]">
                  hoa anh đào
                </span>{' '}
                giữa mây trời.
              </h1>

              <p className="mt-5 max-w-[44ch] text-base leading-relaxed text-[#a8a39d] sm:text-lg">
                {STORY_CHAPTERS[0].body}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <a
                  href={SERVER_CONFIG.discordUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="jv-btn inline-flex items-center gap-2 whitespace-nowrap rounded-full bg-[#f5f3ef] px-6 py-3 text-sm font-semibold text-[#050507] hover:bg-white"
                >
                  <DiscordLogo size={17} weight="fill" aria-hidden="true" />
                  <span>Tham gia Discord</span>
                </a>

                <a
                  href="#doi-ngu"
                  className="jv-btn inline-flex items-center gap-2 whitespace-nowrap rounded-full border border-white/20 bg-white/[0.03] px-6 py-3 text-sm font-semibold text-[#f5f3ef] hover:border-[#f472b6]/60 hover:bg-white/[0.07]"
                >
                  <span>Gặp gỡ đội ngũ</span>
                  <ArrowDownRight
                    size={16}
                    weight="bold"
                    className="jv-kinetic-icon"
                    aria-hidden="true"
                  />
                </a>
              </div>
            </motion.div>
          </div>

          {/* Chapters 02, 03, 04: Editorial Scrollytelling Beats */}
          {STORY_CHAPTERS.slice(1).map((chapter, sliceIdx) => {
            const chapterIdx = sliceIdx + 1
            const isActive = activeChapterIdx === chapterIdx
            return (
              <div
                key={chapter.id}
                id={chapter.id}
                ref={(el) => {
                  beatRefs.current[chapterIdx] = el
                }}
                data-beat={chapterIdx + 1}
                data-beat-index={chapterIdx}
                className="jv-story-beat flex min-h-[68dvh] items-center py-10 lg:min-h-[82dvh]"
              >
                <article
                  className={`jv-story-card w-full border p-6 transition-[border-color,background-color] duration-300 sm:p-8 ${
                    isActive
                      ? 'border-[#f472b6]/55 bg-[#0c0b10]/95'
                      : 'border-white/12 bg-[#0c0b10]/75'
                  }`}
                >
                  <div className="flex items-center justify-between gap-3 border-b border-white/[0.08] pb-3">
                    <span className="font-mono text-xs font-medium text-[#f472b6]">
                      {chapter.step} · {chapter.chapterLabel}
                    </span>
                    <span className="font-mono text-[11px] text-[#76716c]">
                      {chapter.coordinates}
                    </span>
                  </div>

                  <h2 className="mt-4 text-2xl font-bold leading-snug tracking-tight text-[#f5f3ef] sm:text-3xl">
                    {chapter.title}
                  </h2>

                  <p className="mt-3 text-sm leading-relaxed text-[#a8a39d] sm:text-base">
                    {chapter.body}
                  </p>

                  <div className="mt-6 overflow-hidden border border-white/12 bg-[#050507]">
                    <button
                      type="button"
                      onClick={() =>
                        onOpenPreview(
                          chapter.image,
                          chapter.title,
                          `${chapter.coordinates} · ${chapter.body}`
                        )
                      }
                      aria-label={`Phóng to ảnh ${chapter.chapterLabel}`}
                      className="group block w-full text-left"
                    >
                      <div className="aspect-[16/9] w-full overflow-hidden">
                        <img
                          src={chapter.image}
                          alt={chapter.imageAlt}
                          loading="lazy"
                          className="jv-img-zoom h-full w-full object-cover"
                        />
                      </div>
                      <div className="flex items-center justify-between gap-3 border-t border-white/[0.08] px-4 py-2.5 text-xs">
                        <span className="text-[#76716c]">{chapter.metricLabel}</span>
                        <span className="font-mono font-medium text-[#f472b6]">
                          {chapter.metricValue}
                        </span>
                      </div>
                    </button>
                  </div>
                </article>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
