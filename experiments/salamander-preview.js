const pianoSamples = new Map([[57, 'A3'], [60, 'C4'], [63, 'Ds4'], [66, 'Fs4']].map(([pitch, file]) =>
  [Number(pitch), `./samples/salamander/${file}.mp3`]))

/** @param {BaseAudioContext} context @param {ReadonlyMap<number,string>} [sampleFiles] @param {number} [gain] @param {AudioNode} [output] */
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
    /** @param {number} multiplier @param {number} time */
    setLevel(multiplier, time = context.currentTime) {
      level.gain.setTargetAtTime(multiplier, time, .015)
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
    /** @param {number[]} notes @param {number} time @param {number} length @param {number} [velocity] @param {{offset?:number,attack?:number,release?:number,lowpass?:number}} [envelopeOptions] */
    playAt(notes, time, length, velocity = 1, envelopeOptions = {}) {
      const {offset = 0, attack = 0, release = .16, lowpass} = envelopeOptions
      if (buffers.size !== sampleFiles.size) return
      for (const note of notes) {
        const pitch = pitches.reduce((best, candidate) => Math.abs(candidate - note) < Math.abs(best - note) ? candidate : best)
        const buffer = buffers.get(pitch)
        if (!buffer) continue
        const source = context.createBufferSource()
        const envelope = context.createGain()
        source.buffer = buffer
        source.playbackRate.value = 2 ** ((note - pitch) / 12)
        const filter = lowpass === undefined ? undefined : context.createBiquadFilter()
        if (filter && lowpass !== undefined) {
          filter.type = 'lowpass'
          filter.frequency.value = lowpass
          filter.Q.value = .5
          source.connect(filter).connect(envelope)
        } else source.connect(envelope)
        envelope.connect(level)
        envelope.gain.setValueAtTime(attack ? 0 : gain * velocity, time)
        if (attack) envelope.gain.linearRampToValueAtTime(gain * velocity, time + Math.min(attack, length))
        envelope.gain.setValueAtTime(gain * velocity, time + length)
        envelope.gain.linearRampToValueAtTime(0, time + length + release)
        voices.add(source)
        source.onended = () => {
          voices.delete(source)
          source.disconnect()
          filter?.disconnect()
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
