import { createApp, h } from './vendor/vue.runtime.esm-browser.prod.js'

/**
 * @param {HTMLElement} host
 * @param {{
 *  sheets:()=>{name:string,start:number,end:number}[], selected:()=>number,
 *  select:(index:number)=>void, add:()=>Promise<void>, move:(from:number,to:number)=>Promise<void>,
 *  looped:()=>string|null, toggleLoop:(name:string)=>void,
 *  busy:()=>boolean, maxBars:number,
 * }} actions
 */
export function mountStudioSheets(host, actions) {
  let dragged = -1
  let insertion = -1
  /** @type {HTMLElement|null} */
  let marker = null
  /** @param {number} index @param {HTMLElement|null} [row] */
  function previewInsertion(index, row = null) {
    if (insertion === index && marker === row) return
    marker?.removeAttribute('data-insertion')
    insertion = index
    marker = row
    if (marker) marker.dataset.insertion = dragged < index ? 'after' : 'before'
  }
  let running = false
  const status = document.createElement('p')
  status.className = 'studio-sheet-status'
  status.setAttribute('role', 'status')
  host.after(status)
  /** @param {()=>Promise<void>} action */
  async function run(action) {
    if (running || actions.busy()) return
    running = true
    status.textContent = ''
    try { await action() }
    catch (error) {
      const text = error instanceof Error ? error.message : 'シートを変更できませんでした。'
      status.textContent = text
    }
    finally { running = false }
  }

  // Keep the gesture inside the web view; native drag sessions can leave it.
  /** @type {{id:number, index:number, x:number, y:number}|null} */
  let pointer = null
  let suppressClick = false
  /** @param {PointerEvent} event */
  function updateDrag(event) {
    if (!pointer || pointer.id !== event.pointerId) return
    if (dragged < 0) {
      if (Math.hypot(event.clientX - pointer.x, event.clientY - pointer.y) < 6) return
      dragged = pointer.index
      suppressClick = true
    }
    const row = document.elementFromPoint(event.clientX, event.clientY)?.closest('.studio-sheet-item')
    if (row instanceof HTMLElement && host.contains(row)) {
      const index = Number(row.dataset.sheetIndex)
      previewInsertion(index === dragged ? -1 : index, index === dragged ? null : row)
    } else if (document.elementFromPoint(event.clientX, event.clientY) !== host) {
      previewInsertion(-1)
    }
  }
  /** @param {PointerEvent} event */
  function finishDrag(event) {
    if (!pointer || pointer.id !== event.pointerId) return
    if (event.type === 'pointerup') updateDrag(event)
    const from = dragged
    const to = insertion
    pointer = null
    dragged = -1
    previewInsertion(-1)
    if (event.type === 'pointerup' && from >= 0 && to >= 0 && from !== to) {
      void run(() => actions.move(from, to))
    }
  }

  createApp({
    render() {
      const sheets = actions.sheets()
      const selected = actions.selected()
      const busy = actions.busy()
      const count = sheets.at(-1)?.end ?? 0
      return [
        h('button', {id:'studio-sheets-handle', type:'button',
          'aria-label':'セクション一覧を左へ移動',
          title:'ドラッグでセクション一覧を移動'}, '⠿'),
        ...sheets.map(({name}, index) => h('div', {
          class:'studio-sheet-item', key:index, 'data-sheet-index':index,
        }, [h('button', {
          key:index, type:'button', class:'studio-sheet-button',
          'aria-pressed':selected === index, 'aria-label':`シート ${name}`,
          'aria-keyshortcuts':'Alt+ArrowUp Alt+ArrowDown Alt+ArrowLeft Alt+ArrowRight',
          onClick:(/** @type {MouseEvent} */ event)=>{
            if (!busy && (!suppressClick || event.detail === 0)) actions.select(index)
            suppressClick = false
          },
          onPointerdown:(/** @type {PointerEvent} */ event)=>{
            if (busy || running || !event.isPrimary || event.button !== 0 || !(event.currentTarget instanceof HTMLElement)) return
            suppressClick = false
            pointer = {id:event.pointerId, index, x:event.clientX, y:event.clientY}
            event.currentTarget.setPointerCapture(event.pointerId)
          },
          onPointermove:updateDrag,
          onPointerup:finishDrag,
          onPointercancel:finishDrag,
          onLostpointercapture:finishDrag,
          onKeydown:(/** @type {KeyboardEvent} */ event)=>{
            if (!event.altKey || !['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(event.key)) return
            event.preventDefault()
            const to = index + (['ArrowUp','ArrowLeft'].includes(event.key) ? -1 : 1)
            if (sheets[to]) void run(async ()=>{
              await actions.move(index,to)
              host.querySelectorAll(/** @type {'button'} */ ('button.studio-sheet-button'))[to]?.focus()
            })
          },
        }, name), h('button', {
          type:'button', class:'studio-sheet-loop',
          'aria-pressed':actions.looped() === name,
          'aria-label':`セクション ${name} のループ再生`,
          title:actions.looped() === name ? `${name} を繰り返す` : `${name} の後に進む`,
          disabled:busy,
          onClick:()=>actions.toggleLoop(name),
        }, [h('span', {class:'studio-sheet-next', 'aria-hidden':'true'}, '→'),
          h('span', {class:'studio-sheet-repeat', 'aria-hidden':'true'}, '↻')])])),

        h('button', {type:'button', class:['studio-sheet-button','studio-sheet-add'],
          disabled:busy || count + 8 > actions.maxBars, title:'シートを追加',
          'aria-label':'シートを追加', onClick:()=>void run(actions.add)}, '+'),

      ]
    },
  }).mount(host)
}
