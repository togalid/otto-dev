export const chorusVolume = .32

// Zero-based bars and quarter-note beats where a preset brings in a backing voice.
/** @type {Record<string, {voice:string, unison?:boolean, threePart?:boolean, velocityScale?:number, accents:Record<number, number[]>}>} */
const chorusPresets = {
  'neo-shibuya': {voice:'lead-bowed', velocityScale:.48, accents:{5:[2.5],6:[3]}},
  'hello-project-units': {voice:'lead-marimba', unison:true, velocityScale:.52, accents:{2:[0,.5,1.5,2],3:[2.5],6:[0,.5,1.5,2],7:[2.5]}},
  'punk-rock-1970s': {voice:'lead-bowed', unison:true, velocityScale:.6, accents:{4:[0,.5,2],5:[0,1.5,2],6:[0,.5,2],7:[0,1.5,2]}},
  'southern-rock-1970s': {voice:'lead-bowed', velocityScale:.56, accents:{4:[0,3.5],5:[1.5]}},
  'power-pop-1970s': {voice:'lead-bowed', velocityScale:.71, accents:{4:[0,1.5,3.5],5:[.5,1.5],6:[0,3.5]}},
  'acoustic-folk-duo': {voice:'lead-bowed', accents:{4:[0,1,2,3], 6:[0,1,2,3]}},
  'theater-idol-pop': {voice:'lead-bowed', unison:true, velocityScale:.6, accents:{4:[0,.5,1.5], 5:[0,2], 6:[0,.5,1.5], 7:[0,1.5]}},
  'male-group-pop-2000s': {voice:'lead-bowed', accents:{4:[0,2], 5:[0,2], 6:[0,2], 7:[0,2]}},
  'west-coast-soft-rock-1970s': {voice:'lead-bowed', velocityScale:.68, accents:{4:[0,3.5], 5:[1.5], 6:[0,3.5]}},

  'vocal-j-rnb': {voice:'lead-bowed', threePart:true, velocityScale:.72, accents:{2:[0],4:[0,2],5:[0,2.5],6:[0,2.5],7:[0]}},
  'hime-trance': {voice:'lead-glass', accents:{4:[1], 5:[1], 6:[0,3], 7:[0]}},
  'idol-kayo': {voice:'lead-bowed', accents:{4:[0,3.5], 5:[1.5], 6:[0]}},
  'chakuuta-jpop': {voice:'lead-bowed', accents:{4:[2], 6:[2], 7:[0]}},
  'late-night-anime': {voice:'lead-glass', accents:{5:[0], 6:[2], 7:[0]}},
  'ive-game-song': {voice:'lead-pulse', velocityScale:.62, accents:{4:[0], 5:[0], 6:[1.5], 7:[0]}},
  'akiba-denpa': {voice:'lead-glass', threePart:true, velocityScale:.62, accents:{3:[1,3,3.5], 4:[1], 5:[1], 6:[1.5], 7:[1,3,3.5]}},
  'japan-technopop-1980s': {voice:'lead-glass', unison:true, velocityScale:.58, accents:{0:[2.5,3,3.5], 1:[2.5,3,3.5], 2:[2.5,3,3.5], 3:[2.5,3.5], 4:[2.5,3,3.5], 5:[2.5,3,3.5], 6:[2.5,3,3.5], 7:[2.5,3.5]}},
  'british-beat-1960s': {voice:'lead-bowed', velocityScale:.62, accents:{4:[1], 5:[1], 6:[0], 7:[2]}},
  'disco-1970s': {voice:'lead-bowed', velocityScale:.56, accents:{4:[1.5], 5:[1], 6:[1.5], 7:[2]}},
  'shichi-ju-kayo-1970s': {voice:'lead-bowed', velocityScale:.58, accents:{4:[1], 6:[1.5], 7:[2]}},
  'early-hip-hop-1980s': {voice:'lead-pulse', unison:true, velocityScale:.52, accents:{3:[2], 7:[1,3]}},
  'eighties-pop-funk-1980s': {voice:'lead-bowed', threePart:true, velocityScale:.58, accents:{4:[1], 5:[1], 6:[1], 7:[1,2]}},
  'jpop-million-drama-1990s': {voice:'lead-bowed', velocityScale:.62, accents:{4:[0], 5:[1], 6:[0], 7:[2]}},
  'anime-hero-rock-1990s': {voice:'lead-pulse', unison:true, velocityScale:.62, accents:{3:[2], 4:[0], 5:[0], 6:[0], 7:[0,2]}},
  'being-pop-rock': {voice:'lead-bowed', threePart:true, velocityScale:.60, accents:{4:[0,2], 5:[0,2], 6:[0,2], 7:[0]}},
  'shibuya-kei': {voice:'lead-bowed', velocityScale:.52, accents:{4:[1.5], 5:[2], 6:[1.5], 7:[2]}},
  'hello-project-disco': {voice:'lead-pulse', unison:true, velocityScale:.56, accents:{1:[3,3.5], 3:[3,3.5], 4:[1,3,3.5], 5:[1,3,3.5], 6:[0,2], 7:[3,3.5]}},
  'komuro-dance-pop': {voice:'lead-glass', velocityScale:.58, accents:{4:[0], 5:[0], 6:[0], 7:[0]}},
  'visual-kei-rock': {voice:'lead-bowed', velocityScale:.60, accents:{4:[0], 5:[0], 6:[0], 7:[0]}},
  'melodic-punk': {voice:'lead-pulse', unison:true, velocityScale:.58, accents:{4:[0,2], 5:[0,2], 6:[0,2], 7:[0]}},
  'late-90s-j-rnb': {voice:'lead-bowed', threePart:true, velocityScale:.62, accents:{4:[2], 5:[1.5], 6:[1.5], 7:[1.75]}},
  'britpop-uk-rock-1990s': {voice:'lead-bowed', unison:true, velocityScale:.62, accents:{4:[0,2], 5:[0,2], 6:[1.5], 7:[0,2]}},
  'late-90s-teen-pop-1990s': {voice:'lead-bowed', threePart:true, velocityScale:.64, accents:{4:[0,2], 5:[0,2], 6:[0,2], 7:[0,2]}},
  'late-90s-j-idol-pop-1990s': {voice:'lead-pulse', unison:true, velocityScale:.58, accents:{4:[0,2], 5:[1.5], 6:[0,2], 7:[0,2]}},
  'yakousei-net-pop-2020s': {voice:'lead-glass', velocityScale:.56, accents:{3:[2.5], 4:[1.5], 5:[1.5], 6:[0,2], 7:[1]}},
  'streaming-jpop-2020s': {voice:'lead-bowed', threePart:true, velocityScale:.58, accents:{4:[0,2], 5:[2], 6:[1.5], 7:[2]}},
  'kpop-y2k-garage-2020s': {voice:'lead-bowed', threePart:true, velocityScale:.60, accents:{4:[1.5], 5:[2], 6:[0,2], 7:[2]}},
  'global-synth-bedroom-pop-2020s': {voice:'lead-bowed', velocityScale:.58, accents:{4:[0,2], 5:[0,2], 6:[0,2], 7:[2]}},
  'gakumas-hybrid-pop': {voice:'lead-glass', threePart:true, velocityScale:.56, accents:{3:[2], 4:[1.5], 5:[2], 6:[1.5], 7:[1]}},
  'urban-jpop-citypop-revival-2010s': {voice:'lead-bowed', threePart:true, velocityScale:.56, accents:{4:[1.5], 5:[2], 6:[0,2], 7:[2]}},
  'festival-jrock-2010s': {voice:'lead-pulse', unison:true, velocityScale:.58, accents:{4:[0,2], 5:[0,2], 6:[0,2], 7:[0,2]}},
  'global-funk-pop-2010s': {voice:'lead-bowed', threePart:true, velocityScale:.58, accents:{4:[0,2], 5:[0,2], 6:[0,2], 7:[2]}},
}

/** @param {string|null} style */
export function chorusPreset(style) {
  return style && Object.hasOwn(chorusPresets, style) ? chorusPresets[style] : undefined
}

/**
 * @param {ReturnType<typeof chorusPreset>} preset
 * @param {string} technique
 * @param {number} bar
 * @param {number} beat
 * @param {number} pitch
 * @param {number} length Length of the source note in beats
 * @param {number[]} chord Bass and upper notes of the active harmony
 */
export function chorusPitches(preset, technique, bar, beat, pitch, length, chord) {
  if (technique === '1') {
    if (length < .75) return []
  } else if (preset) {
    const tolerance = preset.unison && technique === '0' ? 1e-6 : .26
    if (!preset.accents[bar]?.some(accent => Math.abs(beat - accent) < tolerance)) return []
  } else if (bar % 4 !== 3 || length < .75) return []

  if (technique === '0' && preset?.unison) return [pitch]

  // Prefer a close chord tone below the lead. Omit the line if the voicing
  // would jump too far, and keep the lower pair clear of semitone clashes.
  const pitchClass = (/** @type {number} */ midi) => ((midi % 12) + 12) % 12
  const chordTones = new Set(chord.map(pitchClass))
  const upper = [3, 4, 5, 7].map(interval => pitch - interval)
    .find(note => note >= 48 && chordTones.has(pitchClass(note)))
  if (upper === undefined) return []
  const presetThreePart = technique === '0' && preset?.threePart
  if (technique !== '2' && !presetThreePart) return [upper]
  if (presetThreePart) {
    const lower = [7, 8, 9, 10, 11, 13, 14, 15].map(interval => pitch - interval)
      .find(note => note >= 48 && upper - note >= 3 && pitchClass(note) !== pitchClass(upper) && chordTones.has(pitchClass(note)))
    return lower === undefined ? [upper] : [lower, upper]
  }
  const lower = [7, 8, 9, 10].map(interval => pitch - interval)
    .find(note => note >= 48 && upper - note >= 3 && chordTones.has(pitchClass(note)))
  return lower === undefined ? [upper] : [lower, upper]
}
