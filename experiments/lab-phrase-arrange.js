import { addChromaticApproaches, developingSolo } from '../dist/otto-phrases.js'

export const phraseStyles = {
  craft: {label:'職人ソロプレイヤー', description:'短いゴーストノートと半音のアプローチ'},
  scale: {label:'スケール大好き', description:'後半に選択スケールの走句'},
  shred: {label:'高速ピロピロマン', description:'後半にコードの上昇・下降アルペジオ'},
  jazz: {label:'ジャズ好き', description:'8分のスイングとブルーノート'},
}

/** @typedef {[beat:number,midi:number,length:number,tied?:boolean,velocity?:number]} Note */

/** @param {Note[]} notes @param {keyof typeof phraseStyles} style @param {number} bar
 * @param {(beat:number)=>number[]} chordAt @param {number[]} scale @param {number} tonic
 * @returns {Note[]} */
export function arrangeLabPhrase(notes, style, bar, chordAt, scale, tonic) {
  if (!notes.length || bar === 0) return notes
  if (style === 'scale' || style === 'shred') {
    const from = bar === 2 ? 3 : 2
    /** @type {Note[]} */
    const result = notes.filter(note => note[0] < from)
      .map(([beat, pitch, length, tied, velocity]) => [beat, pitch, Math.min(length, from - beat), tied, velocity])
    let anchor = result.at(-1)?.[1] ?? notes[0][1]
    for (let beat = from; beat < 4; beat++) {
      const chord = chordAt(beat).map(pitch => pitch % 12)
      const allowed = style === 'shred' ? chord : scale
      const nearby = Array.from({length:17}, (_, step) => anchor - 7 + step)
        .filter(pitch => allowed.includes(pitch % 12))
      if (!nearby.length) continue
      if (style === 'scale') {
        for (const event of developingSolo(nearby, beat, 1, bar + beat)) {
          if (event.midi !== undefined) result.push([event.at, event.midi, Math.min(event.duration, .24), false, event.level])
        }
      } else {
        const ordered = (bar + beat) % 2 ? nearby : [...nearby].reverse()
        for (let step = 0; step < 4; step++) {
          result.push([beat + step / 4, ordered[step % ordered.length], .18, false, step === 0 ? .95 : .72])
        }
      }
      anchor = result.at(-1)?.[1] ?? anchor
    }
    return result
  }

  const source = notes.map(([beat, midi, duration, tied], index) => {
    const offbeat = Math.abs(beat % 1 - .5) < 1e-9
    const next = notes[index + 1]?.[0] ?? 4
    const at = style === 'jazz' && offbeat && !tied && next > Math.floor(beat) + 2 / 3
      ? Math.floor(beat) + 2 / 3 : beat
    return {step:index, at, midi, duration:Math.min(duration, next - at), level:index % 2 ? .76 : .96}
  })
  if (style === 'craft') {
    // Reuse Otto's short chromatic approach, then soften it into a ghost note.
    const withApproaches = addChromaticApproaches(source, true, false, () => .1, 84, 9, 32)
    if (withApproaches.length > source.length) {
      return withApproaches.flatMap(event => {
        if (event.midi === undefined) return []
        const original = source.findIndex(note => note.at === event.at)
        return [[event.at, event.midi, event.duration, original >= 0 && notes[original][3], event.kind === 'quote' ? .33 : event.level]]
      })
    }
  }
  /** @type {Note[]} */
  const result = source.map((event, index) => [event.at, event.midi, event.duration, notes[index][3], event.level])
  // Borrow the final subdivision from the previous note for a short pickup.
  const target = result.at(-1)
  if (!target) return result
  const pickupAt = target[0] > .25 ? target[0] - .25 : target[0] + .5
  if (pickupAt >= 3.9) return result
  const blue = [3, 6, 10].map(interval => tonic + interval)
    .map(pc => pc + 12 * Math.round((target[1] - pc) / 12))
    .filter(pitch => pitch !== target[1])
    .sort((a, b) => Math.abs(a - target[1]) - Math.abs(b - target[1]))[0]
  result.push([pickupAt, style === 'jazz' ? blue : target[1], .11, false, style === 'jazz' ? .63 : .3])
  result.sort((a, b) => a[0] - b[0])
  return result.filter((note, index) => !index || note[0] > result[index - 1][0]).map((note, index, events) =>
    [note[0], note[1], Math.min(note[2], (events[index + 1]?.[0] ?? 4) - note[0]), note[3], note[4]])
}
