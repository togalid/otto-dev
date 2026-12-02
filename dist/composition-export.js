import { drumPitches, encodeMidiTracks } from './midi-export.js'
import { partMeter } from './tone-engine.js'

/** @typedef {import('./composition-accompaniment.js').CompositionEvent} CompositionEvent */
/** @typedef {import('./midi-export.js').Part} Part */
/** @typedef {import('./midi-export.js').Note} Note */

/** @param {CompositionEvent[]} events @param {number} barBeats @param {number} secondsPerBeat */
export function compositionMidi(events, barBeats, secondsPerBeat) {
  /** @type {Map<Part, Note[]>} */
  const tracks = new Map()
  for (const event of events) {
    const time = event.beat * secondsPerBeat
    /** @param {Part} part @param {number} pitch @param {number} length @param {number} velocity @param {number} [slide] */
    function add(part, pitch, length, velocity, slide) {
      const notes = tracks.get(part) ?? []
      notes.push({time, pitch, length, velocity, slide})
      tracks.set(part, notes)
    }
    if (event.kind === 'melody' && event.note.midi !== null) {
      add('melody', event.note.midi, event.note.length * secondsPerBeat * .85, .85)
    } else if (event.kind === 'keys') {
      for (const pitch of event.note.notes) add('chord', pitch, event.note.duration * secondsPerBeat, event.note.level ?? 1)
    } else if (event.kind === 'bass') {
      add('bass', event.note.midi, event.note.duration * secondsPerBeat, event.note.velocity ?? .8, event.note.slideFrom)
    } else if (event.kind === 'drum') {
      const {sound, duration = .12, velocity = .8} = event.hit
      add('drums', sound === 'hat' && duration >= .2 ? 46 : drumPitches.get(sound) ?? 45, duration, velocity)
    }
  }
  const barSeconds = barBeats * secondsPerBeat
  const measures = [0,1].map(bar => ({bar, time:bar * barSeconds, bpm:60 / secondsPerBeat, meter:barBeats}))
  return encodeMidiTracks(Array.from(tracks, ([part, notes]) =>
    ({part, performance:{notes, measures, end:2 * barSeconds}})), 0, 2)
}

/** @param {AudioContext} context @param {AbortSignal} signal */
export async function prepareCompositionMp3(context, signal) {
  const [{Mp3Encoder}] = await Promise.all([
    import('./vendor/lamejs.js'),
    context.audioWorklet.addModule(new URL('./composition-capture.js', import.meta.url)),
  ])
  signal.throwIfAborted()

  /** @param {number} start @param {number} duration */
  return async (start, duration) => {
    const rate = context.sampleRate
    const length = Math.ceil(duration * rate)
    const node = new AudioWorkletNode(context, 'otto-composition-capture', {
      channelCount:2, channelCountMode:'explicit', outputChannelCount:[2],
      processorOptions:{start:Math.round(start * rate), length},
    })
    const inputs = /** @type {const} */ (['melody','chord','bass','drum']).map(part => partMeter(context, part))
    /** @type {[Float32Array<ArrayBuffer>, Float32Array<ArrayBuffer>]} */
    let pcm
    try {
      pcm = await new Promise((resolve, reject) => {
        const abort = () => reject(signal.reason)
        signal.addEventListener('abort', abort, {once:true})
        node.port.onmessage = event => { signal.removeEventListener('abort', abort); resolve(event.data) }
        node.onprocessorerror = () => { signal.removeEventListener('abort', abort); reject(new Error('Audio capture failed')) }
        for (const input of inputs) input.connect(node)
        node.connect(context.destination)
      })
    } finally {
      for (const input of inputs) input.disconnect(node)
      node.disconnect()
      node.port.close()
    }
    signal.throwIfAborted()
    const targetRate = rate === 48000 ? rate : 44100
    if (rate !== targetRate) {
      const offline = new OfflineAudioContext(2, Math.ceil(duration * targetRate), targetRate)
      const original = offline.createBuffer(2, length, rate)
      pcm.forEach((channel, i) => original.copyToChannel(channel, i))
      const source = offline.createBufferSource()
      source.buffer = original
      source.connect(offline.destination)
      source.start()
      const converted = await offline.startRendering()
      pcm = [converted.getChannelData(0), converted.getChannelData(1)]
    }
    signal.throwIfAborted()
    const encoder = new Mp3Encoder(2, targetRate, 192)
    /** @type {BlobPart[]} */
    const chunks = []
    for (let offset = 0; offset < pcm[0].length; offset += 1152) {
      const [left, right] = pcm.map(channel =>
        Int16Array.from(channel.subarray(offset, offset + 1152), value =>
          Math.round(Math.max(-1, Math.min(1, value)) * 32767)))
      chunks.push(encoder.encodeBuffer(left, right))
    }
    chunks.push(encoder.flush())
    return new Blob(chunks, {type:'audio/mpeg'})
  }
}

/** @param {Blob} blob @param {string} name */
export function downloadComposition(blob, name) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = name
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 30_000)
}
