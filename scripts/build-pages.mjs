import {copyFile, mkdir, readdir} from 'node:fs/promises'
import {dirname, join, relative} from 'node:path'
import {fileURLToPath} from 'node:url'
import {webRoutes} from '../server/routes.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const output = join(root, 'pages-dist')

// Preserve the same relative URLs as the local static site, including the project URL prefix.
const assets = new Set([
  'index.html', 'LICENSE', 'src-tauri/icons/otto-face.svg',
  ...Array.from(webRoutes.values(), ([source]) => 'dist/' + source),
  ...`backing.js choice-menu.js chord-pad.css chord-pad.html chord-pad.js chord-range.js
    melody-presets.js ornaments.js otto-phrases.js otto-style.js part-steppers.js
    progression.js score-pad.js studio-rhythm.js`.split(/\s+/).map(file => 'dist/' + file),
  ...`backing-effects.js classic-studies.js composition-idea-d.js composition-lab.css composition-lab.html
    composition-lab.js dance-genres.js early-nineties-additions.js eighties-additions.js genre-periods.js
    genre-reports.json genre-research.css genre-research.html genre-research.js genre-samples.js groove-profiles.js
    home-midi.js idol-kayo.js lab-band-parts.js lab-bass-tone.js lab-chord-symbol.js lab-chorus.js
    lab-drum-samples.js lab-improv.js lab-phrase-arrange.js lab-rack-knob.js lab-rack.css lab-rack.js
    lab-sampled-voices.js lab-style-picker.js lab-style-sample.js lab-synth-controls.js media-genres.js
    mixture-rock.js motif-tray.js neo-shibuya.js nineties-studies.js otto-home.css otto-home.html otto-home.js
    recent-studies.js research-study.js research-styles.js rhythm-palette.css rhythm-palette.js rnb-pop-genres.js
    salamander-preview.js sample-melody.js scene-genres.js sixties-additions.js tens-studies.js touhou-column.js ui-catalog.css
    vocal-j-rnb-chorus.js`.split(/\s+/).map(file => 'experiments/' + file),
])

const sampleRoot = 'experiments/samples'
for (const entry of await readdir(join(root, sampleRoot), {recursive: true, withFileTypes: true})) {
  if (entry.isFile() && /\.(wav|mp3|md|txt)$/.test(entry.name)) {
    assets.add(relative(root, join(entry.parentPath, entry.name)))
  }
}

await mkdir(output, {recursive: true})
for (const entry of await readdir(output, {recursive: true, withFileTypes: true})) {
  if (entry.isDirectory()) continue
  const path = relative(output, join(entry.parentPath, entry.name))
  if (!entry.isFile() || !assets.has(path)) throw new Error('Unexpected file in pages-dist: ' + path)
}
await Promise.all(Array.from(assets, async asset => {
  const target = join(output, asset)
  await mkdir(dirname(target), {recursive: true})
  await copyFile(join(root, asset), target)
}))
console.log(`GitHub Pages site generated with ${assets.size} files in ${output}`)
