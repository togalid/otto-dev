import assert from 'node:assert/strict'
import test from 'node:test'
import { compositionEvents, compositionStyles, researchCompositionStyle } from '../dist/composition-accompaniment.js'
import { studioResearchGenres, studioResearchPatterns } from '../dist/studio-research-styles.js'

test('accompaniment preserves pitches, rhythm and a note crossing the bar line', () => {
  const phrase = [
    {beat:0, length:2, midi:60},
    {beat:2, length:1, midi:64},
    {beat:3, length:.5, midi:60},
    {beat:3.5, length:2, midi:67},
    {beat:5.5, length:2, midi:62},
    {beat:7.5, length:.5, midi:64},
  ]
  const solo = compositionEvents(phrase)
  const grooves = new Set()
  for (const style of compositionStyles) {
    const events = compositionEvents(phrase, style)
    assert.deepEqual(events.filter(event => event.kind === 'melody'), solo)
    for (const kind of ['drum','bass','keys']) {
      assert.ok(events.some(event => event.kind === kind && event.beat < 4))
      assert.ok(events.some(event => event.kind === kind && event.beat >= 4))
    }
    assert.ok(events.every((event, index) => event.beat < 8 && event.beat >= (events[index - 1]?.beat ?? 0)))
    grooves.add(JSON.stringify(events.filter(event => event.kind === 'bass')))
  }
  assert.equal(grooves.size, compositionStyles.length)
})

test('every research genre uses its authored patterns without changing the tutorial melody', () => {
  const melody = [{beat:0, length:2, midi:64}, {beat:4, length:2, midi:67}]
  const drumPatterns = new Set()
  for (const genre of studioResearchGenres) {
    const pattern = studioResearchPatterns[genre.id]
    const events = compositionEvents(melody, researchCompositionStyle(genre, pattern))
    assert.deepEqual(events.filter(event => event.kind === 'melody'), compositionEvents(melody), genre.id)
    const drums = events.filter(event => event.kind === 'drum')
    assert.deepEqual(drums.filter(event => event.beat < 4).map(event => [event.beat, event.hit.sound]),
      pattern.drums[0].map(hit => [hit.beat, hit.sound]), genre.id)
    for (const [kind, bars] of [['bass', pattern.bass], ['keys', pattern.backing]]) {
      assert.equal(events.filter(event => event.kind === kind).length,
        bars[0].length + bars[1 % bars.length].length, genre.id)
    }
    assert.ok(events.every(event => event.beat >= 0 && event.beat < 8), genre.id)
    drumPatterns.add(JSON.stringify(drums))
  }
  assert.ok(drumPatterns.size > 1)
})

test('composition MIDI exports the melody alone or all sounding parts', async () => {
  const {compositionMidi} = await import('../dist/composition-export.js')
  const phrase = [{beat:0, length:2, midi:60}, {beat:4, length:2, midi:64}]
  const solo = compositionMidi(compositionEvents(phrase), 4, .6)
  const full = compositionMidi(compositionEvents(phrase, compositionStyles[0]), 4, .6)
  for (const [bytes, count] of [[solo,1],[full,4]]) {
    assert.equal(Buffer.from(bytes.subarray(0,4)).toString(), 'MThd')
    assert.equal(bytes[11], count)
  }
})
