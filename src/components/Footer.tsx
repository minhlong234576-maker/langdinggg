import { Cube } from '@phosphor-icons/react'
import { SERVER_CONFIG } from '../data/server'

export function Footer() {
  return (
    <footer className="border-t border-white/[0.08] bg-[#050507] py-12">
      <div className="mx-auto flex max-w-[1320px] flex-col gap-6 px-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-10">
        <div className="flex items-center gap-3">
          <span className="flex h-7 w-7 items-center justify-center border border-white/25 bg-white/[0.05] text-[#f5f3ef]">
            <Cube size={15} weight="duotone" aria-hidden="true" />
          </span>
          <div>
            <p className="text-sm font-semibold text-[#f5f3ef]">
              {SERVER_CONFIG.name} Editions <span className="font-normal text-[#76716c]">Mùa ’26</span>
            </p>
            <p className="text-xs text-[#76716c]">
              Máy chủ Minecraft Survival SMP cộng đồng Việt Nam
            </p>
          </div>
        </div>

        <p className="max-w-md text-xs leading-relaxed text-[#76716c] sm:text-right">
          JellyVale là máy chủ cộng đồng độc lập, không liên kết và không được xác nhận bởi Mojang AB hay Microsoft.
        </p>
      </div>
    </footer>
  )
}
