import test from 'node:test'
import assert from 'node:assert/strict'
import { JSDOM } from 'jsdom'

test('Studio study beams sixteenths and fits eight complete triplets into two bars', async () => {
  const { window } = new JSDOM('<main></main>', {url:'https://otto.example/?course=studio-study'})
  for (const name of ['window','document','navigator','localStorage','SVGElement','HTMLElement','Element']) {
    Object.defineProperty(globalThis,name,{configurable:true,value:window[name]})
  }
  const { mountStudioTutorial } = await import('../dist/studio-tutorial.js')
  const { nextTick } = await import('../dist/vendor/vue.runtime.esm-browser.prod.js')
  const host = document.querySelector('main')
  const close = mountStudioTutorial(host,()=>{},false)
  await nextTick()
  try {
    const press = async button => { assert.ok(button); button.click(); await nextTick() }
    const undo = () => [...host.querySelectorAll('button')].find(button=>button.textContent==='ひとつ戻す')
    await press(host.querySelector('[data-rhythm-values="0.25,0.25,0.5"]'))
    assert.equal(host.querySelectorAll('.tutorial-slide-beam').length,2)
    await press(undo())
    assert.equal(host.querySelectorAll('.tutorial-pitch-note').length,0)
    const triplet = host.querySelector('[aria-label="1拍の3連符"]')
    for(let beat=0;beat<8;beat++)await press(triplet)
    assert.equal(host.querySelectorAll('.studio-study-triplet-number').length,8)
    assert.equal(host.querySelectorAll('.tutorial-pitch-note').length,24)
    assert.equal(host.querySelectorAll('.tutorial-slide-beam').length,8)
    assert.equal(triplet.disabled,true)
    assert.equal(host.querySelector('.tutorial-next').disabled,false)
    await press(undo())
    assert.equal(host.querySelectorAll('.tutorial-pitch-note').length,21)
    assert.equal(triplet.disabled,false)
  } finally {
    close()
    window.close()
  }
})
