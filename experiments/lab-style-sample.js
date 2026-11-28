const touhouPiano = Array.from({length:8}, (_, pulse) => [pulse / 2,.41,pulse % 2 ? .59 : .78,[0,1,2,1][pulse % 4]])
/** @param {number} pulse */
function pianoTurn(pulse) {
  return touhouPiano.flatMap((note, index) => index === pulse
    ? [[note[0],.19,.64,note[3]],[note[0] + .25,.17,.54,2]]
    : [note])
}
export const touhouPattern = {
  bpm:158,
  chords:[[57,60,65],[59,62,67],[57,60,64],[57,60,64],[57,62,65],[57,60,65],[56,59,62,64],[57,60,64]],
  roots:[41,43,45,45,38,41,40,45],
  backing:touhouPiano,
  backingByBar:[pianoTurn(1),[[0,.41,.55,0],...touhouPiano.slice(1)],touhouPiano,touhouPiano,touhouPiano,pianoTurn(3),touhouPiano,touhouPiano],
  bass:[[0,0,.4],[1,7,.38],[2,12,.39],[3,7,.38],[4,0,.4],[5,7,.38],[6,12,.39],[7,7,.38]],
  melody: /** @type {import('./lab-phrase-arrange.js').Note[][]} */ ([
    // C changes from the fifth of F to a suspension over G, resolving to B.
    [[0,72,1.5,false,.93], [1.5,74,.5,false,.76], [2,77,1,false,.96],
      [3,76,.5,false,.79], [3.5,72,.5,false,.76]],
    [[0,72,1,false,.86], [1,71,1.5,false,.91], [2.5,74,.5,false,.80],
      [3,76,.5,false,.84], [3.5,77,.5,false,.85]],
    [[0,76,1,false,.94], [1,74,.5,false,.80], [1.5,72,.5,false,.75],
      [2,76,1,false,.90], [3,77,.5,false,.81], [3.5,76,.5,false,.75]],
    [[0,72,1.5,false,.94], [1.5,71,.5,false,.73], [2,69,1.5,false,.88]],
    // Return higher, then stretch the peak across two beats.
    [[0,77,1.5,false,.94], [1.5,79,.5,false,.78], [2,81,1,false,.98],
      [3,79,.5,false,.77], [3.5,77,.5,false,.85]],
    [[0,77,.5,false,.88], [.5,79,.5,false,.82], [1,84,2,false,1],
      [3,83,.5,false,.73], [3.5,81,.5,false,.80]],
    [[0,80,1,false,.95], [1,76,.5,false,.80], [1.5,74,.5,false,.77],
      [2,71,1,false,.87], [3,69,.5,false,.77], [3.5,68,.5,false,.83]],
    [[0,69,2,false,.96], [2,72,.5,false,.78], [2.5,71,.5,false,.74], [3,69,.78,false,.87]],
  ]),
  kicks:[0,3,4,7], snares:[2,6],
}
export const touhouVoices = {voice:'lead-romantic-brass', backing:'salamander', drums:'black-pearl', bass:'electric', drumFeel:'straight', backingFeel:'straight', bassFeel:'straight'}
export const touhouChords = ['F', 'G', 'Am', 'Am', 'Dm', 'F', 'E7', 'Am']

/** @typedef {{pulse:number, sound:string, velocity:number, duration?:number, pitch?:number}} StyleDrumHit */

/** @param {{kicks:number[], snares:number[], kicksByBar?:number[][], snaresByBar?:number[][], hatsByBar?:number[][], openHatsByBar?:number[][], percussionByBar?:StyleDrumHit[][]}} pattern @param {boolean} touhou @param {number} bar */
export function styleDrums(pattern, touhou, bar) {
  /** @type {StyleDrumHit[]} */
  const hits = [
    ...(pattern.kicksByBar?.[bar] ?? pattern.kicks).map(pulse => ({pulse, sound:'kick', velocity:.9, duration:undefined})),
    ...(pattern.snaresByBar?.[bar] ?? pattern.snares).map(pulse => ({pulse, sound:'snare', velocity:.88, duration:undefined})),
    ...(pattern.hatsByBar?.[bar] ?? [0,1,2,3,4,5,6,7]).map(pulse => {
      const open = pattern.openHatsByBar?.[bar]?.includes(pulse) ?? (touhou ? bar >= 4 && pulse % 2 === 0 : pulse === 7)
      return {pulse, sound:'hat', velocity:pulse % 2 ? .41 : .62,
        duration:open ? .22 : .07}
    }),
  ]
  hits.push(...(pattern.percussionByBar?.[bar] ?? []))
  if (touhou && bar === 3) {
    hits.push({pulse:7, sound:'snare', velocity:.57, duration:undefined},
      {pulse:7.5, sound:'snare', velocity:.76, duration:undefined})
  }
  return hits
}

// Positions and gates are in quarter-note beats.
const loungeComp = [
  [[.75,.21,.67],[1.5,.22,.81],[2.75,.34,.69]],
  [[0,.70,.73],[1.75,.14,.52],[2.5,.36,.81],[3.25,.18,.61]],
  [[.5,.28,.77],[1.5,.19,.62],[2.75,.35,.78]],
  [[.5,.32,.74],[2,.66,.68],[3.5,.16,.80],[3.75,.15,.57]],
]

/** @param {string} technique @param {number} bar @param {(beat:number)=>{notes:number[]}} harmonyAt */
export function compingEvents(technique, bar, harmonyAt) {
  const stabs = technique === 'offbeat'
    ? [[.5,.19,.80],[1.5,.16,.64],[2.5,.19,.78],[3.5,.16,.66]]
    : loungeComp[bar % loungeComp.length]
  return stabs.map(([beat,length,velocity]) => {
    const notes = harmonyAt(beat).notes
    return {beat,length,velocity,notes:notes.slice(length < .25 ? -2 : -3)}
  })
}

/** @typedef {{beat:number,length:number,velocity:number,notes:number[]}} BackingEvent */
/** @param {{backing:number[][], backingTechnique?:string, backingByBar?:number[][][], backingNotesByBar?:BackingEvent[][]}} pattern @param {boolean} touhou @param {(beat:number)=>{root:number,notes:number[]}} harmonyAt */
export function styleBacking(pattern, touhou, harmonyAt, bar = 0) {
  const authoredNotes = pattern.backingNotesByBar?.[bar]
  if (authoredNotes) return authoredNotes
  const fifths = pattern.backingTechnique === 'power-chord'
  const shells = pattern.backingTechnique === 'guitar-shell'
  const cityCut = pattern.backingTechnique === 'city-pop-cut'
  if (pattern.backingTechnique && !fifths && !shells && !cityCut) return compingEvents(pattern.backingTechnique, bar, harmonyAt)
  const order = [0, 1, 2, 1]
  return (pattern.backingByBar?.[bar] ?? pattern.backing).map(([beat, length, velocity, chordTone, rootInterval], step) => {
    const harmony = harmonyAt(beat)
    if (fifths && rootInterval !== undefined) {
      const root = harmony.root + 12 + rootInterval
      return {beat, length, velocity, notes:[root, root + 7]}
    }
    if (cityCut) {
      // Favor the third and seventh (or sixth) and leave the low strings to the bass.
      const relative = harmony.notes.map(note => (note - harmony.root + 120) % 12)
      const colors = [4,3,5,11,10,9,7,0,2].filter(interval => relative.includes(interval))
      const first = colors[0]
      const second = colors.find(interval => [3,4,5,7,8,9].includes((interval - first + 12) % 12))
      const notes = [first,second].filter(interval => interval !== undefined)
        .map(interval => 59 + ((harmony.root + interval - 59 + 120) % 12)).sort((a,b) => a-b)
      return {beat,length,velocity,notes}
    }
    if (shells) {
      // Let the bass supply the root. Compact guide tones keep the strum out of its range.
      const intervals = harmony.notes.map(note => (note - harmony.root + 120) % 12)
      const preferred = [4,3,5,2,10,11,7,6,8,9,0].filter(interval => intervals.includes(interval))
      const notes = preferred.slice(0,2).map(interval => 57 + ((harmony.root + interval - 57 + 120) % 12))
      return {beat, length, velocity, notes:notes.length ? notes.sort((a,b) => a-b) : harmony.notes.slice(-2)}
    }
    const notes = fifths ? [harmony.root + 12, harmony.root + 19] : harmony.notes
    return {beat, length, velocity, notes:chordTone !== undefined ? [notes[chordTone % notes.length]] : touhou ? [notes[order[step % order.length] % notes.length]] : notes}
  })
}

/** @param {{bass:number[][], bassByBar?:number[][][]}} pattern @param {string|null} style @param {number} bar @param {(beat:number)=>{root:number}} harmonyAt @param {number} nextRoot */
export function styleBass(pattern, style, bar, harmonyAt, nextRoot) {
  const line = (pattern.bassByBar?.[bar] ?? pattern.bass).map(([pulse, interval, length, velocity, slideFromInterval]) => {
    const root = harmonyAt(pulse / 2).root
    let pitch = root + interval
    if (pulse === 7 && style === 'soul') pitch = nextRoot - 1
    if (pulse === 7 && style === 'touhou' && (bar === 3 || bar === 7)) pitch = nextRoot + 2
    const note = [pulse, pitch, length]
    if (velocity !== undefined) note.push(velocity)
    if (slideFromInterval !== undefined) note.push(root + slideFromInterval)
    return note
  })
  return line
}
