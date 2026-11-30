import {bassBarEvents, compingEvent, melodyGate} from './lab-bar-events.js'
import {isKitHit, guitarComp, layeredGuitarEvents} from './lab-band-parts.js'
import {fixedPhraseRhythm, improvRhythm, improviseBar, improvScales} from './lab-improv.js'
import {arrangeLabPhrase} from './lab-phrase-arrange.js'
import {compingEvents, styleDrums, styleBacking, styleBass} from './lab-style-sample.js'

/** @typedef {import('./lab-phrase-arrange.js').Note} Note */
/** @typedef {Omit<import('./research-styles.js').ResearchPattern,'melody'> & {melody:readonly (readonly (Note|number[])[])[]}} LabPattern */
/** @typedef {{beat:number,root:number,notes:number[]}} BarChord */
/** @typedef {ReturnType<typeof labBarContext>} LabBar */

const bassPhrase = [[0,36], [2,36], [3,43], [4,45], [6,45], [7,40]]

/** @param {{bar:number,current:LabPattern|null,secondsPerBeat:number,barCount:number,harmony:BarChord[],nextHarmony:BarChord[],style:string|null}} options */
export function labBarContext({bar, current, secondsPerBeat, barCount, harmony, nextHarmony, style}) {
  const styleBar = current ? bar % current.melody.length : bar
  const harmonyAt = (/** @type {number} */ beat) => harmony.filter(chord => chord.beat <= beat + 1e-9).at(-1) ?? harmony[0]
  const chordAt = (/** @type {number} */ beat) => {
    const {root, notes} = harmonyAt(beat)
    return [root, ...notes]
  }
  return {bar, current, secondsPerBeat, barCount, styleBar, harmony, nextHarmony, style, touhou:style === 'touhou', harmonyAt, chordAt}
}

/** @param {LabBar} ctx @param {string} technique @param {import('./lab-bar-events.js').BarDrumHit[]} hits */
export function planLabDrums(ctx, technique, hits) {
  const {bar, current, touhou, styleBar} = ctx
  const styleDrumHits = current ? styleDrums(current, touhou, styleBar) : hits
  let drumHits = hits
  if (technique === 'style') drumHits = styleDrumHits.filter(hit => isKitHit(hit.sound))
  else if (technique === 'half') {
    drumHits = [
      ...hits.filter(hit => hit.sound === 'hat'),
      ...[0, 3, 5].map(pulse => ({pulse, sound:'kick', velocity:.9})),
      {pulse:4, sound:'snare', velocity:.95},
    ]
  } else if (technique === 'fill' && bar === 3) {
    drumHits = [
      ...hits.filter(hit => hit.pulse < 6),
      ...[.62, .76, .66, .96].map((velocity, step) => ({pulse:6 + step / 2, sound:'snare', velocity})),
    ]
  }
  return {styleDrumHits, drumHits}
}

/**
 * @param {LabBar} ctx
 * @param {{written:Note[],mode:string,retime:boolean,fitHarmony:boolean,settings:import('./lab-improv.js').ImprovSettings,motifs:number[][],ties:number[],recordedNotes:number[],arrangeStyle:keyof typeof import('./lab-phrase-arrange.js').phraseStyles|null,articulation:string,feel:string,lastNote:number,cursor:number}} config
 * @param {()=>number} [random]
 */
export function planLabMelody(ctx, config, random = Math.random) {
  const {bar, current, chordAt, harmonyAt, style} = ctx
  const {written, mode, retime, fitHarmony, settings, motifs, ties, recordedNotes, arrangeStyle, articulation, feel, lastNote} = config
  let {cursor} = config
  const adlib = mode === 'otto'
  const recorded = mode === 'recorded'
  const useFixedRhythm = !adlib && !recorded && retime
  const phraseMotifs = adlib || recorded || useFixedRhythm ? motifs : []
  const rhythm = recorded ? improvRhythm(settings, () => .5, phraseMotifs, 0, ties) : []
  const fixed = useFixedRhythm
    ? fixedPhraseRhythm(written, phraseMotifs, ties)
    : written
  const fixedMelody = !adlib && !recorded && current?.fixedMelody
  const original = recorded
    ? rhythm.map(({beat, length, tied}) => {
      const pitch = recordedNotes[cursor]
      cursor = (cursor + 1) % recordedNotes.length
      return /** @type {import('./lab-phrase-arrange.js').Note} */ ([beat, pitch, length, !!tied])
    })
    : adlib
      ? improviseBar(settings, chordAt, lastNote, random, phraseMotifs, bar, ties)
      : fitHarmony && current && !fixedMelody
        ? fixed.map((/** @type {import('./lab-phrase-arrange.js').Note} */ note) => {
          const [beat, pitch, length] = note
          const {root, notes} = harmonyAt(beat)
          const chordPitches = new Set([root, ...notes].map(note => note % 12))
          for (let distance = 0; distance <= 6; distance++) {
            if (chordPitches.has((pitch - distance) % 12)) return /** @type {import('./lab-phrase-arrange.js').Note} */ ([beat, pitch - distance, length, note[3], note[4]])
            if (chordPitches.has((pitch + distance) % 12)) return /** @type {import('./lab-phrase-arrange.js').Note} */ ([beat, pitch + distance, length, note[3], note[4]])
          }
          return note
        })
        : fixed
  const arranged = arrangeStyle !== null && (adlib || recorded)
  const notes = arranged ? arrangeLabPhrase(original, arrangeStyle, bar, chordAt,
    improvScales[settings.scale].pitches, style === 'soul' ? 7 : 0) : original
  const feelOffset = adlib || recorded ? 0 : feel === 'ahead' ? -.02 : feel === 'behind' ? .02 : 0
  const played = notes.map(([beat, note, length, tied, velocity], index) => {
    let duration = melodyGate(length, !!tied || (!!fixedMelody && !useFixedRhythm && articulation === 'style') || (phraseMotifs.length > 0 && articulation === 'legato'))
    if (articulation === 'short' && !tied) duration = Math.min(length * .45, .25)
    if (articulation === 'legato' && !phraseMotifs.length) {
      const gap = (notes[index + 1]?.[0] ?? 4) - beat
      // Join neighboring notes while keeping longer rests and bar boundaries.
      duration = Math.min(gap, gap - length <= .25 && index + 1 < notes.length ? gap : length)
    }
    return {beat, note, length, velocity, duration}
  })
  return {notes:played, timingOffset:feelOffset, cursor, arranged, originalCount:original.length}
}

/** @param {LabBar} ctx @param {{feel:string,technique:string,hasGuitar:boolean,editedChords:boolean}} config */
export function planLabBacking(ctx, {feel, technique, hasGuitar, editedChords}) {
  const {bar, current, touhou, styleBar, harmony, harmonyAt} = ctx
  const backingPattern = current && current.backingNotesByBar && editedChords ? {...current,backingNotesByBar:undefined} : current
  const styleEvents = backingPattern && !hasGuitar
    ? styleBacking(backingPattern, touhou, harmonyAt, styleBar)
    : harmony.map(({notes, beat}, index) => ({beat,length:(harmony[index + 1]?.beat ?? 4) - beat - .16,velocity:.78,notes}))
  const events = technique === 'style' ? styleEvents :
    ['offbeat', 'lounge-comp'].includes(technique) ? compingEvents(technique, bar, harmonyAt) :
    harmony.flatMap(({notes, beat:start}, index) => {
      const span = (harmony[index + 1]?.beat ?? 4) - start
      if (technique === 'hold') return [{beat:start, length:span - .16, velocity:.88, notes}]
      return Array.from({length:span * 2}, (_, step) => ({
        beat:start + step * .5,
        length:technique === 'arpeggio' ? .43 : .16,
        velocity:step % 2 ? .65 : .9,
        notes:technique === 'arpeggio' ? [notes[step % notes.length]] : notes,
      }))
    })
  return events.map(compingEvent(feel, harmony)).sort((a, b) => a.beat - b.beat)
}

/** @param {LabBar} ctx @param {{voice:string,mode:string,hasGuitar:boolean,editedChords:boolean}} config */
export function planLabGuitar(ctx, {voice, mode, hasGuitar, editedChords}) {
  const {bar, current, touhou, styleBar, harmonyAt} = ctx
  const layer = current?.guitar
  const guitarPattern = current && current.backingNotesByBar && editedChords
    ? {...current,backingNotesByBar:undefined} : current
  const events = mode !== 'style' ? guitarComp(mode, bar, harmonyAt)
    : layer ? layeredGuitarEvents(layer, styleBar, harmonyAt)
    : hasGuitar && guitarPattern ? styleBacking(guitarPattern, touhou, harmonyAt, styleBar)
    : guitarComp(hasGuitar || voice !== 'acoustic-guitar' ? 'offbeat' : 'strum', bar, harmonyAt)
  return {events, layer, mode}
}

/** @param {LabBar} ctx @param {string} bassStyle @param {ReturnType<typeof planLabDrums>['drumHits']} drumHits @param {string} technique */
export function planLabBass(ctx, bassStyle, drumHits, technique) {
  const {style, current, styleBar, harmony, harmonyAt, nextHarmony} = ctx
  const styleNotes = current ? styleBass(current, style, styleBar, harmonyAt, nextHarmony[0].root) : bassPhrase.map(([pulse, pitch]) => {
    const offset = pitch - (pulse < 4 ? 36 : 45)
    return [pulse, harmonyAt(pulse / 2).root + offset, bassStyle === 'rock' || bassStyle === 'funk' ? .28 : .65]
  })
  const notes = technique === 'style' ? styleNotes : harmony.flatMap(({root, beat}, index) => {
    const span = ((harmony[index + 1]?.beat ?? 4) - beat) * 2
    const start = beat * 2
    if (technique === 'hold') return [[start, root, span / 2 - .17]]
    if (technique === 'connect') {
      const nextRoot = harmony[index + 1]?.root ?? nextHarmony[0].root
      return span <= 2 ? [[start, root, .38], [start + 1, nextRoot - 1, .32]]
        : [[start, root, span / 2 - 1.15], [start + span - 2, nextRoot - 2, .38], [start + span - 1, nextRoot - 1, .32]]
    }
    return Array.from({length:span}, (_, step) => [start + step, root, .18])
  })
  return bassBarEvents(notes, drumHits, bassStyle, harmony)
}
