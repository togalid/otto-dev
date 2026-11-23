import test from 'node:test'
import assert from 'node:assert/strict'
import { chordFromMidi, chordLabel, chordNotes, notes, frequency, keyFromDegree } from '../dist/music.js'
import { recordedChord } from '../dist/chord-harmony.js'
import { Instrument } from '../dist/audio.js'
test('pads use unique keys and ascending pentatonic notes', () => {
  assert.equal(notes.length, 8)
  assert.equal(new Set(notes.map((n) => n.key)).size, 8)
  notes.forEach((note, index) => {
    assert.ok([0, 2, 4, 7, 9].includes(note.midi % 12))
    if (index) assert.ok(note.midi > notes[index - 1].midi)
  })
})
test('standard tuning and octave frequency', () => {
  assert.equal(frequency(69), 440)
  assert.equal(frequency(81), 880)
})
test('unsupported audio reports a recoverable error', async () => {
  const instrument = new Instrument()
  await assert.rejects(() => instrument.play(60), /対応していません/)
  instrument.silence()
})
test('volume stays within safe bounds', () => {
  const instrument = new Instrument()
  instrument.setVolume(5)
  assert.equal(instrument.volume, 1)
  instrument.setVolume(-1)
  assert.equal(instrument.volume, 0)
})

test('sixth-degree slash chords retain the requested voicing in a progression', async () => {
  const { bassHarmonyNotes, chordNotes, customChord, defaultChord, displayChordParts, qualityGroups, voicePhrase } =
    await import('../dist/music.js')
  const sixth = defaultChord(9)
  const options = qualityGroups(sixth).flatMap(group => group.options.map(option => option.value))

  for (const [extension, notes, symbol] of [
    ['vii7_over_vi', [57, 63, 66, 71], 'B7/A'],
    ['flat_vii_over_vi', [57, 62, 65, 70], 'B♭/A'],
  ]) {
    assert.ok(options.includes('slash:' + extension))
    const id = customChord({ root: 5, alter: 0, quality: 'slash', extension })
    const parts = displayChordParts(id, 0, 'chord')
    assert.equal(parts.main + parts.suffix, symbol)
    assert.deepEqual(chordNotes(id, 0), notes)
    assert.deepEqual(voicePhrase([{ id: 'C', key: 0 }, { id, key: 2 }])[1], notes.map(note => note + 2))
    assert.equal(bassHarmonyNotes(id, 2)[0] % 12, 11)
  }
})

test('matched roots infer the key for all seven major degrees', () => {
  const intervals = [0, 2, 4, 5, 7, 9, 11]
  for (let key = 0; key < 12; key++) intervals.forEach((offset, degree) => assert.equal(keyFromDegree((key + offset) % 12, degree), key))
  assert.equal(keyFromDegree(6, 3), 1) // F sharp as IV gives D flat.
  assert.throws(() => keyFromDegree(12, 0), RangeError)
  assert.throws(() => keyFromDegree(0, 7), RangeError)
})

test('Pad upper structures preserve the selected bass and upper chord through transposition',async()=>{
 const {customChord,padChordNotes}=await import('../dist/music.js')
 for(let key=0;key<12;key++)for(let offset=0;offset<12;offset++){
  const id=customChord({root:0,alter:0,quality:'slash',extension:`pad_${offset}_maj7`})
  const notes=padChordNotes(id,key)
  assert.equal(Math.min(...notes)%12,key)
  for(const interval of [0,4,7,11])assert.ok(notes.some(note=>note%12===(key+offset+interval)%12))
 }
})

test('Pad slash chord labels show the upper chord and bass in each notation', async () => {
  const {customChord, displayChordParts} = await import('../dist/music.js')
  const id = customChord({root:3, alter:0, quality:'slash', extension:'pad_2_maj'})
  assert.deepEqual(displayChordParts(id, 0, 'number'), {main:'5', suffix:'/4'})
  assert.deepEqual(displayChordParts(id, 0, 'roman'), {main:'V', suffix:'/IV'})
  assert.deepEqual(displayChordParts(id, 2, 'chord'), {main:'A', suffix:'/G'})
})

test('open and closed voicings keep harmonic pitches and bass while changing spacing',async()=>{
 const {voicePhrase}=await import('../dist/music.js')
 const cells=['CM7','Dm7','G7','CM7'].map(id=>({id,key:0}))
 const closed=voicePhrase(cells.map(c=>({...c,voicing:'closed'}))), open=voicePhrase(cells.map(c=>({...c,voicing:'open'})))
 assert.notDeepEqual(open,closed)
 open.forEach((notes,i)=>{assert.equal(notes[0]%12,closed[i][0]%12);assert.deepEqual([...new Set(notes.map(n=>n%12))].sort(),[...new Set(closed[i].map(n=>n%12))].sort());assert.ok(Math.max(...notes)<=84)})
})


test('chord changes keep five unique recent qualities, newest first', async () => {
  const { qualityGroups, rememberChordQuality } = await import('../dist/music.js')
  const previous = Object.getOwnPropertyDescriptor(globalThis,'localStorage')
  const storage = new Map()
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem:key=>storage.get(key) ?? null, setItem:(key,value)=>storage.set(key,value),
  }})
  try {
    for (const value of ['maj:none','maj:7','min:7','maj:maj7','maj:9','min:9','maj:7']) rememberChordQuality(value)
    const groups=qualityGroups('C')
    assert.equal(groups[0].label,'履歴')
    assert.deepEqual(groups[0].options.map(option=>option.value),['maj:7','min:9','maj:9','maj:maj7','min:7'])
    const values=groups.flatMap(group=>group.options.map(option=>option.value))
    assert.equal(values.length,new Set(values).size)
  } finally {
    if (previous) Object.defineProperty(globalThis,'localStorage',previous)
    else delete globalThis.localStorage
  }
})

test('MIDI chord capture identifies a major seventh and preserves octave doublings', () => {
  const id = chordFromMidi([64, 59, 52, 63, 56, 64], 4)
  assert.ok(id)
  assert.equal(chordLabel(id, 4, false), 'E△7')
  assert.deepEqual(recordedChord(id)?.notes, [52, 56, 59, 63, 64])
})

test('MIDI chord capture recognizes an inversion and leaves incomplete input untouched', () => {
  const id = chordFromMidi([56, 59, 63, 64], 0)
  assert.ok(id)
  assert.equal(chordLabel(id, 0, false), 'E△7/A♭')
  assert.equal(chordFromMidi([52, 64, 67], 0), null)
  assert.equal(chordFromMidi([60, 61, 62], 0), null)
})

test('MIDI voicing capture optionally keeps unnamed pitch sets verbatim', () => {
  for (const pitches of [[36, 60, 61, 62], [48, 72]]) {
    const id = chordFromMidi(pitches, 0, true)
    assert.ok(id)
    assert.equal(chordLabel(id, 0, false), 'MIDI和音')
    assert.deepEqual(chordNotes(id, 0), pitches)
  }
  assert.equal(chordFromMidi([60], 0, true), null)
})
