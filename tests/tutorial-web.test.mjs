import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { JSDOM } from 'jsdom'

test('Web tutorial starts lessons, keeps Space available, and returns to its course menu', async () => {
  const html = await readFile(new URL('../dist/tutorial-web.html', import.meta.url), 'utf8')
  const { window } = new JSDOM(html, { url: 'https://otto.example/', pretendToBeVisual: true })
  for (const name of ['window', 'document', 'navigator', 'localStorage', 'Element', 'HTMLElement', 'HTMLButtonElement', 'HTMLInputElement', 'SVGElement']) {
    Object.defineProperty(globalThis, name, { configurable: true, value: window[name] })
  }
  globalThis.cancelAnimationFrame = window.cancelAnimationFrame.bind(window)
  window.scrollTo = () => {}
  document.head.insertAdjacentHTML('beforeend','<meta name="otto-home" content="./otto-preview/experiments/otto-home.html">')
  await import('../dist/tutorial-web.js')
  const { nextTick } = await import('../dist/vendor/vue.runtime.esm-browser.prod.js')
  const menu = document.getElementById('tutorial-courses')
  assert.equal(menu.querySelector('a.mode-back').href,'https://otto.example/otto-preview/experiments/otto-home.html')
  const melody = document.getElementById('tutorial-menu')
  const choices = menu.querySelectorAll('.selection-choice')
  const start = menu.querySelector('.selection-start')

  assert.equal(document.body.dataset.appMode, 'categories')
  assert.equal(menu.querySelector('.melody-midi-button').disabled, true)
  start.click()
  assert.equal(document.activeElement, melody)
  await import('../dist/tutorial-view.js')
  await nextTick()
  const before = melody.querySelector('.tutorial-message').textContent
  melody.dispatchEvent(new window.KeyboardEvent('keydown', { key: ' ', bubbles: true }))
  await nextTick()
  assert.notEqual(melody.querySelector('.tutorial-message').textContent, before)
  assert.equal(melody.hidden, false)
  melody.querySelector('.tutorial-back').click()
  assert.equal(document.body.dataset.appMode, 'categories')
  assert.equal(document.activeElement, choices[0])

  for (const [index, screen, mode, module] of [
    [2, 'tutorial-beats', 'drum-tutorial', 'drum-tutorial.js'],
    [3, 'tutorial-composition', 'composition', 'composition-tutorial.js'],
  ]) {
    choices[index].click()
    await nextTick()
    start.click()
    const active = document.getElementById(screen)
    assert.equal(active.hidden, false)
    assert.equal(menu.hidden, true)
    assert.equal(document.body.dataset.appMode, mode)
    await import('../dist/' + module)
    await nextTick()
    active.querySelector('.tutorial-back').click()
    assert.equal(active.hidden, true)
    assert.equal(document.body.dataset.appMode, 'categories')
    assert.equal(document.activeElement, choices[index])
  }
  choices[3].click()
  await nextTick()
  start.click()
  const composition = document.querySelector('#tutorial-composition')
  async function clickComposition(selector) {
    composition.querySelector(selector).click()
    await nextTick()
  }
  for (const length of [1,1,2,2,2]) await clickComposition('[data-duration="'+length+'"]')
  await clickComposition('.tutorial-next')
  for (const midi of [60,67,62,64,60]) await clickComposition('[data-pitch="'+midi+'"]')
  await clickComposition('.tutorial-next')
  await clickComposition('.tutorial-next')
  await clickComposition('.tutorial-next')
  await import('../dist/harmony-tutorial.js')
  await nextTick()
  const harmony = document.querySelector('#tutorial-harmony')
  const pitches = [...harmony.querySelectorAll('.tutorial-pitch-note')].map(note=>note.getAttribute('aria-label'))
  assert.deepEqual(pitches,['ド','ソ','レ','ミ','ド','ド','ソ','レ','ミ','ド'])
  assert.deepEqual(window.history.state.ottoTutorial.progress.phrase.map(n=>n.beat),[0,1,2,4,6])
  harmony.querySelector('.tutorial-back').click()
  choices[5].click()
  await nextTick()
  start.click()
  const study = document.getElementById('studio-study')
  // The course module and its Studio controls load on first entry.
  await import('../dist/studio-tutorial.js')
  await nextTick()
  const halfNote = study.querySelector('button[aria-label="2分音符"]')
  assert.ok(halfNote.classList.contains('arrange-swing-step'))
  assert.equal(study.querySelectorAll('.tutorial-staff-overlay').length, 2)
  for (let i = 0; i < 4; i++) {
    halfNote.click()
    await nextTick()
  }
  assert.equal(study.querySelectorAll('.tutorial-pitch-note').length, 4)
  study.querySelector('.tutorial-next').click()
  await nextTick()
  assert.match(study.querySelector('h1').textContent, /2 \/ 5/)
  const tie = study.querySelectorAll('button.tutorial-pitch-note')[1]
  tie.click()
  await nextTick()
  assert.equal(tie.getAttribute('aria-pressed'),'true')
  assert.equal(study.querySelectorAll('.arrange-note-tie-curve').length,2)
  study.querySelector('.tutorial-next').click()
  await nextTick()
  for (let i = 0; i < 3; i++) {
    study.querySelector('.composition-keys button').click()
    await nextTick()
  }
  study.querySelector('.tutorial-next').click()
  await nextTick()
  for (const select of study.querySelectorAll('select')) {
    select.value = 'C'
    select.dispatchEvent(new window.Event('change'))
  }
  await nextTick()
  study.querySelector('.tutorial-next').click()
  await nextTick()
  const genre = study.querySelector('select')
  genre.selectedIndex = 1
  genre.dispatchEvent(new window.Event('change'))
  await nextTick()
  assert.doesNotMatch(study.textContent,/曲を完成させる/)
  assert.equal(genre.getAttribute('aria-label'),'伴奏ジャンル')
  assert.deepEqual([...study.querySelectorAll('button')].filter(b=>b.textContent.endsWith('で保存')).map(b=>b.textContent),['MP3で保存','MIDIで保存'])
  study.querySelector('.tutorial-back').click()
  assert.equal(study.children.length, 0)
  window.close()
})
