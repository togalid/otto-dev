import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fixedPhraseRhythm } from '../experiments/lab-improv.js'

test('joining the selected blocks sustains a single pitch and preserves the following attacks', () => {
  const notes = [[0, 60, 1, false, .9], [1, 62, 1, false, .7], [2, 65, 2, false, .8]]
  const blocks = [[-1, 1], [1, 1]]
  assert.deepEqual(fixedPhraseRhythm(notes, blocks, [1]), [
    [1, 60, 2, true, .9], [3, 62, 1, false, .7],
  ])
  assert.deepEqual(fixedPhraseRhythm(notes, blocks, []).map(note => note[1]), [60, 62, 65])
  assert.deepEqual(fixedPhraseRhythm(notes, [[-2]], []), [])
  assert.deepEqual(fixedPhraseRhythm(notes, [], []), notes)
})
