import { createApp, h, ref } from '../dist/vendor/vue.runtime.esm-browser.prod.js'
import { rhythmPalette, rhythmPaletteButton, rhythmPaletteChoice, rhythmScaleChoices, tupletButtonNotation, isOmittedMelodyPattern } from '../dist/studio-rhythm.js'

/** @param {Element} host @param {(durations: number[], label:string) => void} insert
 * @param {{name:string, selected:(durations:number[])=>boolean, tie?:(durations:number[], label:string)=>void, armed?:(durations:number[])=>boolean, dragAttributes?:(durations:number[], label:string)=>Record<string,unknown>}} [selection] */
export function mountRhythmPalette(host, insert, selection) {
  const scale = ref(2)
  const tuplets = ref(false)
  const remaining = ref(4)
  const {paletteIndices, pairs} = rhythmPalette
  const indices = paletteIndices.flatMap(index => {
    const partner = pairs.get(index)
    return partner === undefined ? [index] : [index, partner]
  })
  /** @param {number[]} durations @param {string} label @param {ReturnType<typeof h>} button */
  function withTie(durations, label, button) {
    if (!selection?.tie || durations[durations.length - 1] <= 0 ||
        durations.reduce((sum, duration) => sum + Math.abs(duration), 0) >= 4 - 1e-9) return button
    return h('span', {class:'lab-rhythm-tie-cell'}, [
      button,
      h('button', {
        type:'button', class:'lab-rhythm-tie-handle', 'aria-label':`${label || '音価'}からタイを待ち受け`,
        'aria-pressed':selection.armed?.(durations), onClick:() => selection.tie?.(durations, label),
      }, '−'),
    ])
  }
  createApp({
    render: () => h('div', {class:'arrange-rhythm-columns experiment-rhythm-palette'}, [
      h('div', {class:'arrange-rhythm-toolbar'}, [
        h('div', {class:'segmented-control arrange-rhythm-scale', role:'radiogroup', 'aria-label':'リズムの長さ'},
          rhythmScaleChoices.map(([value, label]) => h('label', [
            h('input', {type:'radio', name:selection?.name ?? 'experiment-rhythm-scale', checked:scale.value === value, onChange:() => { scale.value = value }}),
            h('span', label),
          ]))),
        h('button', {type:'button', class:'melody-deep-toggle', 'aria-pressed':tuplets.value,
          onClick:() => { tuplets.value = !tuplets.value }}, '連符'),
      ]),
      h('div', {class:'arrange-rhythm-list', role:'group', 'aria-label':'音価パレット'}, tuplets.value
        ? [[3,-1],[3,0],[3,1],[3,2],[5,-1],[6,-1],[7,-1],[9,-1],[11,-1]].map(([count, rest]) => {
          const durations = Array.from({length:count}, (_, index) => (index === rest ? -1 : 1) * scale.value / count)
          const label = `${count}連符${rest < 0 ? '' : ` ${rest + 1}音目が休符`}`
          return withTie(durations, label, h('button', {
          type:'button', class:'arrange-swing-step', 'aria-label':label,
          'aria-pressed':selection?.selected(durations),
          disabled:scale.value > remaining.value + 1e-9,
          ...selection?.dragAttributes?.(durations, label),
          onClick:() => insert(durations, label),
          }, tupletButtonNotation(scale.value, count, rest)))
        })
        : indices.filter(index => !isOmittedMelodyPattern(index)).map(index => {
          const choice = rhythmPaletteChoice(index, scale.value)
          if (['0.75,0.125,0.125', '3,0.5,0.5'].includes(choice.durations.join(','))) return null
          return withTie(choice.durations, choice.label, rhythmPaletteButton(choice, {
            disabled:choice.phraseLength > remaining.value + 1e-9,
            'aria-pressed':selection?.selected(choice.durations),
            ...selection?.dragAttributes?.(choice.durations, choice.label),
            onClick:() => insert(choice.durations, choice.label),
          }))
        })),
    ]),
  }).mount(host)
  return remaining
}
