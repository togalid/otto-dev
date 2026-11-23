import { Instrument, audioContext } from './audio.js'

const names = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B']

/** @param {number} pitch */
function name(pitch) {
  return names[pitch % 12] + (Math.floor(pitch / 12) - 1)
}

/** @param {number} value @param {number} min @param {number} max */
function clamp(value, min, max) {
  return Math.max(min, Math.min(value, max))
}

/** @typedef {{start:number, pitch:number, length:number, index?:number}} RollNote */

/** @param {HTMLElement} host
 * @param {{bars?:number, togglePlayback?:()=>void, handleSpace?:boolean, chordLane?:HTMLElement, minPitch?:number, maxPitch?:number, undo?:(redo:boolean)=>void, pitchAnchor?:(index:number)=>number|undefined, editShortcut?:(index:number,key:'z'|'x')=>void, edit?:(index:number|undefined, note:RollNote|null)=>void}} [options] */
export function mountPianoRoll(host, options = {}) {
  let bars = options.bars ?? 4
  let steps = bars * 16
  let firstVisibleBar = 0
  const highest = options.maxPitch ?? 84
  const lowest = options.minPitch ?? 60
  const pitches = Array.from({length: highest - lowest + 1}, (_, row) => highest - row)
  const external = !!options.togglePlayback
  host.innerHTML = `
    <div class="catalog-row roll-tools">
      ${external ? '' : '<button type="button" class="melody-deep-toggle" data-play>ループ再生</button><label>テンポ <input type="number" min="40" max="240" value="100"> BPM</label>'}
      <button type="button" class="melody-deep-toggle" data-remove disabled>選択した音を削除</button>
    </div>
    <p class="roll-help">空きにクリックで入力。音をドラッグして移動、右端をドラッグして長さを変更。</p>
    <div class="roll-scroll">
      <div class="roll-layout" style="--roll-bars:${bars}">
        <div class="roll-ruler" aria-label="小節">${Array.from({length:bars}, (_, index) => index + 1).map(bar => `<span>${bar}</span>`).join('')}</div>
        <div class="roll-keys" aria-label="試聴鍵盤">${pitches.map(pitch => `<button type="button" data-pitch="${pitch}" class="${name(pitch).includes('♯') ? 'roll-black' : ''}">${name(pitch)}</button>`).join('')}</div>
        <div class="roll-grid" tabindex="0" role="group" aria-label="ピアノロール。矢印キーで位置を移動、Enterで入力、Deleteで削除">
          ${pitches.map(pitch => `<div class="roll-row ${name(pitch).includes('♯') ? 'roll-black' : ''}"></div>`).join('')}
          <div class="roll-notes"></div>
          <div class="roll-cursor"></div>
          <div class="roll-playhead" hidden></div>
        </div>
      </div>
    </div>
    <p class="roll-status" role="status"></p>
  `
  if (options.chordLane) host.querySelector('.roll-ruler')?.append(options.chordLane)
  const grid = /** @type {HTMLElement} */ (host.querySelector('.roll-grid'))
  const layer = /** @type {HTMLElement} */ (host.querySelector('.roll-notes'))
  const cursor = /** @type {HTMLElement} */ (host.querySelector('.roll-cursor'))
  const playhead = /** @type {HTMLElement} */ (host.querySelector('.roll-playhead'))
  const status = /** @type {HTMLElement} */ (host.querySelector('.roll-status'))
  const play = /** @type {HTMLButtonElement} */ (host.querySelector('[data-play]'))
  const remove = /** @type {HTMLButtonElement} */ (host.querySelector('[data-remove]'))
  const tempo = /** @type {HTMLInputElement} */ (host.querySelector('input'))
  const instrument = new Instrument()
  const preview = new Instrument()
  instrument.polyphonic = true

  /** @typedef {RollNote} Note */
  /** @type {Note[]} */
  let notes = external ? [] : [{start: 0, pitch: 67, length: 4}, {start: 4, pitch: 69, length: 6}, {start: 12, pitch: 72, length: 4}]
  /** @type {Note | undefined} */
  let selected
  let position = {start: 0, pitch: 67}
  /** @type {{id:number, note:Note, original:Note, anchor:typeof position, pitchAnchor:number, pitchMoved:boolean, mode:'add'|'move'|'resize'} | undefined} */
  let drag
  let playing = false
  let generation = 0
  /** @type {ReturnType<typeof setInterval> | undefined} */
  let timer

  /** @param {HTMLElement} node @param {Note} note */
  function place(node, note) {
    node.style.left = `${100 * note.start / steps}%`
    node.style.width = `${100 * Math.min(note.length, steps - note.start) / steps}%`
    node.style.top = `calc(var(--roll-row) * ${highest - note.pitch})`
  }

  function render() {
    layer.replaceChildren(...notes.map((note, index) => {
      const node = document.createElement('div')
      node.className = 'roll-note'
      node.dataset.note = String(index)
      node.dataset.selected = String(note === selected)
      node.textContent = name(note.pitch)
      node.title = `${name(note.pitch)} · ${note.length / 4}拍`
      const edge = document.createElement('span')
      edge.className = 'roll-resize'
      node.append(edge)
      place(node, note)
      return node
    }))
    place(cursor, {...position, length: 1})
    remove.disabled = !selected
    status.textContent = selected
      ? `${name(selected.pitch)} · ${firstVisibleBar + Math.floor(selected.start / 16) + 1}小節目 · ${selected.length / 4}拍`
      : `${firstVisibleBar + Math.floor(position.start / 16) + 1}小節目 · ${1 + position.start % 16 / 4}拍目 · ${name(position.pitch)}`
  }

  /** @param {PointerEvent} event */
  function locate(event) {
    const rect = grid.getBoundingClientRect()
    return {
      start: clamp(Math.floor((event.clientX - rect.left) * steps / rect.width), 0, steps - 1),
      pitch: clamp(highest - Math.floor((event.clientY - rect.top) * pitches.length / rect.height), lowest, highest),
    }
  }

  /** @param {number} pitch */
  function audition(pitch) {
    const request = generation
    void preview.ready().then(() => {
      if (request === generation && !host.closest('[hidden]'))
        preview.playAt([pitch], audioContext().currentTime + .01, .2)
    }).catch(() => { status.textContent = '音を試聴できませんでした。' })
  }

  /** @param {typeof position} point */
  function noteAt(point) {
    return notes.find(note => note.pitch === point.pitch && point.start >= note.start && point.start < note.start + note.length)
  }

  grid.addEventListener('pointerdown', event => {
    if (event.button !== 0 || drag) return
    const anchor = locate(event)
    const target = event.target instanceof Element ? event.target : null
    const node = target?.closest('.roll-note')
    const existing = node instanceof HTMLElement ? notes[Number(node.dataset.note)] : noteAt(anchor)
    const note = existing ?? {...anchor, length: 1}
    if (!existing) notes.push(note)
    selected = note
    position = {start: note.start, pitch: note.pitch}
    drag = {id: event.pointerId, note, original: {...note}, anchor,
      pitchAnchor:note.index === undefined ? note.pitch : options.pitchAnchor?.(note.index) ?? note.pitch,
      pitchMoved:false,
      mode: !existing ? 'add' : target?.classList.contains('roll-resize') ? 'resize' : 'move'}
    grid.focus({preventScroll: true})
    grid.setPointerCapture(event.pointerId)
    render()
  })

  grid.addEventListener('pointermove', event => {
    if (!drag || drag.id !== event.pointerId) return
    const point = locate(event)
    const {note, original, anchor, mode} = drag
    const shift = point.start - anchor.start
    if (mode === 'add') {
      note.start = Math.min(anchor.start, point.start)
      note.length = Math.abs(shift) + 1
    } else if (mode === 'resize') {
      note.length = clamp(original.length + shift, 1, steps - note.start)
    } else {
      note.start = clamp(original.start + shift, 0, steps - note.length)
      const pitchShift = point.pitch - anchor.pitch
      if (pitchShift || drag.pitchMoved) {
        drag.pitchMoved = true
        note.pitch = clamp(drag.pitchAnchor + pitchShift, lowest, highest)
      }
    }
    position = {start: note.start, pitch: note.pitch}
    render()
  })

  /** @param {PointerEvent} event */
  function finishDrag(event) {
    if (!drag || drag.id !== event.pointerId) return
    const {note, original, mode} = drag
    const overlaps = notes.some(other => other !== note && other.pitch === note.pitch &&
      other.start < note.start + note.length && note.start < other.start + other.length)
    drag = undefined
    if (event.type !== 'pointerup' || overlaps) {
      if (mode === 'add') {
        notes = notes.filter(other => other !== note)
        selected = undefined
      } else Object.assign(note, original)
      position = {start: original.start, pitch: original.pitch}
      render()
      return
    }
    if (mode === 'add' || note.start !== original.start || note.pitch !== original.pitch || note.length !== original.length)
      options.edit?.(note.index, note)
    audition(note.pitch)
  }
  grid.addEventListener('pointerup', finishDrag)
  grid.addEventListener('pointercancel', finishDrag)
  grid.addEventListener('lostpointercapture', finishDrag)

  function deleteNote() {
    if (!selected) return
    options.edit?.(selected.index, null)
    notes = notes.filter(note => note !== selected)
    selected = undefined
    render()
  }
  remove.addEventListener('click', () => {
    deleteNote()
    grid.focus({preventScroll: true})
  })

  grid.addEventListener('keydown', event => {
    if (drag) return
    if (options.undo && event.metaKey && !event.ctrlKey && !event.altKey &&
        !event.isComposing && ['KeyZ', 'KeyY'].includes(event.code)) {
      event.preventDefault()
      if (!event.repeat) options.undo(event.shiftKey || event.code === 'KeyY')
      return
    }
    const key = event.key.toLowerCase()
    if (options.editShortcut && selected?.index !== undefined && (key === 'z' || key === 'x') &&
        !event.metaKey && !event.ctrlKey && !event.altKey && !event.shiftKey && !event.isComposing) {
      event.preventDefault()
      if (!event.repeat) options.editShortcut(selected.index, key)
      return
    }
    switch (event.key) {
      case 'ArrowLeft': position.start = clamp(position.start - 1, 0, steps - 1); break
      case 'ArrowRight': position.start = clamp(position.start + 1, 0, steps - 1); break
      case 'ArrowUp': position.pitch = clamp(position.pitch + 1, lowest, highest); break
      case 'ArrowDown': position.pitch = clamp(position.pitch - 1, lowest, highest); break
      case 'Enter':
        selected = noteAt(position)
        if (!selected) {
          selected = {...position, length: 1}
          notes.push(selected)
          options.edit?.(undefined, selected)
        }
        audition(selected.pitch)
        event.preventDefault()
        render()
        return
      case 'Delete':
      case 'Backspace': deleteNote(); event.preventDefault(); return
      case ' ':
        if (options.handleSpace === false) return
        if (!event.repeat) {
          if (options.togglePlayback) options.togglePlayback()
          else play.click()
        }
        event.preventDefault()
        return
      default: return
    }
    event.preventDefault()
    selected = noteAt(position)
    render()
  })

  host.querySelectorAll('button[data-pitch]').forEach(button => button.addEventListener('click', () => {
    audition(Number(button.getAttribute('data-pitch')))
  }))

  function stop() {
    generation++
    playing = false
    clearInterval(timer)
    instrument.silence()
    preview.silence()
    playhead.hidden = true
    if (play) play.textContent = 'ループ再生'
  }

  async function start() {
    const request = ++generation
    playing = true
    play.textContent = '停止'
    try {
      await instrument.ready()
      if (request !== generation) return
      const context = audioContext()
      let next = context.currentTime + .05
      let origin = next
      let step = .15
      function tick() {
        const now = context.currentTime
        if (next <= now + .05) {
          origin = Math.max(next, now)
          const bpm = tempo.validity.valid && tempo.valueAsNumber ? tempo.valueAsNumber : 100
          step = 15 / bpm
          for (const note of notes) {
            instrument.playAt([note.pitch], origin + step * note.start, step * note.length * .92)
          }
          next = origin + step * steps
        }
        playhead.style.left = `${clamp((now - origin) / (step * steps), 0, 1) * 100}%`
      }
      playhead.hidden = false
      tick()
      timer = setInterval(tick, 16)
    } catch {
      if (request !== generation) return
      stop()
      status.textContent = '音を再生できませんでした。'
    }
  }

  play?.addEventListener('click', () => playing ? stop() : void start())
  const page = host.closest('[data-catalog-page], .lab-workspace') ?? host
  new MutationObserver(() => {
    if (page.hasAttribute('hidden')) stop()
  }).observe(page, {attributeFilter: ['hidden']})
  window.addEventListener('pagehide', stop)
  render()
  return {
    notes: () => notes,
    focus() { grid.focus({preventScroll:true}) },
    centerPitch() {
      const scroll = host.querySelector('.roll-scroll')
      if (scroll) scroll.scrollTop = (highest - position.pitch) * 22 - scroll.clientHeight / 2
    },
    /** @param {number} firstBar @param {number} barCount @param {RollNote[]} nextNotes @param {number} [selectedIndex] */
    setScore(firstBar, barCount, nextNotes, selectedIndex) {
      if (drag) {
        const id = drag.id
        drag = undefined
        if (grid.hasPointerCapture(id)) grid.releasePointerCapture(id)
      }
      firstVisibleBar = firstBar
      bars = barCount
      steps = bars * 16
      host.querySelector('.roll-layout')?.setAttribute('style', `--roll-bars:${bars}`)
      const ruler = host.querySelector('.roll-ruler')
      if (ruler) ruler.innerHTML = Array.from({length:bars}, (_, index) => `<span>${firstBar + index + 1}</span>`).join('')
      notes = nextNotes
      position.start = clamp(position.start, 0, steps - 1)
      selected = selectedIndex === undefined ? noteAt(position) : notes.find(note => note.index === selectedIndex)
      if (selected) position = {start:selected.start, pitch:selected.pitch}
      render()
    },
    /** @param {number | null} step */
    position(step) {
      playhead.hidden = step === null
      if (step !== null) playhead.style.left = `${clamp(step / steps, 0, 1) * 100}%`
    },
  }
}
