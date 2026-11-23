import "./composition-idea-d.js?style=14"
import "./composition-idea-a.js?palette=2"
import "./composition-idea-c.js"

import { mountPianoRoll } from '../dist/piano-roll.js'

const ideaB = document.getElementById('idea-b')
if (ideaB instanceof HTMLElement) mountPianoRoll(ideaB, {handleSpace: false})


const choices = Array.from(document.querySelectorAll('input[name="idea"]'))
  .filter(choice => choice instanceof HTMLInputElement)

function showIdea() {
  const active = choices.find(choice => '#' + choice.value === location.hash) ?? choices[0]
  for (const choice of choices) {
    choice.checked = choice === active
    document.getElementById(choice.value)?.toggleAttribute('hidden', choice !== active)
  }
}

for (const choice of choices) {
  choice.addEventListener('change', () => {
    if (choice.checked) location.hash = choice.value
  })
}

window.addEventListener('keydown', event => {
  if (event.code !== 'Space' || event.defaultPrevented || event.isComposing ||
      event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
  if (event.target instanceof HTMLElement && (event.target.isContentEditable ||
      event.target.closest('input, select, textarea, summary, a[href]'))) return
  const play = document.querySelector('.lab-workspace:not([hidden]) button[data-play]:not(:disabled)')
  if (!(play instanceof HTMLButtonElement)) return
  event.preventDefault()
  if (!event.repeat) play.click()
})

document.querySelectorAll('.lab-workspace button[data-play]').forEach(button => {
  button.setAttribute('aria-keyshortcuts', 'Space')
})
window.addEventListener('hashchange', showIdea)
showIdea()
