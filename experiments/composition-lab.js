import "./composition-idea-d.js?style=30"

window.addEventListener('keydown', event => {
  if (event.code !== 'Space' || event.defaultPrevented || event.isComposing ||
      event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
  if (event.target instanceof HTMLElement && (event.target.isContentEditable ||
      event.target.closest('input, select, textarea, summary, a[href], button, dialog'))) return
  const play = document.querySelector('.lab-workspace:not([hidden]) button[data-play]:not(:disabled)')
  if (!(play instanceof HTMLButtonElement)) return
  event.preventDefault()
  if (!event.repeat) play.click()
})

document.querySelectorAll('.lab-workspace button[data-play]').forEach(button => {
  button.setAttribute('aria-keyshortcuts', 'Space')
})
