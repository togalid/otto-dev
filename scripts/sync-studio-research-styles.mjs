import {readFile, writeFile} from 'node:fs/promises'
import {orderedPeriods, periodLabel} from '../experiments/genre-periods.js'
import {grooveAt} from '../experiments/groove-profiles.js'
import {isGuitarVoice} from '../experiments/lab-band-parts.js'
import {styleBacking, styleBass, styleDrums, touhouPattern, touhouVoices} from '../experiments/lab-style-sample.js'
import {researchStyles} from '../experiments/research-styles.js'
import {timbres} from '../dist/timbres.js'
import {studioBackingTimbre, studioBassTimbre, studioDrumTimbre, studioLeadTimbre} from '../dist/studio-timbre-fallbacks.js'

const reports = JSON.parse(await readFile(new URL('../experiments/genre-reports.json', import.meta.url), 'utf8'))
const studioTimbres = new Set(timbres.map(({id}) => id))
const rounded = value => Number(value.toFixed(4))
const timing = (beat,harmonyBeat) => ({beat:rounded(beat), ...(rounded(beat) !== harmonyBeat ? {harmonyBeat} : {})})
const level = (...factors) => rounded(Math.min(1, factors.reduce((product,value) => product * value, 1)))

const genres = []
const patterns = {}
for (const period of orderedPeriods(reports)) {
  for (const {id,title,periodStart} of reports) {
    if (periodStart !== period) continue
    const touhou = id === 'touhou-early-windows'
    const source = touhou ? {pattern:touhouPattern, voices:touhouVoices} : researchStyles[id]
    if (!source || Object.hasOwn(patterns,id)) throw new Error('Missing or duplicate research style: ' + id)
    const {pattern,voices} = source
    const guitar = isGuitarVoice(voices.backing)
    const drum = studioDrumTimbre(voices.drums)
    const chord = studioBackingTimbre(voices.backing,guitar)
    if (!['acoustic','electronic','chip'].includes(drum)) throw new Error('No Studio drum timbre for ' + voices.drums)
    if (!studioTimbres.has(chord)) throw new Error('No Studio chord timbre for ' + voices.backing)
    genres.push({
      id, group: 'ジャンル研究 · ' + periodLabel(period), label:title,
      bpm:pattern.bpm, swing:0, rhythm:drum === 'electronic' ? 'four_drive' : drum === 'chip' ? 'denpa_call' : 'eight',
      bass:studioBassTimbre(voices.bass), bassPattern:'straight8',
      drum, backing:guitar ? 'strum' : 'whole', chord,
      melody:studioLeadTimbre(voices.voice,'research-preset',isGuitarVoice(voices.voice)),
    })
    const drums = [], bass = [], backing = []
    for (let bar = 0; bar < pattern.melody.length; bar++) {
      const changes = (pattern.chordChanges ?? []).filter(change => change.bar === bar).sort((a,b) => a.beat - b.beat)
      const harmony = beat => changes.filter(change => change.beat <= beat).at(-1) ?? {root:pattern.roots[bar],notes:pattern.chords[bar]}
      const next = (bar + 1) % pattern.melody.length
      const nextRoot = pattern.roots[next]
      const drumHits = styleDrums(pattern,touhou,bar)
      drums.push(drumHits.map(({pulse,sound,velocity,duration,pitch}) => {
        const feel = grooveAt(voices.drumFeel,sound,pulse)
        return {beat:rounded(feel.beat),sound,velocity:level(velocity,feel.strength),duration,pitch}
      }).sort((a,b) => a.beat - b.beat))
      bass.push(styleBass(pattern,touhou ? 'touhou' : id,bar,harmony,nextRoot).map(([pulse,pitch,duration,velocity = .72,slideFrom]) => {
        const followsKick = drumHits.some(hit => hit.sound === 'kick' && hit.pulse === pulse)
        const feel = grooveAt(voices.bassFeel === 'follow' ? voices.drumFeel : voices.bassFeel, followsKick ? 'kick' : 'hat', pulse)
        const root = harmony(pulse / 2).root
        const followsNextRoot = touhou && pulse === 7 && (bar === 3 || bar === 7)
        return {...timing(feel.beat,pulse / 2),offset:pitch - (followsNextRoot ? nextRoot : root),
          duration,velocity:level(velocity,feel.strength),slide:slideFrom === undefined ? undefined : slideFrom - root,
          ...(followsNextRoot ? {nextRoot:true} : {})}
      }).sort((a,b) => a.beat - b.beat))
      backing.push(styleBacking(pattern,touhou,harmony,bar).map(({beat,length,velocity,notes}) => {
        const feel = grooveAt(voices.backingFeel,'hat',beat * 2)
        const chord = harmony(beat)
        const selected = notes.length === 1 ? chord.notes.findIndex(note => note % 12 === notes[0] % 12) : -1
        return {...timing(feel.beat,beat),duration:length,velocity:level(velocity,feel.strength),
          ...(pattern.backingTechnique === 'power-chord' ? {power:true} :
            selected >= 0 ? {tone:selected} : {maxNotes:notes.length})}
      }).filter(event => event.maxNotes !== 0).sort((a,b) => a.beat - b.beat))
    }
    patterns[id] = {drums,bass,backing}
  }
}
const versionIds = new Set(reports.flatMap(report => report.sampleVersions?.map(version => version.id) ?? []))
const missing = Object.keys(researchStyles).filter(id => !Object.hasOwn(patterns,id) && !versionIds.has(id))
if (missing.length) throw new Error('Research styles are missing articles: ' + missing.join(', '))

const rows = entries => entries.map(entry => '  ' + JSON.stringify(entry)).join(',\n')
const mappedRows = entries => Object.entries(entries).map(([id,data]) => '  ' + JSON.stringify(id) + ': ' + JSON.stringify(data)).join(',\n')
const genreList = `// Generated by scripts/sync-studio-research-styles.mjs.
export const studioResearchGenres = Object.freeze([
${rows(genres)}
])
`
const styles = `// Generated by scripts/sync-studio-research-styles.mjs.
export {studioResearchGenres} from './studio-research-genres.js'

/** @typedef {{beat:number,sound:string,velocity:number,duration?:number,pitch?:number}} StudioResearchDrum */
/** @typedef {{beat:number,harmonyBeat?:number,offset:number,duration:number,velocity:number,slide?:number,nextRoot?:boolean}} StudioResearchBass */
/** @typedef {{beat:number,harmonyBeat?:number,duration:number,velocity:number,tone?:number,power?:boolean,maxNotes?:number}} StudioResearchBacking */
/** @type {Readonly<Record<string,{drums:StudioResearchDrum[][],bass:StudioResearchBass[][],backing:StudioResearchBacking[][]}>>} */
export const studioResearchPatterns = Object.freeze({
${mappedRows(patterns)}
})
`
for (const [file,output] of [['studio-research-genres.js',genreList],['studio-research-styles.js',styles]]) {
  const destination = new URL('../dist/' + file, import.meta.url)
  if (process.argv.includes('--check')) {
    if (await readFile(destination,'utf8') !== output) throw new Error('Regenerate ' + file + ' with node scripts/sync-studio-research-styles.mjs')
  } else {
    await writeFile(destination,output)
  }
}
