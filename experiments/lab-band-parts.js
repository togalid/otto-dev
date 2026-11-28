import {compingEvents, styleBacking} from './lab-style-sample.js'

export const guitarVoices = [
  {id:'recorded-strums', label:'実演ストラム・カッティング'},
  {id:'acoustic-guitar', label:'アコースティックギター（物理モデル）'},
  {id:'black', label:'Karoryfer Black（エレキ）'},
  {id:'green', label:'Karoryfer Green（エレキ）'},
]

/** @param {string} id */
export function isGuitarVoice(id) {
  return guitarVoices.some(voice => voice.id === id)
}

/** @param {string} sound */
export function isKitHit(sound) {
  return sound === 'kick' || sound === 'snare' || sound === 'hat'
}

/** @param {string} technique @param {number} bar
 * @param {(beat:number)=>{root:number,notes:number[]}} harmonyAt */
export function guitarComp(technique, bar, harmonyAt) {
  if (technique === 'offbeat') return compingEvents('offbeat', bar, harmonyAt)
  const arpeggio = technique === 'arpeggio'
  const positions = arpeggio ? [0,.5,1,1.5,2,2.5,3,3.5] : [0,1,1.5,2.5,3,3.5]
  return positions.map((beat, step) => {
    const notes = harmonyAt(beat).notes.slice(-4)
    const span = (positions[step + 1] ?? 4) - beat
    return {beat,length:arpeggio ? .66 : span - .09,velocity:step % 2 ? .57 : .76,
      notes:arpeggio ? [notes[step % notes.length]] : notes}
  })
}

/** @param {{voice:string,byBar:number[][][]}} layer @param {number} bar
 * @param {(beat:number)=>{root:number,notes:number[]}} harmonyAt */
export function layeredGuitarEvents(layer, bar, harmonyAt) {
  return styleBacking({backing:[],backingByBar:layer.byBar}, false, harmonyAt, bar)
    .map(event => ({...event, notes:event.notes.length > 3 ? event.notes.slice(-4,-1) : event.notes}))
}

/** @param {number[][][]} bars @param {number} bar
 * @param {(beat:number)=>{root:number,notes:number[]}} harmonyAt */
export function stringEvents(bars, bar, harmonyAt) {
  return styleBacking({backing:[],backingByBar:bars}, false, harmonyAt, bar)
    .map(event => ({...event, notes:event.notes.slice(-2)}))
}

/** @param {string} technique @param {number} bar @param {import('./lab-style-sample.js').StyleDrumHit[]} authored */
export function percussionEvents(technique, bar, authored) {
  if (technique === 'style') return authored.filter(hit => !isKitHit(hit.sound))
  if (technique === 'shaker') return [1,1.5,3,5,5.5,7].map(pulse =>
    ({sound:'shaker',pulse,velocity:Number.isInteger(pulse) ? .75 : .43,duration:.07}))
  if (technique === 'conga') return [
    {sound:'conga',pulse:1.5,velocity:.62,pitch:5},
    {sound:'conga',pulse:4,velocity:.71,pitch:0},
    {sound:'conga',pulse:6.5,velocity:.54,pitch:5},
  ]
  return technique === 'wind-chime' && bar % 4 === 0 ? [{sound:'wind-chime',pulse:0,velocity:.6}] : []
}
