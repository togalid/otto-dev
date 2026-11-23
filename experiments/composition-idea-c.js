import { mountPianoRoll } from '../dist/piano-roll.js'
import { mountStudioStyleOptions } from '../dist/arrangement-selects.js'
import { Instrument, audioContext } from '../dist/audio.js'
import { BassSynth, bassToneOffset, genres, planBassPattern, swungBassBeat } from '../dist/groove.js'
import { backingEvents } from '../dist/backing.js'
import { mountMidiInput } from '../dist/keyboard.js'
import { DrumSynth, rhythmPatterns } from '../dist/rhythm.js'

const panel = document.getElementById('idea-c')
if (!(panel instanceof HTMLElement)) throw new Error('案 C が見つかりません。')

panel.innerHTML = `
  <h2>スタイル演奏</h2>
  <div class="catalog-row">
    <label>スタイル <select></select></label>
    <button type="button" class="melody-deep-toggle" data-play>ループ再生</button>
  </div>
  <ul class="lab-style-parts" aria-label="演奏パート">
    ${[['melody', 'メロディ'], ['backing', 'バッキング'], ['bass', 'ベース'], ['drums', 'ドラム']].map(([part, label]) => `
      <li><strong>${label}</strong><button type="button" class="melody-deep-toggle" data-part-toggle="${part}" aria-label="${label}の再生" aria-pressed="true">ON</button></li>
    `).join('')}
  </ul>
  <div class="lab-chord-sequence">
    <h3>コード進行</h3>
    <div data-sequence class="roll-chord-lane" role="group" aria-label="コードを入れる拍"></div>
    <div data-roll></div>
    <p data-chord role="status" hidden></p>
    <div class="catalog-row">
      <label>長さ <select data-length>${Array.from({length:32}, (_, index) => (index + 1) / 4).map(beats => `<option value="${beats}"${beats === 1 ? ' selected' : ''}>${beats}拍</option>`).join('')}</select></label>
      <button type="button" class="melody-deep-toggle" data-place>直前にキャプチャしたコードを入れる</button>
      <button type="button" class="melody-deep-toggle" data-remove>外す</button>
    </div>
  </div>
  <p data-status role="status"></p>
`
const select = /** @type {HTMLSelectElement} */ (panel.querySelector('select'))
const play = /** @type {HTMLButtonElement} */ (panel.querySelector('[data-play]'))
const status = /** @type {HTMLElement} */ (panel.querySelector('[data-status]'))
const chordStatus = /** @type {HTMLElement} */ (panel.querySelector('[data-chord]'))
const timeline = /** @type {HTMLElement} */ (panel.querySelector('[data-sequence]'))
const lengthSelect = /** @type {HTMLSelectElement} */ (panel.querySelector('[data-length]'))
const place = /** @type {HTMLButtonElement} */ (panel.querySelector('[data-place]'))
const remove = /** @type {HTMLButtonElement} */ (panel.querySelector('[data-remove]'))
mountStudioStyleOptions(select, () => genres[0].id)

const instrument = new Instrument()
const bass = new BassSynth(instrument)
const drums = new DrumSynth(instrument)
const defaultChord = [45, 48, 52]
const melody = new Instrument()
const backing = new Instrument()
const roll = mountPianoRoll(/** @type {HTMLElement} */ (panel.querySelector('[data-roll]')), {
  bars: 2, handleSpace: false, togglePlayback: () => play.click(), chordLane: timeline,
})
backing.polyphonic = true
backing.setVolume(.34)
const pitchNames = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B']
const storageKey = 'otto-lab-idea-c-chords'
const savedChords = readChords()
let captured = savedChords.voicings[savedChords.selected] ?? []

/** @typedef {{start:number, length:number, chord:number}} ChordSlot */
let slots = readSlots()
let cursor = 0
let advanceAfterCapture = false
/** @type {{id:number, original:ChordSlot, current:ChordSlot, limit:number} | undefined} */
let resize

function readSlots() {
  /** @type {ChordSlot[]} */
  const result = []
  try {
    const value = JSON.parse(localStorage.getItem(storageKey + '-slots') ?? 'null')
    if (!Array.isArray(value)) return result
    for (const slot of value) {
      if (Number.isInteger(slot?.start * 4) && slot.start >= 0 && Number.isInteger(slot.length * 4) &&
        slot.length >= .25 && slot.start + slot.length <= 8 &&
        Number.isInteger(slot.chord) && savedChords.voicings[slot.chord] &&
        !result.some(other => other.start < slot.start + slot.length && slot.start < other.start + other.length))
        result.push(slot)
    }
  } catch {
    return result
  }
  return result
}

/** @param {number} beat */
function slotAt(beat) {
  return slots.find(slot => slot.start <= beat && beat < slot.start + slot.length)
}

function renderSlots() {
  const focusedBeat = document.activeElement instanceof HTMLElement
    ? document.activeElement.dataset.beat : undefined
  const active = slotAt(cursor)
  const start = active?.start ?? cursor
  const available = Math.min(8, ...slots.filter(slot => slot.start > start).map(slot => slot.start)) - start
  lengthSelect.value = String(Math.min(active?.length ?? Number(lengthSelect.value), available))
  for (const option of Array.from(lengthSelect.options)) option.disabled = Number(option.value) > available
  place.disabled = !captured.length
  remove.disabled = !active
  const cells = []
  for (let beat = 0; beat < 8;) {
    const start = beat
    const slot = slotAt(start)
    const next = Math.min(8, ...slots.filter(item => item.start > start).map(item => item.start))
    const end = slot ? slot.start + slot.length : Math.min(Math.floor(start) + 1, next)
    const notes = slot && savedChords.voicings[slot.chord]
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'lab-slot lab-chord-slot'
    button.style.gridColumn = `${start * 4 + 1} / ${end * 4 + 1}`
    button.dataset.beat = String(start)
    button.dataset.kind = slot ? 'note' : 'empty'
    button.setAttribute('aria-pressed', String((active?.start ?? cursor) === start))
    const label = notes?.map(pitchLabel).join(' · ') ?? (start % 4 === 0 ? 'Am（初期コード）' : '空き')
    const position = `${Math.floor(start / 4) + 1}小節目 ${start % 4 + 1}拍目`
    button.setAttribute('aria-label', `${position} ${label}${slot ? `、${slot.length}拍` : ''}`)
    button.title = slot ? `${label} · ${slot.length}拍 · 右端をドラッグして長さ変更` : position
    button.textContent = notes ? pitchLabel(notes[0]) : start % 4 === 0 ? 'Am' : ''
    button.addEventListener('click', () => {
      cursor = start
      renderSlots()
      void armCapture()
    })
    if (slot) {
      const edge = document.createElement('span')
      edge.className = 'roll-resize'
      edge.setAttribute('aria-hidden', 'true')
      edge.addEventListener('pointerdown', event => {
        if (event.button !== 0 || resize) return
        event.preventDefault()
        event.stopPropagation()
        cancelCapture()
        showChord()
        cursor = start
        resize = {id:event.pointerId, original:slot, current:slot, limit:next}
        timeline.setPointerCapture(event.pointerId)
        renderSlots()
      })
      edge.addEventListener('click', event => event.stopPropagation())
      button.append(edge)
    }
    cells.push(button)
    beat = end
  }
  timeline.replaceChildren(...cells)
  if (focusedBeat !== undefined) {
    timeline.querySelectorAll('button').forEach(button => {
      if (button.dataset.beat === focusedBeat) button.focus()
    })
  }
}

timeline.addEventListener('pointermove', event => {
  if (!resize || event.pointerId !== resize.id) return
  const bounds = timeline.getBoundingClientRect()
  const end = Math.round((event.clientX - bounds.left) / bounds.width * 32) / 4
  const length = Math.max(.25, Math.min(resize.limit, end) - resize.original.start)
  if (length === resize.current.length) return
  const next = {...resize.current, length}
  slots = slots.map(slot => slot === resize?.current ? next : slot)
  resize.current = next
  renderSlots()
})

/** @param {PointerEvent} event */
function finishResize(event) {
  if (!resize || event.pointerId !== resize.id) return
  const {original, current} = resize
  resize = undefined
  if (event.type === 'pointerup') updateSlots()
  else {
    slots = slots.map(slot => slot === current ? original : slot)
    renderSlots()
  }
}
timeline.addEventListener('pointerup', finishResize)
timeline.addEventListener('pointercancel', finishResize)
timeline.addEventListener('lostpointercapture', finishResize)

function updateSlots() {
  renderSlots()
  try {
    localStorage.setItem(storageKey + '-slots', JSON.stringify(slots))
  } catch {
    status.textContent = 'コード進行はこのページ内で保持します。'
  }
}

/** @param {number} beat @param {number} length @param {number} chord */
function placeChordAt(beat, length, chord) {
  const active = slotAt(beat)
  const next = Math.min(8, ...slots.filter(slot => slot.start > beat).map(slot => slot.start))
  slots = slots.filter(slot => slot !== active)
  if (active && active.start < beat) slots.push({...active, length:beat - active.start})
  slots.push({start:beat, length:Math.min(length, next - beat), chord})
  updateSlots()
}

place.addEventListener('click', () => {
  if (!captured.length) return
  placeChordAt(slotAt(cursor)?.start ?? cursor, Number(lengthSelect.value), savedChords.selected)
})
function removeSelectedChord() {
  const active = slotAt(cursor)
  if (!active) return
  cancelCapture()
  showChord()
  slots = slots.filter(slot => slot !== active)
  updateSlots()
}

remove.addEventListener('click', removeSelectedChord)
function focusCapturePosition() {
  const start = slotAt(cursor)?.start ?? cursor
  timeline.querySelectorAll('button[data-beat]').forEach(button => {
    if (button instanceof HTMLButtonElement && Number(button.dataset.beat) === start) button.focus()
  })
}

timeline.addEventListener('keydown', event => {
  const distance = event.key === 'Tab' ? 2 : event.key === ',' ? 1 : 0
  if (advanceAfterCapture && distance && !event.shiftKey && !event.ctrlKey &&
    !event.metaKey && !event.altKey && !event.isComposing) {
    event.preventDefault()
    cursor = (cursor + distance) % 8
    renderSlots()
    focusCapturePosition()
    void armCapture()
    return
  }
  if (event.key !== 'Delete' && event.key !== 'Backspace') return
  if (!(event.target instanceof HTMLButtonElement)) return
  const beat = Number(event.target.dataset.beat)
  const active = slotAt(beat)
  if (!active || active.start % 4 === 0) return
  event.preventDefault()
  cursor = beat
  removeSelectedChord()
})
lengthSelect.addEventListener('change', () => {
  const active = slotAt(cursor)
  if (active) {
    slots = slots.map(slot => slot === active ? {...slot, length:Number(lengthSelect.value)} : slot)
    updateSlots()
  }
})

/** @returns {{voicings:number[][], selected:number}} */
function readChords() {
  const empty = {voicings: [], selected: -1}
  try {
    const value = JSON.parse(localStorage.getItem(storageKey) ?? 'null')
    if (!Array.isArray(value?.voicings) || !value.voicings.every(
      (/** @type {unknown} */ chord) => Array.isArray(chord) && chord.length >= 2 &&
        chord.every((note, index) => Number.isInteger(note) && note >= 0 && note <= 127 &&
          (index === 0 || chord[index - 1] < note)),
    )) return empty
    return {voicings: value.voicings, selected: Number.isInteger(value.selected) &&
      value.selected >= 0 && value.selected < value.voicings.length ? value.selected : value.voicings.length - 1}
  } catch {
    return empty
  }
}
/** @type {Set<number>} */
const candidate = new Set()
/** @type {ReturnType<typeof setTimeout> | undefined} */
let captureTimer
let armed = false
let captureBeat = 0
let captureLength = 1
let captureGeneration = 0
/** @type {ReturnType<typeof mountMidiInput> | undefined} */
let midi

function cancelCapture() {
  captureGeneration++
  advanceAfterCapture = false
  clearTimeout(captureTimer)
  captureTimer = undefined
  candidate.clear()
  armed = false
}

/** @param {number} note */
function pitchLabel(note) {
  return pitchNames[note % 12] + (Math.floor(note / 12) - 1)
}

/** @param {string} [message] */
function showChord(message = '') {
  chordStatus.textContent = message
  chordStatus.hidden = !message
}

/** @param {number} index */
function selectChord(index) {
  cancelCapture()
  savedChords.selected = index
  captured = savedChords.voicings[index]
  showChord()
  renderSlots()
  try {
    localStorage.setItem(storageKey, JSON.stringify(savedChords))
  } catch {
    showChord('コードはこのページ内で保持します。')
  }
}

/** @param {number} note */
function collect(note) {
  if (!armed || panel?.hidden) return
  candidate.add(note)
  if (captureTimer !== undefined) return
  captureTimer = setTimeout(() => {
    captureTimer = undefined
    if (candidate.size < 2) {
      candidate.clear()
      showChord('2音以上を同時に押してください')
      return
    }
    const notes = [...candidate].sort((a, b) => a - b)
    let index = savedChords.voicings.findIndex(chord =>
      chord.length === notes.length && chord.every((note, i) => note === notes[i]))
    if (index === -1) {
      index = savedChords.voicings.push(notes) - 1
    }
    const beat = captureBeat
    const existing = slotAt(beat)
    selectChord(index)
    cursor = beat
    placeChordAt(beat, existing ? existing.start + existing.length - beat : captureLength, index)
    advanceAfterCapture = true
    focusCapturePosition()
    if (!playing) void start()
  }, 120)
}

async function armCapture() {
  cancelCapture()
  armed = true
  captureBeat = cursor
  captureLength = Number(lengthSelect.value)
  const request = ++captureGeneration
  showChord(`${Math.floor(captureBeat / 4) + 1}小節目 ${captureBeat % 4 + 1}拍目にキャプチャ`)
  midi ??= mountMidiInput({
    ready: async () => { await Promise.all([instrument.ready(), backing.ready(), melody.ready()]) },
    attack: collect,
    release: () => {},
  }, null)
  const connection = await midi.connect()
  if (request !== captureGeneration) return
  if (!connection.startsWith('MIDI 接続中')) {
    cancelCapture()
    showChord(connection === 'MIDI 接続待ち' ? 'MIDI入力が見つかりません' : connection)
  }
}
let generation = 0
let playing = false
/** @type {ReturnType<typeof setInterval> | undefined} */
let timer

const parts = {melody, backing, bass, drums}
const muted = new Set()
panel.querySelectorAll('button[data-part-toggle]').forEach(button => {
  if (!(button instanceof HTMLButtonElement)) return
  const part = /** @type {keyof typeof parts} */ (button.dataset.partToggle)
  button.addEventListener('click', () => {
    if (muted.delete(part)) {
      button.textContent = 'ON'
      button.setAttribute('aria-pressed', 'true')
    } else {
      muted.add(part)
      parts[part].silence()
      button.textContent = 'OFF'
      button.setAttribute('aria-pressed', 'false')
    }
  })
})

function selectedStyle() {
  return genres.find(style => style.id === select.value) ?? genres[0]
}

/** @param {ReturnType<typeof selectedStyle>} style */
function showStyle(style) {
  const harmony = slots.length ? 'コード進行' : 'Am'
  status.textContent = `${harmony} · ${style.bpm} BPM · 2小節`
}

function stop() {
  generation++
  playing = false
  clearInterval(timer)
  bass.silence()
  drums.silence()
  backing.silence()
  melody.silence()
  roll.position(null)
  play.textContent = 'ループ再生'
}

async function start() {
  const request = ++generation
  playing = true
  play.textContent = '停止'
  try {
    await Promise.all([instrument.ready(), backing.ready(), melody.ready()])
    if (request !== generation) return
    const context = audioContext()
    let next = context.currentTime + .04
    let bar = 0
    let style = selectedStyle()
    let playhead = {time:next, quarter:60 / style.bpm, bar:0}

    function tick() {
      const now = context.currentTime
      roll.position(playhead.bar * 16 + Math.max(0, Math.min(16, (now - playhead.time) / playhead.quarter * 4)))
      if (next > now + .05) return
      if (next < now) next = now + .02
      if (bar === 0) {
        style = selectedStyle()
        showStyle(style)
      }
      const quarter = 60 / style.bpm
      bass.timbre = style.bass
      drums.timbre = style.drum
      drums.quarterSeconds = quarter
      const hits = muted.has('drums') ? [] : rhythmPatterns.find(pattern => pattern.id === style.rhythm)?.hits ?? []
      for (const hit of hits) {
        const beat = swungBassBeat(hit.pulse, style.swing)
        if (beat < 4) drums.hitAt(hit.sound, next + beat * quarter, hit.velocity, hit.duration)
      }
      const barStart = bar * 4
      const boundaries = [0, ...slots.map(slot => slot.start - barStart)
        .filter(beat => beat > 0 && beat < 4).sort((a, b) => a - b), 4]
      let harmony = savedChords.voicings[slotAt(barStart)?.chord ?? -1] ?? defaultChord
      const bassNotes = muted.has('bass') ? [] : planBassPattern(style.bassPattern, bar, 4, 'normal', boundaries.slice(1, -1), false)
      for (let index = 0; index < boundaries.length - 1; index++) {
        const from = boundaries[index]
        const to = boundaries[index + 1]
        const slot = slotAt(barStart + from)
        if (slot) harmony = savedChords.voicings[slot.chord]
        const bassChord = harmony
        const bassRoot = 36 + bassChord[0] % 12
        for (const note of bassNotes) {
          const beat = swungBassBeat(note.pulse, style.swing)
          if (beat < from || beat >= to) continue
          const pitch = bassRoot + note.midi + bassToneOffset(1, [note.tone], bassChord)
          bass.playAt(pitch, next + beat * quarter, Math.min(note.duration, to - beat) * quarter, note.velocity)
        }
        if (!muted.has('backing') && harmony.length) {
          backing.setTimbre(style.chord)
          for (const event of backingEvents(harmony, style.backing, harmony[0], bar)) {
            const beat = swungBassBeat(event.beat * 2, style.swing)
            if (beat < from || beat >= to) continue
            backing.playAt(event.notes, next + beat * quarter,
              Math.min(event.duration, to - beat) * quarter, event.level)
          }
        }
      }
      const notes = muted.has('melody') ? [] : roll.notes()
      melody.setTimbre(style.melody)
      for (const note of notes) {
        const beat = note.start / 4 - barStart
        if (beat >= 0 && beat < 4) melody.playAt([note.pitch], next + beat * quarter, note.length * quarter / 4 * .92)
      }
      playhead = {time:next, quarter, bar}
      next += 4 * quarter
      bar = (bar + 1) % 2
    }

    tick()
    timer = setInterval(tick, 20)
  } catch {
    if (request !== generation) return
    stop()
    status.textContent = '音を再生できませんでした。'
  }
}

select.addEventListener('change', () => {
  if (playing) status.textContent = '次のループから切り替えます。'
  else showStyle(selectedStyle())
})
play.addEventListener('click', () => {
  if (playing) {
    stop()
    showStyle(selectedStyle())
  } else void start()
})
new MutationObserver(() => {
  if (!panel.hidden) return
  if (armed) {
    cancelCapture()
    showChord()
  }
  if (playing) {
    stop()
    showStyle(selectedStyle())
  }
}).observe(panel, {attributeFilter: ['hidden']})
window.addEventListener('pagehide', () => {
  cancelCapture()
  stop()
})
showStyle(selectedStyle())
showChord()
renderSlots()
