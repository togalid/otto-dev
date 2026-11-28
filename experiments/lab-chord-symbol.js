import { customChord, orderedSlashShapes, rootPitch } from '../dist/chord-harmony.js'

/** Translate a preset's absolute chord name into a chord-pad ID in C. @param {string} symbol @returns {string} */
export function presetChord(symbol) {
  if (['C','F','G'].includes(symbol)) return symbol
  const slash = /^([^/]+)\/([A-G])([#♯b♭]?)$/.exec(symbol)
  if (slash) {
    const [, upper, bass, accidental] = slash
    const root = 'CDEFGAB'.indexOf(bass)
    const alter = accidental ? ('#♯'.includes(accidental) ? 1 : 11) : 0
    const bassId = customChord({root,alter,quality:'maj',extension:'none'})
    const interval = (rootPitch(presetChord(upper)) - rootPitch(bassId) + 12) % 12
    const upperSeventh = /^[A-G][#♯b♭]?(m|maj|△)?7$/.exec(upper)
    if (!upperSeventh) throw new RangeError('Unknown preset chord: ' + symbol)
    const quality = upperSeventh[1]
    const shape = quality === 'm' ? 'min7' : quality ? 'maj7' : 'dom7'
    const extension = `pad_${interval}_${shape}`
    if (orderedSlashShapes.has(extension)) return customChord({root,alter,quality:'slash',extension})
    throw new RangeError('Unknown preset chord: ' + symbol)
  }
  const match = /^([A-G])([#♯b♭]?)(maj|△|m|dim|sus4|sus2|aug)?(add9|[679]|7?\(♭9\))?$/.exec(symbol)
  if (!match) throw new RangeError('Unknown preset chord: ' + symbol)
  const [, letter, accidental, quality, suffix] = match
  const majorExtension = (quality === 'maj' || quality === '△') && (suffix === '7' || suffix === '9')
  const extension = majorExtension ? 'maj' + suffix : suffix?.endsWith('(♭9)') ? 'b9' : quality === 'dim' && suffix === '7' ? 'dim7' : suffix || 'none'
  return customChord({root:'CDEFGAB'.indexOf(letter), alter:accidental ? ('#♯'.includes(accidental) ? 1 : 11) : 0,
    quality:quality === 'm' ? 'min' : quality && ['dim','sus4','sus2','aug'].includes(quality) ? quality : 'maj', extension})
}
