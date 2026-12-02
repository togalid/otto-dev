import { createApp, h } from './vendor/vue.runtime.esm-browser.prod.js'
import { styleOrnaments } from './style-ornaments.js'
import { ornamentParts, ornamentPatterns } from './ornaments.js'
import { studioResearchPatterns } from './studio-research-styles.js'

const researchOrnaments = ornamentParts.map(part => ({
  id:part.id, timbre:part.timbres[0].id, pattern:'off', volume:.2,
}))

/** Mount the ornament parts after the basic parts. @param {{id:string,pattern:string,voice:{setTimbre:(id:string)=>void,silence:()=>void}}[]} tracks
 * @param {ReturnType<import('./part-settings.js').createPartSettings>} partSettings */
export function mountOrnaments(tracks, partSettings) {
  const grid = /** @type {HTMLElement} */ (document.querySelector('#track-grid'))
  grid.dataset.ornamentBank = 'all'
  const icons = ['✦', '♪', '≋', '◌']
  ornamentParts.forEach((part, index) => {
    const row = document.createElement('div')
    row.className = 'ornament-controls'
    row.setAttribute('role', 'group'); row.setAttribute('aria-label', `${part.label}パート`)
    const mixLabel = part.label + 'のミックス'
    /** @param {string} kind @param {string} label @param {readonly {id:string,label:string}[]} options */
    const selector = (kind, label, options) => h('label', { class: 'select-control' }, [
      h('span', { class: 'sr-only' }, part.label + 'の' + label),
      h('select', { id: part.id + '-' + kind }, options.map(option => h('option', { value: option.id }, option.label))),
    ])
    createApp({
      render: () => [
        h('button', { type: 'button', class: 'part-heading track-select ornament-select',
          'data-track': part.id, 'aria-pressed': 'false', 'aria-label': mixLabel + 'を表示' }, [
          h('span', { class: 'ornament-icon', 'aria-hidden': 'true' }, icons[index]),
          h('span', { class: 'track-name' }, part.label),
        ]),
        selector('timbre', '音色', part.timbres),
        selector('pattern', 'パターン', ornamentPatterns.filter(pattern => pattern.part === part.id)),
        h('div', { class: 'part-mix', role: 'group', 'aria-label': mixLabel }, [
          ...[['mute', 'ミュート', 'M'], ['solo', 'ソロ', 'S']].map(([id, label, glyph]) =>
            h('button', { type: 'button', class: 'mix-button', id: part.id + '-' + id,
              'aria-label': part.label + 'を' + label, 'aria-pressed': 'false' }, glyph)),
          h('label', { class: 'volume-knob', title: part.label + 'の音量' }, [
            h('input', { id: part.id + '-volume', type: 'range', min: 0, max: 100, value: 24, 'aria-label': part.label + 'の音量' }),
            h('span', { 'aria-hidden': 'true' }),
          ]),
        ]),
      ],
    }).mount(row)
    grid.append(row)
    const track = tracks[index]
    const timbre = /** @type {HTMLSelectElement} */ (row.querySelector(`#${part.id}-timbre`))
    const pattern = /** @type {HTMLSelectElement} */ (row.querySelector(`#${part.id}-pattern`))
    partSettings.bind(timbre, () => track.voice.setTimbre(timbre.value))
    pattern.value = track.pattern
    partSettings.bind(pattern, () => { track.pattern = pattern.value; track.voice.silence() })
  })
  /** @param {string} styleId */
  return function setStyle(styleId) {
    const settings = styleOrnaments[styleId] ?? (Object.hasOwn(studioResearchPatterns, styleId) ? researchOrnaments : undefined)
    if (!settings) throw new RangeError('Unknown arrangement style')
    for (const setting of settings) {
      const track = tracks.find(track => track.id === setting.id)
      if (!track) continue
      const timbre = /** @type {HTMLSelectElement} */ (document.querySelector(`#${setting.id}-timbre`))
      partSettings.apply(timbre, setting.timbre)
      const pattern = /** @type {HTMLSelectElement} */ (document.querySelector(`#${setting.id}-pattern`))
      partSettings.apply(pattern, setting.pattern)
      const volume = /** @type {HTMLInputElement} */ (document.querySelector(`#${setting.id}-volume`))
      volume.value = String(Math.round(setting.volume * 100))
      volume.dispatchEvent(new Event('input', {bubbles:true}))
    }
  }
}
