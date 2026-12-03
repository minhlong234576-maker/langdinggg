/**
 * Signature 1px sakura museum framing crosshairs used consistently
 * across every focal viewport and exhibition plate on JellyVale.
 */
export function MuseumCorners() {
  return (
    <>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-0 z-20 h-3 w-3 border-t border-l border-[#f472b6]"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-0 right-0 z-20 h-3 w-3 border-t border-r border-[#f472b6]"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-0 z-20 h-3 w-3 border-b border-l border-[#f472b6]"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute right-0 bottom-0 z-20 h-3 w-3 border-r border-b border-[#f472b6]"
      />
    </>
  )
}

