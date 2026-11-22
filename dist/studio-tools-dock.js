/**
 * @param {HTMLElement} workspace
 * @param {Element} parent
 * @returns {Generator<Element>}
 */
function* gridItems(workspace, parent = workspace) {
  for (const child of Array.from(parent.children)) {
    const style = getComputedStyle(child)
    if (style.display === 'contents') yield* gridItems(workspace, child)
    else if (style.display !== 'none' && style.position !== 'absolute' &&
             style.position !== 'fixed') yield child
  }
}

/** @param {HTMLElement} workspace */
export function mountStudioToolsDock(workspace) {
  const tools = workspace.querySelector('#studio-tools-handle')
  const sheets = workspace.querySelector('#studio-sheets-handle')
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
  /** @type {Map<Element, Animation>} */
  const animations = new Map()

  /** @param {()=>void} update */
  function animateLayout(update) {
    const positions = reducedMotion.matches ? [] : Array.from(gridItems(workspace), item => ({
      item,
      before:item.getBoundingClientRect(),
    }))
    for (const animation of animations.values()) animation.cancel()
    animations.clear()
    update()
    for (const {item, before} of positions) {
      const after = item.getBoundingClientRect()
      const x = before.left - after.left
      const y = before.top - after.top
      if (Math.hypot(x, y) < 1) continue
      const animation = item.animate(
        [{translate:`${x}px ${y}px`}, {translate:'0px 0px'}],
        {duration:220, easing:'cubic-bezier(.2,.75,.25,1)'},
      )
      animations.set(item, animation)
      animation.onfinish = () => animations.delete(item)
    }
  }

  /**
   * @param {HTMLButtonElement} handle
   * @param {'toolsSide'|'sheetsSide'} sideKey
   * @param {'toolsDropSide'|'sheetsDropSide'} dropKey
   * @param {string} destination
   * @param {(event:PointerEvent)=>string|null} targetAt
   * @param {(side:string)=>string} label
   */
  function mountHandle(handle, sideKey, dropKey, destination, targetAt, label) {
    /** @type {{id:number,x:number,y:number}|null} */
    let gesture = null
    let dragged = false
    const currentSide = () => workspace.dataset[sideKey] ?? 'left'
    /** @param {string} side */
    function dock(side) {
      if (side === currentSide()) return
      animateLayout(() => {
        workspace.dataset[sideKey] = side
        handle.setAttribute('aria-label', label(side))
      })
    }
    handle.addEventListener('pointerdown', event => {
      if (!event.isPrimary || event.button !== 0) return
      gesture = {id:event.pointerId, x:event.clientX, y:event.clientY}
      dragged = false
      handle.setPointerCapture(event.pointerId)
    })
    handle.addEventListener('pointermove', event => {
      if (gesture?.id !== event.pointerId) return
      if (Math.hypot(event.clientX - gesture.x, event.clientY - gesture.y) >= 8) dragged = true
      if (!dragged) return
      const side = targetAt(event)
      if (!side || side === currentSide()) delete workspace.dataset[dropKey]
      else if (workspace.dataset[dropKey] !== side) workspace.dataset[dropKey] = side
    })
    /** @param {PointerEvent} event */
    function finish(event) {
      if (gesture?.id !== event.pointerId) return
      const side = dragged && event.type === 'pointerup' ? targetAt(event) : null
      gesture = null
      delete workspace.dataset[dropKey]
      if (side) dock(side)
    }
    handle.addEventListener('pointerup', finish)
    handle.addEventListener('pointercancel', finish)
    handle.addEventListener('lostpointercapture', finish)
    handle.addEventListener('click', event => {
      if (!dragged || event.detail === 0) dock(currentSide() === 'left' ? destination : 'left')
      dragged = false
    })
  }

  if (tools instanceof HTMLButtonElement) {
    mountHandle(tools, 'toolsSide', 'toolsDropSide', 'right', event => {
      const {left, width} = workspace.getBoundingClientRect()
      return event.clientX >= left + width / 2 ? 'right' : 'left'
    }, side => `操作パネルを${side === 'left' ? '右' : '左'}へ移動`)
  }
  if (sheets instanceof HTMLButtonElement) {
    mountHandle(sheets, 'sheetsSide', 'sheetsDropSide', 'top', event => {
      const {left, right, top, bottom} = workspace.getBoundingClientRect()
      const {clientX:x, clientY:y} = event
      if (x < left || x > right || y < top - 24 || y > bottom) return null
      if (workspace.dataset.sheetsSide === 'top') {
        const rowBottom = sheets.parentElement?.getBoundingClientRect().bottom ?? top
        return x <= left + 112 && y >= rowBottom - 8 ? 'left' : null
      }
      return y <= top + 40 ? 'top' : null
    }, side => `セクション一覧を${side === 'left' ? '上' : '左'}へ移動`)
  }
}
