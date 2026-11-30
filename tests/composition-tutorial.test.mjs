import assert from 'node:assert/strict'
import test from 'node:test'
import { compositionEvents, compositionStyles } from '../dist/composition-accompaniment.js'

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
