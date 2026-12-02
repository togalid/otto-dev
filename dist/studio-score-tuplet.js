import {h} from './vendor/vue.runtime.esm-browser.prod.js'
import {restIcon, tupletWrittenDuration} from './studio-rhythm.js'
import {scoreBeamLayout, scoreStaffStep, scoreLedgerOffsets, tutorialPitchSymbol} from './score-navigation.js'

/** @param {boolean} isBacking @param {number} length @param {3|5|6|7|9|11} count @param {number} midi @param {number} clefOffset @param {number} [rest] @param {Array<number|null>} [pitches] @param {number} [active] @param {boolean} [unpitched] @param {ReturnType<typeof scoreBeamLayout>} [sharedBeam] */
export function renderTupletNotation(isBacking, length, count, midi, clefOffset, rest = -1, pitches, active = -1, unpitched = false, sharedBeam) {
  const nominal = tupletWrittenDuration(length,count)
  const headScale = count >= 11 ? .55 : count >= 9 ? .62 : count >= 6 ? .72 : 1
  /** @type {Array<[number, number]>} */
  const beams = []
  const offsets = Array.from({length:count}, (_, i) => (scoreStaffStep(midi) - scoreStaffStep(pitches?.[i] ?? midi)) * 3)
  const topOffset = Math.min(...offsets)
  if (nominal < 1) {
    for (let start = 0; start < count;) {
      if (start === rest) { start++; continue }
      /** @type {number} */
      let end = start + 1
      while (end < count && end !== rest) end++
      if (end - start > 1) beams.push([start, end - 1])
      start = end
    }
  }
  return [
    ...Array.from({length:count}, (_, index) => {
      const pitch = pitches?.[index] ?? midi
      const offset = offsets[index]
      const beamed = !!sharedBeam || beams.some(([start,end]) => index >= start && index <= end)
      return h('span', {
        class:['arrange-tuplet-symbol', {'arrange-tuplet-slot-active':index === active}],
        style:{left:`${index * 100 / count}%`, marginTop:`calc(${offset}px * var(--tutorial-staff-scale))`, width:`${100 / count}%`},
      }, [index === rest ? h('span', {class:'arrange-tuplet-rest'}, [restIcon(nominal)]) : tutorialPitchSymbol({midi:pitch, duration:nominal, beam:beamed, headScale, slash:isBacking && unpitched, unpitched:!isBacking && (pitches ? pitches[index] === null : unpitched), stemLength:sharedBeam?.stemLengths[index] ?? (beamed ? 17 + offset - topOffset : undefined), stemDown:sharedBeam?.down ?? false, ledgerOffsets:scoreLedgerOffsets(pitch, clefOffset)})])
    }),
    ...(sharedBeam ? [] : beams).map(([start,end]) => h('span', {class:['arrange-tuplet-beam', {'arrange-tuplet-beam-double':nominal < .5, 'arrange-tuplet-beam-triple':nominal < .25}], style:{marginTop:`calc(${topOffset}px * var(--tutorial-staff-scale))`,marginLeft:`${start * 100 / count}%`,width:`${(end - start) * 100 / count}%`}})),
    (nominal >= 1 || rest >= 0) ? h('span', {class:'arrange-tuplet-bracket', style:{marginTop:`calc(${topOffset}px * var(--tutorial-staff-scale))`,width:`${(count - 1) * 100 / count}%`}}) : null,
    h('span', {class:'arrange-tuplet-number', style:{marginTop:`calc(${topOffset}px * var(--tutorial-staff-scale))`,left:`${(count - 1) * 50 / count}%`}}, String(count)),
  ]
}

