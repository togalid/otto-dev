import { mountSelectMenus } from '../dist/choice-menu.js'
import { mountPartSteppers } from '../dist/part-steppers.js'
import { mountMelodyEditor } from '../dist/melody-arrange.js'
import { defaultDrumNotes } from '../dist/studio-style.js'
import { bindStudioSaveMenu } from '../dist/studio-songs.js'

export function mountCatalogDropdowns() {
  const root = document.getElementById('dropdowns')
  const menu = document.getElementById('studio-save-menu')
  const summary = document.getElementById('studio-song-save')
  const score = document.getElementById('catalog-drum-score')
  const feedback = root?.querySelector('.studio-song-feedback')
  if (!root || !(menu instanceof HTMLDetailsElement) || !summary || !score || !feedback) return

  const close = bindStudioSaveMenu(menu, summary)
  menu.querySelectorAll('button[data-save-action]').forEach(button => {
    button.addEventListener('click', () => {
      close()
      feedback.textContent = button.getAttribute('data-save-action') === 'overwrite'
        ? 'ソングを上書き保存しました。'
        : `プレビュー · ${button.textContent}`
    })
  })

  mountPartSteppers(root)
  mountSelectMenus(root)
  const pattern = root.querySelector('#rhythm-pattern')
  pattern?.addEventListener('studio-picker-activate', event => {
    if (!(event instanceof CustomEvent)) return
    if (event.detail.toggle) pattern.toggleAttribute('data-editor-active')
    else pattern.setAttribute('data-editor-active', '')
  })
  const editor = mountMelodyEditor(score, {
    part: 'drums',
    empty: true,
    barCount: () => 2,
    desktopPages: {breaks: () => []},
  })
  editor.setNotes(defaultDrumNotes(2))
}
