import { SERVER_CONFIG, SIDEBAR_ITEMS } from '../data/server'

interface EditionSidebarProps {
  activeSectionId: string
  onJump: (id: string) => void
}

/* Persistent left editorial index inspired by Shopify Winter '26 RenAIssance Edition */
export function EditionSidebar({ activeSectionId, onJump }: EditionSidebarProps) {
  return (
    <aside
      aria-label="Mục lục ấn bản JellyVale"
      className="fixed top-[64px] bottom-0 left-0 z-30 hidden w-[224px] flex-col justify-between border-r border-white/[0.08] bg-[#050507]/90 px-6 py-7 backdrop-blur-md xl:flex"
    >
      <div>
        <button
          type="button"
          onClick={() => onJump('top')}
          className="text-left"
        >
          <p className="text-lg font-bold leading-tight tracking-tight text-[#f5f3ef]">
            {SERVER_CONFIG.name}{' '}
            <span className="font-editorial text-xl font-normal text-[#f472b6]">Anh Đào</span>
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-[#76716c]">
            Sinh tồn SMP đa nền tảng. 20.0 TPS ổn định.
          </p>
        </button>

        <nav aria-label="Điều hướng chương" className="mt-8">
          <ul className="flex flex-col gap-1">
            {SIDEBAR_ITEMS.map((item) => {
              const active = activeSectionId === item.id
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    aria-current={active ? 'location' : undefined}
                    onClick={() => onJump(item.id)}
                    className={`jv-btn group flex w-full items-center gap-3 py-1.5 text-left text-xs ${
                      active
                        ? 'font-semibold text-[#f5f3ef]'
                        : 'text-[#76716c] hover:text-[#f5f3ef]'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`h-[1px] transition-[width,background-color] duration-200 ${
                        active
                          ? 'w-5 bg-[#f472b6]'
                          : 'w-2.5 bg-white/20 group-hover:w-4 group-hover:bg-white/50'
                      }`}
                    />
                    <span className="font-mono text-[10px] text-[#76716c]">{item.step}</span>
                    <span>{item.label}</span>
                  </button>
                </li>
              )
            })}
          </ul>
        </nav>
      </div>

      <div className="border-t border-white/[0.08] pt-4 text-[11px] leading-relaxed text-[#76716c]">
        <a
          href={SERVER_CONFIG.discordUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-[#a8a39d] transition-colors hover:text-[#f472b6]"
        >
          Discord cộng đồng
        </a>
        <p className="mt-1">{SERVER_CONFIG.versions}</p>
      </div>
    </aside>
  )
}
