import {
  ArrowCounterClockwise,
  ArrowsClockwise,
  CaretLeft,
  CaretRight,
  Crown,
  HandTap,
  Heart,
  MagicWand,
  MoonStars,
  Polygon,
  Sparkle,
  SunHorizon,
  UsersThree,
} from '@phosphor-icons/react'
import { lazy, Suspense, useCallback, useState } from 'react'
import { MuseumCorners } from './MuseumCorners'
import type { SlimeAtmosphere } from './SlimeKingScene3D/SlimeKingScene3D'

const SlimeKingScene3D = lazy(() =>
  import('./SlimeKingScene3D/SlimeKingScene3D').then((m) => ({ default: m.SlimeKingScene3D }))
)

const ATMOSPHERE_OPTIONS: Array<{
  id: SlimeAtmosphere
  label: string
  icon: typeof MoonStars
}> = [
  { id: 'cosmic', label: 'Cực quang', icon: MoonStars },
  { id: 'sakura', label: 'Anh đào', icon: SunHorizon },
  { id: 'royal', label: 'Hoàng gia', icon: Crown },
]

const REACTION_LINES = [
  'Slime King nhún nhảy vui vẻ!',
  'Vương miện thạch anh phát sáng!',
  'Cầu phép Pixel đang xoay rực rỡ!',
  'Bong bóng vũ trụ bay khắp JellyVale!',
]

const HEARTFELT_NOTES = [
  {
    icon: Heart,
    label: 'Gửi những người bạn đồng hành',
    tag: 'Từ trái tim JellyVale',
    detail:
      'Mỗi khối gạch bạn đặt xuống, mỗi tối quây quần dưới tán hoa anh đào hay cùng nhau xây thị trấn nhỏ đều là điều khiến thế giới này thực sự có linh hồn.',
  },
  {
    icon: UsersThree,
    label: 'Cảm ơn vì đã tin tưởng & ở lại',
    tag: 'Tri ân cộng đồng',
    detail:
      'Cảm ơn bạn đã dành thời gian ghé thăm, góp ý chân thành và lan tỏa sự ấm áp để JellyVale luôn là nơi bình yên để trở về sau những giờ học tập và làm việc.',
  },
  {
    icon: Sparkle,
    label: 'Lời hứa đồng hành dài lâu',
    tag: 'Mùa ’26 & về sau',
    detail:
      'Dù bạn là người chơi mới hay đã gắn bó từ những ngày đầu tiên, đội ngũ JellyVale sẽ luôn lắng nghe, chăm chút từng chi tiết và giữ trọn từng kỷ niệm của bạn.',
  },
] as const

export function MascotLightboxSection() {
  const [atmosphere, setAtmosphere] = useState<SlimeAtmosphere>('cosmic')
  const [wireframe, setWireframe] = useState(false)
  const [autoRotate, setAutoRotate] = useState(true)
  const [pokeSignal, setPokeSignal] = useState(0)
  const [magicSignal, setMagicSignal] = useState(0)
  const [resetCamSignal, setResetCamSignal] = useState(0)
  const [rotateStep, setRotateStep] = useState<{ dir: -1 | 1; seq: number }>({ dir: 1, seq: 0 })
  const [interactionCount, setInteractionCount] = useState(0)
  const [reactionText, setReactionText] = useState('Kéo để xoay 360° hoặc bấm vào Slime King!')

  const handleSlimeReaction = useCallback((customText?: string) => {
    setInteractionCount((c) => {
      const next = c + 1
      setReactionText(customText ?? REACTION_LINES[next % REACTION_LINES.length])
      return next
    })
  }, [])

  const handlePoke = () => {
    setPokeSignal((s) => s + 1)
    handleSlimeReaction()
  }

  const handleMagic = () => {
    setMagicSignal((s) => s + 1)
    handleSlimeReaction('Cầu phép Vương Miện Pixel khai mở!')
  }

  return (
    <section
      id="linh-vat"
      className="border-t border-white/[0.08] bg-[#06050b] py-20 lg:py-28"
    >
      <div className="mx-auto w-full max-w-[1320px] px-4 sm:px-6 lg:px-10">
        {/* Section Header */}
        <div className="flex flex-col gap-6 border-b border-white/[0.08] pb-8 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="jv-eyebrow">04 · Xưởng Blender 3D · Linh Vật Độc Quyền</p>
            <h2 className="jv-section-heading mt-3">
              Tương tác cùng{' '}
              <span className="font-editorial text-[1.15em] font-normal text-[#f472b6]">
                Slime King 3D
              </span>{' '}
              sống động.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#a8a39d] sm:text-base">
              Xoay 360°, phóng to từng chi tiết và chạm trực tiếp vào linh vật Slime Hoàng Gia để xem hiệu ứng nhún nhảy, tung bụi sao và triệu hồi cầu phép.
            </p>
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          {/* Main Interactive 3D Stage */}
          <div className="lg:col-span-8">
            <div className="jv-frame relative overflow-hidden bg-[#090614]">
              <MuseumCorners />

              <div className="relative aspect-[16/9] min-h-[340px] w-full overflow-hidden bg-[#090614] sm:min-h-[440px]">
                <Suspense
                  fallback={
                    <div
                      role="status"
                      aria-busy="true"
                      className="flex h-full w-full items-center justify-center bg-[#090614]"
                    >
                      <span className="rounded-full border border-white/20 bg-[#050507]/85 px-4 py-1.5 font-mono text-xs text-[#f472b6]">
                        Đang tải mô hình 3D...
                      </span>
                    </div>
                  }
                >
                  <SlimeKingScene3D
                    atmosphere={atmosphere}
                    wireframe={wireframe}
                    autoRotate={autoRotate}
                    pokeSignal={pokeSignal}
                    magicSignal={magicSignal}
                    resetCameraSignal={resetCamSignal}
                    rotateStepSignal={rotateStep}
                    onSlimeClicked={() => handleSlimeReaction()}
                  />
                </Suspense>

                {/* Top-left Live Reaction Status Pill */}
                <div className="pointer-events-none absolute top-3.5 left-3.5 flex items-center gap-2 border border-white/15 bg-[#050507]/80 px-3 py-1.5 text-xs text-[#f5f3ef] backdrop-blur-md">
                  <Sparkle size={13} weight="fill" className="text-[#f472b6]" aria-hidden="true" />
                  <span className="max-w-[230px] truncate sm:max-w-none">{reactionText}</span>
                  {interactionCount > 0 && (
                    <span className="font-mono text-[11px] text-[#f472b6]">
                      ×{interactionCount}
                    </span>
                  )}
                </div>

                {/* Top-right Atmosphere & Wireframe Controls */}
                <div className="absolute top-3.5 right-3.5 flex flex-wrap items-center justify-end gap-1.5">
                  <div
                    role="group"
                    aria-label="Ánh sáng sân khấu Slime King 3D"
                    className="jv-glass flex items-center gap-0.5 rounded-full p-1"
                  >
                    {ATMOSPHERE_OPTIONS.map((opt) => {
                      const Icon = opt.icon
                      const active = atmosphere === opt.id
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setAtmosphere(opt.id)}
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
                    aria-label="Bật tắt khung lưới Blender"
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
                  <div className="pointer-events-auto flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handlePoke}
                      className="jv-btn inline-flex items-center gap-1.5 rounded-full bg-[#f472b6] px-3.5 py-1.5 text-xs font-semibold text-[#190913] hover:bg-[#f9a8d4]"
                    >
                      <HandTap size={14} weight="fill" aria-hidden="true" />
                      <span>Chọc Slime</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleMagic}
                      className="jv-glass jv-btn inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold text-[#f5f3ef] hover:border-[#f472b6]/60"
                    >
                      <MagicWand size={14} weight="duotone" className="text-[#f472b6]" aria-hidden="true" />
                      <span>Triệu hồi Cầu Phép</span>
                    </button>
                  </div>

                  <div className="pointer-events-auto flex items-center gap-1">
                    <button
                      type="button"
                      aria-label="Xoay mô hình sang trái"
                      onClick={() => setRotateStep((prev) => ({ dir: -1, seq: prev.seq + 1 }))}
                      className="jv-glass jv-btn inline-flex h-8 w-8 items-center justify-center rounded-full text-[#f5f3ef] hover:border-[#f472b6]/60"
                    >
                      <CaretLeft size={14} weight="bold" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      aria-label="Xoay mô hình sang phải"
                      onClick={() => setRotateStep((prev) => ({ dir: 1, seq: prev.seq + 1 }))}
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
                    <button
                      type="button"
                      aria-label="Đặt lại góc nhìn chuẩn"
                      onClick={() => setResetCamSignal((r) => r + 1)}
                      className="jv-glass jv-btn inline-flex h-8 w-8 items-center justify-center rounded-full text-[#a8a39d] hover:text-[#f5f3ef]"
                    >
                      <ArrowCounterClockwise size={13} weight="bold" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Stage Footer Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] bg-[#0c0b10] px-5 py-3.5 text-xs">
                <div className="flex items-center gap-2 text-[#f5f3ef]">
                  <Sparkle size={14} weight="fill" className="text-[#f472b6]" aria-hidden="true" />
                  <span className="font-semibold">
                    JellyVale Slime King — Tương tác 3D Thời Gian Thực
                  </span>
                </div>

                <span className="font-mono text-[11px] text-[#f472b6]">
                  WebGL2 · 60fps · GLB
                </span>
              </div>
            </div>
          </div>

          {/* Right: Heartfelt Community Thank-You Notes */}
          <div className="flex flex-col gap-4 lg:col-span-4">
            {HEARTFELT_NOTES.map((note) => {
              const Icon = note.icon
              return (
                <article
                  key={note.label}
                  className="jv-plate-hover border border-white/[0.12] bg-[#0c0b10] p-5"
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="inline-flex h-8 w-8 items-center justify-center border border-[#f472b6]/30 bg-[#f472b6]/10 text-[#f472b6]">
                      <Icon size={16} weight="duotone" aria-hidden="true" />
                    </span>
                    <span className="font-mono text-[11px] text-[#f472b6]">{note.tag}</span>
                  </div>
                  <h3 className="mt-3.5 text-sm font-semibold text-[#f5f3ef]">{note.label}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#a8a39d]">{note.detail}</p>
                </article>
              )
            })}

            <div className="border border-[#f472b6]/25 bg-[#050507] px-5 py-4 text-xs leading-relaxed text-[#a8a39d]">
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#f472b6]">
                Lời nhắn từ Slime King &amp; Đội ngũ JellyVale
              </p>
              <p className="mt-2 italic leading-relaxed text-[#f5f3ef]">
                “Cảm ơn bạn đã trở thành một phần của bầu trời hoa anh đào này. Chúc bạn thật nhiều niềm vui và những kỷ niệm đẹp khó quên tại JellyVale!”
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
