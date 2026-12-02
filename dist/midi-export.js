export const midiParts = {melody:'メロディ',chord:'バッキング',bass:'ベース',drums:'ドラム',bell:'ベル',pluck:'プラック',phrase:'フレーズ',fx:'展開FX'}
export const drumPitches = new Map([['kick',36],['snare',38],['hat',42],['open',46],['openhat',46],['floor-tom',41],['high-tom',50],['ride',51],['crash',49],['clap',39],['rim',37],['tom',45],['shaker',82],['bell',53],['conga',64],['wind-chime',84]])
/** @typedef {keyof typeof midiParts} Part */
/** @typedef {{time:number,length:number,pitch:number,velocity:number,slide?:number}} Note */
/** @typedef {{bar:number,time:number,bpm:number,meter:number|string}} Measure */

/** @typedef {{notes:Note[],measures:Measure[],end:number}} MidiPerformance */

const ppq = 960
/** @param {number} value */
function variable(value) {
  const bytes = [value & 127]
  while ((value >>>= 7)) bytes.unshift((value & 127) | 128)
  return bytes
}
/** @param {MidiPerformance} performance
 * @param {Part} part @param {number} first @param {number} last Exclusive end bar. */
export function encodeStudioMidi({notes,measures,end},part,first,last,channel = part === 'drums' ? 9 : 0) {
  const selected = measures.filter(m=>m.bar>= (first===0 ? -1 : first) && m.bar<last)
  if (!selected.length) throw new Error('範囲内に再生される小節がありません。')
  const from = selected[0].time
  const to = measures[measures.indexOf(selected.at(-1) ?? selected[0])+1]?.time ?? end
  let ticks = 0
  const timeline = selected.map((measure,i)=>{
    const at = ticks
    ticks += ((selected[i+1]?.time ?? to)-measure.time)*measure.bpm/60*ppq
    return {...measure,tick:at}
  })
  /** @param {number} time */
  function tickAt(time) {
    let index = timeline.length-1
    while (index>0 && timeline[index].time>time+1e-8) index--
    const m = timeline[index]
    return Math.round(m.tick+(time-m.time)*m.bpm/60*ppq)
  }
  /** @type {{tick:number,order:number,bytes:number[]}[]} */
  const events = []
  for (const m of timeline) {
    const us = Math.round(60000000/m.bpm)
    const [n,d] = typeof m.meter === 'string' ? m.meter.split('/').map(Number) : [m.meter,4]
    events.push({tick:Math.round(m.tick),order:0,bytes:[255,81,3,us>>16,(us>>8)&255,us&255]},
      {tick:Math.round(m.tick),order:0,bytes:[255,88,4,n,Math.log2(d),24,8]})
  }
  const slides = part === 'bass' && notes.some(note=>note.slide !== undefined)
  if (slides) for (const [controller,value] of [[101,0],[100,0],[6,24],[38,0],[101,127],[100,127]])
    events.push({tick:0,order:0,bytes:[176+channel,controller,value]})
  const releases = new Map()
  for (const note of [...notes].sort((a,b)=>a.time-b.time)) {
    if (note.time >= to || note.time+note.length <= from) continue
    const start = tickAt(Math.max(from,note.time))
    const stop = Math.max(start+1,tickAt(Math.min(to,note.time+note.length)))
    const pitch = Math.max(0,Math.min(127,Math.round(note.pitch)))
    const velocity = Math.max(1,Math.min(127,Math.round(note.velocity*127)))
    const previous = releases.get(pitch)
    if (previous?.start === start) {
      previous.on.bytes[2] = Math.max(previous.on.bytes[2],velocity)
      previous.off.tick = Math.max(previous.off.tick,stop)
      continue
    }
    if (previous && previous.off.tick > start) previous.off.tick = start
    const on = {tick:start,order:2,bytes:[144+channel,pitch,velocity]}
    const off = {tick:stop,order:1,bytes:[128+channel,pitch,0]}
    releases.set(pitch,{start,on,off})
    events.push(on,off)
    if (slides) {
      const initial = note.slide === undefined ? 0 : note.slide-note.pitch
      const glide = Math.min(.07,note.length*.5)
      for (let step=0;step<= (initial ? 8 : 0);step++) {
        const fraction = step/8
        const time = note.time+glide*fraction
        if (step && (time<from || time>=to)) continue
        const elapsed = Math.max(0,Math.min(1,(Math.max(from,time)-note.time)/glide))
        const bend = Math.max(0,Math.min(16383,Math.round(8192+8192*initial*(1-elapsed)/24)))
        events.push({tick:tickAt(Math.max(from,time)),order:1.5,bytes:[224+channel,bend&127,bend>>7]})
      }
    }
  }
  events.sort((a,b)=>a.tick-b.tick || a.order-b.order)
  const track = []
  let position = 0
  for (const event of events) {
    track.push(...variable(event.tick-position),...event.bytes)
    position = event.tick
  }
  track.push(...variable(Math.max(0,Math.round(ticks)-position)),255,47,0)
  const length = track.length
  return new Uint8Array([77,84,104,100,0,0,0,6,0,0,0,1,ppq>>8,ppq&255,
    77,84,114,107,length>>>24,(length>>>16)&255,(length>>>8)&255,length&255,...track])
}

/** @param {{part:Part,performance:MidiPerformance}[]} parts
 * @param {number} first @param {number} last */
export function encodeMidiTracks(parts,first,last) {
  if (!parts.length) throw new Error('パートを選んでください。')
  const chunks = parts.map(({part,performance},index)=>{
    const channel = part === 'drums' ? 9 : index >= 9 ? index+1 : index
    const file = encodeStudioMidi(performance,part,first,last,channel)
    const name = new TextEncoder().encode(midiParts[part])
    const trackName = [0,255,3,...variable(name.length),...name]
    const body = file.subarray(22)
    const length = trackName.length+body.length
    return new Uint8Array([77,84,114,107,length>>>24,(length>>>16)&255,(length>>>8)&255,length&255,...trackName,...body])
  })
  const total = 14+chunks.reduce((sum,chunk)=>sum+chunk.length,0)
  const result = new Uint8Array(total)
  result.set([77,84,104,100,0,0,0,6,0,1,parts.length>>8,parts.length&255,ppq>>8,ppq&255])
  let offset = 14
  for (const chunk of chunks) { result.set(chunk,offset); offset+=chunk.length }
  return result
}

