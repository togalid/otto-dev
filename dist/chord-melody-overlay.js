import {createApp, h, Teleport} from './vendor/vue.runtime.esm-browser.prod.js'

/** Render the melody editor's own notation as a noninteractive chord reference.
 * @param {{editor:ReturnType<typeof import('./melody-arrange.js').mountMelodyEditor>, scorePage:{value:number}, sectionBars:{value:number}, pages:()=>{start:number,end:number}[]}} state */
export function mountChordMelodyOverlay({editor, scorePage, sectionBars, pages}) {
 const host=document.createElement('div')
 host.hidden=true
 document.body.append(host)
 const app=createApp({render:()=>{
  const slots=document.querySelectorAll('#chord-slots .chord-slot')
  const page=pages()[scorePage.value] ?? {start:0,end:0}
  return Array.from({length:Math.max(0,Math.min(page.end,sectionBars.value)-page.start)},(_,offset)=>{
   const bar=page.start+offset
   const target=slots[bar]
   return target ? h(Teleport,{to:target},editor.renderReferenceBar(bar)) : null
  })
 }})
 app.mount(host)
 return () => { app.unmount(); host.remove() }
}
