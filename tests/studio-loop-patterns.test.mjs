import assert from 'node:assert/strict'
import test from 'node:test'
import { loopChordName, loopNotes, loopPresets, loopTracks } from '../dist/studio-loop-patterns.js'

test('bass follows the selected harmony through the fourth bar', () => {
  const roots = [0,1,2,3].map(bar => loopNotes(2,0,1,bar,[4])[0].pitches[0])
  assert.deepEqual(roots,[62,67,60,69])
})

test('custom rests advance the phrase without sounding, and notes end within the bar', () => {
  const events = loopNotes(1,0,0,0,[-1,.5,-2,2,1])
  assert.deepEqual(events.map(({beat,duration}) => [beat,duration]),[[1,.5],[3.5,.5]])
  assert.deepEqual(loopNotes(3,0,0,0,[]),[])
})


test('each genre supplies a playable pattern for every track and transposes the visible chords with the notes', () => {
  for (const preset of loopPresets) {
    assert.equal(preset.patterns.length,loopTracks.length)
    for (const [row,pattern] of preset.patterns.entries()) {
      const rhythm = loopTracks[row].patterns[pattern].rhythm
      assert.equal(rhythm.reduce((sum,value) => sum + Math.abs(value),0),4)
      const notes = loopNotes(row,pattern,preset.harmony,0,rhythm,preset.key)
      assert.ok(notes.length > 0)
    }
  }
  assert.equal(loopChordName(3,0,9),'Am7')
  assert.deepEqual(loopNotes(0,0,3,0,[4],9)[0].pitches,[57,60,64,67])
})
