import {
  ArrowDownRight,
  ArrowsClockwise,
  CaretLeft,
  CaretRight,
  Compass,
  Cube,
  DiscordLogo,
  FilmSlate,
  MoonStars,
  MusicNotes,
  Pause,
  Play,
  Polygon,
  Sun,
  SunHorizon,
} from '@phosphor-icons/react'
import { motion, useReducedMotion } from 'motion/react'
import { lazy, Suspense, useRef, useState } from 'react'
import {
  ACOUSTIC_HUB_ZONES,
  SERVER_CONFIG,
  type AcousticHubZoneId,
  type LightingPreset,
} from '../data/server'
import { MuseumCorners } from './MuseumCorners'
import { VitruvianGrid } from './VitruvianGrid'

const AcousticHubScene3D = lazy(() =>
  import('./AcousticHubScene3D/AcousticHubScene3D').then((m) => ({
    default: m.AcousticHubScene3D,
  }))
)

type HeroMediaMode = 'live3d' | 'motion'

const LIGHTING_OPTIONS: Array<{
  id: LightingPreset
  label: string
  icon: typeof MoonStars
}> = [
  { id: 'aurora', label: 'Cực quang', icon: MoonStars },
  { id: 'sunset', label: 'Hoàng hôn', icon: SunHorizon },
  { id: 'dawn', label: 'Bình minh', icon: Sun },
]

export function HeroSection() {
  const reduceMotion = useReducedMotion()
  const [mediaMode, setMediaMode] = useState<HeroMediaMode>('live3d')
  const [activeZoneId, setActiveZoneId] = useState<AcousticHubZoneId>('overview')
  const [lighting, setLighting] = useState<LightingPreset>('aurora')
  const [wireframe, setWireframe] = useState(false)
  const [autoRotate, setAutoRotate] = useState(true)
  const [musicBurst, setMusicBurst] = useState(0)
  const [rotateStep, setRotateStep] = useState<{ dir: -1 | 1; seq: number }>({ dir: 1, seq: 0 })

  const videoRef = useRef<HTMLVideoElement>(null)
  const [videoPlaying, setVideoPlaying] = useState(!reduceMotion)

  const activeZone =
    ACOUSTIC_HUB_ZONES.find((z) => z.id === activeZoneId) ?? ACOUSTIC_HUB_ZONES[0]

  const toggleVideoPlay = async () => {
    const v = videoRef.current
    if (!v) return
    if (v.paused) {
      try {
        await v.play()
        setVideoPlaying(true)
      } catch {
        setVideoPlaying(false)
      }
    } else {
      v.pause()
      setVideoPlaying(false)
    }
  }

  const handlePlayAcoustic = () => {
    setMediaMode('live3d')
    setActiveZoneId('acoustic-stage')
    setMusicBurst((c) => c + 1)
  }

  return (
    <section
      id="top"
      className="relative min-h-[100dvh] w-full overflow-hidden bg-[#050507] pb-16 pt-[82px] lg:pb-24 lg:pt-[96px]"
    >
      {/* Subtle Golden-Ratio Vitruvian Background Grid */}
      <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
        <VitruvianGrid opacity={0.75} />
      </div>

      <div className="relative z-10 mx-auto grid w-full max-w-[1320px] grid-cols-1 items-center gap-8 px-4 sm:px-6 lg:grid-cols-12 lg:gap-10 lg:px-10">
        {/* Left Editorial Narrative & Active Hub Zone Explorer */}
        <motion.div
          initial={reduceMotion ? { opacity: 1 } : { opacity: 0, transform: 'translateY(14px)' }}
          animate={{ opacity: 1, transform: 'translateY(0px)' }}
          transition={{ duration: 0.5, ease: [0.23, 1, 0.32, 1] }}
          className="order-2 flex flex-col items-start lg:order-1 lg:col-span-5"
        >
          <p className="jv-eyebrow">01 · JellyVale Acoustic Hub · 101×101 Block</p>

          <h1 className="mt-4 text-4xl font-bold leading-[1.08] tracking-tight text-[#f5f3ef] sm:text-5xl lg:text-[3.25rem]">
            Phòng trà{' '}
            <span className="font-editorial text-[1.16em] font-normal text-[#f472b6]">
              hoa anh đào
            </span>{' '}
            giữa đêm nhạc acoustic.
          </h1>

          <p className="mt-4 max-w-[46ch] text-sm leading-relaxed text-[#a8a39d] sm:text-base">
            Khám phá trọn vẹn trung tâm <strong className="font-semibold text-[#f5f3ef]">JellyVale Acoustic Hub</strong> với kiến trúc gỗ Nhật Bản 3 tầng, sân khấu kính tím-hồng, hồ hoa súng và 16 cây anh đào 3D — xoay trực tiếp hoặc xem thước phim bay 3D ngay bên cạnh.
          </p>

          {/* Primary CTAs */}
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <a
              href={SERVER_CONFIG.discordUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="jv-btn inline-flex items-center gap-2 whitespace-nowrap rounded-full bg-[#f5f3ef] px-6 py-3 text-sm font-semibold text-[#050507] hover:bg-white"
            >
              <DiscordLogo size={17} weight="fill" aria-hidden="true" />
              <span>Tham gia Discord</span>
            </a>

            <a
              href="#linh-vat"
              className="jv-btn inline-flex items-center gap-2 whitespace-nowrap rounded-full border border-white/20 bg-white/[0.03] px-6 py-3 text-sm font-semibold text-[#f5f3ef] hover:border-[#f472b6]/60 hover:bg-white/[0.07]"
            >
              <span>Tương tác Slime 3D</span>
              <ArrowDownRight
                size={16}
                weight="bold"
                className="jv-kinetic-icon"
                aria-hidden="true"
              />
            </a>
          </div>

          {/* Active Hub Zone Detail Plate */}
          <div className="mt-7 w-full border border-white/[0.12] bg-[#0c0b10]/90 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] pb-2.5">
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-medium text-[#f472b6]">
                <Compass size={13} weight="bold" aria-hidden="true" />
                <span>
                  {activeZone.step}/07 · {activeZone.label}
                </span>
              </span>
              <span className="font-mono text-[11px] text-[#76716c]">{activeZone.coordinates}</span>
            </div>

            <h2 className="mt-3 text-base font-semibold text-[#f5f3ef]">{activeZone.title}</h2>
            <p className="mt-1.5 text-xs leading-relaxed text-[#a8a39d] sm:text-sm">
              {activeZone.summary}
            </p>
            <a
              href={SERVER_CONFIG.discordUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3.5 flex items-center justify-between gap-3 border-t border-white/[0.08] pt-3 text-xs font-medium text-[#f472b6] transition-colors hover:text-[#f9a8d4]"
            >
              <span className="leading-relaxed">{activeZone.joinCta}</span>
              <ArrowDownRight size={15} weight="bold" className="shrink-0" aria-hidden="true" />
            </a>
          </div>

          {/* Minimal Server Telemetry Strip */}
          <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 font-mono text-[11px] text-[#a8a39d]">
            <span className="inline-flex items-center gap-1.5 text-[#34d399]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#34d399]" aria-hidden="true" />
              <span>{SERVER_CONFIG.tps}</span>
            </span>
            <span className="text-white/20" aria-hidden="true">·</span>
            <span>{SERVER_CONFIG.versions}</span>
            <span className="text-white/20" aria-hidden="true">·</span>
            <span>Cộng đồng thân thiện 24/7</span>
          </div>
        </motion.div>

        {/* Right Interactive 3D Hub + Motion Video Cinema Stage */}
        <div className="order-1 lg:order-2 lg:col-span-7">
          <div className="jv-frame relative overflow-hidden bg-[#090714]">
            <MuseumCorners />

            <div className="relative aspect-[16/10] min-h-[340px] w-full overflow-hidden bg-[#090714] sm:min-h-[460px] lg:h-[580px] lg:aspect-auto">
              {mediaMode === 'live3d' ? (
                <>
                  <Suspense
                    fallback={
                      <div className="relative h-full w-full bg-[#090714]">
                        <img
                          src="/media/jellyvale-acoustic-hub-poster.jpg"
                          alt="Đang tải mô hình 3D JellyVale Acoustic Hub"
                          fetchPriority="high"
                          className="h-full w-full object-cover opacity-80"
                        />
                      </div>
                    }
                  >
                    <AcousticHubScene3D
                      activeZoneId={activeZoneId}
                      lightingPreset={lighting}
                      wireframe={wireframe}
                      autoRotate={autoRotate}
                      musicBurstSignal={musicBurst}
                      rotateStepSignal={rotateStep}
                      onSelectZone={setActiveZoneId}
                    />
                  </Suspense>

                  {/* Top-right Atmosphere & Wireframe Controls */}
                  <div className="absolute top-3.5 right-3.5 flex flex-wrap items-center justify-end gap-1.5">
                    <div
                      role="group"
                      aria-label="Chế độ ánh sáng Acoustic Hub 3D"
                      className="jv-glass flex items-center gap-0.5 rounded-full p-1"
                    >
                      {LIGHTING_OPTIONS.map((opt) => {
                        const Icon = opt.icon
                        const active = lighting === opt.id
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            aria-pressed={active}
                            onClick={() => setLighting(opt.id)}
                            className={`jv-btn inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium ${
                              active
                                ? 'bg-[#f5f3ef] text-[#050507]'
                                : 'text-[#a8a39d] hover:text-[#f5f3ef]'
                            }`}
                          >
                            <Icon size={12} weight={active ? 'fill' : 'regular'} aria-hidden="true" />
                            <span className="hidden sm:inline">{opt.label}</span>
                          </button>
                        )
                      })}
                    </div>

                    <button
                      type="button"
                      aria-pressed={wireframe}
                      aria-label="Bật tắt chế độ khung lưới 3D"
                      onClick={() => setWireframe((w) => !w)}
                      className={`jv-glass jv-btn inline-flex h-[30px] items-center gap-1 rounded-full px-2.5 text-[11px] font-medium ${
                        wireframe
                          ? 'border-[#f472b6] bg-[#f472b6]/20 text-[#f472b6]'
                          : 'text-[#a8a39d] hover:text-[#f5f3ef]'
                      }`}
                    >
                      <Polygon size={13} weight="bold" aria-hidden="true" />
                      <span className="hidden md:inline">Lưới 3D</span>
                    </button>
                  </div>

                  {/* Bottom Interactive Action Bar */}
                  <div className="pointer-events-none absolute inset-x-3.5 bottom-3.5 flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={handlePlayAcoustic}
                      className="jv-btn pointer-events-auto inline-flex items-center gap-1.5 rounded-full bg-[#f472b6] px-3.5 py-1.5 text-xs font-semibold text-[#190913] hover:bg-[#f9a8d4]"
                    >
                      <MusicNotes size={14} weight="fill" aria-hidden="true" />
                      <span>Chơi nhạc Acoustic</span>
                    </button>

                    <div className="pointer-events-auto flex items-center gap-1">
                      <button
                        type="button"
                        aria-label="Xoay mô hình sang trái"
                        onClick={() => setRotateStep((p) => ({ dir: -1, seq: p.seq + 1 }))}
                        className="jv-glass jv-btn inline-flex h-8 w-8 items-center justify-center rounded-full text-[#f5f3ef] hover:border-[#f472b6]/60"
                      >
                        <CaretLeft size={14} weight="bold" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        aria-label="Xoay mô hình sang phải"
                        onClick={() => setRotateStep((p) => ({ dir: 1, seq: p.seq + 1 }))}
                        className="jv-glass jv-btn inline-flex h-8 w-8 items-center justify-center rounded-full text-[#f5f3ef] hover:border-[#f472b6]/60"
                      >
                        <CaretRight size={14} weight="bold" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        aria-pressed={autoRotate}
                        aria-label={autoRotate ? 'Tắt tự xoay 3D' : 'Bật tự xoay 3D'}
                        onClick={() => setAutoRotate((a) => !a)}
                        className={`jv-glass jv-btn inline-flex h-8 items-center gap-1 rounded-full px-2.5 text-[11px] font-medium ${
                          autoRotate ? 'text-[#f472b6]' : 'text-[#a8a39d]'
                        }`}
                      >
                        <ArrowsClockwise size={13} weight="bold" aria-hidden="true" />
                        <span className="hidden sm:inline">Tự xoay</span>
                      </button>
                    </div>
                  </div>
                </>
              ) : (
                <div className="relative h-full w-full bg-[#090714]">
                  <video
                    ref={videoRef}
                    src="/media/jellyvale-acoustic-hub-motion.mp4"
                    poster="/media/jellyvale-acoustic-hub-poster.jpg"
                    autoPlay={!reduceMotion}
                    loop
                    muted
                    playsInline
                    preload="metadata"
                    onPlay={() => setVideoPlaying(true)}
                    onPause={() => setVideoPlaying(false)}
                    className="h-full w-full object-cover"
                  />

                  <div className="absolute right-3.5 bottom-3.5">
                    <button
                      type="button"
                      onClick={toggleVideoPlay}
                      className="jv-btn inline-flex items-center gap-1.5 rounded-full bg-[#f5f3ef] px-4 py-1.5 text-xs font-semibold text-[#050507] hover:bg-white"
                    >
                      {videoPlaying ? (
                        <>
                          <Pause size={13} weight="fill" aria-hidden="true" />
                          <span>Tạm dừng</span>
                        </>
                      ) : (
                        <>
                          <Play size={13} weight="fill" aria-hidden="true" />
                          <span>Phát Motion 3D</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}

              {/* Top-left Mode Switcher: Live Interactive 3D <-> Motion Video 3D */}
              <div
                role="group"
                aria-label="Chuyển chế độ 3D tương tác và Motion Video"
                className="jv-glass absolute top-3.5 left-3.5 flex items-center gap-1 rounded-full p-1"
              >
                <button
                  type="button"
                  aria-pressed={mediaMode === 'live3d'}
                  onClick={() => setMediaMode('live3d')}
                  className={`jv-btn inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${
                    mediaMode === 'live3d'
                      ? 'bg-[#f5f3ef] text-[#050507]'
                      : 'text-[#a8a39d] hover:text-[#f5f3ef]'
                  }`}
                >
                  <Cube size={13} weight={mediaMode === 'live3d' ? 'fill' : 'regular'} aria-hidden="true" />
                  <span>Tương tác 3D</span>
                </button>
                <button
                  type="button"
                  aria-pressed={mediaMode === 'motion'}
                  onClick={() => setMediaMode('motion')}
                  className={`jv-btn inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${
                    mediaMode === 'motion'
                      ? 'bg-[#f5f3ef] text-[#050507]'
                      : 'text-[#a8a39d] hover:text-[#f5f3ef]'
                  }`}
                >
                  <FilmSlate size={13} weight={mediaMode === 'motion' ? 'fill' : 'regular'} aria-hidden="true" />
                  <span>Motion Video</span>
                </button>
              </div>
            </div>

            {/* Interactive 7-Zone Quick Camera Bar */}
            <div className="border-t border-white/[0.08] bg-[#0c0b10] px-4 py-3">
              <div
                role="group"
                aria-label="Chọn nhanh phân khu JellyVale Acoustic Hub"
                className="flex flex-wrap items-center gap-1.5"
              >
                {ACOUSTIC_HUB_ZONES.map((zone) => {
                  const active = zone.id === activeZoneId
                  return (
                    <button
                      key={zone.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        setMediaMode('live3d')
                        setActiveZoneId(zone.id)
                        if (zone.id === 'acoustic-stage') setMusicBurst((c) => c + 1)
                      }}
                      className={`jv-btn whitespace-nowrap rounded-full px-3 py-1.5 text-[11px] font-medium ${
                        active
                          ? 'bg-[#f472b6] text-[#190913]'
                          : 'border border-white/10 bg-[#050507] text-[#a8a39d] hover:border-white/30 hover:text-[#f5f3ef]'
                      }`}
                    >
                      <span className="font-mono opacity-75">{zone.step}</span>{' '}
                      <span>{zone.label}</span>
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
