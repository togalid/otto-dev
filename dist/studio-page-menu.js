import { barMeters } from './progression.js'
import { keys } from './music.js'
import { scoreKeyFifths, scoreKeySignature, scoreStaffStep } from './score-navigation.js'

/** @param {{breaks:()=>number[],sectionLabel:(bar:number)=>string|undefined,setSectionLabel:(bar:number,label:string|undefined)=>void,toggle:(bar:number)=>void,show:(bar:number)=>void,bpm:(bar:number)=>number,setBpm:(bar:number,value:number)=>void,meter:(bar:number)=>number|string,setMeter:(bar:number,value:number|string,onlyOne:boolean)=>void,key:(bar:number)=>number,keyLabel:(bar:number,key:number)=>string,setKey:(bar:number,value:number,onlyOne:boolean)=>string|void,editBar?:(bar:number,operation:'insert'|'delete')=>Promise<void>,undoBarEdit?:()=>Promise<void>,canUndoBarEdit?:()=>boolean}} actions */
export function mountStudioPageMenu(actions){
 const dialog=document.createElement('dialog')
 dialog.className='studio-page-menu'
 const title=document.createElement('h2')
 title.id='studio-page-menu-title'
 dialog.setAttribute('aria-labelledby',title.id)
 const insert=document.createElement('button')
 insert.type='button';insert.textContent='この小節の前に挿入'
 const remove=document.createElement('button')
 remove.type='button';remove.textContent='この小節を削除'
 const undoEdit=document.createElement('button')
 undoEdit.type='button';undoEdit.textContent='小節編集を元に戻す'
 const feedback=document.createElement('p')
 feedback.setAttribute('role','status')
 const cancel=document.createElement('button')
 cancel.type='button';cancel.textContent='キャンセル'
 const label=document.createElement('label')
 label.textContent='拍子 '
 const meter=document.createElement('select')
 meter.setAttribute('aria-label','拍子')
 for(const value of barMeters){
  const option=document.createElement('option')
  option.value=String(value);option.textContent=typeof value==='number'?`${value}/4`:value
  meter.append(option)
 }
 label.append(meter)
 const scopeLabel=document.createElement('label')
 scopeLabel.textContent='適用範囲 '
 const scope=document.createElement('select')
 scope.setAttribute('aria-label','拍子の適用範囲')
 for(const [value,text] of [['following','これ以降の小節'],['single','この小節のみ']]){
  const option=document.createElement('option');option.value=value;option.textContent=text;scope.append(option)
 }
 scopeLabel.append(scope)
 const apply=document.createElement('button')
 apply.type='button';apply.textContent='拍子を変更'
 const sectionLabel=document.createElement('label')
 sectionLabel.textContent='セクション名 '
 const sectionName=document.createElement('input')
 sectionName.maxLength=16
 sectionLabel.append(sectionName)
 const saveSection=document.createElement('button')
 saveSection.type='button'
 saveSection.textContent='セクション名を保存'
 const sectionRow=document.createElement('div')
 sectionRow.className='studio-page-menu-row'
 sectionRow.append(sectionLabel,saveSection)
 const meterFields=document.createElement('div')
 meterFields.className='studio-page-menu-fields'
 meterFields.append(label,scopeLabel)
 const meterRow=document.createElement('div')
 meterRow.className='studio-page-menu-row'
 meterRow.append(meterFields,apply)
 const keyLabel=document.createElement('label')
 keyLabel.textContent='転調先 '
 const key=document.createElement('select')
 keys.forEach((_,index)=>{
  const option=document.createElement('option')
  option.value=String(index);key.append(option)
 })
 keyLabel.append(key)
 const keyScopeLabel=/** @type {HTMLLabelElement} */ (scopeLabel.cloneNode(true))
 const keyScope=/** @type {HTMLSelectElement} */ (keyScopeLabel.querySelector('select'))
 keyScope.setAttribute('aria-label','転調の適用範囲')
 const keyFields=document.createElement('div')
 keyFields.className=meterFields.className
 keyFields.append(keyLabel,keyScopeLabel)
 const keyApply=document.createElement('button')
 keyApply.type='button';keyApply.textContent='転調する'
 const keyRow=document.createElement('div')
 keyRow.className=meterRow.className
 keyRow.append(keyFields,keyApply)
 const keyPreview=document.createElementNS('http://www.w3.org/2000/svg','svg')
 keyPreview.classList.add('studio-key-preview')
 keyPreview.setAttribute('viewBox','0 0 140 48')
 keyPreview.setAttribute('role','img')
 function refreshKeyPreview(){
  const fifths=scoreKeyFifths(Number(key.value))
  const signature=scoreKeySignature(fifths)
  keyPreview.setAttribute('aria-label', fifths ? `調号 ${fifths > 0 ? 'シャープ' : 'フラット'}${signature.length}個` : '調号なし')
  const lines=Array.from({length:5},(_,index)=>`M1 ${12+index*6}H139`).join(' ')
  const signs=signature.map(({midi,sign},index)=>
    `<text x="${30+index*13}" y="${12+(scoreStaffStep(77)-scoreStaffStep(midi))*3}">${sign === '♯' ? '&#xE262;' : '&#xE260;'}</text>`).join('')
  keyPreview.innerHTML=`<path d="${lines}" fill="none" stroke="currentColor" stroke-width=".7"/><g fill="currentColor" font-size="24"><text x="4" y="30">&#xE050;</text>${signs}</g>`
 }
 key.addEventListener('change',refreshKeyPreview)
 const bpmLabel=document.createElement('label')
 bpmLabel.textContent='BPM '
 const bpm=document.createElement('input')
 bpm.type='number';bpm.min='40';bpm.max='200';bpm.step='0.1';bpm.required=true
 bpm.setAttribute('aria-label','BPM')
 bpmLabel.append(bpm)
 const bpmApply=document.createElement('button')
 bpmApply.type='button';bpmApply.textContent='BPMを変更'
 const bpmRow=document.createElement('div')
 bpmRow.className='studio-page-menu-row'
 bpmRow.append(bpmLabel,bpmApply)
 const actionsRow=document.createElement('div')
 actionsRow.className='studio-page-menu-actions'
 actionsRow.append(insert,remove,undoEdit)
 dialog.append(feedback)
 const footer=document.createElement('div')
 footer.className='studio-page-menu-footer'
 footer.append(cancel)
 dialog.append(title,sectionRow,meterRow,keyRow,keyPreview,bpmRow,actionsRow,footer);document.body.append(dialog)
 let bar=0, timer=0, moved=false, suppress=false
 /** @type {HTMLElement|null} */ let origin=null
 /** @param {HTMLElement} target */
 function open(target){
  const value=Number(target.dataset.pageBar)
  if(!Number.isInteger(value)||value<0)return
  bar=value;origin=target;suppress=true
  title.textContent=`${bar+1}小節目`
  sectionName.value=actions.sectionLabel(bar) ?? ''
  meter.value=String(actions.meter(bar))
  bpm.value=String(actions.bpm(bar))
  scope.value='single'
  for (const option of Array.from(key.options)) option.textContent=actions.keyLabel(bar,Number(option.value))
  key.value=String(actions.key(bar))
  refreshKeyPreview()
  keyScope.value='following'
  feedback.textContent=''
  insert.hidden=!actions.editBar;remove.hidden=!actions.editBar;undoEdit.hidden=!actions.canUndoBarEdit?.()
  dialog.setAttribute('aria-label',`${bar+1}小節目のメニュー`)
  dialog.showModal();meter.focus()
 }
 saveSection.addEventListener('click',()=>{
  actions.setSectionLabel(bar,sectionName.value.trim() || undefined)
  if (bar > 0 && !actions.breaks().includes(bar)) actions.toggle(bar)
  dialog.close()
  actions.show(bar)
 })
 sectionName.addEventListener('keydown',event=>{
  if(event.key==='Enter' && !event.isComposing){event.preventDefault();saveSection.click()}
 })
 apply.addEventListener('click',()=>{
  const value=barMeters.find(item=>String(item)===meter.value)
  if(value!==undefined){actions.setMeter(bar,value,scope.value==='single');dialog.close()}
 })
 bpmApply.addEventListener('click',()=>{
  if (!bpm.reportValidity()) return
  actions.setBpm(bar,bpm.valueAsNumber)
  dialog.close()
 })
 keyApply.addEventListener('click',()=>{
  if (key.selectedIndex < 0) return
  const error=actions.setKey(bar,Number(key.value),keyScope.value==='single')
  if(error){feedback.textContent=error;return}
  dialog.close()
 })
 for(const [button,operation] of /** @type {const} */ ([[insert,'insert'],[remove,'delete']])) button.addEventListener('click', async()=>{
  try {button.disabled=true;await actions.editBar?.(bar,operation);dialog.close()}
  catch(error){feedback.textContent=error instanceof Error ? error.message : '小節を編集できませんでした。'}
  finally {button.disabled=false}
 })
 undoEdit.addEventListener('click',async()=>{
  try {undoEdit.disabled=true;await actions.undoBarEdit?.();dialog.close()}
  catch(error){feedback.textContent=error instanceof Error ? error.message : '元に戻せませんでした。'}
  finally {undoEdit.disabled=false}
 })
 cancel.addEventListener('click',()=>dialog.close())
 dialog.addEventListener('click',event=>{if(event.target===dialog)dialog.close()})
 dialog.addEventListener('close',()=>{origin?.focus({preventScroll:true});origin=null})
 document.addEventListener('pointerdown',event=>{
  const target=event.target instanceof Element?event.target.closest('[data-page-bar]'):null
  if(!(target instanceof HTMLElement)||event.button!==0)return
  clearTimeout(timer);moved=false
  const x=event.clientX,y=event.clientY
  const move=(/** @type {PointerEvent} */ e)=>{if(Math.hypot(e.clientX-x,e.clientY-y)>8){moved=true;clearTimeout(timer)}}
  const up=()=>{clearTimeout(timer);document.removeEventListener('pointermove',move);document.removeEventListener('pointerup',up);document.removeEventListener('pointercancel',up)}
  document.addEventListener('pointermove',move);document.addEventListener('pointerup',up);document.addEventListener('pointercancel',up)
  timer=window.setTimeout(()=>{if(!moved)open(target)},550)
 },true)
 document.addEventListener('click',event=>{if(suppress && event.target===origin){suppress=false;event.preventDefault();event.stopImmediatePropagation()}else suppress=false},true)
 document.addEventListener('contextmenu',event=>{
  if (event.defaultPrevented || !(event.target instanceof Element)) return
  let target=event.target.closest('[data-page-bar]')
  if (!target) {
   const staff=event.target.closest('.arrange-staff')
   if (!staff) return
   const bounds=staff.getBoundingClientRect()
   const start=Number(staff.getAttribute('data-start-beat'))
   const length=Number(staff.getAttribute('data-lane-beats'))
   if (start<0 || length<=0 || bounds.width<=0 || event.clientX<bounds.left || event.clientX>bounds.right) return
   const offset=Math.min(length-0.001,(event.clientX-bounds.left)/bounds.width*length)
   const bar=Math.floor((start+offset)/4)
   target=staff.querySelector(`[data-page-bar="${bar}"]`)
  }
  if (target instanceof HTMLElement) {
   event.preventDefault()
   open(target)
   suppress=false
  }
 })
 document.addEventListener('keydown',event=>{if(event.shiftKey && event.key==='F10' && event.target instanceof HTMLElement && event.target.matches('[data-page-bar]')){event.preventDefault();open(event.target);suppress=false}},true)
}
