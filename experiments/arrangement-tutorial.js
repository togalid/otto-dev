import './composition-lab.js?style=33'
import {createApp,h,nextTick,ref} from '../dist/vendor/vue.runtime.esm-browser.prod.js'
import {TutorialArrowButtons,TutorialCompanion,TutorialHeader} from '../dist/tutorial-view.js'

const lessons = [
  ['ジャンルを選ぼう','好きなスタイルを選んで再生しよう。まずは全員の音。そのあと、ひとつずつ楽器を聴いてみよう。'],
  ['メロディ','歌のように聞こえるのがメロディ。音色をひとつ変えて、同じ音の並びがどんな声になるか聴こう。次は奏法を変えて、音のつながりを聴いてみて。','melody'],
  ['和音（バッキング）','メロディの後ろで和音を鳴らすパートだよ。鍵盤やギターの音色を選んで、和音を伸ばす感じと刻む感じを聴き比べよう。','backing'],
  ['ベース','低い音が和音とリズムをつないでいるよ。音色を選んだら、奏法も変えて、音の長さや動きに耳を向けよう。','bass'],
  ['ドラム','音色でキットを、奏法で叩き方を変えられるよ。キックとスネアがどこで鳴るか聴いてみよう。','drums'],
  ['みんなで演奏','全員でもう一度聴こう。選んだ音色と奏法が重なると、きみのアレンジになるよ。このまま実験室で続きをどうぞ。'],
]
const step=ref(0)
const panel=document.querySelector('#idea-d')
const rows=Array.from(panel.querySelectorAll('.rack-unit'))
const guide=document.querySelector('#arrangement-guide')
const preset=panel.querySelector('[data-preset]')
const transport=panel.querySelector('[data-play]')
const soloed=()=>panel.querySelector('.rack-solo[aria-pressed="true"]')
function clearSolo(){soloed()?.click()}
function showPart(){
  clearSolo()
  for(const row of rows) row.removeAttribute('data-lesson-part')
  let part=lessons[step.value][2]
  if(!part)return
  const find=id=>rows.find(row=>row.dataset.mixPart===id)
  if(part==='backing' && find('backing').dataset.enabled==='false' && find('guitar').dataset.enabled==='true')part='guitar'
  const row=find(part)
  row.setAttribute('data-lesson-part','')
  if(row.dataset.enabled==='false')row.querySelector('.rack-power').click()
  row.querySelector('.rack-solo').click()
}
function go(index){
  step.value=index
  showPart()
  nextTick(()=>guide.querySelector('h1')?.focus())
}
function finish(){
  clearSolo()
  document.body.classList.remove('is-guided')
  guide.hidden=true
  preset.removeEventListener('change',applyStep)
  transport.focus()
}
function applyStep(){queueMicrotask(showPart)}
preset.addEventListener('change',applyStep)
document.body.classList.add('is-guided')
createApp({render(){
  const index=step.value
  const next=index===lessons.length-1?finish:()=>go(index+1)
  return [
    h(TutorialHeader,{onBack:finish,content:h('div',{class:'part-choice-picker'},[
      h('h1',{class:'composition-step-title',tabindex:-1},(index+1)+' / 6　'+lessons[index][0]),
      h(TutorialArrowButtons,{previous:index?()=>go(index-1):undefined,next:index<5?next:undefined,previousLabel:'前のステップ',nextLabel:'次のステップ'}),
    ])}),
    h(TutorialCompanion,{line:lessons[index][1],advance:next,happy:index===5,hint:index===5?'実験室で続ける →':'次へ →'}),
  ]
}}).mount(guide)
