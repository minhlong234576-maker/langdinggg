/**
 * Lightweight client-side deterrent that blocks common DevTools keyboard shortcuts
 * (F12, Ctrl/Cmd+Shift+I/J/C, Ctrl/Cmd+U) and right-click context menu.
 * Note: This is a UX deterrent only — real security is enforced via CSP, headers,
 * and disabled production sourcemaps.
 */
export function installDevtoolsGuard(): void {
  if (typeof window === 'undefined') return

  window.addEventListener(
    'contextmenu',
    (ev) => {
      ev.preventDefault()
    },
    { capture: true }
  )

  window.addEventListener(
    'keydown',
    (ev) => {
      const key = ev.key.toLowerCase()
      const ctrlOrMeta = ev.ctrlKey || ev.metaKey

      const isF12 = ev.key === 'F12'
      const isDevToolsCombo =
        ctrlOrMeta && ev.shiftKey && (key === 'i' || key === 'j' || key === 'c')
      const isMacDevToolsCombo =
        ev.metaKey && ev.altKey && (key === 'i' || key === 'j' || key === 'c')
      const isViewSource = ctrlOrMeta && key === 'u'

      if (isF12 || isDevToolsCombo || isMacDevToolsCombo || isViewSource) {
        ev.preventDefault()
        ev.stopPropagation()
      }
    },
    { capture: true }
  )
}

