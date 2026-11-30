import {readFile, writeFile} from 'node:fs/promises'

const source = new URL('../experiments/genre-reports.json', import.meta.url)
const destination = new URL('../experiments/genre-index.json', import.meta.url)
const reports = JSON.parse(await readFile(source, 'utf8'))
const rows = reports.map(({id, periodStart}) => JSON.stringify({id, periodStart}))
const index = '[\n  ' + rows.join(',\n  ') + '\n]\n'

if (process.argv.includes('--check')) {
  if (await readFile(destination, 'utf8') !== index) {
    throw new Error('Regenerate the genre index with node scripts/sync-genre-index.mjs')
  }
} else {
  await writeFile(destination, index)
}
