import { Progression } from './progression.js'
import { drumPadSound, studioDrumLayout } from './rhythm.js'

export const midiParts = {melody:'メロディ',chord:'バッキング',bass:'ベース',drums:'ドラム',bell:'ベル',pluck:'プラック',phrase:'フレーズ',fx:'展開FX'}
const drumPitches = new Map([['kick',36],['snare',38],['hat',42],['open',46],['openhat',46],['floor-tom',41],['high-tom',50],['ride',51],['crash',49],['clap',39],['rim',37],['tom',45]])
/** @typedef {keyof typeof midiParts} Part */
/** @typedef {{time:number,length:number,pitch:number,velocity:number,slide?:number}} Note */
/** @typedef {{bar:number,time:number,bpm:number,meter:number|string}} Measure */

/** Run the playback scheduler with silent voices and a clock advanced one measure at a time.
 * @param {Progression} source @param {Part} part @param {number} volume */
export async function captureStudioMidi(source,part,volume=1) {
  const clock = {currentTime:0,state:'running'}
  /** @type {Note[]} */
  const notes = []
  /** @type {Measure[]} */
  const measures = []
  let melodyTimbre = source.melody?.timbre ?? ''
  /** @param {Part} voice @param {number} pitch @param {number} time @param {number} length @param {number} velocity @param {number} [slide] */
  function add(voice,pitch,time,length,velocity,slide) {
    if (part === voice && volume > 0 && length > 0 && velocity > 0)
      notes.push({pitch,time,length,velocity:velocity*volume,slide})
  }
  /** @param {'chord'|'melody'} voice */
  function instrument(voice) {
    return /** @type {import('./audio.js').Instrument} */ (/** @type {unknown} */ ({
      context:clock, ready:async()=>{}, silence(){},
      playAt(/** @type {number[]} */ pitches,/** @type {number} */ time,/** @type {number} */ length,velocity=1,weights=/** @type {number[]} */ ([])){
        if (voice === 'melody' && melodyTimbre.startsWith('lead-') && !source.melody?.polyphonic) {
          if (pitches.length) add(voice,pitches[pitches.length-1]-(melodyTimbre.startsWith('lead-bass-')?24:0),time,length,velocity)
          return
        }
        pitches.forEach((pitch,i)=>add(voice,pitch,time,length,velocity*(weights[i]??1)/Math.sqrt(pitches.length)))
      },
      playUnpitchedAt(/** @type {number} */ time,velocity=1){add(voice,60,time,.11,velocity)},
    }))
  }
  const player = new Progression(instrument('chord'),()=>{},message=>{throw new Error(message)},{
    silence(){},
    hitAt(sound,time,velocity=.8,length=.12,_pitch=0,accent=false){
      add('drums',sound === 'hat' && length >= .2 ? 46 : drumPitches.get(sound) ?? 45,time,length,velocity*(accent?1.15:1))
    },
    hitPadAt(index,time,velocity){
      const [, , ,length] = drumPadSound(index)
      const sound = studioDrumLayout.find(pad=>pad.id===index)?.sound ?? ''
      add('drums',drumPitches.get(sound)??45,time,length,velocity)
    },
  },{silence(){},playAt(pitch,time,length,velocity=.8,slide){add('bass',pitch,time,length,velocity,slide)}})
  for (const key of /** @type {const} */ ([
    'sections','barSettings','referenceBpm','key','octave','drumSteps','drumRate','drumAccents','drumPitch',
    'rhythm','genre','bassPattern','bassFeel','bassTones','bassLength','bassDynamics','bassSlide','swing',
    'backing','melodyPattern','presetMelody','accompanimentModes','ottoAccompanimentStyle',
  ])) Object.assign(player,{[key]:structuredClone(source[key])})
  player.bpm = source.running ? source.songBpm : source.bpm
  player.beatsPerBar = source.running ? source.songMeter : source.beatsPerBar
  player.songMode = true
  player.scheduleBass = (_time,_root,play)=>play(0)
  player.melody = instrument('melody')
  player.studioMelody = () => source.studioMelody()
  player.studioBass = () => source.studioBass()
  player.studioBacking = () => source.studioBacking()
  player.isStudioBackingPageEdited = bar => source.isStudioBackingPageEdited(bar)
  player.studioDrums = () => source.studioDrums()
  player.ornaments = source.ornaments.map(({id,pattern})=>({id,pattern,voice:{
    ready:async()=>{},silence(){},schedule(event,time,length){
      for (const pitch of event.notes) add(/** @type {Part} */ (id),pitch,time,length,event.level)
      if (event.sound) add(/** @type {Part} */ (id),49,time,length,event.level)
    },
  }}))
  player.onScheduleSection = section => {
    if (section === player.selectedSection) return
    player.selectedSection = section
    const {style,partSettings} = player.sections[section]
    melodyTimbre = partSettings?.['melody-timbre'] ?? melodyTimbre
    if (partSettings?.['melody-mode']) player.melodyPattern = ''
    if (style) { player.genre = style; player.swing = 0 }
    const rhythm = partSettings?.['rhythm-pattern']
    if (rhythm && rhythm !== 'reference' && rhythm !== player.rhythm) {
      player.rhythm = rhythm
      player.drumSteps = null
    }
    const bass = partSettings?.['bass-pattern']
    if (bass && bass !== 'reference') player.bassPattern = bass
    player.backing = partSettings?.['chord-backing'] ?? player.backing
    for (const track of player.ornaments) track.pattern = partSettings?.[track.id+'-pattern'] ?? track.pattern
  }
  player.selectedSection = source.selectedSection
  player.onScheduleBar = (bar,_beat,time,seconds)=>measures.push({
    bar,time,bpm:60/seconds,meter:player.meterSignatureForBar(Math.max(0,bar)),
  })
  await player.start()
  clearInterval(player.timer)
  for (let count=0;player.running && count<player.barCount();count++) {
    if (player.nextStep >= player.barCount()) break
    clock.currentTime = player.nextTime
    player.tick()
  }
  return {notes,measures,end:player.nextTime}
}

const ppq = 960
/** @param {number} value */
function variable(value) {
  const bytes = [value & 127]
  while ((value >>>= 7)) bytes.unshift((value & 127) | 128)
  return bytes
}
/** @param {Awaited<ReturnType<typeof captureStudioMidi>>} performance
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

/** @param {Progression} source */
export function midiSectionRanges(source) {
  const count = source.barCount()
  const labels = new Map(source.sections.map((section,index)=>[
    section.startBar ?? 0, section.name || String.fromCharCode(65+index),
  ]))
  for (const [bar,settings] of Object.entries(source.barSettings)) {
    if (settings.sectionLabel) labels.set(Number(bar),settings.sectionLabel)
  }
  if (!labels.has(0)) labels.set(0,'曲の先頭')
  const starts = [...labels].filter(([bar])=>bar>=0 && bar<count).sort(([a],[b])=>a-b)
  return starts.map(([start,label],index)=>({start,label,end:starts[index+1]?.[0] ?? count}))
}

/** @param {{part:Part,performance:Awaited<ReturnType<typeof captureStudioMidi>>}[]} parts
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

/** @param {Progression} source @param {(part:Part)=>number} volume
 * @param {(name:string,bytes:Uint8Array<ArrayBuffer>)=>Promise<boolean>} save */
export function mountStudioMidi(source,volume,save) {
  const dialog = /** @type {HTMLDialogElement} */ (document.getElementById('studio-midi'))
  const form = /** @type {HTMLFormElement} */ (dialog.querySelector('.studio-song-actions'))
  const [first,last] = Array.from(form.querySelectorAll('select'))
  const submit = /** @type {HTMLButtonElement} */ (form.querySelector('[type=submit]'))
  const status = /** @type {HTMLElement} */ (dialog.querySelector('[role=status]'))
  /** @param {HTMLSelectElement} select @param {string} label @param {string} value */
  function option(select,label,value) {
    const item = document.createElement('option')
    item.textContent = label
    item.value = value
    select.add(item)
  }
  const parts = Array.from(form.querySelectorAll('input[type=checkbox]'))
    .map(input=>/** @type {HTMLInputElement} */ (input))
  const selectedParts = () => parts.filter(input=>input.checked)
    .map(input=>/** @type {Part} */ (input.value))
  const syncSubmit = () => { submit.disabled = busy || selectedParts().length === 0 }
  form.addEventListener('change',syncSubmit)
  let title = ''
  let ranges = midiSectionRanges(source)
  let busy = false
  dialog.addEventListener('cancel',event=>{if (busy) event.preventDefault()})
  /** @param {string} name */
  function open(name) {
    if (dialog.open) return
    title = name
    ranges = midiSectionRanges(source)
    for (const select of [first,last]) {
      select.replaceChildren()
      ranges.forEach(({label,start},i)=>option(select,`${label}（${start+1}小節）`,String(i)))
    }
    last.selectedIndex = last.options.length-1
    status.textContent = ''
    syncSubmit()
    dialog.showModal()
  }
  first.onchange = ()=>{if (last.selectedIndex<first.selectedIndex) last.selectedIndex=first.selectedIndex}
  last.onchange = ()=>{if (first.selectedIndex>last.selectedIndex) first.selectedIndex=last.selectedIndex}
  form.onsubmit = async event => {
    event.preventDefault()
    if (busy) return
    const selected = selectedParts()
    if (!selected.length) return
    const start = ranges[first.selectedIndex]?.start ?? 0
    const end = ranges[last.selectedIndex]?.end ?? source.barCount()
    const range = [first,last].map(select=>ranges[select.selectedIndex]?.label).join('-')
    busy = submit.disabled = true
    status.textContent = 'MIDI を作成中…'
    try {
      const performances = []
      for (const id of selected) {
        const performance = await captureStudioMidi(source,id,volume(id))
        performances.push({part:id,performance})
      }
      const filename = `${title}-${range}-${selected.length === 1 ? midiParts[selected[0]] : 'MIDI'}.mid`.replace(/[/\\:*?"<>|]/g,'_')
      const bytes = encodeMidiTracks(performances,start,end)
      status.textContent = await save(filename,bytes)
        ? 'MIDI を保存しました。' : '保存をキャンセルしました。'
    } catch (error) {
      status.textContent = error instanceof Error ? error.message : 'MIDI を保存できませんでした。'
    } finally {
      busy = false
      syncSubmit()
    }
  }
  return open
}
