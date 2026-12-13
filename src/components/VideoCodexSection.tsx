import {
  Pause,
  Play,
  SpeakerHigh,
  SpeakerSlash,
  TerminalWindow,
} from '@phosphor-icons/react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useRef, useState } from 'react'
import { CODEX_TABS, SERVER_CONFIG } from '../data/server'
import { EcosystemConstellation } from './EcosystemConstellation'
import { MuseumCorners } from './MuseumCorners'

/* Interactive feature demonstration prompts inspired by Shopify Winter '26 Sidekick prompt cards */
const SERVER_DEMOS = [
  {
    id: 'team',
    prompt: 'Lập bang hội và chia sẻ căn cứ cùng bạn bè',
    command: '/team create Yumeko',
    response: 'Đã khởi tạo bang hội [Yumeko]. Mời thành viên với /team invite và mở kênh chat riêng.',
  },
  {
    id: 'claim',
    prompt: 'Bảo vệ công trình hoa anh đào khỏi bị phá hoại',
    command: '/claim',
    response: 'Khu đất 32x32 khối đã được bảo vệ an toàn. Chỉ thành viên được cấp quyền mới có thể tương tác.',
  },
  {
    id: 'warp',
    prompt: 'Dịch chuyển nhanh lên hạm đội khinh khí cầu',
    command: '/warp khinhkhicau',
    response: 'Đang dịch chuyển tới tọa độ X: 16131 · Y: 125 · Z: 5834. Chúc bạn ngắm hoàng hôn vui vẻ.',
  },
  {
    id: 'economy',
    prompt: 'Xem bảng xếp hạng kinh tế và giao dịch vật phẩm',
    command: '/ah · /baltop',
    response: 'Mở chợ đấu giá cộng đồng liên máy chủ. Hỗ trợ mua bán vật phẩm an toàn trên cả Java và Bedrock.',
  },
]

export function VideoCodexSection() {
  const [activeTabId, setActiveTabId] = useState(CODEX_TABS[0].id)
  const [activeDemoId, setActiveDemoId] = useState(SERVER_DEMOS[0].id)
  const [isPlaying, setIsPlaying] = useState(false)
  const [isMuted, setIsMuted] = useState(true)
  const videoRef = useRef<HTMLVideoElement>(null)
  const reduceMotion = useReducedMotion()

  const activeTab = CODEX_TABS.find((t) => t.id === activeTabId) ?? CODEX_TABS[0]
  const activeDemo = SERVER_DEMOS.find((d) => d.id === activeDemoId) ?? SERVER_DEMOS[0]

  const togglePlay = async () => {
    const video = videoRef.current
    if (!video) return
    if (video.paused) {
      try {
        await video.play()
        setIsPlaying(true)
      } catch {
        setIsPlaying(false)
      }
    } else {
      video.pause()
      setIsPlaying(false)
    }
  }

  const toggleMute = () => {
    const video = videoRef.current
    if (!video) return
    video.muted = !video.muted
    setIsMuted(video.muted)
  }

  return (
    <section
      id="tinh-nang"
      className="border-t border-white/[0.08] bg-[#050507] py-20 lg:py-28"
    >
      <div className="mx-auto w-full max-w-[1320px] px-4 sm:px-6 lg:px-10">
        <div className="flex flex-col justify-between gap-6 border-b border-white/[0.08] pb-8 lg:flex-row lg:items-end">
          <div>
            <p className="jv-eyebrow">03 · Hệ Thống Sinh Tồn · 20.0 TPS</p>
            <h2 className="jv-section-heading mt-3">
              Hệ thống sinh tồn{' '}
              <span className="font-editorial text-[1.15em] font-normal text-[#f472b6]">
                tinh gọn
              </span>{' '}
              cho mọi thiết bị.
            </h2>
          </div>
          <p className="max-w-[44ch] text-sm leading-relaxed text-[#a8a39d] sm:text-base">
            Giữ trọn cảm giác Minecraft nguyên bản nhưng mượt mà 20.0 TPS trên cả PC Java lẫn điện thoại Bedrock.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          {/* Left: Real Server Video Cinema Plate */}
          <div className="lg:col-span-6">
            <div className="jv-frame relative overflow-hidden">
              <MuseumCorners />
              <div className="relative aspect-video w-full bg-[#050507]">
                <video
                  ref={videoRef}
                  src={SERVER_CONFIG.trailerSrc}
                  poster={SERVER_CONFIG.trailerPoster}
                  muted={isMuted}
                  loop
                  playsInline
                  preload="metadata"
                  onPlay={() => setIsPlaying(true)}
                  onPause={() => setIsPlaying(false)}
                  className="h-full w-full object-cover"
                />
              </div>

              <div className="flex items-center justify-between gap-4 border-t border-white/[0.08] px-5 py-3.5">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-[#f5f3ef]">
                    Thước phim thực tế tại JellyVale
                  </p>
                  <p className="text-xs text-[#76716c]">
                    Ghi hình trực tiếp trong máy chủ sinh tồn
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={togglePlay}
                    aria-label={isPlaying ? 'Tạm dừng video' : 'Phát video giới thiệu'}
                    className="jv-btn inline-flex items-center gap-1.5 rounded-full bg-[#f5f3ef] px-4 py-2 text-xs font-semibold text-[#050507] hover:bg-white"
                  >
                    {isPlaying ? (
                      <>
                        <Pause size={13} weight="fill" aria-hidden="true" />
                        <span>Tạm dừng</span>
                      </>
                    ) : (
                      <>
                        <Play size={13} weight="fill" aria-hidden="true" />
                        <span>Phát video</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={toggleMute}
                    aria-label={isMuted ? 'Bật âm thanh' : 'Tắt âm thanh'}
                    className="jv-btn inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/[0.04] text-[#f5f3ef] hover:border-[#f472b6]/50"
                  >
                    {isMuted ? (
                      <SpeakerSlash size={15} weight="bold" aria-hidden="true" />
                    ) : (
                      <SpeakerHigh size={15} weight="bold" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* Interactive Command Demonstration Panel (Shopify Winter '26 prompt-demo pattern) */}
            <div className="mt-6 border border-white/[0.12] bg-[#0c0b10] p-5">
              <div className="flex items-center gap-2 text-xs font-medium text-[#f472b6]">
                <TerminalWindow size={15} weight="duotone" aria-hidden="true" />
                <span>Thử nhanh tình huống trong game</span>
              </div>

              <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {SERVER_DEMOS.map((demo) => {
                  const selected = demo.id === activeDemo.id
                  return (
                    <button
                      key={demo.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => setActiveDemoId(demo.id)}
                      className={`jv-btn border px-3.5 py-2.5 text-left text-xs leading-snug ${
                        selected
                          ? 'border-[#f472b6]/70 bg-[#f472b6]/10 text-[#f5f3ef]'
                          : 'border-white/[0.08] bg-[#050507] text-[#a8a39d] hover:border-white/25 hover:text-[#f5f3ef]'
                      }`}
                    >
                      {demo.prompt}
                    </button>
                  )
                })}
              </div>

              <div className="mt-4 border-t border-white/[0.08] pt-3.5">
                <p className="font-mono text-xs text-[#f472b6]">{activeDemo.command}</p>
                <p className="mt-1.5 text-xs leading-relaxed text-[#a8a39d]">
                  {activeDemo.response}
                </p>
              </div>
            </div>
          </div>

          {/* Right: Interactive Server Codex Tabs */}
          <div className="lg:col-span-6">
            <div
              role="tablist"
              aria-label="Khám phá hệ thống máy chủ JellyVale"
              className="flex flex-wrap gap-2"
            >
              {CODEX_TABS.map((tab) => {
                const selected = tab.id === activeTab.id
                return (
                  <button
                    key={tab.id}
                    id={`tab-${tab.id}`}
                    role="tab"
                    type="button"
                    aria-selected={selected}
                    aria-controls={`panel-${tab.id}`}
                    onClick={() => setActiveTabId(tab.id)}
                    className={`jv-btn whitespace-nowrap rounded-full px-4 py-2 text-xs font-medium sm:text-sm ${
                      selected
                        ? 'bg-[#f5f3ef] text-[#050507]'
                        : 'border border-white/15 bg-[#0c0b10] text-[#a8a39d] hover:border-white/35 hover:text-[#f5f3ef]'
                    }`}
                  >
                    {tab.label}
                  </button>
                )
              })}
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab.id}
                id={`panel-${activeTab.id}`}
                role="tabpanel"
                aria-labelledby={`tab-${activeTab.id}`}
                initial={
                  reduceMotion ? { opacity: 1 } : { opacity: 0, transform: 'translateY(8px)' }
                }
                animate={{ opacity: 1, transform: 'translateY(0px)' }}
                exit={
                  reduceMotion ? { opacity: 0 } : { opacity: 0, transform: 'translateY(-6px)' }
                }
                transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
                className="mt-6 border border-white/[0.12] bg-[#0c0b10] p-6 sm:p-7"
              >
                <h3 className="text-xl font-semibold text-[#f5f3ef]">{activeTab.headline}</h3>
                <p className="mt-2.5 text-sm leading-relaxed text-[#a8a39d]">
                  {activeTab.description}
                </p>

                <div className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-3">
                  {activeTab.highlights.map((item) => (
                    <div
                      key={item.label}
                      className="border border-white/[0.08] bg-[#050507] p-4"
                    >
                      <p className="text-xs font-medium text-[#76716c]">{item.label}</p>
                      <p className="mt-1.5 font-mono text-sm font-semibold text-[#f472b6]">
                        {item.value}
                      </p>
                      <p className="mt-2 text-xs leading-relaxed text-[#a8a39d]">{item.note}</p>
                    </div>
                  ))}
                </div>
              </motion.div>
            </AnimatePresence>

            <EcosystemConstellation />
          </div>
        </div>
      </div>
    </section>
  )
}
