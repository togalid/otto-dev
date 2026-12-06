import { audioContext } from './audio.js'
import { mountMidiInput, tutorialTransportShortcut } from './keyboard.js'
import { mountTutorialCourseMenu } from './tutorial-course-menu.js'
import { readWebTutorialProgress } from './tutorial-resume.js'

const courseRoot = /** @type {HTMLElement} */ (document.querySelector('#tutorial-courses'))
// The local experiment site includes a shared home; the standalone tutorial has its own entry.
const hasLocalHome = window.location.pathname.endsWith('/dist/tutorial-web.html')
const hasStudio = hasLocalHome || '__TAURI__' in window || Boolean(document.querySelector('meta[name="otto-studio"]'))
const homeHref = document.querySelector('meta[name="otto-home"]')?.getAttribute('content')
  ?? (hasLocalHome ? '../experiments/otto-home.html' : '__TAURI__' in window ? './index.html' : null)
if (homeHref) {
  const home = document.createElement('a')
  home.className = 'mode-back'
  home.href = homeHref
  home.textContent = '← Ottoトップへ'
  courseRoot.querySelector('.selection-header')?.prepend(home)
}
const melodyRoot = /** @type {HTMLElement} */ (document.querySelector('#tutorial-menu'))
const drumRoot = /** @type {HTMLElement} */ (document.querySelector('#tutorial-beats'))
const compositionRoot = /** @type {HTMLElement} */ (document.querySelector('#tutorial-composition'))

/** @type {ReturnType<typeof import('./tutorial-view.js').mountTutorial> | undefined} */
let melody
/** @type {ReturnType<typeof import('./drum-tutorial.js').mountDrumTutorial> | undefined} */
let drums
/** @type {ReturnType<typeof import('./composition-tutorial.js').mountCompositionTutorial> | undefined} */
let composition
const harmonyRoot = /** @type {HTMLElement} */ (document.querySelector('#tutorial-harmony'))
/** @type {ReturnType<typeof import('./harmony-tutorial.js').mountHarmonyTutorial>|undefined} */
let harmony
const studioRoot = /** @type {HTMLElement} */ (document.getElementById('studio-study'))
/** @type {(()=>void)|undefined} */
let closeStudioStudy
let navigation = 0
let active = courseRoot

/** @param {HTMLElement} next @param {string} mode @param {boolean} [restore] */
function switchScreen(next, mode, restore = false) {
  navigation++
  if(active===studioRoot){closeStudioStudy?.();closeStudioStudy=undefined}
  if (active === harmonyRoot) harmony?.stop()
  if (active === melodyRoot) melody?.close()
  if (active === drumRoot) drums?.close()
  if (active === compositionRoot) composition?.stop()
  active.hidden = true
  next.hidden = false
  active = next
  document.body.dataset.appMode = mode
  const url = new URL(window.location.href)
  if (mode === 'categories') url.searchParams.delete('course')
  else url.searchParams.set('course', mode)
  const state = window.history.state
  const progress = restore ? readWebTutorialProgress(mode) : undefined
  window.history.replaceState({...state, ottoTutorial:{course:mode, progress}}, '', url)
  window.scrollTo(0,0)
}

function backToCourses() {
  switchScreen(courseRoot, 'categories')
  const selectedCourse = courseRoot.querySelector('button[aria-pressed="true"]')
  if (selectedCourse instanceof HTMLButtonElement) selectedCourse.focus()
}

/** @template T
 * @param {HTMLElement} root @param {Promise<T>} module @param {(loaded:T)=>void} mount */
function loadLesson(root, module, mount) {
  const request = navigation
  root.textContent = 'レッスンを準備しています…'
  void module.then(loaded => {
    if (request === navigation) mount(loaded)
  }).catch(() => {
    if (request !== navigation) return
    root.textContent = 'レッスンを読み込めませんでした。'
    const back = document.createElement('button')
    back.textContent = 'メニューに戻る'
    back.onclick = backToCourses
    root.append(back)
    back.focus()
  })
}

/** @param {string} mode @param {number} [index] @param {boolean} [restore] @param {import('./composition-accompaniment.js').PitchedNote[]} [phrase] */
function startCourse(mode, index, restore = false, phrase) {
  if (mode === 'tutorial' && index !== undefined) {
    switchScreen(melodyRoot, mode, restore)
    melodyRoot.focus()
    const open = () => {
      melody?.open()
      melody?.selectLesson(index)
    }
    if (melody) open()
    else loadLesson(melodyRoot, import('./tutorial-view.js'), ({mountTutorial}) => {
      melody = mountTutorial(melodyRoot, backToCourses)
      open()
    })
  } else if (mode === 'drum-tutorial') {
    switchScreen(drumRoot, mode, restore)
    drumRoot.focus()
    const open = () => drums?.open(false, restore ? readWebTutorialProgress(mode) : undefined)
    if (drums) open()
    else loadLesson(drumRoot, import('./drum-tutorial.js'), ({mountDrumTutorial}) => {
      drums = mountDrumTutorial(drumRoot, backToCourses)
      open()
    })
  } else if (mode === 'harmony') {
    switchScreen(harmonyRoot, mode, restore)
    if (harmony) harmony.open(restore, phrase)
    else loadLesson(harmonyRoot, import('./harmony-tutorial.js'), ({mountHarmonyTutorial}) => {
      harmony = mountHarmonyTutorial(harmonyRoot, backToCourses)
      harmony.open(restore, phrase)
    })
  } else if (mode === 'studio-study') {
    switchScreen(studioRoot, mode, restore)
    loadLesson(studioRoot, import('./studio-tutorial.js'), ({mountStudioTutorial}) => {
      closeStudioStudy = mountStudioTutorial(studioRoot, backToCourses, hasStudio, restore)
    })
  } else if (mode === 'composition') {
    switchScreen(compositionRoot, mode, restore)
    if (composition) composition.open(restore)
    else loadLesson(compositionRoot, import('./composition-tutorial.js'), ({mountCompositionTutorial}) => {
      composition = mountCompositionTutorial(compositionRoot, backToCourses, phrase => startCourse('harmony', undefined, false, phrase))
      composition.open(restore)
    })
  }
}

const courseHost = courseRoot.querySelector('.category-selection')
if (courseHost) mountTutorialCourseMenu(courseHost, startCourse)

const initialCourse = window.history.state?.ottoTutorial?.course ?? new URL(window.location.href).searchParams.get('course')
if (initialCourse === 'tutorial') startCourse('tutorial', readWebTutorialProgress('tutorial') ?? 0, true)
else if (['drum-tutorial', 'composition', 'harmony', 'studio-study'].includes(initialCourse)) {
  startCourse(initialCourse, undefined, true)
}

mountMidiInput({
  ready: async () => { await audioContext().resume() },
  attack: midi => { if (active === melodyRoot) melody?.midiAttack(midi) },
  release: midi => melody?.midiRelease(midi),
}, hasLocalHome ? null : courseRoot.querySelector('.mode-home-actions'))

document.addEventListener('keydown', event => {
  if (active === melodyRoot || active === compositionRoot || active === harmonyRoot || active === studioRoot) { tutorialTransportShortcut(event, active); return }
  if (event.key !== ' ' || active !== drumRoot) return
  if (event.target instanceof Element && event.target.closest('button, input, select, textarea, [contenteditable]')) return
  event.preventDefault()
  if (event.repeat) return
  drums?.advanceMessage()
}, true)
