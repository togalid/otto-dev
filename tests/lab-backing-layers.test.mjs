import test from 'node:test'
import assert from 'node:assert/strict'
import {backingRoles, playBackingLayer} from '../experiments/lab-backing-layers.js'

test('each backing role uses the edited chords and releases at chord or loop boundaries', () => {
  const harmony = [
    {beat:0, notes:[60, 64, 67]},
    {beat:1, notes:[62, 65, 69]},
    {beat:3, notes:[59, 62, 68]},
  ]
  for (const role of backingRoles) {
    let events = 0
    for (let bar = 0; bar < 8; bar++) {
      playBackingLayer({playAt(pitches, time, duration) {
        const beat = (time - 10) * 2
        const index = harmony.findLastIndex(chord => chord.beat <= beat)
        const end = harmony[index + 1]?.beat ?? 4
        assert.ok(duration > 0 && beat + duration * 2 <= end + 1e-9)
        assert.ok(pitches.length > 0 && pitches.every(pitch =>
          harmony[index].notes.some(note => (pitch - note) % 12 === 0)))
        events++
      }}, role.id, bar, harmony, 10, .5)
    }
    assert.ok(events > 0, role.id)
  }
})
