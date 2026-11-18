// Faust's STK WaveGuide Commuted Piano, compiled with Faust 2.90.19.
// DSP source and license are included beside the WASM in vendor/.
const sampleRate = 32000
const blockSize = 128
// Parameter and state offsets from the compiler's dsp-meta.json.
const stateBytes = 2023624
const param = {frequency:133052,gain:135140,gate:135124,brightness:134568,reverb:235324,detuning:133212,hardness:135404,stiffness:133048}

export const defaultPianoSettings = Object.freeze({hardness:.3, stiffness:.1, detuning:1, reverb:.42})
/** @typedef {{hardness:number,stiffness:number,detuning:number,reverb:number}} PianoSettings */

/** @typedef {{memory:WebAssembly.Memory,init:(dsp:number,rate:number)=>void,
 * instanceClear:(dsp:number)=>void,setParamValue:(dsp:number,index:number,value:number)=>void,
 * compute:(dsp:number,count:number,inputs:number,outputs:number)=>void}} PianoDSP */

/** @param {BufferSource} bytes */
export async function createFaustPiano(bytes) {
  const {instance} = await WebAssembly.instantiate(bytes,{env:{
    _atan2f:Math.atan2,_cosf:Math.cos,_expf:Math.exp,_logf:Math.log,
    _powf:Math.pow,_sinf:Math.sin,_tanf:Math.tan,
  }})
  const dsp = /** @type {PianoDSP} */ (/** @type {unknown} */ (instance.exports))
  const leftOffset = stateBytes + 8
  const rightOffset = leftOffset + blockSize*4
  const extra = rightOffset + blockSize*4 - dsp.memory.buffer.byteLength
  if (extra > 0) dsp.memory.grow(Math.ceil(extra/65536))
  const pointers = new Int32Array(dsp.memory.buffer,stateBytes,2)
  pointers.set([leftOffset,rightOffset])
  const left = new Float32Array(dsp.memory.buffer,leftOffset,blockSize)
  const right = new Float32Array(dsp.memory.buffer,rightOffset,blockSize)
  dsp.init(0,sampleRate)

  /** @param {number} pitch @param {number} seconds @param {number} brightness @param {number} velocity @param {PianoSettings} [settings] */
  function render(pitch,seconds,brightness,velocity,settings=defaultPianoSettings) {
    dsp.instanceClear(0)
    dsp.setParamValue(0,param.frequency,440*2**((pitch-69)/12))
    dsp.setParamValue(0,param.gain,velocity)
    dsp.setParamValue(0,param.brightness,brightness)
    for (const key of /** @type {const} */ (['hardness','stiffness','detuning','reverb']))
      dsp.setParamValue(0,param[key],Math.max(0,Math.min(key === 'stiffness' ? .5 : 1,settings[key])))
    const held = Math.max(1,Math.round(seconds*sampleRate))
    const tail = Math.round((settings.reverb > 0 ? .9 : .22)*sampleRate)
    const samples = new Float32Array(held+tail)
    /** @param {number} start @param {number} end @param {number} gate */
    function segment(start,end,gate) {
      dsp.setParamValue(0,param.gate,gate)
      for (let offset=start;offset<end;offset+=blockSize) {
        const count = Math.min(blockSize,end-offset)
        dsp.compute(0,count,0,stateBytes)
        for (let i=0;i<count;i++) {
          const index = offset+i
          const fade = Math.min(1,(samples.length-1-index)/480)
          samples[index] = (left[i]+right[i])*.5*fade
        }
      }
    }
    segment(0,held,1)
    segment(held,samples.length,0)
    return {samples,sampleRate}
  }
  return render
}

/** @type {ReturnType<typeof createFaustPiano>|undefined} */
let loading
export function loadFaustPiano() {
  loading ??= fetch(new URL('./vendor/faust-stk-piano.wasm',import.meta.url))
    .then(response=>{
      if (!response.ok) throw new Error('ピアノ音源を読み込めませんでした。')
      return response.arrayBuffer()
    })
    .then(createFaustPiano)
    .catch(error=>{loading = undefined; throw error})
  return loading
}
