import { barMeters } from './progression.js'

/** @param {{breaks:()=>number[],skipped:(bar:number)=>boolean,toggleSkip:(bar:number)=>void,sectionLabel:(bar:number)=>string|undefined,setSectionLabel:(bar:number,label:string|undefined)=>void,toggle:(bar:number)=>void,show:(bar:number)=>void,meter:(bar:number)=>number|string,setMeter:(bar:number,value:number|string,onlyOne:boolean)=>void,editBar?:(bar:number,operation:'insert'|'delete')=>Promise<void>,undoBarEdit?:()=>Promise<void>,canUndoBarEdit?:()=>boolean}} actions */
export function mountStudioPageMenu(actions){
 const dialog=document.createElement('dialog')
 dialog.className='studio-page-menu'
 const title=document.createElement('h2')
 title.id='studio-page-menu-title'
 dialog.setAttribute('aria-labelledby',title.id)
 const choice=document.createElement('button')
 choice.type='button'
 const skip=document.createElement('button')
 skip.type='button'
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
 for(const [value,text] of [['following','以降すべて'],['single','この小節のみ']]){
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
 const actionsRow=document.createElement('div')
 actionsRow.className='studio-page-menu-actions'
 actionsRow.append(choice,skip,insert,remove,undoEdit)
 dialog.append(feedback)
 const footer=document.createElement('div')
 footer.className='studio-page-menu-footer'
 footer.append(cancel)
 dialog.append(title,sectionRow,meterRow,actionsRow,footer);document.body.append(dialog)
 let bar=0, timer=0, moved=false, suppress=false
 /** @type {HTMLElement|null} */ let origin=null
 /** @param {HTMLElement} target */
 function open(target){
  const value=Number(target.dataset.pageBar)
  if(!Number.isInteger(value)||value<0)return
  bar=value;origin=target;suppress=true
  title.textContent=`${bar+1}小節目`
  choice.textContent=actions.breaks().includes(bar)?'この小節の改ページを解除':'この小節から改ページ'
  choice.hidden=bar===0
  skip.textContent=actions.skipped(bar)?'この小節を再生する':'この小節を飛ばす'
  sectionName.value=actions.sectionLabel(bar) ?? ''
  meter.value=String(actions.meter(bar))
  scope.value='following'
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
 choice.addEventListener('click',()=>{actions.toggle(bar);dialog.close();actions.show(bar)})
 skip.addEventListener('click',()=>{actions.toggleSkip(bar);dialog.close()})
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
