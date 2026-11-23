// Both slots can take any role. Defaults leave the piano's moving middle voice free.
export const backingLayers = [
  {id:'backing-2', label:'バッキング 2', voice:'strings', role:'answer', gain:.34},
  {id:'backing-3', label:'バッキング 3', voice:'bell', role:'chime', gain:.23},
]

export const backingRoles = [
  {id:'answer', label:'内声で応答'},
  {id:'chime', label:'高音で句読点'},
  {id:'stabs', label:'裏拍で刻む'},
  {id:'pad', label:'和音を支える'},
]

/** @param {number[]} notes @param {number} target */
function nearestVoice(notes, target) {
  return notes.map(note => target + ((note - target + 126) % 12) - 6)
    .reduce((best, note) => Math.abs(note - target) < Math.abs(best - target) ? note : best)
}

/**
 * @param {Pick<import('../dist/audio.js').Instrument,'playAt'>} instrument
 * @param {string} role
 * @param {number} bar
 * @param {{beat:number,notes:number[]}[]} harmony
 * @param {number} startTime
 * @param {number} secondsPerBeat
 */
export function playBackingLayer(instrument, role, bar, harmony, startTime, secondsPerBeat) {
  for (const [index, chord] of harmony.entries()) {
    if (!chord.notes.length) continue
    const end = harmony[index + 1]?.beat ?? 4
    /** @param {number} beat @param {number} length @param {number[]} pitches @param {number} velocity */
    function sound(beat, length, pitches, velocity) {
      if (beat < chord.beat || beat >= end) return
      instrument.playAt([...new Set(pitches)], startTime + beat * secondsPerBeat,
        Math.min(length, end - beat) * secondsPerBeat, velocity)
    }
    const near = (/** @type {number} */ pitch) => nearestVoice(chord.notes, pitch)
    if (role === 'answer') {
      // An answering line in the second half of each two-bar call; open out in bars 5–8.
      if (bar % 2 === 0) {
        sound(bar % 8 === 0 ? 0 : 1.5, 1.75, [near(bar % 8 < 4 ? 59 : 64)], .68)
      } else {
        sound(.5, 1.25, [near(65)], .74)
        sound(2, .85, [near(62)], .63)
        sound(3, .78, [near(58)], .60)
      }
    } else if (role === 'chime') {
      if (bar % 4 === 0) sound(0, .45, [near(84)], .78)
      if (bar % 4 === 2) sound(2.5, .32, [near(81)], .68)
      if (bar % 4 === 3) {
        sound(2.5, .22, [near(79)], .58)
        sound(3, .45, [near(84)], .72)
      }
    } else if (role === 'stabs') {
      for (const beat of [.5, 1.5, 2.5, 3.5]) sound(beat, .2, [near(58), near(65)], .72)
    } else if (role === 'pad') {
      sound(chord.beat, end - chord.beat, [near(55), near(64)], .66)
    }
  }
}
