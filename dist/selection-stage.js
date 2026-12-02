import {ottoDrawing} from './otto-drawing.js'
import { createApp, h, ref } from './vendor/vue.runtime.esm-browser.prod.js'

/** @typedef {{id:string, title:string, detailTitle?:string, subtitle:string, description:string, badge:string, icon:string, look?:string, image?:string, disabled?:boolean, previewOnly?:boolean, directHref?:string}} MenuChoice */
/** Shared selection stage: choices preview a mode or link directly to its page.
 * @param {Element} host @param {MenuChoice[]} choices @param {(id:string)=>void} confirm
 * @param {{listLabel?:string, startLabel?:string}} [labels] */
export function mountSelectionStage(host, choices, confirm, {listLabel = '遊び方を選ぶ', startLabel = 'これであそぶ'} = {}) {
  const selected = ref(choices[0].id)
  const hasSwitched = ref(false)
  const current = () => choices.find(choice => choice.id === selected.value) ?? choices[0]
  const app = createApp({render: () => {
    const item = current()
    return h('div', {class:'selection-stage'}, [
      h('div', {class:'selection-list', role:'group', 'aria-label':listLabel}, choices.map((choice, index) => {
        const direct = choice.directHref && !choice.disabled && !choice.previewOnly
        const props = direct ? {class:'selection-choice mode-back', href:choice.directHref}
          : {type:'button', class:'selection-choice', 'aria-pressed':choice.id === selected.value, disabled:choice.disabled,
          onClick:() => {
            if (selected.value === choice.id) return
            hasSwitched.value = true
            selected.value = choice.id
          }}
        return h(direct ? 'a' : 'button', props, [
          h('span', {class:'selection-number', 'aria-hidden':'true'}, String(index + 1).padStart(2,'0')),
          h('span', {class:'selection-choice-copy'}, [h('strong', choice.title), h('small', choice.disabled || choice.previewOnly ? '準備中' : choice.subtitle)]),
          h('span', {'aria-hidden':'true', class:'selection-pointer'}, choice.disabled ? '…' : '›'),
        ])
      })),
      h('div', {class:'selection-feature', 'data-instrument':item.icon}, [
        h('div', {key:`art-${item.id}`, class:['selection-art', hasSwitched.value && 'selection-enter'], 'aria-hidden':'true'}, item.image ? [h('img',{class:'mode-scene',src:item.image,alt:'',width:480,height:320})] : [
          h('span', {class:'selection-orbit orbit-one'}), h('span', {class:'selection-orbit orbit-two'}),
          h('div',{class:'selection-otto'},[h('span',{class:'talk-avatar','data-look':item.look ?? 'headphones',innerHTML:ottoDrawing})]),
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
