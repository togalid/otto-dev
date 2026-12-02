import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import {fileURLToPath} from 'node:url'
import {orderedPeriods, periodLabel} from '../experiments/genre-periods.js'
import {genreSamples} from '../experiments/genre-samples.js'
import {researchStyles} from '../experiments/research-styles.js'
import {touhouPattern} from '../experiments/lab-style-sample.js'
import {backingPatterns} from '../dist/backing.js'
import {rhythmPatterns} from '../dist/rhythm.js'
import {studioResearchGenres, studioResearchPatterns} from '../dist/studio-research-styles.js'
import {melodyTimbres, timbres} from '../dist/timbres.js'

const reports = JSON.parse(readFileSync(new URL('../experiments/genre-reports.json', import.meta.url), 'utf8'))

test('Studio offers every genre research sample in library order and with its source tempo', () => {
  const expected = orderedPeriods(reports).flatMap(period => reports.filter(report => report.periodStart === period))
  assert.deepEqual(studioResearchGenres.map(genre => genre.id), expected.map(report => report.id))
  assert.deepEqual(Object.keys(studioResearchPatterns), expected.map(report => report.id))
  for (const [index, genre] of studioResearchGenres.entries()) {
    const report = expected[index]
    assert.equal(genre.label, report.title, genre.id)
    assert.equal(genre.group, 'ジャンル研究 · ' + periodLabel(report.periodStart), genre.id)
    assert.equal(genre.bpm, genreSamples[genre.id].bpm, genre.id)
    assert.ok(timbres.some(({id}) => id === genre.chord), genre.id)
    assert.ok(melodyTimbres.some(({id}) => id === genre.melody), genre.id)
    assert.ok(rhythmPatterns.some(({id}) => id === genre.rhythm), genre.id)
    assert.ok(backingPatterns.some(({id}) => id === genre.backing), genre.id)
    assert.ok(['acoustic', 'electronic', 'chip'].includes(genre.drum), genre.id)
    assert.ok(['acoustic', 'electric', 'synth'].includes(genre.bass), genre.id)
  }
})

test('research accompaniment uses sorted in-bar beats and playable relative events', () => {
  for (const [id, pattern] of Object.entries(studioResearchPatterns)) {
    const source = researchStyles[id]?.pattern ?? touhouPattern
    for (const [part, bars] of Object.entries(pattern)) {
      assert.equal(bars.length, genreSamples[id].bars, id + ' ' + part)
      if (part === 'bass') {
        assert.deepEqual(bars.map(events => events.length), bars.map((_, bar) => (source.bassByBar?.[bar] ?? source.bass).length), id)
      }
      for (const events of bars) {
        let previous = -1
        for (const event of events) {
          const label = id + ' ' + part + ' ' + JSON.stringify(event)
          assert.ok(event.beat >= 0 && event.beat < 4 && event.beat >= previous, label)
          assert.ok(event.velocity >= 0 && event.velocity <= 1, label)
          if (part !== 'drums' || event.duration !== undefined) assert.ok(event.duration > 0 && Number.isFinite(event.duration), label)
          if (part === 'bass') assert.ok(Number.isInteger(event.offset), label)
          if (event.harmonyBeat !== undefined) assert.ok(event.harmonyBeat >= 0 && event.harmonyBeat < 4, label)
          previous = event.beat
        }
      }
    }
  }
  const touhou = studioResearchPatterns['touhou-early-windows']
  assert.deepEqual(touhou.bass.flatMap((events, bar) => events.filter(event => event.nextRoot).map(event => [bar, event.beat, event.offset])), [[3, 3.5, 2], [7, 3.5, 2]])
})

test('the Studio research catalog is synchronized with the genre studies', () => {
  const generator = fileURLToPath(new URL('../scripts/sync-studio-research-styles.mjs', import.meta.url))
  execFileSync(process.execPath, [generator, '--check'])
})
