import { backingEvents } from './backing.js'
import { bassEvents, genres, swungBassBeat } from './groove.js'
import { rhythmPatterns } from './rhythm.js'

export const compositionBarBeats = 4

export const compositionChords = {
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
/** @typedef {PhraseNote & {midi:number}} PitchedNote */
/** @typedef {{beat:number, kind:'melody', note:PhraseNote} |
 * {beat:number, kind:'drum', hit:import('./rhythm.js').DrumHit & {pitch?:number}} |
 * {beat:number, kind:'bass', note:Pick<ReturnType<typeof bassEvents>[number], 'midi'|'duration'|'velocity'> & {slideFrom?:number}} |
 * {beat:number, kind:'keys', note:ReturnType<typeof backingEvents>[number]}} CompositionEvent */

/** @typedef {typeof import('./studio-research-styles.js').studioResearchGenres[number]} ResearchGenre */
/** @typedef {typeof import('./studio-research-styles.js').studioResearchPatterns[string]} ResearchPattern */

/** @param {ResearchGenre} preset @param {ResearchPattern} pattern */
export function researchCompositionStyle(preset, pattern) {
  return {id:preset.id, label:preset.label, preset, pattern, chords:/** @type {const} */ (['C','Gsus4'])}
}

/** @param {readonly PhraseNote[]} melody
 * @param {typeof compositionStyles[number] | ReturnType<typeof researchCompositionStyle>} [style]
 * @param {readonly {root:number,upper:number[]}[]} [harmony] */
export function compositionEvents(melody, style, harmony) {
  /** @type {CompositionEvent[]} */
  const events = melody.map(note => ({beat:note.beat, kind:'melody', note}))
  if (!style) return events
  const { preset } = style
  const progression = harmony ?? style.chords.map(name => compositionChords[name])
  for (const [bar, {root, upper}] of progression.entries()) {
    const start = bar * compositionBarBeats
    if ('pattern' in style) {
      const { drums, bass, backing } = style.pattern
      const nextRoot = progression[(bar + 1) % progression.length].root
      for (const hit of drums[bar % drums.length]) {
        events.push({beat:start + hit.beat, kind:'drum', hit:{...hit, pulse:hit.beat * 2}})
      }
      for (const note of bass[bar % bass.length]) {
        events.push({beat:start + note.beat, kind:'bass', note:{
          midi:(note.nextRoot ? nextRoot : root) + note.offset,
          duration:note.duration, velocity:note.velocity,
          slideFrom:note.slide === undefined ? undefined : root + note.slide,
        }})
      }
      for (const note of backing[bar % backing.length]) {
        const notes = note.power ? [upper[0], upper[0] + 7]
          : note.tone === undefined ? upper.slice(0, note.maxNotes) : [upper[note.tone % upper.length]]
        events.push({beat:start + note.beat, kind:'keys', note:{
          beat:note.beat, notes, duration:note.duration, level:note.velocity,
        }})
      }
      continue
    }
    for (const hit of style.hits) {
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
