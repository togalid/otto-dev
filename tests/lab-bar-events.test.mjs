import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import test from 'node:test'
import {bassBarEvents, compingEvent, drumEvent, melodyGate} from '../experiments/lab-bar-events.js'
import {labBarContext, planLabMelody} from '../experiments/lab-bar-planner.js'
import {grooveAt} from '../experiments/groove-profiles.js'
import {styleBacking, styleBass, styleDrums, touhouPattern, touhouVoices} from '../experiments/lab-style-sample.js'
import {researchStyles} from '../experiments/research-styles.js'

test('the generated genre index matches the source articles', () => {
  const generator = fileURLToPath(new URL('../scripts/sync-genre-index.mjs', import.meta.url))
  execFileSync(process.execPath, [generator, '--check'])
})

test('research and Lab preserve authored pitch, timing, gate and velocity across the catalogue', () => {
  for (const [style, {pattern, voices}] of Object.entries({...researchStyles, touhou:{pattern:touhouPattern, voices:touhouVoices}})) {
    const touhou = style === 'touhou'
    const drumFeel = voices.drumFeel
    const backingFeel = voices.backingFeel === 'follow' ? drumFeel : voices.backingFeel
    const bassFeel = voices.bassFeel === 'follow' ? drumFeel : voices.bassFeel
    for (let bar = 0; bar < pattern.melody.length; bar++) {
      const label = style + ' bar ' + (bar + 1)
      const chords = [{beat:0, notes:pattern.chords[bar], root:pattern.roots[bar]},
        ...(pattern.chordChanges ?? []).filter(change => change.bar === bar)]
      const harmonyAt = beat => chords.filter(chord => chord.beat <= beat).at(-1)
      const chordEnd = beat => chords.find(chord => chord.beat > beat)?.beat ?? 4
      const sourceDrums = styleDrums(pattern, touhou, bar)
      assert.deepEqual(sourceDrums.map(drumEvent(drumFeel)), sourceDrums.map(hit => {
        const groove = grooveAt(drumFeel, hit.sound, hit.pulse)
        return {...hit, beat:groove.beat, velocity:hit.velocity * groove.strength}
      }), label)
      const bass = styleBass(pattern, style, bar, harmonyAt, pattern.roots[(bar + 1) % pattern.melody.length])
      const oldBass = bass.map(([pulse, pitch, duration, level = .72, slideFrom]) => {
        const kick = sourceDrums.some(hit => hit.sound === 'kick' && hit.pulse === pulse)
        const groove = grooveAt(bassFeel, kick ? 'kick' : 'hat', pulse)
        return {beat:groove.beat, pitch, duration, velocity:Math.min(1, level * groove.strength), slideFrom}
      })
      assert.deepEqual(bassBarEvents(bass, sourceDrums, bassFeel), oldBass, label)
      assert.deepEqual(bassBarEvents(bass, sourceDrums, bassFeel, chords), oldBass.map((note, i) => {
        const sourceBeat = bass[i][0] / 2
        return {...note, duration:Math.min(note.duration, chordEnd(sourceBeat) - sourceBeat)}
      }), label)
      const backing = styleBacking(pattern, touhou, harmonyAt, bar)
      const oldBacking = backing.map((note, stroke) => {
        const groove = grooveAt(backingFeel, 'hat', note.beat * 2)
        return {...note, stroke, beat:groove.beat, sourceBeat:note.beat, velocity:Math.min(1, note.velocity * groove.strength)}
      })
      assert.deepEqual(backing.map(compingEvent(backingFeel)), oldBacking, label)
      assert.deepEqual(backing.map(compingEvent(backingFeel, chords)), oldBacking.map(note => ({
        ...note, length:Math.min(note.length, chordEnd(note.sourceBeat) - note.sourceBeat),
      })), label)
      for (const [, , length] of pattern.melody[bar]) {
        const fixed = !!pattern.fixedMelody
        assert.equal(melodyGate(length, fixed), length * (fixed ? 1 : .9), label)
      }
    }
  }
})

test('the Lab bar planner keeps a fixed melody through harmony edits and records motifs in key order', () => {
  const style = 'screen-pop-2010s'
  const {pattern, improv} = researchStyles[style]
  const first = {beat:0, root:36, notes:[60,63,67]}
  const second = {beat:2, root:41, notes:[60,65,69]}
  const ctx = labBarContext({bar:0,current:pattern,secondsPerBeat:60/pattern.bpm,barCount:8,harmony:[first,second],nextHarmony:[first],style})
  const defaults = {
    written:pattern.melody[0], mode:'phrase', retime:false, fitHarmony:true, settings:improv,
    motifs:[], ties:[], recordedNotes:[], arrangeStyle:null, articulation:'style', feel:'behind', lastNote:67, cursor:0,
  }
  const fixed = planLabMelody(ctx, defaults)
  assert.equal(fixed.timingOffset,.02)
  assert.deepEqual(fixed.notes.map(({beat,note,duration})=>[beat,note,duration]), pattern.melody[0].map(note=>note.slice(0,3)))

  const recorded = planLabMelody(ctx, {...defaults, mode:'recorded', motifs:[[1,1],[1,1]], recordedNotes:[64,70,72], cursor:1})
  assert.deepEqual(recorded.notes.map(({beat,note})=>[beat,note]), [[0,70],[1,72],[2,64],[3,70]])
  assert.equal(recorded.timingOffset,0)
  assert.equal(recorded.cursor,2)
})
