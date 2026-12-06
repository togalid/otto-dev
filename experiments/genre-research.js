import {orderedPeriods,periodLabel,reportsInChronologicalOrder} from './genre-periods.js'
import { researchStyles } from './research-styles.js'
import { touhouColumn } from './touhou-column.js'
import { genreSamples, createGenrePreview } from './genre-samples.js'

/** @typedef {{title:string,year:number,url:string}} FeaturedTrack */
/** @typedef {FeaturedTrack & {artist:string}} FurtherTrack */
/** @typedef {{title:string,body:string,track?:FeaturedTrack}} GenreSection */
/** @typedef {{title:string,sections:GenreSection[]}} GenreColumnGroup */
/** @typedef {{title:string,url:string,note:string}} GenreReference */
/** @typedef {{overview:string,tracks:GenreReference[],aliases?:string[],tracksTitle?:string}} ArtistProfile */
/** @typedef {{id:string,label:string,note?:string}} SampleVersion */
/** @typedef {{id:string,periodStart:number,title:string,sampleVersions?:SampleVersion[],column?:GenreSection[],columnGroups?:GenreColumnGroup[],profiles?:Record<string,ArtistProfile>,references:GenreReference[],listening?:{further:FurtherTrack[]}}} GenreReport */
/** @typedef {{label:string,url:string,description?:string,id?:string,artist?:string}} ReadingLink */
/** @type {Map<string, typeof touhouColumn | (typeof researchStyles)[keyof typeof researchStyles]['column']>} */
const columns = new Map([['touhou-early-windows', touhouColumn]])
for (const [id, style] of Object.entries(researchStyles)) {
  if (style.column) columns.set(id, style.column)
}
const nav = /** @type {HTMLElement} */ (document.querySelector('nav.catalog-nav'))
const shelf = /** @type {HTMLDetailsElement} */ (document.querySelector('.library-index'))
const compactShelf = matchMedia('(max-width: 700px)')
function sizeShelf() { shelf.open = !compactShelf.matches }
sizeShelf()
compactShelf.addEventListener('change', sizeShelf)
const periodHeading = /** @type {HTMLElement} */ (document.getElementById('report-period'))
const content = /** @type {HTMLElement} */ (document.querySelector('#research-content'))
const heading = /** @type {HTMLElement} */ (document.querySelector('#report-title'))
const sampleVersions = /** @type {HTMLFieldSetElement} */ (document.querySelector('#sample-versions'))
const sampleVersionNote = /** @type {HTMLElement} */ (document.querySelector('#sample-version-note'))
const guitarSound = /** @type {HTMLFieldSetElement} */ (document.querySelector('#guitar-sound'))
const controls = /** @type {HTMLElement} */ (document.querySelector('.sample-controls'))
const play = /** @type {HTMLButtonElement} */ (document.querySelector('#preview'))
const edit = /** @type {HTMLAnchorElement} */ (document.querySelector('#edit-sample'))
const info = /** @type {HTMLElement} */ (document.querySelector('#sample-info'))
const switchSample = /** @type {HTMLButtonElement} */ (document.querySelector('#switch-sample'))
const status = /** @type {HTMLElement} */ (document.querySelector('#preview-status'))
const profileDialog = /** @type {HTMLDialogElement} */ (document.querySelector('#artist-profile'))
const profileTitle = /** @type {HTMLElement} */ (document.querySelector('#artist-profile-title'))
const profileOverview = /** @type {HTMLElement} */ (document.querySelector('#artist-profile-overview'))
const profileContent = /** @type {HTMLElement} */ (profileOverview.parentElement)
const profileTracksTitle = /** @type {HTMLElement} */ (document.querySelector('#artist-profile-tracks-title'))
const profileTracks = /** @type {HTMLElement} */ (document.querySelector('#artist-profile-tracks'))
/** @type {GenreReport | undefined} */
let selected
let active = false
let playingReportId = ''
let sampleId = ''
const preview = createGenrePreview(state => {
  active = state === 'playing' || state === 'loading'
  updateSampleControls()
  status.textContent = ({idle:'', playing:'', loading:'音源を準備中…', blocked:'再生ボタンで試聴できます。', error:'再生できませんでした。再生ボタンでもう一度試せます。'})[state]
})

function updateSampleControls() {
  switchSample.hidden = !active || playingReportId === sampleId || !genreSamples[sampleId]
  play.textContent = active ? 'サンプルを停止' : 'サンプルを再生'
  const selectedSample = genreSamples[sampleId]
  controls.hidden = !selectedSample && !active
  guitarSound.hidden = sampleId !== 'melodic-punk'
  edit.hidden = !selectedSample
  if (active && playingReportId !== sampleId) {
    info.textContent = genreSamples[playingReportId].label + ' · サンプル再生中'
  } else if (selectedSample) {
    info.textContent = selectedSample.bpm + ' BPM · ' + selectedSample.bars + '小節'
  }
}

/** @template {keyof HTMLElementTagNameMap} K @param {K} tag @param {string} value */
function element(tag, value) {
  const node = document.createElement(tag)
  node.textContent = value
  return node
}

/** @param {string} label @param {string} url */
function externalLink(label, url) {
  const link = element('a', label)
  link.href = url
  link.target = '_blank'
  link.rel = 'noopener noreferrer'
  return link
}

/** @param {FeaturedTrack} track */
function trackTitle(track) {
  return `「${track.title}（${track.year}年）」`
}

/** @param {ReadingLink[]} entries @param {Record<string,ArtistProfile>} [profiles] */
function linkList(entries, profiles = {}) {
  const list = element('ul', '')
  for (const entry of entries) {
    const item = element('li', '')
    if (entry.id) {
      item.id = entry.id
      item.tabIndex = -1
    }
    item.append(externalLink(entry.label, entry.url))
    if (entry.artist) {
      const profile = profiles[entry.artist]
      item.append(' ', profile ? profileTrigger(entry.artist, entry.artist, profile) : entry.artist)
    }
    if (entry.description) {
      const note = element('p', entry.description)
      note.className = 'link-note'
      item.append(note)
    }
    list.append(item)
  }
  return list
}

/** @param {string} title @param {ReadingLink[]} entries @param {boolean} [compact] @param {Record<string,ArtistProfile>} [profiles] */
function links(title, entries, compact = false, profiles) {
  const heading = element('h3', title)
  const list = linkList(entries, profiles)
  if (compact) {
    const section = element('section', '')
    section.className = 'research-sources'
    section.append(heading, list)
    content.append(section)
    return
  }
  content.append(heading, list)
}

/** @param {string} name @param {ArtistProfile} profile */
function openProfile(name, profile) {
  profileTitle.textContent = name
  profileOverview.replaceChildren(...profile.overview.split('\n\n').map(paragraph => element('p', paragraph)))
  profileTracksTitle.textContent = profile.tracksTitle ?? '代表曲'
  profileTracks.replaceChildren(linkList(profile.tracks.map(({title, url, note}) => ({label:title, url, description:note}))))
  profileDialog.showModal()
  profileContent.scrollTop = 0
}

/** @param {string} label @param {string} name @param {ArtistProfile} profile */
function profileTrigger(label, name, profile) {
  const button = element('button', label)
  button.type = 'button'
  button.className = 'research-profile-trigger'
  button.setAttribute('aria-haspopup', 'dialog')
  button.setAttribute('aria-controls', profileDialog.id)
  button.onclick = () => openProfile(name, profile)
  return button
}

/** @param {GenreReport} report @param {GenreColumnGroup[]} groups */
function renderColumnGroups(report, groups) {
  const profiles = report.profiles ?? {}
  const mentions = new Map(Object.keys(profiles).flatMap(name =>
    [name, ...(profiles[name].aliases ?? [])].map(mention => [mention, name])))
  const tokens = [...mentions.keys()]
    .sort((a, b) => b.length - a.length)
    .map(name => name.replace(/[.*+?^\x24{}()|[\]\\]/g, '\\$&'))
  tokens.push(String.raw`［\d+］(?:［\d+］)*`)
  const pattern = new RegExp(`(${tokens.join('|')})`)

  /** @param {'h4'|'p'} tag @param {string} value */
  function annotatedText(tag, value) {
    const node = element(tag, '')
    for (const [index, part] of value.split(pattern).entries()) {
      if (index % 2 === 0) {
        node.append(part)
        continue
      }
      const name = mentions.get(part)
      if (!name) {
        const citations = element('small', '')
        for (const [label, number] of part.matchAll(/［(\d+)］/g)) {
          const link = element('a', label)
          link.href = `#${report.id}/source-${number}`
          link.setAttribute('aria-label', `出典${number}へ移動`)
          citations.append(link)
        }
        node.append(citations)
        continue
      }
      node.append(profileTrigger(part, name, profiles[name]))
    }
    return node
  }

  for (const group of groups) {
    const section = element('section', '')
    section.className = 'research-column-group'
    section.append(element('h3', group.title))
    for (const entry of group.sections) {
      const heading = annotatedText('h4', entry.title)
      if (entry.track) {
        heading.prepend(externalLink(trackTitle(entry.track), entry.track.url), ' ')
      }
      section.append(heading, annotatedText('p', entry.body))
    }
    content.append(section)
  }
}

/** @param {GenreReport} report @returns {{title:string,entries:{title:string,url:string,note?:string,artist?:string}[],compact?:boolean}[]} */
function referenceGroups(report) {
  if (!report.listening) return [{title:'参考曲・資料', entries:report.references}]
  const further = report.listening.further.map(track => {
    const candidates = report.profiles?.[track.artist]?.tracks.filter(work => work.url === track.url) ?? []
    const work = candidates.length === 1 ? candidates[0] : candidates.find(entry => entry.title.includes(track.title))
    return {title:trackTitle(track), url:track.url, artist:track.artist, note:work?.note}
  })
  return [
    {title:`さらに聴く${further.length}曲`, entries:further},
    {title:'出典', entries:report.references, compact:true},
  ]
}

/** @param {ReturnType<typeof referenceGroups>} groups @param {GenreReport} report */
function renderReferences(groups, report) {
  for (const {title, entries, compact} of groups) {
    links(title, entries.map(({title, url, note, artist}) => {
      const number = compact && title.match(/^［(\d+)］/)?.[1]
      return {label:title, url, description:note, artist, id:number ? `${report.id}/source-${number}` : undefined}
    }), compact, report.profiles)
  }
}

function renderArticle() {
  if (!selected) return
  content.replaceChildren()
  const column = columns.get(selected.id)
  const sections = column?.sections ?? selected.column
  const columnGroups = selected.columnGroups
  if (columnGroups) {
    renderColumnGroups(selected, columnGroups)
  } else {
    for (const section of sections ?? []) {
      content.append(element('h3', section.title), element('p', section.body))
    }
  }
  if (columnGroups || !column) {
    renderReferences(referenceGroups(selected), selected)
    return
  }
  links('源流', column.origins)
  if (column.developments.length) links('発展先', column.developments)
  links('作曲者・アーティスト', column.artists)
  links('参考曲', column.tracks)
  links('コラムの出典', column.sources)
}

function playSelected() {
  if (genreSamples[sampleId]) {
    playingReportId = sampleId
    const sound = guitarSound.querySelector('input:checked')
    void preview.play(sampleId, sound instanceof HTMLInputElement ? sound.value : 'room')
  }
}

play.onclick = () => active ? preview.stop() : playSelected()
switchSample.onclick = playSelected
guitarSound.onchange = () => { if (active) playSelected() }
sampleVersions.onchange = () => {
  const checked = sampleVersions.querySelector('input:checked')
  if (checked instanceof HTMLInputElement && checked.value) selectSample(checked.value)
}

/** @param {GenreReport} report */
function renderSampleVersions(report) {
  const versions = report.sampleVersions?.filter(v => genreSamples[v.id]) ?? []
  sampleVersions.replaceChildren()
  if (versions.length < 2) {
    sampleVersions.hidden = true
    sampleVersionNote.hidden = true
    sampleVersionNote.textContent = ''
    return
  }
  const legend = element('legend', '試奏バージョンの聴き比べ')
  legend.className = 'sr-only'
  sampleVersions.append(legend)
  for (const [index, version] of versions.entries()) {
    const label = document.createElement('label')
    const input = document.createElement('input')
    input.type = 'radio'
    input.name = 'sample-version'
    input.value = version.id
    input.checked = index === 0
    label.append(input, element('span', version.label))
    sampleVersions.append(label)
  }
  sampleVersions.hidden = false
}

/** @param {string} id */
function selectSample(id) {
  sampleId = id
  const sample = genreSamples[id]
  const labLink = document.getElementById('library-to-lab')
  if (labLink instanceof HTMLAnchorElement) labLink.href = sample?.editUrl ?? './composition-lab.html#idea-d'
  if (sample) edit.href = sample.editUrl
  const version = selected?.sampleVersions?.find(v => v.id === id)
  sampleVersionNote.textContent = version?.note ?? ''
  sampleVersionNote.hidden = !version?.note
  updateSampleControls()
  if (active) {
    if (sample) playSelected()
    else preview.stop()
  }
}

const lastReportKey = 'otto.genreResearch.lastReport'

function readLastReport() {
  try { return localStorage.getItem(lastReportKey) }
  catch { return null }
}

/** @param {GenreReport} report */
function select(report) {
  selected = report
  const id = report.id
  for (const a of Array.from(nav.querySelectorAll('a'))) {
    if (a.hash === '#' + report.id) a.setAttribute('aria-current', 'page')
    else a.removeAttribute('aria-current')
  }
  heading.textContent = report.title
  periodHeading.textContent = periodLabel(report.periodStart)
  renderSampleVersions(report)
  selectSample(report.sampleVersions?.[0]?.id ?? id)
  renderArticle()
  try { localStorage.setItem(lastReportKey, id) }
  catch { /* Storage is optional when browsing the library. */ }
}

async function load() {
  try {
    const response = await fetch('./genre-reports.json', {cache:'no-cache'})
    if (!response.ok) throw Error('load')
    /** @type {GenreReport[]} */
    const reports = await response.json()
    if (!reports.length) { heading.textContent = '研究結果はまだありません。'; return }
    const periods = orderedPeriods(reports)
    /** @type {Map<number, HTMLDetailsElement>} */
    const groups = new Map()
    for (const period of periods) {
      const group = element('details', '')
      const summary = element('summary', periodLabel(period))
      group.append(summary)
      group.addEventListener('toggle', () => {
        if (!group.open) return
        for (const other of groups.values()) if (other !== group) other.open = false
      })
      summary.addEventListener('click', event => {
        if (group.open) event.preventDefault()
      })
      groups.set(period, group)
      nav.append(group)
    }
    for (const report of reportsInChronologicalOrder(reports)) {
      const group = groups.get(report.periodStart)
      if (!group) continue
      const a = element('a', report.title)
      a.href = '#' + report.id
      a.onclick = event => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
        event.preventDefault()
        if (location.hash !== a.hash) history.pushState(null, '', a.hash)
        if (selected !== report) select(report)
        if (compactShelf.matches) {
          shelf.open = false
          heading.tabIndex = -1
          heading.focus({preventScroll:true})
          heading.scrollIntoView({block:'nearest'})
        }
      }
      group.append(a)
    }
    const initialReportId = readLastReport()
    function fromUrl() {
      const fragment = location.hash.slice(1)
      const [reportId, source] = fragment.split('/')
      const report = reports.find(r => r.id === (reportId || initialReportId)) ?? reports.find(r => columns.has(r.id)) ?? reports[0]
      const group = groups.get(report.periodStart)
      if (group) group.open = true
      if (selected !== report) select(report)
      if (source) {
        const target = document.getElementById(fragment)
        target?.scrollIntoView({block:'start'})
        target?.focus({preventScroll:true})
      }
    }
    fromUrl()
    window.addEventListener('hashchange', fromUrl)
  } catch {
    heading.textContent = '研究結果を読み込めませんでした。'
    const retry = element('button', '再読み込み')
    retry.className = 'appearance-open'
    retry.onclick = () => location.reload()
    content.replaceChildren(retry)
  }
}
void load()
