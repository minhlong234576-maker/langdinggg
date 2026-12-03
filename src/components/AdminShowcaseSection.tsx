import {
  ArrowLeft,
  ArrowRight,
  Cube,
  CubeTransparent,
  Lightning,
  MagnifyingGlassPlus,
  Polygon,
  UsersThree,
} from '@phosphor-icons/react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { ADMIN_MEMBERS, ADMIN_SHELF_PRERENDER } from '../data/server'
import { shouldUsePrerenderMode } from '../utils/deviceTier'
import type { AdminViewMode } from './AdminScene3D/AdminScene3D'
import { MuseumCorners } from './MuseumCorners'

const AdminScene3D = lazy(() =>
  import('./AdminScene3D/AdminScene3D').then((m) => ({ default: m.AdminScene3D }))
)

interface AdminShowcaseSectionProps {
  activeAdminId: string
  onSelectAdmin: (adminId: string) => void
  onOpenPreview: (image: string, title: string, caption: string) => void
}

export function AdminShowcaseSection({
  activeAdminId,
  onSelectAdmin,
  onOpenPreview,
}: AdminShowcaseSectionProps) {
  const [viewMode, setViewMode] = useState<AdminViewMode>('solo')
  const [wireframe, setWireframe] = useState(false)
  const [live3DEnabled, setLive3DEnabled] = useState<boolean>(() => !shouldUsePrerenderMode())
  const userToggled3DRef = useRef(false)
  const [nearViewport, setNearViewport] = useState(false)
  const sectionRef = useRef<HTMLElement>(null)
  const reduceMotion = useReducedMotion()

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

  // Defer downloading the 1.8MB GLB until the user approaches the Admin section
  useEffect(() => {
    if (!live3DEnabled || nearViewport) return
    const node = sectionRef.current
    if (!node) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setNearViewport(true)
          observer.disconnect()
        }
      },
      { rootMargin: '450px 0px' }
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [live3DEnabled, nearViewport])

  const activeIndex = Math.max(
    0,
    ADMIN_MEMBERS.findIndex((m) => m.id === activeAdminId)
  )
  const activeAdmin = ADMIN_MEMBERS[activeIndex] ?? ADMIN_MEMBERS[0]

  const handleSelectById = useCallback(
    (id: string) => {
      onSelectAdmin(id)
    },
    [onSelectAdmin]
  )

  const handlePrev = useCallback(() => {
    const nextIdx = (activeIndex - 1 + ADMIN_MEMBERS.length) % ADMIN_MEMBERS.length
    onSelectAdmin(ADMIN_MEMBERS[nextIdx].id)
  }, [activeIndex, onSelectAdmin])

  const handleNext = useCallback(() => {
    const nextIdx = (activeIndex + 1) % ADMIN_MEMBERS.length
    onSelectAdmin(ADMIN_MEMBERS[nextIdx].id)
  }, [activeIndex, onSelectAdmin])

  return (
    <section
      id="doi-ngu"
      ref={sectionRef}
      className="relative border-t border-white/[0.08] bg-[#08070c] py-20 lg:py-28"
    >
      <div className="mx-auto w-full max-w-[1320px] px-4 sm:px-6 lg:px-10">
        {/* Editorial Monograph Header */}
        <div className="flex flex-col justify-between gap-6 border-b border-white/[0.08] pb-8 lg:flex-row lg:items-end">
          <div>
            <p className="jv-eyebrow">
              05 · Đội Ngũ Quản Trị · Điêu Khắc 3D Blender
            </p>
            <h2 className="jv-section-heading mt-3">
              Tám gương mặt{' '}
              <span className="font-editorial text-[1.15em] font-normal text-[#f472b6]">
                giữ lửa
              </span>{' '}
              thung lũng.
            </h2>
          </div>

          <p className="max-w-[44ch] text-sm leading-relaxed text-[#a8a39d] sm:text-base">
            Mỗi quản trị viên được tái hiện thành tượng mô hình 3D tương tác ngay trên trình duyệt. Xoay tự do 360° hoặc chuyển sang kệ trưng bày cả đội hình.
          </p>
        </div>

        {/* Main 12-Column Museum Stage + Admin Editorial Dossier */}
        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left 7 Cols: Interactive 3D Blender Figurine Stage */}
          <div className="lg:col-span-7">
            <div className="jv-frame relative h-[400px] w-full overflow-hidden sm:h-[470px] lg:h-[520px]">
              {/* Classical 1px museum corner ticks */}
              <MuseumCorners />

              {live3DEnabled && nearViewport ? (
                <Suspense
                  fallback={
                    <div
                      role="status"
                      aria-busy="true"
                      aria-label="Đang tải mô hình 3D đội ngũ quản trị JellyVale"
                      className="flex h-full w-full items-center justify-center bg-[#060609]"
                    >
                      <img
                        src={viewMode === 'shelf' ? ADMIN_SHELF_PRERENDER : activeAdmin.portrait}
                        alt={activeAdmin.alt}
                        className="h-full w-full object-contain p-4 opacity-85"
                      />
                    </div>
                  }
                >
                  <AdminScene3D
                    activeAdminId={activeAdmin.id}
                    viewMode={viewMode}
                    wireframe={wireframe}
                    onSelectAdmin={handleSelectById}
                  />
                </Suspense>
              ) : (
                <div className="relative flex h-full w-full items-center justify-center overflow-hidden bg-[#060609]">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 transition-opacity duration-500"
                    style={{
                      background: `radial-gradient(circle at 50% 62%, ${activeAdmin.accentHex}2a, transparent 62%)`,
                    }}
                  />
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.img
                      key={viewMode === 'shelf' ? 'shelf-prerender' : activeAdmin.id}
                      src={viewMode === 'shelf' ? ADMIN_SHELF_PRERENDER : activeAdmin.portrait}
                      alt={
                        viewMode === 'shelf'
                          ? 'Kệ trưng bày 8 tượng quản trị viên 3D Blender của JellyVale'
                          : activeAdmin.alt
                      }
                      decoding="async"
                      initial={
                        reduceMotion ? { opacity: 1 } : { opacity: 0, transform: 'scale(0.96)' }
                      }
                      animate={{ opacity: 1, transform: 'scale(1)' }}
                      exit={
                        reduceMotion ? { opacity: 1 } : { opacity: 0, transform: 'scale(0.98)' }
                      }
                      transition={{ duration: 0.25, ease: [0.23, 1, 0.32, 1] }}
                      className={`relative z-10 h-full w-full ${
                        viewMode === 'shelf'
                          ? 'object-contain px-2 py-12 sm:p-4'
                          : 'max-h-[420px] object-contain p-6'
                      }`}
                    />
                  </AnimatePresence>
                </div>
              )}

              {/* Top Overlay Row: View Switcher + Wireframe / Opt-in Live 3D (Zero overlap on 360px+ mobile) */}
              <div className="pointer-events-none absolute inset-x-3 top-3 z-20 flex items-center justify-between gap-2 sm:inset-x-3.5 sm:top-3.5">
                <div
                  role="group"
                  aria-label="Chế độ xem mô hình 3D đội ngũ"
                  className="jv-glass pointer-events-auto flex items-center gap-1 rounded-full p-1"
                >
                  <button
                    type="button"
                    aria-pressed={viewMode === 'solo'}
                    onClick={() => setViewMode('solo')}
                    className={`jv-btn inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1.5 text-xs font-medium sm:px-3 ${
                      viewMode === 'solo'
                        ? 'bg-[#f5f3ef] text-[#050507]'
                        : 'text-[#a8a39d] hover:text-[#f5f3ef]'
                    }`}
                  >
                    <Cube size={13} weight={viewMode === 'solo' ? 'fill' : 'regular'} aria-hidden="true" />
                    <span className="sm:hidden">Cận cảnh</span>
                    <span className="hidden sm:inline">Cận cảnh 360°</span>
                  </button>
                  <button
                    type="button"
                    aria-pressed={viewMode === 'shelf'}
                    onClick={() => setViewMode('shelf')}
                    className={`jv-btn inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1.5 text-xs font-medium sm:px-3 ${
                      viewMode === 'shelf'
                        ? 'bg-[#f5f3ef] text-[#050507]'
                        : 'text-[#a8a39d] hover:text-[#f5f3ef]'
                    }`}
                  >
                    <UsersThree size={13} weight={viewMode === 'shelf' ? 'fill' : 'regular'} aria-hidden="true" />
                    <span className="sm:hidden">Đội hình</span>
                    <span className="hidden sm:inline">Đội hình {ADMIN_MEMBERS.length} Admin</span>
                  </button>
                </div>

                {live3DEnabled ? (
                  <button
                    type="button"
                    aria-pressed={wireframe}
                    aria-label="Bật tắt khung lưới Blender 3D"
                    onClick={() => setWireframe((w) => !w)}
                    className={`jv-glass jv-btn pointer-events-auto inline-flex h-[34px] shrink-0 items-center gap-1.5 rounded-full px-3 text-xs font-medium ${
                      wireframe
                        ? 'border-[#f472b6] bg-[#f472b6]/20 text-[#f472b6]'
                        : 'text-[#a8a39d] hover:text-[#f5f3ef]'
                    }`}
                  >
                    <Polygon size={14} weight="bold" aria-hidden="true" />
                    <span className="hidden sm:inline">Lưới 3D</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      userToggled3DRef.current = true
                      setNearViewport(true)
                      setLive3DEnabled(true)
                    }}
                    className="jv-glass jv-btn pointer-events-auto inline-flex h-[34px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 text-xs font-medium text-[#f5f3ef] hover:border-[#f472b6]/60"
                  >
                    <Cube size={14} weight="bold" className="text-[#f472b6]" aria-hidden="true" />
                    <span>Xoay 3D</span>
                  </button>
                )}
              </div>

              {/* Bottom Stage Bar: Interaction Hint + Studio Portrait Lightbox */}
              <div className="pointer-events-none absolute inset-x-3.5 bottom-3.5 z-20 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 border border-white/15 bg-[#050507]/85 px-3 py-1.5 text-[11px] text-[#a8a39d] backdrop-blur-md">
                  {live3DEnabled ? (
                    <>
                      <CubeTransparent size={13} weight="bold" className="text-[#f472b6]" aria-hidden="true" />
                      <span>
                        {viewMode === 'solo'
                          ? 'Kéo xoay 360° quanh tượng mô hình'
                          : 'Nhấn trực tiếp vào từng tượng trên kệ để chọn'}
                      </span>
                    </>
                  ) : (
                    <>
                      <Lightning size={13} weight="fill" className="text-[#f472b6]" aria-hidden="true" />
                      <span>Chế độ ảnh render sẵn siêu mượt · Nhấn Xoay 3D để tương tác</span>
                    </>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() =>
                    onOpenPreview(
                      activeAdmin.portrait,
                      `${activeAdmin.handle} · ${activeAdmin.role}`,
                      `${activeAdmin.editionLabel} · ${activeAdmin.bio}`
                    )
                  }
                  className="jv-glass jv-btn pointer-events-auto inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-medium text-[#f5f3ef] hover:border-[#f472b6]/60"
                >
                  <MagnifyingGlassPlus size={13} weight="bold" className="text-[#f472b6]" aria-hidden="true" />
                  <span>Xem ảnh Studio</span>
                </button>
              </div>
            </div>
          </div>

          {/* Right 5 Cols: Active Admin Collector Profile Plate */}
          <div className="flex flex-col justify-between border border-white/15 bg-[#0c0b10] p-6 sm:p-8 lg:col-span-5">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={activeAdmin.id}
                initial={
                  reduceMotion ? { opacity: 1 } : { opacity: 0, transform: 'translateY(8px)' }
                }
                animate={{ opacity: 1, transform: 'translateY(0px)' }}
                exit={reduceMotion ? { opacity: 1 } : { opacity: 0, transform: 'translateY(-6px)' }}
                transition={{ duration: 0.24, ease: [0.23, 1, 0.32, 1] }}
              >
                <div className="flex items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
                  <span className="inline-flex items-center gap-2 font-mono text-xs font-medium text-[#f472b6]">
                    <span
                      aria-hidden="true"
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: activeAdmin.accentHex }}
                    />
                    <span>
                      Hồ sơ {activeAdmin.step} / {String(ADMIN_MEMBERS.length).padStart(2, '0')}
                    </span>
                  </span>
                  <span className="font-mono text-[11px] text-[#76716c]">
                    {activeAdmin.editionLabel}
                  </span>
                </div>

                <div className="mt-5 flex items-center gap-4">
                  <div className="h-16 w-16 shrink-0 overflow-hidden border border-white/15 bg-[#050507]">
                    <img
                      src={activeAdmin.portrait}
                      alt={activeAdmin.alt}
                      width={64}
                      height={64}
                      className="h-full w-full object-contain"
                    />
                  </div>
                  <div className="min-w-0">
                    <h3 className="truncate font-mono text-2xl font-bold tracking-tight text-[#f5f3ef] sm:text-3xl">
                      {activeAdmin.handle}
                    </h3>
                    <p className="mt-1 text-sm font-medium text-[#f472b6]">
                      {activeAdmin.role}
                    </p>
                  </div>
                </div>

                <p className="mt-5 text-sm leading-relaxed text-[#a8a39d] sm:text-base">
                  {activeAdmin.bio}
                </p>

                <dl className="mt-6 divide-y divide-white/[0.08] border-y border-white/[0.08] text-xs sm:text-sm">
                  <div className="flex items-start justify-between gap-4 py-3">
                    <dt className="shrink-0 font-mono text-[11px] uppercase tracking-wider text-[#76716c]">
                      Chuyên môn
                    </dt>
                    <dd className="text-right font-medium text-[#f5f3ef]">
                      {activeAdmin.specialty}
                    </dd>
                  </div>
                  <div className="flex items-start justify-between gap-4 py-3">
                    <dt className="shrink-0 font-mono text-[11px] uppercase tracking-wider text-[#76716c]">
                      Tạo hình 3D
                    </dt>
                    <dd className="text-right font-medium text-[#f5f3ef]">
                      {activeAdmin.styleNote}
                    </dd>
                  </div>
                  <div className="flex items-start justify-between gap-4 py-3">
                    <dt className="shrink-0 font-mono text-[11px] uppercase tracking-wider text-[#76716c]">
                      Sắc đế tượng
                    </dt>
                    <dd className="inline-flex items-center gap-2 font-mono text-xs text-[#f5f3ef]">
                      <span
                        aria-hidden="true"
                        className="h-3 w-3 rounded-full border border-white/30"
                        style={{ backgroundColor: activeAdmin.accentHex }}
                      />
                      <span>{activeAdmin.accentHex.toUpperCase()}</span>
                    </dd>
                  </div>
                </dl>
              </motion.div>
            </AnimatePresence>

            {/* Bottom Prev / Next Character Stepper */}
            <div className="mt-6 flex items-center justify-between gap-3 pt-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handlePrev}
                  aria-label="Xem quản trị viên trước"
                  className="jv-btn inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/[0.03] text-[#f5f3ef] hover:border-[#f472b6]/60 hover:bg-white/[0.08]"
                >
                  <ArrowLeft size={16} weight="bold" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={handleNext}
                  aria-label="Xem quản trị viên tiếp theo"
                  className="jv-btn inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/[0.03] text-[#f5f3ef] hover:border-[#f472b6]/60 hover:bg-white/[0.08]"
                >
                  <ArrowRight size={16} weight="bold" aria-hidden="true" />
                </button>
              </div>

              <button
                type="button"
                onClick={handleNext}
                className="jv-btn inline-flex items-center gap-2 rounded-full bg-[#f5f3ef] px-5 py-2.5 text-xs font-semibold text-[#050507] hover:bg-white"
              >
                <span>Nhân vật tiếp theo</span>
                <ArrowRight size={14} weight="bold" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        {/* 8-Admin Collector Roster Grid */}
        <div
          role="tablist"
          aria-label="Danh sách 8 quản trị viên JellyVale"
          className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8"
        >
          {ADMIN_MEMBERS.map((member, idx) => {
            const isSelected = idx === activeIndex
            return (
              <button
                key={member.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => onSelectAdmin(member.id)}
                className={`jv-btn group relative flex flex-col overflow-hidden border text-left transition-[border-color,background-color] duration-200 ${
                  isSelected
                    ? 'border-[#f472b6] bg-[#14111b]'
                    : 'border-white/12 bg-[#0c0b10] hover:border-white/30'
                }`}
              >
                <div className="relative aspect-square w-full overflow-hidden bg-[#050507]">
                  <img
                    src={member.portrait}
                    alt={member.alt}
                    loading="lazy"
                    width={200}
                    height={200}
                    className="jv-img-zoom h-full w-full object-contain p-1.5"
                  />
                  <span className="absolute top-2 left-2 font-mono text-[10px] font-medium text-[#76716c]">
                    {member.step}
                  </span>
                </div>

                <div className="flex flex-1 flex-col justify-between border-t border-white/[0.08] px-2.5 py-2.5">
                  <p className="truncate font-mono text-xs font-semibold text-[#f5f3ef]">
                    {member.handle}
                  </p>
                  <p className="mt-0.5 truncate text-[11px] text-[#76716c]">
                    {member.editionLabel}
                  </p>
                </div>

                {/* Signature pedestal color accent hairline */}
                <span
                  aria-hidden="true"
                  className="h-[3px] w-full transition-opacity duration-200"
                  style={{
                    backgroundColor: member.accentHex,
                    opacity: isSelected ? 1 : 0.45,
                  }}
                />
              </button>
            )
          })}
        </div>
      </div>
    </section>
  )
}
