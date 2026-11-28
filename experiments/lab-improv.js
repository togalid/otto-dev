export const improvScales = {
  'fs-minor': {label:'F♯ ナチュラルマイナー', pitches:[6,8,9,11,1,2,4]},
  'd-minor': {label:'D ナチュラルマイナー', pitches:[2,4,5,7,9,10,0]},
  'g-major': {label:'G メジャー', pitches:[7,9,11,0,2,4,6]},
  'd-major': {label:'D メジャー', pitches:[2,4,6,7,9,11,1]},
  'a-minor': {label:'A ナチュラルマイナー', pitches:[9, 11, 0, 2, 4, 5, 7]},
  'c-minor': {label:'C ナチュラルマイナー', pitches:[0, 2, 3, 5, 7, 8, 10]},
  'eb-major': {label:'E♭ メジャー', pitches:[3,5,7,8,10,0,2]},
  'c-major': {label:'C メジャー', pitches:[0, 2, 4, 5, 7, 9, 11]},
  'c-pentatonic': {label:'C メジャーペンタ', pitches:[0, 2, 4, 7, 9]},
  'g-pentatonic': {label:'G メジャーペンタ', pitches:[7, 9, 11, 2, 4]},
  'e-blues': {label:'E マイナーブルース', pitches:[4,7,9,10,11,2]},
  'a-major': {label:'A メジャー', pitches:[9,11,1,2,4,6,8]},
  'a-blues': {label:'A マイナーブルース', pitches:[9, 0, 2, 3, 4, 7]},
}

export const improvTimings = {
  straight: {label:'ストレート8分', slots:[0, .5, 1, 1.5, 2, 2.5, 3, 3.5]},
  offbeat: {label:'裏拍中心', slots:[0, .5, 1.5, 1.75, 2.5, 2.75, 3.5, 3.75]},
  anticipate: {label:'16分で先取り', slots:[0, .75, 1, 1.75, 2, 2.75, 3, 3.75]},
}

/** @typedef {{scale:keyof typeof improvScales, timing:keyof typeof improvTimings, count:number}} ImprovSettings */

/** @type {Record<'indie'|'soul'|'edm'|'touhou'|'custom', ImprovSettings>} */
export const improvDefaults = {
  touhou: {scale:'a-minor', timing:'straight', count:6},
  indie: {scale:'c-pentatonic', timing:'straight', count:5},
  edm: {scale:'c-minor', timing:'straight', count:6},
  soul: {scale:'g-pentatonic', timing:'anticipate', count:6},
  custom: {scale:'c-major', timing:'straight', count:4},
}

/** @param {number[][]} motifs @param {number} bar @param {number[]} ties */
function motifRhythm(motifs, bar, ties) {
  /** @type {{beat:number, length:number, tied?:boolean}[]} */
  const rhythm = []
  const span = motifs.length === 1 ? 4 : motifs.length === 2 ? 2 : 1
  for (let slot = 0; slot < 4 / span; slot++) {
    const index = slot % motifs.length
    const motif = motifs[index]
    const length = motif.reduce((sum, value) => sum + Math.abs(value), 0)
    const scale = Math.min(1, span / length)
    const repeats = Math.floor(span / (length * scale) + 1e-9)
    let cursor = slot * span
    for (let repeat = 0; repeat < repeats; repeat++) {
      motif.forEach((duration, step) => {
        const length = Math.abs(duration) * scale
        const previous = rhythm[rhythm.length - 1]
        const joins = slot > 0 && repeat === 0 && step === 0 && ties.includes(index) &&
          previous && Math.abs(previous.beat + previous.length - cursor) < 1e-9
        if (duration > 0 && joins) {
          previous.length += length
          previous.tied = true
        } else if (duration > 0) {
          rhythm.push({beat:cursor, length})
        }
        cursor += length
      })
    }
  }
  if (bar % 4 === 3 && rhythm.length) {
    const last = rhythm[rhythm.length - 1]
    if (last.beat + last.length <= 3.5 + 1e-9) {
      rhythm.push({beat:3.5, length:.25})
    } else if (last.beat < 3.75) {
      last.length = 3.75 - last.beat
    } else {
      rhythm.pop()
    }
  }
  return rhythm
}

/** Apply the chosen rhythm to each bar's written pitches, including ties and rests.
 * @param {import('./lab-phrase-arrange.js').Note[]} notes
 * @param {number[][]} motifs @param {number[]} ties
 * @returns {import('./lab-phrase-arrange.js').Note[]} */
export function fixedPhraseRhythm(notes, motifs, ties) {
  if (!notes.length || !motifs.length) return notes
  // The fourth-bar embellishment belongs to Otto's improvised performance.
  return motifRhythm(motifs, 0, ties).map(({beat, length, tied}, index) => {
    const [, pitch, , , velocity] = notes[index % notes.length]
    return [beat, pitch, length, !!tied, velocity]
  })
}

const melodicRange = Array.from({length:16}, (_, step) => 60 + step)

/** @param {number} pitch @param {number[]} chord */
function clashes(pitch, chord) {
  const pc = pitch % 12
  return !chord.includes(pc) && chord.includes((pc + 11) % 12)
}

/** @param {Pick<ImprovSettings, 'timing'|'count'>} settings
 * @param {()=>number} random @param {number[][]} motifs @param {number} bar @param {number[]} ties */
export function improvRhythm({timing, count}, random, motifs, bar, ties) {
  if (motifs.length) return motifRhythm(motifs, bar, ties)
  const slots = improvTimings[timing].slots
  // Spread attacks across the bar and anchor the first attack to the downbeat.
  const beats = Array.from({length:count}, (_, index) => {
    const start = Math.floor(index * slots.length / count)
    const end = Math.floor((index + 1) * slots.length / count)
    return slots[index === 0 ? 0 : start + Math.floor(random() * (end - start))]
  })
  return beats.map((beat, index) => ({
    beat, tied:false, length:Math.min((beats[index + 1] ?? 4) - beat, .85),
  }))
}
 
/** @param {ImprovSettings} settings @param {(beat:number)=>number[]} chordAt
 * @param {number} previous @param {()=>number} [random] @param {number[][]} [motifs] @param {number} [bar] @param {number[]} [ties] */
export function improviseBar(settings, chordAt, previous, random = Math.random, motifs = [], bar = 0, ties = []) {
  const pitches = improvScales[settings.scale].pitches
  const rhythm = improvRhythm(settings, random, motifs, bar, ties)
  const harmonies = rhythm.map(({beat, length}) => {
    const chords = [chordAt(beat).map(note => note % 12)]
    for (let boundary = Math.floor(beat) + 1; boundary < beat + length - 1e-9; boundary++) {
      chords.push(chordAt(boundary).map(note => note % 12))
    }
    return chords
  })
  let resolving = false
  return rhythm.map(({beat, length, tied}, index) => {
    const [chord, ...laterChords] = harmonies[index]
    const nextBeat = rhythm[index + 1]?.beat
    const arrival = index === 0 || index === rhythm.length - 1 || Number.isInteger(beat)
    const brief = !arrival && !tied && length <= .25 && nextBeat !== undefined && nextBeat - beat <= .5
    const safe = melodicRange.filter(note => !clashes(note, chord) && laterChords.every(harmony => !clashes(note, harmony)))
    const scaleNotes = safe.filter(note => pitches.includes(note % 12))
    const chordNotes = safe.filter(note => chord.includes(note % 12))
    const shared = chordNotes.filter(note => pitches.includes(note % 12))
    let candidates = arrival && shared.length ? shared : scaleNotes
    if (!candidates.length) candidates = chordNotes.length ? chordNotes : safe

    if (resolving) {
      const steps = [...candidates, ...chordNotes].filter(note => Math.abs(note - previous) === 1)
      if (steps.length) candidates = [...new Set(steps)]
    } else if (brief) {
      const [nextChord, ...later] = harmonies[index + 1]
      const approaches = melodicRange.filter(note => pitches.includes(note % 12) && clashes(note, chord) &&
        melodicRange.some(target => Math.abs(note - target) === 1 && nextChord.includes(target % 12) && later.every(harmony => !clashes(target, harmony))))
      candidates = [...candidates, ...approaches]
    }

    const moving = candidates.filter(note => note !== previous)
    const nearby = (moving.length ? moving : candidates)
      .sort((a, b) => Math.abs(a - previous) - Math.abs(b - previous))
      .slice(0, 3)
    const note = nearby[Math.floor(random() * nearby.length)] ?? previous
    resolving = brief && clashes(note, chord)
    previous = note
    return /** @type {[number, number, number, boolean]} */ ([beat, note, length, !!tied])
  })
}
