import { chordNotes } from './chord-voicing.js'
import { rootPitch } from './chord-harmony.js'
import { rhythmPatterns, playSketchDrum } from './rhythm.js'
import { rhythmButtonNotation, rhythmReadings, rhythmPalette } from './studio-rhythm.js'
import { createApp, h, ref } from './vendor/vue.runtime.esm-browser.prod.js'

const moods = [
  {label:'Cm9(13)', chord:'x:0:min:13:0', pitches:[48,58,62,63,65,70]},
  {label:'C', chord:'C', pitches:[48,55,64,67,72]},
  {label:'FM9', chord:'x:3:maj:maj9:0', pitches:[41,53,55,57,60,64,67]},
]
const grooves = [
  {label:'ゆったり揺れる', bpm:82, pattern:'edm_half'},
  {label:'軽く弾む', bpm:108, pattern:'sixteen_pop'},
  {label:'ファンク', bpm:106, pattern:'sixteen_funk'},
  {label:'レゲエ', bpm:90, pattern:'one_drop'},
  {label:'まっすぐ踊る', bpm:128, pattern:'four_drive'},
]
// One bar per groove. Durations leave room for the next drum hit.
const bassGrooves = [
  {label:'どっしり', hits:[[0,1.45,.95],[2,.75,.82],[3.5,.3,.68]]},
  {label:'軽く跳ねる', hits:[[0,.65,.94],[1.5,.28,.73],[2,.65,.86],[3.5,.32,.68,1]]},
  {label:'刻むファンク', hits:[[0,.32,.96],[.75,.16,.58],[1.5,.23,.79],[2,.38,.9],[2.75,.18,.65,1],[3.5,.24,.77]]},
  {label:'裏拍で弾む', hits:[[.5,.32,.9],[1.5,.32,.72],[2.5,.32,.86],[3.5,.32,.74,1]]},
]

/** @typedef {import('./studio-style.js').StudioNote} Note */
/** @typedef {{chords:string[], bpm:number, drums:Note[], backing:Note[], bass:(Note&{velocity:number})[], melody:Note[]}} Sketch */

/** @param {number[]} notes @param {number[]} rhythm @returns {Note[]} */
export function sketchMelody(notes, rhythm) {
  if (!notes.length || !rhythm.length || rhythm.some(value=>!Number.isFinite(value) || value === 0)) return []
  let beat = 0, index = 0
  /** @type {Note[]} */
  const result = []
  while (beat < 16) {
    for (const value of rhythm) {
      const duration = Math.min(Math.abs(value), 16 - beat)
      if (duration <= 0) break
      if (value > 0) result.push({beat,duration,midi:notes[index++ % notes.length]})
      beat += duration
    }
  }
  return result
}

/** @param {HTMLElement} host @param {{back:()=>void, finish:(song:Sketch)=>Promise<boolean>}} actions */
export function mountSongSketch(host, actions) {
  let step = 0, mood = -1, groove = 1, busy = false
  let message = ''
  let bassGroove = -1
  const bassTone = {cutoff:850, attack:5, release:65}
  /** @type {BiquadFilterNode | undefined} */
  let bassFilter
  /** @type {(()=>void)[]} */
  let updateBassEnvelopes = []
  let melodyPitches = /** @type {number[]} */ ([])
  let melodyRhythm = /** @type {number[]} */ ([])
  const pitchChoices = [['ド',60],['レ',62],['ミ',64],['ファ',65],['ソ',67],['ラ',69],['シ',71],['高いド',72]]
  const melodyRhythms = rhythmPalette.paletteIndices.map(i=>rhythmPalette.phrases[i].durations).filter(values=>values.some(value=>Math.abs(value) === .25))
  /** @type {AudioContext | undefined} */
  let context
  /** @type {GainNode | undefined} */
  let output
  let timer = 0, generation = 0
  const panel = document.createElement('div')
  host.append(panel)
  function stop() {
    generation++
    window.clearTimeout(timer)
    if (output && context) {
      const old = output
      old.gain.setTargetAtTime(0,context.currentTime,.008)
      window.setTimeout(()=>old.disconnect(),45)
    }
    output = undefined
    bassFilter = undefined
    updateBassEnvelopes = []
  }
  /** @returns {Sketch} */
  function song() {
    const selected = moods[Math.max(0,mood)]
    const chords = Array(4).fill(selected.chord)
    const beat = grooves[groove]
    const hits = rhythmPatterns.find(pattern=>pattern.id===beat?.pattern)?.hits ?? []
    const drumIds = new Map([['kick',0],['snare',1],['clap',1],['hat',2],['openhat',3]])
    const drums = chords.flatMap((_,bar)=>hits.flatMap(hit=>{
      const midi = drumIds.get(hit.sound)
      return midi === undefined ? [] : [{beat:bar*4+hit.pulse/2,duration:.25,midi}]
    }))
    const backing = mood < 0 ? [] : chords.flatMap((_,bar) => {
      const start = bar * 4
      const [root,...upper] = selected.pitches
      if (bar % 2 === 0) return selected.pitches.map(midi=>({beat:start,duration:4,midi}))
      return [
        {beat:start,duration:4,midi:root},
        ...Array.from({length:8},(_,index)=>({beat:start+index*.5,duration:.5,midi:upper[index % upper.length]})),
      ]
    })
    /** @type {Sketch["bass"]} */
    const bass = chords.flatMap((_,bar)=>(bassGrooves[bassGroove]?.hits ?? []).map(
      ([beat,duration,velocity,octave=0])=>({beat:bar*4+beat,duration,velocity,midi:36+octave*12,role:'R'}),
    ))
    return {chords,bpm:beat?.bpm ?? 100,drums,backing,bass,melody:sketchMelody(melodyPitches.map(pitch=>mood===0 && (pitch % 12 === 4 || pitch % 12 === 11) ? pitch-1 : pitch),melodyRhythm)}

  }
  async function listen() {
    stop()
    const revision = generation
    try {
      context ??= new AudioContext()
      await context.resume()
      if (revision !== generation) return
      const ctx = context
      const bus = output = ctx.createGain()
      bus.connect(ctx.destination)
      const current = song()
      const quarter = 60/current.bpm
      const start = ctx.currentTime + .04
      /** @param {number} hz @param {number} beat @param {number} duration @param {number} volume @param {OscillatorType} type */
      function tone(hz, beat, duration, volume, type) {
        const oscillator = ctx.createOscillator()
        const envelope = ctx.createGain()
        const time = start + beat * quarter
        const end = time + duration * quarter
        oscillator.type = type
        oscillator.frequency.value = hz
        envelope.gain.setValueAtTime(.0001,time)
        envelope.gain.linearRampToValueAtTime(volume, time + Math.min(.025,(end-time)/3))
        envelope.gain.exponentialRampToValueAtTime(.0001,end)
        oscillator.connect(envelope).connect(bus)
        oscillator.start(time)
        oscillator.stop(end)
      }
      const hz = (/** @type {number} */ midi) => 440 * 2 ** ((midi-69)/12)
      current.backing.forEach(note=>tone(hz(note.midi),note.beat,note.duration,.037,'triangle'))
      for (const {beat,midi} of current.drums) playSketchDrum(ctx,bus,midi,start+beat*quarter,quarter)
      const filter = bassFilter = ctx.createBiquadFilter()
      filter.type = 'lowpass'
      filter.frequency.value = bassTone.cutoff
      filter.Q.value = .6
      filter.connect(bus)
      current.bass.forEach(note=>{
        const root = mood < 0 ? 0 : rootPitch(current.chords[Math.floor(note.beat / 4)])
        const frequency = hz(note.midi + root)
        const time = start + note.beat*quarter
        const noteOff = time + note.duration*quarter
        const envelope = ctx.createGain()
        envelope.connect(filter)
        const oscillator = ctx.createOscillator()
        oscillator.type = 'sawtooth'
        oscillator.frequency.value = frequency
        oscillator.connect(envelope)
        const scheduleEnvelope = () => {
          // Keep the current note intact. Apply edits to the next unsounded note.
          if (ctx.currentTime >= time) return
          const peak = note.velocity*.27
          const attackEnd = time + Math.min(bassTone.attack/1000,(noteOff-time)*.9)
          const end = noteOff + bassTone.release/1000
          envelope.gain.cancelScheduledValues(time)
          envelope.gain.setValueAtTime(.0001,time)
          envelope.gain.linearRampToValueAtTime(peak,attackEnd)
          envelope.gain.linearRampToValueAtTime(peak*.72,noteOff)
          envelope.gain.exponentialRampToValueAtTime(.0001,end)
          oscillator.stop(end)
        }
        oscillator.start(time)
        scheduleEnvelope()
        oscillator.onended = () => { oscillator.disconnect(); envelope.disconnect() }
        updateBassEnvelopes.push(scheduleEnvelope)
      })
      current.melody.forEach(note=>tone(hz(note.midi),note.beat,note.duration*.9,.065,'triangle'))
      timer = window.setTimeout(()=>{if (revision === generation) void listen()}, 16*quarter*1000)
      message = ''
    } catch {
      if (revision !== generation) return
      message = '音を再生できませんでした。もう一度お試しください。'
    }
    render()
  }
  function reset() {
    stop()
    step=0
    mood=-1
    bassGroove=-1
    groove=1
    melodyPitches=[]
    melodyRhythm=[]
    message=''
    render(true)
  }
  /** @param {string} label @param {()=>void} click @param {{disabled?:boolean, pressed?:boolean}} [state] */
  const button = (label,click,state={})=>h('button',{type:'button',disabled:state.disabled || busy,'aria-pressed':state.pressed,onClick:click},label)
  /** @param {boolean} [focus] */
  function render(focus=false) {
    revision.value++
    if (focus) queueMicrotask(()=>panel.querySelector('h1')?.focus())
  }
  /** @param {keyof typeof bassTone} setting @param {string} label @param {number} min @param {number} max @param {number} increment @param {string} unit */
  function toneSlider(setting,label,min,max,increment,unit) {
    return h('label',[
      h('span',`${label} ${bassTone[setting]} ${unit}`),
      h('input',{type:'range',min,max,step:increment,value:bassTone[setting],'aria-label':label,
        onInput:(/** @type {Event} */ event)=>{
          bassTone[setting] = (/** @type {HTMLInputElement} */ (event.target)).valueAsNumber
          if (setting === 'cutoff') {
            if (bassFilter && context) bassFilter.frequency.setTargetAtTime(bassTone.cutoff,context.currentTime,.015)
          } else {
            updateBassEnvelopes.forEach(update=>update())
          }
          render()
        },
      }),
    ])
  }
  const revision=ref(0)
  createApp({render(){
    revision.value
    const title=['No. 4 リズム隊を作ろう','No. 1 コードを選ぼう','No. 2 メロディを作ろう','曲ができた！'][step]
    return h('div',{class:'song-sketch-case'},[
      h('header',{class:'selection-header'},[button('← メニュー',actions.back),h('span',`${Math.min(step+1,3)} / 3`)]),
      h('h1',{tabindex:-1},title),
      mood>=0 ? h('p',{class:'song-sketch-summary'},[moods[mood].label,groove>=0 ? ' · '+grooves[groove].label : '']) : null,
      step===1 ? h('div',{class:'song-sketch-choices',role:'group','aria-label':'コード進行'},moods.map((item,i)=>
        button(item.label,()=>{mood=i;render();void listen()},{pressed:mood===i}))) : null,
      step===0 ? [
        h('div',{class:'song-sketch-choices',role:'group','aria-label':'ドラムパターン'},grooves.map((item,i)=>
          button(item.label,()=>{groove=i;render();void listen()},{pressed:groove===i}))),
        h('div',{class:'song-sketch-choices',role:'group','aria-label':'ベースパターン'},bassGrooves.map((item,i)=>
          button(item.label,()=>{bassGroove=i;render();void listen()},{pressed:bassGroove===i}))),
        h('fieldset',{class:'song-sketch-choices'},[
          h('legend','ベースの音色'),
          toneSlider('cutoff','カットオフ',80,4000,10,'Hz'),
          toneSlider('attack','アタック',1,100,1,'ms'),
          toneSlider('release','リリース',5,300,1,'ms'),
        ]),
      ] : null,
      step===2 ? [
        h('p','大事にしたい音を4つまで選ぼう。'),
        h('div',{class:'song-sketch-choices',role:'group','aria-label':'大事にしたい音'},pitchChoices.map(([label,midi])=>
          button(String(mood===0 && (midi===64 || midi===71) ? label+'♭' : label),()=>{const pitch=Number(midi); melodyPitches=melodyPitches.includes(pitch) ? melodyPitches.filter(value=>value!==pitch) : [...melodyPitches,pitch]; render(); void listen()}, {pressed:melodyPitches.includes(Number(midi)),disabled:melodyPitches.length>=4 && !melodyPitches.includes(Number(midi))}))),
        h('p','メロディのリズムを1つ選ぼう。'),
        h('div',{class:'song-sketch-choices',role:'group','aria-label':'メロディのリズム'},melodyRhythms.map((values,i)=>h('button',{
          type:'button', 'aria-label':`メロディのリズム ${i+1} ${rhythmReadings(values).join('')}`,
          'aria-pressed':melodyRhythm.join(',')===values.join(','),
          onClick:()=>{melodyRhythm=[...values];render();void listen()},
        },rhythmButtonNotation(values)))),
      ] : null,
      h('footer',{class:'song-sketch-choices'},[
        step>0 ? button('前へ',()=>{step--;render(true)}) : null,
        button(output?'停止':'再生',()=>{if(output){stop();render()}else void listen()}),
        step<3 ? button(step===2 ? '完成へ' : '次へ',()=>{step++;render(true)},{disabled:![bassGroove>=0,mood>=0,melodyPitches.length>0 && melodyRhythm.length>0][step]}) : null,
        step===3 ? button('スタジオで開く',async()=>{
          stop();busy=true;message='';render()
          try { if(!await actions.finish(song())) message='曲を開きませんでした。' }
          catch (error) { console.error(error); message='曲を開けませんでした。もう一度お試しください。' }
          finally {busy=false;render()}
        }) : null,
        (step>0 || mood>=0) ? button('最初から作り直す',reset) : null,
      ]),
      message ? h('p',{role:'status'},message) : null,
    ])
  }}).mount(panel)
  return {open(){reset();void listen()},stop}
}
