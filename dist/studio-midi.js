import { Progression } from './progression.js'
import { drumPadSound, studioDrumLayout } from './rhythm.js'

import { drumPitches, encodeMidiTracks, midiParts } from './midi-export.js'
export { encodeMidiTracks, encodeStudioMidi, midiParts } from './midi-export.js'
/** @typedef {import('./midi-export.js').Part} Part */
/** @typedef {import('./midi-export.js').Note} Note */
/** @typedef {import('./midi-export.js').Measure} Measure */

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
