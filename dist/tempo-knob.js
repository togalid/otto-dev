/** Open a native numeric keyboard on a phone without changing the knob until confirmed.
 * @param {HTMLInputElement} source */
function openTempoEntry(source) {
  if (!source.isConnected || source.disabled || document.querySelector('.tempo-entry-dialog[open]')) return
  const dialog = document.createElement('dialog')
  dialog.className = 'tempo-entry-dialog'
  dialog.setAttribute('aria-labelledby', 'tempo-entry-title')
  const form = document.createElement('form')
  const heading = document.createElement('h2')
  heading.id = 'tempo-entry-title'
  heading.textContent = 'テンポ'
  const label = document.createElement('label')
  label.textContent = 'BPM'
  const field = document.createElement('input')
  field.type = 'number'
  field.inputMode = Number(source.step) < 1 ? 'decimal' : 'numeric'
  field.min = source.min
  field.max = source.max
  field.step = source.step || '1'
  field.value = source.value
  field.required = true
  field.setAttribute('aria-describedby', 'tempo-entry-range')
  const range = document.createElement('p')
  range.id = 'tempo-entry-range'
  range.textContent = `${source.min}〜${source.max} BPM`
  const actions = document.createElement('div')
  actions.className = 'tempo-entry-actions'
  const cancel = document.createElement('button')
  cancel.type = 'button'
  cancel.textContent = 'キャンセル'
  cancel.addEventListener('click', () => dialog.close())
  const confirm = document.createElement('button')
  confirm.type = 'submit'
  confirm.textContent = '決定'
  actions.append(cancel, confirm)
  label.append(field)
  form.append(heading, label, range, actions)
  dialog.append(form)
  dialog.addEventListener('keydown', event => event.stopPropagation())
  form.addEventListener('submit', event => {
    event.preventDefault()
    if (!source.isConnected || source.disabled) { dialog.close(); return }
    if (!field.reportValidity()) return
    source.value = field.value
    source.dispatchEvent(new Event('input', {bubbles:true}))
    dialog.close()
  })
  const observer = new MutationObserver(() => {
    if (!source.isConnected || source.disabled) dialog.close()
  })
  observer.observe(document.body, {childList:true, subtree:true, attributes:true, attributeFilter:['disabled']})
  dialog.addEventListener('close', () => {
    observer.disconnect()
    dialog.remove()
    if (source.isConnected && !source.disabled) source.focus({preventScroll:true})
  }, {once:true})
  document.body.append(dialog)
  dialog.showModal()
  field.focus({preventScroll:true})
  field.select()
}

const numericTempoKnobs = new WeakSet()
/** @param {unknown} element */
export function bindTempoNumericEntry(element) {
  if (!(element instanceof window.HTMLInputElement) || numericTempoKnobs.has(element)) return
  numericTempoKnobs.add(element)
  element.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'touch' || !window.matchMedia('(max-width: 700px)').matches || element.disabled) return
    event.preventDefault()
    event.stopImmediatePropagation()
    openTempoEntry(element)
  }, {capture:true})
}

const tempoKnobs = new WeakSet()
/** @param {unknown} element */
export function bindTempoKnob(element) {
  if (!(element instanceof HTMLInputElement) || tempoKnobs.has(element)) return
  tempoKnobs.add(element)
  bindTempoNumericEntry(element)
  bindKnobDrag(element, .6, true)
}

/** @param {HTMLInputElement} input @param {number} sensitivity @param {boolean} [integer] */
export function bindKnobDrag(input, sensitivity, integer = false) {
  const knob = input.parentElement
  if (!knob) return
  // Drag relative to the starting value so touching the knob never jumps it.
  input.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return
    event.preventDefault()
    input.focus({ preventScroll: true })
    const startX = event.clientX
    const startY = event.clientY
    const startValue = Number(input.value)
    knob.setPointerCapture(event.pointerId)
    /** @param {PointerEvent} move */
    const onMove = move => {
      if (move.pointerId !== event.pointerId) return
      const change = (move.clientX - startX) - (move.clientY - startY)
      const previous = input.value
      input.value = String(integer ? Math.round(startValue + change * sensitivity) : startValue + change * sensitivity)
      if (input.value !== previous) {
        input.dispatchEvent(new Event('input', { bubbles: true }))
      }
    }
    /** @param {PointerEvent} end */
    const onEnd = end => {
      if (end.pointerId !== event.pointerId) return
      knob.removeEventListener('pointermove', onMove)
      knob.removeEventListener('pointerup', onEnd)
      knob.removeEventListener('pointercancel', onEnd)
      knob.removeEventListener('lostpointercapture', onEnd)
    }
    knob.addEventListener('pointermove', onMove)
    knob.addEventListener('pointerup', onEnd)
    knob.addEventListener('pointercancel', onEnd)
    knob.addEventListener('lostpointercapture', onEnd)
  })
}
