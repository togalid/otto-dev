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
  await import('../dist/tutorial-web.js')
  const { nextTick } = await import('../dist/vendor/vue.runtime.esm-browser.prod.js')
  const menu = document.getElementById('tutorial-courses')
  const melody = document.getElementById('tutorial-menu')
  const choices = menu.querySelectorAll('.selection-choice')
  const start = menu.querySelector('.selection-start')

  assert.equal(document.body.dataset.appMode, 'categories')
  assert.equal(menu.querySelector('.melody-midi-button').disabled, true)
  start.click()
  assert.equal(document.activeElement, melody)
  await nextTick()
  const before = melody.querySelector('.tutorial-message').textContent
  melody.dispatchEvent(new window.KeyboardEvent('keydown', { key: ' ', bubbles: true }))
  await nextTick()
  assert.notEqual(melody.querySelector('.tutorial-message').textContent, before)
  assert.equal(melody.hidden, false)
  melody.querySelector('.tutorial-back').click()
  assert.equal(document.body.dataset.appMode, 'categories')
  assert.equal(document.activeElement, choices[0])

  for (const [index, screen, mode] of [
    [2, 'tutorial-beats', 'drum-tutorial'],
    [3, 'tutorial-composition', 'composition'],
  ]) {
    choices[index].click()
    await nextTick()
    start.click()
    const active = document.getElementById(screen)
    assert.equal(active.hidden, false)
    assert.equal(menu.hidden, true)
    assert.equal(document.body.dataset.appMode, mode)
    active.querySelector('.tutorial-back').click()
    assert.equal(active.hidden, true)
    assert.equal(document.body.dataset.appMode, 'categories')
    assert.equal(document.activeElement, choices[index])
  }
  window.close()
})
