import {chorusPitches, chorusPreset} from '../experiments/lab-chorus.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {researchStyles} from '../experiments/research-styles.js'
import {genreSamples} from '../experiments/genre-samples.js'

import { melodyTimbres, timbres } from '../dist/timbres.js'
import { improvScales, improvTimings } from '../experiments/lab-improv.js'
import { sampledKits } from '../experiments/lab-drum-samples.js'
import {presetChord} from '../experiments/lab-chord-symbol.js'
import {styleBacking, styleBass, styleDrums} from '../experiments/lab-style-sample.js'

const reports = JSON.parse(readFileSync(new URL('../experiments/genre-reports.json', import.meta.url)))
for (const [id, style] of Object.entries(researchStyles)) {
  test(id + ' links one research report to its editable eight-bar sample', () => {
    assert.equal(reports.filter(report => report.id === id && report.title === style.title).length, 1)
    const {editUrl, bpm, bars} = genreSamples[id]
    assert.equal(editUrl, './composition-lab.html?sample=' + id + '#idea-d')
    assert.equal(bpm, style.pattern.bpm)
    assert.equal(bars, 8)
    for (const part of [style.pattern.roots, style.pattern.chords, style.chords, ...style.variants.map(v => v.chords)]) {
      assert.equal(part.length, bars)
    }
    for (const name of [...style.chords, ...style.variants.flatMap(v => v.chords)]) assert.ok(presetChord(name))
    for (let bar = 0; bar < bars; bar++) {
      const chord = () => ({root:style.pattern.roots[bar], notes:style.pattern.chords[bar]})
      assert.ok(styleBacking(style.pattern, false, chord, bar).every(event => event.notes.length && event.notes.every(Number.isFinite)))
      assert.ok(styleBass(style.pattern, id, bar, chord, style.pattern.roots[(bar+1)%bars]).every(row => row.every(Number.isFinite)))
      assert.ok(styleDrums(style.pattern, false, bar).every(hit => hit.pulse >= 0 && hit.pulse < 8))
    }
    const {voice, backing, drums, bass} = style.voices
    assert.ok([...melodyTimbres, ...timbres].some(t => t.id === voice) || voice === 'salamander', voice)
    assert.ok(['electric','felt','pulse-stack','black','green','salamander','akwf'].includes(backing), backing)
    assert.ok(['electric','big-little','akwf-sub'].includes(bass), bass)
    assert.ok(['acoustic','electronic','chip', ...sampledKits.map(k => k.id)].includes(drums), drums)
    assert.ok(Object.hasOwn(improvScales, style.improv.scale))
    assert.ok(Object.hasOwn(improvTimings, style.improv.timing))
    assert.equal(style.motifs.length, 2)
    for (const melody of style.pattern.melody) {
      assert.ok(melody.length > 0)
      assert.ok(melody.every(([beat, pitch, length]) => beat >= 0 && length > 0 && beat + length <= 4 && Number.isInteger(pitch)))
    }
  })
}

test('mixture rock keeps guitar, bass and kick on the shared accents and leaves bar four beat four empty', () => {
  const {pattern, voices} = researchStyles['mixture-rock']
  assert.equal(voices.drumFeel, 'straight')
  assert.equal(voices.bassFeel, 'straight')
  assert.equal(voices.backingFeel, 'straight')
  const harmony = () => ({root:pattern.roots[3], notes:pattern.chords[3]})
  const guitar = styleBacking(pattern, false, harmony, 3)
  const bass = styleBass(pattern, 'mixture-rock', 3, harmony, pattern.roots[4])
  const drums = styleDrums(pattern, false, 3)
  for (const beat of [0, 1.5, 2]) {
    assert.ok(guitar.some(event => event.beat === beat))
    assert.ok(bass.some(([pulse]) => pulse === beat * 2))
    assert.ok(drums.some(hit => hit.sound === 'kick' && hit.pulse === beat * 2))
  }
  assert.ok(guitar.every(({beat, length}) => beat + length <= 3))
  assert.ok(bass.every(([pulse, , length]) => pulse / 2 + length <= 3))
  assert.ok(drums.every(({pulse}) => pulse < 6))
  assert.ok(pattern.melody[3].every(([beat, , length]) => beat + length <= 3))
})

test('hime trance brings in the chorus at the hook and follows edited harmony', () => {
  const preset = chorusPreset('hime-trance')
  assert.ok(preset)
  const {pattern} = researchStyles['hime-trance']
  const openings = pattern.melody.map((bar, index) => bar.flatMap(([beat, pitch, length]) =>
    chorusPitches(preset, '0', index, beat, pitch, length, [pattern.roots[index], ...pattern.chords[index]])))
  assert.deepEqual(openings.slice(0, 4), [[], [], [], []])
  assert.ok(openings.slice(4).every(notes => notes.length > 0))
  assert.deepEqual(chorusPitches(preset, '2', 6, 0, 84, 1.4, [60, 64, 67]), [76, 79])
  assert.deepEqual(chorusPitches(preset, '2', 6, 0, 84, 1.4, [60, 63, 67]), [75, 79])
  assert.deepEqual(chorusPitches(preset, '1', 0, 0, 84, .25, [60, 64, 67]), [])
  assert.equal(chorusPreset('chiptune'), undefined)
})
