interface NetworkInfoLike {
  saveData?: boolean
  effectiveType?: string
}

/**
 * Automatically selects ultra-smooth Blender pre-rendered mode on phones,
 * coarse-pointer touch devices, data-saver connections, or reduced-motion setups.
 * Desktop users still get live real-time WebGL 3D by default, and mobile users
 * can opt into live 3D on demand with one tap.
 */
export function shouldUsePrerenderMode(): boolean {
  if (typeof window === 'undefined') return false

  const coarsePointer = window.matchMedia('(pointer: coarse)').matches
  const narrowViewport = window.matchMedia('(max-width: 1023px)').matches
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

  const nav = navigator as Navigator & { connection?: NetworkInfoLike }
  const saveData = Boolean(nav.connection?.saveData)
  const slowNet =
    nav.connection?.effectiveType === '2g' || nav.connection?.effectiveType === 'slow-2g'

  return coarsePointer || narrowViewport || reducedMotion || saveData || slowNet
}

