export const chorusVolume = .32

// Zero-based bars and quarter-note beats where a preset brings in a backing voice.
/** @type {Record<string, {voice:string, accents:Record<number, number[]>}>} */
const chorusPresets = {
  'hime-trance': {voice:'lead-glass', accents:{4:[1], 5:[1], 6:[0,3], 7:[0]}},
  'idol-kayo': {voice:'lead-bowed', accents:{4:[1], 5:[1], 6:[2], 7:[2]}},
  'chakuuta-jpop': {voice:'lead-bowed', accents:{4:[2], 6:[2], 7:[0]}},
  'late-night-anime': {voice:'lead-glass', accents:{5:[0], 6:[2], 7:[0]}},
  'ive-game-song': {voice:'lead-pulse', accents:{4:[1.5], 5:[0], 7:[1.5]}},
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
    if (!preset.accents[bar]?.some(accent => Math.abs(beat - accent) < .26)) return []
  } else if (bar % 4 !== 3 || length < .75) return []

  // Prefer a close chord tone below the lead. Omit the line if the voicing
  // would jump too far, and keep the lower pair clear of semitone clashes.
  const pitchClass = (/** @type {number} */ midi) => ((midi % 12) + 12) % 12
  const chordTones = new Set(chord.map(pitchClass))
  const upper = [3, 4, 5, 7].map(interval => pitch - interval)
    .find(note => note >= 48 && chordTones.has(pitchClass(note)))
  if (upper === undefined) return []
  if (technique !== '2') return [upper]
  const lower = [7, 8, 9, 10].map(interval => pitch - interval)
    .find(note => note >= 48 && upper - note >= 3 && chordTones.has(pitchClass(note)))
  return lower === undefined ? [upper] : [lower, upper]
}
