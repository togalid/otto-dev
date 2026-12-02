import {melodyTimbreFor} from './timbres.js'

const backingFallbacks = new Map([['salamander','piano'], ['akwf','pulse-stack']])
const bassFallbacks = new Map([['big-little','electric'], ['akwf-sub','synth']])
const drumFallbacks = new Map([
  ['black-pearl','acoustic'], ['red-zeppelin','acoustic'], ['virtuosity','acoustic'], ['house-core','electronic'],
])

/** @param {string} id @param {boolean} guitar */
export function studioBackingTimbre(id, guitar) {
  return guitar ? 'pluck' : backingFallbacks.get(id) ?? id
}

/** @param {string} id */
export function studioBassTimbre(id) {
  return bassFallbacks.get(id) ?? id
}

/** @param {string} id */
export function studioDrumTimbre(id) {
  return drumFallbacks.get(id) ?? id
}

/** The research picker retains the rounded lead default for its sample-only
 * presets. Handoff uses the synthetic stand-ins for the selected source.
 * @param {string} id @param {'research-preset'|'lab-handoff'} use
 * @param {boolean} [guitar] */
export function studioLeadTimbre(id, use, guitar = id === 'black') {
  if (use === 'research-preset' && (id === 'salamander' || guitar)) return 'lead-round'
  return melodyTimbreFor(guitar ? 'pluck' : id === 'salamander' ? 'piano' : id)
}
