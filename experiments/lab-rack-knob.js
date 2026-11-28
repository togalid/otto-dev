import {bindKnobDrag} from '../dist/tempo-knob.js'

// Use the Studio knob's native range, relative drag, keyboard support and dial face.
/** @param {HTMLInputElement} input */
export function mountRackKnob(input) {
  const dial = document.createElement('span')
  dial.className = 'volume-knob'
  const pointer = document.createElement('span')
  pointer.setAttribute('aria-hidden', 'true')
  input.before(dial)
  dial.append(input,pointer)
  const label = dial.closest('label')
  /** @type {HTMLOutputElement | undefined} */
  let amount
  if (label && input.hasAttribute('data-effect-mix')) {
    amount = document.createElement('output')
    amount.setAttribute('aria-hidden','true')
    label.append(amount)
  }
  const min = Number(input.min)
  const span = Number(input.max) - min
  bindKnobDrag(input, span / 270)
  function render() {
    dial.style.setProperty('--angle', (270 * (input.valueAsNumber - min) / span - 135) + 'deg')
    if (amount) {
      amount.value = input.value + '%'
      input.setAttribute('aria-valuetext', amount.value)
    }
  }
  input.addEventListener('input', render)
  input.addEventListener('tone-render', render)
  render()
  return render
}
