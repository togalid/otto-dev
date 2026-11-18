import test from 'node:test'
import assert from 'node:assert/strict'
import { voicePhrase, chordNotes, padChordNotes } from '../dist/chord-voicing.js'
import { chordConfig, bassHarmonyNotes } from '../dist/chord-harmony.js'
import * as music from '../dist/music.js'

test('music entry point retains the shared harmony and voicing implementations', () => {
  for (const [name, implementation] of Object.entries({voicePhrase, chordNotes, padChordNotes, chordConfig, bassHarmonyNotes})) {
    assert.equal(music[name], implementation)
  }
})

test('loop voicing retains established register and does not mutate score cells', () => {
  // Characterized before separating the harmony model from voicing policy.
  const expected = {
    auto: [[41,60,64,69],[65,67,71,74],[52,62,67,71],[45,60,64,67]],
    open: [[41,60,69,76],[65,71,74,79],[52,62,71,79],[45,60,67,76]],
    closed: [[41,60,64,69],[65,67,71,74],[52,62,67,71],[45,60,64,67]],
  }
  for (const [voicing, notes] of Object.entries(expected)) {
    const cells = ['FM7','G7','Em7','Am7'].map(id => Object.freeze({id, key: 0, voicing}))
    assert.deepEqual(voicePhrase(cells), notes)
    assert.deepEqual(voicePhrase(cells), notes)
  }
  assert.deepEqual(voicePhrase([]), [])
})

test('recorded slash chords keep their name, bass and exact MIDI voicing', () => {
  const id = 'v:'+JSON.stringify(['x:0:maj:maj7:0','C/D',[67,50,60,64]])
  const expected = [50,60,64,67]
  assert.deepEqual(music.displayChordParts(id,0,'number'),{main:'C/D',suffix:''})
  assert.deepEqual(padChordNotes(id,0),expected)
  assert.deepEqual(bassHarmonyNotes(id,0),expected)
  assert.deepEqual(voicePhrase([{id,key:0,voicing:'open'}]),[expected])
})

test('typed slash chords retain their bass and upper chord tones', async () => {
  const { customChord, bassHarmonyNotes } = await import('../dist/chord-harmony.js')
  const { displayChordParts } = await import('../dist/music.js')
  const chord = customChord({root:0, quality:'slash', extension:'pad_2_maj', alter:0})
  assert.deepEqual(bassHarmonyNotes(chord, 0).map(note => note % 12), [0, 2, 6, 9])
  assert.deepEqual(displayChordParts(chord, 0, 'chord'), {main:'D', suffix:'/C'})
  const minor = customChord({root:0, quality:'slash', extension:'pad_2_min', alter:0})
  assert.deepEqual(bassHarmonyNotes(minor, 0).map(note => note % 12), [0, 2, 5, 9])
})
