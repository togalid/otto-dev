import { watch } from './vendor/vue.runtime.esm-browser.prod.js'
import { mountPianoRoll } from './piano-roll.js'
import { desktopApi } from './desktop-platform.js'
import { planBassPattern, bassToneOffset } from './groove.js'
import { recordedChord } from './chord-harmony.js'
import { melodyPresets } from './melody-presets.js'
import { mountMelodyVoiceChoice } from './part-steppers.js'
import { rootPitch, bassHarmonyNotes, displayChordParts } from './music.js'

/** @typedef {ReturnType<typeof import('./melody-arrange.js').mountMelodyEditor>} StudioEditor */
/** @typedef {NonNullable<Parameters<typeof import('./melody-arrange.js').mountMelodyEditor>[1]>} EditorOptions */

/**
 * @param {{
 *   melodyPages?: EditorOptions['desktopPages'],
 *   pageState?: EditorOptions['pageState'],
 *   chordStrip?: EditorOptions['chordStrip'],
 *   desktopPages?: EditorOptions['desktopPages'],
 *   progression: import('./progression.js').Progression,
 *   seekMelodyBar: NonNullable<EditorOptions['selectBar']>,
 *   togglePlayback: NonNullable<EditorOptions['togglePlayback']>,
 *   readChordRevision: () => number,
 *   displayParts: (id: string, key: number) => {main:string, suffix:string},
 *   previewTimbre: NonNullable<EditorOptions['previewTimbre']>,
 *   previewBass: NonNullable<EditorOptions['previewBass']>,
 *   previewDrum: NonNullable<EditorOptions['previewDrum']>,
 *   bassTimbre: HTMLSelectElement,
 *   onMelodyMounted: (editor: StudioEditor) => void,
 *   onBassMounted: (editor: StudioEditor) => void,
 *   onAccompanimentMounted: (part:'backing'|'drums', editor:StudioEditor) => void,
 * }} options
 */
export function mountStudioEditors({
  progression, desktopPages, melodyPages, pageState, chordStrip, seekMelodyBar, togglePlayback, readChordRevision, displayParts,
  previewTimbre, previewBass, previewDrum, bassTimbre, onMelodyMounted, onBassMounted, onAccompanimentMounted,
}) {
  const studioMelodyHost = document.createElement('section')
  studioMelodyHost.className = 'melody-arrange tutorial-screen studio-melody-editor'
  studioMelodyHost.setAttribute('aria-label', 'メロディを編集')
  document.querySelector('#detail-melody')?.append(studioMelodyHost)
  return import('./melody-arrange.js').then(({mountMelodyEditor}) => {
    /** @type {Parameters<typeof mountMelodyEditor>[1]} */
    const editorOptions = {
      empty:true,
      paginationTarget:'#melody-score-pagination',
      defaultKeyboardOctaves:window.matchMedia('(min-width: 701px)').matches ? 2 : 1,
      desktopPages,
      barCount:()=>{ readChordRevision(); return progression.barCount() },
      selectBar:seekMelodyBar,
      keyForBar:bar=>{
        readChordRevision()
        return progression.keyForBar(bar)
      },
      chordChanges(bar) {
        readChordRevision()
        if (bar >= progression.barCount()) return []
        const key = progression.keyForBar(bar)
        return Array.from({length: Math.min(4 / progression.chordBeatLength(bar), progression.chordBeatsForBar(bar))}, (_, beat) => {
          const id = beat === 0 ? progression.slots[bar] : progression.beatSlots[bar]?.[beat]
          if (!id) return null
          const {main, suffix} = displayParts(id, key)
          const number = displayChordParts(recordedChord(id)?.base ?? id, key, 'number')
          return {beat, position: beat * progression.chordBeatLength(bar), label: main + suffix, number: number.main + number.suffix}
        }).filter(change => change !== null)
      },
      bassChordForBeat:beat => {
        readChordRevision()
        const bar = Math.max(0, Math.min(progression.barCount() - 1, Math.floor(beat / 4)))
        const section = progression.songMode ? progression.songSectionAt(bar) : progression.selectedSection
        const score = progression.sections[section]
        let slot = Math.min(progression.chordBeatsForBar(bar) - 1, Math.floor(Math.max(0, beat - bar * 4) * progression.chordBeatsForBar(bar) / 4))
        let chord = slot > 0 ? score.beatSlots[bar]?.[slot] : score.slots[bar]
        while (!chord && slot > 0) { slot--; chord = slot > 0 ? score.beatSlots[bar]?.[slot] : score.slots[bar] }
        return chord ? bassHarmonyNotes(chord, progression.keyForBar(bar, section)) : []
      },
      rootForBeat:beat => {
        readChordRevision()
        const bar = Math.max(0, Math.min(progression.barCount() - 1, Math.floor(beat / 4)))
        const section = progression.songMode ? progression.songSectionAt(bar) : progression.selectedSection
        const score = progression.sections[section]
        let slot = Math.min(progression.chordBeatsForBar(bar) - 1, Math.floor(Math.max(0, beat - bar * 4) * progression.chordBeatsForBar(bar) / 4))
        let chord = slot > 0 ? score.beatSlots[bar]?.[slot] : score.slots[bar]
        while (!chord && slot > 0) {
          slot--
          chord = slot > 0 ? score.beatSlots[bar]?.[slot] : score.slots[bar]
        }
        return chord ? (rootPitch(chord) + progression.keyForBar(bar, section) + 12) % 12 : null
      },
      togglePlayback,
    }
    /** @param {'bass'|'backing'} part @param {number} bar */
    function patternNotes(part, bar) {
      readChordRevision()
      const section = progression.songSectionAt(bar)
      const score = progression.sections[section]
      if (!score || progression.barSettings[bar]?.skip) return []
      const meter = progression.meterForBar(bar)
      const gridLength = progression.meterSignatureForBar(bar) === 2 ? 2 : 4
      const key = progression.keyForBar(bar, section)
      const changes = Array.from({length:progression.chordBeatsForBar(bar)}, (_, slot) => {
        const chord = slot ? score.beatSlots[bar]?.[slot] : score.slots[bar]
        return chord ? {chord, beat:slot * progression.chordBeatLength(bar), harmony:bassHarmonyNotes(chord, key)} : null
      }).filter(change => change !== null).filter(change => change.beat < meter)
      const grid = (/** @type {number} */ beat) => beat * gridLength / meter
      if (part === 'bass') {
        const pattern = score.partSettings?.['bass-pattern'] ?? progression.bassPattern
        if (pattern === 'off' || pattern === 'reference') return []
        const nextBar = (bar + 1) % progression.barCount()
        const nextSection = progression.songSectionAt(nextBar)
        const changesAtEnd = changes.at(-1)?.chord !== progression.sections[nextSection]?.slots[nextBar] ||
          key !== progression.keyForBar(nextBar, nextSection)
        let previous = ''
        let toneIndex = 0
        return planBassPattern(pattern, bar, meter, progression.bassFeel, changes.slice(1).map(change => change.beat), changesAtEnd)
          .flatMap(event => {
            const beat = event.pulse / 2
            let change = changes[0]
            for (const candidate of changes) {
              if (candidate.beat > beat) break
              change = candidate
            }
            if (!change || beat >= meter) return []
            if (change.chord !== previous) { previous = change.chord; toneIndex = 0 }
            const root = 36 + ((change.harmony[0] % 12 + 12) % 12)
            const offset = progression.bassTones.length ? bassToneOffset(toneIndex, progression.bassTones, change.harmony)
              : event.tone === 'root' ? 0 : bassToneOffset(1, [event.tone], change.harmony)
            toneIndex++
            return [{beat:bar * 4 + grid(beat), duration:grid(Math.min(event.duration, meter - beat)), midi:root + event.midi + offset}]
          })
      }
      const pattern = score.partSettings?.['chord-backing'] ?? progression.backing
      return changes.flatMap(({beat, harmony}, index) => {
        const end = changes[index + 1]?.beat ?? meter
        if (pattern === 'whole') return [{beat:bar * 4 + grid(beat), duration:grid(end - beat), midi:71}]
        return progression.backingEvents(harmony, pattern, harmony[0], bar, meter)
          .filter(event => event.beat >= beat && event.beat < end)
          .map(event => ({beat:bar * 4 + grid(event.beat), duration:grid(Math.min(event.duration, end - event.beat)), midi:71}))
      })
    }
    /** @type {StudioEditor|undefined} */
    let backingEditor
    const melodyEditor = mountMelodyEditor(studioMelodyHost, {...editorOptions, desktopPages:melodyPages ?? desktopPages, pageState, chordStrip, backingRhythm:()=>progression.studioBacking() ?? [],
      backingBoundaries:()=>backingEditor?.getNotes() ?? [],
      resizeBacking:(event, beat, laneBeats)=>backingEditor?.resizeBacking(event, beat, laneBeats),
      moveBacking:(event, beat, laneBeats)=>backingEditor?.moveBacking(event, beat, laneBeats),
      backingDrop:()=>backingEditor?.backingDrop() ?? null,
      connectBacking:()=>backingEditor?.connectBacking(),
      cutBacking:beat=>backingEditor?.cutBacking(beat),
      backingCursor:()=>backingEditor?.inputPosition() ?? null,
      backingPreview:()=>backingEditor?.rhythmPreviewState() ?? null,
      selectBackingBeat:beat=>backingEditor?.selectInputPosition(beat), previewTimbre, rhythmPalette:true, rhythmNotationSpacing:30})
    if (desktopApi) {
      const view = document.createElement('fieldset')
      view.className = 'segmented-control studio-melody-view'
      view.setAttribute('aria-label', 'メロディの表示')
      view.innerHTML = '<label><input type="radio" name="studio-melody-view" value="staff" checked><span>五線譜</span></label><label><input type="radio" name="studio-melody-view" value="roll"><span>ピアノロール</span></label>'
      const rollHost = document.createElement('section')
      rollHost.className = 'studio-piano-roll'
      rollHost.hidden = true
      rollHost.setAttribute('aria-label', 'メロディのピアノロール')
      const viewTools = document.createElement('div')
      viewTools.className = 'studio-melody-view-tools'
      const clearPage = document.createElement('button')
      clearPage.type = 'button'
      clearPage.className = 'melody-deep-toggle'
      clearPage.textContent = '全ノート削除'
      clearPage.title = '表示中のページのメロディノートをすべて削除'
      clearPage.addEventListener('click', () => {
        melodyEditor.clearPage()
        if (!rollHost.hidden) roll.focus()
      })
      const record = document.createElement('button')
      record.type = 'button'
      record.className = 'melody-deep-toggle'
      record.textContent = '● Rec'
      record.setAttribute('aria-label', 'メロディ入力')
      record.setAttribute('aria-keyshortcuts', 'R')
      record.addEventListener('click', melodyEditor.toggleRecording)
      watch(() => melodyEditor.isRecordingEnabled(), active => {
        record.setAttribute('aria-pressed', String(active))
      }, {immediate:true})
      viewTools.append(view, record, clearPage)
      studioMelodyHost.before(viewTools)
      studioMelodyHost.after(rollHost)
      const range = melodyEditor.pitchRange()
      const roll = mountPianoRoll(rollHost, {
        togglePlayback, minPitch:range.min, maxPitch:range.max, pitchAnchor:melodyEditor.previousNotePitch,
        editShortcut(index, key) {
          melodyEditor.editSelectedRollNote(index, key)
          syncRoll(melodyEditor.selectedNoteIndex())
        },
        undo(redo) {
          melodyEditor.undoPianoRollEdit(redo)
          syncRoll(melodyEditor.selectedNoteIndex())
        },
        edit(index, note) {
          const {pages, index:pageIndex} = melodyEditor.scorePages()
          const offset = (pages[pageIndex]?.start ?? 0) * 4
          melodyEditor.editPianoRollNote(index, note ? {beat:offset + note.start / 4, length:note.length / 4, midi:note.pitch} : null)
        },
      })
      /** @param {number} [selectedIndex] */
      function syncRoll(selectedIndex) {
        const {pages, index} = melodyEditor.scorePages()
        const page = pages[index]
        if (rollHost.hidden || !page) return
        const offset = page.start * 4
        const notes = melodyEditor.getNotes().flatMap((note, index) =>
          note.beat >= offset && note.beat < page.end * 4
            ? [{index, start:(note.beat - offset) * 4, length:note.duration * 4, pitch:note.midi}] : [])
        roll.setScore(page.start, page.end - page.start, notes, selectedIndex)
      }
      function showView() {
        const chordView = !!chordStrip?.active()
        const showRoll = !chordView && !!view.querySelector('input[value="roll"]:checked')
        viewTools.hidden = chordView
        studioMelodyHost.hidden = showRoll
        rollHost.hidden = !showRoll
        syncRoll()
        if (showRoll) roll.centerPitch()
      }
      watch(() => melodyEditor.canClearPage(), canClear => { clearPage.disabled = !canClear }, {immediate:true})
      view.addEventListener('change', showView)
      watch(() => chordStrip?.active(), showView)
      watch(() => [melodyEditor.scorePages(), melodyEditor.getNotes()], () => syncRoll())
      watch(() => melodyEditor.playbackPosition(), beat => {
        if (rollHost.hidden) return
        const {pages, index} = melodyEditor.scorePages()
        const page = pages[index]
        roll.position(page && beat >= page.start * 4 && beat < page.end * 4
          ? (beat - page.start * 4) * 4 : null)
      })
    }
    onMelodyMounted(melodyEditor)
    progression.studioMelody = () => {
      const notes = melodyEditor.getNotes(true)
      return notes.length ? notes : melodyPresets[progression.genre] ?? []
    }
    for (const [part, label] of /** @type {const} */ ([['backing', 'バッキング'], ['drums', 'ドラム']])) {
      const host = document.createElement('section')
      host.className = studioMelodyHost.className
      host.dataset.studioPart = part
      host.setAttribute('aria-label', label + 'を編集')
      document.querySelector('.studio-accompaniment-scores')?.append(host)
      const editor = mountMelodyEditor(host, {
        ...editorOptions, part, desktopPages, pageState, ...(part === 'backing' ? {rhythmPalette:true, rhythmNotationSpacing:30, patternNotes:(/** @type {number} */ bar)=>patternNotes('backing',bar)} : {}), paginationTarget:part === 'drums' ? '#drum-score-pagination' : '#backing-score-pagination', previewDrum:part === 'drums' ? previewDrum : undefined,
        sharedBackingPage:part === 'backing' ? () => chordStrip?.active() && chordStrip.backingMode()
          ? melodyEditor.visibleBar() : undefined : undefined,
        chordTechniquePages:part === 'backing' ? () => chordStrip?.active()
          ? melodyEditor.scorePages() : undefined : undefined,
        keyForBar:part === 'drums' ? undefined : editorOptions.keyForBar,
      })
      if (part === 'backing') backingEditor = editor
      onAccompanimentMounted(part, editor)
    }
    const bassDetail = document.querySelector('#detail-bass')
    if (!bassDetail) return
    const bassControls = document.createElement('div')
    bassControls.className = 'melody-choice-row bass-choice-row'
    const {element: bassVoiceChoice} = mountMelodyVoiceChoice(bassTimbre, 'ベース')
    const bassToneButton = document.createElement('div')
    bassToneButton.id = 'bass-tone-button-host'
    const bassPagination = document.createElement('div')
    bassPagination.id = 'bass-score-pagination'
    bassControls.append(bassVoiceChoice, bassToneButton, bassPagination)
    const bassHost = document.createElement('section')
    bassHost.className = studioMelodyHost.className
    bassHost.setAttribute('aria-label', 'ベースを編集')
    bassDetail.prepend(bassControls)
    bassDetail.append(bassHost)
    document.dispatchEvent(new Event('bass-editor-ready'))
    const bassEditor = mountMelodyEditor(bassHost, {
      ...editorOptions,
      part:'bass',
      patternNotes:bar=>patternNotes('bass',bar),
      pageState,
      rhythmPalette:true,
      rhythmNotationSpacing:30,
      paginationTarget:'#bass-score-pagination',
      previewBass,
     
    })
    onBassMounted(bassEditor)
    progression.studioBass = bassEditor.getPlaybackNotes
  })
}
