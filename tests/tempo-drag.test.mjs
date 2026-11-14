import test from 'node:test'
import assert from 'node:assert/strict'
import {JSDOM} from 'jsdom'

test('studio tempo drags within bounds and remains directly editable', async () => {
  const dom = new JSDOM('<div id="host"></div>', {pretendToBeVisual:true})
  const names = ['window','document','Element','SVGElement','HTMLElement','HTMLInputElement','Event']
  const previous = names.map(name => Object.getOwnPropertyDescriptor(globalThis, name))
  names.forEach(name => Object.defineProperty(globalThis, name, {configurable:true, writable:true, value:dom.window[name]}))
  let app
  try {
    const {createApp} = await import('../dist/vendor/vue.runtime.esm-browser.prod.js')
    const {scoreTempoInput} = await import('../dist/chord-grid.js')
    const values = []
    app = createApp({render:()=>scoreTempoInput({id:'section-tempo-value', label:'テンポ', onChange:input=>values.push(input.valueAsNumber)})})
    app.mount(document.querySelector('#host'))
    const input = document.querySelector('input')
    input.value = '110'
    const pointer = (type, y) => {
      const event = new dom.window.MouseEvent(type, {bubbles:true, cancelable:true, clientY:y, button:0})
      Object.defineProperties(event, {pointerId:{value:1}, isPrimary:{value:true}})
      return event
    }
    input.dispatchEvent(pointer('pointerdown', 100))
    window.dispatchEvent(pointer('pointermove', 80))
    window.dispatchEvent(pointer('pointermove', -200))
    window.dispatchEvent(pointer('pointerup', -200))
    assert.deepEqual(values, [120, 200])
    input.value = '96.5'
    input.dispatchEvent(new dom.window.Event('change', {bubbles:true}))
    assert.equal(values.at(-1), 96.5)
  } finally {
    app?.unmount()
    names.forEach((name, index) => previous[index] ? Object.defineProperty(globalThis, name, previous[index]) : delete globalThis[name])
    dom.window.close()
  }
})
