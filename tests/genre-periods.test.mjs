import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {reportsInChronologicalOrder} from '../experiments/genre-periods.js'

const reports = JSON.parse(readFileSync(new URL('../experiments/genre-reports.json', import.meta.url), 'utf8'))

test('library sorts featured releases within the existing decade shelves', () => {
  const ordered = reportsInChronologicalOrder(reports)
  assert.deepEqual(
    ordered.filter(report => report.periodStart === 2010).map(({id}) => id),
    [
      'chakuuta-jpop',
      'theater-idol-pop',
      'festival-jrock-2010s',
      'festival-edm-2010s',
      'global-funk-pop-2010s',
      'dance-rock-2010s',
      'trap-alt-rnb-2010s',
      'urban-jpop-citypop-revival-2010s',
      'net-guitar-pop-2010s',
      'screen-pop-2010s',
    ],
  )
  assert.deepEqual(
    ordered.filter(report => report.periodStart === 1980).map(({id}) => id),
    [
      'idol-kayo',
      'japan-technopop-1980s',
      'japan-city-pop-1980s',
      'early-hip-hop-1980s',
      'synth-pop-1980s',
      'eighties-pop-funk-1980s',
      'chicago-acid-house',
      'japan-band-boom-1980s',
      'japanese-fusion-1980s',
    ],
  )
  assert.equal(ordered.length, reports.length)
  assert.equal(reports[0].id, 'funk-1970s')
})
