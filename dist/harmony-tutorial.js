import { readWebTutorialProgress, saveWebTutorialProgress } from './tutorial-resume.js'
import {createApp,h,ref,computed,nextTick,watch} from './vendor/vue.runtime.esm-browser.prod.js'
import {TutorialHeader,TutorialArrowButtons,TutorialCompanion} from './tutorial-view.js'
import {scoreNavigation,scoreNote,scoreTrebleTop,scoreTrebleClefGlyph,tutorialStaffLines,tutorialPitchSymbol} from './score-navigation.js'
import {pianoWhiteLabel} from './keyboard.js'
import {Instrument} from './audio.js'
import {tutorialBand} from './tutorial-band.js'
import {compositionEvents} from './composition-accompaniment.js'
import {studioResearchGenres} from './studio-research-styles.js'

const steps = ['メロディを聴こう','和音を聴き比べよう','音の距離と名前','3つの音で和音を作ろう','4つ目の音を重ねよう','コード進行を選ぼう','ジャンルを選ぼう','完成']
const lines = [
  'ぼくのメロディ、ひとりだと少し寂しいね。一緒にコード（和音）をつけてみよう。',
  '2つのボタンで聴き比べてみよう。同じメロディでも、和音が変わると雰囲気が変わるね。',
  '黒い鍵盤も数えて、となりへ1歩で「半音」、2歩で「全音」だよ。まずは E → F を聴いてみよう。',
  '土台の音を「ルート」って呼ぶよ。ルートがCなら、コードの名前もCで始まるよ。ルートから半音4つ、次に3つ進んで音を重ねるとメジャー。半音3つ、次に4つならマイナーだよ。◇は白鍵だけで作れる和音（ハ長調のダイアトニックコード）の印だよ。',
  '同じ列のボタンを上から順に押して、M7・m7・7の響きを聴き比べよう。鍵盤を見ると、どの音が変わったかな？ ◇は白鍵だけで作れる和音の印だよ。',
  'コードの並びを「コード進行」と呼ぶよ。好きな並びを押して、4小節まとめて聴いてみよう。Lv2とLv3の同じ位置のボタンは、ルートが同じだよ。',
  'きみが選んだコードで、バンドに演奏してもらおう。どのジャンルが似合うかな？',
  '完成！ 同じメロディから、きみのコードで曲ができたね。',
]
const scale = [0,2,4,5,7,9,11]
const syllables = ['ド','レ','ミ','ファ','ソ','ラ','シ']
const noteLetters = ['C','D','E','F','G','A','B']
const distanceExamples = [
  {label:'半音（E → F）',pitches:[64,65]},
  {label:'半音（F → F♯）',pitches:[65,66]},
  {label:'半音（B → C）',pitches:[71,72]},
  {label:'全音（C → D）',pitches:[60,62]},
]
const distanceQuestions = [
  {notes:'C → C♯',answer:'半音',reason:'C♯はCのすぐ右の黒鍵。1つ進むと半音だよ。'},
  {notes:'A → B',answer:'全音',reason:'AとBの間には黒鍵が1つ。2つ進むから全音だよ。'},
  {notes:'F♯ → G♯',answer:'全音',reason:'F♯とG♯の間には白鍵のGが1つ。2つ進むから全音だよ。'},
]
const distanceOptions = ['半音','全音']
const seventhNames = ['CM7','Dm7','Em7','FM7','G7','Am7','Bm7♭5']
const triads = ['C','Dm','Em','F','G','Am','Bdim'].map((name,i) => {
  const degrees = [i,i+2,i+4]
  return {name, root:36+scale[i], upper:degrees.map(d=>48+scale[d%7]+12*Math.floor(d/7)),
    tones:degrees.map(d=>noteLetters[d%7]).join('・')}
})
// Keep the original triad indices stable for saved progressions.
const primaryDegrees=[0,3,4]
const assignmentChords=triads.concat([...primaryDegrees,1,2,5].map(degree=>{
  const seventhDegree=degree+6
  const seventh=48+scale[seventhDegree%7]+12*Math.floor(seventhDegree/7)
  const chord=triads[degree]
  return {...chord,name:seventhNames[degree],upper:[...chord.upper,seventh],tones:chord.tones+'・'+noteLetters[seventhDegree%7]}
}))
const seventhByDegree=[7,10,11,8,9,12]
const mixedExamples=[[0,5,1,4],[3,2,1,0],[5,3,4,0]]
const progressionLevels=[
  {label:'Lv1　C・F・G',examples:[[0,3,4,0],[3,0,4,0]]},
  {label:'Lv2　6つの三和音',examples:mixedExamples},
  {label:'Lv3　四和音',examples:mixedExamples.map(example=>example.map(degree=>seventhByDegree[degree]))},
]
const tune = [[64,1],[67,1],[69,2],[65,1],[69,1],[67,2],[67,1],[65,1],[62,2],[64,1],[62,1],[60,2]]
let beat=0
const sampleMelody=tune.map(([midi,length])=>{const note={beat,midi,length}; beat+=length; return note})
const comparisons = [[0,3,4,0],[5,1,4,5]].map(degrees=>({
  degrees,label:degrees.map(d=>triads[d].name).join(' → '),
}))

/** @typedef {import('./composition-accompaniment.js').PitchedNote} PitchedNote */
/** @param {PitchedNote[]} melody @param {number[]} degrees @param {number} activeBeat @param {{bar:number,select:(bar:number)=>void}} [editor] */
function melodyScore(melody,degrees,activeBeat,editor){
  return scoreNavigation({attrs:{class:'harmony-melody-score','aria-label':'メロディの五線譜'},laneContainer:{class:'tutorial-lanes tutorial-lanes-double'},
    lanes:[0,8],lane:start=>({
      attrs:{class:'tutorial-pitch-lane tutorial-clef-lane'},
      before:[tutorialStaffLines(),
        h('svg',{class:'tutorial-treble-clef',viewBox:'0 0 28 84',style:{top:scoreTrebleTop(67)},'aria-hidden':'true'},[scoreTrebleClefGlyph()]),
        editor?h('div',{class:'arrange-chord-strip studio-preview-chord-strip harmony-input-strip',role:'group','aria-label':'コードを割り当てる小節'},[0,1].map(offset=>{
          const bar=start/4+offset
          return h('button',{type:'button',class:'studio-chord-beat',style:{left:offset*50+'%'},
            'aria-pressed':editor.bar===bar,onClick:()=>editor.select(bar)},[
              (bar+1)+'小節目 ',h('strong',{class:'harmony-score-chord'},assignmentChords[degrees[bar]].name),
            ])
        })):null,
        ...(editor?[]:[0,1]).map(offset=>{
          const bar=start/4+offset, degree=degrees[bar]
          return h('span',{class:'tutorial-beat-grid',style:{left:offset*50+'%',width:'50%'}},[
            (bar+1)+'小節目 ',degree===undefined?null:h('strong',{class:'harmony-score-chord'},assignmentChords[degree].name)
          ])
        }),
        h('span',{class:'tutorial-measure-divider',style:{left:'50%'}})],
      notes:melody.filter(note=>note.beat>=start && note.beat<start+8),
      note:note=>scoreNote('span',{class:'tutorial-pitch-note','aria-label':syllables[scale.indexOf(note.midi-60)]},[
        tutorialPitchSymbol({midi:note.midi,duration:note.length})
      ],{beat:note.beat-start,laneBeats:8,duration:note.length,top:scoreTrebleTop(note.midi)}),
      after:activeBeat>=start && activeBeat<start+8
        ? [h('span',{class:'tutorial-playhead','aria-hidden':'true',style:{left:(activeBeat-start)/8*100+'%'}})] : [],
    })})
}
// Use the middle-C register for both the fingering diagram and the isolated chord sound.
const studyKeys=Array.from({length:13},(_,i)=>60+scale[i%7]+12*Math.floor(i/7))

// The five chromatic examples use major triads, then add a major seventh.
const blackStudyTones = [
  ['D♭','F','A♭','C'], ['E♭','G','B♭','D'], ['G♭','B♭','D♭','F'],
  ['A♭','C','E♭','G'], ['B♭','D','F','A'],
]
const blackRoots = [1,3,6,8,10]

const comparisonRoots=scale.slice(0,6)

/** @param {number} pc @param {number} count @param {string|null} [form] */
function studyChord(pc,count,form=null){
  const degree=scale.indexOf(pc)
  if(degree>=0){
    const pitches=Array.from({length:count},(_,i)=>studyKeys[degree+2*i])
    if(form!==null && comparisonRoots.includes(pc)){
      const letters=pitches.map(whiteKeyLetter)
      const offsets=[0,form==='m7'?3:4,7,form==='M7'?11:10]
      const notes=offsets.slice(0,count).map(offset=>60+pc+offset)
      const name=letters[0]+(count===4?form:form==='m7'?'m':'')
      return {name,pitches:notes,letters:letters.map((letter,i)=>letter+(notes[i]>pitches[i]?'♯':notes[i]<pitches[i]?'♭':''))}
    }
    return {name:count===4?seventhNames[degree]:triads[degree].name,pitches,letters:pitches.map(whiteKeyLetter)}
  }
  const letters=blackStudyTones[blackRoots.indexOf(pc)].slice(0,count)
  return {name:letters[0]+(count===4?'M7':''),letters,pitches:[0,4,7,11].slice(0,count).map(offset=>60+pc+offset)}
}

/** @param {number} midi */
function keyPosition(midi){
  const index=studyKeys.indexOf(midi)
  return (index>=0?index+0.5:studyKeys.indexOf(midi-1)+1)*100/studyKeys.length
}

/** @param {number} pc @param {number} count @param {(pc:number)=>void} selectRoot @param {string|null} form */
function chordDiagram(pc,count,selectRoot,form){
  const {name,pitches,letters}=studyChord(pc,count,form)
  const tones=letters.join('・')
  const firstGap=pitches[1]-pitches[0]
  const secondGap=pitches[2]-pitches[1]
  const family=firstGap===4?'メジャー':secondGap===4?'マイナー':'ディミニッシュ'
  const root=letters[0]
  const gaps=pitches.slice(1).map((pitch,i)=>({
    from:letters[i],to:letters[i+1],size:pitch-pitches[i],
    left:keyPosition(pitches[i]),
    width:keyPosition(pitch)-keyPosition(pitches[i]),
  }))
  const description=gaps.map(gap=>gap.from+'から'+gap.to+'まで半音'+gap.size+'つ').join('、')
  return h('section',{class:'harmony-diagram', 'aria-label':'和音の作り方'},[
    h('div',{class:'harmony-formula',role:'img','aria-live':'polite',
      'aria-label':'ルートは'+root+'。'+description+'。最初の3音は'+family+'。コード名は'+name+'。',
      style:{'--root-position':gaps[0].left+'%','--triad-width':(gaps[0].width+gaps[1].width)+'%'}},[
      h('strong',{class:'harmony-result'},[h('span',root),name.slice(root.length)]),
      h('small',{class:'harmony-root-label'},'ルート'),
      h('span',{class:'harmony-quality','data-family':family},family+(firstGap===4?'':secondGap===4?'（m）':'（dim）')),
      h('div',{class:'harmony-intervals'},gaps.map(gap=>
        h('span',{'data-semitones':gap.size,style:{left:gap.left+'%',width:gap.width+'%'}},[
          h('span',{class:'harmony-semitones','aria-hidden':'true'},
            Array.from({length:gap.size},()=>h('i'))),
          '半音'+gap.size+'つ',
        ])
      )),
    ]),
    studyKeyboard(studyKeys,pitches,'鍵盤でルートを選ぶ　'+tones,false,selectRoot),
  ])
}

/** @param {number} midi */
function whiteKeyLetter(midi){
  return noteLetters[scale.indexOf(midi%12)]
}

/** @param {number[]} whiteKeys @param {number[]} pitches @param {string} label @param {boolean} [showSyllables] @param {(degree:number)=>void} [selectRoot] */
function studyKeyboard(whiteKeys,pitches,label,showSyllables=false,selectRoot){
  return h('div',{class:'tutorial-keyboard harmony-keys',role:selectRoot?'group':'img','aria-label':label,
    style:{'--tutorial-key-count':whiteKeys.length}},[
    ...whiteKeys.map(midi=>h(selectRoot?'button':'span',{
      ...(selectRoot?{type:'button','aria-label':whiteKeyLetter(midi)+'をルートにする',
        onClick:()=>selectRoot(midi%12)}:{}),
      class:['tutorial-white',{active:pitches.includes(midi),'harmony-root':!showSyllables && pitches[0]===midi}]},
      showSyllables?pianoWhiteLabel(midi)+' '+whiteKeyLetter(midi):whiteKeyLetter(midi))),
    ...whiteKeys.slice(0,-1).map((midi,i)=>{
      const next=whiteKeys[i+1]
      if(next-midi!==2)return null
      const sharp=whiteKeyLetter(midi)+'♯'
      const flat=whiteKeyLetter(next)+'♭'
      return h(selectRoot?'button':'span',{
        ...(selectRoot?{type:'button','aria-label':sharp+'（'+flat+'）をルートにする',onClick:()=>selectRoot((midi+1)%12)}:{}),
        class:['tutorial-black',{active:pitches.includes(midi+1),'harmony-root':pitches[0]===midi+1}],
        style:{left:(i+1)*100/whiteKeys.length+'%'}},[
        h('span',sharp),h('span','('+flat+')'),
      ])
    }),
  ])
}
/** @param {HTMLElement} host @param {()=>void} back */
export function mountHarmonyTutorial(host, back) {
  const step=ref(-1), progression=ref([0,3,4,0]), primary=ref([0,3,4,0]), expanded=ref(false)
  const targetBar=ref(0), distance=ref(0)
  const distanceAnswers=ref(distanceQuestions.map(()=>''))
  const selectedForm=ref(/** @type {string|null} */ (null))
  const selectedRoot=ref(0)
  const comparison=ref(-1)
  const genre=ref(studioResearchGenres[0].id), playing=ref(''), error=ref('')
  const voice=new Instrument('melody'), keys=new Instrument('chord')
  const phrase=ref(/** @type {PitchedNote[]|undefined} */ (undefined))
  const melody=computed(()=>phrase.value?.length
    ? [...phrase.value,...phrase.value.map(n=>({...n,beat:n.beat+8}))]
    : sampleMelody)
  const activeBeat=ref(-1)
  const ensemble=tutorialBand()
  keys.setVolume(.25);
  let version=0
  /** @type {ReturnType<typeof setInterval>|undefined} */
  let timer
  function stop(){
    version++; clearInterval(timer); playing.value=''; activeBeat.value=-1
    voice.silence(); keys.silence(); ensemble.stop()
  }
  function chordsForStep(){return step.value===5 ? primary.value : progression.value}
  /** @param {string} label @param {number[]} degrees @param {boolean} [band] @param {boolean} [single] @param {number} [barPreview] @param {number[]} [distancePitches] */
  async function play(label, degrees, band=false, single=false, barPreview=-1, distancePitches){
    const study=(step.value===3 || step.value===4)?studyChord(selectedRoot.value,step.value,selectedForm.value):null
    stop()
    const request=version
    playing.value=label; error.value=''
    try {
      if(band){
        const player=await ensemble.prepare(genre.value,melody.value,degrees.map(d=>assignmentChords[d]))
        if(!player || request!==version)return
        const start=player.context.currentTime+.05
        let bar=0
        function tickBand(){
          if(!player)return
          const elapsed=player.context.currentTime-start
          if(player.context.state!=='running' || elapsed>=degrees.length*4*player.seconds+.25){stop();return}
          activeBeat.value=elapsed/player.seconds
          if(bar<degrees.length && bar*4*player.seconds<elapsed+.12){
            player.schedule(bar,start+bar*4*player.seconds)
            bar++
          }
        }
        timer=setInterval(tickBand,25);tickBand()
        return
      }
      await Promise.all([voice.ready(),keys.ready()])
      if(request!==version)return
      const harmony=degrees.map(d=>assignmentChords[d])
      /** @type {import('./composition-accompaniment.js').CompositionEvent[]} */
      let events=single?[]:compositionEvents(melody.value)
      const speed=.48
      keys.setTimbre('soft')
      harmony.forEach((chord,bar)=>events.push({beat:bar*4,kind:'keys',note:{notes:chord.upper,beat:0,duration:single?1.8:3.8,level:.9}}))
      if(study)events.push({beat:0,kind:'keys',note:{notes:study.pitches,beat:0,duration:1.8,level:.9}})
      distancePitches?.forEach((midi,beat)=>events.push({
        beat,kind:'keys',note:{notes:[midi],beat,duration:.85,level:.9},
      }))
      events.sort((a,b)=>a.beat-b.beat)
      const firstBeat=barPreview<0?0:4*barPreview
      if(barPreview>=0)events=events.filter(e=>e.beat>=firstBeat && e.beat<firstBeat+4)
      const ctx=voice.context
      if (!ctx) throw new Error('Audio unavailable')
      const clock=ctx
      const start=clock.currentTime+.05
      let index=0
      function tick(){
        if(clock.state!=='running'){stop();return}
        if(!single)activeBeat.value=firstBeat+(clock.currentTime-start)/speed
        while(index<events.length && start+(events[index].beat-firstBeat)*speed < clock.currentTime+.12){
          const e=events[index++], t=start+(e.beat-firstBeat)*speed
          if(e.kind==='melody' && e.note.midi!==null)voice.playAt([e.note.midi],t,e.note.length*speed*.88)
          if(e.kind==='keys')keys.playAt(e.note.notes,t,e.note.duration*speed,e.note.level)
        }
        if(clock.currentTime>start+(barPreview>=0?4:single?2:16)*speed+.25)stop()
      }
      timer=setInterval(tick,25);tick()
    }catch{if(request===version){stop();error.value='音を準備できませんでした。もう一度再生してね。'}}
  }
  /** @param {number} n */
  function go(n){
    stop(); error.value=''
    if(n===6&&!expanded.value){progression.value=[...primary.value];expanded.value=true}
    if(n===0 && step.value===-1){distance.value=0;distanceAnswers.value=distanceQuestions.map(()=>'');selectedRoot.value=0;selectedForm.value=null;comparison.value=-1;primary.value=[0,3,4,0];progression.value=[...primary.value];expanded.value=false;genre.value=studioResearchGenres[0].id}
    targetBar.value=0
    step.value=n
    nextTick(()=>host.querySelector('h1')?.focus())
    if(n===0)play('メロディだけ',[])
    if(n===7)play('完成した曲',progression.value,true)
  }
  /** @param {number} index */
  function compare(index){
    comparison.value=index
    const {label,degrees}=comparisons[index]
    void play(label,degrees)
  }
  /** @param {number} index */
  function listenToDistance(index){
    distance.value=index
    const {label,pitches}=distanceExamples[index]
    void play(label,[],false,true,-1,pitches)
  }
  /** @param {number} pc @param {string|null} [form] */
  function selectRoot(pc,form=null){
    selectedForm.value=form
    selectedRoot.value=pc
    playStep()
  }
  function playStep() {
    if(step.value===2){listenToDistance(distance.value);return}
    if(step.value===1){compare(Math.max(0,comparison.value));return}
    if (step.value===3 || step.value===4) { void play('和音',[],false,true); return }
    if (step.value<=1) { void play('メロディだけ',[]); return }
    void play('演奏',chordsForStep(),step.value>=7)
  }
  /** @param {ReturnType<typeof h>[]} children */
  const group=(children)=>h('div',{class:'composition-actions'},children)
  createApp({render(){
    const n=step.value
    if(n<0)return null
    const comparisonButtons=n===1?comparisons.map(({label},index)=>h('button',{
      type:'button',class:'harmony-comparison','aria-pressed':comparison.value===index,onClick:()=>compare(index),
    },label)):undefined
    const genrePicker=n>=6?h('label',{class:'composition-style'},[n===6?'伴奏ジャンル':null,h('select',{
      'aria-label':'伴奏ジャンル',
      value:n===7?genre.value:'',
      onChange:(/** @type {Event} */ event)=>{
        genre.value=/** @type {HTMLSelectElement} */ (event.target).value
        if(n===6)go(7)
        else void play('完成した曲',progression.value,true)
      },
    },[n===6?h('option',{disabled:true,value:''},'ジャンルを選ぶ'):null,
      ...studioResearchGenres.map(g=>h('option',{value:g.id},g.label))])]):null
    return [
      h(TutorialHeader,{onBack:back,onPlay:playStep,onStop:playing.value?stop:undefined,content:h('div',{class:'part-choice-picker'},[
        h('h1',{class:'composition-step-title',id:'harmony-title',tabindex:-1},n===7?'作曲編 2 · 完了':(n+1)+' / '+(steps.length-1)+'　'+steps[n]),
        h(TutorialArrowButtons,{previous:n>0?()=>go(n-1):undefined,next:n<6?()=>go(n+1):undefined,previousLabel:'前のステップ',nextLabel:'次のステップ'}),
      ])}),
      h(TutorialCompanion,{look:'bow lashes',line:n===0 && phrase.value?.length?'きみが作った2小節を、2回くり返して聴いてみよう。このメロディに和音をつけていくよ。':lines[n],hint:n===1?'ここからは、和音の作り方を一緒に見ていこう。':undefined,error:error.value,happy:n===7,perfect:n===7,onNext:n<6?()=>go(n+1):undefined,actions:n===7?[h('button',{type:'button',onClick:()=>{step.value=-1;go(0)}},'最初から'),genrePicker]:comparisonButtons,
        nextLabel:n<6?'次のステップ →':undefined}),
      n<=1?melodyScore(melody.value,n===1?comparisons[comparison.value]?.degrees??[]:[],activeBeat.value):null,
      n===2?h('p','ここからは英語の音名を使うよ。ドはC、レはDだよ。'):null,
      n===2?group(distanceExamples.map(({label},index)=>h('button',{type:'button',
        'aria-pressed':distance.value===index,onClick:()=>listenToDistance(index)},label))):null,
      n===2?studyKeyboard(studyKeys.slice(0,8),distanceExamples[distance.value].pitches,distanceExamples[distance.value].label,true):null,
      n===2?h('details',[
        h('summary','半音・全音のミニテスト（3問）'),
        ...distanceQuestions.map(({notes,answer,reason},index)=>{
          const choice=distanceAnswers.value[index]
          return h('fieldset',{class:'harmony-choices'},[
            h('legend',(index+1)+'問目　'+notes+' はどっち？'),
            group(distanceOptions.map(option=>h('button',{type:'button','aria-pressed':choice===option,
              onClick:()=>{distanceAnswers.value[index]=option}},option))),
            h('p',{role:'status'},choice===answer?'正解！ '+reason:choice?'鍵盤でいくつ進むか数えて、もう一度選んでみよう。':''),
          ])
        }),
      ]):null,
      (n===3 || n===4)?h('div',{class:'composition-actions harmony-comparison-grid',role:'group',
        'aria-label':n===3?'メジャーとマイナーを聴き比べる':'M7・m7・7を聴き比べる'},
        (n===3?['M7','m7']:['M7','m7','7']).flatMap(form=>comparisonRoots.map((pc,i)=>{
          const name=studyChord(pc,n,form).name
          const whiteKeysOnly=name===(n===3?triads[i].name:seventhNames[i])
          return h('button',{
            type:'button','aria-pressed':selectedRoot.value===pc && studyChord(pc,n,selectedForm.value).name===name,
            'aria-description':whiteKeysOnly?'白鍵だけで作れる和音':undefined,
            onClick:()=>selectRoot(pc,n===3 && whiteKeysOnly?null:form),
          },[name,whiteKeysOnly?h('span',{class:'harmony-white-key-mark','aria-hidden':'true'},'◇'):null])
        }))):null,
      (n===3 || n===4)?chordDiagram(selectedRoot.value,n,selectRoot,selectedForm.value):null,
      n===6?genrePicker:null,
      n===5?progressionLevels.map(level=>h('fieldset',{class:'harmony-choices'},[
        h('legend',level.label),
        group(level.examples.map(example=>h('button',{type:'button',
          'aria-pressed':example.every((degree,i)=>primary.value[i]===degree),
          onClick:()=>{
            primary.value=[...example]
            progression.value=[...example]
            void play('コード進行',example)
          },
        },example.map(degree=>assignmentChords[degree].name).join(' → ')))),
      ])):null,
      n===5?melodyScore(melody.value,primary.value,activeBeat.value):null,
      n>=6?melodyScore(melody.value,progression.value,activeBeat.value):null,

    ]
  }}).mount(host)
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
  window.addEventListener('pagehide',stop)

  const snapshot=()=>({
    courseVersion:2, phrase:phrase.value, step:step.value, primary:primary.value, progression:progression.value, expanded:expanded.value,
    genre:genre.value, targetBar:targetBar.value, comparison:comparison.value, distance:distance.value,
    distanceAnswers:distanceAnswers.value, selectedRoot:selectedRoot.value, selectedForm:selectedForm.value,
  })
  watch(snapshot, progress=>{
    if(!host.hidden) saveWebTutorialProgress('harmony', progress)
  }, {deep:true})
  return {
    /** @param {boolean} [restore] @param {PitchedNote[]} [incoming] */
    open(restore=false,incoming){
      const saved=/** @type {(ReturnType<typeof snapshot> & {selectedDegree?:number,studyToneCount?:number,selectedMinor?:boolean|null})|undefined} */ (restore?readWebTutorialProgress('harmony'):undefined)
      phrase.value=incoming ?? saved?.phrase
      if(saved && Number.isInteger(saved.step) && saved.step>=0 && saved.step<(saved.courseVersion===2?steps.length:9)){
        stop()
        const legacy=saved.selectedRoot===undefined
        step.value=legacy && (saved.step>=4 || (saved.step===3 && saved.studyToneCount===4))?saved.step+1:saved.step
        if(saved.courseVersion!==2 && step.value>=7)step.value--
        primary.value=saved.primary
        progression.value=saved.progression
        if(primary.value.join(',')==='0,0,3,4')primary.value=[0,3,4,0]
        if(progression.value.join(',')==='0,0,3,4')progression.value=[...primary.value]
        expanded.value=saved.expanded
        genre.value=saved.genre
        targetBar.value=saved.targetBar
        comparison.value=saved.comparison
        distance.value=saved.distance
        distanceAnswers.value=distanceQuestions.map((_,i)=>saved.distanceAnswers[i]??'')
        selectedRoot.value=legacy?(scale[saved.selectedDegree??0]??0):saved.selectedRoot
        const degree=scale.indexOf(selectedRoot.value)
        selectedForm.value=saved.selectedForm??null
        if(saved.selectedForm===undefined && typeof saved.selectedMinor==='boolean' && degree>=0 &&
          saved.selectedMinor!==triads[degree].name.endsWith('m')){
          selectedForm.value=saved.selectedMinor?'m7':'M7'
        }
        void nextTick(()=>host.querySelector('h1')?.focus())
        return
      }
      step.value=-1
      go(0)
    },
    stop,
  }
}
