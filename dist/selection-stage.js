import { createApp, h, ref } from './vendor/vue.runtime.esm-browser.prod.js'

/** @typedef {{id:string, title:string, detailTitle?:string, subtitle:string, description:string, badge:string, icon:string, image?:string, disabled?:boolean, previewOnly?:boolean}} MenuChoice */
/** Shared selection stage: selection previews; only the explicit start enters a mode.
 * @param {Element} host @param {MenuChoice[]} choices @param {(id:string)=>void} confirm
 * @param {{listLabel?:string, startLabel?:string}} [labels] */
export function mountSelectionStage(host, choices, confirm, {listLabel = '遊び方を選ぶ', startLabel = 'これであそぶ'} = {}) {
  const selected = ref(choices[0].id)
  const hasSwitched = ref(false)
  const current = () => choices.find(choice => choice.id === selected.value) ?? choices[0]
  const app = createApp({render: () => {
    const item = current()
    return h('div', {class:'selection-stage'}, [
      h('div', {class:'selection-list', role:'group', 'aria-label':listLabel}, choices.map((choice, index) =>
        h('button', {type:'button', class:'selection-choice', 'aria-pressed':choice.id === selected.value, disabled:choice.disabled,
          onClick:() => {
            if (selected.value === choice.id) return
            hasSwitched.value = true
            selected.value = choice.id
          }}, [
          h('span', {class:'selection-number', 'aria-hidden':'true'}, String(index + 1).padStart(2,'0')),
          h('span', {class:'selection-choice-copy'}, [h('strong', choice.title), h('small', choice.disabled || choice.previewOnly ? '準備中' : choice.subtitle)]),
          h('span', {'aria-hidden':'true', class:'selection-pointer'}, choice.disabled ? '…' : '›'),
        ]))),
      h('div', {class:'selection-feature', 'data-instrument':item.icon}, [
        h('div', {key:`art-${item.id}`, class:['selection-art', hasSwitched.value && 'selection-enter'], 'aria-hidden':'true'}, item.image ? [h('img',{class:'mode-scene',src:item.image,alt:'',width:480,height:320})] : [
          h('span', {class:'selection-orbit orbit-one'}), h('span', {class:'selection-orbit orbit-two'}),
          h('svg', {class:'selection-otto', viewBox:'0 0 100 100'}, [
            h('circle',{cx:50,cy:50,r:38,fill:'currentColor'}),
            h('path',{d:'M23 37Q30 20 48 20M37 42v12m26-12v12M58 78Q72 74 78 62',fill:'none',stroke:'var(--oto-key)','stroke-width':5,'stroke-linecap':'round'}),
            h('circle',{cx:50,cy:57,r:4,fill:'var(--oto-accent)'}),
            h('path',{d:'M10 50V40a40 40 0 0 1 80 0v10',fill:'none',stroke:'currentColor','stroke-width':5}),
            h('rect',{x:4,y:42,width:13,height:25,rx:6,fill:'var(--oto-key)',stroke:'currentColor','stroke-width':3}),
            h('rect',{x:83,y:42,width:13,height:25,rx:6,fill:'var(--oto-key)',stroke:'currentColor','stroke-width':3}),
          ]),
          h('div',{class:['selection-instrument',item.icon]}, item.icon === 'drums'
            ? Array.from({length:8},(_,i)=>h('i',{key:i}))
            : Array.from({length:7},(_,i)=>h('i',{key:i}))),
          h('span',{class:'selection-note note-one'},'♪'),h('span',{class:'selection-note note-two'},'♫'),
        ]),
        h('div',{class:'selection-detail','aria-live':'polite'},[
          h('div',{key:item.id,class:hasSwitched.value ? 'selection-enter' : undefined},[
            h('span',{class:'selection-badge'},item.badge),h('h2',item.detailTitle ?? item.title),h('p',item.description),
          ]),
        ]),
        h('button',{type:'button',class:'selection-start',disabled:item.disabled || item.previewOnly,onClick:()=>{if (!item.disabled && !item.previewOnly) confirm(item.id)}},[h('span',item.disabled || item.previewOnly ? '準備中' : startLabel),h('span',{'aria-hidden':'true'},'▶')]),
      ]),
    ])
  }})
  app.mount(host)
  return () => app.unmount()
}
