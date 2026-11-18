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
    const interval = value => document.querySelector(`input[name="pad-interval"][value="${value}"]`)
    rows[0][1] = 'G'
    pad.select(0,0)
    assert.equal(interval(1).checked,true)
    rows[0][1] = null
    rows[0][2] = 'G'
    pad.select(0,0)
    assert.equal(interval(2).checked,true)
    rows[0][2] = null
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
    rows[8] = ['C','G',null,'Am']
    pad.select(8,0)
    interval(4).click()
    document.querySelector('.score-pad-dock iframe').dispatchEvent(new CustomEvent('oto-pad-input',{
      detail:{type:'oto-pad-chord',id:'F'},
    }))
    assert.deepEqual(rows[8],['F','G',null,'Am'])
    assert.match(document.querySelector('.score-pad-announcement').textContent,/9小節・2拍目/)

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

test('typing a hyphen after a note immediately enters a flat and accepts chord suffixes', async () => {
  const dom = new JSDOM('<main><div id="detail-chord"><div class="chord-grid-scroll"></div></div><div id="chord-slots"><div class="chord-slot"><i class="beat-chord"></i><i class="beat-chord"></i><i class="beat-chord"></i><i class="beat-chord"></i></div><div class="chord-slot"><i class="beat-chord"></i><i class="beat-chord"></i><i class="beat-chord"></i><i class="beat-chord"></i></div></div></main>', {url:'http://localhost'})
  dom.window.HTMLElement.prototype.scrollIntoView = () => {}
  dom.window.document.querySelector('main').setAttribute('data-studio-chord-preview', '')
  const globals = ['window', 'document', 'Element', 'HTMLElement', 'HTMLButtonElement', 'HTMLInputElement', 'HTMLFieldSetElement', 'MutationObserver', 'location', 'CustomEvent']
  const previous = globals.map(name => Object.getOwnPropertyDescriptor(globalThis, name))
  globals.forEach(name => Object.defineProperty(globalThis, name, {configurable:true, writable:true, value:dom.window[name]}))
  try {
    const {mountScorePad} = await import('../dist/score-pad.js')
    const {displayChordParts, chordNotes, bassHarmonyNotes} = await import('../dist/music.js')
    const rows = Array.from({length:2}, () => [null, null, null, null])
    let target = null
    const previews = []
    const pad = mountScorePad({sidebar:true, keyboardEnabled:()=>true, key:()=>0, notation:()=> 'chord', section:()=>0, bars:()=>2, beats:()=>4, read:(bar,beat)=>rows[bar][beat], write:(bar,beat,value)=>{rows[bar][beat]=value}, onTarget:value=>{target=value}, play(){}, preview:(bar,beat,id)=>previews.push({bar,beat,id})})
    const type = key => document.dispatchEvent(new dom.window.KeyboardEvent('keydown', {key, bubbles:true, cancelable:true}))
    const label = () => { const parts = displayChordParts(rows[0][0], 0, 'chord'); return parts.main + parts.suffix }
    pad.select(0, 0)
    type('A'); type('-')
    assert.equal(label(), 'A♭')
    type('m'); type('7')
    assert.equal(label(), 'A♭m7')
    pad.select(0, 0)
    type('A'); type('-'); type('7')
    assert.equal(label(), 'A♭7')
    pad.select(0, 0)
    for (const key of 'D/C') type(key)
    assert.equal(label(), 'D/C')
    pad.select(0, 0)
    for (const key of 'Dm7/G') type(key)
    assert.equal(label(), 'Dm7/G')
    pad.select(0, 0)
    for (const key of ['Shift', 'B', '-', '/', 'Shift', 'D']) type(key)
    assert.equal(label(), 'B♭/D')
    pad.select(0, 0)
    for (const key of ['Shift', 'D', 'm', '7', '/', 'Shift', 'G']) type(key)
    assert.equal(label(), 'Dm7/G')
    pad.select(0, 0)
    for (const key of ['Shift', 'A', '6']) type(key)
    assert.equal(label(), 'A6')
    assert.deepEqual([...new Set(chordNotes(rows[0][0], 0).map(note=>note % 12))].sort((a,b)=>a-b), [1, 4, 6, 9])
    pad.select(0, 0)
    for (const key of ['Shift', 'A', '6', '/', 'Shift', 'C']) type(key)
    assert.equal(label(), 'A6/C')
    for (const [input, expected, pitches] of [
      ['Fdim', 'Fdim', [5,8,11]],
      ['Fdim7', 'Fdim7', [2,5,8,11]],
      ['Aaug', 'Aaug', [1,5,9]],
      ['Aaug7', 'Aaug7', [1,5,7,9]],
      ['Aaug/C', 'Aaug/C', [0,1,5,9]],
      ['Cm711', 'Cm7(11)', [0,3,5,7,10]],
      ['A-m711', 'A♭m7(11)', [1,3,6,8,11]],
      ['C711', 'C7(11)', [0,4,5,7,10]],
      ['C79', 'C7(9)', [0,2,4,7,10]],
      ['C7+9', 'C7(♯9)', [0,3,4,7,10]],
      ['C7-9', 'C7(♭9)', [0,1,4,7,10]],
      ['C7+9-13', 'C7(♯9,♭13)', [0,3,4,7,8,10]],
      ['C7-9-13', 'C7(♭9,♭13)', [0,1,4,7,8,10]],
      ['B-7-9', 'B♭7(♭9)', [2,5,8,10,11]],
      ['Dm7-5', 'Dm7♭5', [0,2,5,8]],
      ['Dm7b5', 'Dm7♭5', [0,2,5,8]],
      ['Dm7-5/C', 'Dm7♭5/C', [0,2,5,8]],
      ['Asus2', 'Asus2', [4,9,11]],
      ['Asus4', 'Asus4', [2,4,9]],
      ['Asus47', 'A7sus4', [2,4,7,9]],
      ['A7sus4', 'A7sus4', [2,4,7,9]],
      ['Asus47/C', 'A7sus4/C', [0,2,4,7,9]],
    ]) {
      pad.select(0, 0)
      for (const key of input) type(key)
      assert.equal(label(), expected)
      assert.deepEqual([...new Set(bassHarmonyNotes(rows[0][0], 0).map(note=>note % 12))].sort((a,b)=>a-b), pitches)
    }
    pad.select(0, 0)
    const original = rows[0][0]
    type('C'); type('m'); type('7')
    assert.equal(label(), 'Cm7')
    document.dispatchEvent(new dom.window.KeyboardEvent('keydown', {code:'KeyZ', key:'z', metaKey:true, bubbles:true, cancelable:true}))
    assert.equal(rows[0][0], original)
    pad.select(0, 0)
    previews.length = 0
    type('C'); type('m'); type('7')
    assert.equal(previews.length, 0)
    await new Promise(resolve => setTimeout(resolve, 400))
    assert.equal(previews.length, 0)
    type('Tab')
    assert.equal(previews.length, 1)
    assert.equal(displayChordParts(previews[0].id, 0, 'chord').suffix, 'm7')
    assert.deepEqual([previews[0].bar, previews[0].beat], [0, 0])
    pad.select(0, 0)
    type('C'); type(',')
    assert.equal(previews.length, 1)
    type('D'); type('Enter')
    assert.equal(previews.length, 2)
    assert.deepEqual([previews[1].bar, previews[1].beat], [0, 1])
    pad.select(0, 2)
    type(',')
    assert.deepEqual([target.bar, target.beat], [0, 3])
    type('C')
    type('Shift')
    type('Tab')
    assert.deepEqual([target.bar, target.beat], [1, 0])
    pad.select(0, 3)
    const comma = new dom.window.KeyboardEvent('keydown', {key:',', bubbles:true, cancelable:true})
    document.dispatchEvent(comma)
    assert.equal(comma.defaultPrevented, true)
    assert.deepEqual([target.bar, target.beat], [1, 0])
    pad.select(1, 1)
    const back = new dom.window.KeyboardEvent('keydown', {key:'Tab', shiftKey:true, bubbles:true, cancelable:true})
    document.dispatchEvent(back)
    assert.equal(back.defaultPrevented, true)
    assert.deepEqual([target.bar, target.beat], [0, 3])
    document.dispatchEvent(new dom.window.KeyboardEvent('keydown', {key:'Tab', shiftKey:true, bubbles:true, cancelable:true}))
    assert.deepEqual([target.bar, target.beat], [0, 1])
    document.dispatchEvent(new dom.window.KeyboardEvent('keydown', {key:'Tab', shiftKey:true, bubbles:true, cancelable:true}))
    assert.deepEqual([target.bar, target.beat], [0, 0])
    document.dispatchEvent(new dom.window.KeyboardEvent('keydown', {key:'Tab', bubbles:true, cancelable:true}))
    assert.deepEqual([target.bar, target.beat], [0, 2])
    pad.select(0, 0)
  } finally {
    globals.forEach((name,index) => previous[index] ? Object.defineProperty(globalThis,name,previous[index]) : delete globalThis[name])
    dom.window.close()
  }
})
