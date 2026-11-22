import {studioScorePages} from './studio-score-pages.js'

/** @typedef {import('./progression.js').Section} Section */
/** @typedef {import('./progression.js').BarSettings} BarSettings */

/**
 * Convert legacy independent sections to a chronological whole-song score.
 * @param {Section[]} sections
 */
export function migrateSongSections(sections) {
  if (sections.length === 0) return []
  if (sections.every(section => section.startBar !== undefined && section.endBar !== undefined)) {
    return shareScore(sections, sections[0])
  }

  const slots = /** @type {string[]} */ ([])
  const beatSlots = /** @type {(string|null)[][]} */ ([])
  const modulation = /** @type {number[]} */ ([])
  const ranges = sections.map(section => {
    const startBar = slots.length
    const count = section.barCount ?? section.slots.length
    for (let bar = 0; bar < count; bar++) {
      slots.push(section.slots[bar])
      beatSlots.push([...(section.beatSlots[bar] ?? [null, null, null, null])])
      if ((slots.length - 1) % 2 === 0) modulation.push(section.modulation[Math.floor(bar / 2)] ?? 0)
    }
    return {...section, startBar, endBar: slots.length}
  })
  const barCount = slots.length
  const capacity = Math.max(8, barCount + barCount % 2)
  while (slots.length < capacity) {
    slots.push(slots.at(-1) ?? 'C')
    beatSlots.push([null, null, null, null])
  }
  while (modulation.length < capacity / 2) modulation.push(0)
  return shareScore(ranges, {slots, beatSlots, modulation, barCount})
}

/**
 * @param {Section[]} sections
 * @param {Pick<Section, 'slots' | 'beatSlots' | 'modulation' | 'barCount'>} score
 */
function shareScore(sections, {slots, beatSlots, modulation, barCount = slots.length}) {
  return sections.map(section => ({...section, slots, beatSlots, modulation, barCount, advance:false}))
}

/**
 * Use the restored global part controls for sections from files that lack part settings.
 * @param {Section[]} sections
 * @param {NonNullable<Section['partSettings']>} fallbackParts
 */
export function restoreSongSections(sections, fallbackParts) {
  return migrateSongSections(sections).map(section => {
    section.partSettings ??= {...fallbackParts}
    return section
  })
}

/** @param {Iterable<string|undefined>} existing */
export function nextStudioSheetName(existing) {
  const used = new Set(existing)
  for (let index = 1; ; index++) {
    let name = ''
    for (let digit = index; digit > 0; digit = Math.floor((digit - 1) / 26)) {
      name = String.fromCharCode(65 + (digit - 1) % 26) + name
    }
    if (!used.has(name)) return name
  }
}

/**
 * Lift an existing score view into editable song ranges. Explicit source
 * ranges remain boundaries so their playback settings stay attached.
 * @param {Section[]} sections
 * @param {NonNullable<Section['partSettings']>} fallbackParts
 * @param {number[]} breaks
 * @param {boolean} [authored]
 * @param {Record<number,BarSettings>} [barSettings]
 * @returns {Section[]}
 */
export function restoreStudioSheets(sections, fallbackParts, breaks, authored = false, barSettings = {}) {
  const restored = restoreSongSections(sections, fallbackParts)
  const count = restored.at(-1)?.endBar ?? 0
  const boundaries = new Set(studioScorePages(count, breaks).map(range => range.start))
  const usedNames = new Set(restored.map(section => section.name))
  return restored.flatMap(section => {
    const start = section.startBar ?? 0
    const end = section.endBar ?? count
    const points = authored ? [start] : [start, ...[...boundaries].filter(bar => bar > start && bar < end)]
    return points.map((bar, index) => {
      const name = (index === 0 && section.name) || nextStudioSheetName(usedNames)
      usedNames.add(name)
      if (bar !== start) {
        // A new explicit range otherwise resets earlier tempo, meter and key
        // overrides that were still in effect at this point in the old score.
        const inherited = /** @type {BarSettings} */ ({})
        for (const field of /** @type {const} */ (['bpm', 'meter', 'key'])) {
          if (section[field] === undefined) continue
          for (let previous = bar - 1; previous >= start; previous--) {
            const value = barSettings[previous]?.[field]
            if (value === undefined) continue
            Object.assign(inherited, {[field]: value})
            break
          }
        }
        if (Object.keys(inherited).length) barSettings[bar] = {...inherited, ...barSettings[bar]}
      }
      return {
        ...section, name, startBar: bar, endBar: points[index + 1] ?? end,
        partSettings: {...fallbackParts, ...section.partSettings},
        ...(section.backingExpression && {backingExpression: {...section.backingExpression}}),
        ...(section.backingSteps && {backingSteps: section.backingSteps.map(step => ({...step}))}),
      }
    })
  })
}
