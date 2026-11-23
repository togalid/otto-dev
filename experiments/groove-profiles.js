// Beat offsets and relative velocities derived from the Groove MIDI Dataset v1.0.0.
export const grooveProfiles = {
  "rock": {
    takes: 187,
    parts: {
      kick: [[-0.0146, 1.077], [-0.0062, 0.964], [0.0187, 1.032], [-0.0188, 0.884], [-0.0188, 1.087], [-0.0083, 0.907], [0.0083, 1.013], [-0.0188, 0.881]],
      snare: [[0.0062, 0.665], [-0.0104, 0.676], [-0.0063, 1.134], [-0.0083, 0.829], [-0.0042, 0.901], [0.0125, 0.75], [-0.0083, 1.122], [-0.0187, 0.91]],
      hat: [[-0.0083, 1.007], [-0.0104, 0.946], [-0.0167, 1.114], [0.0021, 0.948], [-0.0187, 0.99], [-0.0062, 0.96], [-0.0125, 1.056], [-0.0062, 0.948]],
    },
  },
  "funk": {
    takes: 36,
    parts: {
      kick: [[-0.0167, 1.106], [-0.0333, 0.884], [-0.0083, 1.033], [-0.0229, 0.685], [-0.0146, 0.963], [-0.0312, 0.983], [-0.0188, 1.188], [-0.0208, 0.846]],
      snare: [[-0.0437, 0.345], [-0.025, 0.834], [-0.0083, 1.332], [-0.0292, 0.592], [-0.0344, 0.577], [-0.0333, 0.856], [-0.0104, 1.286], [-0.0188, 1.036]],
      hat: [[-0.0167, 0.971], [-0.0208, 0.906], [-0.0146, 1.196], [-0.0125, 0.836], [-0.0167, 0.913], [-0.0208, 1.095], [-0.0146, 1.017], [-0.0146, 1.033]],
    },
  },
  "funk/purdieshuffle": {
    takes: 1,
    parts: {
      kick: [[-0.0292, 1.126], [0.1292, 1.062], [0, 1], [0.1125, 0.95], [0, 1], [0.1667, 1], [0, 1], [0.1229, 0.824]],
      snare: [[0, 1], [0.1729, 0.326], [-0.0083, 0.395], [0.1927, 0.427], [-0.0062, 1.601], [0.1521, 0.891], [-0.0083, 1.102], [0.1396, 0.509]],
      hat: [[-0.0156, 1.096], [0.1354, 0.72], [-0.0094, 1.113], [0.1375, 0.471], [-0.0146, 1.319], [0.1604, 0.593], [-0.0104, 1.133], [0.1521, 0.577]],
    },
  },
}

/** @param {string} style @param {string} part @param {number} pulse */
export function grooveAt(style, part, pulse) {
  if (style !== 'rock' && style !== 'funk' && style !== 'funk/purdieshuffle') return {beat:pulse / 2, strength:1}
  const kind = part === 'kick' || part === 'snare' ? part : 'hat'
  const profile = grooveProfiles[style].parts[kind]
  const step = Math.floor(pulse)
  const amount = pulse - step
  const [fromOffset, fromStrength] = profile[step % 8]
  const [toOffset, toStrength] = profile[(step + 1) % 8]
  const offset = fromOffset + (toOffset - fromOffset) * amount
  const strength = fromStrength + (toStrength - fromStrength) * amount
  return {beat:Math.max(0, pulse / 2 + offset), strength}
}
