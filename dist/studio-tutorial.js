import {saveStudioStudy} from './studio-study-export.js'
import {tutorialBand} from './tutorial-band.js'
import { readWebTutorialProgress, saveWebTutorialProgress } from './tutorial-resume.js'
import {createApp,h,nextTick,ref,watch} from './vendor/vue.runtime.esm-browser.prod.js'
import {TutorialHeader,TutorialArrowButtons,TutorialCompanion} from './tutorial-view.js'
import {rhythmPaletteButton,rhythmPaletteChoice,tupletButtonNotation} from './studio-rhythm.js'
import {scoreBeamLayout,scoreRhythmGroups,scoreNavigation,scoreNote,scoreTrebleTop,scoreTrebleClefGlyph,tutorialStaffLines,tutorialPitchSymbol} from './score-navigation.js'
import {Instrument} from './audio.js'
import {studioDrumLayout} from './rhythm.js'
import {compositionEvents,researchCompositionStyle} from './composition-accompaniment.js'
import {studioResearchGenres,studioResearchPatterns} from './studio-research-styles.js'
import {chords} from './chord-harmony.js'

const steps=['音価を選ぶ','タイで音をつなぐ','音階から選ぶ','コードを当てる','伴奏を選んで保存しよう']
const scale=[60,62,64,65,67,69,71,72]
const names=['ド','レ','ミ','ファ','ソ','ラ','シ','高いド']
const rhythmChoices = [
  {...rhythmPaletteChoice(0,.25),label:'16分音符'},
  {...rhythmPaletteChoice(0,.5),label:'8分音符'},
  {...rhythmPaletteChoice(0,1),label:'4分音符'},
  {...rhythmPaletteChoice(0,2),label:'2分音符'},
  rhythmPaletteChoice(4,1), // 16分・16分・8分
  rhythmPaletteChoice(5,1), // 16分・8分・16分
  rhythmPaletteChoice(6,1), // 8分・16分・16分
]

const tripletChoice = {...rhythmPaletteChoice(0,1), label:'1拍の3連符', durations:[1/3,1/3,1/3]}
rhythmChoices.push(tripletChoice)

/** @typedef {import('./composition-accompaniment.js').PhraseNote & {inputSize?:number, triplet?:boolean, tieNext?:boolean}} StudyNote */

/** @param {StudyNote[]} notes @param {(n:StudyNote)=>number|null} pitch */
function studyBeams(notes,pitch) {
  const written=notes.map(n=>({...n,midi:pitch(n)??71}))
  const groups=scoreRhythmGroups(written)
  // A triplet can begin between beats. Each insertion owns its three attacks.
  for(let i=0;i+2<notes.length;i++){
    if(notes[i].triplet && notes[i+2].triplet && notes[i+2].inputSize===3){
      groups.push([i,i+1,i+2])
      i+=2
    }
  }
  /** @type {Map<number,{beam:boolean,stemDown:boolean,stemLength:number}>} */
  const stems=new Map()
  /** @type {ReturnType<typeof h>[][]} */
  const lanes=[[],[]]
  for(const group of groups){
    const members=group.map(i=>written[i])
    const first=members[0],last=members[members.length-1]
    const layout=scoreBeamLayout(members)
    const lane=lanes[Math.floor(first.beat/4)]
    const top=scoreTrebleTop(members[layout.referenceIndex].midi)
    const offset=layout.down?'var(--tutorial-stem-rise)':'calc(-1 * var(--tutorial-stem-rise))'
    const x='8px + '+(layout.down ? .9 : 6.6)+'px * var(--tutorial-staff-scale)'
    const axis='calc('+top+' + '+offset+')'
    const opacity=group.every(i=>pitch(notes[i])===null) ? .45 : 1
    /** @param {number} beat */
    const left=beat=>'calc('+((beat%4)*25)+'% + '+x+')'
    /** @param {number} start @param {number} end @param {boolean} secondary */
    function beam(start,end,secondary){
      const hook=start===end
      const reverse=hook && end===members.length-1
      const width=hook?'min(10px, 3%)':((members[end].beat-members[start].beat)*25)+'%'
      lane.push(h('span',{class:'tutorial-slide-beam','aria-hidden':'true',style:{
        left:reverse?'calc('+left(members[start].beat)+' - '+width+')':left(members[start].beat), width,
        '--beam-start':axis,'--beam-end':axis,
        '--beam-start-offset':secondary?(layout.down?'-5px':'5px'):'0px',
        '--beam-end-offset':secondary?(layout.down?'-5px':'5px'):'0px',opacity,
      }}))
    }
    members.forEach((n,i)=>stems.set(n.beat,{beam:true,stemDown:layout.down,stemLength:layout.stemLengths[i]}))
    beam(0,members.length-1,false)
    if(first.triplet){
      lane.push(h('span',{class:'studio-study-triplet-number','aria-hidden':'true',style:{
        left:left((first.beat+last.beat)/2),top:'calc('+axis+' + '+(layout.down?'5px':'-15px')+')',
      }},'3'))
    } else {
      for(let i=0;i<members.length;i++){
        if(members[i].length>.375)continue
        const start=i
        while(i+1<members.length && members[i+1].length<=.375)i++
        beam(start,i,true)
      }
    }
  }
  return {stems,lanes}
}

/** @param {HTMLElement} host @param {()=>void} back @param {boolean} hasStudio @param {boolean} [restore] */
export function mountStudioTutorial(host, back, hasStudio, restore=false) {
  const step=ref(-1), notes=ref(/** @type {StudyNote[]} */ ([])), progression=ref(['','']), genre=ref('')
  const error=ref(''), playing=ref(false), activeBeat=ref(-1)
  const melody=new Instrument('melody'), backing=new Instrument('chord')
  const ensemble=tutorialBand()
  backing.setVolume(.25);
  let generation=0
  /** @type {number|undefined} */
  let timer
  const used=()=>notes.value.reduce((ticks,n)=>ticks+Math.round(n.length*12),0)/12
  const saving=ref('')
  /** @type {AbortController|undefined} */
  let saveController
  const pitchIndex=()=>notes.value.findIndex((n,i)=>!notes.value[i-1]?.tieNext && n.midi===null)
  /** @param {(typeof notes.value)[number]} note */
  function pitchOf(note){
    let i=notes.value.indexOf(note)
    while(i>0 && notes.value[i-1].tieNext)i--
    return notes.value[i]?.midi ?? null
  }
  function stop(){
    saveController?.abort();saveController=undefined;saving.value=''
    generation++; clearInterval(timer); playing.value=false;activeBeat.value=-1
    melody.silence();backing.silence();ensemble.stop()
  }
  function ready(){
    if(step.value===0)return used()===8
    if(step.value===1)return true
    if(step.value===2)return pitchIndex()===-1
    if(step.value===3)return progression.value.every(Boolean)
    return !!genre.value
  }
  /** @param {number} n */
  function go(n){
    stop();error.value='';step.value=n
    nextTick(()=>host.querySelector('h1')?.focus())
  }
  function begin(){
    notes.value=[];progression.value=['',''];genre.value='';go(0)
  }
  function plan(){
    const band=step.value===4 && genre.value
    const preset=band ? studioResearchGenres.find(p=>p.id===genre.value) : undefined
    const harmony=progression.value.map(id=>id?{root:chords[id][0]-12,upper:chords[id].slice(1)}:null)
    /** @type {import('./composition-accompaniment.js').PhraseNote[]} */
    const phrase=[]
    notes.value.forEach((n,i)=>{
      if(step.value>0 && notes.value[i-1]?.tieNext)phrase[phrase.length-1].length+=n.length
      else phrase.push({...n,midi:step.value===0?null:step.value===1?71:n.midi})
    })
    if(preset)return {preset,phrase,harmony:harmony.filter(c=>c!==null),events:compositionEvents(phrase,researchCompositionStyle(preset,studioResearchPatterns[preset.id]),harmony.filter(c=>c!==null))}
    const events=compositionEvents(phrase)
    if(step.value>=3) harmony.forEach((c,bar)=>{
      if(c)events.push({beat:bar*4,kind:'keys',note:{beat:bar*4,notes:c.upper,duration:3.8,level:.85}})
    })
    return {events:events.sort((a,b)=>a.beat-b.beat)}
  }
  async function preview(){
    stop()
    const token=generation
    const {events,preset,phrase,harmony}=plan()
    if(!events.length)return
    playing.value=true
    try{
      const player=preset ? await ensemble.prepare(preset.id,phrase,harmony) : undefined
      if(!preset)await Promise.all([melody.ready(),backing.ready()])
      if(token!==generation)return
      melody.setTimbre(preset?.melody??'soft');backing.setTimbre(preset?.chord??'soft')
      const seconds=60/(preset?.bpm??100), ctx=player?.context??melody.context
      if(!ctx)throw new Error('音源未接続')
      const clock=ctx, start=clock.currentTime+.06
      let index=0, bar=0
      function tick(){
        if(clock.state!=='running'){stop();return}
        const position=(clock.currentTime-start)/seconds
        activeBeat.value=position
        if(player && bar<progression.value.length && bar*4<position+.12/seconds){
          player.schedule(bar,start+bar*4*seconds)
          bar++
        }
        while(!player && index<events.length && start+events[index].beat*seconds<clock.currentTime+.12){
          const e=events[index++], when=start+e.beat*seconds
          if(when<clock.currentTime-.05)continue
          if(e.kind==='melody'){
            if(e.note.midi===null)melody.playUnpitchedAt(when)
            else melody.playAt([e.note.midi],when,e.note.length*seconds*.88)
          }else if(e.kind==='keys')backing.playAt(e.note.notes,when,e.note.duration*seconds,e.note.level)
        }
        if(position>=used()+.25)stop()
      }
      timer=setInterval(tick,25);tick()
    }catch{if(token===generation){stop();error.value='音を準備できませんでした。もう一度再生してね。'}}
  }
  /** @param {number[]} pitches */
  async function audition(pitches,chord=false,durations=[1]){
    stop();const token=generation
    const instrument=chord?backing:melody
    try{
      await instrument.ready()
      if(token!==generation)return
      if(!instrument.context)throw new Error('音源未接続')
      instrument.setTimbre('soft')
      if(pitches.length)instrument.playAt(pitches,instrument.context.currentTime+.02,.38)
      else {
        let time=instrument.context.currentTime+.02
        for(const length of durations){
          instrument.playUnpitchedAt(time)
          time+=length*60/100
        }
      }
    }catch{if(token===generation)error.value='音を準備できませんでした。'}
  }
  function openStudio(){
    try{
      const {events,preset}=plan()
      if(!preset)return
      /** @type {Record<'melody'|'bass'|'backing'|'drums',import('./studio-style.js').StudioNote[]>} */
      const parts={melody:[],bass:[],backing:[],drums:[]}
      for(let i=0;i<notes.value.length;i++){
        const first=notes.value[i]
        if(first.midi===null)continue
        const group=notes.value.slice(i,i+3)
        if(group.length===3 && group[2].inputSize===3 && group.every(n=>n.triplet && !n.tieNext && n.midi!==null)){
          parts.melody.push({beat:first.beat,midi:first.midi,duration:1,tuplet:3,tupletPitches:group.map(n=>n.midi)})
          i+=2
        }else{
          let length=first.length
          while(notes.value[i].tieNext && i+1<notes.value.length)length+=notes.value[++i].length
          parts.melody.push({beat:first.beat,midi:first.midi,duration:length,
            ...(first.tieNext?{notationSplit:first.length}:{})})
        }
      }
      for(const e of events){
        if(e.kind==='melody')continue
        if(e.kind==='keys')for(const midi of e.note.notes)parts.backing.push({beat:e.beat,midi,duration:e.note.duration})
        else if(e.kind==='bass')parts.bass.push({beat:e.beat,midi:e.note.midi,duration:e.note.duration})
        else {
          const pad=studioDrumLayout.find(p=>p.sound===e.hit.sound)
          if(pad)parts.drums.push({beat:e.beat,midi:pad.id===2 && (e.hit.duration??0)>=.2?3:pad.id,duration:.25})
        }
      }
      /** @type {Record<string,string>} */
      const voices={melody:preset.melody,backing:preset.chord,bass:preset.bass,drums:preset.drum}
      const racks=Object.fromEntries(['melody','backing','guitar','bass','drums','percussion','brass','chorus','strings'].map(id=>
        [id,{enabled:id in voices,voice:voices[id]??'',muted:false,solo:false,volume:1}]))
      const ticket=crypto.randomUUID()
      sessionStorage.setItem('otto.lab.'+ticket,JSON.stringify({source:'studio-tutorial',style:preset.id,bpm:preset.bpm,
        rows:progression.value.map(id=>[id,null,null,null]),...parts,racks}))
      const entry=document.querySelector('meta[name="otto-studio"]')?.getAttribute('content') ?? './index.html'
      const destination=new URL(entry,document.baseURI)
      destination.searchParams.set('lab',ticket)
      stop();location.assign(destination.href)
    }catch{error.value='Studioに引き継げませんでした。もう一度試してね。'}
  }
  /** @param {'mp3'|'midi'} format */
  async function save(format){
    stop()
    const chart=plan()
    if(!chart.preset)return
    const controller=new AbortController()
    saveController=controller
    error.value=''
    saving.value=format==='mp3'?'MP3を書き出しています…':'MIDIを書き出しています…'
    try{
      await saveStudioStudy(format,{...chart,preset:chart.preset},controller.signal,ensemble)
    }catch{
      if(!controller.signal.aborted)error.value='保存できませんでした。もう一度試してね。'
    }finally{
      if(saveController===controller){saveController=undefined;saving.value=''}
    }
  }
  /** @param {number} bar */
  function tieMarks(bar){
    if(step.value===0)return []
    return notes.value.flatMap((n,i)=>{
      const next=notes.value[i+1]
      if(!n.tieNext || !next)return []
      const start=Math.max(n.beat,bar*4), end=Math.min(next.beat,(bar+1)*4)
      if(start>end || end<bar*4 || start>=(bar+1)*4)return []
      const incoming=n.beat<start, outgoing=next.beat>=(bar+1)*4
      return [h('i',{class:'arrange-note-tie arrange-note-tie-curve','aria-hidden':true,style:{
        left:incoming?'0':`calc(${(start%4)*25}% + 8px)`,
        width:`calc(${(end-start)*25}% + ${incoming?8:outgoing?-8:0}px)`,
        top:scoreTrebleTop(step.value>=2?(pitchOf(n)??71):71)
      }})]
    })
  }
  /** @param {string} label @param {()=>void} click @param {boolean} [disabled] */
  const button=(label,click,disabled=false)=>h('button',{type:'button',disabled,onClick:click},label)
  function score(){
    const notation=studyBeams(notes.value,n=>step.value>=2?pitchOf(n):null)
    return scoreNavigation({attrs:{'aria-label':'習作の五線譜'},laneContainer:{class:'tutorial-lanes tutorial-lanes-double'},lanes:[0,1],lane:bar=>({
      attrs:{class:'tutorial-pitch-lane tutorial-clef-lane'},
      before:[...notation.lanes[bar],tutorialStaffLines(),h('svg',{class:'tutorial-treble-clef',viewBox:'0 0 28 84',style:{top:scoreTrebleTop(67)},'aria-hidden':'true'},[scoreTrebleClefGlyph()]),
        ...Array.from({length:4},(_,beat)=>h('span',{class:'tutorial-beat-grid',style:{left:beat*25+'%',width:'25%'}},beat===0?(bar+1)+'小節目 '+(step.value>=3?progression.value[bar]:''):''))],
      notes:notes.value.filter(n=>Math.floor(n.beat/4)===bar),
      note:n=>{
        const pitch=pitchOf(n)
        const pitched=step.value>=2 && pitch!==null
        const midi=pitched ? pitch ?? 71 : 71
        const current=step.value===2 && n===notes.value[pitchIndex()]
        const tying=step.value===1
        const next=notes.value[notes.value.indexOf(n)+1]
        return scoreNote(tying?'button':'span',{...(tying?{type:'button',disabled:!next,'aria-pressed':!!n.tieNext,
          onClick:()=>{if(next){stop();n.tieNext=!n.tieNext;if(n.tieNext)next.midi=null}}
        }:{}),class:'tutorial-pitch-note','data-current':current || undefined,
          'aria-label':(bar+1)+'小節目 '+(n.beat%4+1)+'拍目 '+(tying?'次の音とつなぐ':pitched?names[scale.indexOf(midi)]:'音高未入力')},[
          tutorialPitchSymbol({midi,duration:n.triplet ? .5 : n.length,unpitched:!pitched,...notation.stems.get(n.beat)})
        ],{beat:n.beat%4,duration:n.length,laneBeats:4,top:scoreTrebleTop(midi)})
      },
      after:[...tieMarks(bar),...(activeBeat.value>=bar*4 && activeBeat.value<(bar+1)*4?[h('span',{class:'tutorial-playhead',style:{left:(activeBeat.value%4)*25+'%'}})]:[])],
    })})
  }
  const app=createApp({render(){
    const s=step.value
    const next=s===4?openStudio:()=>go(s+1)
    const advance=ready() && (s<4 || hasStudio)?next:undefined
    const hint=['音符を選んで2小節を作ろう。3つつながった音符を押すと、「タタッタ」のようなリズムもひと押しで入るよ。',
      '音符を押すと、次の音とタイでつながって、ひとつの長い音になるよ。もう一度押すと外せるよ。',
      'さっきのリズムに、左から順に音を入れよう。最後はドに戻ると落ち着くよ。',
      '小節ごとに和音を選んでみよう。同じメロディでも、後ろで鳴る音が違うと印象が変わるよ。',
      hasStudio?'好きな伴奏で聴いてみよう。曲を保存したり、Studioで続きを作ったりできるよ。':'好きな伴奏で聴いてみよう。できた曲はMP3やMIDIで保存できるよ。'][s]
    return [h(TutorialHeader,{onBack:back,onPlay:preview,onStop:playing.value?stop:undefined,playDisabled:!notes.value.length,content:h('div',{class:'part-choice-picker'},[
      h('h1',{class:'composition-step-title',tabindex:-1},(s+1)+' / '+steps.length+'　'+steps[s]),
      h(TutorialArrowButtons,{previous:s?()=>go(s-1):undefined,next:s<4?advance:undefined,previousLabel:'前のステップ',nextLabel:'次のステップ'})])}),
      h(TutorialCompanion,{look:'glasses',line:hint,error:error.value,onNext:advance,nextLabel:s===4?(hasStudio?'Studioで続きを作る →':undefined):'次のステップ →',
        actions:s===4?[h('label',{class:'composition-style'},[h('select',{'aria-label':'伴奏ジャンル',value:genre.value,onChange:(/** @type {Event} */ e)=>{
          genre.value=/** @type {HTMLSelectElement} */ (e.target).value;void preview()
        }},[h('option',{value:'',disabled:true},'ジャンルを選ぶ'),...studioResearchGenres.map(g=>h('option',{value:g.id},g.label))])]),
          button('MP3で保存',()=>save('mp3'),!genre.value || !!saving.value),
          button('MIDIで保存',()=>save('midi'),!genre.value || !!saving.value),
          saving.value?h('span',{role:'status'},saving.value):null
        ]:s===0 || s===2?[button('ひとつ戻す',()=>{
          stop()
          if(s===0){
            notes.value.splice(-(notes.value.at(-1)?.inputSize??1))
            const last=notes.value.at(-1);if(last)last.tieNext=false
          }else {const last=[...notes.value].reverse().find(n=>n.midi!==null);if(last)last.midi=null}
        },!notes.value.length || (s===2 && notes.value.every(n=>n.midi===null)))]:undefined}),
      score(),
      s===0?h('div',{class:'arrange-rhythm-group studio-study-palette',role:'group','aria-label':'音価'},[
        h('ul',{class:'arrange-rhythm-list'},rhythmChoices.map(choice=>{
          const triplet=choice===tripletChoice
          const props={title:choice.label,disabled:used()>=8 || choice.phraseLength>4-used()%4,
            onClick:()=>{
              for(const length of choice.durations)notes.value.push({beat:used(),length,midi:null,...(triplet?{triplet:true}:{})})
              notes.value[notes.value.length-1].inputSize=choice.durations.length
              void audition([],false,choice.durations)
            }}
          return h('li',[triplet?h('button',{type:'button',class:'arrange-swing-step','aria-label':choice.label,...props},
            [tupletButtonNotation(1,3,-1)]):rhythmPaletteButton(choice,props,22)])
        }))
      ]):null,
      s===2?h('div',{class:'composition-keys'},scale.map((midi,i)=>button(names[i],()=>{
        notes.value[pitchIndex()].midi=midi;audition([midi])
      },pitchIndex()===-1))):null,
      s===3?h('div',{class:'study-chords'},progression.value.map((id,bar)=>h('label',[(bar+1)+'小節目',h('select',{value:id,onChange:(/** @type {Event} */ e)=>{
        const value=/** @type {HTMLSelectElement} */ (e.target).value;progression.value[bar]=value;audition(chords[value].slice(1),true)
      }},[h('option',{value:'',disabled:true},'コードを選ぶ'),...['C','F','G','Am7','Dm7','Em7'].map(c=>h('option',{value:c},c))])]))):null,
    ]
  }})
  app.mount(host)
  const snapshot=()=>({version:2,step:step.value,notes:notes.value,progression:progression.value,genre:genre.value})
  const saved=/** @type {ReturnType<typeof snapshot>|undefined} */ (restore?readWebTutorialProgress('studio-study'):undefined)
  if(saved && Number.isInteger(saved.step) && saved.step>=0 && saved.step<=steps.length){
    notes.value=saved.notes
    progression.value=saved.progression
    genre.value=saved.genre
    go(Math.min(4,saved.version===2 || saved.step===0?saved.step:saved.step+1))
  }else begin()
  const unwatch=watch(snapshot, progress=>saveWebTutorialProgress('studio-study', progress), {deep:true,immediate:true})
  const visibility=()=>{if(document.hidden)stop()}
  document.addEventListener('visibilitychange',visibility)
  window.addEventListener('pagehide',stop)
  return ()=>{unwatch();stop();app.unmount();document.removeEventListener('visibilitychange',visibility);window.removeEventListener('pagehide',stop)}
}
