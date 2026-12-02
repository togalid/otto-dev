import {getTimbre} from '../dist/timbres.js'

/** @param {Element|null} host
 * @param {{label:string,min:number,max:number,step:number,unit:string,get:()=>number,set:(value:number)=>void}} field
 * @param {()=>void} [apply] */
export function mountToneRange(host, {label,min,max,step,unit,get,set}, apply) {
  const control = document.createElement('label')
  control.className = 'tone-envelope-control'
  const name = document.createElement('span')
  name.textContent = label
  const input = document.createElement('input')
  Object.assign(input, {type:'range', min, max, step})
  input.setAttribute('aria-label', label)
  const output = document.createElement('output')
  output.setAttribute('aria-hidden', 'true')
  function render() {
    input.value = String(get())
    output.value = input.value + unit
    input.setAttribute('aria-valuetext', output.value)
    input.dispatchEvent(new Event('tone-render'))
  }
  input.addEventListener('input', () => {
    set(input.valueAsNumber)
    apply?.()
    render()
  })
  control.append(name,input,output)
  host?.append(control)
  return () => {
    render()
    input.defaultValue = input.value
  }
}

/** @typedef {'attack'|'decay'|'sustain'|'release'} EnvelopeKey */
/** @param {(key:EnvelopeKey)=>number} read @param {(key:EnvelopeKey,value:number)=>void} write */
export function ampFields(read, write) {
  const settings = /** @type {const} */ ([
    ['attack','アタック',2000], ['decay','ディケイ',4000],
    ['sustain','サステイン',100], ['release','リリース',4000],
  ])
  return settings.map(([key,label,max]) => {
    const fraction = key === 'sustain' ? 100 : 1000
    return {label,min:key === 'sustain' ? 0 : 1,max,step:1,unit:key === 'sustain' ? '%' : ' ms',
      get:()=>Math.round(read(key)*fraction), set:(/** @type {number} */ value)=>write(key,value/fraction)}
  })
}

/** @param {HTMLElement} panel @param {string} part @param {HTMLSelectElement} voice
 * @param {import('../dist/audio.js').Instrument[]} instruments @param {(id:string)=>boolean} isSynth */
export function mountInstrumentTone(panel,part,voice,instruments,isSynth) {
  const group = document.createElement('div')
  group.dataset.synthTone = part
  group.className = 'catalog-row'
  panel.querySelector('[data-mix-part="'+part+'"]')?.append(group)
  const primary = instruments[0]
  const recipe = () => getTimbre(voice.value)
  const fields = [
    ...ampFields(key => primary.toneSettings.amp[key] ?? recipe()[key], (key,value) => {
      for (const instrument of instruments) instrument.toneSettings.amp[key] = value
    }),
    {label:'カットオフ',min:40,max:18000,step:10,unit:' Hz',
      get:()=>primary.toneSettings.cutoff ?? recipe().cutoff,
      set:(/** @type {number} */ value)=>instruments.forEach(instrument => instrument.setFilterControl('cutoff',value))},
    {label:'レゾナンス',min:0,max:16,step:.1,unit:'',
      get:()=>primary.toneSettings.resonance ?? 1,
      set:(/** @type {number} */ value)=>instruments.forEach(instrument => instrument.setFilterControl('resonance',value))},
  ]
  const controls = fields.map(field => mountToneRange(group,field))
  function reset() {
    group.hidden = !isSynth(voice.value)
    for (const instrument of instruments) {
      const tone = instrument.toneSettings
      // A preset can select the same running patch, so restore its live filter as well.
      if (!group.hidden && instrument.activeTimbre === voice.value) {
        if (tone.cutoff !== undefined) instrument.setFilterControl('cutoff',recipe().cutoff)
        if (tone.resonance !== undefined) instrument.setFilterControl('resonance',1)
      }
      delete tone.cutoff
      delete tone.resonance
      tone.amp = {}
    }
    if (!group.hidden) controls.forEach(render => render())
  }
  voice.addEventListener('change',reset)
  reset()
  return reset
}
