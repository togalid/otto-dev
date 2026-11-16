import { chordRange } from './chord-range.js'
import { rhythmScaleChoices } from './studio-rhythm.js'

/** Pad dock bridges the standalone audition surface and the score editor.
 * @param {{key:(bar:number)=>number, notation:()=>string, section:()=>number, bars:()=>number, beats:(bar?:number)=>number,
 * beatLength?:(bar:number)=>number, writeRange?:(bar:number,beat:number,id:string,duration:number)=>void, sidebar?:boolean, label?:(bar:number,id:string)=>string, reveal?:(bar:number)=>void, play:(bar:number)=>void, preview:(bar:number,beat:number,id:string)=>void, read:(bar:number,beat:number)=>string|null, write:(bar:number,beat:number,id:string|null)=>void, onTarget?:(target:{bar:number,beat:number,cells:{bar:number,beat:number}[],label:string|null})=>void}} actions */
export function mountScorePad(actions) {
 const dock=document.createElement('section')
 dock.className='score-pad-dock';dock.hidden=true;dock.setAttribute('aria-label','コードPad入力')
 const sidebar=actions.sidebar ? document.querySelector('#detail-chord .chord-grid-scroll') : null
 const tools=sidebar
  ? `<fieldset class="segmented-control arrange-rhythm-scale" aria-label="コード入力の長さ">${rhythmScaleChoices.map(([value,label])=>`<label><input type="radio" name="pad-interval" value="${value}"${value===2?' checked':''}><span>${label}</span></label>`).join('')}</fieldset><button type="button" class="pad-notation" aria-label="コードの表示形式を切り替え"></button>`
  : '<div class="style-stepper pad-navigation" role="group" aria-label="入力位置を移動"><button type="button" class="prev" aria-label="前の入力位置">←</button><button type="button" class="next" aria-label="次の入力位置">→</button></div><label class="oto-checkbox"><input type="checkbox" checked> <span>順に入力</span></label><fieldset class="segmented-control pad-interval" aria-label="Pad入力の間隔"><label><input type="radio" name="pad-interval" value="2" checked><span>2拍</span></label><label><input type="radio" name="pad-interval" value="1"><span>1拍</span></label></fieldset><button type="button" class="close">閉じる</button>'
 dock.innerHTML=`<div class="score-pad-tools">${tools}</div><span class="score-pad-announcement" role="status" aria-live="polite"></span><iframe title="コード入力Pad" src="./chord-pad.html?embedded=1${sidebar?'&palette=1':''}"></iframe>`
 if(sidebar){
  const layout=document.createElement('div')
  layout.className='studio-chord-layout'
  sidebar.before(layout)
  layout.append(sidebar,dock)
  dock.classList.add('studio-chord-palette')
  dock.hidden=false
 }else document.body.append(dock)
 const position=/** @type {HTMLElement} */(dock.querySelector('.score-pad-announcement'))
 const frame=/** @type {HTMLIFrameElement} */(dock.querySelector('iframe'))
 const notationButton=/** @type {HTMLButtonElement|null} */(dock.querySelector('.pad-notation'))
 notationButton?.addEventListener('click',()=>{
  const modes=['chord','number','roman']
  const next=modes[(modes.indexOf(actions.notation())+1)%modes.length]
  const input=/** @type {HTMLInputElement|null} */(document.querySelector(`#notation input[value="${next}"]`))
  if(input){input.checked=true;input.dispatchEvent(new Event('change',{bubbles:true}))}
 })
 const advance=dock.querySelector('input[type=checkbox]')
 const sequential=()=>sidebar || (advance instanceof HTMLInputElement && advance.checked)
 const interval=()=>/** @type {HTMLInputElement} */(dock.querySelector('input[name=pad-interval]:checked')).value
 const intervalGroup=/** @type {HTMLFieldSetElement} */(dock.querySelector('.score-pad-tools fieldset'))
 const prev=dock.querySelector('.prev')
 const next=dock.querySelector('.next')
 let bar=0,beat=0,section=0
 /** @type {HTMLElement|null} */ let opener=null
 function updateInterval(){intervalGroup.disabled=!sequential()}
 advance?.addEventListener('change',updateInterval)
 updateInterval()
 /** @param {number} index */
 function barStart(index){let count=0;for(let i=0;i<index;i++)count+=actions.beats(i);return count}
 function totalBeats(){return barStart(actions.bars())}
 /** @param {number} value */
 function seek(value){let next=Math.max(0,Math.min(totalBeats()-1,value));bar=0;while(bar<actions.bars()-1 && next>=actions.beats(bar)){next-=actions.beats(bar);bar++}beat=next}
 const slots=document.querySelector('#chord-slots')
 let previewing=false
 /** @type {string | null} */ let previewId=null
 intervalGroup.addEventListener('change',()=>{
  if(sidebar){clearHover();sync()}
 })
 function sync(){
  if(notationButton){
   const labels={chord:'コード名',number:'数字',roman:'ローマ字'}
   const mode=/** @type {'chord'|'number'|'roman'} */(actions.notation())
   notationButton.textContent=labels[mode]
   notationButton.setAttribute('aria-label',`コードの表示形式 ${labels[mode]}、押して切り替え`)
  }
  const measures=slots?.querySelectorAll('.chord-slot')
  if(sidebar && (section!==actions.section() || bar>=actions.bars() || measures?.[bar]?.hasAttribute('hidden') || beat>=actions.beats(bar))){
   const first=Array.from(measures ?? []).findIndex(slot=>!slot.hasAttribute('hidden'))
   bar=Math.max(0,first);beat=0;section=actions.section()
  }
  if(sidebar)slots?.classList.toggle('pad-previewing',previewing)
  document.querySelectorAll('.pad-input-target,.pad-input-range,.pad-preview-label').forEach(el=>{el.classList.remove('pad-input-target','pad-input-range','pad-preview-label');el.removeAttribute('data-preview-chord')})
  const cell=document.querySelectorAll('.chord-slot')[bar]?.querySelectorAll('.beat-chord')[beat]
  if(!dock.hidden)cell?.classList.add('pad-input-target')
  if(sidebar && cell){
   const range=chordRange(bar,beat,Number(interval()),actions.bars(),actions.beats,actions.beatLength ?? (()=>1))
   actions.onTarget?.({bar,beat,cells:range.cells,label:previewing && previewId ? actions.label?.(bar,previewId) ?? null : null})
   for(const pos of range.cells)document.querySelectorAll('.chord-slot')[pos.bar]?.querySelectorAll('.beat-chord')[pos.beat]?.classList.add('pad-input-range')
   if(previewing && previewId && actions.label){
    cell.classList.add('pad-preview-label')
    cell.setAttribute('data-preview-chord',actions.label(bar,previewId))
   }
  }
  position.textContent=`${bar+1}小節・${beat+1}拍目`
  if(prev instanceof HTMLButtonElement)prev.disabled=bar===0&&beat===0
  if(next instanceof HTMLButtonElement)next.disabled=barStart(bar)+beat>=totalBeats()-1
  frame.contentWindow?.postMessage({type:'oto-pad-key',key:actions.key(bar),notation:actions.notation(),skin:document.documentElement.dataset.skin ?? 'milk'},frame.ownerDocument.location.origin)
 }
 function close(){if(sidebar){opener?.focus({preventScroll:true});return}dock.hidden=true;document.body.classList.remove('score-pad-open');sync();opener?.focus({preventScroll:true})}
 dock.querySelector('.close')?.addEventListener('click',close)
 dock.addEventListener('keydown',event=>{if(event.key==='Escape')close()})
 frame.addEventListener('load',sync)
 if(sidebar && slots)new MutationObserver(sync).observe(slots,{subtree:true,attributes:true,attributeFilter:['hidden']})
 function revealTarget(){actions.reveal?.(bar);sync()}
 new MutationObserver(sync).observe(document.documentElement,{attributes:true,attributeFilter:['data-skin']})
 document.querySelector('#notation')?.addEventListener('change',sync)
 /** @param {number} direction */
 function move(direction){
  if(section!==actions.section()){close();return}
  const step=sequential()?Number(interval()):1
  const position=barStart(bar)+beat+direction*step
  seek(position);revealTarget()
  document.querySelector('.pad-input-target')?.scrollIntoView({block:'nearest',behavior:'smooth'})
 }
 prev?.addEventListener('click',()=>move(-1));next?.addEventListener('click',()=>move(1))
 window.addEventListener('message',event=>{
  if(event.origin!==location.origin||event.source!==frame.contentWindow||dock.hidden)return
  if(sidebar && event.data?.type==='oto-pad-preview'){
   previewing=event.data.active===true
   previewId=previewing && typeof event.data.id==='string' ? event.data.id : null
   sync()
   return
  }
  if(event.data?.type==='oto-pad-close'){close();return}
  if(event.data?.type==='oto-pad-play'){if(section===actions.section()&&bar<actions.bars())actions.play(bar);return}
  if(event.data?.type!=='oto-pad-chord'||typeof event.data.id!=='string')return
  if(sidebar)sync()
  if(section!==actions.section()||bar>=actions.bars()){close();return}
  const id=event.data.id
  const range=sidebar ? chordRange(bar,beat,Number(interval()),actions.bars(),actions.beats,actions.beatLength ?? (()=>1)) : null
  if(sidebar && actions.writeRange)actions.writeRange(bar,beat,id,Number(interval()))
  else actions.write(bar,beat,id)
  if(sequential()){
   const step=Number(interval())
   if(sidebar){
    if(range?.end){bar=range.end.bar;beat=range.end.beat}
   }else{
    const next=barStart(bar)+beat+step
    if(next<totalBeats())seek(next)
   }
  }
  revealTarget()
  document.querySelector('.pad-input-target')?.scrollIntoView({block:'nearest',behavior:'smooth'})
 })
 /** @type {Element | undefined} */
 let hoverTarget
 function clearHover(){hoverTarget?.classList.remove('pad-hover-target');hoverTarget=undefined}
 if(sidebar && slots){
  /** @param {Event} event */
  const showHover=event=>{
   clearHover()
   const cell=event.target instanceof Element?event.target.closest('.beat-chord'):null
   const cells=Array.from(cell?.closest('.chord-slot')?.querySelectorAll('.beat-chord') ?? [])
   if(!cell)return
   hoverTarget=cells[cells.indexOf(cell)]
   hoverTarget?.classList.add('pad-hover-target')
  }
  slots.addEventListener('pointerover',showHover)
  slots.addEventListener('pointerleave',clearHover)
  slots.addEventListener('focusin',showHover)
  slots.addEventListener('focusout',clearHover)
 }
 slots?.addEventListener('click',event=>{
  const target=event.target instanceof Element?event.target.closest('.score-chord-edit'):null
  if(!target)return
  event.preventDefault();event.stopPropagation()
  const slot=target.closest('.chord-slot'),cell=target.closest('.beat-chord')
  if(!slot||!cell)return
  bar=Array.from(document.querySelectorAll('.chord-slot')).indexOf(slot)
  beat=Array.from(slot.querySelectorAll('.beat-chord')).indexOf(cell)
  const chord=actions.read(bar,beat)
  if(chord)actions.preview(bar,beat,chord)
  const preferredInterval = beat % 2 === 0 && actions.beats(bar) - beat >= 2 ? '2' : '1'
  const choice = /** @type {HTMLInputElement | null} */ (dock.querySelector(`input[name=pad-interval][value="${preferredInterval}"]`))
  if (!sidebar && choice) choice.checked = true
  section=actions.section();opener=/** @type {HTMLElement} */(target)
  dock.hidden=false;if(!sidebar)document.body.classList.add('score-pad-open');sync()
  if(!sidebar)cell.scrollIntoView({block:'center',behavior:'smooth'})
 },true)
 return {
  /** @param {number} nextBar @param {number} nextBeat */
  select(nextBar, nextBeat) {
   bar=nextBar;beat=nextBeat;section=actions.section()
   previewing=false;previewId=null
   sync()
  },
  /** @param {Element | null} target */
  placeIn(target) {
   previewing=false;previewId=null
   const home=sidebar?.parentElement
   const destination=target ?? home
   if(destination && dock.parentElement!==destination)destination.append(dock)
   if(target)sync()
  },
 }
}
