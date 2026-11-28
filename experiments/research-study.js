import {sharedMelody} from './sample-melody.js'
import {bassHarmonyNotes, rootPitch} from '../dist/chord-harmony.js'
import {presetChord} from './lab-chord-symbol.js'
/** @typedef {import('./research-styles.js').ResearchStyle & {id:string}} Style */
/** @type {Record<string, [number, number[]]>} */
const voicings = {
  C:[36,[55,60,64]], Cmaj7:[36,[55,59,64,67]], Cmaj9:[36,[55,59,62,64]],
  Dm7:[38,[53,57,60,62]], Dm9:[38,[53,57,60,64]],
  Em7:[40,[55,59,62,64]], F:[41,[57,60,65]], Fadd9:[41,[57,60,65,67]],
  Fmaj7:[41,[53,57,60,64]], Fmaj9:[41,[57,60,64,67]],
  G:[43,[55,59,62]], G7:[43,[55,59,62,65]], Gsus4:[43,[55,60,62]],
  Am:[45,[57,60,64]], Am7:[45,[55,57,60,64]], Am9:[45,[55,59,60,64]],
  E7:[40,[56,59,62,64]],
}
/** @param {string} symbol @returns {[number, number[]]} */
function voicing(symbol) {
  if (voicings[symbol]) return voicings[symbol]
  const chord = presetChord(symbol)
  const pitches = bassHarmonyNotes(chord, 0)
  const upper = [...new Set(pitches.map(pitch => 53 + ((pitch - 53 + 120) % 12)))].sort((a,b) => a-b)
  return [36 + rootPitch(chord), upper]
}
/** @param {Omit<Style,'pattern'|'variants'> & {chordChanges?:{bar:number,beat:number,symbol:string}[], backingTechnique?:string, bpm:number, score:number[][][], variants: [string,string][], backing:number[][][], bass:number[][][], kicks:number[][], hats:number[][], openHats?:number[][], percussion?:import('./lab-style-sample.js').StyleDrumHit[][], snares?:number[][]}} input */
export function study({chordChanges,backingTechnique,bpm,score,variants,backing,bass,kicks,hats,openHats,percussion,snares = [[2,6]],...style}) {
  /** @template T @param {T[]} bars */
  const repeat = bars => style.chords.map((_,i) => bars[i % bars.length])
  /** @type {import('./lab-phrase-arrange.js').Note[][]} */
  const melody = score.map(bar => bar.map(([beat,pitch,gate,velocity = .83]) => [beat,pitch,gate,false,velocity]))
  return {...style,
    variants:variants.map(([label,symbols],i) => ({id:'variation-'+(i+1),label,chords:symbols.split(' ')})),
    pattern:{
      fixedMelody:score === sharedMelody,
      chordChanges:chordChanges?.map(change => {
        const [root, notes] = voicing(change.symbol)
        return {...change, root, notes}
      }),
      label:style.title,backingTechnique,bpm,melody,roots:style.chords.map(c => voicing(c)[0]),chords:style.chords.map(c => voicing(c)[1]),
      backing:backing[0],bass:bass[0],kicks:kicks[0],snares:snares[0],
      backingByBar:repeat(backing),bassByBar:repeat(bass),kicksByBar:repeat(kicks),snaresByBar:repeat(snares),
      hatsByBar:repeat(hats),percussionByBar:percussion,openHatsByBar:openHats ? repeat(openHats) : undefined,
    },
  }
}
/** @param {string} voice @param {string} backing @param {string} bass @param {string} drums */
export const voices = (voice,backing,bass,drums) => ({voice,backing,bass,drums,drumFeel:'straight',bassFeel:'straight',backingFeel:'straight'})
/** @param {string} label @param {number[]} durations */
export const motif = (label,durations) => ({label,durations,tieBefore:false})

