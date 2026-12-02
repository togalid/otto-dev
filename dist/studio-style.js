import { readElectricBass } from './physiguitar-bass.js'
import { chordChoices, recordedChord } from './chord-harmony.js'

export const studioPitchRange = {
  melody: {min: 36, max: 97},
  bass: {min: 24, max: 60},
  backing: {min: 24, max: 96},
  drums: {min: 0, max: 7},
}

/** @typedef {{beat:number, duration:number, midi:number, role?:'R', backingTechnique?:'hold'|'strumUp'|'strumDown'|'arpeggio'|'arpeggioDown', unpitched?:boolean, notationSplit?:number, tuplet?:3|5|6|7|9|11, tupletRest?:number, tupletPitches?:Array<number|null>}} StudioNote */

/** @param {number} bars @returns {StudioNote[]} */
export function defaultDrumNotes(bars) {
  return Array.from({length:bars * 4}, (_, beat) => ({beat, duration:.25, midi:0}))
}

/** Fill empty measures with the default kick pattern, preserving authored notes.
 * @param {StudioNote[]} notes @param {number} bars @returns {StudioNote[]}
 */
export function fillEmptyDrumBars(notes, bars) {
  const occupied = new Set(notes.filter(note => note.beat >= 0).map(note => Math.floor(note.beat / 4)))
  return [...notes, ...defaultDrumNotes(bars).filter(note => !occupied.has(Math.floor(note.beat / 4)))].sort((a,b) => a.beat - b.beat)
}

/** @returns {(StudioNote[]|null)[]} */
export function defaultDrumPatterns() {
  return [Array.from({length:4}, (_, beat) => ({beat, duration:.25, midi:0})), null, null, null]
}

/**
 * @param {unknown} notes
 * @param {{min:number, max:number}} range
 * @returns {notes is StudioNote[]}
 */
function validNotes(notes, {min, max}) {
  return Array.isArray(notes) && notes.every(note =>
    note && Number.isFinite(note.beat) && note.beat >= -4 &&
    Number.isFinite(note.duration) && note.duration > 0 &&
    Number.isInteger(note.midi) && note.midi >= min && note.midi <= max)
}

const pageNumber = /^(0|[1-9][0-9]{0,2})$/
const accompanimentTechniques = ['straight8', 'straight4', 'straight16', 'offbeat', 'support_hold']

/** @param {string|undefined} technique @param {number} page */
export function pageTechniqueSource(technique, page) {
  if (!technique?.startsWith('page:')) return undefined
  const source = technique.slice(5)
  if (pageNumber.test(source) && Number(source) !== page) return Number(source)
}

/** @param {unknown} value @param {boolean} [accompaniment] @returns {value is Record<number,string>} */
function validPageTechniques(value, accompaniment = false) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const techniques = /** @type {Record<number,string>} */ (value)
  if (!Object.entries(techniques).every(([page, technique]) =>
    pageNumber.test(page) && typeof technique === 'string' &&
    (technique === 'none' || technique === 'custom' || pageTechniqueSource(technique, Number(page)) !== undefined ||
      accompaniment && (accompanimentTechniques.includes(technique) || technique === 'previous' && page !== '0')))) return false
  for (const key of Object.keys(techniques)) {
    let page = /** @type {number|undefined} */ (Number(key))
    const visited = new Set()
    while (page !== undefined) {
      if (visited.has(page)) return false
      visited.add(page)
      page = techniques[page] === 'previous' ? page - 1 : pageTechniqueSource(techniques[page], page)
    }
  }
  return true
}

/** @param {unknown} value @returns {value is {detached:number[]}} */
function validPageInheritance(value) {
  if (!value || typeof value !== 'object') return false
  const detached = /** @type {{detached?:unknown}} */ (value).detached
  return Array.isArray(detached) && detached.length <= 1024 &&
    detached.every(bar => Number.isInteger(bar) && bar >= 1 && bar < 1024)
}

/** @param {unknown} value */
export function decodeStudioAccompaniment(value) {
  if (value === undefined) return {backing:[], drums:[]}
  const {backing, drums, drumScore, drumPatterns, drumAssignments, pickupChord, backingTechniques, drumsTechniques, backingPageInheritance} = /** @type {{backing?:unknown, drums?:unknown, drumScore?:unknown, drumPatterns?:unknown, drumAssignments?:unknown, pickupChord?:unknown, backingTechniques?:unknown, drumsTechniques?:unknown, backingPageInheritance?:unknown}} */ (value ?? {})
  if (!validNotes(backing, studioPitchRange.backing) || !validNotes(drums, studioPitchRange.drums)) {
    throw new Error('Invalid Studio accompaniment')
  }
  if (!backing.every(note => note.backingTechnique === undefined || ['hold','strumUp','strumDown','arpeggio','arpeggioDown'].includes(note.backingTechnique))) throw new Error('Invalid backing technique')
  if (drumScore !== undefined && typeof drumScore !== 'boolean') throw new Error('Invalid drum score flag')
  if (drumPatterns !== undefined && (!Array.isArray(drumPatterns) || drumPatterns.length !== 4 ||
      !drumPatterns.every(pattern => pattern === null || validNotes(pattern, studioPitchRange.drums) &&
        pattern.every(note => note.beat >= 0 && note.beat < 4 && note.beat + note.duration <= 4)))) {
    throw new Error('Invalid drum patterns')
  }
  if (drumAssignments !== undefined && (!Array.isArray(drumAssignments) || drumAssignments.length > 1000 || !drumAssignments.every(value => Number.isInteger(value) && value >= 0 && value < 4))) throw new Error('Invalid drum assignments')
  if (pickupChord !== undefined && pickupChord !== null && !(typeof pickupChord === 'string' && (recordedChord(pickupChord) || chordChoices.some(({id}) => id === pickupChord)))) throw new Error('Invalid pickup chord')
  if (backingTechniques !== undefined && !validPageTechniques(backingTechniques, true)) throw new Error('Invalid backing techniques')
  if (backingPageInheritance !== undefined && !validPageInheritance(backingPageInheritance)) throw new Error('Invalid backing page inheritance')
  if (drumsTechniques !== undefined && !validPageTechniques(drumsTechniques)) throw new Error('Invalid drum techniques')
  return {
    backing, drums,
    ...(drumScore === undefined ? {} : {drumScore}),
    ...(backingTechniques === undefined ? {} : {backingTechniques}),
    ...(backingPageInheritance === undefined ? {} : {backingPageInheritance}),
    ...(drumsTechniques === undefined ? {} : {drumsTechniques}),
    ...(pickupChord === undefined ? {} : {pickupChord:/** @type {string|null} */ (pickupChord)}),
    ...(drumPatterns === undefined ? {} : {drumPatterns}),
    ...(drumAssignments === undefined ? {} : {drumAssignments}),
  }
}

/** @param {string} json */
export function decodeStudioStyle(json) {
  const {arrangement, melody, bass = [], bassAccent, bassTechniques, melodyTechniques, scorePageBreaks, studioSheets, chordPageInheritance, chordNotation, showChordNumbers, electricBass} = JSON.parse(json)
  const validRhythm = (/** @type {StudioNote} */ note, /** @type {{min:number,max:number}} */ range) =>
    (note.tuplet === undefined || [3, 5, 6, 7, 9, 11].includes(note.tuplet)) &&
    (note.tupletRest === undefined || (Number.isInteger(note.tupletRest) && note.tuplet !== undefined && note.tupletRest >= 0 && note.tupletRest < note.tuplet)) &&
    (note.tupletPitches === undefined || (note.tuplet !== undefined &&
      Array.isArray(note.tupletPitches) && note.tupletPitches.length === note.tuplet &&
      note.tupletPitches.every(pitch => pitch === null || (Number.isInteger(pitch) && pitch >= range.min && pitch <= range.max)))) &&
    (note.notationSplit === undefined || (Number.isFinite(note.notationSplit) && note.notationSplit > 0 && note.notationSplit < note.duration))
  if (typeof arrangement !== 'string' ||
      !validNotes(melody, studioPitchRange.melody) ||
      !melody.every(note => validRhythm(note, studioPitchRange.melody) && (note.unpitched === undefined || typeof note.unpitched === 'boolean')) ||
      !validNotes(bass, studioPitchRange.bass) ||
      !bass.every(note => validRhythm(note, studioPitchRange.bass) && (note.role === undefined || note.role === 'R')) ||
      (bassTechniques !== undefined && !validPageTechniques(bassTechniques, true)) ||
      (melodyTechniques !== undefined && !validPageTechniques(melodyTechniques)) ||
      (scorePageBreaks !== undefined && (!Array.isArray(scorePageBreaks) || scorePageBreaks.length > 1023 || scorePageBreaks.some(bar => !Number.isInteger(bar) || bar < 1 || bar >= 1024))) ||
      (studioSheets !== undefined && studioSheets !== true) ||
      (chordPageInheritance !== undefined && !validPageInheritance(chordPageInheritance)) ||
      (bassAccent !== undefined && bassAccent !== 'front' && bassAccent !== 'back')) {
    throw new Error('Invalid Studio style')
  }
  return {
    arrangement, melody, bass,
    ...(studioSheets === true ? {studioSheets: /** @type {const} */ (true)} : {}),
    ...(electricBass === undefined ? {} : {electricBass:readElectricBass(electricBass)}),
    ...(typeof showChordNumbers === 'boolean' ? {showChordNumbers} : {}),
    ...(['chord','number','roman'].includes(chordNotation) ? {chordNotation: /** @type {'chord'|'number'|'roman'} */ (chordNotation)} : {}),
    ...(chordPageInheritance === undefined ? {} : {chordPageInheritance: {detached: /** @type {number[]} */ ([...new Set(chordPageInheritance.detached)])}}),
    ...(scorePageBreaks === undefined ? {} : {scorePageBreaks: /** @type {number[]} */ ([...new Set(scorePageBreaks)].sort((a, b) => a - b))}),
    ...(melodyTechniques === undefined ? {} : {melodyTechniques}),
    ...(bassTechniques === undefined ? {} : {bassTechniques}),
    ...(bassAccent === undefined ? {} : {bassAccent:/** @type {'front'|'back'} */ (bassAccent)}),
  }
}

/**
 * Resolve reusable patterns into the existing song-wide note format.
 * Unedited B–D patterns inherit A; an explicitly empty pattern stays silent.
 * @param {StudioNote[]} notes
 * @param {(StudioNote[]|null)[]} patterns
 * @param {number[]} assignments
 * @param {number} barCount
 * @returns {(StudioNote & {velocity:number})[]|undefined}
 */
export function drumPlaybackNotes(notes, patterns, assignments, barCount) {
  if (!patterns.some(pattern => pattern !== null)) {
    return notes.length ? notes.map(note => ({...note, velocity:.8})) : undefined
  }
  const result = notes.filter(note => note.beat < 0).map(note => ({...note, velocity:.8}))
  for (let bar = 0; bar < barCount; bar++) {
    const pattern = resolveDrumPattern(patterns, assignments[bar] ?? 0)
    if (!pattern) {
      for (const note of notes) if (note.beat >= bar * 4 && note.beat < (bar + 1) * 4) result.push({...note, velocity:.8})
      continue
    }
    for (const note of pattern) result.push({...note, beat:bar * 4 + note.beat, velocity:.8})
  }
  return result.sort((a,b) => a.beat - b.beat)
}

/** @param {(StudioNote[]|null)[]} patterns @param {number} index */
export function resolveDrumPattern(patterns, index) {
  return patterns[index] ?? (index === 0 ? null : patterns[0]) ?? null
}
