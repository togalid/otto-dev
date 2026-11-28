import { audioContext } from './audio.js'
import { mountCompositionTutorial } from './composition-tutorial.js'
import { mountDrumTutorial } from './drum-tutorial.js'
import { mountMidiInput } from './keyboard.js'
import { mountTutorialCourseMenu } from './tutorial-course-menu.js'
import { mountTutorial } from './tutorial-view.js'

const courseRoot = /** @type {HTMLElement} */ (document.querySelector('#tutorial-courses'))
// The local experiment site includes a shared home; the standalone tutorial has its own entry.
const hasLocalHome = window.location.pathname.endsWith('/dist/tutorial-web.html')
if (hasLocalHome) {
  const home = document.createElement('a')
  home.className = 'mode-back'
  home.href = '../experiments/otto-home.html'
  home.textContent = '← トップ'
  courseRoot.querySelector('.selection-header')?.prepend(home)
}
const melodyRoot = /** @type {HTMLElement} */ (document.querySelector('#tutorial-menu'))
const drumRoot = /** @type {HTMLElement} */ (document.querySelector('#tutorial-beats'))
const compositionRoot = /** @type {HTMLElement} */ (document.querySelector('#tutorial-composition'))

/** @type {ReturnType<typeof mountTutorial> | undefined} */
let melody
/** @type {ReturnType<typeof mountDrumTutorial> | undefined} */
let drums
/** @type {ReturnType<typeof mountCompositionTutorial> | undefined} */
let composition
let active = courseRoot

/** @param {HTMLElement} next @param {string} mode */
function switchScreen(next, mode) {
  if (active === melodyRoot) melody?.close()
  if (active === drumRoot) drums?.close()
  if (active === compositionRoot) composition?.stop()
  active.hidden = true
  next.hidden = false
  active = next
  document.body.dataset.appMode = mode
  window.scrollTo(0,0)
}

function backToCourses() {
  switchScreen(courseRoot, 'categories')
  const selectedCourse = courseRoot.querySelector('button[aria-pressed="true"]')
  if (selectedCourse instanceof HTMLButtonElement) selectedCourse.focus()
}

/** @param {string} mode @param {number} [index] */
function startCourse(mode, index) {
  if (mode === 'tutorial' && index !== undefined) {
    melody ??= mountTutorial(melodyRoot, backToCourses)
    switchScreen(melodyRoot, mode)
    melody.open()
    melody.selectLesson(index)
    melodyRoot.focus()
  } else if (mode === 'drum-tutorial') {
    drums ??= mountDrumTutorial(drumRoot, backToCourses)
    switchScreen(drumRoot, mode)
    drums.open()
    drumRoot.focus()
  } else if (mode === 'composition') {
    composition ??= mountCompositionTutorial(compositionRoot, backToCourses)
    switchScreen(compositionRoot, mode)
    composition.open()
  }
}

const courseHost = courseRoot.querySelector('.category-selection')
if (courseHost) mountTutorialCourseMenu(courseHost, startCourse)

mountMidiInput({
  ready: async () => { await audioContext().resume() },
  attack: midi => { if (active === melodyRoot) melody?.midiAttack(midi) },
  release: midi => melody?.midiRelease(midi),
}, hasLocalHome ? null : courseRoot.querySelector('.mode-home-actions'))

document.addEventListener('keydown', event => {
  if (event.key !== ' ' || (active !== melodyRoot && active !== drumRoot)) return
  if (event.target instanceof Element && event.target.closest('button, input, select, textarea, [contenteditable]')) return
  event.preventDefault()
  if (event.repeat) return
  if (active === melodyRoot) melody?.advanceMessage()
  else drums?.advanceMessage()
}, true)
