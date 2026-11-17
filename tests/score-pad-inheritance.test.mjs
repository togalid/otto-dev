import test from 'node:test'
import assert from 'node:assert/strict'
import {JSDOM} from 'jsdom'

test('chord pages inherit the first page and detach on edit, including undo', async () => {
  const dom = new JSDOM('<main data-studio-chord-preview><div id="detail-chord"><div class="chord-grid-scroll"></div></div><div id="chord-slots"></div></main>', {url:'http://localhost'})
  const globals = ['window', 'document', 'Element', 'HTMLElement', 'HTMLButtonElement', 'HTMLInputElement', 'HTMLFieldSetElement', 'MutationObserver', 'location', 'CustomEvent']
  const previous = globals.map(name => Object.getOwnPropertyDescriptor(globalThis, name))
  globals.forEach(name => Object.defineProperty(globalThis, name, {configurable:true, writable:true, value:dom.window[name]}))
  try {
    const {mountScorePad} = await import('../dist/score-pad.js')
    const rows = Array.from({length:16}, () => ['C', null, null, null])
    const pad = mountScorePad({
      sidebar:true, key:()=>0, notation:()=> 'chord', section:()=>0,
      bars:()=>16, beats:()=>4, beatLength:()=>1,
      pages:()=>[{start:0,end:8},{start:8,end:16}],
      read:(bar,beat)=>rows[bar][beat], write:(bar,beat,value)=>{rows[bar][beat]=value},
      play(){}, preview(){},
    })
    rows[0][2] = 'G'
    pad.editVoicing(0, 2, 'G')
    const voicing = 'v:'+JSON.stringify(['G','G/B',[47,55,62]])
    document.querySelector('iframe').dispatchEvent(new CustomEvent('oto-pad-input', {
      detail:{type:'oto-voicing-apply', id:voicing},
    }))
    assert.deepEqual(rows[0], ['C', null, voicing, null])
    assert.equal(pad.undoToken(pad.historyToken()), true)
    assert.deepEqual(rows[0], ['C', null, 'G', null])
    rows[0][2] = null
    const interval = value => document.querySelector(`input[name="pad-interval"][value="${value}"]`)
    pad.select(0, 2)
    assert.equal(interval(2).checked, true)
    interval(1).click()
    pad.select(1, 0)
    assert.equal(interval(1).checked, true)
    pad.select(1, 2)
    assert.equal(interval(1).checked, true)
    interval(2).click()
    pad.select(2, 0)
    assert.equal(interval(2).checked, true)
    pad.setInheritance({detached:[]})
    pad.replaceBars(0, [['F', null, null, null]])
    assert.equal(rows[8][0], 'F')
    pad.replaceBars(8, [['G', null, null, null]])
    assert.deepEqual(pad.inheritance(), {detached:[8]})
    pad.replaceBars(0, [['Am', null, null, null]])
    assert.equal(rows[8][0], 'G')
    document.dispatchEvent(new dom.window.KeyboardEvent('keydown', {code:'KeyZ', metaKey:true, bubbles:true, cancelable:true}))
    assert.equal(rows[0][0], 'F')
    document.dispatchEvent(new dom.window.KeyboardEvent('keydown', {code:'KeyZ', metaKey:true, bubbles:true, cancelable:true}))
    assert.deepEqual(pad.inheritance(), {detached:[]})
    pad.replaceBars(0, [['Dm', null, null, null]])
    assert.equal(rows[8][0], 'Dm')
    pad.replaceBars(8, [['G', null, null, null]])
    assert.equal(pad.copyPage(0, 8), true)
    assert.equal(pad.canPastePage(8, 16), true)
    const beforePaste = pad.historyToken()
    assert.equal(pad.pastePage(8, 16), true)
    const afterPaste = pad.historyToken()
    assert.notEqual(afterPaste, beforePaste)
    assert.equal(pad.canUndoToken(afterPaste), true)
    assert.equal(pad.undoToken(afterPaste), true)
    assert.equal(pad.canUndoToken(afterPaste), false)
  } finally {
    globals.forEach((name,index) => previous[index] ? Object.defineProperty(globalThis,name,previous[index]) : delete globalThis[name])
    dom.window.close()
  }
})

test('page paste maps differing beat grids and preserves bars outside the copied span', async () => {
  const dom = new JSDOM('<main><div id="detail-chord"><div class="chord-grid-scroll"></div></div><div id="chord-slots"></div></main>', {url:'http://localhost'})
  const globals = ['window', 'document', 'Element', 'HTMLElement', 'HTMLButtonElement', 'HTMLInputElement', 'HTMLFieldSetElement', 'MutationObserver', 'location', 'CustomEvent']
  const previous = globals.map(name => Object.getOwnPropertyDescriptor(globalThis, name))
  globals.forEach(name => Object.defineProperty(globalThis, name, {configurable:true, writable:true, value:dom.window[name]}))
  try {
    const {mountScorePad} = await import('../dist/score-pad.js')
    const rows = [['C', null, 'G', null, 'F', null], ['Am', null, 'Dm', 'E'], ['B', null, null, null]]
    const lengths = [.5, 1, 1]
    const pad = mountScorePad({
      sidebar:true, key:()=>0, notation:()=> 'chord', section:()=>0,
      bars:()=>3, beats:bar=>rows[bar].length, beatLength:bar=>lengths[bar],
      read:(bar,beat)=>rows[bar][beat], write:(bar,beat,value)=>{rows[bar][beat]=value},
      play(){}, preview(){},
    })
    assert.equal(pad.copyPage(0, 1), true)
    assert.equal(pad.canPastePage(1, 3), true)
    assert.equal(pad.pastePage(1, 3), true)
    assert.deepEqual(rows[1], ['C','G','F','E'])
    assert.deepEqual(rows[2], ['B',null,null,null])
  } finally {
    globals.forEach((name,index) => previous[index] ? Object.defineProperty(globalThis,name,previous[index]) : delete globalThis[name])
    dom.window.close()
  }
})
