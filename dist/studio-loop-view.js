import { createApp, h, ref } from './vendor/vue.runtime.esm-browser.prod.js'
import { selectStepperView } from './part-steppers.js'
import { rhythmButtonNotation, rhythmPalette, rhythmReadings } from './studio-rhythm.js'
import { getTimbre } from './timbres.js'
import { loopChordName, loopNotes, loopHarmonies, loopKeys, loopPresets, loopTracks } from './studio-loop-patterns.js'
import { Instrument } from './audio.js'
import { createRhythmAudition } from './rhythm-audition.js'
import { createStudioLoopPlayer } from './studio-loop-player.js'

const durations = /** @type {const} */ ([[.5,'8分音符'],[1,'4分音符'],[1.5,'付点4分音符'],[2,'2分音符'],[-.5,'8分休符'],[-1,'4分休符']])

const bassChoices = [...new Set(rhythmPalette.paletteIndices.flatMap(index => {
  const partner = rhythmPalette.pairs.get(index)
  return partner === undefined ? [index] : [index,partner]
}).map(index => rhythmPalette.phrases[index].durations.join(',')))].map(value => value.split(',').map(Number))

/** @param {HTMLElement} host @param {() => void} back */
export function mountStudioLoop(host, back) {
  const previewVoice = new Instrument()
  const audition = createRhythmAudition(previewVoice)
  let chordPreviewGeneration = 0
  const chordPreviewVoice = new Instrument()
  let previewTimer = /** @type {ReturnType<typeof setTimeout>|undefined} */ (undefined)
  function stopPreview() {
    chordPreviewGeneration++
    chordPreviewVoice.silence()
    clearTimeout(previewTimer)
    previewTimer = undefined
    audition.stop()
  }
  const pickerSource = document.createElement('select')
  const bars = ref(2)
  const bar = ref(-1)
  const playing = ref(false)
  const status = ref('')
  const expanded = ref('')
  const initial = loopPresets[0]
  const bpm = ref(/** @type {number} */ (initial.bpm))
  const bpmText = ref(String(initial.bpm))
  const key = ref(/** @type {number} */ (initial.key))
  const harmony = ref(/** @type {number} */ (initial.harmony))
  const swing = ref(/** @type {boolean} */ (initial.swing))
  const preset = ref(0)
  const parts = ref(makeParts(initial))
  const bassPair = ref(/** @type {number[][]} */ ([]))

  /** @param {(typeof loopPresets)[number]} choice
   * @returns {import('./studio-loop-player.js').LoopPart[]} */
  function makeParts(choice) {
    return choice.patterns.map(pattern => ({voice:0,pattern,rhythm:null,volume:.72,colour:.8}))
  }

  /** @param {number} index */
  function loadPreset(index) {
    const choice = loopPresets[index]
    preset.value = index
    bassPair.value = []
    bpm.value = choice.bpm
    bpmText.value = String(choice.bpm)
    key.value = choice.key
    harmony.value = choice.harmony
    swing.value = choice.swing
    parts.value = parts.value.map((part,row) => ({...part,pattern:choice.patterns[row],rhythm:null}))
  }

  const player = createStudioLoopPlayer(() => ({
    parts:parts.value,bars:bars.value,bpm:bpm.value,key:key.value,harmony:harmony.value,swing:swing.value,
  }), value => { bar.value = value })

  let generation = 0
  function stop() {
    generation++
    stopPreview()
    playing.value = false
    player.stop()
  }

  async function transport() {
    if (playing.value) return stop()
    const request = ++generation
    status.value = ''
    playing.value = true
    try {
      await player.start()
    } catch (error) {
      if (request !== generation) return
      stop()
      status.value = error instanceof Error ? error.message : '再生できませんでした。'
    }
  }

  /** @param {string} title @param {string[]} labels @param {number} value @param {(value:number)=>void} change */
  function picker(title, labels, value, change) {
    return h('div',{class:'part-choice-picker'},[
      selectStepperView(pickerSource,title,id => change(Number(id)),{
        value:String(value), options:labels.map((label,index) => ({id:String(index),label})),
      }),
    ])
  }

  /** @param {string} label @param {number} value @param {(value:number)=>void} change */
  function slider(label,value,change) {
    return h('label',{},[label,h('input',{
      type:'range',min:0,max:1,step:.01,value,
      onInput:(/** @type {Event} */ event) => change(Number((/** @type {HTMLInputElement} */ (event.target)).value)),
    })])
  }

  /** @param {import('./studio-loop-player.js').LoopPart} part */
  function bassRhythmArea(part) {
    /** @param {number[]} phrase */
    const notation = phrase => h('span',{class:'arrange-rhythm-notation','aria-hidden':'true'},rhythmButtonNotation(phrase))
    return h('section',{class:'studio-loop-bass','aria-labelledby':'studio-loop-bass-title'},[
      h('h3',{id:'studio-loop-bass-title'},'ベースの音価ボタン'),
      h('div',{class:'studio-loop-bass-layout'},[
        h('div',{class:'studio-loop-bass-palette',role:'group','aria-label':'ベースの音価パターン'},
          bassChoices.map((phrase,index) => {
            const label = phrase.length === 1 && phrase[0] < 0 ? '4分休符' : rhythmReadings(phrase).join('')
            return h('button',{
              key:index,type:'button',class:'arrange-swing-step','aria-label':label,title:label,
              onContextmenu:(/** @type {MouseEvent} */ event)=>{
                event.preventDefault()
                stopPreview()
                if (!phrase.some(value => value > 0)) return
                previewVoice.setTimbre(loopTracks[2].voices[part.voice])
                void audition.start(52,phrase,()=>bpm.value)
                previewTimer = setTimeout(stopPreview, 60 / bpm.value * 1000)
              },
              onClick:()=>{
                bassPair.value = bassPair.value.length === 1 ? [...bassPair.value,phrase] : [phrase]
                if (bassPair.value.length === 2) {
                  const pair = bassPair.value.flat()
                  part.rhythm = [...pair,...pair]
                  if (!playing.value) void transport()
                }
              },
            },[notation(phrase)])
          }),
        ),
        h('div',{class:'studio-loop-bass-preview'},[
          h('div',{class:'studio-loop-keys','aria-label':'選んだ2つのパターン'},[0,1].map(index => {
            const phrase = bassPair.value[index]
            return h('div',{key:index,class:'studio-loop-bass-slot'},[
              h('span',{},String(index+1)),
              phrase ? h('span',{'aria-label':rhythmReadings(phrase).join('')},[notation(phrase)]) : h('span',{},'空き'),
            ])
          })),
          h('p',{role:'status'},bassPair.value.length === 2 ? '2拍の組み合わせを繰り返し' : bassPair.value.length === 1 ? '2つ目を選ぶ' : '左から2つ選ぶ'),
          h('button',{type:'button',disabled:!bassPair.value.length && part.rhythm===null,onClick:()=>{
            bassPair.value = []
            part.rhythm = null
          }},'プリセットに戻す'),
        ]),
      ]),
    ])
  }

  createApp({setup:() => () => h('div',{class:'studio-loop-panel'},[
    h('header',{class:'studio-loop-header'},[
      h('button',{type:'button',class:'mode-back',onClick:back},'← スタジオ'),
      h('h1',{},'ループスタジオ'),
      h('div',{class:'studio-loop-transport'},[
        h('button',{type:'button',class:'studio-loop-play',onClick:transport},playing.value ? '■ 停止' : '▶ 再生'),
        h('fieldset',{class:'segmented-control session-length','aria-label':'ループの長さ'},[2,3,4].map(length =>
          h('label',{key:length},[
            h('input',{type:'radio',name:'studio-loop-length',checked:bars.value === length,onChange:()=>{bars.value=length}}),
            h('span',{},length+'小節'),
          ]),
        )),
      ]),
      h('div',{class:'studio-loop-setup'},[
        h('div',{class:'studio-loop-setting'},[
          h('span',{},'ジャンル'),
          picker('ジャンル',loopPresets.map(choice=>choice.name),preset.value,loadPreset),
          h('button',{type:'button',onClick:()=>loadPreset(preset.value)},'適用'),
        ]),
        h('label',{class:'studio-loop-setting'},['BPM',h('input',{
          type:'number',min:40,max:240,step:1,value:bpmText.value,
          onInput:(/** @type {Event} */ event) => {
            const input = /** @type {HTMLInputElement} */ (event.target)
            bpmText.value = input.value
            if (input.validity.valid && Number.isFinite(input.valueAsNumber)) bpm.value = input.valueAsNumber
          },
          onChange:(/** @type {Event} */ event) => {
            const input = /** @type {HTMLInputElement} */ (event.target)
            if (Number.isFinite(input.valueAsNumber)) bpm.value = Math.min(240,Math.max(40,Math.round(input.valueAsNumber)))
            bpmText.value = String(bpm.value)
            input.value = bpmText.value
          },
        })]),
        h('div',{class:'studio-loop-setting'},[
          h('span',{},'キー'),
          picker('キー',loopKeys,key.value,value=>{key.value=value}),
        ]),
        h('label',{class:'oto-checkbox'},[
          h('input',{type:'checkbox',checked:swing.value,onChange:(/** @type {Event} */ event)=>{
            swing.value = (/** @type {HTMLInputElement} */ (event.target)).checked
          }}),'スイング',
        ]),
        h('div',{class:'studio-loop-setting'},[
          h('span',{},'コード進行'),
          picker('コード進行',loopHarmonies,harmony.value,value=>{harmony.value=value}),
        ]),
      ]),
      h('div',{class:'studio-loop-bars','aria-label':'小節'},Array.from({length:bars.value},(_,index) =>
        h('button',{
          key:index,type:'button',class:'studio-loop-chord',
          'aria-label':(index+1)+'小節 '+loopChordName(harmony.value,index,key.value)+'を試聴',
          'aria-current':bar.value === index ? 'true' : undefined,
          onContextmenu:(/** @type {MouseEvent} */ event)=>{
            event.preventDefault()
            stopPreview()
            const request = chordPreviewGeneration
            const notes = loopNotes(0,0,harmony.value,index,[1],key.value)[0].pitches
            chordPreviewVoice.setTimbre(loopTracks[0].voices[parts.value[0].voice])
            void chordPreviewVoice.ready().then(()=>{
              const context = chordPreviewVoice.context
              if (request !== chordPreviewGeneration || context?.state !== 'running') return
              chordPreviewVoice.playAt(notes,context.currentTime+.01,.8,.8)
            }).catch(()=>{ if (request === chordPreviewGeneration) status.value = 'コードを試聴できませんでした。' })
          },
          onClick:(/** @type {MouseEvent} */ event)=>{
            if (event.detail === 0) (/** @type {HTMLElement} */ (event.currentTarget)).dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true}))
          },
        },(index+1)+' · '+loopChordName(harmony.value,index,key.value)),
      )),
    ]),
    h('p',{role:'status',hidden:!status.value},status.value),
    h('div',{class:'studio-loop-columns','aria-hidden':'true'},[
      h('span',{},'パート'),h('span',{},'音色'),h('span',{},'奏法'),
    ]),
    ...loopTracks.map((track,index) => {
      const part = parts.value[index]
      const preset = track.patterns[part.pattern].rhythm
      const sequence = part.rhythm ?? preset
      const used = sequence.reduce((sum,value) => sum + Math.abs(value),0)
      const toneId = track.id+'-tone'
      const rhythmId = track.id+'-rhythm'
      /** @param {string} id @param {string} name */
      const detail = (id,name) => h('button',{
        type:'button','aria-label':track.label+'の'+name+'にこだわる',
        'aria-expanded':expanded.value === id,'aria-controls':'loop-'+id,
        onClick:()=>{ expanded.value = expanded.value === id ? '' : id },
      },'こだわる')
      return h('section',{key:track.id,class:'studio-loop-track','aria-labelledby':'loop-label-'+track.id},[
        h('div',{class:'studio-loop-row'},[
          h('h2',{id:'loop-label-'+track.id},track.label),
          h('div',{class:'studio-loop-choice'},[
            h('span',{class:'studio-loop-choice-label','aria-hidden':'true'},'音色'),
            picker(track.label+'の音色',track.voices.length ? track.voices.map(id=>getTimbre(id).label) : ['クリア','ソフト','ダーク'],part.voice,value=>{part.voice=value}),
            detail(toneId,'音色'),
          ]),
          h('div',{class:'studio-loop-choice'},[
            h('span',{class:'studio-loop-choice-label','aria-hidden':'true'},'奏法'),
            picker(track.label+'の奏法',track.patterns.map(({name},i)=> i===part.pattern && part.rhythm ? name+'（編集済み）' : name),part.pattern,value=>{part.pattern=value;part.rhythm=null;if (track.id==='bass') bassPair.value=[]}),
            track.id === 'bass' ? null : detail(rhythmId,'奏法'),
          ]),
        ]),
        h('div',{id:'loop-'+toneId,hidden:expanded.value!==toneId,class:'studio-loop-detail'},[
          slider('音量',part.volume,value=>{part.volume=value}),
          slider('明るさ',part.colour,value=>{part.colour=value}),
        ]),
        track.id === 'bass' ? bassRhythmArea(part) : h('div',{id:'loop-'+rhythmId,hidden:expanded.value!==rhythmId,class:'studio-loop-detail'},[
          h('div',{class:'studio-loop-notation'},[
            h('span',{class:'arrange-rhythm-notation','aria-hidden':'true'},rhythmButtonNotation([...sequence])),
            h('span',{},'各小節 · '+used+' / 4拍'),
          ]),
          h('div',{class:'studio-loop-keys'},durations.map(([value,label])=>h('button',{
            key:value,type:'button',class:'arrange-swing-step','aria-label':label,title:label,
            disabled:used+Math.abs(value)>4,onClick:()=>{part.rhythm=[...sequence,value]},
          },[h('span',{class:'arrange-rhythm-notation','aria-hidden':'true'},rhythmButtonNotation([value]))]))),
          h('div',{class:'studio-loop-keys'},[
            h('button',{type:'button',disabled:!sequence.length,onClick:()=>{part.rhythm=sequence.slice(0,-1)}},'末尾を削除'),
            h('button',{type:'button',disabled:!sequence.length,onClick:()=>{part.rhythm=[]}},'空にする'),
            h('button',{type:'button',disabled:part.rhythm===null,onClick:()=>{part.rhythm=null}},'プリセットに戻す'),
          ]),
        ]),
      ])
    }),
  ])}).mount(host)
  window.addEventListener('pagehide',stop)
  return {stop}
}
