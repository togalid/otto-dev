import { createApp, h, ref } from '../dist/vendor/vue.runtime.esm-browser.prod.js'
import { rhythmButtonNotation, tupletButtonNotation } from '../dist/studio-rhythm.js'

/** @typedef {{durations:number[], label:string}} Motif */
/** @param {HTMLElement} host @param {{items:()=>Motif[], tied:()=>boolean, canTie:()=>boolean,
 * replace:(index:number, motif:Motif)=>void, swap:()=>void, remove:(index:number)=>void, toggleTie:()=>void}} controls */
export function mountMotifTray(host, controls) {
  const paletteDrag = ref(/** @type {Motif|null} */ (null))
  const over = ref(-1)
  const picked = ref(/** @type {Motif|null} */ (null))
  createApp({
    setup() {
      const dragging = ref(-1)

      /** @param {DragEvent} event */
      function allowDrop(event) {
        if (dragging.value < 0 && !paletteDrag.value) return
        event.preventDefault()
        if (event.dataTransfer) event.dataTransfer.dropEffect = paletteDrag.value ? 'copy' : 'move'
      }
      function finishDrag() {
        paletteDrag.value = null
        dragging.value = -1
        over.value = -1
        document.removeEventListener('dragover', allowDrop)
        document.removeEventListener('drop', outsideDrop)
      }
      /** @param {DragEvent} event */
      function outsideDrop(event) {
        if (dragging.value < 0) return
        event.preventDefault()
        const index = dragging.value
        finishDrag()
        if (!(event.target instanceof Element && event.target.closest('.lab-motif-tray') === host.querySelector('.lab-motif-tray'))) {
          controls.remove(index)
        }
      }
      /** @param {DragEvent} event @param {number} index */
      function startDrag(event, index) {
        if (!event.dataTransfer) return
        picked.value = null
        event.dataTransfer.effectAllowed = 'move'
        event.dataTransfer.setData('application/x-otto-motif', String(index))
        dragging.value = index
        document.addEventListener('dragover', allowDrop)
        document.addEventListener('drop', outsideDrop)
      }
      /** @param {DragEvent} event @param {number} index */
      function slotDrop(event, index) {
        const replacement = paletteDrag.value
        if (dragging.value < 0 && !replacement) return
        event.preventDefault()
        event.stopPropagation()
        const swap = index !== dragging.value && controls.items().length === 2
        finishDrag()
        if (replacement) controls.replace(index, replacement)
        else if (swap) controls.swap()
      }

      /** @param {number} index */
      function applyPicked(index) {
        const motif = picked.value
        if (!motif) return
        picked.value = null
        controls.replace(index, motif)
      }

      /** @param {Motif} motif */
      function notation(motif) {
        const {durations} = motif
        if (/^\d+連符/.test(motif.label)) {
          const beats = durations.reduce((sum, d) => sum + Math.abs(d), 0)
          return tupletButtonNotation(beats, durations.length, durations.findIndex(d => d < 0))
        }
        return rhythmButtonNotation(durations)
      }
      return () => h('div', {class:'lab-motif-editor', onVnodeBeforeUnmount:finishDrag}, [
        h('div', {class:'lab-motif-tray', role:'group', 'aria-label':'選んだ音価'}, [0,1].map(index => {
          const motif = controls.items()[index]
          return h('div', {
            class:['lab-motif-slot', {
              'is-target':over.value === index && dragging.value !== index && (!!paletteDrag.value || !!motif),
              'is-swapping':over.value === index && dragging.value >= 0 && dragging.value !== index && !!motif,
            }],
            onDragover:(/** @type {DragEvent} */ event) => {
              if (dragging.value < 0 && !paletteDrag.value) return
              allowDrop(event)
              over.value = index
            },
            onDragleave:(/** @type {DragEvent} */ event) => {
              const slot = event.currentTarget
              if (!(slot instanceof HTMLElement) || over.value !== index) return
              if (event.relatedTarget instanceof Node && slot.contains(event.relatedTarget)) return
              const {left, right, top, bottom} = slot.getBoundingClientRect()
              if (event.clientX < left || event.clientX >= right || event.clientY < top || event.clientY >= bottom) over.value = -1
            },
            onDrop:(/** @type {DragEvent} */ event) => slotDrop(event, index),
          }, motif ? [h('div', {class:'lab-motif-block'}, [
            h('div', {
              class:'lab-motif-grip', draggable:true, tabindex:0, role:picked.value ? 'button' : 'group',
              'aria-label':picked.value ? `${index + 1}枠目を${picked.value.label}に差し替え` : `${index + 1}枠目・${motif.label}。左右キーで入れ替え、Deleteで外す`,
              title:'ドラッグで並べ替え、枠外にドロップで外す',
              onDragstart:(/** @type {DragEvent} */ event) => startDrag(event, index), onDragend:finishDrag,
              onClick:() => applyPicked(index),
              onKeydown:(/** @type {KeyboardEvent} */ event) => {
                if (event.key === 'Escape') picked.value = null
                if (picked.value && ['Enter',' '].includes(event.key)) {
                  event.preventDefault()
                  applyPicked(index)
                } else if (['Delete','Backspace'].includes(event.key)) { event.preventDefault(); controls.remove(index) }
                else if (event.key === (index ? 'ArrowLeft' : 'ArrowRight') && controls.items().length === 2) {
                  event.preventDefault()
                  controls.swap()
                  const grip = host.querySelectorAll('.lab-motif-grip')[1 - index]
                  if (grip instanceof HTMLElement) grip.focus()
                }
              },
            }, [h('span', {class:'arrange-rhythm-notation', 'aria-hidden':'true'}, notation(motif))]),
            h('button', {class:'lab-motif-remove', type:'button', 'aria-label':`${index + 1}枠目の音価を外す`, title:'音価を外す',
              onClick:() => controls.remove(index)}, '×'),
            !index && controls.canTie() ? h('button', {class:'lab-motif-tie', type:'button', 'aria-label':'次の音価へタイ',
              title:'次の音価へタイ', 'aria-pressed':controls.tied(), onClick:controls.toggleTie}, '−') : null,
          ])] : [])
        })),
        h('span', {class:'lab-motif-drop-hint', role:'status'},
          picked.value ? '差し替える枠を選択' : dragging.value >= 0 ? '枠外にドロップで外す' : ''),
      ])
    },
  }).mount(host)
  return {
    clearPick:() => { picked.value = null },
    /** @param {Motif} motif */
    pick:motif => {
      picked.value = motif
      const first = host.querySelector('.lab-motif-grip')
      if (first instanceof HTMLElement) first.focus({preventScroll:true})
    },
    /** @param {number[]} durations @param {string} label */
    dragAttributes:(durations, label) => ({
      draggable:true,
      /** @param {DragEvent} event */
      onDragstart(event) {
        if (!event.dataTransfer) return
        event.dataTransfer.effectAllowed = 'copy'
        event.dataTransfer.setData('application/x-otto-motif', 'palette')
        picked.value = null
        paletteDrag.value = {durations, label}
      },
      onDragend() { paletteDrag.value = null; over.value = -1 },
    }),
  }
}
