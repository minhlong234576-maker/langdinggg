import { ArrowRight, Compass, MagnifyingGlass, X } from '@phosphor-icons/react'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import {
  ACOUSTIC_HUB_ZONES,
  ADMIN_MEMBERS,
  CODEX_TABS,
  GALLERY_ITEMS,
} from '../data/server'

interface SearchEntry {
  id: string
  category: string
  title: string
  subtitle: string
  targetId: string
  adminId?: string
  previewImage?: string
}

interface SearchPaletteDialogProps {
  open: boolean
  onClose: () => void
  onJumpToSection: (sectionId: string) => void
  onSelectAdmin: (adminId: string) => void
  onOpenPreview: (image: string, title: string, caption: string) => void
}

export function SearchPaletteDialog({
  open,
  onClose,
  onJumpToSection,
  onSelectAdmin,
  onOpenPreview,
}: SearchPaletteDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const titleId = useId()
  const [query, setQuery] = useState('')

  const catalog = useMemo<SearchEntry[]>(() => {
    const entries: SearchEntry[] = []
    ACOUSTIC_HUB_ZONES.forEach((zone) =>
      entries.push({
        id: `hub-${zone.id}`,
        category: `Acoustic Hub ${zone.step}`,
        title: zone.title,
        subtitle: `${zone.coordinates} · ${zone.joinCta}`,
        targetId: 'top',
        previewImage: '/media/jellyvale-acoustic-hub-poster.jpg',
      })
    )
    ADMIN_MEMBERS.forEach((member) =>
      entries.push({
        id: `admin-${member.id}`,
        category: 'Đội ngũ',
        title: `${member.handle} · ${member.editionLabel}`,
        subtitle: `${member.role} · ${member.specialty}`,
        targetId: 'doi-ngu',
        adminId: member.id,
        previewImage: member.portrait,
      })
    )
    CODEX_TABS.forEach((tab) =>
      entries.push({
        id: `codex-${tab.id}`,
        category: 'Hệ thống',
        title: tab.label,
        subtitle: tab.headline,
        targetId: 'tinh-nang',
      })
    )
    GALLERY_ITEMS.forEach((img) =>
      entries.push({
        id: `gallery-${img.id}`,
        category: 'Thư viện',
        title: img.title,
        subtitle: img.location,
        targetId: 'thu-vien',
        previewImage: img.image,
      })
    )
    return entries
  }, [])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return catalog.slice(0, 8)
    return catalog.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
    )
  }, [catalog, query])

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open && !dialog.open) {
      dialog.showModal()
      window.setTimeout(() => inputRef.current?.focus(), 20)
    } else if (!open && dialog.open) {
      dialog.close()
    }
  }, [open])

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    const handleClose = () => {
      dialog.returnValue = ''
      setQuery('')
      onClose()
    }
    dialog.addEventListener('close', handleClose)

    if ('closedBy' in HTMLDialogElement.prototype) {
      return () => dialog.removeEventListener('close', handleClose)
    }
    let pressedOutside = false
    const outside = (ev: PointerEvent) => {
      const r = dialog.getBoundingClientRect()
      return ev.clientX < r.left || ev.clientX > r.right || ev.clientY < r.top || ev.clientY > r.bottom
    }
    const onDown = (ev: PointerEvent) => {
      pressedOutside = outside(ev)
    }
    const onUp = (ev: PointerEvent) => {
      if (pressedOutside && outside(ev)) dialog.close()
    }
    dialog.addEventListener('pointerdown', onDown)
    dialog.addEventListener('pointerup', onUp)
    return () => {
      dialog.removeEventListener('close', handleClose)
      dialog.removeEventListener('pointerdown', onDown)
      dialog.removeEventListener('pointerup', onUp)
    }
  }, [onClose])

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      className="jv-dialog w-[min(92vw,640px)]"
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      <div className="overflow-hidden border border-white/20 bg-[#0c0b10] shadow-2xl">
        <div className="flex items-center gap-3 border-b border-white/10 px-4 py-3.5">
          <MagnifyingGlass size={18} weight="bold" className="text-[#f472b6]" aria-hidden="true" />
          <label htmlFor="jv-edition-search" id={titleId} className="sr-only">
            Tra cứu địa danh và tính năng JellyVale
          </label>
          <input
            ref={inputRef}
            id="jv-edition-search"
            type="search"
            maxLength={80}
            autoComplete="off"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm quản trị viên, chương kể chuyện, hệ thống..."
            className="w-full bg-transparent text-sm text-[#f5f3ef] placeholder:text-[#76716c] focus:outline-none"
          />
          <button
            type="button"
            aria-label="Đóng bảng tra cứu"
            onClick={() => dialogRef.current?.close()}
            className="jv-btn inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/10 text-[#a8a39d] hover:text-[#f5f3ef]"
          >
            <X size={15} weight="bold" aria-hidden="true" />
          </button>
        </div>

        <div className="max-h-[60dvh] overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <div className="px-4 py-10 text-center text-sm text-[#76716c]">
              Không tìm thấy mục phù hợp với &ldquo;{query}&rdquo;.
            </div>
          ) : (
            <ul role="list" className="divide-y divide-white/[0.06]">
              {filtered.map((entry) => (
                <li key={entry.id}>
                  <button
                    type="button"
                    onClick={() => {
                      dialogRef.current?.close()
                      if (entry.adminId) {
                        onSelectAdmin(entry.adminId)
                        onJumpToSection(entry.targetId)
                      } else if (entry.category === 'Thư viện' && entry.previewImage) {
                        onOpenPreview(entry.previewImage, entry.title, entry.subtitle)
                      } else {
                        onJumpToSection(entry.targetId)
                      }
                    }}
                    className="jv-btn flex w-full items-center justify-between gap-4 px-3 py-3 text-left hover:bg-white/[0.04]"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="inline-flex shrink-0 items-center gap-1 font-mono text-[11px] text-[#f472b6]">
                        <Compass size={12} weight="bold" aria-hidden="true" />
                        {entry.category}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-[#f5f3ef]">{entry.title}</p>
                        <p className="truncate text-xs text-[#76716c]">{entry.subtitle}</p>
                      </div>
                    </div>
                    <ArrowRight size={15} weight="bold" className="shrink-0 text-[#76716c]" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </dialog>
  )
}

