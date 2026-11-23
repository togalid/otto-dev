// @ts-check
import { createApp, ref } from '../dist/vendor/vue.runtime.esm-browser.prod.js'
import { mountTransport } from '../dist/transport-view.js'
import { mountMelodyVoiceChoice, selectStepperView } from '../dist/part-steppers.js'

function voiceSource() {
  const template = document.querySelector('#voice-options')
  if (!(template instanceof HTMLTemplateElement)) throw new Error('Missing voice options')
  const select = template.content.querySelector('select')?.cloneNode(true)
  if (!(select instanceof HTMLSelectElement)) throw new Error('Missing voice selector')
  return select
}

const stepSource = voiceSource()
const stepIndex = ref(0)
const stepValue = document.querySelector('#step-value')
if (stepValue) stepValue.textContent = stepSource.options[0].text
createApp({
  render: () => selectStepperView(stepSource, '音色', value => {
    stepIndex.value = Array.from(stepSource.options).findIndex(option => option.value === value)
    if (stepValue) stepValue.textContent = stepSource.options[stepIndex.value].text
  }, {value:stepSource.options[stepIndex.value].value}),
}).mount('#step-demo')

for (const id of ['voice-demo', 'panel-voice']) {
  document.getElementById(id)?.append(mountMelodyVoiceChoice(voiceSource()).element)
}

const transport = mountTransport(() => {
  transport.running.value = !transport.running.value
  transport.beat.value = transport.running.value ? '0' : ''
})

const colorTokens = [
  ['背景', '--oto-page'],
  ['筐体', '--oto-case'],
  ['キー', '--oto-key'],
  ['文字', '--oto-ink'],
  ['補助文字', '--oto-muted'],
  ['主要操作', '--oto-accent'],
  ['パート選択', '--oto-secondary'],
  ['選択面', '--oto-selection'],
  ['表示部', '--oto-display'],
]
const colors = document.querySelector('#catalog-colors')
const colorValues = colorTokens.map(([label, token]) => {
  const item = document.createElement('li')
  const swatch = document.createElement('div')
  swatch.className = 'catalog-swatch'
  swatch.style.backgroundColor = `var(${token})`
  const name = document.createElement('span')
  name.textContent = label
  const code = document.createElement('code')
  code.textContent = token
  const value = document.createElement('output')
  item.append(swatch, name, code, value)
  colors?.append(item)
  return {token, value}
})

function updateColorValues() {
  const theme = getComputedStyle(document.documentElement)
  for (const {token, value} of colorValues) value.textContent = theme.getPropertyValue(token).trim()
}
updateColorValues()

document.querySelectorAll('[data-font-sample]').forEach(sample => {
  const value = sample.closest('figure')?.querySelector('output')
  if (value) value.textContent = getComputedStyle(sample).fontSize
})

document.querySelectorAll('input[name="skin"]').forEach(input => {
  input.addEventListener('change', () => {
    if (!(input instanceof HTMLInputElement) || !input.checked) return
    document.documentElement.dataset.skin = input.value
    updateColorValues()
  })
})

const pages = Array.from(document.querySelectorAll('[data-catalog-page]'))
const menuLinks = Array.from(document.querySelectorAll('.catalog-nav a'))
let loadingTutorialChoice = false
const previewModules = {
  'piano-roll': () => import('../dist/piano-roll.js').then(({mountPianoRoll}) => {
    const host = document.getElementById('catalog-piano-roll')
    if (host instanceof HTMLElement) mountPianoRoll(host)
  }),
  "rhythm-palette": () => import("./rhythm-palette.js").then(async ({mountRhythmPalette}) => {
    const host = document.getElementById("catalog-rhythm-palette")
    const result = document.getElementById("catalog-rhythm-result")
    const tray = document.getElementById("catalog-motif-tray")
    if (!host || !result || !tray) return
    const {mountMotifTray} = await import('./motif-tray.js')
    const items = ref(/** @type {{durations:number[],label:string}[]} */ ([]))
    const tied = ref(false)
    const canTie = () => (items.value[0]?.durations.at(-1) ?? 0) > 0 && (items.value[1]?.durations[0] ?? 1) > 0
    const motifTray = mountMotifTray(tray, {
      items:() => items.value, canTie, tied:() => tied.value,
      replace:(index, motif) => { items.value.splice(index, 1, motif); tied.value = tied.value && canTie() },
      swap:() => { items.value.reverse(); tied.value = tied.value && canTie() },
      remove:index => { motifTray.clearPick(); items.value.splice(index, 1); tied.value = false },
      toggleTie:() => { tied.value = !tied.value },
    })
    mountRhythmPalette(host, (durations, label) => {
      if (items.value.length < 2) {
        items.value.push({durations, label})
        tied.value = tied.value && canTie()
      } else motifTray.pick({durations, label})
      result.textContent = durations.map(value => value < 0 ? `休符 ${-value}拍` : `${value}拍`).join(" ／ ")
    }, {name:'catalog-rhythm-scale', selected:durations => items.value.some(item => item.durations.join(',') === durations.join(',')), dragAttributes:motifTray.dragAttributes})
  }),

  dropdowns: () => import('./ui-catalog-dropdowns.js').then(({mountCatalogDropdowns}) => mountCatalogDropdowns()),
  score: () => import('./ui-catalog-score.js').then(({mountCatalogScore}) => mountCatalogScore()),
  midi: () => import('../dist/keyboard.js').then(({mountMidiInput}) => {
    const host = document.getElementById('catalog-midi')
    mountMidiInput({ready: async () => {}, attack() {}, release() {}}, host)
  }),
}
const loadedPreviews = new Set()

/** @param {'score' | 'midi' | 'dropdowns' | 'rhythm-palette' | 'piano-roll'} id */
function loadPreview(id) {
  if (loadedPreviews.has(id)) return
  loadedPreviews.add(id)
  void previewModules[id]().catch(() => {
    const host = document.getElementById(id === 'piano-roll' ? 'catalog-piano-roll' : id === 'rhythm-palette' ? 'catalog-rhythm-palette' : id === 'score' ? 'catalog-score-editor' : id === 'midi' ? 'catalog-midi' : 'catalog-drum-score')
    if (host) host.textContent = 'プレビューを読み込めませんでした。'
  })
}
/** @type {(() => void) | undefined} */
let stopMock
let loadingMock = false

async function showMock() {
  const host = document.getElementById('mock')
  const status = document.getElementById('mock-status')
  if (!host || !status || stopMock || loadingMock) return
  loadingMock = true
  try {
    const {mountMock} = await import('./ui-catalog-mock.js')
    stopMock = mountMock(host, status, voiceSource())
  } catch {
    status.textContent = '仮組みを読み込めませんでした。ページを開き直してください。'
  } finally {
    loadingMock = false
  }
}

async function showTutorialChoice() {
  const host = document.querySelector('#tutorial-choice-example')
  const result = document.querySelector('#tutorial-choice-result')
  if (!host || !result || host.childElementCount || loadingTutorialChoice) return
  loadingTutorialChoice = true
  try {
    const {mountTutorialCourseMenu} = await import('../dist/tutorial-course-menu.js')
    mountTutorialCourseMenu(host, () => { result.textContent = 'コースを選択しました。' })
  } catch {
    result.textContent = 'プレビューを読み込めませんでした。'
  } finally {
    loadingTutorialChoice = false
  }
}

/** @param {boolean} moveFocus */
function showCatalogPage(moveFocus) {
  const requested = window.location.hash.slice(1)
  const aliases = new Map([
    ['foundations', 'colors'], ['controls', 'stepper'], ['step-demo', 'stepper'],
    ['components', 'voice'], ['compositions', 'rehearsal'],
  ])
  const id = aliases.get(requested) ?? requested
  const page = pages.find(item => item.id === id) ?? pages[0]
  for (const item of pages) item.toggleAttribute('hidden', item !== page)
  document.querySelectorAll('.catalog-group').forEach(group => {
    group.toggleAttribute('hidden', !group.contains(page))
  })
  for (const link of menuLinks) {
    if (link.getAttribute('href') === '#' + page.id) link.setAttribute('aria-current', 'page')
    else link.removeAttribute('aria-current')
  }
  if (page.id === 'tutorial-choice') void showTutorialChoice()
  const catalog = page.closest('main')
  if (catalog) {
    if (page.id === 'dropdowns') catalog.dataset.mixerLayout = 'simple'
    else delete catalog.dataset.mixerLayout
  }
  if (page.id === 'score' || page.id === 'midi' || page.id === 'dropdowns' || page.id === 'rhythm-palette' || page.id === 'piano-roll') loadPreview(page.id)
  if (page.id === 'mock') void showMock()
  else stopMock?.()
  if (moveFocus) {
    const heading = page.querySelector('h3')
    if (heading) {
      heading.tabIndex = -1
      heading.focus()
    }
  }
}

showCatalogPage(false)
window.addEventListener('hashchange', () => showCatalogPage(true))
