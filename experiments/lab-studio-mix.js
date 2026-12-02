import {labDrumBaseVolume} from './lab-bass-tone.js'

/** @typedef {{enabled:boolean, muted:boolean, solo:boolean, volume:number, voice:string, technique:string}} LabStudioRack */

/**
 * Read the same front-panel controls that the player sees, including settings
 * on powered-down racks. Keys remain stable when the user reorders the rack.
 * @param {HTMLElement} panel
 * @param {string|null} soloPart
 * @param {string} style
 * @returns {{racks:Record<string,LabStudioRack>, hasEffects:boolean, hasSynthEdits:boolean, drumBaseVolume:number}}
 */
export function captureLabStudioMix(panel, soloPart, style) {
  /** @type {Record<string,LabStudioRack>} */
  const racks = {}
  let hasEffects = false
  let hasSynthEdits = false
  for (const row of Array.from(panel.querySelectorAll('.rack-unit[data-mix-part]'))) {
    if (!(row instanceof HTMLElement) || !row.dataset.mixPart) continue
    const part = row.dataset.mixPart
    const volume = row.querySelector('.rack-level input[type="range"]')
    const patch = row.querySelector('.rack-patch select')
    const technique = row.querySelector('.rack-technique select')
    if (!(volume instanceof HTMLInputElement) || !(technique instanceof HTMLSelectElement)) {
      throw new Error('ラック設定を読み取れませんでした。')
    }
    const rack = {
      enabled:row.dataset.enabled === 'true',
      muted:row.hasAttribute('data-muted'),
      solo:part === soloPart,
      volume:volume.valueAsNumber / 100,
      voice:patch instanceof HTMLSelectElement ? patch.value : '',
      technique:technique.value,
    }
    racks[part] = rack
    if (rack.enabled && !rack.muted && rack.volume > 0 && (!soloPart || rack.solo)) {
      hasEffects ||= row.querySelector('[data-effect]:checked') !== null
      const ranges = row.querySelectorAll('[data-synth-tone]:not([hidden]) input[type="range"]')
      hasSynthEdits ||= Array.from(ranges).some(input => input instanceof HTMLInputElement && input.value !== input.defaultValue)
    }
  }
  const drumBaseVolume = labDrumBaseVolume(style, racks.drums.voice)
  return {racks, hasEffects, hasSynthEdits, drumBaseVolume}
}
