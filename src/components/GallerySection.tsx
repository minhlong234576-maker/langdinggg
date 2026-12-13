import { FilmStrip, MapPin, Pause, Play, SquaresFour } from '@phosphor-icons/react'
import { type CSSProperties, useState } from 'react'
import { GALLERY_ITEMS, type GalleryItem } from '../data/server'

interface GallerySectionProps {
  onSelectItem: (items: GalleryItem[], index: number) => void
}

const SPEED_OPTIONS = [
  { id: 'slow', label: 'Chậm', seconds: 54 },
  { id: 'medium', label: 'Vừa', seconds: 34 },
  { id: 'fast', label: 'Nhanh', seconds: 20 },
] as const

export function GallerySection({ onSelectItem }: GallerySectionProps) {
  const [paused, setPaused] = useState(false)
  const [viewMode, setViewMode] = useState<'marquee' | 'grid'>('marquee')
  const [speedId, setSpeedId] = useState<(typeof SPEED_OPTIONS)[number]['id']>('medium')

  const activeSpeed = SPEED_OPTIONS.find((s) => s.id === speedId) ?? SPEED_OPTIONS[1]

  const renderCard = (item: GalleryItem, idx: number, isClone: boolean, isGrid = false) => (
    <article
      key={isClone ? `clone-${item.id}` : item.id}
      aria-hidden={isClone ? 'true' : undefined}
      className={`jv-plate-hover group overflow-hidden border border-white/[0.12] bg-[#0c0b10] ${
        isGrid ? 'w-full' : 'w-[78vw] max-w-[440px] shrink-0 sm:w-[400px] lg:w-[440px]'
      }`}
    >
      <button
        type="button"
        tabIndex={isClone ? -1 : 0}
        onClick={() => onSelectItem(GALLERY_ITEMS, idx)}
        aria-label={isClone ? undefined : `Xem toàn màn hình ảnh ${item.title}`}
        className="flex h-full w-full flex-col text-left"
      >
        <div className="aspect-[16/9] w-full overflow-hidden bg-[#14131b]">
          <img
            src={item.image}
            alt={isClone ? '' : item.alt}
            loading="lazy"
            className="jv-img-zoom h-full w-full object-cover"
          />
        </div>

        <div className="flex flex-1 flex-col justify-between border-t border-white/[0.08] px-5 py-4">
          <div className="flex items-baseline justify-between gap-3">
            <h3 className="truncate text-base font-semibold text-[#f5f3ef]">{item.title}</h3>
            <span className="inline-flex shrink-0 items-center gap-1 font-mono text-[11px] text-[#f472b6]">
              <MapPin size={12} weight="bold" aria-hidden="true" />
              <span>{item.location}</span>
            </span>
          </div>
          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#a8a39d] sm:text-sm">
            {item.caption}
          </p>
        </div>
      </button>
    </article>
  )

  return (
    <section
      id="thu-vien"
      className="border-t border-white/[0.08] bg-[#08070c] py-20 lg:py-28"
    >
      <div className="mx-auto w-full max-w-[1320px] px-4 sm:px-6 lg:px-10">
        <div className="flex flex-col gap-6 border-b border-white/[0.08] pb-8 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-xl">
            <p className="jv-eyebrow">05 · Thư Viện Cộng Đồng · Triển Lãm Ảnh</p>
            <h2 className="jv-section-heading mt-3">
              Nhật ký{' '}
              <span className="font-editorial text-[1.15em] font-normal text-[#f472b6]">
                khung hình
              </span>{' '}
              cộng đồng.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#a8a39d] sm:text-base">
              Chuyển linh hoạt giữa dải phim chuyển động và lưới triển lãm tĩnh để ngắm trọn từng khoảnh khắc trong JellyVale.
            </p>
          </div>

          {/* Accessible View Mode + Pause/Resume & Speed Controls */}
          <div className="flex flex-wrap items-center gap-2">
            <div
              role="group"
              aria-label="Chế độ hiển thị thư viện ảnh"
              className="flex items-center gap-0.5 rounded-full border border-white/15 bg-[#0c0b10] p-1"
            >
              <button
                type="button"
                aria-pressed={viewMode === 'marquee'}
                onClick={() => setViewMode('marquee')}
                className={`jv-btn inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium ${
                  viewMode === 'marquee'
                    ? 'bg-[#f5f3ef] text-[#050507]'
                    : 'text-[#a8a39d] hover:text-[#f5f3ef]'
                }`}
              >
                <FilmStrip size={13} weight={viewMode === 'marquee' ? 'fill' : 'regular'} aria-hidden="true" />
                <span>Dải chạy</span>
              </button>
              <button
                type="button"
                aria-pressed={viewMode === 'grid'}
                onClick={() => setViewMode('grid')}
                className={`jv-btn inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium ${
                  viewMode === 'grid'
                    ? 'bg-[#f5f3ef] text-[#050507]'
                    : 'text-[#a8a39d] hover:text-[#f5f3ef]'
                }`}
              >
                <SquaresFour size={13} weight={viewMode === 'grid' ? 'fill' : 'regular'} aria-hidden="true" />
                <span>Lưới ảnh</span>
              </button>
            </div>

            {viewMode === 'marquee' && (
              <>
                <div
                  role="group"
                  aria-label="Tốc độ chuyển động banner"
                  className="flex items-center gap-0.5 rounded-full border border-white/15 bg-[#0c0b10] p-1"
                >
                  {SPEED_OPTIONS.map((opt) => {
                    const active = speedId === opt.id
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setSpeedId(opt.id)}
                        className={`jv-btn rounded-full px-3 py-1.5 text-xs font-medium ${
                          active
                            ? 'bg-[#f5f3ef] text-[#050507]'
                            : 'text-[#a8a39d] hover:text-[#f5f3ef]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    )
                  })}
                </div>

                <button
                  type="button"
                  aria-pressed={paused}
                  onClick={() => setPaused((p) => !p)}
                  className="jv-btn inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-white/15 bg-[#0c0b10] px-4 py-2 text-xs font-semibold text-[#f5f3ef] hover:border-[#f472b6]/60"
                >
                  {paused ? (
                    <>
                      <Play size={13} weight="fill" className="text-[#f472b6]" aria-hidden="true" />
                      <span>Tiếp tục</span>
                    </>
                  ) : (
                    <>
                      <Pause size={13} weight="fill" className="text-[#f472b6]" aria-hidden="true" />
                      <span>Tạm dừng</span>
                    </>
                  )}
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {viewMode === 'marquee' ? (
        /* Full-bleed Continuous Moving Exhibition Banner */
        <div className="jv-marquee-viewport mt-10 w-full py-2">
          <div
            data-paused={paused ? 'true' : 'false'}
            style={{ '--marquee-duration': `${activeSpeed.seconds}s` } as CSSProperties}
            className="jv-marquee-track"
          >
            <div className="flex shrink-0 gap-5 pr-5">
              {GALLERY_ITEMS.map((item, idx) => renderCard(item, idx, false))}
            </div>
            <div aria-hidden="true" className="flex shrink-0 gap-5 pr-5">
              {GALLERY_ITEMS.map((item, idx) => renderCard(item, idx, true))}
            </div>
          </div>
        </div>
      ) : (
        /* Calm Accessible 3-Column Exhibition Grid */
        <div className="mx-auto mt-10 grid w-full max-w-[1320px] grid-cols-1 gap-5 px-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-3 lg:px-10">
          {GALLERY_ITEMS.map((item, idx) => renderCard(item, idx, false, true))}
        </div>
      )}
    </section>
  )
}
