import { CaretLeft, CaretRight, X } from '@phosphor-icons/react'
import { useEffect, useId, useRef } from 'react'

export interface LightboxPhoto {
  image: string
  title: string
  caption: string
}

interface LightboxDialogProps {
  photos: LightboxPhoto[]
  currentIndex: number | null
  onClose: () => void
  onChangeIndex: (nextIndex: number) => void
}

export function LightboxDialog({
  photos,
  currentIndex,
  onClose,
  onChangeIndex,
}: LightboxDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const isOpen = currentIndex !== null && photos[currentIndex] !== undefined
  const activePhoto = isOpen ? photos[currentIndex] : null

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (isOpen && !dialog.open) {
      dialog.showModal()
    } else if (!isOpen && dialog.open) {
      dialog.close()
    }
  }, [isOpen])

  // Safari / pre-closedby light-dismiss fallback per Modern Web Guidance
  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    const handleClose = () => {
      dialog.returnValue = ''
      onClose()
    }
    dialog.addEventListener('close', handleClose)

    if ('closedBy' in HTMLDialogElement.prototype) {
      return () => dialog.removeEventListener('close', handleClose)
    }

    let pressedOutside = false
    const isOutside = (ev: PointerEvent) => {
      const r = dialog.getBoundingClientRect()
      return ev.clientX < r.left || ev.clientX > r.right || ev.clientY < r.top || ev.clientY > r.bottom
    }
    const onPointerDown = (ev: PointerEvent) => {
      pressedOutside = isOutside(ev)
    }
    const onPointerUp = (ev: PointerEvent) => {
      if (pressedOutside && isOutside(ev)) {
        dialog.close()
      }
    }
    dialog.addEventListener('pointerdown', onPointerDown)
    dialog.addEventListener('pointerup', onPointerUp)

    return () => {
      dialog.removeEventListener('close', handleClose)
      dialog.removeEventListener('pointerdown', onPointerDown)
      dialog.removeEventListener('pointerup', onPointerUp)
    }
  }, [onClose])

  // Keyboard Left / Right navigation inside open lightbox
  useEffect(() => {
    if (!isOpen || photos.length <= 1 || currentIndex === null) return
    const handleKey = (ev: KeyboardEvent) => {
      if (ev.key === 'ArrowRight') {
        onChangeIndex((currentIndex + 1) % photos.length)
      } else if (ev.key === 'ArrowLeft') {
        onChangeIndex((currentIndex - 1 + photos.length) % photos.length)
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [isOpen, photos.length, currentIndex, onChangeIndex])

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      className="jv-dialog"
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      {activePhoto && (
        <div className="flex flex-col overflow-hidden border border-white/20 bg-[#0c0b10] shadow-2xl">
          <div className="flex items-center justify-between gap-4 border-b border-white/10 px-5 py-3.5">
            <h2 id={titleId} className="truncate text-base font-semibold text-[#f5f3ef]">
              {activePhoto.title}
            </h2>

            <div className="flex items-center gap-2">
              {photos.length > 1 && currentIndex !== null && (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    aria-label="Ảnh trước"
                    onClick={() => onChangeIndex((currentIndex - 1 + photos.length) % photos.length)}
                    className="jv-btn inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/5 text-[#f8f5fa] hover:border-[#f472b6]/50"
                  >
                    <CaretLeft size={16} weight="bold" aria-hidden="true" />
                  </button>
                  <span className="font-mono text-xs text-[#8b809e]">
                    {currentIndex + 1}/{photos.length}
                  </span>
                  <button
                    type="button"
                    aria-label="Ảnh tiếp theo"
                    onClick={() => onChangeIndex((currentIndex + 1) % photos.length)}
                    className="jv-btn inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/5 text-[#f8f5fa] hover:border-[#f472b6]/50"
                  >
                    <CaretRight size={16} weight="bold" aria-hidden="true" />
                  </button>
                </div>
              )}

              <button
                type="button"
                autoFocus
                aria-label="Đóng hộp thoại xem ảnh"
                onClick={() => dialogRef.current?.close()}
                className="jv-btn inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/5 text-[#f8f5fa] hover:border-[#f472b6]/50"
              >
                <X size={16} weight="bold" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="flex max-h-[74dvh] items-center justify-center bg-[#0b0a12]">
            <img
              src={activePhoto.image}
              alt={activePhoto.title}
              className="max-h-[74dvh] w-auto max-w-full object-contain"
            />
          </div>

          <div className="border-t border-white/10 px-5 py-3.5">
            <p className="text-sm leading-relaxed text-[#bcb2cc]">{activePhoto.caption}</p>
          </div>
        </div>
      )}
    </dialog>
  )
}

