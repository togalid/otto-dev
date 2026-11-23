import { chordRange } from './chord-range.js'
import { rhythmScaleChoices } from './studio-rhythm.js'
import { customChord, scaleIntervals } from './chord-harmony.js'

/** Pad dock bridges the standalone audition surface and the score editor.
 * @param {{key:(bar:number)=>number, notation:()=>string, section:()=>number, bars:()=>number, beats:(bar?:number)=>number,
 * frameUrl?:string, keyboardMoveAcrossBars?:boolean, beforeKeyboardMove?:()=>void, onKeyboardMove?:(bar:number,beat:number)=>void, keyboardEnabled?:()=>boolean, beatLength?:(bar:number)=>number, sidebar?:boolean, label?:(bar:number,id:string)=>string, reveal?:(bar:number)=>void, play:(bar:number)=>void, preview:(bar:number,beat:number,id:string)=>void, read:(bar:number,beat:number)=>string|null, write:(bar:number,beat:number,id:string|null)=>void, onRestore?:(bar:number,beat:number)=>void, onChordChange?:(before:(string|null)[][],after:(string|null)[][])=>unknown, undoChordChange?:(token:unknown)=>void, pages?:()=>{start:number,end:number}[], onTarget?:(target:{bar:number,beat:number,cells:{bar:number,beat:number}[],label:string|null}|null)=>void}} actions */
export function mountScorePad(actions) {
 const dock=document.createElement('section')
 dock.className='score-pad-dock';dock.hidden=true;dock.setAttribute('aria-label','コードPad入力')
 const sidebar=actions.sidebar ? document.querySelector('#detail-chord .chord-grid-scroll') : null
 const tools=sidebar
  ? `<fieldset class="segmented-control arrange-rhythm-scale" aria-label="コード入力の長さ">${rhythmScaleChoices.map(([value,label])=>`<label><input type="radio" name="pad-interval" value="${value}"${value===4?' checked':''}><span>${label}</span></label>`).join('')}</fieldset><button type="button" class="pad-notation" aria-label="コードの表示形式を切り替え"></button>`
  : '<div class="style-stepper pad-navigation" role="group" aria-label="入力位置を移動"><button type="button" class="prev" aria-label="前の入力位置">←</button><button type="button" class="next" aria-label="次の入力位置">→</button></div><label class="oto-checkbox"><input type="checkbox" checked> <span>順に入力</span></label><fieldset class="segmented-control pad-interval" aria-label="Pad入力の間隔"><label><input type="radio" name="pad-interval" value="2" checked><span>2拍</span></label><label><input type="radio" name="pad-interval" value="1"><span>1拍</span></label></fieldset><button type="button" class="close">閉じる</button>'
 dock.innerHTML=`<div class="score-pad-tools">${tools}</div><span class="score-pad-announcement" role="status" aria-live="polite"></span><iframe title="コード入力Pad" src="${actions.frameUrl ?? './chord-pad.html'}?embedded=1${sidebar?'&palette=1':''}${actions.frameUrl?'&lab=1':''}"></iframe>`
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
 const scoreResize = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(entries => {
  for (const entry of entries) dock.style.setProperty('--chord-score-height', `${entry.target.getBoundingClientRect().height}px`)
 })
 const notationButton=/** @type {HTMLButtonElement|null} */(dock.querySelector('.pad-notation'))
 const notationModes=['chord','roman']
 const nextNotation=()=>notationModes.includes(actions.notation()) ? notationModes[(notationModes.indexOf(actions.notation())+1)%notationModes.length] : 'chord'
 const deleteButton = document.createElement('button')
 deleteButton.type = 'button'
 deleteButton.className = 'pad-delete'
 deleteButton.textContent = 'コードを消す'
 deleteButton.title = '選択した小節途中のコードを消す (Delete)'
 if (sidebar) dock.querySelector('.score-pad-tools')?.append(deleteButton)
 notationButton?.addEventListener('click',()=>{
  const next=nextNotation()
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
 /** @type {{bar:number,beat:number,section:number,original:string}|null} */
 let voicingTarget=null

 /** @type {{section:number, bar:number, beat:number, before:(string|null)[][], after:(string|null)[][], detached:number[], backing?:unknown, group?:number}[]} */
 const history=[]
 /** @type {{rows:(string|null)[][], lengths:number[]}|null} */
 let copiedBars=null
 /** @type {{rows:(string|null)[][], lengths:number[]}|null} */
 let copiedPage=null
 function snapshot(){return Array.from({length:actions.bars()},(_,b)=>Array.from({length:actions.beats(b)},(_,i)=>actions.read(b,i)))}
 let inheritFirstPage = false
 /** @type {number[]} */
 let detachedPages = []
 function syncInheritedPages() {
  if(!inheritFirstPage || !actions.pages)return
  const [first,...pages]=actions.pages()
  if(!first || first.end<=first.start)return
  for(const page of pages){
   if(detachedPages.includes(page.start))continue
   for(let destination=page.start;destination<page.end;destination++){
    const source=first.start+(destination-page.start)%(first.end-first.start)
    for(let position=0;position<actions.beats(destination);position++){
     const value=position<actions.beats(source)?actions.read(source,position):null
     if(actions.read(destination,position)!==value)actions.write(destination,position,value)
    }
   }
  }
 }

 /** @param {()=>void} change */
 function recordChange(change, group = /** @type {number|undefined} */ (undefined)){
  const before=snapshot(), currentSection=actions.section(), detached=[...detachedPages]
  change()
  const edited=snapshot()
  if(inheritFirstPage && actions.pages){
   for(const page of actions.pages().slice(1)){
    if(!detachedPages.includes(page.start) && before.slice(page.start,page.end).some((row,index)=>JSON.stringify(row)!==JSON.stringify(edited[page.start+index]))) detachedPages.push(page.start)
   }
   syncInheritedPages()
  }
  const after=snapshot()
  if(JSON.stringify(before)!==JSON.stringify(after) || JSON.stringify(detached)!==JSON.stringify(detachedPages)) {
   const backing=actions.onChordChange?.(before,after)
   history.push({section:currentSection,bar,beat,before,after,detached,backing,group});if(history.length>100)history.shift()
  }
 }
 function undoChord(){
  cancelKeyboardPreview()
  typedChord = ''
  const group=history.at(-1)?.group
  do {
  const entry=history[history.length-1]
  if(!entry || entry.section!==actions.section() || JSON.stringify(snapshot())!==JSON.stringify(entry.after))return
  history.pop()
  if(entry.backing)actions.undoChordChange?.(entry.backing)
  detachedPages=[...entry.detached]
  entry.before.forEach((row,b)=>row.forEach((id,i)=>{if(actions.read(b,i)!==id)actions.write(b,i,id)}))
  bar=entry.bar;beat=entry.beat;section=entry.section
  previewing=false;previewId=null
  actions.reveal?.(bar)
  sync()
  actions.onRestore?.(bar,beat)
  } while(group !== undefined && history.at(-1)?.group === group)
 }

 let intervalManuallySelected=false
 /** @type {HTMLElement|null} */ let opener=null
 function updateInterval(){intervalGroup.disabled=!sequential()}
 /** @param {number} duration */
 function inputRange(duration){
  return chordRange(bar,beat,duration,actions.bars(),actions.beats,actions.beatLength ?? (()=>1),
   (b,i)=>actions.read(b,i)!==null)
 }
 function matchIntervalToPosition(){
  if(!sidebar || intervalManuallySelected)return
  const available=inputRange(4).cells.reduce((total,cell)=>total+(actions.beatLength?.(cell.bar) ?? 1),0)
  const remaining=Math.min(available,(actions.beats(bar)-beat)*(actions.beatLength?.(bar) ?? 1))
  const value=remaining >= 4 ? 4 : remaining >= 2 ? 2 : 1
  const choice=/** @type {HTMLInputElement|null} */(dock.querySelector(`input[name=pad-interval][value="${value}"]`))
  if(choice)choice.checked=true
 }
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
  if(sidebar){intervalManuallySelected=true;clearHover();sync()}
 })
 function sync(){
  deleteButton.disabled = beat === 0 || !actions.read(bar, beat)
  if(notationButton){
   const labels={chord:'コード名',number:'数字',roman:'ローマ字'}
   const mode=/** @type {'chord'|'number'|'roman'} */(actions.notation())
   const next=/** @type {'chord'|'number'|'roman'} */(nextNotation())
   notationButton.textContent=labels[next]
   notationButton.setAttribute('aria-label',`コードの表示形式を${labels[next]}に切り替え（現在：${labels[mode]}）`)
  }
  const measures=slots?.querySelectorAll('.chord-slot')
  if(sidebar && (section!==actions.section() || bar>=actions.bars() || measures?.[bar]?.hasAttribute('hidden') || beat>=actions.beats(bar))){
   const first=Array.from(measures ?? []).findIndex(slot=>!slot.hasAttribute('hidden'))
   bar=Math.max(0,first);beat=0;section=actions.section()
  }
  if(sidebar){matchIntervalToPosition();slots?.classList.toggle('pad-previewing',previewing)}
  document.querySelectorAll('.pad-input-target,.pad-input-range,.pad-preview-label').forEach(el=>{el.classList.remove('pad-input-target','pad-input-range','pad-preview-label');el.removeAttribute('data-preview-chord')})
  const cell=document.querySelectorAll('.chord-slot')[bar]?.querySelectorAll('.beat-chord')[beat]
  if(!dock.hidden)cell?.classList.add('pad-input-target')
  if(sidebar && cell){
   const range=inputRange(Number(interval()))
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
  frame.contentWindow?.dispatchEvent(new CustomEvent('oto-pad-state',{detail:{type:'oto-pad-key',key:actions.key(bar),notation:actions.notation(),skin:document.documentElement.dataset.skin ?? 'milk'}}))
 }
 function close(){if(sidebar){opener?.focus({preventScroll:true});return}dock.hidden=true;document.body.classList.remove('score-pad-open');sync();opener?.focus({preventScroll:true})}
 function deleteChord() {
  if (beat === 0 || !actions.read(bar, beat) || section !== actions.section()) return
  recordChange(()=>actions.write(bar, beat, null))
  let previous=barStart(bar)+beat-1
  while(previous>0){seek(previous);if(actions.read(bar,beat))break;previous--}
  if(previous===0)seek(0)
  revealTarget()
 }
 deleteButton.addEventListener('click', deleteChord)
 document.addEventListener('keydown', event => {
  if (!document.querySelector('[data-studio-chord-preview]') || (actions.frameUrl && dock.hidden)) return
  if (!event.defaultPrevented && (event.metaKey || event.ctrlKey) && !event.shiftKey && !event.altKey && event.code === 'KeyZ') {event.preventDefault(); undoChord(); return}
  if (event.key !== 'Delete' && event.key !== 'Backspace') return
  if (event.target instanceof HTMLElement && (event.target.isContentEditable || event.target.matches('input, textarea, select'))) return
  if (beat === 0 || !actions.read(bar, beat)) return
  event.preventDefault()
  deleteChord()
 })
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
 /** @param {MessageEvent['data']} data */
 function receive(data){
  if(dock.hidden)return
  if(sidebar && data?.type==='oto-pad-preview'){
   previewing=data.active===true
   previewId=previewing && typeof data.id==='string' ? data.id : null
   sync()
   return
  }
  if(data?.type==='oto-pad-undo'){if(document.querySelector('[data-studio-chord-preview]'))undoChord();return}
  if(data?.type==='oto-pad-close'){close();return}
  if(data?.type==='oto-pad-play'){if(section===actions.section()&&bar<actions.bars())actions.play(bar);return}
  if(data?.type!=='oto-pad-chord'||typeof data.id!=='string')return
  if(sidebar)sync()
  if(section!==actions.section()||bar>=actions.bars()){close();return}
  const id=data.id
  const range=sidebar ? inputRange(Number(interval())) : null
  recordChange(()=>actions.write(bar,beat,id), data.advance === false ? keyboardGroup : undefined)
  if (data.advance === false) setKeyboardPreview(bar, beat, id)
  clearTimeout(historyTimer)
  pendingHistory=id
  if (data.advance === false) historyTimer=setTimeout(flushHistory,1500)
  else flushHistory()
  if(sequential() && data.advance !== false){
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
 }
 let historyTimer = /** @type {ReturnType<typeof setTimeout> | undefined} */ (undefined)
 let pendingHistory = /** @type {string | undefined} */ (undefined)
 function flushHistory() {
  clearTimeout(historyTimer)
  if (pendingHistory) frame.contentWindow?.dispatchEvent(new CustomEvent('oto-pad-history',{detail:{id:pendingHistory}}))
  pendingHistory=undefined
 }
 /** @type {{bar:number,beat:number,id:string,section:number}|undefined} */
 let pendingKeyboardPreview
 function cancelKeyboardPreview() { pendingKeyboardPreview=undefined }
 function flushKeyboardPreview() {
  const pending = pendingKeyboardPreview
  cancelKeyboardPreview()
  if (pending && pending.section === actions.section()) actions.preview(pending.bar,pending.beat,pending.id)
 }
 /** @param {number} targetBar @param {number} targetBeat @param {string} id */
 function setKeyboardPreview(targetBar,targetBeat,id) {
  cancelKeyboardPreview()
  pendingKeyboardPreview={bar:targetBar,beat:targetBeat,id,section:actions.section()}
 }
 let typedChord = ''
 let keyboardGroup = 0
 let typedAt = 0
 let keyboardActive = true
 let keyboardHistoryStart = history.length
 /** @param {KeyboardEvent} event */
 function keyboardInput(event) {
  if (!actions.keyboardEnabled?.() || !keyboardActive || event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey || event.isComposing || event.repeat || document.querySelector('dialog[open]')) return
  const target = event.target
  if (target instanceof HTMLElement && (target.isContentEditable || target.closest('input, textarea, select, [contenteditable]'))) return
  if (event.key === 'Escape') {
   cancelKeyboardPreview()
   event.preventDefault()
   event.stopPropagation()
   while (history.length > keyboardHistoryStart && history.at(-1)?.section === actions.section() &&
          JSON.stringify(snapshot()) === JSON.stringify(history.at(-1)?.after)) undoChord()
   typedChord = ''
   clearTimeout(historyTimer)
   pendingHistory=undefined
   keyboardActive = false
   actions.onTarget?.(null)
   document.querySelectorAll('.pad-input-target,.pad-input-range').forEach(el=>el.classList.remove('pad-input-target','pad-input-range'))
   if (target instanceof HTMLElement) target.blur()
   if (frame.contentDocument?.activeElement) /** @type {HTMLElement} */(frame.contentDocument.activeElement).blur()
   return
  }
  if (event.key === 'Tab' || (event.key === ',' && !event.shiftKey)) {
   actions.beforeKeyboardMove?.()
   if (event.key === 'Tab') flushKeyboardPreview()
   else cancelKeyboardPreview()
   event.preventDefault()
   typedChord = ''
   flushHistory()
   keyboardHistoryStart = history.length
   let remaining = event.key === ',' ? 1 : 2
   const direction = event.key === 'Tab' && event.shiftKey ? -1 : 1
   const startingBar = bar
   while (remaining > 0 && (direction < 0 ? barStart(bar)+beat > 0 : barStart(bar)+beat < totalBeats()-1)) {
    if (direction > 0) remaining -= actions.beatLength?.(bar) ?? 1
    seek(barStart(bar)+beat+direction)
    if (direction > 0 && bar !== startingBar && !actions.keyboardMoveAcrossBars) break
    if (direction < 0) remaining -= actions.beatLength?.(bar) ?? 1
   }
   revealTarget()
   actions.onKeyboardMove?.(bar, beat)
   return
  }
  if (event.key === 'Enter' && !event.shiftKey) {
   flushKeyboardPreview()
   event.preventDefault()
   typedChord = ''
   flushHistory()
   keyboardHistoryStart = history.length
   if (bar < actions.bars()-1) {bar++;beat=0}
   revealTarget()
   return
  }
  if (event.key === 'Shift') return
  if (typedAt && performance.now() - typedAt > 1500) keyboardHistoryStart = history.length
  typedAt = performance.now()
  if (/^[1-7]$/.test(event.key) && !typedChord) {
   event.preventDefault()
   typedChord = event.key
   keyboardGroup++
   frame.contentWindow?.dispatchEvent(new CustomEvent('oto-pad-degree',{detail:{degree:Number(event.key),alter:0}}))
   return
  }
  if (/^[1-7]$/.test(typedChord) && ['#','-','♭'].includes(event.key)) {
   event.preventDefault()
   const degree = Number(typedChord)
   typedChord += event.key
   frame.contentWindow?.dispatchEvent(new CustomEvent('oto-pad-degree',{detail:{degree,alter:event.key === '#' ? 1 : 11}}))
   return
  }
  const augmented = /^([1-7])([#\-♭]?)\+(7?)$/.exec(typedChord + event.key)
  if (augmented) {
   event.preventDefault()
   typedChord += event.key
   const alter = augmented[2] === '#' ? 1 : augmented[2] ? 11 : 0
   receive({type:'oto-pad-chord',id:customChord({root:Number(augmented[1])-1,quality:'aug',extension:augmented[3] ? '7' : 'none',alter}),advance:false})
   return
  }
  const degreeSuffix = /^([1-7])([#\-♭]?)(m7-5)$/.exec(typedChord + event.key)
  if (degreeSuffix) {
   event.preventDefault()
   typedChord += event.key
   const alter = degreeSuffix[2] === '#' ? 1 : degreeSuffix[2] ? 11 : 0
   receive({type:'oto-pad-chord',id:customChord({root:Number(degreeSuffix[1])-1,quality:'dim',extension:'7',alter}),advance:false})
   return
  }
  if (/^[1-7][#\-♭]?(?:m|m7|m7-)$/.test(typedChord + event.key)) {
   event.preventDefault()
   typedChord += event.key
   return
  }
  const accidental = (event.key === '-' || event.key === '♭') && /(?:^[A-G]|\/[A-G])$/.test(typedChord) ? 'b' : event.key
  const next = typedChord + accidental
  if (/^[A-G][#b]?(?:d|di|dim7?|a|au|aug7?)(?:\/[A-G]?[#b]?)?$/.test(next)) {
   event.preventDefault()
   typedChord = next
   const shape = /^([A-G])([#b]?)(dim|aug)(7?)(?:\/([A-G])([#b]?))?$/.exec(next)
   if (!shape) return
   const pitchOf = (/** @type {string} */ note, /** @type {string} */ sign) =>
    ((/** @type {Record<string,number>} */ ({C:0,D:2,E:4,F:5,G:7,A:9,B:11}))[note] + (sign === '#' ? 1 : sign === 'b' ? -1 : 0) + 12) % 12
   const upper = pitchOf(shape[1], shape[2])
   const bass = shape[5] ? pitchOf(shape[5], shape[6]) : upper
   const relative = (bass - actions.key(bar) + 12) % 12
   let root = scaleIntervals.indexOf(relative), alter = 0
   if (root < 0) { root = scaleIntervals.indexOf((relative + 11) % 12); alter = 1 }
   const extension = shape[4] ? (shape[3] === 'dim' ? 'dim7' : '7') : 'none'
   const config = shape[5]
    ? {root, quality:'slash', extension:`pad_${(upper-bass+12)%12}_${shape[3]}${shape[4]}`, alter}
    : {root, quality:shape[3], extension, alter}
   receive({type:'oto-pad-chord', id:customChord(config), advance:false})
   return
  }
  if (/^[A-G][#b]?m?71(?:1)?$/.test(next)) {
   event.preventDefault()
   typedChord = next
   const eleven = /^([A-G])([#b]?)(m?)711$/.exec(next)
   if (!eleven) return
   const pitch = ({C:0,D:2,E:4,F:5,G:7,A:9,B:11})[/** @type {'A'|'B'|'C'|'D'|'E'|'F'|'G'} */ (eleven[1])]
   const relative = (pitch + (eleven[2] === '#' ? 1 : eleven[2] === 'b' ? -1 : 0) - actions.key(bar) + 24) % 12
   let root = scaleIntervals.indexOf(relative), alter = 0
   if (root < 0) { root = scaleIntervals.indexOf((relative + 11) % 12); alter = 1 }
   receive({type:'oto-pad-chord', id:customChord({root,quality:eleven[3] === 'm' ? 'min' : 'maj',extension:'7_11',alter}), advance:false})
   return
  }
  if (/^[A-G][#b]?7(?:9|[+\-](?:9(?:-(?:1(?:3)?)?)?)?)$/.test(next)) {
   event.preventDefault()
   typedChord = next
   const tension = /^([A-G])([#b]?)7(9|\+9|-9)(-13)?$/.exec(next)
   if (!tension) return
   const pitch = ({C:0,D:2,E:4,F:5,G:7,A:9,B:11})[/** @type {'A'|'B'|'C'|'D'|'E'|'F'|'G'} */ (tension[1])]
   const relative = (pitch + (tension[2] === '#' ? 1 : tension[2] === 'b' ? -1 : 0) - actions.key(bar) + 24) % 12
   let root = scaleIntervals.indexOf(relative), alter = 0
   if (root < 0) { root = scaleIntervals.indexOf((relative + 11) % 12); alter = 1 }
   const extension = tension[4] ? (tension[3] === '+9' ? 's9_b13' : 'b9_b13') : tension[3] === '9' ? '7_9' : tension[3] === '+9' ? 's9' : 'b9'
   receive({type:'oto-pad-chord', id:customChord({root,quality:'maj',extension,alter}), advance:false})
   return
  }
  if (/^[A-G][#b]?m7[-b♭](?:5)?(?:\/[A-G]?[#b]?)?$/.test(next)) {
   event.preventDefault()
   typedChord = next
   const halfDim = /^([A-G])([#b]?)m7[-b♭]5(?:\/([A-G])([#b]?))?$/.exec(next)
   if (!halfDim) return
   const pitchOf = (/** @type {string} */ note, /** @type {string} */ sign) =>
    ((/** @type {Record<string,number>} */ ({C:0,D:2,E:4,F:5,G:7,A:9,B:11}))[note] + (sign === '#' ? 1 : sign === 'b' ? -1 : 0) + 12) % 12
   const upper = pitchOf(halfDim[1], halfDim[2])
   const bass = halfDim[3] ? pitchOf(halfDim[3], halfDim[4]) : upper
   const relative = (bass - actions.key(bar) + 12) % 12
   let root = scaleIntervals.indexOf(relative), alter = 0
   if (root < 0) { root = scaleIntervals.indexOf((relative + 11) % 12); alter = 1 }
   const config = halfDim[3]
    ? {root, quality:'slash', extension:`pad_${(upper-bass+12)%12}_halfDim`, alter}
    : {root, quality:'dim', extension:'7', alter}
   receive({type:'oto-pad-chord', id:customChord(config), advance:false})
   return
  }
  if (/^[A-G][#b]?(?:s|su|sus|sus2|sus4|sus47|7s|7su|7sus|7sus4)(?:\/[A-G]?[#b]?)?$/.test(next)) {
   event.preventDefault()
   typedChord = next
   const sus = /^([A-G])([#b]?)(sus2|sus4|sus47|7sus4)(?:\/([A-G])([#b]?))?$/.exec(next)
   if (!sus) return
   const pitchOf = (/** @type {string} */ note, /** @type {string} */ sign) =>
    ((/** @type {Record<string,number>} */ ({C:0,D:2,E:4,F:5,G:7,A:9,B:11}))[note] + (sign === '#' ? 1 : sign === 'b' ? -1 : 0) + 12) % 12
   const upper = pitchOf(sus[1], sus[2])
   const bass = sus[4] ? pitchOf(sus[4], sus[5]) : upper
   const relative = (bass - actions.key(bar) + 12) % 12
   let root = scaleIntervals.indexOf(relative), alter = 0
   if (root < 0) { root = scaleIntervals.indexOf((relative + 11) % 12); alter = 1 }
   const quality = sus[3] === 'sus2' ? 'sus2' : 'sus4'
   const extension = sus[3] === 'sus47' || sus[3] === '7sus4' ? '7' : 'none'
   const config = sus[4]
    ? {root, quality:'slash', extension:`pad_${(upper-bass+12)%12}_${quality}${extension === '7' ? '7' : ''}`, alter}
    : {root, quality, extension, alter}
   receive({type:'oto-pad-chord', id:customChord(config), advance:false})
   return
  }
  if (!/^[A-G](?:#|b)?(?:m|M)?(?:6|7|9)?(?:\/[A-G]?(?:#|b)?)?$/.test(next)) {
   if (!/^[A-G]$/.test(event.key)) {typedChord = '';return}
   typedChord = event.key
   keyboardGroup++
  } else {
   if (!typedChord) keyboardGroup++
   typedChord = next
  }
  event.preventDefault()
  const match = /^([A-G])([#b]?)(m|M)?(6|7|9)?(?:\/([A-G])([#b]?))?$/.exec(typedChord)
  if (!match) return
  const pitch = ({C:0,D:2,E:4,F:5,G:7,A:9,B:11})[/** @type {'A'|'B'|'C'|'D'|'E'|'F'|'G'} */(match[1])]
  const upper = (pitch + (match[2] === '#' ? 1 : match[2] === 'b' ? -1 : 0) + 12) % 12
  const bassPitch = match[5] ? ({C:0,D:2,E:4,F:5,G:7,A:9,B:11})[/** @type {'A'|'B'|'C'|'D'|'E'|'F'|'G'} */(match[5])] : upper
  const bass = (bassPitch + (match[6] === '#' ? 1 : match[6] === 'b' ? -1 : 0) + 12) % 12
  const relative = (bass - actions.key(bar) + 12) % 12
  let root = scaleIntervals.indexOf(relative)
  let alter = 0
  if (root < 0) { root = scaleIntervals.indexOf((relative + 11) % 12); alter = 1 }
  const quality = match[3] === 'm' ? 'min' : 'maj'
  const extension = match[4] ? (match[3] === 'M' && match[4] !== '6' ? 'maj'+match[4] : match[4]) : 'none'
  const slashQuality = quality === 'min' ? 'min'+(match[4] ?? '') : match[4] === '6' ? 'maj6' : match[3] === 'M' && match[4] ? 'maj'+match[4] : match[4] ? 'dom'+match[4] : 'maj'
  const config = match[5]
   ? {root,quality:'slash',extension:`pad_${(upper-bass+12)%12}_${slashQuality}`,alter}
   : {root,quality,extension,alter}
  receive({type:'oto-pad-chord',id:customChord(config),advance:false})
 }
 document.addEventListener('keydown',keyboardInput,true)
 frame.addEventListener('load',()=>frame.contentDocument?.addEventListener('keydown',keyboardInput,true))
 frame.addEventListener('oto-pad-input',event=>receive(/** @type {CustomEvent} */(event).detail))
 window.addEventListener('message',event=>{
  if(event.origin===location.origin && event.source===frame.contentWindow)receive(event.data)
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
  close() { if (!dock.hidden) close() },
  position() { return `${section}:${bar}:${beat}` },
  acceptsMidiChord() {
   return !!actions.keyboardEnabled?.() && keyboardActive && !dock.hidden &&
     section === actions.section() && bar < actions.bars() && beat < actions.beats(bar)
  },
  /** @param {string} id */
  applyMidiChord(id) {
   if (!this.acceptsMidiChord()) return false
   cancelKeyboardPreview()
   flushHistory()
   typedChord = ''
   recordChange(()=>actions.write(bar,beat,id))
   keyboardHistoryStart = history.length
   revealTarget()
   actions.preview(bar,beat,id)
   return true
  },
  historyToken() { return history.at(-1) ?? null },
  /** @param {ReturnType<typeof snapshot>} state */
  matchesSnapshot(state) { return JSON.stringify(snapshot()) === JSON.stringify(state) },
  currentSnapshot() { return snapshot() },
  /** @param {typeof history[number]} token */
  canUndoToken(token) {
   return history.at(-1) === token && token.section === actions.section() &&
    JSON.stringify(snapshot()) === JSON.stringify(token.after)
  },
  /** @param {typeof history[number]} token */
  undoToken(token) {
   if(!this.canUndoToken(token)) return false
   undoChord()
   return true
  },
  inheritance() { return inheritFirstPage ? {detached:[...detachedPages]} : undefined },
  /** @param {{detached:number[]}|undefined} state */
  setInheritance(state) {
   inheritFirstPage=!!state
   detachedPages=state ? [...state.detached] : []
   history.length=0
   syncInheritedPages()
  },
  /** @param {number} first @param {number} last */
  copyPage(first, last) {
   if(first < 0 || first >= last || last > actions.bars()) return false
   copiedPage = {
    rows:Array.from({length:last-first}, (_, offset) => Array.from({length:actions.beats(first+offset)}, (_, beat) => actions.read(first+offset, beat))),
    lengths:Array.from({length:last-first}, (_, offset) => actions.beatLength?.(first+offset) ?? 1),
   }
   return true
  },
  /** @param {number} first @param {number} last */
  canPastePage(first, last) {
   return !!copiedPage && first >= 0 && first < last && last <= actions.bars()
  },
  /** @param {number} first @param {number} last */
  pastePage(first, last) {
   if(!copiedPage || !this.canPastePage(first,last)) return false
   const page = copiedPage
   const count = Math.min(last - first, page.rows.length)
   const rows = page.rows.slice(0, count).map((source, offset) => {
    const destination = first + offset
    const sourceStep = page.lengths[offset]
    const destinationStep = actions.beatLength?.(destination) ?? 1
    const destinationCount = actions.beats(destination)
    const copiedLength = Math.min(source.length * sourceStep, destinationCount * destinationStep)
    const row = Array.from({length:destinationCount}, (_, position) => actions.read(destination, position))
    for(let position = 0; position < destinationCount; position++) {
     if(position * destinationStep < copiedLength) row[position] = null
    }
    source.forEach((chord, position) => {
     const sourceBeat = position * sourceStep
     if(chord === null || sourceBeat >= copiedLength) return
     const lastTarget = Math.min(destinationCount - 1, Math.ceil(copiedLength / destinationStep) - 1)
     const target = Math.min(lastTarget, Math.round(sourceBeat / destinationStep))
     row[target] = chord
    })
    return row
   })
   this.replaceBars(first,rows)
   return true
  },
  /** @param {number} first */
  copyBars(first) {
   if(first < 0 || first + 2 > actions.bars()) return false
   copiedBars={rows:[0,1].map(offset=>Array.from({length:actions.beats(first+offset)},(_,beat)=>actions.read(first+offset,beat))), lengths:[0,1].map(offset=>actions.beatLength?.(first+offset) ?? 1)}
   return true
  },
  /** @param {number} first */
  canPasteBars(first) {
   return !!copiedBars && first>=0 && first+2<=actions.bars() && copiedBars.rows.every((row,offset)=>row.length===actions.beats(first+offset) && copiedBars?.lengths[offset]===(actions.beatLength?.(first+offset) ?? 1))
  },
  /** @param {number} first @param {(string|null)[][]} rows */
  replaceBars(first, rows) {
   if(first<0 || !rows.length || first+rows.length>actions.bars())return
   bar=first;beat=0;section=actions.section()
   previewing=false;previewId=null
   recordChange(()=>rows.forEach((row,offset)=>row.forEach((id,position)=>{
    if(actions.read(first+offset,position)!==id)actions.write(first+offset,position,id)
   })))
   revealTarget()
  },
  /** @param {number} first */
  pasteBars(first) {
   if(copiedBars && this.canPasteBars(first))this.replaceBars(first,copiedBars.rows)
  },
  /** @param {number} nextBar @param {number} nextBeat */
  select(nextBar, nextBeat) {
   cancelKeyboardPreview();flushHistory();keyboardActive=true;typedChord='';keyboardHistoryStart=history.length
   bar=nextBar;beat=nextBeat;section=actions.section()
   previewing=false;previewId=null
   sync()
  },
  /** @param {Element | null} target */
  placeIn(target) {
   previewing=false;previewId=null
   scoreResize?.disconnect()
   const home=sidebar?.parentElement
   const destination=target ?? home
   if(destination && dock.parentElement!==destination)destination.append(dock)
   const pageActions = document.querySelector('#studio-chord-delete-host')
   const deleteHome = dock.querySelector('.score-pad-tools')
   if(target && pageActions) pageActions.append(deleteButton)
   else if(deleteHome) deleteHome.append(deleteButton)
   if(target){
    const score=target.parentElement?.querySelector('.arrange-score')
    if(score) {
     dock.style.setProperty('--chord-score-height', `${score.getBoundingClientRect().height}px`)
     scoreResize?.observe(score)
    }
    sync()
   }
  },
 }
}
