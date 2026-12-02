import {midiKey} from '../dist/keyboard.js'

/** @param {number} index */
function ordinal(index) {
  return index < 20 ? String.fromCodePoint(0x2460 + index) : `${index + 1}.`
}

/**
 * @param {HTMLElement} panel
 * @param {HTMLElement} keyboard
 * @param {{
 *   mode:HTMLSelectElement, enabled:HTMLInputElement,
 *   onChange:()=>void, onModeChange:()=>void, resetArrangement:()=>void,
 *   resetCursor:()=>void, onStart:()=>void, loadSample:()=>void,
 *   audition:(midi:number)=>Promise<void>
 * }} settings
 */
export function mountLabRecording(panel, keyboard, settings) {
  const {mode, enabled, onChange, onModeChange, resetArrangement, resetCursor, onStart, loadSample, audition} = settings
  const record = /** @type {HTMLButtonElement} */ (panel.querySelector('[data-melody-rec]'))
  const undoNote = /** @type {HTMLButtonElement} */ (panel.querySelector('[data-melody-undo]'))
  const clearNotes = /** @type {HTMLButtonElement} */ (panel.querySelector('[data-melody-clear]'))
  const order = /** @type {HTMLElement} */ (panel.querySelector('[data-melody-order]'))
  /** @type {Map<number, HTMLElement>} */
  const keyOrders = new Map()
  /** @type {number[]} */
  let notes = []
  /** @type {number[] | null} */
  let draft = null

  function refresh() {
    const visible = draft ?? notes
    record.setAttribute('aria-pressed', String(draft !== null))
    record.textContent = draft === null ? 'Rec' : '録音を確定'
    record.setAttribute('aria-label', draft === null ? 'メロディの音順を録音' : 'メロディの録音を確定')
    clearNotes.disabled = !visible.length && !notes.length
    undoNote.disabled = !visible.length
    onChange()
    order.textContent = visible.length
      ? visible.map((midi, index) => `${ordinal(index)} ${midiKey(midi).label}`).join('  ')
      : '鍵盤を押して音順を入力'
    for (const [midi, marker] of keyOrders) {
      marker.textContent = visible.flatMap((note, index) => note === midi ? [ordinal(index)] : []).join(' ')
    }
  }

  function enablePart() {
    if (enabled.checked) return
    enabled.checked = true
    enabled.dispatchEvent(new Event('input', {bubbles:true}))
  }

  function finish() {
    if (draft === null) return
    const take = draft
    draft = null
    if (!take.length) {
      refresh()
      return
    }
    notes = take
    resetArrangement()
    mode.value = 'recorded'
    enablePart()
    onModeChange()
    loadSample()
  }

  record.addEventListener('click', () => {
    if (draft !== null) {
      finish()
      return
    }
    draft = []
    onStart()
    refresh()
  })
  undoNote.addEventListener('click', () => {
    const visible = draft ?? notes
    visible.pop()
    if (draft === null) {
      resetCursor()
      if (!visible.length) {
        resetArrangement()
        mode.value = 'otto'
        onModeChange()
      }
    }
    refresh()
  })
  clearNotes.addEventListener('click', () => {
    notes = []
    if (draft !== null) draft = []
    resetArrangement()
    resetCursor()
    refresh()
  })
  mode.addEventListener('change', () => {
    if (mode.value === 'recorded' && draft?.length) finish()
    else onModeChange()
  })

  let whiteKey = 0
  for (let midi = 60; midi <= 72; midi++) {
    const key = midiKey(midi)
    const button = document.createElement('button')
    button.type = 'button'
    button.className = key.black ? 'lab-mini-black' : 'lab-mini-white'
    if (key.black) button.style.setProperty('--key-edge', `${whiteKey * 12.5}%`)
    else whiteKey++
    button.setAttribute('aria-label', key.label)
    const marker = document.createElement('span')
    marker.className = 'lab-mini-order'
    marker.setAttribute('aria-hidden', 'true')
    const name = document.createElement('span')
    name.textContent = key.label
    button.append(marker, name)
    keyOrders.set(midi, marker)
    button.addEventListener('click', () => {
      if (draft) {
        draft.push(midi)
        refresh()
      } else if (mode.value === 'otto' || mode.value === 'recorded') {
        notes.push(midi)
        enablePart()
        if (mode.value === 'otto') {
          mode.value = 'recorded'
          onModeChange()
          loadSample()
        } else {
          refresh()
        }
      }
      void audition(midi)
    })
    keyboard.append(button)
  }

  return {get notes() { return notes }, get draft() { return draft }, refresh, finish}
}
