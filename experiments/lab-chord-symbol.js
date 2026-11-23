import { customChord } from '../dist/chord-harmony.js'

/** Translate a preset's absolute chord name into a chord-pad ID in C. @param {string} symbol */
export function presetChord(symbol) {
  if (['C','F','G'].includes(symbol)) return symbol
  const match = /^([A-G])([#♯b♭]?)(maj|△|m|dim|sus4|sus2|aug)?(add9|[679]|7?\(♭9\))?$/.exec(symbol)
  if (!match) throw new RangeError('Unknown preset chord: ' + symbol)
  const [, letter, accidental, quality, suffix] = match
  const majorExtension = (quality === 'maj' || quality === '△') && (suffix === '7' || suffix === '9')
  const extension = majorExtension ? 'maj' + suffix : suffix?.endsWith('(♭9)') ? 'b9' : quality === 'dim' && suffix === '7' ? 'dim7' : suffix || 'none'
  return customChord({root:'CDEFGAB'.indexOf(letter), alter:accidental ? ('#♯'.includes(accidental) ? 1 : 11) : 0,
    quality:quality === 'm' ? 'min' : quality && ['dim','sus4','sus2','aug'].includes(quality) ? quality : 'maj', extension})
}
