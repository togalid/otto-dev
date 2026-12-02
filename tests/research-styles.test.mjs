import {chorusPitches, chorusPreset} from '../experiments/lab-chorus.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {researchStyles} from '../experiments/research-styles.js'
import {isSampledLabLead} from '../experiments/lab-sampled-voices.js'
import {isGuitarVoice} from '../experiments/lab-band-parts.js'
import {sharedMelody} from '../experiments/sample-melody.js'
import {genreSamples} from '../experiments/genre-samples.js'

import { melodyTimbres, timbres } from '../dist/timbres.js'
import { improvScales, improvTimings } from '../experiments/lab-improv.js'
import { sampledKits } from '../experiments/lab-drum-samples.js'
import {presetChord} from '../experiments/lab-chord-symbol.js'
import {bassHarmonyNotes} from '../dist/chord-harmony.js'
import {styleBacking, styleBass, styleDrums} from '../experiments/lab-style-sample.js'

const reports = JSON.parse(readFileSync(new URL('../experiments/genre-reports.json', import.meta.url)))
test('every listed research genre has a playable sample and an editor destination', () => {
  for (const {id} of reports) {
    const sample = genreSamples[id]
    assert.ok(sample, id)
    assert.equal(sample.bars, 8, id)
    assert.ok(sample.bpm > 0, id)
    assert.ok(sample.editUrl.includes('?sample='), id)
  }
})

test('the source MIDI retains its sustained notes at the bar line', () => {
  for (const [bar, pitch] of [[0,79], [2,72], [6,74]]) {
    assert.deepEqual(sharedMelody[bar].at(-1), [3.5, pitch, 2156 / 480])
    assert.deepEqual(sharedMelody[bar + 1], [])
  }
})

test('1960s through 1980s previews use distinct phrases and era-appropriate lead presets', () => {
  const vintage = reports.filter(({periodStart}) => periodStart >= 1960 && periodStart <= 1980)
  const scores = vintage.map(({id}) => {
    const {pattern, voices} = researchStyles[id]
    assert.ok(!pattern.fixedMelody, id)
    assert.notEqual(voices.voice, 'lead-romantic-brass', id)
    for (const bar of pattern.melody) {
      assert.ok(bar.every(([beat, , duration], i) => beat + duration <= (bar[i+1]?.[0] ?? 4)), id)
    }
    return JSON.stringify(pattern.melody)
  })
  assert.equal(new Set(scores).size, vintage.length)
  assert.equal(researchStyles['surf-instrumental-1960s'].voices.voice, 'black')
  assert.equal(researchStyles['japan-band-boom-1980s'].voices.voice, 'black')
  const acid = researchStyles['chicago-acid-house'].pattern.melody
  assert.deepEqual(acid.flatMap((bar, i) => bar.length ? [] : [i + 1]), [2,6,8])
  const surfHead = researchStyles['surf-instrumental-1960s'].pattern.melody[0].slice(0,4)
  assert.deepEqual(surfHead.map(([beat,pitch]) => [beat,pitch]), [[0,64],[.25,64],[.5,64],[.75,64]])
})

for (const [id, style] of Object.entries(researchStyles)) {
  test(id + ' links one research report to its editable eight-bar sample', () => {
    const matchingReports = reports.filter(report => (report.id === id && report.title === style.title) ||
      (report.id !== id && report.sampleVersions?.some(version => version.id === id)))
    assert.equal(matchingReports.length, 1)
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
    assert.ok([...melodyTimbres, ...timbres].some(t => t.id === voice) || isSampledLabLead(voice), voice)
    assert.ok(isGuitarVoice(backing) || ['electric','felt','pulse-stack','salamander','akwf'].includes(backing), backing)
    assert.ok(['electric','big-little','akwf-sub','synth'].includes(bass), bass)
    assert.ok(['acoustic','electronic','chip', ...sampledKits.map(k => k.id)].includes(drums), drums)
    assert.ok(Object.hasOwn(improvScales, style.improv.scale))
    assert.ok(Object.hasOwn(improvTimings, style.improv.timing))
    assert.equal(style.motifs.length, 2)
    assert.ok(style.pattern.melody.some(bar => bar.length > 0))
    for (const [bar, melody] of style.pattern.melody.entries()) {
      if (style.pattern.fixedMelody) {
        const notes = style.pattern.melody.flatMap((row, i) => row.map(([beat, pitch, gate]) => [4*i+beat, pitch, gate]))
        assert.equal(notes.length, 26)
        assert.ok(notes.every(([start, pitch, gate], i) => Number.isInteger(pitch) && start >= 0 && gate > 0 && start + gate <= (notes[i+1]?.[0] ?? bars*4)))
        assert.ok(notes.some(([start, , gate]) => start < 4*(bar+1) && start+gate > 4*bar))
        continue
      }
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

test('gakumas keeps the written bass changes under the held melody', () => {
  const {pattern} = researchStyles['gakumas-hybrid-pop']
  const changes = pattern.chordChanges
  assert.deepEqual(changes.map(({bar, beat, symbol}) => [bar, beat, symbol]),
    [[3, 2, 'G7'], [5, 2, 'Am7']])
  for (const change of changes) {
    const before = {root:pattern.roots[change.bar], notes:pattern.chords[change.bar]}
    const harmony = beat => beat < change.beat ? before : change
    const bass = styleBass(pattern, 'gakumas-hybrid-pop', change.bar, harmony, pattern.roots[change.bar + 1])
    assert.ok(bass.some(([pulse, pitch]) => pulse < 4 && pitch === before.root))
    assert.ok(bass.some(([pulse, pitch]) => pulse >= 4 && pitch === change.root))
  }
})

test('theater idol doubles the hook at its written pitch in the default chorus mode', () => {
  const choir = chorusPreset('theater-idol-pop')
  const chord = [48, 60, 64, 67]
  assert.deepEqual(chorusPitches(choir, '0', 3, 0, 72, 1, chord), [])
  assert.deepEqual(chorusPitches(choir, '0', 4, 0, 72, 1, chord), [72])
  assert.deepEqual(chorusPitches(choir, '0', 4, 3, 72, 1, chord), [])
  assert.deepEqual(chorusPitches(choir, '1', 4, 0, 72, 1, chord), [67])
})

test('the heavy guitar riff moves its fifths with the edited bass root', () => {
  const pattern = researchStyles['hard-rock-early-metal'].pattern
  const harmony = root => () => ({root, notes:[52,55,59]})
  const original = styleBacking(pattern, false, harmony(40), 0)
  const transposed = styleBacking(pattern, false, harmony(42), 0)
  assert.ok(new Set(original.map(event => event.notes[0])).size >= 3)
  assert.deepEqual(transposed.map(event => event.notes),
    original.map(({notes}) => notes.map(pitch => pitch + 2)))
  for (const {notes} of original) assert.equal(notes[1] - notes[0], 7)
})

test('the vocal J-R&B sample sings in three parts on its written accents', () => {
  const id = 'vocal-j-rnb'
  const {pattern} = researchStyles[id]
  const preset = chorusPreset(id)
  assert.ok(preset)
  for (const [bar, melody] of pattern.melody.entries()) {
    assert.ok(preset.accents[bar]?.length)
    for (const [beat, lead, duration] of melody) {
      const chord = [pattern.roots[bar], ...pattern.chords[bar]]
      const voices = chorusPitches(preset, '0', bar, beat, lead, duration, chord)
      if (!preset.accents[bar].includes(beat)) {
        assert.deepEqual(voices, [])
        continue
      }
      assert.equal(voices.length, 2)
      assert.ok(voices[0] < voices[1] && voices[1] < lead)
      assert.equal(new Set([...voices, lead].map(note => note % 12)).size, 3)
    }
  }
})

test('the vocal J-R&B sample has moving percussion and leaves beat four clear at both phrase endings', () => {
  const {pattern} = researchStyles['vocal-j-rnb']
  const hits = pattern.melody.map((_, bar) => styleDrums(pattern, false, bar))
  assert.ok(hits[0].some(hit => hit.sound === 'shaker' && hit.pulse === 1.5))
  assert.ok(hits[4].some(hit => hit.sound === 'kick' && hit.pulse === 0))
  assert.ok(hits.flat().every(hit => hit.sound !== 'bell'))
  for (const bar of [3, 7]) assert.ok(hits[bar].every(hit => hit.pulse < 6))
  assert.ok(hits[7].every(hit => hit.sound !== 'shaker' || hit.pulse < 4))
})


test('songwriter preset follows a descending bass and keeps the slash chords editable', () => {
  const {pattern} = researchStyles['singer-songwriter-pop-90s']
  assert.equal(pattern.bpm, 74)
  for (const [symbol, bass, pitches] of [
    ['E7/B',11,[4,8,11,2]],
    ['Am7/G',7,[9,0,4,7]],
  ]) {
    const notes = bassHarmonyNotes(presetChord(symbol), 0)
    assert.equal(notes[0] % 12, bass)
    assert.deepEqual(new Set(notes.map(note => note % 12)), new Set(pitches))
  }
})
