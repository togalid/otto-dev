// Browser port of PhysiGuitar's PluckedString, DelayAllpass and bass Pickup DSP.
// tintofchaos/PhysiGuitar @ 9589915, CC0-1.0.
// https://github.com/tintofchaos/PhysiGuitar/tree/9589915/DSP

// Values use the upstream plugin's normalized parameter ranges.
export const defaultBassModel = Object.freeze({
  material:1, pluck:.23, width:.5, decay:.04, damping:.08, pickup:.25,
  harmonics:false, drive:0, compression:0,
})

/** @typedef {{-readonly [K in keyof typeof defaultBassModel]: typeof defaultBassModel[K] extends boolean ? boolean : number}} BassModel */

/** @param {number} pitch @param {number} duration @param {number} tone
 * @param {BassModel} [model] */
export function renderPhysiGuitarBass(pitch, duration, tone, model = defaultBassModel) {
  const sampleRate = 24000
  const frequency = 440 * 2 ** ((pitch - 69) / 12)
  const held = Math.round(duration * sampleRate)
  const release = Math.round(.2 * sampleRate)
  const samples = new Float32Array(held + release)
  const position = Math.min(.99,Math.max(.01,model.pluck))
  const stiffness = (.0043196 + (.1570795 - .0043196) * model.material) * Math.PI ** 2 / (4 * frequency ** 2)

  for (let mode = 1; mode <= 32; mode++) {
    if (model.harmonics && mode % 2) continue
    const hz = frequency * mode * Math.sqrt(1 + (stiffness * mode) ** 2)
    if (hz >= sampleRate / 2) break
    const angle = 2 * Math.PI * hz / sampleRate
    const radius = Math.exp(-(model.decay * 8 + model.damping * .005 * 2 * Math.PI * hz) / sampleRate)
    const amplitude = 2 * Math.sin(Math.PI * mode * position) /
      ((Math.PI * mode) ** 2 * position * (1 - position))
    const pickWidth = Math.min(1, 2 / (Math.PI * model.width * .1 * mode))
    const feedback = 2 * radius * Math.cos(angle)
    let previous = amplitude * pickWidth * radius * Math.sin(angle)
    let older = 0
    for (let i = 0; i < samples.length; i++) {
      samples[i] += previous
      const next = feedback * previous - radius ** 2 * older
      older = previous
      previous = next
    }
  }

  const delay = sampleRate * model.pickup / frequency
  const integerDelay = Math.floor(delay)
  const fraction = delay - integerDelay
  const allpass = (1 - fraction) / (1 + fraction)
  const ring = new Float32Array(integerDelay + 1)
  const omega = 2 * Math.PI * (900 + 2000 * tone) / sampleRate
  const alpha = Math.sin(omega) / (2 * 5.4)
  const b = (1 - Math.cos(omega)) / 2
  // Preserve the upstream bass pickup's feedback coefficient.
  const feedback = 2 * Math.cos(omega) * omega
  let priorDelayInput = 0, priorDelayOutput = 0
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0
  let peak = 0
  for (let i = 0; i < samples.length; i++) {
    const input = samples[i]
    ring[i % ring.length] = input
    const delayInput = ring[(i + 1) % ring.length]
    const delayOutput = allpass * (delayInput - priorDelayOutput) + priorDelayInput
    priorDelayInput = delayInput
    priorDelayOutput = delayOutput
    const x = input - delayOutput
    const y = (b * (x + 2 * x1 + x2) + feedback * y1 - (1 - alpha) * y2) / (1 + alpha)
    x2 = x1
    x1 = x
    y2 = y1
    y1 = y
    const attack = 1 - .01 ** (i / (.025 * sampleRate))
    const tail = i < held ? 1 : .01 ** ((i - held) / release) * (samples.length - 1 - i) / release
    samples[i] = y * attack * tail
    peak = Math.max(peak, Math.abs(samples[i]))
  }
  if (peak > 0) for (let i = 0; i < samples.length; i++) samples[i] *= .75 / peak
  applyBassEffects(samples,sampleRate,model)
  return {samples,sampleRate}
}


// Parallel saturation keeps the dry fundamental. The compressor follows
// each pluck's envelope and smooths gain over the attack and release.
/** @param {Float32Array} samples @param {number} sampleRate @param {BassModel} model */
function applyBassEffects(samples,sampleRate,{drive,compression}) {
  if (!drive && !compression) return
  const inputGain = 1 + drive * 7
  const attack = Math.exp(-1/(sampleRate*.008))
  const release = Math.exp(-1/(sampleRate*.1))
  const threshold = .24
  const ratio = 1 + 5*compression
  let envelope = 0
  for (let i=0;i<samples.length;i++) {
    const dry = samples[i]
    const wet = Math.tanh(dry*inputGain)*.75
    const signal = dry + (wet-dry)*drive*.7
    const peak = Math.abs(signal)
    const smoothing = peak > envelope ? attack : release
    envelope = peak + smoothing*(envelope-peak)
    const gain = envelope > threshold ? (threshold/envelope)**(1-1/ratio) : 1
    samples[i] = signal*gain
  }
}

export const defaultElectricBass = Object.freeze({...defaultBassModel, brightness:.8})

/** @typedef {BassModel & {brightness:number}} ElectricBassSettings */

/** @param {unknown} value @returns {ElectricBassSettings} */
export function readElectricBass(value) {
  /** @type {ElectricBassSettings} */
  const settings = {...defaultElectricBass}
  if (!value || typeof value !== 'object') return settings
  for (const key of /** @type {(keyof ElectricBassSettings)[]} */ (Object.keys(settings))) {
    const input = Reflect.get(value,key)
    if (key === 'harmonics') {
      if (typeof input === 'boolean') settings.harmonics = input
    } else if (typeof input === 'number' && Number.isFinite(input)) {
      settings[key] = Math.min(1,Math.max(0,input))
    }
  }
  return settings
}
