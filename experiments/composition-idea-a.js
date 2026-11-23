import { mountRhythmPalette } from './rhythm-palette.js?palette=2'
import { Instrument, audioContext } from '../dist/audio.js'

const panel = document.getElementById('idea-a')
if (!(panel instanceof HTMLElement)) throw new Error('案 A が見つかりません。')

const keys = ['A', 'B♭', 'B', 'C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭']
const scale = [0, 3, 5, 7]
panel.innerHTML = `
  <h2>2小節のメロディ</h2>
  <div class="catalog-row">
    <label>キー <select name="key">${keys.map((key, index) => `<option value="${index}">${key}マイナー</option>`).join('')}</select></label>
    <label>テンポ <input name="tempo" type="number" min="40" max="240" value="100" step="1"> BPM</label>
  </div>
  <div id="lab-rhythm"></div>
  <div class="lab-bars" aria-label="2小節のスロット">
    <section aria-label="1小節目"></section><section aria-label="2小節目"></section>
  </div>
  <div class="catalog-row">
    <button type="button" id="lab-play" data-play>ループ再生</button>
    <button type="button" id="lab-remove" class="melody-deep-toggle">外す</button>
    <button type="button" id="lab-tie" class="melody-deep-toggle" aria-pressed="false">次の音へタイ</button>
    <button type="button" id="lab-undo">1つ戻す</button>
    <button type="button" id="lab-clear">消去</button>
  </div>
  <p role="status"></p>
`

const key = /** @type {HTMLSelectElement} */ (panel.querySelector('[name=key]'))
const tempo = /** @type {HTMLInputElement} */ (panel.querySelector('[name=tempo]'))
const play = /** @type {HTMLButtonElement} */ (panel.querySelector('#lab-play'))
const undo = /** @type {HTMLButtonElement} */ (panel.querySelector('#lab-undo'))
const clear = /** @type {HTMLButtonElement} */ (panel.querySelector('#lab-clear'))
const status = /** @type {HTMLElement} */ (panel.querySelector('[role=status]'))
const bars = Array.from(panel.querySelectorAll('.lab-bars section'))
const remove = /** @type {HTMLButtonElement} */ (panel.querySelector('#lab-remove'))
const tie = /** @type {HTMLButtonElement} */ (panel.querySelector('#lab-tie'))
const ties = new Set()
const epsilon = 1e-9
/** @type {{units: number, offset: number | null, start: number}[][]} */
const phrases = []
const melody = new Instrument()
const chord = new Instrument()
chord.polyphonic = true
chord.setVolume(.22)
let cursor = 0
let playing = false
let generation = 0
/** @type {ReturnType<typeof setInterval> | undefined} */
let timer

/** @param {number} offset */
function pitchName(offset) {
  return keys[(Number(key.value) + offset) % keys.length]
}

function orderedNotes() {
  return phrases.flat().sort((a, b) => a.start - b.start)
}

/** @param {ReturnType<typeof orderedNotes>} notes @param {number} index */
function canTie(notes, index) {
  const note = notes[index]
  const next = notes[index + 1]
  return !!note && !!next && note.offset !== null && next.offset !== null &&
    Math.abs(note.start + note.units - next.start) < epsilon
}

/** @param {ReturnType<typeof orderedNotes>} notes @param {number} index */
function tiedPitch(notes, index) {
  while (index > 0 && ties.has(notes[index - 1].start) && canTie(notes, index - 1)) index--
  return notes[index].offset
}

/** @param {number} start */
function freeUnits(start) {
  const end = (Math.floor((start + epsilon) / 8) + 1) * 8
  const next = orderedNotes().find(note => note.start >= start - epsilon)
  return Math.max(0, Math.min(end, next?.start ?? end) - start)
}

function render() {
  const notes = orderedNotes()
  const active = notes.findIndex(note => note.start === cursor)
  const restoreFocus = document.activeElement instanceof HTMLElement &&
    document.activeElement.classList.contains('lab-slot')

  bars.forEach((bar, index) => {
    const start = index * 8
    const end = start + 8
    const ruler = document.createElement('div')
    ruler.className = 'lab-ruler'
    ruler.innerHTML = `<strong>${index + 1}小節目</strong><div aria-hidden="true"><span>1拍</span><span>2拍</span><span>3拍</span><span>4拍</span></div>`
    const track = document.createElement('div')
    track.className = 'lab-track'

    for (let position = start; position < end - epsilon;) {
      const slotStart = position
      const noteIndex = notes.findIndex(note => Math.abs(note.start - slotStart) < epsilon)
      const note = notes[noteIndex]
      const units = note?.units ?? Math.min(1, freeUnits(slotStart))
      if (units < epsilon) break
      const pitch = note ? tiedPitch(notes, noteIndex) : null
      const connected = !!note && ties.has(note.start) && canTie(notes, noteIndex)
      const button = document.createElement('button')
      button.type = 'button'
      button.className = 'lab-slot'
      button.dataset.kind = !note ? 'empty' : pitch === null ? 'rest' : 'note'
      button.style.flexBasis = `${units * 12.5}%`
      button.setAttribute('aria-pressed', String(Math.abs(cursor - slotStart) < epsilon))
      const label = !note ? '空き' : pitch === null ? '休符' : pitchName(pitch)
      button.setAttribute('aria-label', `${index + 1}小節目 ${Number((1 + (slotStart - start) / 2).toFixed(2))}拍目 ${label}${connected ? '、次へタイ' : ''}`)
      button.textContent = note ? `${pitch === null ? '休' : label}${connected ? '⌢' : ''}` : '+'
      button.addEventListener('click', () => { cursor = note?.start ?? slotStart; render() })
      track.append(button)
      position += units
    }
    bar.replaceChildren(ruler, track)
  })

  remaining.value = cursor < 16 && active < 0 ? freeUnits(cursor) / 2 : 0
  remove.disabled = active < 0
  tie.disabled = !canTie(notes, active)
  tie.setAttribute('aria-pressed', String(!tie.disabled && ties.has(cursor)))
  undo.disabled = clear.disabled = phrases.length === 0
  status.textContent = `${pitchName(0)}m7 · ${active >= 0 ? '音価パターンを選択中' : remaining.value > 0 ? '音価パレットから入れる' : '空きスロットを選ぶ'}`
  const selectedSlot = panel?.querySelector('button.lab-slot[aria-pressed="true"]')
  if (restoreFocus && selectedSlot instanceof HTMLElement) selectedSlot.focus()
}

function stop() {
  generation++
  playing = false
  clearInterval(timer)
  melody.silence()
  chord.silence()
  play.textContent = 'ループ再生'
}

async function start() {
  const request = ++generation
  playing = true
  play.textContent = '停止'
  try {
    await Promise.all([melody.ready(), chord.ready()])
    if (request !== generation) return
    const context = audioContext()
    let next = context.currentTime + .05

    function schedule() {
      const now = context.currentTime
      if (next > now + .08) return
      if (next < now) next = now + .03
      const bpm = tempo.validity.valid && tempo.valueAsNumber ? tempo.valueAsNumber : 100
      const eighth = 30 / bpm
      const root = 57 + Number(key.value)
      for (const bar of [0, 8]) {
        chord.playAt([0, 3, 7, 10].map(offset => root - 12 + offset), next + bar * eighth, 8 * eighth, .65)
      }
      const notes = orderedNotes()
      for (let index = 0; index < notes.length; index++) {
        const note = notes[index]
        if (note.offset === null) continue
        let end = index
        while (ties.has(notes[end].start) && canTie(notes, end)) end++
        const last = notes[end]
        const length = last.start + last.units - note.start
        melody.playAt([root + note.offset], next + note.start * eighth, length * eighth * .9, .8)
        index = end
      }
      next += 16 * eighth
    }

    schedule()
    timer = setInterval(schedule, 25)
  } catch {
    if (request !== generation) return
    stop()
    status.textContent = '音を再生できませんでした。もう一度お試しください。'
  }
}

const palette = document.getElementById('lab-rhythm')
if (!palette) throw new Error('音価パレットの配置先が見つかりません。')
const remaining = mountRhythmPalette(palette, durations => {
  const length = durations.reduce((sum, duration) => sum + Math.abs(duration) * 2, 0)
  if (length > remaining.value * 2 + epsilon) return
  let position = cursor
  const phrase = durations.map(duration => {
    const units = Math.abs(duration) * 2
    const offset = duration < 0 ? null : scale[Math.floor(Math.random() * scale.length)]
    const note = {units, offset, start: position}
    position += units
    return note
  })
  phrases.push(phrase)
  cursor += length
  for (const note of orderedNotes()) {
    if (Math.abs(note.start - cursor) < epsilon) cursor = note.start + note.units
  }
  if (Math.abs(cursor - Math.round(cursor)) < epsilon) cursor = Math.round(cursor)
  render()
})

/** @param {number} index */
function removePhrase(index) {
  if (index < 0) return
  const [phrase] = phrases.splice(index, 1)
  cursor = phrase[0].start
  for (const note of phrase) ties.delete(note.start)
  const notes = orderedNotes()
  notes.forEach((note, i) => {
    if (!canTie(notes, i)) ties.delete(note.start)
  })
  render()
}

remove.addEventListener('click', () => {
  removePhrase(phrases.findIndex(phrase => phrase.some(note => note.start === cursor)))
})
tie.addEventListener('click', () => {
  if (ties.has(cursor)) ties.delete(cursor)
  else ties.add(cursor)
  render()
})
undo.addEventListener('click', () => removePhrase(phrases.length - 1))
clear.addEventListener('click', () => {
  phrases.length = 0
  ties.clear()
  cursor = 0
  render()
})
key.addEventListener('change', render)
play.addEventListener('click', () => playing ? stop() : void start())
new MutationObserver(() => {
  if (panel.hidden && playing) stop()
}).observe(panel, {attributeFilter: ['hidden']})
window.addEventListener('pagehide', stop)
render()
