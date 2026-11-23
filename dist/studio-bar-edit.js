import {studioScorePages} from './studio-score-pages.js'
import {defaultDrumNotes, pageTechniqueSource} from './studio-style.js'

/** @typedef {{meters:(number|string)[],bpms:number[],baseMeter:number,baseBpm:number}} BarTiming */
/** @typedef {{start:number,end:number}} SheetRange */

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
 * @param {string} json @param {number} bar @param {'insert'|'delete'} operation @param {number[]} keys @param {number} [baseKey] @param {BarTiming} [timing] @param {SheetRange} [sheet]
 */
export function editStudioSongBars(json, bar, operation, keys, baseKey = 0, timing, sheet) {
  /** @type {any} */
  const song = JSON.parse(json)
  const score = JSON.parse(song.arrangement)
  const sections = score.sections
  const count = sections[0].barCount
  if (!Number.isInteger(bar) || bar < 0 || bar > count || (bar === count && (!sheet || operation !== 'insert')) ||
      (operation === 'delete' && (count <= 1 || (sheet && sheet.end - sheet.start <= 1)))) throw new Error('この小節は編集できません。')
  const owner = sections.findIndex((/** @type {any} */ section) => sheet ? section.startBar === sheet.start && section.endBar === sheet.end &&
    bar >= sheet.start && (bar < sheet.end || operation === 'insert' && bar === sheet.end)
    : bar >= section.startBar && bar < section.endBar)
  if (owner < 0) throw new Error('この小節のセクションが見つかりません。')
  const delta = operation === 'insert' ? 1 : -1
  if (operation === 'insert' && (score.slots.length >= 1024 || score.studioAccompaniment?.drumAssignments?.length >= 1000)) {
    throw new Error('これ以上小節を追加できません。')
  }
  const slots = [...score.slots], beats = score.beatSlots.map((/** @type {any[]} */ row) => [...row])
  const sourceBar = sheet && bar === sheet.start ? bar : Math.max(0, bar - 1)
  if (operation === 'insert') {
    const previous = sourceBar
    const signature = timing?.meters[previous] ?? 4
    const beatCount = typeof signature === 'string' ? Number(signature[0]) : signature
    const prior = previous < bar ? beats[previous].slice(1, beatCount).findLast(Boolean) : undefined
    slots.splice(bar, 0, prior ?? slots[previous])
    beats.splice(bar, 0, Array(beats[bar]?.length ?? 4).fill(null))
  } else { slots.splice(bar, 1); beats.splice(bar, 1) }
  // Keep all hidden bars and the even-length arrangement format.
  while (slots.length < 8) { slots.push(slots.at(-1)); beats.push(Array(4).fill(null)) }
  if (slots.length % 2) { slots.push(slots.at(-1)); beats.push(Array(beats.at(-1)?.length ?? 4).fill(null)) }
  const modulation = Array.from({length:slots.length / 2}, (_, index) => score.modulation[Math.min(index, score.modulation.length - 1)] ?? 0)
  score.slots = slots; score.beatSlots = beats; score.modulation = modulation
  score.barSettings = editBarSettings(score.barSettings ?? {}, bar, operation)
  const shiftedKeys = [...keys]
  if (operation === 'insert') shiftedKeys.splice(bar, 0, keys[sourceBar])
  else shiftedKeys.splice(bar, 1)
  const removeSection = operation === 'delete' && sections[owner].endBar - sections[owner].startBar === 1
  sections.forEach((/** @type {any} */ section, /** @type {number} */ index) => {
    section.slots = slots; section.beatSlots = beats; section.modulation = modulation
    section.barCount = count + delta
    if (index === owner) section.endBar += delta
    else if (index > owner) { section.startBar += delta; section.endBar += delta }
  })
  if (removeSection) sections.splice(owner, 1)
  const shiftTiming = (/** @type {(number|string)[]} */ values) => {
    const updated = [...values]
    if (operation === 'insert') updated.splice(bar, 0, values[sourceBar])
    else updated.splice(bar, 1)
    return updated
  }
  preserveBarTiming(score, shiftedKeys, baseKey, timing && {
    ...timing,
    meters:shiftTiming(timing.meters),
    bpms:/** @type {number[]} */ (shiftTiming(timing.bpms)),
  })
  song.melody = editBarNotes(song.melody ?? [], bar, operation)
  song.bass = editBarNotes(song.bass ?? [], bar, operation)
  const accompaniment = score.studioAccompaniment
  if (accompaniment) {
    accompaniment.backing = editBarNotes(accompaniment.backing ?? [], bar, operation)
    accompaniment.drums = editBarNotes(accompaniment.drums ?? [], bar, operation)
    if (operation === 'insert') for (let beat=0; beat<4; beat++) accompaniment.drums.push({beat:bar * 4 + beat,duration:.25,midi:0})
    accompaniment.drums.sort((/** @type {any} */ a,/** @type {any} */ b)=>a.beat-b.beat)
    if (accompaniment.drumAssignments) {
      if (operation === 'insert') {
        while (accompaniment.drumAssignments.length < bar) accompaniment.drumAssignments.push(0)
        accompaniment.drumAssignments.splice(bar, 0, 0)
      } else accompaniment.drumAssignments.splice(bar, 1)
    }
  }
  if (sheet) {
    const oldBarAt = Array.from({length:count}, (_, index) => index)
    if (operation === 'insert') oldBarAt.splice(bar, 0, -1)
    else oldBarAt.splice(bar, 1)
    remapTechniques(song, score.studioAccompaniment, oldBarAt)
    detachInheritedSheets(song, score)
  } else {
    if (accompaniment) {
      accompaniment.backingTechniques = {}
      accompaniment.drumsTechniques = {}
    }
    song.melodyTechniques = {}; song.bassTechniques = {}
    song.scorePageBreaks = editBarBreaks(song.scorePageBreaks ?? [], bar, operation)
    const detached = studioScorePages(count + delta, song.scorePageBreaks).slice(1).map(page => page.start)
    if (song.chordPageInheritance) song.chordPageInheritance = {detached}
    if (accompaniment?.backingPageInheritance) accompaniment.backingPageInheritance = {detached}
  }
  song.arrangement = JSON.stringify(score)
  return JSON.stringify(song)
}

/** @param {any} score @param {number[]} shiftedKeys @param {number} baseKey @param {BarTiming} [timing] */
function preserveBarTiming(score, shiftedKeys, baseKey, timing) {
  const {sections, modulation} = score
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
    for (const [field, values, fallback] of /** @type {const} */ ([['meter', timing.meters, timing.baseMeter], ['bpm', timing.bpms, timing.baseBpm]])) {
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
}

/** @param {any} song @param {any} score */
function detachInheritedSheets(song, score) {
  const detached = score.sections.slice(1).map((/** @type {{startBar:number}} */ section) => section.startBar)
  delete song.scorePageBreaks
  if (song.chordPageInheritance) song.chordPageInheritance = {detached}
  if (score.studioAccompaniment?.backingPageInheritance) score.studioAccompaniment.backingPageInheritance = {detached}
}

/**
 * The legacy editor stores technique references on a fixed four-bar grid.
 * Keep references only when the entire old block remains aligned. The saved notes
 * already contain the sounding content when a reference no longer fits that grid.
 * @param {any} song @param {any} accompaniment @param {number[]} oldBarAt
 */
function remapTechniques(song, accompaniment, oldBarAt) {
  /** @type {Map<number,number>} */
  const blocks = new Map()
  for (let start = 0; start < oldBarAt.length; start += 4) {
    const original = oldBarAt[start]
    if (original >= 0 && original % 4 === 0 &&
        oldBarAt.slice(start,start + 4).every((bar,index) => bar === original + index)) {
      blocks.set(original / 4, start / 4)
    }
  }
  for (const [owner, fields] of [[song, ['melodyTechniques','bassTechniques']], [accompaniment, ['backingTechniques','drumsTechniques']]]) {
    for (const field of fields) {
      if (!owner?.[field]) continue
      /** @type {Record<number,string>} */
      const techniques = owner[field]
      owner[field] = Object.fromEntries([...blocks].flatMap(([old, next]) => {
        const value = techniques[old]
        if (!value) return []
        const source = value === 'previous' ? old - 1 : pageTechniqueSource(value, old)
        if (source === undefined) return [[next, value]]
        const mapped = blocks.get(source)
        return mapped === undefined ? [] : [[next, `page:${mapped}`]]
      }))
    }
  }
}

/** @param {any} score @param {number} count */
function synchronizeSheetScores(score, count) {
  for (const section of score.sections) {
    Object.assign(section, {barCount:count, slots:score.slots, beatSlots:score.beatSlots, modulation:score.modulation})
  }
}

/**
 * @template {{beat:number,duration:number,tuplet?:number,notationSplit?:number}} T
 * @param {T[]} notes @param {number[]} newBarFor @returns {T[]}
 */
function reorderNotes(notes, newBarFor) {
  return /** @type {T[]} */ (notes.flatMap(note => {
    if (note.beat < 0 || note.beat >= newBarFor.length * 4) return [{...note}]
    const parts = []
    const end = note.beat + note.duration
    let start = note.beat
    let offset = 4 * (newBarFor[Math.floor(start / 4)] - Math.floor(start / 4))
    let point = (Math.floor(start / 4) + 1) * 4
    const {notationSplit, ...rest} = note
    while (point < end && point <= newBarFor.length * 4) {
      const bar = point / 4
      const nextOffset = 4 * ((newBarFor[bar] ?? bar) - bar)
      if (offset !== nextOffset) {
        if (note.tuplet) throw new Error('シートをまたぐ連符があるため並べ替えできません。')
        parts.push({...rest, beat:start + offset, duration:point - start})
        start = point
        offset = nextOffset
      }
      point += 4
    }
    if (!parts.length) return [{...note, beat:start + offset}]
    return [...parts, {...rest, beat:start + offset, duration:end - start}]
  }).sort((a,b) => a.beat - b.beat))
}

/** Reorder complete sheet content in a captured Studio song.
 * @param {string} json @param {number} from @param {number} to
 * @param {number[]} keys @param {number} [baseKey] @param {BarTiming} [timing]
 */
export function reorderStudioSongSheets(json, from, to, keys, baseKey = 0, timing) {
  const song = JSON.parse(json)
  const score = JSON.parse(song.arrangement)
  const sections = score.sections
  if (!Number.isInteger(from) || !Number.isInteger(to) || !sections[from] || !sections[to]) throw new Error('シートが見つかりません。')
  if (from === to) return json
  const count = sections[0].barCount
  const primary = sections[0]
  sections.splice(to, 0, sections.splice(from, 1)[0])
  const first = sections[0]
  if (!first.style && primary.style) {
    first.style = primary.style
    first.partSettings = {...primary.partSettings, ...first.partSettings}
    first.useStylePatterns ??= primary.useStylePatterns
    first.bpm ??= primary.bpm
  }
  /** @type {number[]} */
  const oldBarAt = []
  for (const section of sections) {
    const {startBar,endBar} = section
    section.startBar = oldBarAt.length
    for (let bar = startBar; bar < endBar; bar++) oldBarAt.push(bar)
    section.endBar = oldBarAt.length
  }
  const newBarFor = Array(count)
  oldBarAt.forEach((old, index) => {newBarFor[old] = index})
  score.slots = [...oldBarAt.map(old => score.slots[old]), ...score.slots.slice(count)]
  score.beatSlots = [...oldBarAt.map(old => score.beatSlots[old]), ...score.beatSlots.slice(count)]
  score.barSettings = Object.fromEntries(Object.entries(score.barSettings ?? {}).map(([bar,value]) => [newBarFor[Number(bar)] ?? bar, value]))
  song.melody = reorderNotes(song.melody ?? [], newBarFor)
  song.bass = reorderNotes(song.bass ?? [], newBarFor)
  const accompaniment = score.studioAccompaniment
  if (accompaniment) {
    accompaniment.backing = reorderNotes(accompaniment.backing ?? [], newBarFor)
    accompaniment.drums = reorderNotes(accompaniment.drums ?? [], newBarFor)
    if (accompaniment.drumAssignments?.length) {
      accompaniment.drumAssignments = [...oldBarAt.map(old => accompaniment.drumAssignments[old] ?? 0), ...accompaniment.drumAssignments.slice(count)]
    }
  }
  preserveBarTiming(score, oldBarAt.map(old => keys[old]), baseKey, timing && {
    ...timing, meters:oldBarAt.map(old => timing.meters[old]), bpms:oldBarAt.map(old => timing.bpms[old]),
  })
  synchronizeSheetScores(score, count)
  remapTechniques(song, accompaniment, oldBarAt)
  detachInheritedSheets(song, score)
  song.arrangement = JSON.stringify(score)
  return JSON.stringify(song)
}

/** Append an eight-bar sheet that inherits the first sheet’s style.
 * @param {string} json @param {number} sourceIndex @param {string} name
 * @param {{bpm?:number,meter?:number|string,key?:number}} [settings]
 */
export function appendStudioSongSheet(json, sourceIndex, name, settings = {}) {
  const song = JSON.parse(json)
  const score = JSON.parse(song.arrangement)
  const source = score.sections[sourceIndex]
  const start = score.sections[0].barCount
  const count = start + 8
  if (!source) throw new Error('シートが見つかりません。')
  const assignments = score.studioAccompaniment?.drumAssignments
  if (score.slots.length + 8 > 1024 || assignments?.length > start && assignments.length + 8 > 1000) throw new Error('これ以上シートを追加できません。')
  const {performance: _performance, style: _style, partSettings: _parts, useStylePatterns: _patterns, bpm: _bpm, ...copy} = source
  const {bpm, meter = copy.meter ?? score.beatsPerBar ?? 4, key = copy.key ?? 0} = settings
  const addedSlots = Array(8).fill('C')
  score.slots.splice(start, 0, ...addedSlots)
  score.beatSlots.splice(start, 0, ...addedSlots.map(() => Array(4).fill(null)))
  score.modulation = Array.from({length:score.slots.length / 2}, (_, block) => {
    if (block * 2 < start) return score.modulation[block] ?? 0
    if (block * 2 >= count) return score.modulation[block - 4] ?? 0
    return 0
  })
  const previousSettings = score.barSettings ?? {}
  score.barSettings = Object.fromEntries(Object.entries(previousSettings).flatMap(([bar, value]) => {
    const mapped = Number(bar) < start ? Number(bar) : Number(bar) + 8
    return mapped < score.slots.length ? [[mapped, value]] : []
  }))
  const sectionMeter = [3,4,5].includes(Number(meter)) && typeof meter === 'number' ? meter : 4
  score.barSettings[start] = {key, ...(meter === sectionMeter ? {} : {meter})}
  score.sections.push({...copy, name, startBar:start, endBar:count, advance:false, key, ...(bpm === undefined ? {} : {bpm}), meter:sectionMeter})
  for (const [owner, field] of [[song, 'melody'], [song, 'bass'], [score.studioAccompaniment, 'backing'], [score.studioAccompaniment, 'drums']]) {
    if (owner?.[field]) owner[field] = editBarNotes(owner[field], start, 'insert').map(note =>
      note.beat >= (start + 1) * 4 ? {...note, beat:note.beat + 28} : note)
  }
  if (score.studioAccompaniment) {
    score.studioAccompaniment.drums.push(...defaultDrumNotes(8).map(note => ({...note, beat:note.beat + start * 4})))
    score.studioAccompaniment.drums.sort((/** @type {{beat:number}} */ a, /** @type {{beat:number}} */ b) => a.beat - b.beat)
  }
  if (assignments?.length > start) assignments.splice(start, 0, ...Array(8).fill(0))
  synchronizeSheetScores(score, count)
  detachInheritedSheets(song, score)
  song.arrangement = JSON.stringify(score)
  return JSON.stringify(song)
}
