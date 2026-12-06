import {readdir} from 'node:fs/promises'
import {join, relative} from 'node:path'
import {fileURLToPath} from 'node:url'
import {webRoutes} from '../server/routes.mjs'
import {copyStaticAssets} from './copy-static-assets.mjs'
import {bundledDrumKits} from '../dist/drum-kit-manifest.js'

const root = fileURLToPath(new URL('../', import.meta.url))
const output = join(root, 'pages-dist')

// Preserve the same relative URLs as the local static site, including the project URL prefix.
const assets = new Set([
  'index.html', 'LICENSE', 'src-tauri/icons/otto-face.svg',
  ...Array.from(webRoutes.values(), ([source]) => 'dist/' + source),
  'dist/index.html', 'dist/chord-pad.html',
  ...`backing-effects.js classic-studies.js composition-idea-d.js composition-lab.css composition-lab.html
    composition-lab.js dance-genres.js early-nineties-additions.js eighties-additions.js era-additions.js genre-periods.js
    genre-index.json genre-reports.json genre-research.css genre-research.html genre-research.js genre-samples.js groove-profiles.js
    home-midi.js idol-kayo.js lab-band-parts.js lab-bar-events.js lab-bar-planner.js lab-bass-tone.js lab-chord-symbol.js lab-chorus.js
    lab-drum-samples.js lab-improv.js lab-phrase-arrange.js lab-playback-clock.js lab-rack-knob.js lab-rack.css lab-rack.js lab-recording.js
    lab-sampled-voices.js lab-studio-mix.js lab-style-picker.js lab-style-sample.js lab-synth-controls.js media-genres.js
    mixture-rock.js motif-tray.js neo-shibuya.js nineties-studies.js otto-home.css otto-home.html otto-home.js
    recent-studies.js research-import-map.js research-study.js research-styles.js rhythm-palette.css rhythm-palette.js rnb-pop-genres.js
    salamander-preview.js sample-melody.js scene-genres.js sixties-additions.js tens-studies.js touhou-column.js ui-catalog.css
    vocal-j-rnb-chorus.js`.split(/\s+/).map(file => 'experiments/' + file),
])

// The top page also opens the static Studio editor. Its browser modules live
// directly under dist; vendor assets keep the same allowlist as the tutorial.
for (const entry of await readdir(join(root, 'dist'), {withFileTypes:true})) {
  if (entry.isFile() && /\.(js|css)$/.test(entry.name)) assets.add('dist/' + entry.name)
}

for (const kit of bundledDrumKits) {
  for (const sample of kit.samples) assets.add(join('dist', 'samples', kit.id, sample.file))
}

const sampleRoot = 'experiments/samples'
for (const entry of await readdir(join(root, sampleRoot), {recursive: true, withFileTypes: true})) {
  if (entry.isFile() && (entry.name === 'LICENSE' || /\.(wav|mp3|md|txt)$/.test(entry.name))) {
    assets.add(relative(root, join(entry.parentPath, entry.name)))
  }
}

await copyStaticAssets(root, output, new Map(Array.from(assets, file => [file, file])))
console.log(`GitHub Pages site generated with ${assets.size} files in ${output}`)
