// AudioWorkletGlobalScope provides these globals.
const scope = /** @type {typeof globalThis & {
  AudioWorkletProcessor: new () => {port:MessagePort},
  currentFrame:number,
  registerProcessor:(name:string, processor:typeof CompositionCapture) => void
}} */ (globalThis)

class CompositionCapture extends scope.AudioWorkletProcessor {
  /** @param {{processorOptions:{start:number,length:number}}} options */
  constructor({processorOptions:{start,length}}) {
    super()
    this.start = start
    this.channels = [new Float32Array(length), new Float32Array(length)]
  }

  /** @param {Float32Array[][]} inputs @param {Float32Array[][]} outputs */
  process([input], [output]) {
    const frame = scope.currentFrame
    const end = this.start + this.channels[0].length
    const available = Math.min(output[0].length, end - frame)
    for (let i = 0; i < this.channels.length; i++) {
      const samples = input[i]
      const from = Math.max(0, this.start - frame)
      if (samples && available > from)
        this.channels[i].set(samples.subarray(from, available), frame + from - this.start)
    }
    if (frame + available < end) return true
    this.port.postMessage(this.channels, this.channels.map(channel => channel.buffer))
    return false
  }
}

scope.registerProcessor('otto-composition-capture', CompositionCapture)
