/** @param {AudioContext} context @param {AudioNode} [destination] */
export function createBackingEffects(context, destination = context.destination) {
  const input = context.createGain()
  const output = context.createGain()
  output.gain.value = 0
  output.connect(destination)

  const compressor = context.createDynamicsCompressor()
  compressor.threshold.value = -23
  compressor.ratio.value = 4
  compressor.attack.value = .009
  compressor.release.value = .16
  const compDry = context.createGain()
  const compWet = context.createGain()
  const compressed = context.createGain()
  input.connect(compDry).connect(compressed)
  input.connect(compressor).connect(compWet).connect(compressed)

  const drive = context.createWaveShaper()
  drive.curve = Float32Array.from({length:2049}, (_, index) => Math.tanh((index / 1024 - 1) * 4) * .43)
  drive.oversample = '2x'
  const driveTone = context.createBiquadFilter()
  driveTone.type = 'lowpass'
  driveTone.frequency.value = 4200
  const driveDry = context.createGain()
  const driveWet = context.createGain()
  const voice = context.createGain()
  compressed.connect(driveDry).connect(voice)
  compressed.connect(drive).connect(driveTone).connect(driveWet).connect(voice)
  voice.connect(output)

  const delay = context.createDelay(1)
  delay.delayTime.value = .32
  const delaySend = context.createGain()
  const feedback = context.createGain()
  feedback.gain.value = .28
  voice.connect(delaySend).connect(delay).connect(output)
  delay.connect(feedback).connect(delay)

  const reverb = context.createConvolver()
  const length = Math.floor(context.sampleRate * 1.45)
  const impulse = context.createBuffer(2, length, context.sampleRate)
  for (let channel = 0; channel < impulse.numberOfChannels; channel++) {
    const samples = impulse.getChannelData(channel)
    for (let index = 0; index < length; index++)
      samples[index] = (Math.random() * 2 - 1) * (1 - index / length) ** 3
  }
  reverb.buffer = impulse
  const reverbSend = context.createGain()
  voice.connect(reverbSend).connect(reverb).connect(output)

  const controls = {compDry, compWet, driveDry, driveWet, delaySend, reverbSend, output}
  for (const node of [compWet, driveWet, delaySend, reverbSend]) node.gain.value = 0
  /** @param {keyof typeof controls} name @param {number} value */
  function gain(name, value) {
    controls[name].gain.setTargetAtTime(value, context.currentTime, .012)
  }
  let volume = 1
  let enabledOutput = false
  return {
    input,
    /** @param {{comp:boolean,drive:boolean,delay:boolean,reverb:boolean,delayMix?:number,reverbMix?:number}} enabled */
    set(enabled) {
      gain('compDry', enabled.comp ? 0 : 1)
      gain('compWet', enabled.comp ? 1 : 0)
      gain('driveDry', enabled.drive ? 0 : 1)
      gain('driveWet', enabled.drive ? 1 : 0)
      gain('delaySend', enabled.delay ? (enabled.delayMix ?? .27) : 0)
      gain('reverbSend', enabled.reverb ? (enabled.reverbMix ?? .25) : 0)
    },
    /** @param {number} beatSeconds */
    tempo(beatSeconds) {
      delay.delayTime.setTargetAtTime(beatSeconds * .75, context.currentTime, .03)
    },
    /** @param {boolean} active */
    active(active) {
      enabledOutput = active
      gain('output', active ? volume : 0)
    },
    /** @param {number} level */
    setLevel(level) {
      volume = level
      if (enabledOutput) gain('output', volume)
    },
  }
}
