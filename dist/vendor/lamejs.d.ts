export class Mp3Encoder {
  constructor(channels: number, sampleRate: number, kbps: number)
  encodeBuffer(left: Int16Array, right?: Int16Array): Int8Array<ArrayBuffer>
  flush(): Int8Array<ArrayBuffer>
}
