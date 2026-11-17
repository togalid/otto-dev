import {studioScorePages} from './studio-score-pages.js'

/** Shift notes on the four-beat Studio grid. Content inside a deleted bar is removed.
 * Tuplets cannot be cut at a bar boundary without changing their rhythm.
 * @template {{beat:number,duration:number,tuplet?:number,notationSplit?:number}} T
 * @param {T[]} notes @param {number} bar @param {'insert'|'delete'} operation @returns {T[]}
 */
export function editBarNotes(notes, bar, operation) {
  const start = bar * 4, end = start + 4
  const boundaries = operation === 'insert' ? [start] : [start, end]
  if (notes.some(note => note.tuplet && boundaries.some(point => note.beat < point && note.beat + note.duration > point))) {
    throw new Error('小節線をまたぐ連符があるため操作できません。連符を編集してからお試しください。')
  }
  return /** @type {T[]} */ (notes.flatMap(note => {
    const noteEnd = note.beat + note.duration
    if (operation === 'insert') {
      if (noteEnd <= start) return [{...note}]
      if (note.beat >= start) return [{...note, beat:note.beat + 4}]
      const {notationSplit, ...rest} = note
      return [{...rest, duration:start - note.beat}, {...rest, beat:end, duration:noteEnd - start}]
    }
    if (noteEnd <= start) return [{...note}]
    if (note.beat >= end) return [{...note, beat:note.beat - 4}]
    const {notationSplit, ...rest} = note
    const before = Math.max(0, start - note.beat)
    const after = Math.max(0, noteEnd - end)
    if (before && after) return [{...rest, duration:before + after}]
    if (before) return [{...rest, duration:before}]
    if (after) return [{...rest, beat:start, duration:after}]
    return []
  }).sort((a,b) => a.beat - b.beat))
}

/** @param {Record<number, any>} settings @param {number} bar @param {'insert'|'delete'} operation */
export function editBarSettings(settings, bar, operation) {
  return Object.fromEntries(Object.entries(settings).flatMap(([key,value]) => {
    const index = Number(key)
    if (operation === 'delete' && index === bar) return []
    return [[operation === 'insert' ? index >= bar ? index + 1 : index : index > bar ? index - 1 : index, value]]
  }))
}

/** @param {number[]} breaks @param {number} bar @param {'insert'|'delete'} operation */
export function editBarBreaks(breaks, bar, operation) {
  return [...new Set(breaks.map(value => operation === 'insert' ? value >= bar ? value + 1 : value : value > bar ? value - 1 : value).filter(value => value > 0))].sort((a,b) => a-b)
}

/** Create an edited copy of a captured Studio song.
 * @param {string} json @param {number} bar @param {'insert'|'delete'} operation @param {number[]} keys @param {number} [baseKey] @param {{meters:(number|string)[],bpms:number[],baseMeter:number,baseBpm:number}} [timing]
 */
export function editStudioSongBars(json, bar, operation, keys, baseKey = 0, timing) {
  /** @type {any} */
  const song = JSON.parse(json)
  const score = JSON.parse(song.arrangement)
  const sections = score.sections
  const count = sections[0].barCount
  if (!Number.isInteger(bar) || bar < 0 || bar >= count || (operation === 'delete' && count <= 1)) throw new Error('この小節は編集できません。')
  const owner = sections.findIndex((/** @type {any} */ section) => bar >= section.startBar && bar < section.endBar)
  if (owner < 0) throw new Error('この小節のセクションが見つかりません。')
  const delta = operation === 'insert' ? 1 : -1
  const slots = [...score.slots], beats = score.beatSlots.map((/** @type {any[]} */ row) => [...row])
  if (operation === 'insert') {
    const previous = Math.max(0, bar - 1)
    const signature = timing?.meters[previous] ?? 4
    const beatCount = typeof signature === 'string' ? Number(signature[0]) : signature
    const prior = bar > 0 ? beats[previous].slice(1, beatCount).findLast(Boolean) : undefined
    slots.splice(bar, 0, prior ?? slots[previous])
    beats.splice(bar, 0, Array(beats[bar]?.length ?? 4).fill(null))
  } else { slots.splice(bar, 1); beats.splice(bar, 1) }
  // Keep all hidden bars and the even-length arrangement format.
  if (slots.length % 2) { slots.push(slots.at(-1)); beats.push(Array(beats.at(-1)?.length ?? 4).fill(null)) }
  const modulation = Array.from({length:slots.length / 2}, (_, index) => score.modulation[Math.min(index, score.modulation.length - 1)] ?? 0)
  score.slots = slots; score.beatSlots = beats; score.modulation = modulation
  score.barSettings = editBarSettings(score.barSettings ?? {}, bar, operation)
  const shiftedKeys = [...keys]
  if (operation === 'insert') shiftedKeys.splice(bar, 0, keys[Math.max(0, bar - 1)])
  else shiftedKeys.splice(bar, 1)
  const removeSection = operation === 'delete' && sections[owner].endBar - sections[owner].startBar === 1
  sections.forEach((/** @type {any} */ section, /** @type {number} */ index) => {
    section.slots = slots; section.beatSlots = beats; section.modulation = modulation
    section.barCount = count + delta
    if (index === owner) section.endBar += delta
    else if (index > owner) { section.startBar += delta; section.endBar += delta }
  })
  if (removeSection) sections.splice(owner, 1)
  // Preserve existing key inheritance unless the two-bar modulation grid would change a sounding key.
  /** @type {number|undefined} */
  let inheritedKey
  shiftedKeys.forEach((key, index) => {
    const section = sections.find((/** @type {any} */ item) => index >= item.startBar && index < item.endBar)
    if (section.startBar === index && section.key !== undefined) inheritedKey = undefined
    const explicit = score.barSettings[index]?.key
    if (explicit !== undefined) inheritedKey = explicit
    const actual = inheritedKey ?? (((section.key ?? baseKey) + modulation[Math.floor(index / 2)]) % 12 + 12) % 12
    if (actual !== key) {
      score.barSettings[index] = {...score.barSettings[index], key}
      inheritedKey = key
    }
  })
  if (timing) {
    for (const [field, oldValues, fallback] of /** @type {const} */ ([['meter', timing.meters, timing.baseMeter], ['bpm', timing.bpms, timing.baseBpm]])) {
      const values = [...oldValues]
      if (operation === 'insert') values.splice(bar, 0, oldValues[Math.max(0, bar - 1)])
      else values.splice(bar, 1)
      /** @type {number|string|undefined} */
      let inherited
      values.forEach((value, index) => {
        const section = sections.find((/** @type {any} */ item) => index >= item.startBar && index < item.endBar)
        if (section.startBar === index && section[field] !== undefined) inherited = undefined
        const explicit = score.barSettings[index]?.[field]
        if (explicit !== undefined) inherited = explicit
        if ((inherited ?? section[field] ?? fallback) !== value) {
          score.barSettings[index] = {...score.barSettings[index], [field]:value}
          inherited = value
        }
      })
    }
  }
  song.melody = editBarNotes(song.melody ?? [], bar, operation)
  song.bass = editBarNotes(song.bass ?? [], bar, operation)
  const accompaniment = score.studioAccompaniment
  if (accompaniment) {
    accompaniment.backing = editBarNotes(accompaniment.backing ?? [], bar, operation)
    accompaniment.drums = editBarNotes(accompaniment.drums ?? [], bar, operation)
    if (operation === 'insert') for (let beat=0; beat<4; beat++) accompaniment.drums.push({beat:bar * 4 + beat,duration:.25,midi:0})
    accompaniment.drums.sort((/** @type {any} */ a,/** @type {any} */ b)=>a.beat-b.beat)
    accompaniment.backingTechniques = {}
    accompaniment.drumsTechniques = {}
  }
  song.melodyTechniques = {}; song.bassTechniques = {}
  song.scorePageBreaks = editBarBreaks(song.scorePageBreaks ?? [], bar, operation)
  const detached = studioScorePages(count + delta, song.scorePageBreaks).slice(1).map(page => page.start)
  if (song.chordPageInheritance) song.chordPageInheritance = {detached}
  if (accompaniment?.backingPageInheritance) accompaniment.backingPageInheritance = {detached}
  song.arrangement = JSON.stringify(score)
  return JSON.stringify(song)
}
