import { backingEvents } from './backing.js'
import { bassEvents, genres, swungBassBeat } from './groove.js'
import { rhythmPatterns } from './rhythm.js'

export const compositionBarBeats = 4

const chords = {
  C: { root:36, upper:[48,52,55] },
  Am7: { root:33, upper:[48,52,55,57] },
  Gsus4: { root:43, upper:[50,55,60] },
}

const choices = /** @type {const} */ ([
  { id:'pop', label:'ポップ', chords:['C','Gsus4'] },
  { id:'newmusic_rain', label:'バラード', chords:['Am7','C'] },
  { id:'vocal_sky', label:'ダンス', chords:['Am7','Gsus4'] },
])

export const compositionStyles = choices.map(choice => {
  const preset = genres.find(genre => genre.id === choice.id)
  if (!preset) throw new Error('Unknown composition style: ' + choice.id)
  const rhythm = rhythmPatterns.find(pattern => pattern.id === preset.rhythm)
  if (!rhythm) throw new Error('Unknown composition rhythm: ' + preset.rhythm)
  return {...choice, preset, hits:rhythm.hits}
})

/** @typedef {{beat:number, length:number, midi:number|null}} PhraseNote */
/** @typedef {{beat:number, kind:'melody', note:PhraseNote} |
 * {beat:number, kind:'drum', hit:import('./rhythm.js').DrumHit} |
 * {beat:number, kind:'bass', note:ReturnType<typeof bassEvents>[number]} |
 * {beat:number, kind:'keys', note:ReturnType<typeof backingEvents>[number]}} CompositionEvent */

/** @param {readonly PhraseNote[]} melody @param {typeof compositionStyles[number]} [style] */
export function compositionEvents(melody, style) {
  /** @type {CompositionEvent[]} */
  const events = melody.map(note => ({beat:note.beat, kind:'melody', note}))
  if (!style) return events
  const { preset, hits } = style
  for (const [bar, name] of style.chords.entries()) {
    const {root, upper} = chords[name]
    const start = bar * compositionBarBeats
    for (const hit of hits) {
      events.push({beat:start + swungBassBeat(hit.pulse, preset.swing), kind:'drum', hit})
    }
    for (const note of bassEvents(preset.bassPattern, root, bar)) {
      events.push({beat:start + swungBassBeat(note.pulse, preset.swing), kind:'bass', note})
    }
    for (const note of backingEvents(upper, preset.backing, root, bar)) {
      events.push({beat:start + swungBassBeat(note.beat * 2, preset.swing), kind:'keys', note})
    }
  }
  return events.sort((a,b) => a.beat - b.beat)
}
