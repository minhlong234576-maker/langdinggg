import {
  Cube,
  DiscordLogo,
  FlowerLotus,
  List,
  MagnifyingGlass,
  X,
} from '@phosphor-icons/react'
import { useState } from 'react'
import { SERVER_CONFIG, SIDEBAR_ITEMS } from '../data/server'

interface NavbarProps {
  petalsEnabled: boolean
  onTogglePetals: () => void
  onOpenSearch: () => void
  onJump: (id: string) => void
}

export function Navbar({
  petalsEnabled,
  onTogglePetals,
  onOpenSearch,
  onJump,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false)

  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-white/[0.08] bg-[#050507]/85 backdrop-blur-xl">
      <div className="mx-auto flex h-[64px] w-full items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-5 sm:gap-7">
          <button
            type="button"
            onClick={() => onJump('top')}
            className="flex items-center gap-2.5 text-sm font-semibold tracking-tight text-[#f5f3ef]"
          >
            <span className="flex h-7 w-7 items-center justify-center border border-white/25 bg-white/[0.06] text-[#f5f3ef]">
              <Cube size={15} weight="duotone" aria-hidden="true" />
            </span>
            <span>{SERVER_CONFIG.name} Editions</span>
            <span className="hidden font-normal text-[#76716c] sm:inline">Mùa ’26</span>
          </button>

          <button
            type="button"
            onClick={onOpenSearch}
            className="jv-btn hidden items-center gap-2 text-xs font-medium text-[#a8a39d] hover:text-[#f5f3ef] sm:inline-flex"
          >
            <span>Tra cứu</span>
            <MagnifyingGlass size={14} weight="bold" aria-hidden="true" />
          </button>
        </div>

        <div className="flex items-center gap-2.5 sm:gap-3">
          <button
            type="button"
            aria-pressed={petalsEnabled}
            aria-label={petalsEnabled ? 'Tắt hiệu ứng hoa anh đào rơi' : 'Bật hiệu ứng hoa anh đào rơi'}
            onClick={onTogglePetals}
            className={`jv-btn inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-medium ${
              petalsEnabled
                ? 'border-[#f472b6]/45 bg-[#f472b6]/12 text-[#f472b6]'
                : 'border-white/15 bg-white/[0.03] text-[#a8a39d] hover:text-[#f5f3ef]'
            }`}
          >
            <FlowerLotus size={15} weight={petalsEnabled ? 'fill' : 'regular'} aria-hidden="true" />
            <span className="hidden md:inline">Hoa rơi</span>
          </button>

          <a
            href={SERVER_CONFIG.discordUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="jv-btn inline-flex items-center gap-2 whitespace-nowrap rounded-full bg-[#f5f3ef] px-4 py-2 text-xs font-semibold text-[#050507] hover:bg-white"
          >
            <DiscordLogo size={15} weight="fill" aria-hidden="true" />
            <span>Tham gia Discord</span>
          </a>

          <button
            type="button"
            aria-label={mobileOpen ? 'Đóng mục lục' : 'Mở mục lục'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="jv-btn inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/[0.04] text-[#f5f3ef] xl:hidden"
          >
            {mobileOpen ? (
              <X size={18} weight="bold" aria-hidden="true" />
            ) : (
              <List size={18} weight="bold" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav
          aria-label="Mục lục di động"
          className="border-t border-white/10 bg-[#050507]/95 px-4 py-4 xl:hidden"
        >
          <div className="mb-3 flex items-center justify-between border-b border-white/10 pb-3">
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false)
                onOpenSearch()
              }}
              className="inline-flex items-center gap-2 text-xs font-medium text-[#f472b6]"
            >
              <MagnifyingGlass size={15} weight="bold" aria-hidden="true" />
              <span>Tra cứu nhanh địa danh</span>
            </button>
          </div>
          <ul className="grid grid-cols-2 gap-1.5">
            {SIDEBAR_ITEMS.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false)
                    onJump(item.id)
                  }}
                  className="flex w-full items-center gap-2 px-2 py-2 text-left text-xs text-[#f5f3ef] hover:bg-white/[0.05]"
                >
                  <span className="font-mono text-[10px] text-[#f472b6]">{item.step}</span>
                  <span>{item.label}</span>
                </button>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </header>
  )
}
