import { researchStyles } from './research-styles.js'
import { touhouColumn } from './touhou-column.js'
import { genreSamples, createGenrePreview } from './genre-samples.js'

/** @typedef {{id:string,title:string,summary:string,sections:{title:string,body:string}[],references:{title:string,url:string,note:string}[]}} GenreReport */
/** @typedef {{label:string,url:string,description:string}} ReadingLink */
/** @type {Map<string, typeof touhouColumn | (typeof researchStyles)[keyof typeof researchStyles]['column']>} */
const columns = new Map([['touhou-early-windows', touhouColumn]])
for (const [id, style] of Object.entries(researchStyles)) columns.set(id, style.column)
const nav = /** @type {HTMLElement} */ (document.querySelector('nav.catalog-nav'))
const content = /** @type {HTMLElement} */ (document.querySelector('#research-content'))
const heading = /** @type {HTMLElement} */ (document.querySelector('#report-title'))
const views = /** @type {HTMLFieldSetElement} */ (document.querySelector('[name=view]')?.closest('fieldset'))
const controls = /** @type {HTMLElement} */ (document.querySelector('.sample-controls'))
const play = /** @type {HTMLButtonElement} */ (document.querySelector('#preview'))
const edit = /** @type {HTMLAnchorElement} */ (document.querySelector('#edit-sample'))
const info = /** @type {HTMLElement} */ (document.querySelector('#sample-info'))
const switchSample = /** @type {HTMLButtonElement} */ (document.querySelector('#switch-sample'))
const status = /** @type {HTMLElement} */ (document.querySelector('#preview-status'))
/** @type {GenreReport | undefined} */
let selected
let view = 'column'
let active = false
let playingReportId = ''
const preview = createGenrePreview(state => {
  active = state === 'playing' || state === 'loading'
  switchSample.hidden = !active || playingReportId === selected?.id || !selected || !genreSamples[selected.id]
  play.textContent = active ? 'サンプルを停止' : 'サンプルを再生'
  const selectedSample = selected && genreSamples[selected.id]
  controls.hidden = !selectedSample && !active
  edit.hidden = !selectedSample
  if (active && playingReportId !== selected?.id) {
    info.textContent = genreSamples[playingReportId].label + ' · サンプル再生中'
  } else if (selectedSample) {
    info.textContent = selectedSample.bpm + ' BPM · ' + selectedSample.bars + '小節'
  }
  status.textContent = ({idle:'', playing:'', loading:'音源を準備中…', blocked:'再生ボタンで試聴できます。', error:'再生できませんでした。再生ボタンでもう一度試せます。'})[state]
})

/** @template {keyof HTMLElementTagNameMap} K @param {K} tag @param {string} value */
function element(tag, value) {
  const node = document.createElement(tag)
  node.textContent = value
  return node
}

/** @param {string} title @param {ReadingLink[]} entries */
function links(title, entries) {
  const list = element('ul', '')
  for (const entry of entries) {
    const item = element('li', '')
    const a = element('a', entry.label)
    a.href = entry.url
    a.target = '_blank'
    a.rel = 'noopener noreferrer'
    const note = element('p', entry.description)
    note.className = 'link-note'
    item.append(a, note)
    list.append(item)
  }
  content.append(element('h3', title), list)
}

/** @param {string} label @param {string} text */
function copyAction(label, text) {
  const row = element('div', '')
  row.className = 'copy-actions'
  const copy = element('button', label)
  copy.className = 'appearance-open'
  const result = element('output', '')
  const manual = element('textarea', '')
  manual.hidden = true
  manual.readOnly = true
  manual.setAttribute('aria-label', label)
  copy.onclick = async () => {
    try {
      await navigator.clipboard.writeText(text)
      result.textContent = 'コピーしました。'
    } catch {
      manual.value = text
      manual.hidden = false
      manual.focus()
      manual.select()
      result.textContent = '選択した文章をコピーしてください。'
    }
  }
  row.append(copy, result, manual)
  content.append(row)
}

/** @param {GenreReport} report */
function materials(report) {
  const prompt = [
    '次の調査に基づき、Otto 作曲の実験室の案Dで「' + report.title + '」のスタイルを作成・改善してください。',
    'コード進行・音色・奏法・ノリをセットで呼び出せるようにし、既存音源と編集・再生の仕組みを使ってください。参考曲の旋律やリフのコピーは避け、独自のフレーズを書いてください。',
    report.summary, ...report.sections.map(s => s.title + '\n' + s.body),
    '参考曲・資料', ...report.references.map(r => r.title + '\n' + r.url + '\n' + r.note),
    '実装後はループの継ぎ目、パート別の役割、全体でのジャンル感を試聴し、検証できたことと未確認の点を報告してください。'
  ].join('\n\n')
  content.append(element('p', report.summary))
  copyAction('Otto用の指示書をコピー', prompt)
  for (const section of report.sections) content.append(element('h3', section.title), element('p', section.body))
  links('参考曲・資料', report.references.map(r => ({label:r.title, url:r.url, description:r.note})))
}

function renderView() {
  if (!selected) return
  content.replaceChildren()
  const column = columns.get(selected.id)
  if (!column || view === 'otto') { materials(selected); return }
  for (const section of column.sections) {
    content.append(element('h3', section.title), element('p', section.body))
  }
  links('源流', column.origins)
  if (column.developments.length) links('発展先', column.developments)
  links('作曲者・アーティスト', column.artists)
  links('参考曲', column.tracks)
  links('コラムの出典', column.sources)
}

views.addEventListener('change', event => {
  if (event.target instanceof HTMLInputElement) {
    view = event.target.value
    renderView()
  }
})
function playSelected() {
  if (selected && genreSamples[selected.id]) {
    playingReportId = selected.id
    void preview.play(selected.id)
  }
}

play.onclick = () => active ? preview.stop() : playSelected()
switchSample.onclick = playSelected

/** @param {GenreReport} report */
function select(report) {
  selected = report
  switchSample.hidden = !active || playingReportId === report.id || !genreSamples[report.id]
  for (const a of Array.from(nav.querySelectorAll('a'))) {
    if (a.hash === '#' + report.id) a.setAttribute('aria-current', 'page')
    else a.removeAttribute('aria-current')
  }
  heading.textContent = report.title
  const sample = genreSamples[report.id]
  const labLink = document.querySelector('.catalog-header a')
  if (labLink instanceof HTMLAnchorElement) labLink.href = sample?.editUrl ?? './composition-lab.html#idea-d'
  controls.hidden = !sample && !active
  edit.hidden = !sample
  if (sample) {
    edit.href = sample.editUrl
    info.textContent = active && playingReportId !== report.id
      ? genreSamples[playingReportId].label + ' · サンプル再生中'
      : sample.bpm + ' BPM · ' + sample.bars + '小節'
  } else if (active) {
    info.textContent = genreSamples[playingReportId].label + ' · サンプル再生中'
  }
  views.hidden = !columns.has(report.id)
  renderView()
}

async function load() {
  try {
    const response = await fetch('./genre-reports.json', {cache:'no-cache'})
    if (!response.ok) throw Error('load')
    /** @type {GenreReport[]} */
    const reports = await response.json()
    if (!reports.length) { heading.textContent = '研究結果はまだありません。'; return }
    for (const report of reports) {
      const a = element('a', report.title)
      a.href = '#' + report.id
      a.onclick = event => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
        event.preventDefault()
        if (location.hash !== a.hash) history.pushState(null, '', a.hash)
        if (selected !== report) select(report)
      }
      nav.append(a)
    }
    function fromUrl() {
      const report = reports.find(r => '#' + r.id === location.hash) ?? reports.find(r => columns.has(r.id)) ?? reports[0]
      if (selected !== report) select(report)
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
