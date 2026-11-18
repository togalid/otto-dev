import { defaultPianoSettings } from './faust-stk-piano.js'
import { bassModelControls } from './bass-detail.js'
import { utauVoice, voicevoxChoices, voicevoxVoice } from './studio-loop-singing.js'
import { createApp, h, ref, watch } from './vendor/vue.runtime.esm-browser.prod.js'
import { selectStepperView } from './part-steppers.js'
import { rhythmButtonNotation, rhythmPalette, rhythmReadings } from './studio-rhythm.js'
import { getTimbre } from './timbres.js'
import { loopChordName, loopNotes, loopHarmonies, loopKeys, loopPresets, loopTracks } from './studio-loop-patterns.js'
import { defaultBassModel, renderPhysiGuitarBass } from './physiguitar-bass.js'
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
  /** @type {Set<AudioBufferSourceNode>} */
  const previewSources = new Set()
  let modeledPreview = false
  let previewTone = .8
  const bassModel = ref(/** @type {import("./physiguitar-bass.js").BassModel} */ ({...defaultBassModel}))
  const audition = createRhythmAudition({
    get context() { return previewVoice.context },
    ready: () => previewVoice.ready(),
    silence() {
      previewVoice.silence()
      for (const source of previewSources) source.stop()
      previewSources.clear()
    },
    playAt(notes,when,duration,velocity) {
      const ctx = previewVoice.context
      if (!modeledPreview || !ctx) return previewVoice.playAt(notes,when,duration,velocity)
      const {samples,sampleRate} = renderPhysiGuitarBass(notes[0]-12,duration,previewTone,bassModel.value)
      const buffer = ctx.createBuffer(1,samples.length,sampleRate)
      buffer.copyToChannel(samples,0)
      const source = ctx.createBufferSource()
      const gain = ctx.createGain()
      gain.gain.value = (velocity ?? .65) * .45
      source.buffer = buffer
      source.connect(gain).connect(ctx.destination)
      source.start(when)
      previewSources.add(source)
      source.addEventListener('ended',() => {
        previewSources.delete(source)
        source.disconnect()
        gain.disconnect()
      },{once:true})
    },
  })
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
  const backingVoices = [...loopTracks[0].voices.map(id=>getTimbre(id).label),'Faust 物理モデルピアノ']
  const pianoChoice = backingVoices.length-1
  /** @type {Awaited<ReturnType<typeof import('./faust-stk-piano.js').loadFaustPiano>>|null} */
  let piano = null
  const pianoSettings = ref(/** @type {import('./faust-stk-piano.js').PianoSettings} */ ({...defaultPianoSettings}))
  let pianoSelection = 0
  let pianoControlsInitialized = false

  function resetPianoControls() {
    pianoSettings.value = {...defaultPianoSettings}
    parts.value[0].volume = 1
    parts.value[0].colour = .07
    pianoControlsInitialized = true
  }

  /** @param {number} value */
  async function chooseBackingVoice(value) {
    const request = ++pianoSelection
    if (value === pianoChoice && !pianoControlsInitialized) resetPianoControls()
    if (value !== pianoChoice || piano) {
      parts.value[0].voice = value
      return
    }
    status.value = 'ピアノ音源を読み込み中…'
    try {
      const {loadFaustPiano} = await import('./faust-stk-piano.js')
      piano = await loadFaustPiano()
      if (request !== pianoSelection) return
      parts.value[0].voice = value
      status.value = ''
    } catch {
      if (request === pianoSelection) status.value = 'ピアノ音源を読み込めませんでした。もう一度選んでください。'
    }
  }
  const bassVoices = [...loopTracks[2].voices.map(id => getTimbre(id).label), 'PhysiGuitar']
  const melodyVoices = [...loopTracks[1].voices.map(id => getTimbre(id).label), 'VOICEVOX 歌唱', 'UTAU 単独音']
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

  const lyrics = ref('こ ん に ち は')
  const voicevoxSingers = ref(/** @type {Awaited<ReturnType<typeof voicevoxChoices>>} */ ([]))
  const voicevoxStyle = ref(/** @type {number|null} */ (null))
  const voicevoxStatus = ref('')
  const voicevoxLoading = ref(false)
  /** @type {AbortController|undefined} */
  let voicevoxRequest

  async function refreshVoicevox() {
    voicevoxRequest?.abort()
    const request = new AbortController()
    voicevoxRequest = request
    voicevoxLoading.value = true
    voicevoxStatus.value = '歌声一覧を読み込み中…'
    try {
      const singers = await voicevoxChoices(request.signal)
      if (request !== voicevoxRequest) return
      voicevoxSingers.value = singers
      if (!singers.some(singer=>singer.styles.some(style=>style.id === voicevoxStyle.value)))
        voicevoxStyle.value = singers[0].styles[0].id
      voicevoxStatus.value = ''
      if (!playing.value) status.value = ''
    } catch (error) {
      if (request !== voicevoxRequest) return
      voicevoxStatus.value = error instanceof Error ? error.message : '歌声一覧を取得できませんでした。'
    } finally {
      if (request === voicevoxRequest) voicevoxLoading.value = false
    }
  }

  watch(()=>parts.value[1].voice, voice=>{
    if (voice === voicevoxVoice) void refreshVoicevox()
    else {
      voicevoxRequest?.abort()
      voicevoxRequest = undefined
      voicevoxLoading.value = false
    }
  })

  const utauFiles = ref(/** @type {File[]} */ ([]))
  const utauPitch = ref(60)
  const singingSelected = () => parts.value[1].voice >= voicevoxVoice

  // A prepared vocal phrase is tied to the melody and tempo it was rendered for.
  watch(() => JSON.stringify([parts.value[1].voice,parts.value[1].pattern,parts.value[1].rhythm,
    bars.value,bpm.value,key.value,harmony.value,swing.value,lyrics.value,utauPitch.value,voicevoxStyle.value]),
    () => {
      if (playing.value && (preparedSinging || singingSelected())) {
        stop()
        status.value = '歌唱設定を変更しました。再生すると作り直します。'
      }
    },{flush:'sync'})

  const player = createStudioLoopPlayer(() => ({
    parts:parts.value,bars:bars.value,bpm:bpm.value,key:key.value,harmony:harmony.value,swing:swing.value,
    lyrics:lyrics.value,voicevoxStyle:voicevoxStyle.value,utauFiles:utauFiles.value,utauPitch:utauPitch.value,bassModel:bassModel.value,piano,pianoSettings:pianoSettings.value,
  }), value => { bar.value = value }, () => {
    stop()
    status.value = 'ループを再生できませんでした。もう一度お試しください。'
  })

  let generation = 0
  let preparedSinging = false
  function stop() {
    generation++
    pianoSelection++
    if (status.value === 'ピアノ音源を読み込み中…') status.value = ''
    stopPreview()
    playing.value = false
    preparedSinging = false
    player.stop()
  }

  async function transport() {
    if (playing.value) return stop()
    if (parts.value[1].voice === voicevoxVoice && (voicevoxLoading.value || voicevoxStyle.value === null)) {
      if (!voicevoxLoading.value) void refreshVoicevox()
      return
    }
    const request = ++generation
    preparedSinging = singingSelected()
    status.value = preparedSinging ? '歌声を準備中…' : ''
    playing.value = true
    try {
      await player.start()
      if (request === generation) status.value = ''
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

  function voicevoxControls() {
    const singers = voicevoxSingers.value
    const singerIndex = singers.findIndex(singer=>singer.styles.some(style=>style.id === voicevoxStyle.value))
    const styles = singers[singerIndex]?.styles ?? []
    return [
      ...(singerIndex < 0 ? [] : [
        h('div',{class:'studio-loop-setting'},[
          h('span','キャラ'),
          picker('VOICEVOX のキャラ',singers.map(singer=>singer.name),singerIndex,index=>{
            voicevoxStyle.value = singers[index].styles[0].id
          }),
        ]),
        h('div',{class:'studio-loop-setting'},[
          h('span','歌声スタイル'),
          picker('VOICEVOX の歌声スタイル',styles.map(style=>style.name),
            styles.findIndex(style=>style.id === voicevoxStyle.value),index=>{
              voicevoxStyle.value = styles[index].id
            }),
        ]),
      ]),
      h('button',{type:'button',disabled:voicevoxLoading.value,onClick:refreshVoicevox},'歌声一覧を更新'),
      h('span',{role:'status',hidden:!voicevoxStatus.value},voicevoxStatus.value),
    ]
  }

  /** @param {string} label @param {number} value @param {(value:number)=>void} change */
  function slider(label,value,change,max=1) {
    return h('label',{},[label,h('input',{
      type:'range',min:0,max,step:.01,value,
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
                modeledPreview = part.voice === loopTracks[2].voices.length
                previewTone = part.colour
                if (!modeledPreview) previewVoice.setTimbre(loopTracks[2].voices[part.voice])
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
            const part = parts.value[0]
            const render = part.voice === pianoChoice ? piano : null
            if (!render) chordPreviewVoice.setTimbre(loopTracks[0].voices[part.voice])
            void chordPreviewVoice.ready().then(()=>{
              const context = chordPreviewVoice.context
              if (request !== chordPreviewGeneration || context?.state !== 'running') return
              const when = context.currentTime+.025
              if (!render) {
                chordPreviewVoice.playAt(notes,when,.8,.8)
                return
              }
              for (const pitch of notes) {
                const {samples,sampleRate} = render(pitch,.8,part.colour,.8,pianoSettings.value)
                const buffer = context.createBuffer(1,samples.length,sampleRate)
                buffer.copyToChannel(samples,0)
                const source = context.createBufferSource()
                const gain = context.createGain()
                gain.gain.value = part.volume*.55/Math.sqrt(notes.length)
                source.buffer = buffer
                source.connect(gain).connect(context.destination)
                source.start(when)
                previewSources.add(source)
                source.addEventListener('ended',()=>{
                  previewSources.delete(source)
                  source.disconnect()
                  gain.disconnect()
                },{once:true})
              }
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
            picker(track.label+'の音色',index === 0 ? backingVoices : index === 1 ? melodyVoices : index === 2 ? bassVoices : track.voices.length ? track.voices.map(id=>getTimbre(id).label) : ['クリア','ソフト','ダーク'],part.voice,value=>{if (index === 0) void chooseBackingVoice(value); else part.voice=value}),
            detail(toneId,'音色'),
          ]),
          h('div',{class:'studio-loop-choice'},[
            h('span',{class:'studio-loop-choice-label','aria-hidden':'true'},'奏法'),
            picker(track.label+'の奏法',track.patterns.map(({name},i)=> i===part.pattern && part.rhythm ? name+'（編集済み）' : name),part.pattern,value=>{part.pattern=value;part.rhythm=null;if (track.id==='bass') bassPair.value=[]}),
            track.id === 'bass' ? null : detail(rhythmId,'奏法'),
          ]),
        ]),
        index === 1 && singingSelected() ? h('div',{class:'studio-loop-detail'},[
          h('label',{class:'studio-loop-setting'},['歌詞',h('input',{
            type:'text',value:lyrics.value,maxlength:120,
            onInput:(/** @type {Event} */ event)=>{
              lyrics.value = (/** @type {HTMLInputElement} */ (event.target)).value
            },
          })]),
          h('span',{},'かなを音符に順番に当て、短い歌詞は繰り返します。'),
          ...(part.voice === utauVoice ? [
            h('label',{},['UTAU 音源フォルダ',h('input',{
              type:'file',webkitdirectory:true,multiple:true,
              onChange:(/** @type {Event} */ event)=>{
                if (playing.value) stop()
                status.value = ''
                utauFiles.value = Array.from((/** @type {HTMLInputElement} */ (event.target)).files ?? [])
              },
            })]),
            h('label',{class:'studio-loop-setting'},['収録音程（MIDI）',h('input',{
              type:'number',min:36,max:84,value:utauPitch.value,
              onChange:(/** @type {Event} */ event)=>{
                const input = /** @type {HTMLInputElement} */ (event.target)
                if (input.validity.valid && Number.isFinite(input.valueAsNumber)) utauPitch.value=input.valueAsNumber
                else input.value=String(utauPitch.value)
              },
            })]),
          ] : voicevoxControls()),
        ]) : null,
        h('div',{id:'loop-'+toneId,hidden:expanded.value!==toneId,class:'studio-loop-detail'},[
          slider('音量',part.volume,value=>{part.volume=value}),
          index === 1 && part.voice >= track.voices.length ? null : slider('明るさ',part.colour,value=>{part.colour=value}),
          ...(index === 0 && part.voice === pianoChoice ? [
            slider('ハンマーの硬さ',pianoSettings.value.hardness,value=>{pianoSettings.value.hardness=value}),
            slider('弦の硬さ',pianoSettings.value.stiffness,value=>{pianoSettings.value.stiffness=value},.5),
            slider('弦の音程差',pianoSettings.value.detuning,value=>{pianoSettings.value.detuning=value}),
            slider('残響',pianoSettings.value.reverb,value=>{pianoSettings.value.reverb=value}),
            h('button',{type:'button',onClick:resetPianoControls},'ピアノの設定を初期化'),
          ] : []),
          ...(index === 2 && part.voice === track.voices.length ? bassModelControls(bassModel.value, (key,value)=>{Object.assign(bassModel.value,{[key]:value})}, ()=>{bassModel.value={...defaultBassModel}}) : []),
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

/** @param {() => void} stopStudio */
export function mountDesktopStudioLoop(stopStudio) {
  const studio = document.querySelector('.shell')
  const launch = studio?.querySelector('[data-open-mode="studio-loop"]')
  if (!(studio instanceof HTMLElement) || !(launch instanceof HTMLElement)) return

  const host = document.createElement('section')
  host.className = 'studio-loop'
  host.hidden = true
  studio.after(host)
  const loop = mountStudioLoop(host, () => {
    loop.stop()
    host.hidden = true
    studio.hidden = false
    document.body.dataset.appMode = 'free'
    launch.focus()
  })
  launch.addEventListener('click', () => {
    stopStudio()
    studio.hidden = true
    host.hidden = false
    document.body.dataset.appMode = 'studio-loop'
    host.querySelector('button')?.focus()
  })
}
