// One delegated tooltip also works for controls recreated by Vue.
export function mountShortcutTooltips() {
  const tooltip = document.createElement('div')
  tooltip.className = 'studio-shortcut-tooltip'
  tooltip.setAttribute('aria-hidden', 'true')
  tooltip.hidden = true
  document.body.append(tooltip)
  /** @type {HTMLElement | null} */
  let control = null
  /** @type {string | null} */
  let originalTitle = null
  /** @type {ReturnType<typeof setTimeout> | undefined} */
  let timer

  function hide() {
    clearTimeout(timer)
    tooltip.hidden = true
    if (control && originalTitle !== null && !control.hasAttribute('title')) control.title = originalTitle
    control = null
    originalTitle = null
  }

  document.addEventListener('pointerover', event => {
    if (event.pointerType !== 'mouse') return
    const next = event.target instanceof Element ? event.target.closest('button[aria-keyshortcuts]') : null
    if (!(next instanceof HTMLElement) || next === control) return
    hide()
    control = next
    originalTitle = next.getAttribute('title')
    next.removeAttribute('title')
    timer = setTimeout(() => {
      if (control !== next || !next.isConnected || !next.matches(':hover')) { hide(); return }
      const keys = next.getAttribute('aria-keyshortcuts')
      if (!keys) { hide(); return }
      tooltip.textContent = keys.split(' ').map(key => key.replaceAll('Meta+', '⌘')
        .replaceAll('Alt+', '⌥').replaceAll('Shift+', '⇧')
        .replaceAll('ArrowUp', '↑').replaceAll('ArrowDown', '↓')
        .replaceAll('ArrowLeft', '←').replaceAll('ArrowRight', '→')
        .replace(/^Space$/, 'スペース')).join(' / ')
      tooltip.hidden = false
      const rect = next.getBoundingClientRect()
      const left = Math.max(4, Math.min(window.innerWidth - tooltip.offsetWidth - 4,
        rect.left + (rect.width - tooltip.offsetWidth) / 2))
      const top = rect.top - tooltip.offsetHeight - 6
      tooltip.style.left = `${left}px`
      tooltip.style.top = `${top >= 4 ? top : rect.bottom + 6}px`
    }, 1000)
  }, true)
  document.addEventListener('pointerout', event => {
    if (control?.contains(/** @type {Node|null} */ (event.target)) &&
        !(event.relatedTarget instanceof Node && control.contains(event.relatedTarget))) hide()
  }, true)
  document.addEventListener('pointerdown', hide, true)
  document.addEventListener('scroll', hide, true)
  window.addEventListener('blur', hide)
}
