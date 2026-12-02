import {keys} from '../dist/music.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {JSDOM} from 'jsdom'
import {genres} from '../dist/groove.js'

test('style changes and arrangement round trips keep score and section settings in sync', async () => {
  const html = await readFile(new URL('../dist/index.html', import.meta.url), 'utf8')
  const {window} = new JSDOM(html, {url: 'http://localhost', pretendToBeVisual: true})
  window.matchMedia = () => ({matches: true, addEventListener() {}})
  const names = ['window', 'document', 'Element', 'HTMLElement', 'SVGElement', 'HTMLButtonElement', 'HTMLInputElement', 'HTMLSelectElement', 'HTMLOptionElement', 'HTMLOptGroupElement', 'Event', 'CustomEvent', 'MouseEvent', 'MutationObserver', 'localStorage', 'requestAnimationFrame', 'cancelAnimationFrame']
  const previous = names.map(name => Object.getOwnPropertyDescriptor(globalThis, name))
  for (const name of names) Object.defineProperty(globalThis, name, {configurable: true, writable: true, value: name === 'window' ? window : name.endsWith('AnimationFrame') ? window[name].bind(window) : window[name]})
  const savedBlobs = []
  const createObjectURL = URL.createObjectURL
  URL.createObjectURL = blob => {
    savedBlobs.push(blob)
    return 'blob:oto-settings-test'
  }
  window.HTMLAnchorElement.prototype.click = () => {}
  window.HTMLDialogElement.prototype.showModal = function () { this.open = true }
  window.HTMLDialogElement.prototype.close = function (value = '') {
    this.open = false
    this.returnValue = value
    this.dispatchEvent(new Event('close'))
  }
  try {
    await import('../dist/app.js')
    const byId = id => document.getElementById(id)
    const bar = document.querySelector('[aria-label="移動する小節"]')
    bar.value = '4'
    bar.dispatchEvent(new Event('change', {bubbles: true}))
    assert.equal(bar.value, '4')
    byId('song-open').click()
    while (byId('song-open').disabled) await new Promise(resolve => setImmediate(resolve))
    const save = async () => {
      byId('song-save').click()
      return JSON.parse(await savedBlobs.at(-1).text())
    }
    const initial = await save()
    const initialSlots = initial.slots
    const controlValue = id => initial.controls.find(control => control.id === id).value
    assert.equal(controlValue('key'), '0')
    assert.equal(controlValue('tempo'), '120')
    assert.equal(controlValue('tempo-value'), '120')
    assert.equal(controlValue('chord-backing'), 'whole')
    assert.equal(controlValue('bass-pattern'), 'off')
    assert.deepEqual(initial.studioAccompaniment.drums.slice(0, 4).map(({beat, midi}) => [beat, midi]),
      [[0, 0], [1, 0], [2, 0], [3, 0]])
    assert.equal(initial.studioAccompaniment.drumScore, true)
    assert.equal(initial.studioAccompaniment.drumPatterns, undefined)
    assert.deepEqual(initial.studioAccompaniment.backingTechniques, {})
    assert.equal(byId('style-next'), null)
    assert.equal(byId('style-prev'), null)
    assert.equal(document.querySelector('[aria-label="ジャンルを選択"]'), null)
    assert.ok(byId('genre-group').closest('[hidden]'))
    assert.deepEqual(initial.sections.map(({name,startBar,endBar})=>[name,startBar,endBar]), [['A',0,8]])
    assert.ok(initialSlots.every(chord => chord === 'C'))
    const setPattern = async (id, value) => {
      const select = byId(id)
      select.value = value
      select.dispatchEvent(new Event('change', {bubbles:true}))
      await new Promise(resolve => setImmediate(resolve))
    }
    const patternNoteCount = selector => document.querySelectorAll(selector + ' .arrange-pattern-note').length
    const bassScore = '#detail-bass'
    const backingScore = '[data-studio-part="backing"]'
    const wholeCount = patternNoteCount(backingScore)
    assert.ok(wholeCount > 0)
    assert.equal(patternNoteCount(bassScore), 0)
    await setPattern('bass-pattern', 'straight4')
    assert.ok(patternNoteCount(bassScore) > 0)
    await setPattern('chord-backing', 'quarters')
    assert.ok(patternNoteCount(backingScore) > wholeCount)
    await setPattern('bass-pattern', 'off')
    await setPattern('chord-backing', 'whole')
    assert.equal(patternNoteCount(bassScore), 0)
    assert.equal(patternNoteCount(backingScore), wholeCount)
    const nextStyle = byId('studio-style-next')
    const previousStyle = byId('studio-style-prev')
    assert.equal(previousStyle.disabled, true)
    const style = genres.find(item => item.group === genres[0].group && item.id !== genres[0].id)
    nextStyle.click()
    await new Promise(resolve => setImmediate(resolve))
    assert.equal(byId('studio-style-select').value, style.id)
    assert.equal(byId('drum-timbre').value, style.drum)
    assert.equal(byId('bass-pattern').value, style.bassPattern)
    assert.equal(byId('rhythm-pattern').value, style.rhythm)
    assert.equal(bar.value, '1')
    previousStyle.click()
    await new Promise(resolve => setImmediate(resolve))
    assert.equal(byId('studio-style-select').value, genres[0].id)
    nextStyle.click()
    await new Promise(resolve => setImmediate(resolve))

    const load = async arrangement => {
      const input = byId('song-file')
      const file = new File([JSON.stringify(arrangement)], 'settings.json')
      Object.defineProperty(input, 'files', {configurable: true, value: [file]})
      input.dispatchEvent(new Event('change', {bubbles: true}))
      await new Promise(resolve => setImmediate(resolve))
      const confirmation = byId('studio-song-confirm')
      assert.equal(confirmation.open, true)
      confirmation.close('discard')
      await new Promise(resolve => setImmediate(resolve))
      assert.equal(byId('song-status').textContent, '保存した設定を読み込みました。')
    }
    const barControl = label => document.querySelector(`[aria-label="2小節目の${label}"]`)
    for (const [label, value] of [['BPM', '96'], ['拍子', '6/8']]) {
      const control = barControl(label)
      control.value = value
      control.dispatchEvent(new Event('change', {bubbles: true}))
    }
    const inheritedKey = keys.findIndex(({name}) => barControl('キー').value === name + '(0)')
    document.querySelector('[aria-label="2小節目のキーを半音上げる"]').click()
    assert.ok(inheritedKey >= 0)
    const key = (inheritedKey + 1) % 12
    assert.equal(barControl('キー').value, keys[key].name + '(+1)')
    assert.equal(document.querySelector('[aria-label="3小節目のキー"]').value, keys[key].name + '(0)')
    assert.equal(document.querySelectorAll('.chord-slot')[1].querySelectorAll('.beat-chord:not([hidden])').length, 6)
    const arrangement = await save()
    assert.deepEqual(arrangement.slots, initialSlots)
    assert.deepEqual(arrangement.barSettings, {1: {bpm: 96, meter: '6/8', key}})
    const [section] = arrangement.sections
    const drum = byId('drum-timbre')
    const alternate = [...drum.options].find(option => option.value !== style.drum).value
    arrangement.sections = [
      {...section, endBar: 8, barCount:16},
      {...section, name: 'B', startBar: 8, endBar:16, barCount:16, partSettings: {...section.partSettings, 'drum-timbre': alternate}},
    ]
    arrangement.studioAccompaniment.drums = []
    delete arrangement.studioAccompaniment.drumScore
    arrangement.studioAccompaniment.drumPatterns = [[{beat:0,duration:.25,midi:0}], [{beat:1,duration:.25,midi:1}], null, null]
    arrangement.studioAccompaniment.drumAssignments = [0,1]
    await load(arrangement)
    assert.equal(drum.value, style.drum)
    assert.equal(document.querySelector('#song-sections'), null)
    assert.equal(document.querySelector('.bar-label').textContent, '1')
    const roundTrip = await save()
    assert.deepEqual(roundTrip.studioAccompaniment.drums.slice(0,3).map(({beat,midi})=>[beat,midi]), [[0,0],[5,1],[8,0]])
    assert.equal(roundTrip.studioAccompaniment.drumPatterns, undefined)
    await load(roundTrip)
    const reloaded = await save()
    assert.deepEqual(reloaded.sections.map(({startBar, endBar, partSettings}) => ({startBar, endBar, partSettings})),
      roundTrip.sections.map(({startBar, endBar, partSettings}) => ({startBar, endBar, partSettings})))
    assert.deepEqual(reloaded.barSettings, arrangement.barSettings)
    assert.equal(reloaded.sections[1].partSettings['drum-timbre'], alternate)
    document.querySelector('#studio-sheets [aria-label="シート B"]').click()
    assert.equal(drum.value, alternate)
    assert.equal(bar.value, '9')
    document.querySelector('#studio-sheets [aria-label="シート A"]').click()
    assert.equal(drum.value, style.drum)
    assert.equal(bar.value, '1')
    assert.equal(byId('bass-pattern').value, style.bassPattern)

    const research = byId('studio-style-select').querySelector('option[value="japan-city-pop-1980s"]')
    assert.match(research.parentElement.label, /1980年代/)
    await setPattern('studio-style-select', research.value)
    const researchArrangement = await save()
    assert.equal(researchArrangement.sections[0].style, research.value)
    assert.equal(researchArrangement.sections[0].bpm, 112)
    assert.deepEqual(researchArrangement.slots, reloaded.slots)
    await load(researchArrangement)
    assert.equal(byId('studio-style-select').value, research.value)
    await new Promise(resolve => setImmediate(resolve))
  } finally {
    URL.createObjectURL = createObjectURL
    window.close()
    names.forEach((name, index) => {
      if (previous[index]) Object.defineProperty(globalThis, name, previous[index])
      else delete globalThis[name]
    })
  }
})
