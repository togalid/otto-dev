const pianoSamples = new Map([[57, 'A3'], [60, 'C4'], [63, 'Ds4'], [66, 'Fs4']].map(([pitch, file]) =>
  [Number(pitch), `./samples/salamander/${file}.mp3`]))

/** @param {AudioContext} context @param {ReadonlyMap<number,string>} [sampleFiles] @param {number} [gain] @param {AudioNode} [output] */
export function createSalamanderPreview(context, sampleFiles = pianoSamples, gain = .24, output = context.destination) {
  const level = context.createGain()
  level.connect(output)
  const pitches = [...sampleFiles.keys()]
  /** @type {Map<number, AudioBuffer>} */
  const buffers = new Map()
  /** @type {Set<AudioBufferSourceNode>} */
  const voices = new Set()
  /** @type {Promise<void>|undefined} */
  let loading
  return {
    /** @param {number} multiplier */
    setLevel(multiplier) {
      level.gain.setTargetAtTime(multiplier, context.currentTime, .015)
    },
    ready() {
      loading ??= Promise.all([...sampleFiles].map(async ([pitch, file]) => {
        const response = await fetch(new URL(file, import.meta.url))
        if (!response.ok) throw new Error('サンプルを読み込めませんでした。')
        buffers.set(pitch, await context.decodeAudioData(await response.arrayBuffer()))
      })).then(() => {}).catch(error => {
        loading = undefined
        throw error
      })
      return loading
    },
    /** @param {number[]} notes @param {number} time @param {number} length @param {number} [velocity] @param {{offset?:number,release?:number}} [envelopeOptions] */
    playAt(notes, time, length, velocity = 1, envelopeOptions = {}) {
      const {offset = 0, release = .16} = envelopeOptions
      if (buffers.size !== sampleFiles.size) return
      for (const note of notes) {
        const pitch = pitches.reduce((best, candidate) => Math.abs(candidate - note) < Math.abs(best - note) ? candidate : best)
        const buffer = buffers.get(pitch)
        if (!buffer) continue
        const source = context.createBufferSource()
        const envelope = context.createGain()
        source.buffer = buffer
        source.playbackRate.value = 2 ** ((note - pitch) / 12)
        source.connect(envelope).connect(level)
        envelope.gain.setValueAtTime(gain * velocity, time)
        envelope.gain.setValueAtTime(gain * velocity, time + length)
        envelope.gain.linearRampToValueAtTime(0, time + length + release)
        voices.add(source)
        source.onended = () => {
          voices.delete(source)
          source.disconnect()
          envelope.disconnect()
        }
        source.start(time, offset)
        source.stop(time + length + release)
      }
    },
    silence() {
      for (const voice of voices) voice.stop()
      voices.clear()
    },
  }
}
