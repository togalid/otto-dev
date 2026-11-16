/** @param {{breaks:()=>number[],toggle:(bar:number)=>void,show:(bar:number)=>void}} actions */
export function mountStudioPageMenu(actions){
 const dialog=document.createElement('dialog')
 dialog.className='studio-page-menu'
 const title=document.createElement('div')
 const choice=document.createElement('button')
 choice.type='button'
 const cancel=document.createElement('button')
 cancel.type='button';cancel.textContent='キャンセル'
 dialog.append(title,choice,cancel);document.body.append(dialog)
 let bar=0, timer=0, moved=false, suppress=false
 /** @type {HTMLElement|null} */ let origin=null
 /** @param {HTMLElement} target */
 function open(target){
  const value=Number(target.dataset.pageBar)
  if(!Number.isInteger(value)||value<=0)return
  bar=value;origin=target;suppress=true
  title.textContent=`${bar+1}小節目`
  choice.textContent=actions.breaks().includes(bar)?'この小節の改ページを解除':'この小節から改ページ'
  dialog.setAttribute('aria-label',`${bar+1}小節目のメニュー`)
  dialog.showModal();choice.focus()
 }
 choice.addEventListener('click',()=>{actions.toggle(bar);dialog.close();actions.show(bar)})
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
 document.addEventListener('contextmenu',event=>{const target=event.target instanceof Element?event.target.closest('[data-page-bar]'):null;if(target instanceof HTMLElement){event.preventDefault();open(target);suppress=false}},true)
 document.addEventListener('keydown',event=>{if(event.shiftKey && event.key==='F10' && event.target instanceof HTMLElement && event.target.matches('[data-page-bar]')){event.preventDefault();open(event.target);suppress=false}},true)
}
