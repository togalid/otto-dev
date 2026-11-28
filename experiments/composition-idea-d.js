import {studioPagePresetGroups,presetSlots,presetBeatSlots} from '../dist/presets.js'
import {groupLabStyles} from './lab-style-picker.js'
import {mountToneRange, ampFields, mountInstrumentTone} from './lab-synth-controls.js'
import {mountLabRack} from './lab-rack.js'
import {guitarVoices, isGuitarVoice, isKitHit, guitarComp, layeredGuitarEvents, percussionEvents, stringEvents} from './lab-band-parts.js'
import { setLabBassTone, labDanceMix } from './lab-bass-tone.js'
import { chorusPreset, chorusPitches, chorusVolume } from './lab-chorus.js'
import { drivenGuitar, playGuitarStroke, sampledBass, sampledBacking } from './lab-sampled-voices.js'
import { researchStyles, isResearchStyle, researchField } from './research-styles.js'
import { sampledKits, loadLabDrumSamples } from './lab-drum-samples.js'
import { touhouPattern, touhouVoices, touhouChords, compingEvents, styleDrums, styleBacking, styleBass } from './lab-style-sample.js'
import { presetChord } from './lab-chord-symbol.js'
import { recordedChord } from '../dist/chord-harmony.js'
import { arrangeLabPhrase, phraseStyles } from './lab-phrase-arrange.js'
import { ref } from '../dist/vendor/vue.runtime.esm-browser.prod.js'
import { mountMotifTray } from './motif-tray.js'
import { mountRhythmPalette } from './rhythm-palette.js'
import { midiKey, mountMidiInput } from '../dist/keyboard.js'
import { grooveAt } from './groove-profiles.js'
import { BassSynth } from '../dist/groove.js'
import {partMeter, readPartPeak} from '../dist/tone-engine.js'
import { Instrument, audioContext } from '../dist/audio.js'
import { mountMelodyVoiceChoice } from '../dist/part-steppers.js'
import { DrumSynth, rhythmPatterns, sketchDrumTimbre } from '../dist/rhythm.js'
import { melodyTimbres, timbres } from '../dist/timbres.js'

// Serve the mixer-aware audio modules under fresh URLs on the static lab server.
const harmonyModuleUrl = '../dist/music.js?labChord=2'
const {chordConfig, chordFromMidi, chordLabel, chordNotes, rootPitch} = /** @type {typeof import('../dist/music.js')} */ (await import(harmonyModuleUrl))
const scorePadUrl = '../dist/score-pad.js?labChord=5'
const {mountScorePad} = /** @type {typeof import('../dist/score-pad.js')} */ (await import(scorePadUrl))
const effectsModuleUrl = './backing-effects.js?mix=2'
const samplerModuleUrl = './salamander-preview.js?mix=2'
const improvModuleUrl = './lab-improv.js?motifSlots=5'
const [{createBackingEffects}, {createSalamanderPreview}, {fixedPhraseRhythm, improvRhythm, improviseBar, improvDefaults, improvScales}] = await Promise.all([
  /** @type {Promise<typeof import('./backing-effects.js')>} */ (import(effectsModuleUrl)),
  /** @type {Promise<typeof import('./salamander-preview.js')>} */ (import(samplerModuleUrl)),
  /** @type {Promise<typeof import('./lab-improv.js')>} */ (import(improvModuleUrl)),
])

/** @param {'melody'|'backing'|'guitar'} part */
function effectControls(part) {
  const label = part === 'melody' ? 'メロディ' : part === 'guitar' ? 'ギター' : '鍵盤'
  return `<fieldset class="lab-part-effects" data-part-effects="${part}">
    <legend>${label}のエフェクト</legend>
    ${[['comp','Comp'], ['drive','Overdrive'], ['delay','Delay'], ['reverb','Reverb']].map(([id, name]) =>
      `<label class="oto-checkbox"><input type="checkbox" data-effect="${id}"><span>${name}</span></label>`).join('')}
  </fieldset>`
}

const feelOptions = '<option value="straight">ストレート · 拍どおり</option><option value="rock">ロック · タイトなタイミング</option><option value="funk">ファンク · 強弱のニュアンス</option><option value="funk/purdieshuffle">シャッフル · 跳ねる裏拍</option>'

const sectionParts = [
  {id:'chorus', label:'コーラス', voices:['lead-glass', 'lead-bowed', 'lead-pulse'], techniques:['見せ場だけ', '長い音に重ねる', '見せ場を3声に']},
  {id:'brass', label:'ブラス', voices:['saw-brass', 'supersaw'], techniques:['短いヒット', '裏拍で刻む', '長く伸ばす']},
  {id:'strings', label:'ストリングス', voices:['strings', 'pad'], techniques:['コードを伸ばす', '短く刻む', '上声でつなぐ']},
]

/** @type {AudioContext|undefined} */
let rackContext
const meterSamples = new Float32Array(1024)
/** @type {Record<string,import('../dist/tone-engine.js').MeterChannel>} */
const rackChannels = {melody:'melody', backing:'chord', guitar:'guitar', bass:'bass', drums:'drum',
  percussion:'percussion', chorus:'chorus', brass:'brass', strings:'strings'}
/** @param {string} part */
function rackOutput(part) {
  return partMeter(rackContext ??= audioContext(), rackChannels[part])
}

const panel = document.getElementById('idea-d')
if (!(panel instanceof HTMLElement)) throw new Error('案 D が見つかりません。')
panel.innerHTML = `
  <div class="catalog-row"><button type="button" data-play class="melody-deep-toggle">ループ再生</button>
    <div class="lab-preset-stepper">
    <label class="section-style-choice lab-preset-picker"><span>スタイル</span><select data-preset>
      <option value="">カスタム</option>
      <option value="indie">インディー · ギターの刻み</option>
      ${Object.entries(researchStyles).map(([id, style]) => `<option value="${id}">${style.title}</option>`).join('')}
      <option value="touhou">東方 · 疾走する短調</option>
      <option value="soul">ソウル · エレピと伸びるベース</option>
      <option value="edm">EDM · フェスティバル・ハウス</option>
    </select></label>
    <div class="style-stepper" role="group" aria-label="スタイルを切り替え">
      <button type="button" data-style-prev aria-label="前のスタイル">←</button>
      <button type="button" data-style-next aria-label="次のスタイル">→</button>
    </div>
    </div>
  </div>
  <details class="rack-progression">
    <summary><strong>コード進行</strong><span data-progression aria-label="コード進行とテンポ"></span></summary>
    <div class="lab-chord-editor" data-studio-chord-preview>
    <div data-progression-picker hidden>
      <label class="section-style-choice lab-groove-picker"><span>コード進行</span><select data-progression-choice></select></label>
    </div>
    <div id="chord-slots" class="lab-chord-slots" aria-label="コード進行を編集"></div>
    <div data-chord-midi></div>
    </div>
  </details>
  <ul class="lab-style-parts" aria-label="試聴パート">
    <li data-mix-part="melody"><strong>メロディ</strong><label class="oto-checkbox"><input type="checkbox" data-melody checked aria-label="メロディの再生"><span>再生</span></label><div data-voice></div><label class="section-style-choice lab-groove-picker"><span>奏法</span><select data-melody-technique aria-label="メロディの奏法">
      <option value="style">スタイルの奏法</option>
      <option value="short">短く切る</option>
      <option value="legato">なめらかにつなぐ</option>
    </select></label>
      ${effectControls('melody')}
      <details class="lab-feel-details" data-lead-tone data-synth-tone hidden>
        <summary>スーパーソー</summary>
        <div class="catalog-row" data-lead-tone-controls></div>
      </details>
      <details class="lab-feel-details" data-phrase-feel hidden>
        <summary>ノリ <span data-feel-summary></span></summary>
        <label class="section-style-choice lab-groove-picker"><span>発音タイミング</span><select data-melody-feel aria-label="メロディのノリ">
          <option value="straight">拍どおり</option>
          <option value="ahead">少し前に出る</option>
          <option value="behind">少し後ろに乗る</option>
        </select></label>
      </details>
      <div class="catalog-row lab-melody-player">
        <label class="section-style-choice lab-groove-picker"><span>弾く人</span><select data-melody-player>
          <option value="otto">Ottoのアドリブ</option>
          <option value="recorded">録音した音順</option>
          <option value="self">自分で弾く</option>
          <option value="phrase">固定フレーズ</option>
        </select></label>
        <div class="catalog-row lab-improv-settings" data-improv-settings>
          <label class="section-style-choice"><span>スケール</span><select data-improv-scale>
            ${Object.entries(improvScales).map(([id, {label}]) => `<option value="${id}">${label}</option>`).join('')}
          </select></label>
          <label class="section-style-choice"><span>音数</span><select data-improv-count>
            ${[3, 4, 5, 6, 7, 8].map(count => `<option value="${count}">${count}音 / 小節</option>`).join('')}
          </select></label>
        </div>
        <details class="lab-improv-motifs" data-improv-motifs>
          <summary>フレーズ指定 <span data-motif-count>0 / 2</span></summary>
          <div data-motif-tray></div>
          <p data-motif-selection role="status"></p>
          <button type="button" class="melody-deep-toggle" data-motif-clear disabled>選択を解除</button>
          <div data-motif-palette></div>
        </details>
        <details class="lab-melody-recorder"><summary>鍵盤・音順の録音</summary>
          <div class="catalog-row">
            <button type="button" class="melody-deep-toggle" data-melody-rec aria-label="メロディの音順を録音" aria-pressed="false">Rec</button>
            <button type="button" class="melody-deep-toggle" data-melody-undo disabled>音を1つ戻す</button>
            <button type="button" class="melody-deep-toggle" data-melody-clear disabled>音順を消す</button>
            <span data-melody-order role="status"></span>
          </div>
          <div class="lab-mini-keys" data-melody-pads role="group" aria-label="メロディのミニ鍵盤"></div>
          <div class="catalog-row lab-phrase-adjustments">
            <label class="section-style-choice"><span>Ottoの演奏スタイル</span><select data-phrase-style>
              ${Object.entries(phraseStyles).map(([id, {label}]) => `<option value="${id}">${label}</option>`).join('')}
            </select></label>
            <button type="button" class="melody-deep-toggle" data-phrase-arrange aria-pressed="false" disabled>Ottoにアレンジ</button>
          </div>
          <div class="lab-arrange-preview" data-arrange-preview hidden aria-live="polite">
            <strong>Ottoのアレンジ</strong>
            <p data-arrange-state></p>
            <div><span>元のフレーズ</span> <output data-arrange-original></output></div>
            <div><span>Ottoのアレンジ</span> <output data-arrange-result></output></div>
            <p data-arrange-played></p>
          </div>
        </details>
      </div>
    </li>
    <li data-mix-part="backing"><strong>鍵盤</strong><label class="oto-checkbox"><input type="checkbox" data-backing checked aria-label="鍵盤の再生"><span>再生</span></label><div data-piano></div><label class="section-style-choice lab-groove-picker"><span>奏法</span><select data-technique aria-label="鍵盤の奏法">
      <option value="style">スタイルの奏法</option>
      <option value="hold">コードを伸ばす</option>
      <option value="chop">短く刻む</option>
      <option value="arpeggio">アルペジオ</option>
      <option value="offbeat">裏拍のスタブ</option>
      <option value="lounge-comp">ラウンジの合いの手</option>
    </select></label>
      <details class="lab-feel-details">
        <summary>ノリ <span data-feel-summary></span></summary>
        <label class="section-style-choice lab-groove-picker"><span>タイミングと強弱</span><select data-backing-feel aria-label="鍵盤のノリ"><option value="follow">ドラムに合わせる</option>${feelOptions}</select></label>
      </details>
      ${effectControls('backing')}
    </li>
    <li data-mix-part="guitar"><strong>ギター</strong><label class="oto-checkbox"><input type="checkbox" data-guitar aria-label="ギターの再生"><span>再生</span></label><div data-guitar-voice></div><label class="section-style-choice lab-groove-picker"><span>奏法</span><select data-guitar-technique aria-label="ギターの奏法">
      <option value="style">スタイルの奏法</option>
      <option value="strum">ストローク</option>
      <option value="arpeggio">アルペジオ</option>
      <option value="offbeat">裏拍のカッティング</option>
    </select></label>
      <details class="lab-feel-details">
        <summary>ノリ <span data-feel-summary></span></summary>
        <label class="section-style-choice lab-groove-picker"><span>タイミングと強弱</span><select data-guitar-feel aria-label="ギターのノリ"><option value="follow">ドラムに合わせる</option>${feelOptions}</select></label>
      </details>
      ${effectControls('guitar')}
    </li>
    <li data-mix-part="bass"><strong>ベース</strong><label class="oto-checkbox"><input type="checkbox" data-bass aria-label="ベースの再生"><span>再生</span></label><div data-bass-voice></div><label class="section-style-choice lab-groove-picker"><span>奏法</span><select data-bass-technique aria-label="ベースの奏法">
      <option value="style">スタイルの奏法</option>
      <option value="chop">短く刻む</option>
      <option value="hold">長く伸ばす</option>
      <option value="connect">次のコードにつなぐ</option>
    </select></label>
      <details class="lab-feel-details" data-bass-tone data-synth-tone hidden>
        <summary>シンセベース</summary>
        <div class="catalog-row" data-bass-tone-controls></div>
      </details>
      <details class="lab-feel-details">
        <summary>ノリ <span data-feel-summary></span></summary>
        <label class="section-style-choice lab-groove-picker"><span>タイミングと強弱</span><select data-bass-feel aria-label="ベースのノリ"><option value="follow">ドラムに合わせる</option>${feelOptions}</select></label>
      </details></li>
    <li data-mix-part="drums"><strong>ドラム</strong><label class="oto-checkbox"><input type="checkbox" data-drums checked aria-label="ドラムの再生"><span>再生</span></label><div data-kit></div><label class="section-style-choice lab-groove-picker"><span>奏法</span><select data-drum-technique aria-label="ドラムの奏法">
      <option value="style">スタイルの奏法</option>
      <option value="eight">8ビート</option>
      <option value="half">ハーフタイム</option>
      <option value="fill">8ビート · 4小節目にフィル</option>
    </select></label>
      <details class="lab-feel-details">
        <summary>ノリ <span data-feel-summary></span></summary>
        <label class="section-style-choice lab-groove-picker"><span>タイミングと強弱</span><select data-drum-feel aria-label="ドラムのノリ">${feelOptions}</select></label>
      </details></li>
    <li data-mix-part="percussion"><strong>パーカッション</strong><label class="oto-checkbox"><input type="checkbox" data-percussion aria-label="パーカッションの再生"><span>再生</span></label><label class="section-style-choice lab-groove-picker"><span>奏法</span><select data-percussion-technique aria-label="パーカッションの奏法">
      <option value="style">スタイルの奏法</option>
      <option value="shaker">シェーカー · 裏拍と16分</option>
      <option value="conga">コンガ · 合いの手</option>
      <option value="wind-chime">ウインドチャイム · 4小節ごとの頭</option>
    </select></label></li>
    ${sectionParts.map(({id, label, techniques}) => `
      <li data-section="${id}" data-mix-part="${id}">
        <strong>${label}</strong>
        <label class="oto-checkbox"><input type="checkbox" aria-label="${label}の再生"><span>再生</span></label>
        <div data-section-voice="${id}"></div>
        <label class="section-style-choice lab-groove-picker"><span>奏法</span><select data-section-technique aria-label="${label}の奏法">
          ${techniques.map((name, index) => `<option value="${index}">${name}</option>`).join('')}
        </select></label>
        ${id === 'chorus' ? '' : `<details class="lab-feel-details">
          <summary>${id === 'strings' ? 'ボイシング' : 'ノリ'} <span data-feel-summary></span></summary>
          ${id === 'strings'
            ? '<label class="section-style-choice lab-groove-picker"><span>音の広がり</span><select data-section-detail aria-label="ストリングスのボイシング"><option value="closed">クローズ</option><option value="open">オープン</option></select></label>'
            : `<label class="section-style-choice lab-groove-picker"><span>タイミングと強弱</span><select data-section-detail aria-label="${label}のノリ"><option value="follow">ドラムに合わせる</option>${feelOptions}</select></label>`}
        </details>`}
      </li>`).join('')}
  </ul>
  <p role="status"></p>
  <small><a href="./samples/backing-guitar/ATTRIBUTION.md">ギターとグルーブの出典</a></small>
  <small><a href="./samples/vsco/ATTRIBUTION.md">VSCO 2の出典とライセンス</a></small>
  <small><a href="./samples/house-core/ATTRIBUTION.md">house-coreの出典とライセンス</a></small>
  <small><a href="./samples/live-drums/ATTRIBUTION.md">生ドラムの出典とライセンス</a></small>
  <small><a href="./samples/akwf/ATTRIBUTION.md">Adventure Kid Waveformsの出典とライセンス</a></small>
  <small><a href="./samples/akwf-bass/ATTRIBUTION.md">AKWF Sub Bassの出典とライセンス</a></small>
  <small>Yamaha C5 サンプル · <a href="./samples/salamander/ATTRIBUTION.md">Salamander Grand Piano / Alexander Holm</a> · <a href="https://creativecommons.org/licenses/by/3.0/">CC BY 3.0</a></small>
`

const partList = panel.querySelector('.lab-style-parts')
if (!(partList instanceof HTMLElement)) throw new Error('試聴パートが見つかりません。')

/** @type {Map<string, HTMLInputElement>} */
const mixer = new Map()
/** @type {string|null} */
let soloPart = null
/** @type {Set<string>} */
const mutedParts = new Set()

/** @param {string} part */
function mixLevel(part) {
  if (mutedParts.has(part) || (soloPart && soloPart !== part)) return 0
  return (mixer.get(part)?.valueAsNumber ?? 100) / 100
}

const orderStatus = document.createElement('span')
orderStatus.className = 'lab-order-status'
orderStatus.setAttribute('role', 'status')
partList.after(orderStatus)

/** @type {HTMLLIElement | null} */
let draggedPart = null
/** @type {HTMLLIElement | null} */
let dropTarget = null

function clearPartDrop() {
  dropTarget?.removeAttribute('data-part-drop')
  dropTarget = null
}

/** @param {HTMLLIElement} row */
function announcePartPosition(row) {
  const position = Array.from(partList?.children ?? []).indexOf(row) + 1
  orderStatus.textContent = `${row.querySelector('strong')?.textContent}を${position}番目に移動しました。`
}

for (const row of Array.from(partList.children)) {
  if (!(row instanceof HTMLLIElement)) continue
  const heading = row.querySelector('strong')
  if (!heading) continue
  const part = row.dataset.mixPart
  if (part) {
    const label = document.createElement('label')
    label.className = 'lab-part-volume'
    label.innerHTML = '<span>音量</span><input type="range" min="0" max="125" value="100"><output>100%</output>'
    const slider = label.querySelector('input')
    const value = label.querySelector('output')
    if (slider && value) {
      mixer.set(part, slider)
      slider.setAttribute('aria-label', `${heading.textContent}の音量`)
      slider.setAttribute('aria-valuetext', value.value)
      slider.addEventListener('input', () => {
        value.value = `${slider.value}%`
        slider.setAttribute('aria-valuetext', value.value)
        updateMix(part)
      })
      row.insertBefore(label, row.querySelector('details'))
    }
  }
  heading.classList.add('lab-part-handle')
  heading.draggable = true
  heading.tabIndex = 0
  heading.title = 'ドラッグまたは上下キーで並べ替え'
  heading.setAttribute('aria-label', `${heading.textContent}の表示位置を並べ替え（上下キー）`)
  heading.addEventListener('keydown', event => {
    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return
    event.preventDefault()
    const up = event.key === 'ArrowUp'
    const neighbor = up ? row.previousElementSibling : row.nextElementSibling
    if (!neighbor) return
    if (up) neighbor.before(row)
    else neighbor.after(row)
    heading.focus()
    announcePartPosition(row)
  })
  heading.addEventListener('dragstart', event => {
    if (!event.dataTransfer) return
    draggedPart = row
    event.dataTransfer.effectAllowed = 'move'
    event.dataTransfer.setData('text/plain', heading.textContent ?? '')
    event.dataTransfer.setDragImage(row, 16, 16)
  })
  heading.addEventListener('dragend', () => {
    draggedPart = null
    clearPartDrop()
  })
  row.addEventListener('dragover', event => {
    clearPartDrop()
    if (!draggedPart || draggedPart === row || !event.dataTransfer) return
    event.preventDefault()
    event.dataTransfer.dropEffect = 'move'
    const bounds = row.getBoundingClientRect()
    row.dataset.partDrop = event.clientY < bounds.top + bounds.height / 2 ? 'before' : 'after'
    dropTarget = row
  })
  row.addEventListener('dragleave', event => {
    if (dropTarget === row && !(event.relatedTarget instanceof Node && row.contains(event.relatedTarget))) clearPartDrop()
  })
  row.addEventListener('drop', event => {
    if (!draggedPart || dropTarget !== row) return
    event.preventDefault()
    if (row.dataset.partDrop === 'before') row.before(draggedPart)
    else row.after(draggedPart)
    announcePartPosition(draggedPart)
    clearPartDrop()
    draggedPart = null
  })
}

const play = /** @type {HTMLButtonElement} */ (panel.querySelector('[data-play]'))
const melodyEnabled = /** @type {HTMLInputElement} */ (panel.querySelector('[data-melody]'))
const melodyFeel = /** @type {HTMLSelectElement} */ (panel.querySelector('[data-melody-feel]'))
const melodyTechnique = /** @type {HTMLSelectElement} */ (panel.querySelector('[data-melody-technique]'))
const backingEnabled = /** @type {HTMLInputElement} */ (panel.querySelector('[data-backing]'))
const preset = /** @type {HTMLSelectElement} */ (panel.querySelector('[data-preset]'))
const drumTechnique = /** @type {HTMLSelectElement} */ (panel.querySelector('[data-drum-technique]'))
const drumFeel = /** @type {HTMLSelectElement} */ (panel.querySelector('[data-drum-feel]'))
const backingFeel = /** @type {HTMLSelectElement} */ (panel.querySelector('[data-backing-feel]'))
backingFeel.value = 'straight'
const technique = /** @type {HTMLSelectElement} */ (panel.querySelector('[data-technique]'))
const bassFeel = /** @type {HTMLSelectElement} */ (panel.querySelector('[data-bass-feel]'))
const bassTechnique = /** @type {HTMLSelectElement} */ (panel.querySelector('[data-bass-technique]'))
const bassEnabled = /** @type {HTMLInputElement} */ (panel.querySelector('[data-bass]'))
const guitarEnabled = /** @type {HTMLInputElement} */ (panel.querySelector('[data-guitar]'))
const guitarTechnique = /** @type {HTMLSelectElement} */ (panel.querySelector('[data-guitar-technique]'))
const guitarFeel = /** @type {HTMLSelectElement} */ (panel.querySelector('[data-guitar-feel]'))
const percussionEnabled = /** @type {HTMLInputElement} */ (panel.querySelector('[data-percussion]'))
const percussionTechnique = /** @type {HTMLSelectElement} */ (panel.querySelector('[data-percussion-technique]'))
percussionTechnique.value = 'shaker'
const drumsEnabled = /** @type {HTMLInputElement} */ (panel.querySelector('[data-drums]'))
const status = /** @type {HTMLElement} */ (panel.querySelector('[role=status]'))

for (const feel of [melodyFeel, backingFeel, guitarFeel, bassFeel, drumFeel, ...Array.from(panel.querySelectorAll('select[data-section-detail]'))]) {
  if (!(feel instanceof HTMLSelectElement)) continue
  const summary = feel.closest('details')?.querySelector('[data-feel-summary]')
  if (!summary) continue
  const showFeel = () => { summary.textContent = feel.selectedOptions[0]?.label ?? '' }
  feel.addEventListener('change', showFeel)
  showFeel()
}

/** @param {string} selector @param {string} part @param {readonly {id:string,label:string}[]} choices @param {string} initial */
function voicePicker(selector, part, choices, initial) {
  const source = document.createElement('select')
  for (const {id, label} of choices) source.add(new Option(label, id))
  source.value = initial
  const host = panel?.querySelector(selector)
  host?.classList.add('lab-voice-picker')
  host?.append(mountMelodyVoiceChoice(source, part).element)
  return source
}

/** @typedef {{id:string, enabled:HTMLInputElement, technique:HTMLSelectElement,
 * detail:HTMLSelectElement | null, voice:HTMLSelectElement, instrument:Instrument,
 * status:HTMLSpanElement, players:Map<string, ReturnType<typeof createSalamanderPreview>>}} Section */

/** @type {Section[]} */
const sections = sectionParts.map(({id, label, voices}) => {
  const row = panel.querySelector(`[data-section="${id}"]`)
  const enabled = row?.querySelector('input')
  const technique = row?.querySelector('select[data-section-technique]')
  const detail = row?.querySelector('select[data-section-detail]')
  if (!enabled || !(technique instanceof HTMLSelectElement) || (id !== 'chorus' && !(detail instanceof HTMLSelectElement))) {
    throw new Error(`${label}の設定が見つかりません。`)
  }
  const isChorus = id === 'chorus'
  const choices = (isChorus ? melodyTimbres : timbres).filter(timbre => voices.includes(timbre.id)).map(({id, label}) => ({id, label}))
  if (!isChorus) choices.push({id:'vsco', label:id === 'brass' ? 'VSCO 2 トランペット' : 'VSCO 2 ヴァイオリン・セクション'})
  const voice = voicePicker(`[data-section-voice="${id}"]`, label, choices, voices[0])
  const instrument = new Instrument(rackChannels[id])
  instrument.polyphonic = isChorus
  const status = document.createElement('span')
  status.setAttribute('role', 'status')
  row?.append(status)
  return {id, enabled, technique, detail:detail instanceof HTMLSelectElement ? detail : null, voice, instrument, status,
    players: new Map(/** @type {[string, ReturnType<typeof createSalamanderPreview>][]} */ ([]))}
})
const chorus = /** @type {Section} */ (sections.find(section => section.id === 'chorus'))
for (const section of sections) {
  section.instrument.setVolume(section === chorus ? chorusVolume : .52)
  section.enabled.addEventListener('change', () => {
    if (!section.enabled.checked) silenceSection(section)
    void loadSection(section)
  })
  section.voice.addEventListener('change', () => { void loadSection(section) })
}

for (const [source, part] of /** @type {[HTMLSelectElement, string][]} */ ([
  [melodyTechnique, 'メロディ'], [technique, 'バッキング'], [bassTechnique, 'ベース'], [drumTechnique, 'ドラム'],
  ...sections.map(({technique, id}) => [technique, sectionParts.find(part => part.id === id)?.label ?? id]),
])) {
  const {element} = mountMelodyVoiceChoice(source, part, '奏法')
  element.classList.add('lab-groove-picker', 'lab-technique-picker')
  source.closest('label')?.replaceWith(element)
}

const yamahaC5 = {id:'salamander', label:'Yamaha C5（Salamander）'}
const voice = voicePicker('[data-voice]', 'メロディ', [
  ...melodyTimbres, yamahaC5, ...timbres.filter(timbre => timbre.id !== 'piano'),
], 'lead-round')
const kit = voicePicker('[data-kit]', 'ドラム', [
  {id:'acoustic', label:'アコースティック'},
  {id:'electronic', label:'エレクトロニック'},
  {id:'chip', label:'チップ'},
  {id:sketchDrumTimbre, label:'スケッチ'},
  ...sampledKits,
], 'acoustic')
const piano = voicePicker('[data-piano]', '鍵盤', [
  yamahaC5,
  ...timbres.filter(({id}) => ['electric', 'felt', 'pulse-stack'].includes(id)),
  {id:'akwf', label:'AKWF デチューン・ソー'},
], yamahaC5.id)
const guitarVoice = voicePicker('[data-guitar-voice]', 'ギター', guitarVoices, 'acoustic-guitar')
/** @type {ReturnType<typeof createBackingEffects> | undefined} */
let effects
/** @type {ReturnType<typeof createBackingEffects> | undefined} */
let melodyEffects
/** @type {ReturnType<typeof createBackingEffects> | undefined} */
let guitarEffects
const backing = new Instrument()
backing.polyphonic = true

/** @param {'melody'|'backing'|'guitar'} part */
function updateEffects(part = 'backing') {
  const bus = part === 'melody' ? melodyEffects : part === 'guitar' ? guitarEffects : effects
  const group = panel.querySelector(`[data-part-effects="${part}"]`)
  /** @param {string} id */
  const checkbox = id => !!group?.querySelector(`[data-effect="${id}"]:checked`)
  /** @param {string} id */
  function amount(id) {
    const slider = group?.querySelector(`[data-effect-mix="${id}"]`)
    if (!(slider instanceof HTMLInputElement)) return
    slider.disabled = !checkbox(id)
    return slider.valueAsNumber / 100
  }
  const delayMix = amount('delay')
  const reverbMix = amount('reverb')
  bus?.set({comp:checkbox('comp'),drive:checkbox('drive'),delay:checkbox('delay'),reverb:checkbox('reverb'),delayMix,reverbMix})
}

for (const part of /** @type {const} */ (['melody', 'backing', 'guitar'])) {
  const group = panel.querySelector(`[data-part-effects="${part}"]`)
  if (!group) continue
  for (const [id, name, initial] of /** @type {const} */ ([['delay','Delay',27],['reverb','Reverb',25]])) {
    const label = document.createElement('label')
    label.className = 'tone-envelope-control'
    const slider = document.createElement('input')
    Object.assign(slider,{type:'range',min:0,max:60,step:1,value:initial,disabled:true})
    slider.dataset.effectMix = id
    slider.setAttribute('aria-label', `${part === 'melody' ? 'メロディ' : part === 'guitar' ? 'ギター' : '鍵盤'}の${name}量`)
    label.append(`${name}量`,slider)
    group.append(label)
    slider.addEventListener('input', () => updateEffects(part))
  }
  group.addEventListener('change', () => updateEffects(part))
}
/** @type {Map<string, ReturnType<typeof createSalamanderPreview>>} */
const backingSamples = new Map()
/** @type {Map<string, ReturnType<typeof sampledBacking>>} */
const guitarSamples = new Map()
/** @param {string} id */
function isSampledBacking(id) {
  return id === 'salamander' || id === 'akwf'
}
const chords = [[60, 64, 67], [57, 60, 64]]
/** @type {ReturnType<typeof createSalamanderPreview> | undefined} */
let melodyPiano
function prepareMelodyPiano() {
  if (!melodyPiano) {
    melodyPiano = createSalamanderPreview(audioContext(), undefined, .29, melodyEffects?.input)
    melodyPiano.setLevel(mixLevel('melody'))
  }
  return melodyPiano.ready()
}
voice.addEventListener('change', () => {
  if (voice.value === yamahaC5.id && playing && melodyEnabled.checked) void prepareMelodyPiano().catch(showMelodyPianoError)
})
/** @param {unknown} error */
function showMelodyPianoError(error) {
  if (playing && voice.value === yamahaC5.id) status.textContent = error instanceof Error ? error.message : 'Yamaha C5を読み込めませんでした。'
}
const melody = new Instrument()
const melodyPlayer = /** @type {HTMLSelectElement} */ (panel.querySelector('select[data-melody-player]'))
const melodyPads = panel.querySelector('[data-melody-pads]')
if (!(melodyPlayer instanceof HTMLSelectElement) || !(melodyPads instanceof HTMLElement)) {
  throw new Error('メロディの演奏欄が見つかりません。')
}
const improvSettings = /** @type {HTMLElement} */ (panel.querySelector('[data-improv-settings]'))
const phraseFeel = /** @type {HTMLElement} */ (panel.querySelector('[data-phrase-feel]'))
const improvScale = /** @type {HTMLSelectElement} */ (panel.querySelector('[data-improv-scale]'))
const improvCount = /** @type {HTMLSelectElement} */ (panel.querySelector('[data-improv-count]'))
let improvTiming = improvDefaults.custom.timing

const motifPalette = /** @type {HTMLElement} */ (panel.querySelector('[data-motif-palette]'))
const motifCount = /** @type {HTMLElement} */ (panel.querySelector('[data-motif-count]'))
const motifSelection = /** @type {HTMLElement} */ (panel.querySelector('[data-motif-selection]'))
const tiePending = ref(false)
const motifClear = /** @type {HTMLButtonElement} */ (panel.querySelector('[data-motif-clear]'))
const motifs = ref(/** @type {{durations:number[], label:string, tieBefore:boolean}[]} */ ([]))

let sampleMotifsEdited = false
function showMotifs() {
  const selected = motifs.value
  motifCount.textContent = `${selected.length} / 2`
  motifClear.disabled = !selected.length
  motifSelection.textContent = tiePending.value ? 'タイでつなぐ次の音価を選択' : ''
  improvCount.disabled = !!selected.length
  showArrangementPreview()
}

/** @param {number[]} durations @param {string} label */
function motifName(durations, label) {
  return label || durations.map(duration => `${Math.abs(duration)}拍${duration < 0 ? '休符' : '音'}`).join('・')
}
function afterMotifEdit() {
  sampleMotifsEdited = true
  if (motifs.value.length && melodyPlayer.value === 'self') {
    melodyPlayer.value = recordedNotes.length ? 'recorded' : 'otto'
    showMelodyMode()
  } else if (motifs.value.length && melodyPlayer.value === 'phrase' && arrangement !== 'touhou' && !isResearchStyle(arrangement)) {
    melodyPlayer.value = 'otto'
    showMelodyMode()
  }
  showMotifs()
}

function canTieMotifs() {
  const [first, second] = motifs.value
  return !!first && first.durations[first.durations.length - 1] > 0 && (!second || second.durations[0] > 0)
}
const motifTray = mountMotifTray(/** @type {HTMLElement} */ (panel.querySelector('[data-motif-tray]')), {
  items:() => motifs.value,
  replace:placeMotif,
  tied:() => tiePending.value || !!motifs.value[1]?.tieBefore,
  canTie:canTieMotifs,
  toggleTie:() => {
    if (!canTieMotifs()) return
    if (motifs.value.length === 1) { tiePending.value = !tiePending.value; showMotifs(); return }
    motifs.value[1].tieBefore = !motifs.value[1].tieBefore
    afterMotifEdit()
  },
  swap:() => {
    if (motifs.value.length !== 2) return
    const tied = motifs.value[1].tieBefore
    motifs.value = motifs.value.slice().reverse().map(item => ({...item, tieBefore:false}))
    motifs.value[1].tieBefore = tied && canTieMotifs()
    afterMotifEdit()
  },
  remove:index => {
    motifTray.clearPick()
    motifs.value = motifs.value.filter((_, i) => i !== index).map(item => ({...item, tieBefore:false}))
    tiePending.value = false
    afterMotifEdit()
  },
})
/** @param {number} index @param {{durations:number[], label:string}} motif */
function placeMotif(index, motif) {
  const next = [...motifs.value]
  const tied = tiePending.value || !!next[1]?.tieBefore
  next[Math.min(index, next.length)] = {...motif, tieBefore:false}
  motifs.value = next
  if (next.length === 2) motifs.value[1].tieBefore = tied && canTieMotifs()
  tiePending.value = next.length === 1 && tied && canTieMotifs()
  afterMotifEdit()
}

mountRhythmPalette(motifPalette, (durations, label) => {
  const motif = {durations, label:motifName(durations, label)}
  if (motifs.value.length === 2) motifTray.pick(motif)
  else placeMotif(motifs.value.length, motif)
}, {
  name:'idea-d-rhythm-scale',
  selected:durations => motifs.value.some(motif => motif.durations.join(',') === durations.join(',')),
  dragAttributes:(durations, label) => motifTray.dragAttributes(durations, motifName(durations, label)),
})
motifClear.addEventListener('click', () => {
  motifTray.clearPick()
  motifs.value = []
  tiePending.value = false
  afterMotifEdit()
})

/** @param {keyof typeof improvDefaults | keyof typeof researchStyles} style */
function setImprovDefaults(style) {
  const {scale, count, timing} = isResearchStyle(style) ? researchStyles[style].improv : improvDefaults[style]
  improvScale.value = scale
  improvCount.value = String(count)
  improvTiming = timing
}
setImprovDefaults('custom')

const manualMelody = new Instrument()
function prepareMelodyEffects() {
  if (!melodyEffects) {
    melodyEffects = createBackingEffects(audioContext(), rackOutput('melody'))
    melody.output = melodyEffects.input
    manualMelody.output = melodyEffects.input
    updateEffects('melody')
  }
  melodyEffects.tempo(arrangement ? 60 / progresses[arrangement].bpm : quarter)
  return melodyEffects
}
const record = /** @type {HTMLButtonElement} */ (panel.querySelector('[data-melody-rec]'))
const undoNote = /** @type {HTMLButtonElement} */ (panel.querySelector('[data-melody-undo]'))
const arrangePhrase = /** @type {HTMLButtonElement} */ (panel.querySelector('[data-phrase-arrange]'))
const phraseStyle = /** @type {HTMLSelectElement} */ (panel.querySelector('[data-phrase-style]'))
let arrangeRecorded = false
phraseStyle.addEventListener('change', () => showArrangementPreview())
arrangePhrase.addEventListener('click', () => {
  arrangeRecorded = !arrangeRecorded
  if (melodyPlayer.value !== 'recorded' && melodyPlayer.value !== 'otto') {
    melodyPlayer.value = recordedNotes.length ? 'recorded' : 'otto'
    showMelodyMode()
  } else {
    showRecordedNotes()
  }
})
const clearNotes = /** @type {HTMLButtonElement} */ (panel.querySelector('[data-melody-clear]'))
const order = /** @type {HTMLElement} */ (panel.querySelector('[data-melody-order]'))
/** @type {number[]} */
let recordedNotes = []
/** @type {number[] | null} */
let draftNotes = null
let recordedCursor = 0
const arrangePreview = /** @type {HTMLElement} */ (panel.querySelector('[data-arrange-preview]'))
const arrangeState = /** @type {HTMLElement} */ (panel.querySelector('[data-arrange-state]'))
const arrangeOriginal = /** @type {HTMLOutputElement} */ (panel.querySelector('[data-arrange-original]'))
const arrangeResult = /** @type {HTMLOutputElement} */ (panel.querySelector('[data-arrange-result]'))
const arrangePlayed = /** @type {HTMLElement} */ (panel.querySelector('[data-arrange-played]'))

function recordedRhythm() {
  const settings = {
    count:Number(improvCount.value),
    timing:improvTiming,
  }
  const patterns = motifs.value.map(motif => motif.durations)
  const ties = motifs.value.flatMap((motif, index) => motif.tieBefore ? [index] : [])
  return improvRhythm(settings, () => .5, patterns, 0, ties)
}

function showArrangementPreview() {
  const active = arrangeRecorded && ['otto', 'recorded'].includes(melodyPlayer.value)
  arrangePhrase.disabled = draftNotes !== null || (!recordedNotes.length && !motifs.value.length)
  arrangePhrase.setAttribute('aria-pressed', String(active))
  arrangePreview.hidden = arrangePhrase.disabled
  if (arrangePreview.hidden) return
  const style = phraseStyles[/** @type {keyof typeof phraseStyles} */ (phraseStyle.value)]
  arrangeState.textContent = active ? 'ON · 2〜4小節目にアレンジを加えます。' : 'OFF · 入力したフレーズで再生します。'
  arrangeOriginal.value = '1小節目の音順とリズムを聴かせる'
  arrangeResult.value = style.description
  arrangePlayed.textContent = ''
}

/** @type {Map<number, HTMLElement>} */
const keyOrders = new Map()

/** @param {number} index */
function ordinal(index) {
  return index < 20 ? String.fromCodePoint(0x2460 + index) : `${index + 1}.`
}

function showRecordedNotes() {
  const notes = draftNotes ?? recordedNotes
  record.setAttribute('aria-pressed', String(draftNotes !== null))
  record.textContent = draftNotes === null ? 'Rec' : '録音を確定'
  record.setAttribute('aria-label', draftNotes === null ? 'メロディの音順を録音' : 'メロディの録音を確定')
  clearNotes.disabled = !notes.length && !recordedNotes.length
  undoNote.disabled = !notes.length
  showArrangementPreview()
  order.textContent = notes.length
    ? notes.map((midi, index) => `${ordinal(index)} ${midiKey(midi).label}`).join('  ')
    : draftNotes ? '鍵盤を押して音順を入力' : '鍵盤を押して音順を入力'
  for (const [midi, marker] of keyOrders) {
    marker.textContent = notes.flatMap((note, index) => note === midi ? [ordinal(index)] : []).join(' ')
  }
}

function showMelodyMode() {
  melody.silence()
  manualMelody.silence()
  melodyPiano?.silence()
  recordedCursor = 0
  const mode = melodyPlayer.value
  improvSettings.hidden = mode !== 'otto' && mode !== 'recorded'
  improvScale.closest('label')?.toggleAttribute('hidden', mode === 'recorded')
  phraseFeel.hidden = mode !== 'phrase'
  showRecordedNotes()
}

function finishMelodyRecording() {
  if (draftNotes === null) return
  const notes = draftNotes
  draftNotes = null
  if (!notes.length) {
    showRecordedNotes()
    return
  }
  recordedNotes = notes
  arrangeRecorded = false
  melodyPlayer.value = 'recorded'
  melodyEnabled.checked = true
  showMelodyMode()
  if (playing && voice.value === yamahaC5.id) void prepareMelodyPiano().catch(showMelodyPianoError)
}

record.addEventListener('click', () => {
  if (draftNotes !== null) {
    finishMelodyRecording()
    return
  }
  draftNotes = []
  melody.silence()
  melodyPiano?.silence()
  showRecordedNotes()
})
undoNote.addEventListener('click', () => {
  const notes = draftNotes ?? recordedNotes
  notes.pop()
  if (!draftNotes) {
    recordedCursor = 0
    if (!notes.length) {
      arrangeRecorded = false
      melodyPlayer.value = 'otto'
      showMelodyMode()
    }
  }
  showRecordedNotes()
})
clearNotes.addEventListener('click', () => {
  recordedNotes = []
  arrangeRecorded = false
  if (draftNotes) draftNotes = []
  recordedCursor = 0
  showRecordedNotes()
})
melodyPlayer.addEventListener('change', () => {
  if (melodyPlayer.value === 'recorded' && draftNotes?.length) finishMelodyRecording()
  else showMelodyMode()
})

let whiteKey = 0
for (let midi = 60; midi <= 72; midi++) {
  const key = midiKey(midi)
  const button = document.createElement('button')
  button.type = 'button'
  button.className = key.black ? 'lab-mini-black' : 'lab-mini-white'
  if (key.black) button.style.setProperty('--key-edge', `${whiteKey * 12.5}%`)
  else whiteKey++
  button.setAttribute('aria-label', key.label)
  const marker = document.createElement('span')
  marker.className = 'lab-mini-order'
  marker.setAttribute('aria-hidden', 'true')
  const name = document.createElement('span')
  name.textContent = key.label
  button.append(marker, name)
  keyOrders.set(midi, marker)
  button.addEventListener('click', async () => {
    if (draftNotes) {
      draftNotes.push(midi)
      showRecordedNotes()
    } else if (melodyPlayer.value === 'otto' || melodyPlayer.value === 'recorded') {
      recordedNotes.push(midi)
      melodyEnabled.checked = true
      if (melodyPlayer.value === 'otto') {
        melodyPlayer.value = 'recorded'
        showMelodyMode()
        if (playing && voice.value === yamahaC5.id) void prepareMelodyPiano().catch(showMelodyPianoError)
      } else {
        showRecordedNotes()
      }
    }
    try {
      prepareMelodyEffects().active(true)
      await manualMelody.ready()
      if (panel.hidden) return
      const length = melodyTechnique.value === 'short' ? .12 : melodyTechnique.value === 'legato' ? .5 : .28
      if (voice.value === yamahaC5.id) {
        await prepareMelodyPiano()
        if (!panel.hidden && voice.value === yamahaC5.id) {
          melodyPiano?.playAt([midi], audioContext().currentTime + .01, length)
        }
      } else {
        manualMelody.setTimbre(voice.value)
        manualMelody.playAt([midi], audioContext().currentTime + .01, length)
      }
    } catch {
      status.textContent = '音を再生できませんでした。'
    }
  })
  melodyPads.append(button)
}
const drums = new DrumSynth(new Instrument())
const percussion = new DrumSynth(new Instrument(), 'percussion')
percussion.timbre = 'electronic'
const bass = new BassSynth(drums.instrument)
const bassVoice = voicePicker('[data-bass-voice]', 'ベース', [
  {id:'electric', label:'Otto エレキベース'},
  {id:'synth', label:'Otto シンセベース'},
  {id:'big-little', label:'Karoryfer Big Little Bass'},
  {id:'akwf-sub', label:'AKWF Sub Bass（シンセベース）'},
], 'electric')
const bassTonePanel = /** @type {HTMLDetailsElement} */ (panel.querySelector('[data-bass-tone]'))
const bassToneControls = bassTonePanel.querySelector('[data-bass-tone-controls]')
const bassFilter = bass.toneSettings
const bassToneFields = [
  ...ampFields(key => bassFilter.amp[key], (key,value) => { bassFilter.amp[key] = value }),
  {label:'サブベース（−1オクターブ）', min:0, max:75, step:1, unit:'%', get:()=>Math.round(bass.subLevel*100), set:value=>{bass.subLevel=value/100}},
  {label:'カットオフ', min:60, max:2200, step:10, unit:' Hz', get:()=>bassFilter.cutoff, set:(/** @type {number} */ value)=>{bassFilter.cutoff=value}},
  {label:'レゾナンス', min:0.5, max:10, step:.1, unit:'', get:()=>bassFilter.resonance, set:(/** @type {number} */ value)=>{bassFilter.resonance=value}},
  {label:'フィルターの開き幅', min:0, max:4, step:.1, unit:' oct', get:()=>bassFilter.filter.amount, set:(/** @type {number} */ value)=>{bassFilter.filter.amount=value}},
  {label:'LFO速度', min:.1, max:12, step:.1, unit:' Hz', get:()=>bass.lfo.rate, set:(/** @type {number} */ value)=>{bass.lfo.rate=value}},
  {label:'カットオフの揺れ', min:0, max:100, step:1, unit:'%', get:()=>bass.lfo.depth, set:(/** @type {number} */ value)=>{bass.lfo.depth=value}},
  {label:'レゾナンスの揺れ', min:0, max:8, step:.1, unit:'', get:()=>bass.lfo.resonanceDepth, set:(/** @type {number} */ value)=>{bass.lfo.resonanceDepth=value}},
].map(field => mountToneRange(bassToneControls, field, () => bass.applyToneSettings()))

const partTonePanels = [
  mountInstrumentTone(panel, 'melody', voice, [melody, manualMelody], id => id !== yamahaC5.id),
  mountInstrumentTone(panel, 'backing', piano, [backing], id => !isSampledBacking(id)),
  ...sections.map(section => mountInstrumentTone(panel,section.id,section.voice,[section.instrument],id => id !== 'vsco')),
]
const leadTonePanel = /** @type {HTMLDetailsElement} */ (panel.querySelector('[data-lead-tone]'))
const renderLeadSpread = mountToneRange(leadTonePanel.querySelector('[data-lead-tone-controls]'), {
  label:'デチューン幅', min:0, max:50, step:1, unit:' cent',
  get:()=>melody.supersawSpread,
  set:value=>{melody.supersawSpread=value; manualMelody.supersawSpread=value},
}, () => { melody.applyOscSettings(); manualMelody.applyOscSettings() })
renderLeadSpread()
voice.addEventListener('change', () => {
  leadTonePanel.hidden = voice.value !== 'lead-supersaw' && voice.value !== 'supersaw'
})
setLabBassTone(bass, '')
bassToneFields.forEach(render => render())
/** @type {Map<string, ReturnType<typeof createSalamanderPreview>>} */
const bassSamples = new Map()
const bassStatus = document.createElement('span')
bassStatus.setAttribute('role', 'status')
panel.querySelector('[data-bass-voice]')?.after(bassStatus)
const bassPhrase = [[0,36], [2,36], [3,43], [4,45], [6,45], [7,40]]
/** @type {Map<string, Promise<Map<number, AudioBuffer>>>} */
const kitLoads = new Map()
/** @type {Map<string, Map<number, AudioBuffer>>} */
const loadedKits = new Map()
const drumStatus = document.createElement('span')
drumStatus.setAttribute('role', 'status')
panel.querySelector('[data-kit]')?.after(drumStatus)
const hits = (rhythmPatterns.find(pattern => pattern.id === 'eight')?.hits ?? []).map(hit =>
  hit.sound === 'hat' && hit.pulse === 7 ? {...hit, duration:.22} : hit)
const phrase = [[0, 60, .5], [.5, 64, .5], [1, 67, 1], [2, 69, .5], [2.5, 67, .5], [3, 64, 1]]
const quarter = .6
const progresses = Object.assign(researchField('pattern'), {
  indie: {
    bpm:116, label:'C → G → Am → F',
    chords:[[60,64,67],[59,62,67],[57,60,64],[60,65,69]],
    roots:[36,43,45,41],
    backing:[[0,.2,.95],[.5,.17,.67],[1.5,.16,.86],[2,.22,.98],[2.5,.16,.65],[3.5,.16,.86]],
    bass:[[0,0,.43],[1,0,.36],[2,0,.44],[3,7,.28],[4,0,.4],[5,0,.36],[6,0,.42],[7,7,.25]],
    melody:[[[1,67,.5],[1.5,64,.45],[2.5,72,.8]], [[.5,71,.45],[1,67,1]], [[1,69,.5],[1.5,72,.5],[2.5,76,.85]], [[.5,72,.5],[1.5,69,.8],[3,67,.55]]],
    kicks:[0,2,4,5,6], snares:[2,6],
  },
  soul: {
    bpm:92, label:'Am9 → D9 → G△7 → E7',
    chords:[[57,60,64,67,71],[60,64,66,69],[59,62,66,67],[56,59,62,64]],
    roots:[45,38,43,40],
    backing:[[0,1.2,.85],[1.5,.26,.63],[2.5,.47,.81],[3.5,.3,.67]],
    bass:[[0,0,1.15],[3,7,.32],[4,0,1.05],[7,-1,.34]],
    melody:[[[.5,71,.8],[2,72,1.1]], [[1,69,.8],[2.5,66,.8]], [[.5,71,1.3],[2.5,74,.85]], [[1,71,.55],[2,68,.9]]],
    kicks:[0,3,4,7], snares:[4],
  },
  touhou: touhouPattern,
  edm: {
    bpm:128, label:'Cm → A♭ → E♭ → B♭',
    chords:[[60,63,67],[60,63,68],[58,63,67],[58,62,65]],
    roots:[36,44,39,46],
    backing:[[.5,.36,.93],[1.5,.34,.84],[2.5,.36,.91],[3.5,.34,.84]],
    bass:[[0,0,.31],[1,12,.25],[2,0,.31],[3,0,.27],[4,0,.31],[5,12,.25],[6,0,.31],[7,7,.27]],
    melody:[[[0,72,.4],[.5,75,.4],[1.5,79,.4],[2.5,75,.4]], [[0,72,.45],[1,75,.4],[2,80,.4],[3,75,.4]], [[0,75,.45],[.5,79,.4],[1.5,82,.4],[2.5,79,.4]], [[0,77,.45],[1,74,.4],[2,77,.4],[3,70,.4]]],
    kicks:[0,2,4,6], snares:[2,6],
  },
})
/** @type {keyof typeof progresses | null} */
let arrangement = null
for (const control of [improvCount, melodyTechnique]) {
  control.addEventListener('change', () => showArrangementPreview())
}

const progressionPicker = /** @type {HTMLElement} */ (panel.querySelector('[data-progression-picker]'))
const progressionChoice = /** @type {HTMLSelectElement} */ (panel.querySelector('[data-progression-choice]'))
const progressionLabel = panel.querySelector('[data-progression]')
const chordSlots = /** @type {HTMLElement} */ (panel.querySelector('#chord-slots'))
const chordSeeds = Object.assign(researchField('chords'), {
  custom: ['C', 'Am'],
  indie: ['C', 'G', 'Am', 'F'],
  soul: ['Am9', 'D9', 'Gmaj7', 'E7'],
  touhou: touhouChords,
  edm: ['Cm', 'A♭', 'E♭', 'B♭'],
})
const progressionVariants = Object.assign(researchField('variants'), {
  indie: [
    {id:'indie-lift', label:'サビへ開く', chords:['Am', 'F', 'C', 'G']},
    {id:'indie-plagal', label:'明るい折り返し', chords:['C', 'F', 'Am', 'G']},
  ],
  soul: [
    {id:'soul-turnaround', label:'メジャーのターンアラウンド', chords:['Gmaj7', 'E7', 'Am9', 'D9']},
    {id:'soul-minor', label:'短調へ戻る', chords:['Am9', 'Fmaj7', 'Dm7', 'E7']},
  ],
  touhou: [
    {id:'touhou-descent', label:'下行する短調', chords:['Am', 'G', 'F', 'E7', 'Dm', 'Am', 'E7', 'Am']},
    {id:'touhou-lift', label:'長調を経由する応答', chords:['Am', 'F', 'G', 'C', 'Dm', 'G', 'E7', 'Am']},
  ],
  edm: [
    {id:'edm-minor', label:'短調の押し出し', chords:['Cm', 'B♭', 'A♭', 'B♭']},
    {id:'edm-lift', label:'明るく開くドロップ', chords:['A♭', 'E♭', 'B♭', 'Cm']},
  ],
})
const initialRows = Object.fromEntries(Object.entries({
  ...chordSeeds,
  ...Object.fromEntries(Object.entries(progressionVariants).flatMap(([style, variants]) => variants.map(({id, chords}) => [style + "/" + id, chords]))),
}).map(([style, seed]) => [
  style, Array.from({length:style === 'custom' ? 4 : seed.length}, (_, bar) => style === 'custom'
    ? ['C', null, presetChord('Am'), null]
    : [presetChord(seed[bar]), null, null, null]),
]))
for (const [id, style] of Object.entries(researchStyles)) {
  for (const change of style.pattern.chordChanges ?? []) {
    initialRows[id][change.bar][change.beat] = presetChord(change.symbol)
  }
}
const editableRows = Object.fromEntries(Object.entries(initialRows).map(([style, bars]) => [style, bars.map(row => [...row])]))
const carriedProgression = 'carried-progression'
/** @type {(string|null)[][] | null} */
let chosenProgression = null
let chosenProgressionSource = 'custom'
const progressionKey = () => progressionChoice.value || arrangement || 'custom'
const activeChords = () => editableRows[progressionKey()]

function showProgressionChoices() {
  progressionPicker.hidden = false
  progressionChoice.replaceChildren(new Option('基本進行', ''))
  if (chosenProgression) {
    editableRows[carriedProgression] = chosenProgression
    progressionChoice.add(new Option('引き継いだ進行', carriedProgression, false, true))
  }
  const style = arrangement ?? 'custom'
  const variants = progressionVariants[style] ?? []
  if (variants.length) {
    const group = document.createElement('optgroup')
    group.label = 'スタイルのアレンジ'
    for (const {id,label} of variants) group.append(new Option(label, style + '/' + id))
    progressionChoice.append(group)
  }
  for (const {label,choices} of studioPagePresetGroups) {
    const group = document.createElement('optgroup')
    group.label = label
    for (const item of choices) {
      const option = new Option(item.name, style + '/studio/' + item.id)
      option.title = item.description
      group.append(option)
    }
    progressionChoice.append(group)
  }
}
showProgressionChoices()

function showProgression() {
  const bpm = arrangement ? progresses[arrangement].bpm : 100
  if (progressionLabel) {
    const labels = activeChords().map(row => row.flatMap(id => id ? [chordLabel(id, 0, false)] : []).join(' / '))
    progressionLabel.textContent = `${labels.join(' → ')} · ${bpm} BPM`
  }
  for (const cell of Array.from(chordSlots.querySelectorAll('button[data-chord-bar]'))) {
    if (!(cell instanceof HTMLButtonElement)) continue
    const bar = Number(cell.dataset.chordBar)
    const beat = Number(cell.dataset.chordBeat)
    const id = activeChords()[bar][beat]
    const name = id ? chordLabel(id, 0, false) : '＋'
    const voicing = id ? recordedChord(id) : null
    const pitchNames = voicing?.notes.map(note => midiKey(note).label).join(' · ') ?? ''
    cell.textContent = name
    cell.title = pitchNames
    cell.setAttribute('aria-label', `${bar + 1}小節目 ${beat + 1}拍目のコード ${id ? name : '空き'}${pitchNames ? `（${pitchNames}）` : ''}`)
  }
}
function renderChordSlots() {
  chordSlots.innerHTML = Array.from({length:activeChords().length}, (_, bar) => `
  <section class="chord-slot lab-chord-bar" aria-label="${bar + 1}小節目">
    <span>${bar + 1}小節目</span>
    ${Array.from({length:4}, (_, beat) => `<div class="beat-chord"><button type="button" class="score-chord-edit melody-deep-toggle" data-chord-bar="${bar}" data-chord-beat="${beat}"></button></div>`).join('')}
  </section>`).join('')
  showProgression()
}
renderChordSlots()

const chordAudition = new Instrument()
chordAudition.polyphonic = true
const chordPad = mountScorePad({
  frameUrl:'../dist/chord-pad.html',
  keyboardMoveAcrossBars:true,
  beforeKeyboardMove:()=>commitPendingChord(),
  onKeyboardMove:(bar, beat)=>{
    const cell = chordSlots.querySelector(`button[data-chord-bar="${bar}"][data-chord-beat="${beat}"]`)
    if (cell instanceof HTMLButtonElement) cell.focus({preventScroll:true})
  },
  key:()=>0, notation:()=>'chord', section:()=>Object.keys(editableRows).indexOf(progressionKey() === carriedProgression ? chosenProgressionSource : progressionKey()),
  bars:()=>activeChords().length, beats:()=>4, play:()=>play.click(),
  keyboardEnabled:()=>!panel.hidden && !!document.querySelector('.score-pad-dock:not([hidden])'),
  read:(bar, beat)=>activeChords()[bar][beat],
  write:(bar, beat, id)=>{
    if (beat === 0 && !id) return
    if (id) chordConfig(id)
    const rows = activeChords()
    if (rows[bar][beat] === id) return
    rows[bar][beat] = id
    chosenProgression = rows
    if (!progressionChoice.value) {
      chosenProgressionSource = progressionKey()
      showProgressionChoices()
    }
    showProgression()
  },
  preview:(bar, beat, id)=>{
    void chordAudition.ready().then(() => {
      if (panel.hidden || activeChords()[bar]?.[beat] !== id) return
      chordAudition.playAt(chordNotes(id, 0), audioContext().currentTime + .015, .32)
    }).catch(() => {})
  },
})
// Re-arm Studio's keyboard input for the cell the user just opened.
chordSlots.addEventListener('click', event => {
  const cell = event.target instanceof Element ? event.target.closest('button[data-chord-bar]') : null
  if (cell instanceof HTMLButtonElement) chordPad.select(Number(cell.dataset.chordBar), Number(cell.dataset.chordBeat))
}, true)

/** @type {{position:string, notes:Set<number>, timer:ReturnType<typeof setTimeout>} | undefined} */
let pendingChord
function commitPendingChord() {
  const capture = pendingChord
  clearTimeout(capture?.timer)
  pendingChord = undefined
  if (!capture || !chordPad.acceptsMidiChord() || chordPad.position() !== capture.position) return
  const id = chordFromMidi([...capture.notes], 0, true)
  if (id) chordPad.applyMidiChord(id)
}
mountMidiInput({
  ready:()=>chordAudition.ready(),
  attack:midi=>{
    if (panel.hidden || !chordPad.acceptsMidiChord()) return
    const position = chordPad.position()
    if (pendingChord?.position !== position) {
      clearTimeout(pendingChord?.timer)
      pendingChord = {position, notes:new Set(), timer:setTimeout(commitPendingChord, 120)}
    }
    pendingChord.notes.add(midi)
  },
  release:()=>{},
}, panel.querySelector('[data-chord-midi]'))

/** @param {number} bar */
function harmonyForBar(bar) {
  const style = arrangement ?? 'custom'
  const current = arrangement ? progresses[arrangement] : null
  return activeChords()[bar].flatMap((id, beat) => {
    if (!id) return []
    if (!progressionChoice.value && id === initialRows[style][bar][beat]) {
      const change = isResearchStyle(style) && researchStyles[style].pattern.chordChanges?.find(item => item.bar === bar && item.beat === beat)
      if (change) return [{beat, notes:change.notes, root:change.root}]
      const notes = current ? current.chords[bar] : chords[beat / 2]
      const root = current ? current.roots[bar] : beat === 0 ? 36 : 45
      return [{beat, notes, root}]
    }
    const capture = recordedChord(id)
    if (capture) return [{beat, notes:capture.notes, root:36 + capture.notes[0] % 12}]
    const [bassNote, ...notes] = chordNotes(id, 0)
    const actualBass = chordConfig(id).quality === 'slash'
    const root = 36 + (actualBass ? bassNote % 12 : rootPitch(id))
    if (notes.length < 3 || (!actualBass && bassNote % 12 !== root % 12)) {
      notes.push(57 + (bassNote - 57 + 120) % 12)
      notes.sort((a,b)=>a-b)
    }
    return [{beat, notes, root}]
  })
}

let playing = false
let generation = 0
/** @type {ReturnType<typeof setInterval> | undefined} */
let timer

/** @param {Section} section */
function silenceSection(section) {
  section.instrument.silence()
  section.players.forEach(player => player.silence())
  section.status.textContent = ''
}

/** @param {Section} section */
async function loadSection(section) {
  if (!playing || !section.enabled.checked || section.voice.value !== 'vsco') {
    section.status.textContent = ''
    return
  }
  const request = generation
  const active = () => request === generation && section.enabled.checked && section.voice.value === 'vsco'
  const brass = section.id === 'brass'
  const pitches = brass ? [60, 63, 67, 70, 74, 77, 81] : [62, 66, 69, 72, 76, 79, 83, 86]
  section.status.textContent = 'VSCO 2を読み込み中…'
  try {
    // The recorded attacks and sustains have different levels in VSCO 2.
    const gains = brass ? {short:.85, long:.25} : {short:.43, long:.70}
    await Promise.all(Object.entries(gains).map(([articulation, gain]) => {
      let player = section.players.get(articulation)
      if (!player) {
        const files = new Map(pitches.map(pitch => [pitch, `./samples/vsco/${section.id}-${articulation}-${pitch}.mp3`]))
        player = createSalamanderPreview(audioContext(), files, gain, rackOutput(section.id))
        player.setLevel(mixLevel(section.id))
        section.players.set(articulation, player)
      }
      return player.ready()
    }))
    if (active()) section.status.textContent = ''
  } catch {
    if (active()) section.status.textContent = 'VSCO 2を読み込めませんでした。'
  }
}

function stop() {
  generation++
  playing = false
  clearInterval(timer)
  melody.silence()
  manualMelody.silence()
  melodyPiano?.silence()
  sections.forEach(silenceSection)
  effects?.active(false)
  melodyEffects?.active(false)
  backing?.silence()
  backingSamples.forEach(player => player.silence())
  guitarEffects?.active(false)
  guitarSamples.forEach(player => player.silence())
  percussion.silence()
  bass.silence()
  bassSamples.forEach(player => player.silence())
  bassStatus.textContent = ''
  drums.silence()
  drumStatus.textContent = ''
  play.textContent = 'ループ再生'
}

async function start() {
  finishMelodyRecording()
  const request = ++generation
  playing = true
  play.textContent = '停止'
  status.textContent = ''
  try {
    prepareMelodyEffects()
    effects ??= createBackingEffects(audioContext(), rackOutput('backing'))
    backing.output = effects.input
    updateEffects()
    effects.setLevel(mixLevel('backing'))
    await Promise.all([melody.ready(), backing.ready(), drums.instrument.ready(), ...sections.map(({instrument}) => instrument.ready())])
    if (request !== generation) return
    const context = audioContext()
    await Promise.all([loadSamples(), loadGuitar(), loadPercussion(), loadDrumKit(), loadBass(), ...sections.map(loadSection),
      melodyEnabled.checked && voice.value === yamahaC5.id ? prepareMelodyPiano().catch(showMelodyPianoError) : undefined,
    ])
    if (request !== generation) return
    effects.active(backingEnabled.checked)
    melodyEffects?.active(melodyEnabled.checked)
    let next = context.currentTime + .04
    let bar = 0
    let lastImprovNote = 67
    recordedCursor = 0
    showArrangementPreview()
    function schedule() {
      const now = context.currentTime
      if (next > now + .05) return
      if (next < now) next = now + .02
      const current = arrangement ? progresses[arrangement] : null
      const secondsPerBeat = current ? 60 / current.bpm : quarter
      const barCount = activeChords().length
      bar %= barCount
      const styleBar = current ? bar % current.melody.length : bar
      const harmony = harmonyForBar(bar)
      const nextHarmony = harmonyForBar((bar + 1) % barCount)
      const touhou = arrangement === 'touhou'
      const harmonyAt = (/** @type {number} */ beat) => harmony.filter(chord => chord.beat <= beat + 1e-9).at(-1) ?? harmony[0]
      const chordAt = (/** @type {number} */ beat) => {
        const {root, notes} = harmonyAt(beat)
        return [root, ...notes]
      }
      const styleDrumHits = current ? styleDrums(current, touhou, styleBar) : hits
      let drumHits = hits
      if (drumTechnique.value === 'style') drumHits = styleDrumHits.filter(hit => isKitHit(hit.sound))
      else if (drumTechnique.value === 'half') {
        drumHits = [
          ...hits.filter(hit => hit.sound === 'hat'),
          ...[0, 3, 5].map(pulse => ({pulse, sound:'kick', velocity:.9})),
          {pulse:4, sound:'snare', velocity:.95},
        ]
      } else if (drumTechnique.value === 'fill' && bar === 3) {
        drumHits = [
          ...hits.filter(hit => hit.pulse < 6),
          ...[.62, .76, .66, .96].map((velocity, step) => ({pulse:6 + step / 2, sound:'snare', velocity})),
        ]
      }
      const hasMelody = melodyPlayer.value === 'recorded' ? recordedNotes.length > 0 : melodyPlayer.value !== 'self'
      if ((melodyEnabled.checked || chorus.enabled.checked) && hasMelody && draftNotes === null) {
        const sampledMelody = voice.value === yamahaC5.id
        if (!sampledMelody) melody.setTimbre(voice.value)
        const adlib = melodyPlayer.value === 'otto'
        const recorded = melodyPlayer.value === 'recorded'
        const useFixedRhythm = !adlib && !recorded && sampleMotifsEdited && (arrangement === 'touhou' || isResearchStyle(arrangement))
        const phraseMotifs = adlib || recorded || useFixedRhythm ? motifs.value.map(motif => motif.durations) : []
        const ties = motifs.value.flatMap((motif, index) => motif.tieBefore ? [index] : [])
        const settings = {
          scale: /** @type {keyof typeof improvScales} */ (improvScale.value),
          count: Number(improvCount.value),
          timing:improvTiming,
        }
        const rhythm = recorded ? recordedRhythm() : []
        const written = /** @type {import('./lab-phrase-arrange.js').Note[]} */ (current?.melody[styleBar] ?? phrase)
        const fixed = useFixedRhythm
          ? fixedPhraseRhythm(written, phraseMotifs, ties)
          : written
        const fixedMelody = !adlib && !recorded && isResearchStyle(arrangement) && researchStyles[arrangement].pattern.fixedMelody
        const original = recorded
          ? rhythm.map(({beat, length, tied}) => {
            const pitch = recordedNotes[recordedCursor]
            recordedCursor = (recordedCursor + 1) % recordedNotes.length
            return /** @type {import('./lab-phrase-arrange.js').Note} */ ([beat, pitch, length, !!tied])
          })
          : adlib
            ? improviseBar(settings, chordAt, lastImprovNote, Math.random, phraseMotifs, bar, ties)
            : progressionChoice.value && current && !fixedMelody
              ? fixed.map((/** @type {import('./lab-phrase-arrange.js').Note} */ note) => {
                const [beat, pitch, length] = note
                const {root, notes} = harmonyAt(beat)
                const chordPitches = new Set([root, ...notes].map(note => note % 12))
                for (let distance = 0; distance <= 6; distance++) {
                  if (chordPitches.has((pitch - distance) % 12)) return /** @type {import('./lab-phrase-arrange.js').Note} */ ([beat, pitch - distance, length, note[3], note[4]])
                  if (chordPitches.has((pitch + distance) % 12)) return /** @type {import('./lab-phrase-arrange.js').Note} */ ([beat, pitch + distance, length, note[3], note[4]])
                }
                return note
              })
              : fixed
        const arranged = arrangeRecorded && (adlib || recorded)
        const notes = arranged ? arrangeLabPhrase(
          /** @type {import('./lab-phrase-arrange.js').Note[]} */ (original),
          /** @type {keyof typeof phraseStyles} */ (phraseStyle.value), bar, chordAt,
          improvScales[settings.scale].pitches, arrangement === 'soul' ? 7 : 0,
        ) : original
        if (arranged && bar > 0) {
          arrangePlayed.textContent = `${bar + 1}小節目 · ${original.length}音 → ${notes.length}音`
        }
        lastImprovNote = notes[notes.length - 1]?.[1] ?? lastImprovNote
        const articulation = melodyTechnique.value
        const feelOffset = adlib || recorded ? 0 : melodyFeel.value === 'ahead' ? -.02 : melodyFeel.value === 'behind' ? .02 : 0
        const timingOffset = feelOffset
        const chorusEnabled = chorus.enabled.checked
        const chorusStyle = chorusPreset(arrangement)
        if (chorusEnabled) chorus.instrument.setTimbre(chorus.voice.value)
        notes.forEach(([beat, note, length, tied, velocity], index) => {
          let duration = length * (tied || (fixedMelody && !useFixedRhythm && articulation === 'style') || (phraseMotifs.length && articulation === 'legato') ? 1 : .9)
          if (articulation === 'short' && !tied) duration = Math.min(length * .45, .25)
          if (articulation === 'legato' && !phraseMotifs.length) {
            const gap = (notes[index + 1]?.[0] ?? 4) - beat
            // Join neighboring notes while keeping longer rests and bar boundaries.
            duration = Math.min(gap, gap - length <= .25 && index + 1 < notes.length ? gap : length)
          }
          const time = next + beat * secondsPerBeat + timingOffset
          if (melodyEnabled.checked) {
            if (sampledMelody) melodyPiano?.playAt([note], time, duration * secondsPerBeat, velocity)
            else melody.playAt([note], time, duration * secondsPerBeat, velocity)
          }
          if (chorusEnabled) {
            const pitches = chorusPitches(chorusStyle, chorus.technique.value, styleBar, beat, note, length, chordAt(beat))
            const chordEnd = harmony.find(item => item.beat > beat)?.beat ?? 4
            if (pitches.length) chorus.instrument.playAt(pitches, time,
              Math.min(duration, chordEnd - beat) * secondsPerBeat, (velocity ?? .85) * (chorusStyle?.velocityScale ?? .8) / Math.sqrt(pitches.length))
          }
        })
      }
      const feel = drumFeel.value
      if (backingEnabled.checked) {
        effects?.tempo(secondsPerBeat)
        const backingStyle = backingFeel.value === 'follow' ? feel : backingFeel.value
        const id = piano.value
        const player = backingSamples.get(id)
        if (!isSampledBacking(id)) backing?.setTimbre(id)
        const backingPattern = current?.backingNotesByBar && progressionChoice.value ? {...current,backingNotesByBar:undefined} : current
        const styleEvents = backingPattern && !isGuitarVoice(presets[arrangement ?? '']?.backing ?? '')
          ? styleBacking(backingPattern, touhou, harmonyAt, styleBar)
          : harmony.map(({notes, beat}, index) => ({beat,length:(harmony[index + 1]?.beat ?? 4) - beat - .16,velocity:.78,notes}))
        const events = technique.value === 'style' ? styleEvents :
          ['offbeat', 'lounge-comp'].includes(technique.value) ? compingEvents(technique.value, bar, harmonyAt) :
          harmony.flatMap(({notes, beat:start}, index) => {
            const span = (harmony[index + 1]?.beat ?? 4) - start
            if (technique.value === 'hold') return [{beat:start, length:span - .16, velocity:.88, notes}]
            return Array.from({length:span * 2}, (_, step) => ({
              beat:start + step * .5,
              length:technique.value === 'arpeggio' ? .43 : .16,
              velocity:step % 2 ? .65 : .9,
              notes:technique.value === 'arpeggio' ? [notes[step % notes.length]] : notes,
            }))
          })
        const performed = events.map((event, stroke) => ({
          ...event, length:Math.min(event.length, (harmony.find(chord => chord.beat > event.beat)?.beat ?? 4) - event.beat), stroke, ...grooveAt(backingStyle, 'hat', event.beat * 2),
        })).sort((a, b) => a.beat - b.beat)
        performed.forEach(({beat, length, velocity, strength, notes}) => {
          const time = next + beat * secondsPerBeat
          const level = Math.min(1, velocity * strength)
          if (player) player.playAt(notes, time, length * secondsPerBeat, level, {release:labDanceMix[arrangement ?? '']?.backingRelease})
          else if (!isSampledBacking(id)) backing?.playAt(notes, time, length * secondsPerBeat, level)
        })
      }
      if (guitarEnabled.checked) {
        const id = guitarVoice.value
        const player = guitarSamples.get(id)
        const layer = isResearchStyle(arrangement) ? researchStyles[arrangement].pattern.guitar : undefined
        const legacy = isGuitarVoice(presets[arrangement ?? '']?.backing ?? '')
        const mode = guitarTechnique.value
        const guitarPattern = current?.backingNotesByBar && progressionChoice.value
          ? {...current,backingNotesByBar:undefined} : current
        const events = mode !== 'style' ? guitarComp(mode, bar, harmonyAt)
          : layer ? layeredGuitarEvents(layer, styleBar, harmonyAt)
          : legacy && guitarPattern ? styleBacking(guitarPattern, touhou, harmonyAt, styleBar)
          : guitarComp(legacy || id !== 'acoustic-guitar' ? 'offbeat' : 'strum', bar, harmonyAt)
        const guitarGroove = guitarFeel.value === 'follow' ? feel : guitarFeel.value
        guitarEffects?.tempo(secondsPerBeat)
        for (const [stroke, event] of events.entries()) {
          const end = harmony.find(chord => chord.beat > event.beat)?.beat ?? 4
          const {beat, strength} = grooveAt(guitarGroove, 'hat', event.beat * 2)
          if (player) playGuitarStroke(player, id, arrangement, event.notes, stroke, next + beat * secondsPerBeat,
            Math.min(event.length, end - event.beat) * secondsPerBeat, Math.min(1, event.velocity * strength), true, layer && mode === 'style' ? layer.release ?? .045 : undefined, harmonyAt(event.beat).notes)
        }
      }
      if (percussionEnabled.checked && percussion.instrument.engine) {
        const events = percussionEvents(percussionTechnique.value, bar, styleDrumHits)
          .map(hit => ({hit, ...grooveAt(feel, hit.sound, hit.pulse)})).sort((a,b) => a.beat - b.beat)
        for (const {hit, beat, strength} of events) {
          percussion.hitAt(hit.sound, next + beat * secondsPerBeat, hit.velocity * strength, hit.duration, hit.pitch)
        }
      }
      for (const section of sections) {
        if (section === chorus || !section.enabled.checked) continue
        const sampled = section.voice.value === 'vsco'
        if (!sampled) section.instrument.setTimbre(section.voice.value)
        const brass = section.id === 'brass'
        const detail = section.detail?.value ?? 'follow'
        const groove = brass && detail !== 'follow' ? detail : feel
        const technique = section.technique.value
        const stringsByBar = section.id === 'strings' && isResearchStyle(arrangement)
          ? researchStyles[arrangement].pattern.stringsByBar : undefined
        if (stringsByBar && technique === '0') {
          const player = section.players.get('long')
          for (const event of stringEvents(stringsByBar, styleBar, harmonyAt)) {
            const time = next + event.beat * secondsPerBeat
            const gate = event.length * secondsPerBeat
            if (sampled) player?.playAt(event.notes, time, gate, event.velocity)
            else section.instrument.playAt(event.notes, time, gate, event.velocity)
          }
          continue
        }
        harmony.forEach(({notes:voicing, beat:start}, index) => {
          const span = (harmony[index + 1]?.beat ?? 4) - start
          const upper = voicing.slice(-3)
          const offsets = brass
            ? technique === '1' ? [.5, 1.5] : [0]
            : technique === '1' ? [0, .75, 1.5] : [0]
          const sustained = brass ? technique === '2' : technique !== '1'
          const length = sustained ? span - .12 : .24
          const player = section.players.get(sustained ? 'long' : 'short')
          let notes = upper
          if (!brass && technique === '2') notes = [upper[upper.length - 1] + 12]
          else if (!brass && detail === 'open' && upper.length >= 3) notes = [upper[1] - 12, upper[0], upper[2]]
          for (const offset of offsets.filter(offset => offset < span)) {
            const {beat, strength} = grooveAt(groove, 'hat', (start + offset) * 2)
            const time = next + beat * secondsPerBeat
            const velocity = Math.min(1, .8 * strength)
            if (sampled) player?.playAt(notes, time, length * secondsPerBeat, velocity / Math.sqrt(notes.length))
            else section.instrument.playAt(notes, time, length * secondsPerBeat, velocity)
          }
        })
      }
      if (bassEnabled.checked) {
        const bassStyle = bassFeel.value === 'follow' ? feel : bassFeel.value
        const styleNotes = current ? styleBass(current, arrangement, styleBar, harmonyAt, nextHarmony[0].root) : bassPhrase.map(([pulse, pitch]) => {
          const offset = pitch - (pulse < 4 ? 36 : 45)
          return [pulse, harmonyAt(pulse / 2).root + offset, bassStyle === 'rock' || bassStyle === 'funk' ? .28 : .65]
        })
        const notes = bassTechnique.value === 'style' ? styleNotes : harmony.flatMap(({root, beat}, index) => {
          const span = ((harmony[index + 1]?.beat ?? 4) - beat) * 2
          const start = beat * 2
          if (bassTechnique.value === 'hold') return [[start, root, span / 2 - .17]]
          if (bassTechnique.value === 'connect') {
            const nextRoot = harmony[index + 1]?.root ?? nextHarmony[0].root
            return span <= 2 ? [[start, root, .38], [start + 1, nextRoot - 1, .32]]
              : [[start, root, span / 2 - 1.15], [start + span - 2, nextRoot - 2, .38], [start + span - 1, nextRoot - 1, .32]]
          }
          return Array.from({length:span}, (_, step) => [start + step, root, .18])
        })
        for (const [pulse, pitch, duration, level = .72, slideFrom] of notes) {
          const together = drumHits.some(hit => hit.sound === 'kick' && hit.pulse === pulse)
          const {beat, strength} = grooveAt(bassStyle, together ? 'kick' : 'hat', pulse)
          const time = next + beat * secondsPerBeat
          const velocity = Math.min(1, level * strength)
          const boundary = harmony.find(chord => chord.beat * 2 > pulse)?.beat ?? 4
          const length = Math.min(duration, boundary - pulse / 2) * secondsPerBeat
          if (bassVoice.value === 'electric' || bassVoice.value === 'synth') bass.playAt(pitch, time, length, velocity, slideFrom)
          else bassSamples.get(bassVoice.value)?.playAt([pitch], time, length, velocity, {release:labDanceMix[arrangement ?? '']?.bassRelease})
        }
      }
      if (drumsEnabled.checked) {
        const sampledKit = sampledKits.some(item => item.id === kit.value)
        const samples = loadedKits.get(kit.value)
        const volume = labDanceMix[arrangement ?? '']?.drumLevel ?? (kit.value === 'house-core' ? .74 : .35)
        const level = volume * mixLevel('drums')
        if (drums.volume !== level) drums.setVolume(level)
        drums.samplesEnabled = sampledKit
        if (samples) drums.samples = samples
        if (!sampledKit) drums.timbre = kit.value
        drums.quarterSeconds = secondsPerBeat
        if (!sampledKit || samples) {
          const events = drumHits.map(hit => ({hit, ...grooveAt(feel, hit.sound, hit.pulse)}))
            .sort((a, b) => a.beat - b.beat)
          for (const {hit, beat, strength} of events)
            drums.hitAt(hit.sound, next + beat * secondsPerBeat, (hit.velocity ?? .6) * strength, hit.duration)
        }
      }
      next += 4 * secondsPerBeat
      bar = (bar + 1) % barCount
    }
    schedule()
    timer = setInterval(schedule, 20)
  } catch {
    if (request !== generation) return
    stop()
    status.textContent = '音を再生できませんでした。もう一度お試しください。'
  }
}

function loadSamples() {
  const id = piano.value
  if (!playing || !backingEnabled.checked || !isSampledBacking(id)) return
  const request = generation
  let player = backingSamples.get(id)
  if (!player) {
    player = sampledBacking(audioContext(), id, effects?.input)
    backingSamples.set(id, player)
  }
  status.textContent = 'バッキング音源を読み込み中…'
  const active = () => request === generation && piano.value === id && backingEnabled.checked
  return player.ready().then(() => {
    if (active()) status.textContent = ''
  }).catch(() => {
    if (active()) status.textContent = 'バッキング音源を読み込めませんでした。もう一度選択してください。'
  })
}
piano.addEventListener('change', () => {
  status.textContent = ''
  loadSamples()
})
backingEnabled.addEventListener('change', () => {
  effects?.active(playing && backingEnabled.checked)
  if (backingEnabled.checked) loadSamples()
  else {
    backing?.silence()
    backingSamples.forEach(player => player.silence())
    status.textContent = ''
  }
})
function loadGuitar() {
  if (!playing || !guitarEnabled.checked) return
  const id = guitarVoice.value
  const request = generation
  guitarEffects ??= createBackingEffects(audioContext(), rackOutput('guitar'))
  guitarEffects.setLevel(mixLevel('guitar'))
  guitarEffects.active(true)
  updateEffects('guitar')
  let player = guitarSamples.get(id)
  if (!player) {
    player = sampledBacking(audioContext(), id, guitarEffects.input)
    guitarSamples.set(id, player)
  }
  return player.ready().catch(() => {
    if (request === generation && guitarEnabled.checked && id === guitarVoice.value) {
      status.textContent = 'ギター音源を読み込めませんでした。もう一度選択してください。'
    }
  })
}

function loadPercussion() {
  if (!playing || !percussionEnabled.checked) return
  const request = generation
  percussion.setVolume(.35 * mixLevel('percussion'))
  return percussion.instrument.ready().catch(() => {
    if (request === generation && percussionEnabled.checked) status.textContent = 'パーカッションを読み込めませんでした。'
  })
}

guitarVoice.addEventListener('change', () => {
  guitarSamples.forEach(player => player.silence())
  void loadGuitar()
})
guitarEnabled.addEventListener('change', () => {
  if (guitarEnabled.checked) void loadGuitar()
  else {
    guitarEffects?.active(false)
    guitarSamples.forEach(player => player.silence())
  }
})
percussionEnabled.addEventListener('change', () => {
  if (percussionEnabled.checked) void loadPercussion()
  else percussion.silence()
})

function loadDrumKit() {
  drumStatus.textContent = ''
  const id = kit.value
  const sampledKit = sampledKits.find(item => item.id === id)
  if (!playing || !drumsEnabled.checked || !sampledKit || loadedKits.has(id)) return
  const directory = sampledKit.directory ?? `live-drums/${id}`
  const request = generation
  const context = audioContext()
  let loading = kitLoads.get(id)
  if (!loading) {
    loading = loadLabDrumSamples(context, directory).then(samples => {
      loadedKits.set(id, samples)
      return samples
    }).finally(() => kitLoads.delete(id))
    kitLoads.set(id, loading)
  }
  drumStatus.textContent = 'ドラム音源を読み込み中…'
  const active = () => request === generation && kit.value === id && drumsEnabled.checked
  return loading.then(() => {
    if (active()) drumStatus.textContent = ''
  }).catch(() => {
    if (active()) drumStatus.textContent = 'ドラム音源を読み込めませんでした。もう一度選択してください。'
  })
}

kit.addEventListener('change', loadDrumKit)
function loadBass() {
  bassStatus.textContent = ''
  const id = bassVoice.value
  if (!playing || !bassEnabled.checked || (id === 'electric' || id === 'synth')) return
  const request = generation
  let player = bassSamples.get(id)
  if (!player) {
    player = sampledBass(audioContext(), id, rackOutput('bass'))
    player.setLevel(mixLevel('bass') * (labDanceMix[arrangement ?? '']?.bassLevel ?? 1))
    bassSamples.set(id, player)
  }
  const active = () => generation === request && bassEnabled.checked && bassVoice.value === id
  bassStatus.textContent = 'ベース音源を読み込み中…'
  return player.ready().then(() => {
    if (active()) bassStatus.textContent = ''
  }).catch(() => {
    if (active()) bassStatus.textContent = 'ベース音源を読み込めませんでした。'
  })
}
bassVoice.addEventListener('change', () => {
  bass.silence()
  bassSamples.forEach(player => player.silence())
  bass.timbre = bassVoice.value === 'synth' ? 'synth' : 'electric'
  bass.toneEdited = bass.timbre === 'synth'
  bassTonePanel.hidden = bass.timbre !== 'synth'
  loadBass()
})
bassEnabled.addEventListener('change', () => {
  if (!bassEnabled.checked) {
    bass.silence()
    bassSamples.forEach(player => player.silence())
  }
  loadBass()
})

/** @param {string} part */
function updateMix(part) {
  const level = mixLevel(part)
  if (part === 'melody') {
    melody.setVolume(.4 * level)
    manualMelody.setVolume(.4 * level)
    melodyPiano?.setLevel(level)
  } else if (part === 'backing') {
    effects?.setLevel(level)
  } else if (part === 'guitar') {
    guitarEffects?.setLevel(level)
  } else if (part === 'percussion') {
    percussion.setVolume(.35 * level)
  } else if (part === 'bass') {
    bass.setVolume(.5 * level)
    bassSamples.forEach(player => player.setLevel(level * (labDanceMix[arrangement ?? '']?.bassLevel ?? 1)))
  } else if (part === 'drums') {
    drums.setVolume((labDanceMix[arrangement ?? '']?.drumLevel ?? (kit.value === 'house-core' ? .74 : .35)) * level)
  } else {
    const section = sections.find(item => item.id === part)
    section?.instrument.setVolume((section === chorus ? chorusVolume : .52) * level)
    section?.players.forEach(player => player.setLevel(level))
  }
}

const presets = Object.assign(researchField('voices'), {
  touhou: touhouVoices,
  indie: {voice:'lead-glass', backing:'green', drums:'black-pearl', bass:'big-little', drumFeel:'rock', backingFeel:'follow', bassFeel:'follow'},
  edm: {voice:'lead-supersaw', backing:'akwf', drums:'house-core', bass:'synth', drumFeel:'straight', backingFeel:'straight', bassFeel:'straight'},
  soul: {voice:'lead-reed', backing:'electric', drums:'virtuosity', bass:'big-little', drumFeel:'funk', backingFeel:'follow', bassFeel:'straight'},
})
progressionChoice.addEventListener('change', () => {
  const key = progressionChoice.value
  if (key.includes('/studio/') && !editableRows[key]) {
    const id = key.split('/studio/')[1]
    const slots = presetSlots(id)
    const changes = presetBeatSlots(id)
    editableRows[key] = initialRows[arrangement ?? 'custom'].map((_,bar) => {
      const source = bar % slots.length
      const row = [...changes[source]]
      row[0] ??= slots[source]
      return row
    })
  }
  if (key) {
    chosenProgression = activeChords()
    if (key !== carriedProgression) chosenProgressionSource = key
  }
  else {
    chosenProgression = null
    const style = arrangement ?? 'custom'
    editableRows[style] = initialRows[style].map(row => [...row])
  }
  clearTimeout(pendingChord?.timer)
  pendingChord = undefined
  chordPad.close()
  renderChordSlots()
})

const libraryLink = document.getElementById('library-link')
let applyingPreset = false
/** @param {boolean} audition */
function applyPreset(audition) {
  commitPendingChord()
  chordPad.close()
  const oldStyle = arrangement ?? 'custom'
  editableRows[oldStyle] = initialRows[oldStyle].map(row => [...row])
  const id = preset.value
  if (libraryLink instanceof HTMLAnchorElement) {
    libraryLink.hash = id === 'touhou' ? 'touhou-early-windows' : isResearchStyle(id) ? id : ''
  }
  if (id !== 'indie' && id !== 'soul' && id !== 'edm' && id !== 'touhou' && !isResearchStyle(id)) {
    arrangement = null
    updateMix('bass')
    showProgressionChoices()
    setImprovDefaults('custom')
    showArrangementPreview()
    renderChordSlots()
    if (playing) { stop(); void start() }
    return
  }
  if (playing) stop()
  const previousArrangement = arrangement
  const wasDriven = drivenGuitar(arrangement)
  arrangement = id
  updateMix('bass')
  melody.supersawSpread = manualMelody.supersawSpread = labDanceMix[id]?.spread ?? 15
  renderLeadSpread()
  partTonePanels.forEach(reset => reset())
  setLabBassTone(bass, id)
  bassToneFields.forEach(render => render())
  if (labDanceMix[id] || labDanceMix[previousArrangement ?? ''] || drivenGuitar(id) || wasDriven) {
    const mix = labDanceMix[id]
    for (const part of /** @type {const} */ (['melody', 'backing', 'guitar'])) {
      const group = panel.querySelector(`[data-part-effects="${part}"]`)
      const defaults = part === 'melody'
        ? {comp:false, drive:false, delay:mix?.leadDelay, reverb:mix?.leadReverb}
        : (part === 'guitar') === isGuitarVoice(presets[id].backing)
          ? {comp:false, drive:mix?.backingDrive || drivenGuitar(id), delay:mix?.backingDelay, reverb:mix?.backingReverb}
          : {comp:false, drive:false, delay:false, reverb:false}
      for (const [effect, value] of Object.entries(defaults)) {
        const checkbox = group?.querySelector(`[data-effect="${effect}"]`)
        if (checkbox instanceof HTMLInputElement) checkbox.checked = Boolean(value)
        const amount = group?.querySelector(`[data-effect-mix="${effect}"]`)
        if (amount instanceof HTMLInputElement) amount.value = String(Math.round(100 * (typeof value === 'number' ? value : effect === 'delay' ? .27 : .25)))
      }
      updateEffects(part)
    }
  }
  showProgressionChoices()
  setImprovDefaults(id)
  if (id === 'touhou' || isResearchStyle(id)) {
    sampleMotifsEdited = false
    tiePending.value = false
    motifs.value = id === 'touhou' ? [
    {durations:[1.5, .5], label:'付点4分・8分', tieBefore:false},
    {durations:[1, .5, .5], label:'4分・8分・8分', tieBefore:false},
  ] : researchStyles[id].motifs.map(motif => ({...motif, durations:[...motif.durations]}))
    showMotifs()
    melodyPlayer.value = 'phrase'
    melodyPlayer.dispatchEvent(new Event('change', {bubbles:true}))
  }
  showArrangementPreview()
  renderChordSlots()
  const choice = presets[id]
  const choir = chorusPreset(id)
  chorus.enabled.checked = !!choir
  chorus.enabled.dispatchEvent(new Event('change'))
  chorus.voice.value = choir?.voice ?? 'lead-glass'
  chorus.voice.dispatchEvent(new Event('change'))
  chorus.technique.value = '0'
  chorus.technique.dispatchEvent(new Event('change'))
  if (id === 'edm') {
    const volume = mixer.get('backing')
    if (volume) {
      volume.value = '55'
      volume.dispatchEvent(new Event('input'))
    }

  }
  const band = isResearchStyle(id) ? researchStyles[id].pattern : undefined
  const stringsSection = sections.find(section => section.id === 'strings')
  if (stringsSection && (band?.stringsByBar || (isResearchStyle(previousArrangement) && researchStyles[previousArrangement].pattern.stringsByBar))) {
    stringsSection.enabled.checked = !!band?.stringsByBar
    if (stringsSection.enabled.checked) {
      stringsSection.voice.value = 'strings'
      stringsSection.technique.value = '0'
      stringsSection.voice.dispatchEvent(new Event('change', {bubbles:true}))
      stringsSection.technique.dispatchEvent(new Event('change', {bubbles:true}))
    }
    stringsSection.enabled.dispatchEvent(new Event('change'))
  }
  const legacyGuitar = isGuitarVoice(choice.backing)
  const hasPercussion = !!band?.percussionByBar?.some(hits => hits.length)
  applyingPreset = true
  try {
    for (const [control, value] of /** @type {[HTMLSelectElement, string][]} */ ([
      [voice, choice.voice], [piano, legacyGuitar ? yamahaC5.id : choice.backing], [guitarVoice, band?.guitar?.voice ?? (legacyGuitar ? choice.backing : 'acoustic-guitar')], [kit, choice.drums], [bassVoice, choice.bass],
      [melodyFeel, 'straight'], [drumFeel, choice.drumFeel], [backingFeel, choice.backingFeel], [bassFeel, choice.bassFeel],
      [melodyTechnique, 'style'], [technique, 'style'], [bassTechnique, 'style'], [drumTechnique, 'style'], [guitarTechnique, 'style'], [percussionTechnique, hasPercussion ? 'style' : 'shaker'], [guitarFeel, choice.backingFeel],
    ])) {
      control.value = value
      control.dispatchEvent(new Event('change', {bubbles:true}))
    }
    for (const [part, checked] of /** @type {[HTMLInputElement,boolean][]} */ ([
      [melodyEnabled,true], [backingEnabled,!legacyGuitar], [guitarEnabled,legacyGuitar || !!band?.guitar],
      [bassEnabled,true], [drumsEnabled,true], [percussionEnabled,hasPercussion],
    ])) {
      part.checked = checked
      part.dispatchEvent(new Event('change'))
    }
  } finally {
    applyingPreset = false
  }
  if (audition) void start()
}
const previousStyle = /** @type {HTMLButtonElement} */ (panel.querySelector('[data-style-prev]'))
const nextStyle = /** @type {HTMLButtonElement} */ (panel.querySelector('[data-style-next]'))
function syncStyleSteps() {
  previousStyle.disabled = preset.selectedIndex <= 0
  nextStyle.disabled = preset.selectedIndex >= preset.options.length - 1
}
/** @param {number} offset */
function stepStyle(offset) {
  const index = preset.selectedIndex + offset
  if (index < 0 || index >= preset.options.length) return
  preset.selectedIndex = index
  preset.dispatchEvent(new Event('change', {bubbles:true}))
}
previousStyle.addEventListener('click', () => stepStyle(-1))
nextStyle.addEventListener('click', () => stepStyle(1))
preset.addEventListener('change', () => {
  syncStyleSteps()
  applyPreset(true)
})
for (const control of [voice, piano, kit, bassVoice, melodyFeel, drumFeel, backingFeel, bassFeel, melodyTechnique, technique, bassTechnique, drumTechnique, melodyEnabled, backingEnabled, bassEnabled, drumsEnabled]) {
  control.addEventListener('change', () => { if (!applyingPreset) { preset.value = ''; syncStyleSteps() } })
}
play.addEventListener('click', () => playing ? stop() : void start())
melodyEnabled.addEventListener('change', () => {
  melodyEffects?.active(playing && melodyEnabled.checked)
  if (!melodyEnabled.checked) {
    melody.silence()
    manualMelody.silence()
    melodyPiano?.silence()
  } else if (playing && voice.value === yamahaC5.id) {
    void prepareMelodyPiano().catch(showMelodyPianoError)
  }
})
drumsEnabled.addEventListener('change', () => {
  if (!drumsEnabled.checked) drums.silence()
  loadDrumKit()
})
function stopHiddenPlayback() {
  clearTimeout(pendingChord?.timer)
  pendingChord = undefined
  chordPad.close()
  chordAudition.silence()
  if (playing) stop()
  else {
    melodyEffects?.active(false)
    manualMelody.silence()
    melodyPiano?.silence()
  }
}
new MutationObserver(() => { if (panel.hidden) stopHiddenPlayback() }).observe(panel, {attributeFilter:['hidden']})
window.addEventListener('pagehide', stopHiddenPlayback)

// The research link opens the exact preset in a fresh, editable Lab workspace.
void groupLabStyles(preset).then(syncStyleSteps)
const linkedSample = new URLSearchParams(location.search).get('sample')
const linkedStyle = linkedSample === 'vocal-j-rnb-chorus' ? 'vocal-j-rnb' : linkedSample
if (linkedStyle === 'touhou' || isResearchStyle(linkedStyle)) {
  preset.value = linkedStyle
  applyPreset(false)
}

syncStyleSteps()
mountLabRack(panel,partList,part => {
  soloPart = part
  for (const channel of mixer.keys()) updateMix(channel)
}, (part, muted) => {
  if (muted) mutedParts.add(part)
  else mutedParts.delete(part)
  updateMix(part)
}, part => readPartPeak(rackContext, rackChannels[part], meterSamples))
