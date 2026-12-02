import { createSalamanderPreview } from './salamander-preview.js'

const strokeDirectory = './samples/backing-guitar/recorded-comparison/'
export const recordedStrokes = new Map([[45, strokeDirectory+'am.wav'], [50, strokeDirectory+'dm.wav'], [0, strokeDirectory+'mute.wav']])

/** @param {BaseAudioContext} context @param {string} id @param {AudioNode} [output] */
export function sampledBacking(context, id, output) {
  const guitarFiles = new Map([[57,'a3'], [60,'c4'], [64,'e4'], [67,'g4']].map(([pitch, note]) =>
    [Number(pitch), `./samples/backing-guitar/${id === 'recorded-strums' ? 'black' : id}/${note}.wav`]))
  if (id === 'recorded-strums') {
    // Short, dark side reflections leave the direct pick attack in the centre.
    const room = context.createGain()
    const destination = output ?? context.destination
    room.gain.value = .96
    room.connect(destination)
    const reflected = context.createBiquadFilter()
    reflected.type = 'highpass'
    reflected.frequency.value = 220
    room.connect(reflected)
    const damping = context.createBiquadFilter()
    damping.frequency.value = 3600
    reflected.connect(damping)
    for (const [seconds, pan, gain] of [[.014,-.83,.23],[.027,.83,.19]]) {
      const delay = context.createDelay(.05)
      delay.delayTime.value = seconds
      const level = context.createGain()
      level.gain.value = gain
      const side = context.createStereoPanner()
      side.pan.value = pan
      damping.connect(delay).connect(level).connect(side).connect(destination)
    }
    const strings = createSalamanderPreview(context, new Map([[45, strokeDirectory+'a5.wav']]), .27, room)
    const strokes = createSalamanderPreview(context, recordedStrokes, .25, room)
    return {...strings, strokes,
      ready:async () => { await Promise.all([strings.ready(), strokes.ready()]) },
      silence:() => { strings.silence(); strokes.silence() },
      setLevel:/** @param {number} level @param {number} [time] */ (level, time) => { strings.setLevel(level, time); strokes.setLevel(level, time) },
    }
  }
  return id === 'salamander' ? createSalamanderPreview(context, undefined, undefined, output)
    : id === 'akwf'
      ? createSalamanderPreview(context, new Map([55, 60, 65, 70].map(pitch => [pitch, `./samples/akwf/${pitch}.mp3`])), .19, output)
      : createSalamanderPreview(context, guitarFiles, .19, output)
}

/** @param {string} id */
export const isSampledLabLead = id => id === 'salamander' || id === 'black'

/** @param {BaseAudioContext} context @param {string} id @param {AudioNode} output @param {number} pianoGain */
export function sampledLabLead(context, id, output, pianoGain = .24) {
  if (id === 'salamander') return createSalamanderPreview(context, undefined, pianoGain, output)
  const guitar = sampledBacking(context, id, output)
  return {...guitar,
    playAt: /** @type {typeof guitar.playAt} */ ((notes, time, duration, velocity) =>
      guitar.playAt(notes, time, duration, velocity, {offset:.018, attack:.003, release:.045})),
  }
}

/** @param {AudioContext} context @param {AudioNode} output */
export function createRecordedGuitarAmp(context, output) {
  function channel() {
    const input = context.createBiquadFilter()
    input.type = 'highpass'
    input.frequency.value = 95
    const drive = context.createWaveShaper()
    drive.oversample = '2x'
    drive.curve = Float32Array.from({length:2049}, (_, i) => Math.tanh(7 * (i / 1024 - 1)) / 6.5)
    const speaker = context.createBiquadFilter()
    speaker.frequency.value = 5100
    const pan = context.createStereoPanner()
    input.connect(drive).connect(speaker).connect(pan).connect(output)
    return {input, pan}
  }

  const main = channel()
  const side = channel()
  const recorded = sampledBacking(context, 'recorded-strums', main.input)
  const second = sampledBacking(context, 'black', side.input)
  return {
    recorded,
    second,
    /** @param {number} time @param {boolean} wide */
    position(time, wide) {
      main.pan.pan.setTargetAtTime(wide ? -.68 : 0, time, .012)
      side.pan.pan.setTargetAtTime(.73, time, .012)
      recorded.setLevel(wide ? .79 : 1, time)
      second.setLevel(.4, time)
    },
    silence() {
      main.pan.pan.cancelScheduledValues(context.currentTime)
      side.pan.pan.cancelScheduledValues(context.currentTime)
      recorded.silence()
      second.silence()
    },
  }
}

/** @param {AudioContext} context @param {string} id @param {AudioNode} [output] */
export function sampledBass(context, id, output) {
  const files = id === 'akwf-sub'
    ? new Map([36, 41, 46, 51].map(pitch => [pitch, `./samples/akwf-bass/${pitch}.wav`]))
    : new Map([[36,'./samples/big-little-bass/c2.wav'], [40,'./samples/big-little-bass/e2.wav'],
      [43,'./samples/big-little-bass/g2.wav'], [45,'./samples/big-little-bass/a2.wav']])
  return createSalamanderPreview(context, files, id === 'akwf-sub' ? .3 : .32, output)
}

/** @param {string|null} style */
export const drivenGuitar = style => style === 'mixture-rock' || style === 'seishun-punk'

/** @param {ReturnType<typeof sampledBacking>} player @param {string} guitar @param {string|null} style @param {number[]} notes @param {number} stroke @param {number} time @param {number} duration @param {number} velocity @param {boolean} sustain @param {number} [release] @param {number[]} [chord] */
export function playGuitarStroke(player, guitar, style, notes, stroke, time, duration, velocity, sustain, release, chord = notes) {
  if (style === 'japan-city-pop-1980s' && guitar === 'green') {
    const strings = stroke % 2 ? [...notes].reverse() : notes
    strings.forEach((note, i) => player.playAt([note], time + i * .005, duration,
      velocity * .88, {attack:.004, lowpass:4200, release:.033}))
    return
  }
  if ('strokes' in player && notes.length > 1) {
    const root = notes[0] % 12
    const intervals = chord.map(note => (note - root + 120) % 12)
    const minor = intervals.includes(3) && intervals.every(interval => [0,3,7].includes(interval))
    if (stroke % 2 && duration < .09) {
      player.strokes.playAt([0], time, duration, velocity * 4, {release:.018})
      return
    }
    const pitch = 45 + ((root - 9 + 18) % 12) - 6
    const strum = minor ? player.strokes : player
    strum.playAt([pitch], time, duration, velocity, {release:.035})
    return
  }
  // The Black multisamples have a quiet ~21 ms lead-in before the pick transient.
  const downstroke = style === 'punk-rock-1970s'
  const tight = downstroke || style === 'mixture-rock' || style === 'hard-rock-early-metal'
  const clipped = tight || style === 'funk-1970s' || style === 'post-punk-new-wave-1970s'
  const offset = tight && guitar === 'black' ? .018 : 0
  const disco = style === 'hello-project-disco'
  const spread = disco ? .006 : tight ? .003 : guitar === 'acoustic-guitar' ? .017 : .012
  const strings = !downstroke && stroke % 2 ? [...notes].reverse() : notes
  strings.forEach((note, i) => player.playAt([note], time + i * spread,
    sustain ? duration : Math.min(.16, duration), velocity, {offset, attack:disco ? .005 : undefined, lowpass:disco ? 3500 : undefined,
      release:release ?? (disco ? .038 : clipped && duration < .3 ? .035 : .16)}))
}
