import { mountShortcutTooltips } from './shortcut-tooltips.js'
import { mountStudioToolsDock } from './studio-tools-dock.js'
import { mountStudioMidi } from './studio-midi.js'
import { readElectricBass } from './physiguitar-bass.js'
import { mountStudioSheets } from './studio-sheets.js'
import { studioPageForBar } from './studio-score-pages.js'
import { appendStudioSongSheet, editStudioSongBars, reorderStudioSongSheets } from './studio-bar-edit.js'
import { mountStudioPageMenu } from './studio-page-menu.js'
import { desktopApi } from './desktop-platform.js'
import { loadLocalDrumKits, loadDrumSample } from './desktop-audio.js'
import { applySavedControl, arrangementControlRules } from './arrangement-controls.js'
import { decodeStudioStyle, drumPlaybackNotes, defaultDrumNotes, fillEmptyDrumBars } from './studio-style.js'
import { mountStudioSongs } from './studio-songs.js'
import { mountStudioEditors } from './studio-editors.js'
import { bundledDrumKits } from './drum-kit-manifest.js'
import { createPartSettings } from './part-settings.js'
import { mountQuickMixer, bassPadNotes } from './quick-mixer.js'
import { mountReferenceTiming } from './reference-timing-view.js'
import { chordFromMidi, padChordNotes, rememberChordQuality } from './music.js'
import { createBackingDetail } from './backing-detail.js'
import { performanceMatch } from './buddy.js'
import { nextStudioSheetName, restoreStudioSheets } from './song-score.js'
import { sectionControlIds, arrangementControlIds, arrangementMixIds, decodeArrangement, encodeArrangement, restoreArrangement } from './arrangement-file.js'
import { mountBassDetail } from './bass-detail.js'
import { mountStyleChoices, mountPresetChoices } from './arrangement-selects.js'
import { mountBasicParts, mountReferenceControls, mountReferenceDetail, bindKnobDrag, bindTempoKnob, mountPartIcons, mountSectionControls } from './main-controls.js'
import { computed, ref, watch } from './vendor/vue.runtime.esm-browser.prod.js'
import { drumPadNames, drumPadTypes, drumPadType, drumPadState, drumPadPlayable, mountMelodyVoiceChoice, mountPartSteppers, mountTimbreSteppers } from './part-steppers.js'
import { mountChordGrid, mountScoreContext, mountMobileScoreTools } from './chord-grid.js'
import { createChoiceMenu, mountSelectMenus } from './choice-menu.js'
import { mountTransport, mountPlayhead } from './transport-view.js'
import { mountDrumGrid } from './drum-grid.js'
import { mountChordMonitor } from './chord-monitor.js'
import { createMelodyView, mountMelodyPads, mountMelodyLayout, mountBuddyFeedback, mountMobileLayout } from './melody-view.js'
import { mountReferencePlayer } from './reference-player.js'
const playerDisplay = mountReferenceControls()
const referenceView = playerDisplay.state
const referenceTrack = mountReferencePlayer(referenceView, applyReferenceArrangement, section => progression.barCount(section))
mountBasicParts(referenceView, {
  toggleStem: referenceTrack.toggleStem,
  separateStems: referenceTrack.separateStems,
  editReference: referenceTrack.editReference,
  cancelImport: referenceTrack.cancelImport,
  remove: referenceTrack.remove,
})
const referenceTimingHost = mountReferenceDetail(referenceView, referenceTrack.remove)
const partSettings = createPartSettings()
const { style: genreSelect, choose: chooseStyle } = mountStyleChoices()
const { preset: presetSelect, set: setPreset, choose: choosePreset, selected: selectedPreset } = mountPresetChoices()
import { OrnamentPlayer } from './ornament-audio.js'
import { mountOrnaments } from './ornament-ui.js'
import {
  notes,
  keys,
  presets,
  presetSlots,
  presetBeatSlots,
  melodyPalette,
  melodyRole,
  displayChordParts,
  rootPitch,
  changeRoot,
  defaultChord,
  chordConfig,
  customChord,
  qualityGroups,
} from './music.js'
import { timbres, melodyTimbres, melodyTimbreFor } from './timbres.js'
import { chordBackingPatterns } from './backing.js'
import { Instrument, audioContext, chordWeights } from './audio.js'
import { DrumSynth, rhythmPatterns } from './rhythm.js'
import { Progression, maxChordBeats, studioGridToSeekBeat } from './progression.js'
import { BassSynth, genres, genreProgressions, createPartMixer, swungBassBeat } from './groove.js'

/** @type {ReturnType<typeof mountBuddy> | undefined} */
let buddyController
const instrument = new Instrument('melody')
instrument.setTimbre('lead-round')
const status = document.querySelector('#status')
/** @type {HTMLButtonElement[]} */
const buttons = []
/** @type {Map<HTMLButtonElement, ReturnType<typeof setTimeout>>} */
const animations = new Map()

/** @type {Map<number, {midi:number}>} */
const heldPads = new Map()
/** @param {number} index */
function releasePad(index) {
  buddyController?.release(index)
  const held = heldPads.get(index)
  heldPads.delete(index)
  if (held) instrument.release(held.midi)
  buttons[index]?.classList.remove('playing')
}
/** @param {number} index @param {boolean} [hold] */
async function play(index, hold = false) {
  if (buddyController?.active) { buddyController.attack(index); return }
  const note = playableNotes[index]
  const button = buttons[index]
  if (!note || !button || !status) return
  try {
    if (hold) {
      const held = {midi:note.midi}
      heldPads.set(index,held)
      await instrument.ready()
      if (heldPads.get(index) !== held) return
      recordManualMatch(note.midi)
      instrument.attack(note.midi)
    } else { recordManualMatch(note.midi); await instrument.play(note.midi) }
    lastMelodyMidi = note.midi
    lastMelodyDegree = note.degree
    clearTimeout(animations.get(button))
    button.classList.add('playing')
    animations.set(
      button,
      setTimeout(() => button.classList.remove('playing'), 280),
    )
    status.textContent = ''
  } catch (error) {
    status.textContent =
      error instanceof Error
        ? error.message
        : '音を再生できませんでした。もう一度お試しください。'
  }
}

buttons.push(...mountMelodyPads({ play, release: releasePad, clickRelease: index => buddyController?.release(index) }))

document.addEventListener('keydown', (event) => {
  if (document.body.dataset.appMode !== 'free') return
  if (!document.querySelector('#track-grid .track-select[data-track="melody"][aria-pressed="true"]')) return
  if (event.target instanceof Element && event.target.closest('dialog[open]')) return
  if (
    event.repeat ||
    event.ctrlKey ||
    event.metaKey ||
    event.altKey ||
    event.target instanceof HTMLInputElement ||
    event.target instanceof HTMLSelectElement
  )
    return
  const index = notes.findIndex((note) => note.key === event.key.toLowerCase())
  if (index < 0) return
  event.preventDefault()
  void play(index, true)
})
document.addEventListener('keyup', event => {
  if (document.body.dataset.appMode !== 'free') return
  const index = notes.findIndex(note => note.key === event.key.toLowerCase())
  if (index >= 0) releasePad(index)
})
window.addEventListener('blur', () => { heldPads.clear(); instrument.silence() })
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    heldPads.clear()
    progression.stop()
    instrument.silence()
  }
})

const chordInstrument = new Instrument('chord')
const drums = new DrumSynth(chordInstrument)
const bass = new BassSynth(chordInstrument)
bass.electricModel = readElectricBass(undefined)
const progressionStatus = document.querySelector('#progression-status')
const transportView = mountTransport(togglePlayback)
const startButton = /** @type {HTMLButtonElement} */ (
  document.querySelector('#progression-play')
)
document.addEventListener('keydown', (event) => {
  if (document.body.dataset.appMode !== 'free') return
  if (event.target instanceof Element && event.target.closest('dialog[open]')) return
  if (event.target instanceof Element && event.target.closest('#piano-keys')) return
  if (event.code !== 'Space' || event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return
  const spaceTarget = event.target instanceof Element ? event.target : null
  if (spaceTarget?.closest('.score-pad-dock button, .score-pad-dock input, .score-pad-dock select, .session-turn-ring, .arrange-clef, #studio-song-open, #studio-save-menu, #studio-restart, #studio-sheets button, #studio-tools-handle, .arrange-palette-toggle, .studio-style-choice, #track-grid select')) return
  event.preventDefault()
  event.stopPropagation()
  if (!event.repeat) {
    if (spaceTarget instanceof HTMLButtonElement && spaceTarget.matches('.arrange-beat')) spaceTarget.blur()
    const target = spaceTarget
    const selected = !desktopApi && document.querySelector('.pad-input-target')?.closest('.chord-slot')
    const bar = selected ? slotElements.indexOf(/** @type {HTMLElement} */(selected)) : -1
    const interactive = target?.closest('input, select, textarea, button:not(.score-chord-edit), [contenteditable=true]')
    if (spaceTarget?.closest('.timing-waveform')) { startButton.click(); return }
    if (bar >= 0 && !interactive) {
      if (progression.running) progression.stop()
      else playFromBar(bar)
    } else startButton.click()
  }
}, true)
const tempo = /** @type {HTMLInputElement} */ (document.querySelector('#tempo'))
const notation = /** @type {HTMLFieldSetElement} */ (
  document.querySelector('#notation')
)
const defaultNotation = /** @type {HTMLInputElement|null} */ (
  notation.querySelector('input[value="roman"]')
)
if (defaultNotation) defaultNotation.checked = true
const keySelect = /** @type {HTMLSelectElement} */ (
  document.querySelector('#key')
)
function notationMode() {
  return (
    /** @type {HTMLInputElement | null} */ (
      notation.querySelector('input:checked')
    )?.value ?? 'number'
  )
}
function updateTransport() {
  transportView.running.value = progression.running || Boolean(buddyController?.active)
  const melodyPanel=document.querySelector('#detail-melody')
  if(melodyPanel instanceof HTMLElement) {
    melodyPanel.dataset.transportRunning=String(progression.running)
    melodyPanel.style.setProperty('--otto-beat-duration',`${60 / progression.bpm}s`)
  }
}
const melodyMode = /** @type {HTMLSelectElement} */ (
  document.querySelector('#melody-mode')
)
let activeChord = 'FM7'
let activeKey = 0
let playableNotes = melodyPalette(0, activeChord, 0, 'key')
/** @type {number | undefined} */
let lastMelodyMidi
let lastMelodyDegree = ''
const melodyView = createMelodyView(buttons)
function refreshMelody() {
  const state = melodyView.update(Number(keySelect.value), activeChord, activeKey, lastMelodyMidi, lastMelodyDegree)
  playableNotes = state.notes
  lastMelodyDegree = state.degree
}
document.addEventListener('melody-keyboard-change', refreshMelody)
/** @type {ReturnType<typeof mountStudioSongs>|undefined} */
let studioSongs
let resumeMelodyBar = 0
let referenceBarInput = /** @type {HTMLInputElement | undefined} */ (undefined)
let melodyPlayhead = /** @type {HTMLElement | undefined} */ (undefined)
let melodyExpressionBar = -1
let manualBeatTime = -Infinity
let manualMatchTotal = 0, manualMatchCount = 0, manualMatchRate = 0
/** @type {ReturnType<typeof setTimeout>|undefined} */
let humanMotionTimer
function showHumanPlaying() {
 const panel=document.querySelector('#detail-melody')
 panel?.setAttribute('data-human-playing','true')
 clearTimeout(humanMotionTimer)
 humanMotionTimer=setTimeout(()=>panel?.removeAttribute('data-human-playing'),Math.max(700,120000/progression.bpm))
}
window.addEventListener('blur',()=>{clearTimeout(humanMotionTimer);document.querySelector('#detail-melody')?.removeAttribute('data-human-playing')})
/** @param {number} midi */
function recordManualMatch(midi) {
 showHumanPlaying()
 if(!progression.running || buddyController?.active)return
 manualMatchTotal+=performanceMatch(midi,activeChord,activeKey,(performance.now()-manualBeatTime)/1000,progression.bpm,progression.swing)
 manualMatchCount++
}
let displayedBar = -1
let displayedBeat = -1
const playingSection = ref(-1)
const editingSection = ref(0)
const sectionBars = ref(8)
const scorePage = ref(0)
const showChordNumbers = ref(false)
const chordPageRanges = computed(() => {
  sectionContextRevision.value
  sectionBars.value
  return progression.sections.map((section,index) => ({name:section.name ?? String(index + 1), start:section.startBar ?? 0, end:section.endBar ?? progression.barCount()}))
})
const scorePageBreaks = computed(() => chordPageRanges.value.slice(1).map(sheet => sheet.start))
const chordPages = () => chordPageRanges.value
const chordPageForBar = (/** @type {number} */ bar) => studioPageForBar(chordPages(),bar)
const pickupChord = ref(/** @type {string|null} */ (null))
const sectionContextRevision = ref(0)
/** @param {number} bar */
function prepareNextSection(bar) {
  const current = chordPages()[chordPageForBar(bar)]
  if (!current || bar + 1 !== current.end) return
  const prepare = () => {
    if (!progression.running || resumeMelodyBar !== bar) return
    const loop = progression.sectionLoop()
    const nextBar = loop?.start === current.start ? current.start
      : current.end < progression.barCount() ? current.end
      : progression.shouldLoopSong ? 0 : -1
    if (nextBar < 0 || nextBar === current.start) return
    const next = chordPages()[chordPageForBar(nextBar)]
    if (!next) return
    const part = workspace.dataset.mixerPart
    const editor = part === 'bass' ? studioBassEditor : part === 'backing' || part === 'chord'
      ? studioAccompanimentEditors.backing : studioEditor
    editor?.prepareStaffPage(next.start, next.end)
  }
  if ('requestIdleCallback' in window) window.requestIdleCallback(prepare)
  else setTimeout(prepare, 0)
}

let refreshSectionControls = () => {}
const progression = new Progression(
  chordInstrument,
  (index, chord, key, beat, section) => {
    melodyExpressionBar=index
    manualBeatTime=index>=0?performance.now():-Infinity
    if (index >= 0) {
      const moved = resumeMelodyBar !== index || playingSection.value !== section
      resumeMelodyBar = index
      if (moved) studioSongs?.positionChanged(section)
      for (const input of [melodyPlayhead?.querySelector('input'), referenceBarInput]) {
        if (input && document.activeElement !== input) input.value = String(index + 1)
      }
    }
    if (index >= 0) scorePage.value = chordPageForBar(index)
    if (index >= 0 && beat === 0) prepareNextSection(index)
    const previousSection = playingSection.value
    playingSection.value = index < 0 ? -1 : section
    if (index === 0 && beat === 0 && previousSection >= 0 && previousSection !== section && progression.selectedSection === section && editingSection.value !== section) {
      refreshSectionView(section)
    }
    const visibleBar = section === editingSection.value ? index : -1
    transportView.beat.value = index < 0 ? '' : String(beat)
    if (displayedBar !== visibleBar || displayedBeat !== beat) {
      const previous = slotElements[displayedBar]
      previous?.querySelectorAll('.beat-chord')[displayedBeat]?.classList.remove('current-beat')
      if (displayedBar !== visibleBar) {
        previous?.classList.remove('current')
        previous?.removeAttribute('aria-current')
        slotElements[visibleBar]?.classList.add('current')
        slotElements[visibleBar]?.setAttribute('aria-current', 'step')
      }
      slotElements[visibleBar]?.querySelectorAll('.beat-chord')[beat]?.classList.add('current-beat')
      displayedBar = visibleBar
      displayedBeat = beat
    }
    if (index < 0) {
      const bar = Math.max(0, Math.min(resumeMelodyBar, progression.barCount() - 1))
      const selected = progression.songMode ? progression.songSectionAt(bar) : progression.selectedSection
      chord = progression.sections[selected].slots[bar] ?? progression.slots[0]
      key = progression.keyForBar(bar, selected)
    }
    if (activeChord !== chord || activeKey !== key) {
      activeChord = chord
      activeKey = key
      refreshMelody()
    }
    if (index >= 0) { updateChordMonitor(index, chord, beat, section); refreshSectionControls() }
    updateTransport()
  },
  (message) => {
    if (progressionStatus) progressionStatus.textContent = message
  },
  drums,
  bass,
)
/** @type {{bar: number, section: number} | null} */
let barPlayback = null
/** Last explicitly selected playback head, kept separately from the running state. */
/** @type {Map<number, number>} */
const playbackHeads = new Map()
/** @type {Map<number,number>} */
const waveformStartBeats = new Map()
let studioEditor = /** @type {ReturnType<typeof import('./melody-arrange.js').mountMelodyEditor> | undefined} */ (undefined)

let studioBassEditor = /** @type {typeof studioEditor} */ (undefined)

/** @type {Partial<Record<'backing'|'drums', NonNullable<typeof studioEditor>>>} */
const studioAccompanimentEditors = {}
let studioAccompanimentLoad = /** @type {ReturnType<typeof import('./studio-style.js').decodeStudioAccompaniment> | undefined} */ (undefined)
let explicitDrumScore = true

/** @param {boolean} [preserveEmpty] */
function restoreStudioDrums(preserveEmpty = false) {
  const saved = studioAccompanimentLoad
  const notes = drumPlaybackNotes(saved?.drums ?? [], saved?.drumPatterns ?? [],
    saved?.drumAssignments ?? [], Math.max(progression.barCount(), saved?.drumAssignments?.length ?? 0))
  explicitDrumScore = true
  studioAccompanimentEditors.drums?.setNotes(preserveEmpty || saved?.drumScore === true ? notes ?? [] : fillEmptyDrumBars(notes ?? [], progression.barCount()))
  studioAccompanimentEditors.drums?.setBassTechniques(saved?.drumsTechniques ?? {})
}


progression.onScheduleBar = (/** @type {number} */ bar, /** @type {number} */ beat, /** @type {number} */ time, /** @type {number} */ secondsPerBeat) => {
  playerDisplay.meter(chordInstrument.context)
  const context = chordInstrument.context
  if (!context) return
  const meter = progression.meterForBar(Math.max(0, bar))
  studioEditor?.schedulePlaybackBar(bar, beat, time, secondsPerBeat, meter, context)
  studioBassEditor?.schedulePlaybackBar(bar, beat, time, secondsPerBeat, meter, context)
  for (const editor of Object.values(studioAccompanimentEditors)) editor.schedulePlaybackBar(bar, beat, time, secondsPerBeat, meter, context)
}
progression.onStart = referenceTrack.startWithAccompaniment
let padPlaybackGeneration = 0
let chordPreviewRequest = 0
let drumPreviewRequest = 0
window.addEventListener('pagehide', () => { padPlaybackGeneration++ })
progression.onStop = () => {
  padPlaybackGeneration++
  studioEditor?.stopPlaybackPosition()
  studioBassEditor?.stopPlaybackPosition()
  for (const editor of Object.values(studioAccompanimentEditors)) editor.stopPlaybackPosition()
  barPlayback = null
  referenceTrack.stopWithAccompaniment()
  playerDisplay.stopMeter()
  clearAccompanimentPads()
  studioSongs?.positionChanged()
}
progression.onDeadlineMiss = () => {
  if (buddyController?.active) buddyController.stop(false)
  if (progressionStatus) progressionStatus.textContent = '再生処理が遅れたため停止しました。再生ボタンで再開できます。'
}
const refreshBassDetail = mountBassDetail(progression)
const drumGrid = mountDrumGrid(hits => {
  const captured = progression.sections[progression.selectedSection].performance
  if (captured) delete captured.drums
  progression.drumSteps = hits
  renderDrumSteps()
}, progression)
document.querySelectorAll('input[name="drum-rate"]').forEach(input => input.addEventListener('change', () => {
  progression.drumRate = /** @type {0.5|1|2} */ (Number(/** @type {HTMLInputElement} */ (input).value))
}))
progression.onDrumPosition = drumGrid.showPosition
renderDrumSteps()
progression.melody = instrument
partSettings.bind(melodyMode, () => {
  progression.melodyPattern = ''
  buddyController?.setPlayMode(melodyMode.value)
  instrument.silence()
  refreshMelody()
})

const qualityOrigins = progression.slots.map((chord) => [chord, chord, chord, chord, chord])
const qualityMenu = createChoiceMenu('quality')
mountSelectMenus()
/** @param {number} bar @param {number} beat @param {string} chord @param {boolean} [replace] */
async function previewChord(bar, beat, chord, replace = false) {
  const generation = padPlaybackGeneration
  const request = replace ? undefined : ++chordPreviewRequest
  const active = () => generation === padPlaybackGeneration && (request === undefined || request === chordPreviewRequest)
  try {
    const key = progression.keyForBar(bar)
    const notes = replace ? padChordNotes(chord, key) : progression.notesForBar(chord, bar, beat)
    const recorded = replace && studioAccompanimentEditors.backing?.recordStep(notes)
    await chordInstrument.ready()
    if (!active()) return
    if (chordInstrument.context?.state === 'running') {
      if (replace) {
        if (!recorded || !progression.running) chordInstrument.silence()
        if (progression.running && progression.accompanimentModes.chord === 'manual') {
          const barDuration = progression.meterForBar(bar) * 60 / progression.bpmForBar(bar)
          progression.followBackingPad(chord, progression.keyForBar(bar), chordInstrument.context.currentTime + barDuration)
        }
      }
      chordInstrument.playAt(notes, chordInstrument.context.currentTime, 1.2, 1, chordWeights(notes, chord, progression.keyForBar(bar)))
    }
    if (progressionStatus) progressionStatus.textContent = ''
  } catch (error) {
    if (active() && progressionStatus) progressionStatus.textContent = error instanceof Error ? error.message : 'コードを試聴できませんでした。'
  }
}

/** @param {HTMLSelectElement} select @param {number} bar @param {number} beat */
function openQualityMenu(select, bar, beat) {
  if (qualityMenu.busy) return
  select.dataset.origin = ''
  refreshLabels()
  const groups = Array.from(select.querySelectorAll('optgroup'), group => ({
    heading: group.label,
    choices: Array.from(group.querySelectorAll('option'), option => ({
      label: option.textContent || '',
      value: option.value,
      selected: option.value === select.value,
      preview: () => {
        const current = beat === 0 ? progression.slots[bar] : progression.beatSlots[bar][beat]
        if (!current) return
        const [quality, extension] = option.value.split(':')
        void previewChord(bar, beat, customChord({ ...chordConfig(current), quality, extension }))
      },
    })),
  }))
  const rect = select.getBoundingClientRect()
  const width = Math.min(240, window.innerWidth - 16)
  const left = Math.max(8, Math.min(rect.left, window.innerWidth - width - 8))
  const minHeight = Math.min(150, window.innerHeight - 16)
  const top = Math.max(8, Math.min(rect.top - 30, window.innerHeight - minHeight - 8))
  const height = Math.min(260, window.innerHeight - top - 8)
  void qualityMenu.open(select, 'コードの響きを選択', groups, { left, top, width, height })
}
/** @param {number} bar */
function playFromBar(bar) {
  if (progression.running && barPlayback?.bar === bar && barPlayback.section === progression.selectedSection) {
    progression.stop(); updateTransport(); return
  }
  if (!tempo.reportValidity()) return
  if (progressionStatus) progressionStatus.textContent = ''
  progression.bpm = Number(tempo.value)
  playbackHeads.set(progression.selectedSection, bar)
  void progression.start(bar, 0)
  barPlayback = {bar, section: progression.selectedSection}
  updateTransport()
}
/** @param {number} bar @param {keyof import('./progression.js').BarSettings} field @param {number | import('./progression.js').BarMeter | boolean | string | undefined} value */
function setBarSetting(bar, field, value) {
  const settings = progression.barSettings[bar] ??= {}
  if (value === undefined) delete settings[field]
  else Object.assign(settings, {[field]: value})
  if (!Object.keys(settings).length) delete progression.barSettings[bar]
  refreshLabels()
}

const slotElements = mountChordGrid(1024, {
  pageMenu:Boolean(desktopApi),
  selectStart: seekMelodyBar,
  barSetting: setBarSetting,
  transpose(bar, delta) {
    setBarSetting(bar, 'key', (progression.keyForBar(bar) + delta + 12) % 12)
  },
  root(bar, beat, value) {
    const chord = value === '' ? null : defaultChord(Number(value))
    if (beat === 0 && chord) progression.slots[bar] = chord
    else if (beat > 0) progression.beatSlots[bar][beat] = chord
    if (chord) qualityOrigins[bar][beat] = chord
    setPreset('custom')
    chordRate.disabled = true
    refreshChordCell(bar, beat)
  },
  quality(bar, beat, select) {
    const current = beat === 0 ? progression.slots[bar] : progression.beatSlots[bar][beat]
    if (!current) return
    const [quality, extension] = select.value.split(':')
    rememberChordQuality(select.value)
    const chord = customChord({ ...chordConfig(current), quality, extension })
    if (beat === 0) progression.slots[bar] = chord
    else progression.beatSlots[bar][beat] = chord
    if (quality === 'maj' && ['7', '9', 'b9', 'b9_13', 's9_13'].includes(extension))
      qualityOrigins[bar][beat] = chord
    setPreset('custom')
    chordRate.disabled = true
    refreshChordCell(bar, beat, select)
  },
  openQuality: openQualityMenu,
  refresh: () => refreshLabels(),
  preview(bar, beat) {
    const chord = beat === 0 ? progression.slots[bar] : progression.beatSlots[bar][beat]
    if (chord) void previewChord(bar, beat, chord)
  },
})
let hasOpenedPlayPanel = false
function togglePlayback() {
  if (buddyController?.active) { buddyController.stop(); return }
  if (progression.running) {
    progression.stop()
    return
  }
  if (progressionStatus) progressionStatus.textContent = ''
  if (!tempo.reportValidity()) return
  progression.bpm = Number(tempo.value)
  progression.recordingCountIn = workspace.dataset.workspaceView === 'mixer' &&
    ((workspace.dataset.mixerPart === 'melody' && !!studioEditor?.isRecordingEnabled()) ||
     (workspace.dataset.mixerPart === 'bass' && !!studioBassEditor?.isRecordingEnabled()))
  const playbackHead = playbackHeads.get(progression.selectedSection)
  if(buddyController?.autoPlay && progression.studioMelody() === undefined){void buddyController.start(false,resumeMelodyBar,waveformStartBeats.get(progression.selectedSection) ?? 0)}
  else if (playbackHead !== undefined) {
    const bar = Math.min(playbackHead, progression.barCount() - 1)
    void progression.start(bar, waveformStartBeats.get(progression.selectedSection) ?? 0)
    barPlayback = {bar, section: progression.selectedSection}
  } else if (progression.songMode) {
    void progression.start(0,0)
  } else if (buddyController) {
    const firstPlay = !hasOpenedPlayPanel
    if (firstPlay) hasOpenedPlayPanel = true
    void buddyController.start(firstPlay)
  } else void progression.start()
  updateTransport()
}
const tempoNumber = /** @type {HTMLInputElement} */ (document.querySelector('#tempo-value'))
tempo.addEventListener('pointerdown', () => { /* Drag commits whole BPM through bindKnobDrag. */ })
tempo.addEventListener('input', () => {
  progression.bpm = Number(tempo.value)
  if(progression.songMode)progression.songBpm=progression.bpm
  if (progression.referenceBpm !== null) progression.referenceBpm = progression.bpm
  tempoNumber.value = tempo.value
  refreshLabels()
})

tempo.addEventListener('keydown', event => {
  if (event.key !== 'ArrowUp' && event.key !== 'ArrowRight' && event.key !== 'ArrowDown' && event.key !== 'ArrowLeft') return
  event.preventDefault()
  const direction = event.key === 'ArrowUp' || event.key === 'ArrowRight' ? 1 : -1
  tempo.value = String(Math.round(Number(tempo.value)) + direction)
  tempo.dispatchEvent(new Event('input', { bubbles: true }))
})

tempoNumber.addEventListener('blur', () => {
  const value = Number(tempoNumber.value)
  if (!tempoNumber.value || !Number.isFinite(value)) {
    tempoNumber.value = tempo.value
    return
  }
  tempo.value = String(Math.max(40, Math.min(200, Math.round(value * 10) / 10)))
  tempo.dispatchEvent(new Event('input', { bubbles: true }))
})
tempoNumber.addEventListener('keydown', event => {
  if (event.key === 'Enter') tempoNumber.blur()
  if (event.key === 'Escape') { tempoNumber.value = tempo.value; tempoNumber.blur() }
})

keys.forEach((key, index) => {
  const option = document.createElement('option')
  option.value = String(index)
  option.textContent = `${key.name}(${index > 0 ? '+' : ''}${index})`
  keySelect.append(option)
})
const mixerKey = /** @type {HTMLInputElement} */ (document.querySelector('#mixer-key'))
const mixerKeyValue = /** @type {HTMLOutputElement} */ (document.querySelector('#mixer-key-value'))
const meterInput = /** @type {HTMLInputElement} */ (document.querySelector('#meter'))
const meterValue = /** @type {HTMLOutputElement} */ (document.querySelector('#meter-value'))
function refreshMeter() {
  meterInput.value = String(progression.beatsPerBar)
  meterValue.value = `${progression.beatsPerBar}/4`
  meterInput.setAttribute('aria-valuetext', `${progression.beatsPerBar}拍子`)
  meterInput.parentElement?.style.setProperty('--angle', `${(progression.beatsPerBar - 4) * 90}deg`)
}
refreshMeter()
function refreshMixerKey() {
  const pitch = Number(keySelect.value)
  if ((Number(mixerKey.value) % 12 + 12) % 12 !== pitch) {
    mixerKey.value = String(pitch > 6 ? pitch - 12 : pitch)
  }
  const semitones = Number(mixerKey.value)
  lastMixerTranspose = semitones
  const offsetLabel = `${semitones > 0 ? '+' : ''}${semitones}`
  mixerKeyValue.value = `${keys[pitch].name} (${offsetLabel})`
  mixerKey.setAttribute('aria-valuetext', `${keys[pitch].name} ${offsetLabel}`)
  mixerKey.parentElement?.style.setProperty('--angle', `${Number(mixerKey.value) * 11.25}deg`)
}
let lastMixerTranspose = Number(mixerKey.value)
mixerKey.addEventListener('input', () => {
  const requested = Number(mixerKey.value)
  const delta = requested - lastMixerTranspose
  if (!transposeStudioSong(delta)) mixerKey.value = String(lastMixerTranspose)
  refreshMixerKey()
})
/** @param {number} delta */
function transposeStudioSong(delta) {
  if (!delta) return true
  const feedback = document.getElementById('studio-song-status')
  if (studioEditor && !studioEditor.transposeMelody(delta)) {
    if (feedback) feedback.textContent = 'メロディが入力できる音域を超えるため、移調できません。'
    return false
  }
  if (feedback) feedback.textContent = ''
  const shift = (/** @type {number} */ key) => ((key+delta)%12+12)%12
  for (const section of progression.sections) {
    if (section.key !== undefined) section.key = shift(section.key)
  }
  for (const settings of Object.values(progression.barSettings)) {
    if (settings.key !== undefined) settings.key = shift(settings.key)
  }
  keySelect.value = String(shift(progression.key))
  keySelect.dispatchEvent(new Event('change',{bubbles:true}))
  return true
}
refreshMixerKey()
const melodyChordsRevision = ref(0)
function refreshLabels() {
  melodyChordsRevision.value++
  // Sections can grow from eight to sixteen bars, and older scores have only
  // four beat entries. Keep the UI's choice origins aligned with the score.
  progression.slots.forEach((chord, bar) => {
    qualityOrigins[bar] ??= []
    for (let beat = 0; beat < maxChordBeats; beat++) {
      qualityOrigins[bar][beat] ??= progression.beatSlots[bar]?.[beat] ?? chord
    }
  })
  sectionBars.value = progression.barCount()
  scorePage.value=Math.min(scorePage.value,Math.max(0,chordPages().length-1))
  referenceTrack.refreshLoopLength()
  refreshVisibleChordPage()
  refreshScoreStart()
  refreshHarmonyViews()
}

/** @param {number} bar */
function keyBeforeBar(bar) {
  return bar > 0 ? progression.keyForBar(bar - 1) : progression.sections[0].key ?? progression.key
}

/** @param {number} bar @param {number} key */
function barKeyLabel(bar, key) {
  const difference = (key - keyBeforeBar(bar) + 18) % 12 - 6
  return `${keys[key].name}(${difference > 0 ? '+' : ''}${difference})`
}

function refreshVisibleChordPage() {
  const page = chordPages()[scorePage.value]
  slotElements.forEach((element, bar) => {
    element.hidden = !page || bar < page.start || bar >= page.end
    if (element.hidden) return
    const meter = progression.chordBeatsForBar(bar)
    const settings = progression.barSettings[bar]
    element.classList.toggle('studio-skipped-chord-row', settings?.skip === true)
    const marker = element.querySelector('.bar-label')
    if (marker) {
      marker.textContent = settings?.sectionLabel ?? String(bar + 1)
      marker.classList.toggle('studio-section-label', !!settings?.sectionLabel)
      marker.setAttribute('aria-label', `${bar + 1}小節目${settings?.sectionLabel ? ` セクション ${settings.sectionLabel}` : ''}を再生開始位置にする`)
    }
    const bpm = /** @type {HTMLInputElement} */ (element.querySelector('.score-bar-tempo'))
    bpm.value = String(progression.bpmForBar(bar))
    bpm.title = 'BPMを入力。空欄で前のBPMを引き継ぐ'
    const meterSelect = /** @type {HTMLSelectElement} */ (element.querySelector('.score-bar-meter'))
    meterSelect.options[0].textContent = '前の拍子を引き継ぐ'
    const signature = progression.meterSignatureForBar(bar)
    meterSelect.options[0].hidden = settings?.meter === undefined
    meterSelect.value = String(signature)
    const key = progression.keyForBar(bar)
    const keyValue = /** @type {HTMLOutputElement} */ (element.querySelector('.score-bar-key-value'))
    keyValue.value = barKeyLabel(bar, key)
    element.style.setProperty('--beats-per-bar', String(meter))
    element.querySelectorAll('.beat-chord').forEach((cell, beat) => {
      cell.toggleAttribute('hidden', beat >= meter)
      if (beat < meter) updateChordCell(cell, bar, beat)
    })
  })
}

function refreshScoreStart() {
  const previous = document.querySelector('#chord-slots .bar-label[aria-pressed="true"]')
  const bar = playbackHeads.get(progression.selectedSection)
  const current = bar === undefined ? null : slotElements[Math.min(bar, progression.barCount() - 1)]?.querySelector('.bar-label')
  if (previous === current) return
  previous?.setAttribute('aria-pressed', 'false')
  current?.setAttribute('aria-pressed', 'true')
}

/** @param {number} bar @param {number} beat @param {HTMLSelectElement | null} [keepOptions] */
function refreshChordCell(bar, beat, keepOptions = null) {
  melodyChordsRevision.value++
  const cell = slotElements[bar].querySelectorAll('.beat-chord')[beat]
  if (cell) updateChordCell(cell, bar, beat, keepOptions)
  refreshHarmonyViews(bar === 0)
}

/** @param {Element} beatElement @param {number} bar @param {number} beat @param {HTMLSelectElement | null} [keepOptions] */
function updateChordCell(beatElement, bar, beat, keepOptions = null) {
  const mode = notationMode()
  const id = beat === 0 ? progression.slots[bar] : progression.beatSlots[bar][beat]
  const root = /** @type {HTMLSelectElement} */ (beatElement.querySelector('.root-select'))
  const barKey = progression.keyForBar(bar)
  const signature = `${barKey}:${mode}:${beat}`
  if (root.dataset.signature !== signature) {
    root.replaceChildren()
    if (beat > 0) {
      const empty = document.createElement('option')
      empty.value = ''
      empty.textContent = '（変更なし）'
      root.append(empty)
    }
    for (let pitch = 0; pitch < 12; pitch++) {
      const option = document.createElement('option')
      option.value = String(pitch)
      option.textContent = displayParts(changeRoot('C', pitch), barKey).main
      root.append(option)
    }
    root.dataset.signature = signature
  }
  root.value = id ? String(rootPitch(id)) : ''
  const rootDisplay = beatElement.querySelector('.root-display')
  if (rootDisplay) rootDisplay.textContent = id ? root.selectedOptions[0]?.textContent ?? '' : desktopApi ? '' : '＋'
  const quality = /** @type {HTMLSelectElement} */ (beatElement.querySelector('.quality-select'))
  const editButton=beatElement.querySelector('.score-chord-edit')
  editButton?.setAttribute('aria-label',`${bar+1}小節 ${beat+1}拍目：${id ? displayParts(id,barKey).main : '変更なし'}をPadで編集`)
  quality.hidden = !id
  beatElement.classList.toggle('is-empty', !id)
  if (!id) return
  const config = chordConfig(id)
  const display = displayParts(id, barKey)
  const padSlash = config.quality === 'slash' && config.extension.startsWith('pad_')
  if (padSlash && rootDisplay) rootDisplay.textContent = display.main
  if (padSlash) editButton?.setAttribute('aria-label', `${bar+1}小節 ${beat+1}拍目：${display.main}${display.suffix}をPadで編集`)
  const groupSignature = `${qualityOrigins[bar][beat]}|${id}`
  if (quality !== keepOptions && quality.dataset.origin !== groupSignature) {
    const groupedChoices = qualityGroups(qualityOrigins[bar][beat], id)
    quality.replaceChildren()
    for (const group of groupedChoices) {
      const optgroup = document.createElement('optgroup')
      optgroup.label = group.label
      for (const choice of group.options) {
        const option = document.createElement('option')
        option.value = choice.value
        option.textContent = choice.label
        optgroup.append(option)
      }
      quality.append(optgroup)
    }
    quality.dataset.origin = groupSignature
    quality.title = 'コードの響きを選択'
  }
  quality.value = `${config.quality}:${config.extension}`
  if (padSlash && !quality.selectedOptions.length) {
    const option = document.createElement('option')
    option.value = `${config.quality}:${config.extension}`
    option.textContent = display.suffix
    quality.append(option)
    quality.value = option.value
  }
  if (padSlash && quality.selectedOptions[0]) quality.selectedOptions[0].textContent = display.suffix
  const isMajor = quality.value === 'maj:none'
  quality.classList.toggle('is-major', isMajor)
  quality.classList.toggle('is-long', (quality.selectedOptions[0]?.textContent?.length ?? 0) > 5)
  quality.setAttribute('aria-label', `${bar + 1}小節 ${beat + 1}拍目の響き：${isMajor ? 'maj' : quality.selectedOptions[0]?.textContent || '選択'}`)
}

function refreshHarmonyViews(refreshBass = true) {
  if (!progression.running) {
    const bar = Math.max(0, Math.min(resumeMelodyBar, progression.barCount() - 1))
    const section = progression.songMode ? progression.songSectionAt(bar) : progression.selectedSection
    activeChord = progression.sections[section].slots[bar] ?? progression.slots[0]
    activeKey = progression.keyForBar(bar, section)
  }
  refreshMelody()
  if (refreshBass) refreshBassDetail()
  if (progressionStatus) progressionStatus.textContent = ''
}
notation.addEventListener('change', () => refreshLabels())
keySelect.addEventListener('change', () => {
  refreshMixerKey()
  progression.key = Number(keySelect.value)
  refreshLabels()
  buddyController?.harmonyChanged()
})
for (const [selector, step] of [['#key-down', -1], ['#key-up', 1]]) {
  document.querySelector(String(selector))?.addEventListener('click', () => {
    keySelect.value = String((Number(keySelect.value) + Number(step) + keys.length) % keys.length)
    keySelect.dispatchEvent(new Event('change', { bubbles: true }))
  })
}
updateTransport()

const chordRate = /** @type {HTMLSelectElement} */ (document.querySelector('#chord-rate'))
const chordRates = [1, 0.5, 2]
/** @type {Map<string, {preset:typeof presets[number],rate:number}>|undefined} */
let sectionPresetIndex

function matchSectionPreset() {
  if (!sectionPresetIndex) {
    sectionPresetIndex = new Map()
    for (const rate of chordRates) {
      for (const preset of presets) {
        if (rate === 2 && preset.modulation.some(Boolean)) continue
        const {slots, beatSlots, modulation} = arrangePreset(preset, rate)
        const signature = JSON.stringify([slots, beatSlots, modulation])
        if (!sectionPresetIndex.has(signature)) sectionPresetIndex.set(signature, {preset, rate})
      }
    }
  }
  return sectionPresetIndex.get(JSON.stringify([progression.slots, progression.beatSlots, progression.modulation]))
}

/** @param {typeof presets[number]} preset @param {number} rate */
function arrangePreset(preset, rate) {
  const slots = presetSlots(preset.id)
  const beatSlots = presetBeatSlots(preset.id)
  const modulation = [...preset.modulation]
  if (rate === 1) return { slots, beatSlots, modulation }

  const bars = Array.from({length: 8}, () => /** @type {(string | null)[]} */ ([null, null, null, null]))
  for (let bar = 0; bar < 8; bar++) {
    for (let beat = 0; beat < 4; beat++) {
      const chord = beatSlots[bar][beat] ?? (beat === 0 ? slots[bar] : null)
      if (!chord) continue
      const tick = Math.floor((bar * 4 + beat) / rate)
      if (rate === 0.5 && tick >= 32) break
      for (let offset = tick; offset < 32; offset += 32 / rate) {
        const row = bars[Math.floor(offset / 4)]
        row[offset % 4] ??= chord
      }
    }
  }
  let heldChord = slots[0]
  return {
    slots: bars.map(row => {
      const firstChord = row[0] ?? heldChord
      heldChord = row.slice().reverse().find(chord => chord !== null) ?? heldChord
      return firstChord
    }),
    beatSlots: bars.map(row => [null, ...row.slice(1)]),
    modulation: modulation.map((_, pair) => modulation[Math.floor(pair * rate)] ?? 0),
  }
}

/** @param {string} id */
function applyPreset(id) {
  const selected = presets.find((item) => item.id === id)
  if (!selected) return
  chordRate.disabled = false
  const double = /** @type {HTMLOptionElement} */ (chordRate.options[2])
  double.disabled = selected.modulation.some(Boolean)
  if (double.disabled && chordRate.value === '2') chordRate.value = '1'
  const {slots, beatSlots, modulation} = arrangePreset(selected, Number(chordRate.value))
  progression.modulation = modulation
  while (slots.length < progression.slots.length) {
    slots.push(...slots)
    beatSlots.push(...beatSlots.map(row => [...row]))
    modulation.push(...modulation)
  }
  progression.slots = slots
  progression.clearBeatSlots()
  progression.beatSlots = beatSlots
  qualityOrigins.splice(0, qualityOrigins.length, ...progression.slots.map((chord, bar) =>
    progression.beatSlots[bar].map((change) => change ?? chord),
  ))
  refreshLabels()
}
presetSelect.addEventListener('change', () => {
  if (!presets.some(item => item.id === presetSelect.value)) return
  applyPreset(presetSelect.value)
  buddyController?.harmonyChanged()
})
chordRate.addEventListener('change', () => {
  applyPreset(selectedPreset.value)
  buddyController?.harmonyChanged()
})
/** @param {string} chord @param {number} [key] */
function displayParts(chord, key = progression.key) {
  const mode =
    notationMode() === 'roman'
      ? 'roman'
      : notationMode() === 'chord'
        ? 'chord'
        : 'number'
  return displayChordParts(chord, key, mode)
}
refreshLabels()

const rhythmSelect = /** @type {HTMLSelectElement} */ (
  document.querySelector('#rhythm-pattern')
)
/** @type {Map<string, HTMLOptGroupElement>} */
const rhythmGroups = new Map()
for (const pattern of rhythmPatterns) {
  const option = document.createElement('option')
  option.value = pattern.id
  option.textContent = pattern.label
  if (!pattern.group) rhythmSelect.append(option)
  else {
    let group = rhythmGroups.get(pattern.group)
    if (!group) {
      group = document.createElement('optgroup')
      group.label = pattern.group
      rhythmGroups.set(pattern.group, group)
      rhythmSelect.append(group)
    }
    group.append(option)
  }
}
rhythmSelect.value = progression.rhythm
partSettings.bind(rhythmSelect, () => {
  if (rhythmSelect.value === 'reference') return
  const captured = progression.sections[progression.selectedSection].performance
  if (captured) delete captured.drums
  syncCapturedChoices()
  progression.drumSteps = null
  progression.rhythm = rhythmSelect.value
  renderDrumSteps()
  if (rhythmSelect.value === 'off') drums.silence()
})

const timbreSelect = /** @type {HTMLSelectElement} */ (
  document.querySelector('#chord-timbre')
)
for (const timbre of timbres) {
  const option = document.createElement('option')
  option.value = timbre.id
  option.textContent = timbre.label
  timbreSelect.append(option)
}
const melodyTimbre = /** @type {HTMLSelectElement} */ (document.querySelector('#melody-timbre'))
for (const [index, timbre] of melodyTimbres.entries()) {
  const option = document.createElement('option')
  option.value = timbre.id
  option.textContent = `${String(index + 1).padStart(2, '0')}: ${timbre.label}`
  melodyTimbre.append(option)
}
melodyTimbre.value = instrument.timbre
partSettings.bind(melodyTimbre, () => { instrument.setTimbre(melodyTimbre.value); buddyController?.timbreChanged(); document.dispatchEvent(new Event('melody-timbre-change')) })
timbreSelect.value = chordInstrument.timbre
partSettings.bind(timbreSelect, () =>
  chordInstrument.setTimbre(timbreSelect.value),
)
const backingSelect = /** @type {HTMLSelectElement} */ (
  document.querySelector('#chord-backing')
)
for (const pattern of chordBackingPatterns) {
  const option = document.createElement('option')
  option.value = pattern.id
  option.textContent = pattern.label
  option.hidden = ['bass-chord','cutting','strum'].includes(pattern.id)
  backingSelect.append(option)
}
backingSelect.value = progression.backing
partSettings.bind(backingSelect, () => {
  progression.backing = backingSelect.value
  melodyChordsRevision.value++
})

const swing = /** @type {HTMLInputElement} */ (document.querySelector('#swing'))
const bassTimbre = /** @type {HTMLSelectElement} */ (
  document.querySelector('#bass-timbre')
)
genreSelect.addEventListener('change', () => {
  const genre = genres.find((item) => item.id === genreSelect.value)
  if (!genre || restoringArrangementStyle) return
  const section = progression.sections[progression.selectedSection]
  const primary = progression.sections[0]
  if (progression.songMode && section !== primary && genre.id === primary.style) {
    if (!section.style) return
    delete section.style
    delete section.partSettings
    delete section.useStylePatterns
    delete section.bpm
    applySectionSound(progression.selectedSection)
    refreshSectionView(progression.selectedSection, false)
    return
  }
  if (progression.songMode && genre.id === section.style) return
  const presetId = genreProgressions[/** @type {keyof typeof genreProgressions} */ (genre.id)]
  const recommended = presets.find(item => item.id === presetId)
  if (recommended && !referenceView.filename && !progression.songMode) {
    setPreset(recommended.id)
    applyPreset(recommended.id)
  }
  if (!progression.songMode) delete progression.sections[progression.selectedSection].performance
  delete progression.sections[progression.selectedSection].backingSteps
  backingEditorRevision.value++
  syncCapturedChoices()
  progression.sections[progression.selectedSection].style = genre.id
  if (progression.songMode) progression.sections[progression.selectedSection].useStylePatterns = true
  sectionContextRevision.value++
  queueMicrotask(()=>refreshSectionControls())
  progression.genre = genre.id
  partSettings.apply(bassPattern, genre.bassPattern)
  partSettings.apply(rhythmSelect, genre.rhythm)
  setOrnamentStyle(genre.id)
  if (progression.songMode) progression.sections[progression.selectedSection].bpm = genre.bpm
  else if (!referenceView.filename) progression.bpm = genre.bpm
  progression.swing = 0
  partSettings.apply(bassTimbre, genre.bass)
  partSettings.apply(drumTimbre, genre.drum)
  partSettings.apply(backingSelect, genre.backing === 'bass-chord' ? 'quarters' : genre.backing)
  partSettings.apply(melodyTimbre, melodyTimbreFor(genre.melody))
  partSettings.apply(melodyMode, melodyMode.value)
  partSettings.apply(timbreSelect, genre.chord)
  if (!referenceView.filename && !progression.songMode) tempo.value = String(genre.bpm)
  swing.value = '0'
  tempoNumber.value = tempo.value
  renderSwing()
  buddyController?.styleChanged()
  rememberSectionParts()
  if (!referenceView.filename && melodyPlayhead && !progression.running) seekMelodyBar(progression.sections[progression.selectedSection].startBar ?? 0)
})
partSettings.bind(bassTimbre, () => {
  bass.timbre = bassTimbre.value
  updatePartIcons()
})
let jazzSwingOriginal = /** @type {number | undefined} */ (undefined)
/** @param {boolean} enabled */
function setJazzSwing(enabled) {
  if (enabled && jazzSwingOriginal === undefined) jazzSwingOriginal = Number(swing.value)
  else if (!enabled && jazzSwingOriginal !== undefined) { swing.value = String(jazzSwingOriginal); jazzSwingOriginal = undefined }
  if (enabled) swing.value = '100'
  swing.dispatchEvent(new Event('input', {bubbles:true}))
}
swing.addEventListener('input', () => {
  if (jazzSwingOriginal !== undefined) swing.value = '100'
  progression.swing = Number(swing.value)
  renderSwing()
})
document.querySelector('#swing-toggle')?.addEventListener('click', () => {
  swing.value = Number(swing.value) > 0 ? '0' : '100'
  swing.dispatchEvent(new Event('input', {bubbles:true}))
})
function renderSwing() {
  refreshBassDetail()
  const output = document.querySelector('#swing-value')
  if (output) output.textContent = `${swing.value}%`
  document.querySelector('#swing-toggle')?.setAttribute('aria-pressed', String(Number(swing.value) > 0))
}

const ornamentTracks = ['bell', 'pluck', 'phrase', 'fx'].map((id, index) => ({
  id, pattern: ['sparkle-even', 'pluck-gaps', 'strings-lift', 'transition'][index],
  voice: new OrnamentPlayer(id, chordInstrument),
}))
progression.ornaments = ornamentTracks.filter(track => track.id !== 'fx')
const setOrnamentStyle = mountOrnaments(ornamentTracks, partSettings)

const mixParts = [
  { part: drums, volume: 0.35 }, { part: bass, volume: 0.5 },
  { part: chordInstrument, volume: 0.4 }, { part: instrument, volume: 0.4 },
  ...ornamentTracks.map(track => ({part: track.voice, volume: .24})),
  {part: referenceTrack, volume: .25},
]
const mixer = createPartMixer(mixParts)
bindKnobDrag(mixerKey, .12)
bindKnobDrag(meterInput, .025)

for (const input of [tempo, swing]) {
  const knob = document.createElement('span')
  knob.className = 'volume-knob timing-knob'
  const cap = document.createElement('span')
  cap.setAttribute('aria-hidden', 'true')
  input.before(knob)
  knob.append(input, cap)
  const refresh = () => {
    const ratio = (input.valueAsNumber - Number(input.min)) / (Number(input.max) - Number(input.min))
    knob.style.setProperty('--angle', `${-135 + ratio * 270}deg`)
  }
  input.addEventListener('input', refresh)
  document.getElementById('genre')?.addEventListener('change', refresh)
  if(input === tempo) bindTempoKnob(input)
  else bindKnobDrag(input, .5)
  refresh()
}

for (const [index, id] of ['drum', 'bass', 'chord', 'melody', 'bell', 'pluck', 'phrase', 'fx', 'reference'].entries()) {
  const volume = /** @type {HTMLInputElement} */ (document.querySelector(`#${id}-volume`))
  const renderVolume = () => {
    mixer.setVolume(index, Number(volume.value) / 100)
    volume.parentElement?.style.setProperty('--angle', `${-135 + Number(volume.value) * 2.7}deg`)
  }
  volume.addEventListener('input', renderVolume)
  bindKnobDrag(volume, .5)
  renderVolume()
  for (const mode of ['mute', 'solo']) {
    const toggle = mode === 'mute' ? mixer.toggleMute : mixer.toggleSolo
    const button = /** @type {HTMLButtonElement} */ (document.querySelector(`#${id}-${mode}`))
    button.addEventListener('click', () => button.setAttribute('aria-pressed', String(toggle(index))))
  }
}

const bassPattern = /** @type {HTMLSelectElement} */ (
  document.querySelector('#bass-pattern')
)
partSettings.bind(bassPattern, () => {
  if (bassPattern.value === 'reference') return
  const captured = progression.sections[progression.selectedSection].performance
  if (captured) delete captured.bass
  syncCapturedChoices()
  progression.bassPattern = bassPattern.value
  melodyChordsRevision.value++
  if (bassPattern.value === 'off') bass.silence()
  refreshBassDetail()
})
const drumTimbre = /** @type {HTMLSelectElement} */ (
  document.querySelector('#drum-timbre')
)
/** @typedef {{id:string, name:string, samples:{id:number,label:string,file:string}[], skipped:number, bundled?:boolean}} DrumKit */
/** @type {DrumKit[]} */
let drumKits = []
let drumKitGeneration = 0
let drumKitCatalogGeneration = 0
async function refreshDrumKits() {
  const ticket = ++drumKitCatalogGeneration
  try {
    /** @type {DrumKit[]} */
    let localKits = []
    try {
      localKits = await loadLocalDrumKits()
    } catch {
      // Bundled kits also work with static hosting.
    }
    const kits = [
      ...bundledDrumKits.map(kit => ({...kit, bundled:true})),
      ...localKits.filter(kit => !bundledDrumKits.some(bundled => bundled.id === kit.id)),
    ]
    if (ticket !== drumKitCatalogGeneration) return
    const previous = drumTimbre.value
    drumKits = kits
    for (const option of Array.from(drumTimbre.options)) if (option.dataset.drumKit !== undefined) option.remove()
    const alreadyNumbered = /^\d+: /.test(drumTimbre.options[0]?.textContent ?? '')
    for (const [index, kit] of kits.entries()) {
      const option = document.createElement('option')
      option.value = 'sample:' + kit.id
      option.dataset.drumKit = ''
      const label = kit.name.replace(/^(\d+)[_ -]+/, '')
      option.textContent = alreadyNumbered ? `${String(index + 4).padStart(2, '0')}: ${label}` : label
      drumTimbre.append(option)
    }
    if (previous.startsWith('sample:') && !kits.some(kit => 'sample:' + kit.id === previous)) {
      const unavailable = document.createElement('option')
      unavailable.value = previous
      unavailable.dataset.drumKit = ''
      unavailable.disabled = true
      unavailable.textContent = previous.slice(7) + '（見つかりません）'
      drumTimbre.append(unavailable)
      if (progressionStatus) progressionStatus.textContent = 'ドラムキットが見つかりません: ' + previous.slice(7)
    }
    if (Array.from(drumTimbre.options).some(option => option.value === previous)) drumTimbre.value = previous
    drumTimbre.dispatchEvent(new Event('part-sync', {bubbles:true}))
  } catch {
    // The app can also run as a static site without local sample access.
  }
}

function selectDrumTimbre() {
  const selected = drumTimbre.value
  const ticket = ++drumKitGeneration
  const kit = drumKits.find(item => 'sample:' + item.id === selected)
  if (!kit) {
    drums.samplesEnabled = false
    drums.sampleReady = Promise.resolve()
    drumPadNames.value = {}
    drumPadTypes.value = {}
    drumPadState.value = {status:'ready', samples:null}
    drums.timbre = selected
    updatePartIcons()
    return
  }
  drums.samplesEnabled = true
  drumPadState.value = {status:'loading', samples:kit.samples.map(sample => sample.id)}
  drums.samples.clear()
  drumPadNames.value = Object.fromEntries(kit.samples.map(sample => [sample.id, sample.label]))
  drumPadTypes.value = Object.fromEntries(kit.samples.map(sample => [sample.id, drumPadType(sample.label + ' ' + sample.file)]))
  const context = audioContext()
  drums.sampleReady = Promise.all(kit.samples.map(async sample => {
    const bytes = await loadDrumSample(kit, sample.file)
    const header = new TextDecoder()
    if (header.decode(bytes.slice(0,4)) !== 'RIFF' || header.decode(bytes.slice(8,12)) !== 'WAVE')
      throw new Error('WAV形式を確認してください')
    const buffer = await context.decodeAudioData(bytes)
    if (buffer.duration > 5 || buffer.numberOfChannels > 2) throw new Error('WAVは5秒以下のモノラルまたはステレオにしてください')
    return [sample.id, buffer]
  })).then(entries => {
    if (ticket !== drumKitGeneration) return
    drums.samples = new Map(/** @type {[number,AudioBuffer][]} */ (entries))
    drumPadState.value = {status:'ready', samples:kit.samples.map(sample => sample.id)}
    if (progressionStatus) progressionStatus.textContent = kit.skipped ? '8個を超えるWAVは読み込んでいません' : ''
  }).catch(error => {
    if (ticket !== drumKitGeneration) return
    drumPadState.value = {status:'error', samples:kit.samples.map(sample => sample.id)}
    if (progressionStatus) progressionStatus.textContent = kit.name + 'を読み込めませんでした: ' + String(error)
  })
  updatePartIcons()
}
await refreshDrumKits()
partSettings.bind(drumTimbre, selectDrumTimbre)
window.addEventListener('focus', () => { void refreshDrumKits() })


const wholeScorePanel=document.getElementById('detail-chord')
if(wholeScorePanel){wholeScorePanel.classList.add('whole-song-score');document.querySelector('main')?.append(wholeScorePanel)}
const workspace = /** @type {HTMLElement} */ (document.querySelector('main'))
for (const input of Array.from(document.querySelectorAll('input[name="workspace-view"]'))) input.addEventListener('change', () => {
  const view=/** @type {HTMLInputElement} */ (input).value
  if(view!=='score')document.querySelector('.score-pad-dock:not([hidden]) .close')?.dispatchEvent(new MouseEvent('click',{bubbles:true}))
  workspace.dataset.workspaceView = view
  document.querySelector('.mixer-score-link')?.setAttribute('aria-pressed', String(view === 'score'))
  if (view === 'score') {
    if (scorePage.value < 0) scorePage.value = 0
    document.querySelectorAll('#track-grid .track-select:not(.mixer-score-link)').forEach(button => button.setAttribute('aria-pressed', 'false'))
  }
  document.dispatchEvent(new Event('resize'))
})
mountScoreContext({progression, sectionContextRevision, playingSection, editingSection, meterInput, tempo})
const backingDetail = createBackingDetail(progression, editingSection, meterInput, refreshLabels)
const backingEditorRevision = backingDetail.revision
document.addEventListener('reference-loaded', () => {
  progression.stop()
  progression.loopSong = false
  playbackHeads.clear()
  waveformStartBeats.clear()
  seekMelodyBar(0)
  const view=/** @type {HTMLInputElement|null} */(document.querySelector('input[name="workspace-view"][value="mixer"]'))
  if(view){view.checked=true;view.dispatchEvent(new Event('change',{bubbles:true}))}
  // Use the existing mixer and panel actions so visible and audio state agree.
  rhythmSelect.value = 'four'
  rhythmSelect.dispatchEvent(new Event('change', {bubbles:true}))
  rhythmSelect.dispatchEvent(new Event('part-sync'))
  for (const [id, pressed] of [['reference-mute', 'true'], ['reference-solo', 'false'], ['drum-mute', 'true'], ['drum-solo', 'false']]) {
    const button = document.getElementById(id)
    if (button?.getAttribute('aria-pressed') === pressed) button.click()
  }
  document.querySelector('.track-select[data-track="reference"]')?.dispatchEvent(new MouseEvent('click', {bubbles:true}))
})
document.addEventListener('reference-removed', () => {
  progression.loopSong = true
  const solo = document.getElementById('reference-solo')
  if (solo?.getAttribute('aria-pressed') === 'true') solo.click()
})
const chordStripActive = ref(false)
const backingPaletteActive = ref(false)
const {updateQuickMixer, syncBackingPad, clearAccompanimentPads, trackGrid, showPadHit} = mountQuickMixer({
  progression, mixer, workspace, genreSelect, keySelect, bass, chordPreviewActive:chordStripActive, playAccompanimentPad, previewChord, togglePlayback: () => startButton.click(), animatePartChange: button => animatePartChange(button),
})
const chordPreviewButton = document.querySelector('.studio-chord-preview-link')
const melodyPreviewPanel = document.getElementById('detail-melody')
const chordClipboardRevision = ref(0)
/** @type {ReturnType<NonNullable<typeof studioEditor>['exportPage']>|null} */
let copiedBackingPage = null
/** @type {{value:{bar:number,beat:number,cells:{bar:number,beat:number}[],label:string|null}|null}} */
const chordStripTarget = ref(null)
function closeChordPreview() {
  if (!workspace.dataset.studioChordPreview) return
  delete workspace.dataset.studioChordPreview
  chordPreviewButton?.setAttribute('aria-pressed', 'false')
  chordStripActive.value = false
  backingPaletteActive.value = false
  studioChordPad.placeIn(null)
}
trackGrid.addEventListener('click', event => {
  const button = event.target instanceof Element ? event.target.closest('.track-select') : null
  if (button && button !== chordPreviewButton) closeChordPreview()
}, true)
workspace.addEventListener('change', event => {
  if (event.target instanceof HTMLInputElement && event.target.name === 'workspace-view') closeChordPreview()
})
chordPreviewButton?.addEventListener('click', () => {
  const melodyButton = /** @type {HTMLButtonElement|null} */ (trackGrid.querySelector('[data-track="melody"].track-select'))
  const palette = melodyPreviewPanel?.querySelector('.studio-chord-palette-host')
  if (!melodyButton || !palette) return
  const wasActive = chordStripActive.value
  melodyButton.click()
  if (wasActive) return
  melodyButton.setAttribute('aria-pressed', 'false')
  workspace.dataset.studioChordPreview = 'true'
  chordPreviewButton.setAttribute('aria-pressed', 'true')
  chordStripActive.value = true
  studioChordPad.placeIn(palette)
})
// A click on the staff can activate backing input before the double-click arrives.
melodyPreviewPanel?.addEventListener('dblclick', event => {
  if (!chordStripActive.value || !(event.target instanceof Element)) return
  if (!event.target.closest('.arrange-staff') || event.target.closest('.arrange-chord-strip')) return
  const melodyButton = /** @type {HTMLButtonElement|null} */ (trackGrid.querySelector('[data-track="melody"].track-select'))
  melodyButton?.click()
})
progression.onPadHit = showPadHit
trackGrid.addEventListener('click', event => {
  if (event.target instanceof Element && event.target.closest('[data-track="drums"]')) void refreshDrumKits()
})
/** @param {'drums'|'bass'|'chord'} part @param {number} index @param {boolean} [record] */
async function playAccompanimentPad(part, index, record = true) {
  if (part === 'drums' && !drumPadPlayable(index)) return
  if (part === 'drums' && record) studioAccompanimentEditors.drums?.recordStep([index])
  if (part === 'chord') {
    const bar = index % progression.barCount()
    await previewChord(bar, 0, progression.slots[bar])
    return
  }
  const generation = padPlaybackGeneration
  const request = part === 'drums' && !record ? ++drumPreviewRequest : undefined
  const samples = part === 'drums' ? drums.sampleReady : undefined
  const active = () => generation === padPlaybackGeneration &&
    (request === undefined || request === drumPreviewRequest) &&
    (part !== 'drums' || samples === drums.sampleReady)
  try {
    await chordInstrument.ready()
    await samples
    const context = chordInstrument.context
    if (!active() || context?.state !== 'running') return
    const time = context.currentTime + .01
    if (part === 'drums') drums.hitPadAt(index, time, .85)
    else bass.playAt(bassPadNotes[index], time, .35, .85)
  } catch (error) {
    if (active() && progressionStatus) progressionStatus.textContent = String(error)
  }
}

const updatePartIcons = mountPartIcons(drumTimbre, bassTimbre)

function renderDrumSteps() {
  drumGrid.hits.value = progression.drumSteps ?? progression.drumHits()
}

const setChordMonitor = mountChordMonitor()
/** @param {number} bar @param {string} chord @param {number} beat @param {number} [section] */
function updateChordMonitor(bar, chord, beat, section = progression.selectedSection) {
  let chordBeat = Math.floor(beat)
  while (chordBeat > 0 && !progression.sections[section].beatSlots[bar][chordBeat]) chordBeat--
  const root = (rootPitch(chord) + progression.keyForBar(bar, section) + 12) % 12
  setChordMonitor(progression.notesForBar(chord, bar, chordBeat, section), root)
}
updateChordMonitor(0, progression.slots[0], 0)

for (const [selector, name] of [
  ['.drum-controls', 'drum'], ['.bass-controls', 'bass'], ['.chord-sound-controls', 'chord'], ['.melody-controls', 'melody'],
  ...['bell', 'pluck', 'phrase', 'fx'].map(id => [`#${id}-volume`, id]),
]) {
  const item = document.querySelector(selector)
  const mix = item?.closest('.part-mix') || item?.querySelector('.part-mix')
  if (!mix) continue
  const meter = document.createElement('span')
  meter.className = 'channel-meter'
  meter.setAttribute('data-channel-meter', name)
  meter.setAttribute('aria-hidden', 'true')
  for (let step = 0; step < 8; step++) {
    const segment = document.createElement('i')
    segment.style.setProperty('--step', String(step))
    meter.append(segment)
  }
  mix.append(meter)
}
for (const select of [rhythmSelect, bassPattern]) {
  const option = document.createElement('option')
  option.value = 'reference'
  option.textContent = '原曲から抽出'
  select.append(option)
}
mountPartSteppers()
function syncCapturedChoices() {
  const captured = progression.sections[progression.selectedSection].performance
  for (const [select, available] of /** @type {[HTMLSelectElement,boolean][]} */ ([[rhythmSelect, !!captured?.drums], [bassPattern, !!captured?.bass]])) {
    const option = select.querySelector('option[value="reference"]')
    if (option instanceof HTMLOptionElement) option.disabled = !available
    select.dispatchEvent(new Event('part-sync'))
  }
}
syncCapturedChoices()

const {animatePartChange, refreshBuddyLook} = mountBuddyFeedback({
  genreSelect, presetSelect, status, progressionStatus, startButton, trackGrid,
  running: () => progression.running,
})

mountMobileScoreTools()

// Call-and-response shares the main pads, note palette and transport.
import { mountBuddy } from './buddy.js'
import { mountKeyboard, mountMidiInput, createMagicVoice, pianoNotes, pianoKey } from './keyboard.js'
const magicVoice=createMagicVoice({
  enabled:()=>document.querySelector('#piano-keys')?.getAttribute('data-magic')==='true',
  bpm:()=>progression.bpm,
  resolve:midi=>{
    const degree=(midi-activeKey+120)%12
    if(![1,3,5,6,8,10,11].includes(degree)||melodyRole(midi,activeChord,activeKey).category==='chord')return midi
    const candidates=[midi-1,midi+1,midi-2,midi+2].filter(note=>note>=0&&note<=127&&melodyRole(note,activeChord,activeKey).category==='chord')
    return candidates[0] ?? midi
  },
  attack:(midi,glide,screen)=>{if(buddyController?.active)buddyController.attackMidi(midi,glide,screen);else{recordManualMatch(midi);instrument.attack(midi,glide);lastMelodyMidi=midi;lastMelodyDegree=melodyRole(midi,activeChord,activeKey).degree;refreshMelody()}},
  release:midi=>{if(buddyController?.active)buddyController.releaseMidi(midi);else instrument.release(midi)},
})
window.addEventListener('blur',()=>magicVoice.stop())
document.addEventListener('melody-keyboard-change',()=>magicVoice.stop())
document.addEventListener('visibilitychange',()=>{if(document.hidden)magicVoice.stop()})
mountKeyboard({
  bass: () => instrument.timbre.startsWith('lead-bass-'),
  key: () => activeKey,
  ready: () => instrument.ready(),
  attack:(midi,glide)=>magicVoice.attack(midi,glide,true),
  release:midi=>magicVoice.release(midi),
  stop: () => { buddyController?.stop();instrument.silence() },
  onError: error => { if(status)status.textContent=error instanceof Error?error.message:'音を再生できませんでした。' },
})
refreshMelody()
const {element: melodyVoiceLabel} = mountMelodyVoiceChoice(melodyTimbre)
document.querySelector('.melody-heading')?.after(melodyVoiceLabel)
/** MIDI notes retain their original destination until note-off, even if the selected part changes. */
let midiPart = 'melody'
/** @type {Map<number,string>} */
const midiDestinations = new Map()
document.querySelector('#track-grid')?.addEventListener('click', event => {
  const button = event.target instanceof Element ? event.target.closest('.track-select[data-track]') : null
  const part = button instanceof HTMLElement ? button.dataset.track : undefined
  if (part && part !== 'melody') for (const index of heldPads.keys()) releasePad(index)
  if (part && ['melody','bass','drums','chord'].includes(part)) midiPart = part
})
function voicingMidiFrame() {
  const frame = document.querySelector('iframe[title="コード入力Pad"]')
  return frame instanceof HTMLIFrameElement && document.querySelector('.pad-voicing-overlay[open]') ? frame : null
}
/** @type {Map<number, HTMLIFrameElement>} */
const voicingMidiNotes = new Map()
function studioMidiChordTarget() {
  return desktopApi && chordStripActive.value && !backingPaletteActive.value &&
    !document.querySelector('dialog[open]') && studioChordPad.acceptsMidiChord() ? chordStripTarget.value : null
}
/** @type {{target:NonNullable<ReturnType<typeof studioMidiChordTarget>>, section:number, key:number, notes:Set<number>, timer:ReturnType<typeof setTimeout>} | undefined} */
let pendingMidiChord
function cancelStudioMidiChord() {
  clearTimeout(pendingMidiChord?.timer)
  pendingMidiChord = undefined
}
window.addEventListener('blur', cancelStudioMidiChord)
window.addEventListener('pagehide', cancelStudioMidiChord)

/** @param {number} midi */
function captureStudioMidiChord(midi) {
  const target = studioMidiChordTarget()
  if (!target) return false
  const section = progression.selectedSection
  const key = progression.keyForBar(target.bar)
  if (pendingMidiChord?.target !== target || pendingMidiChord.section !== section || pendingMidiChord.key !== key) {
    cancelStudioMidiChord()
    pendingMidiChord = {target, section, key, notes:new Set(), timer:setTimeout(() => {
      const capture = pendingMidiChord
      pendingMidiChord = undefined
      if (!capture || studioMidiChordTarget() !== target || progression.selectedSection !== section ||
          progression.keyForBar(target.bar) !== key) return
      const chord = chordFromMidi([...capture.notes], key)
      if (chord) studioChordPad.applyMidiChord(chord)
    }, 120)}
  }
  pendingMidiChord.notes.add(midi)
  return true
}
const midiInput = mountMidiInput({
  transpose:()=> !voicingMidiFrame() && !studioMidiChordTarget() && document.body.dataset.appMode === 'free' && workspace.dataset.workspaceView !== 'mixer' && midiPart==='melody' && document.querySelector('#piano-keys')?.getAttribute('data-magic')==='true'?activeKey:0,
  bend:value=>{ if(document.body.dataset.appMode !== 'free')return; if(midiPart==='melody')instrument.setPitchBend(value); else if(midiPart==='chord')chordInstrument.setPitchBend(value); else if(midiPart==='bass')bass.setPitchBend(value); else if(midiPart==='drums')drums.setPitchBend(value) },
  modulation:value=>{if(document.body.dataset.appMode !== 'free')return;if(midiPart==='melody'){instrument.setModulation(value);buddyController?.rememberModulation(value)}else if(midiPart==='bass')bass.setModulation(value)},
  ready: async () => { await Promise.all([instrument.ready(), chordInstrument.ready()]) },
  attack:(midi,receivedAt)=>{
    const frame = voicingMidiFrame()
    if (frame) {
      voicingMidiNotes.set(midi,frame)
      frame.contentWindow?.dispatchEvent(new CustomEvent('oto-voicing',{detail:{type:'oto-voicing-note',midi,down:true}}))
      if (chordInstrument.engine && chordInstrument.context?.state === 'running') chordInstrument.attack(midi)
      else {
        void chordInstrument.ready().then(()=>{
          if(voicingMidiNotes.get(midi)===frame)chordInstrument.attack(midi)
        }).catch(()=>{})
      }
      return
    }
    if(document.body.dataset.appMode !== 'free')return
    if (captureStudioMidiChord(midi)) return
    const part=midiPart
    if (part === 'melody' && !workspace.dataset.studioChordPreview && workspace.dataset.workspaceView === 'mixer' && workspace.dataset.mixerPart === 'melody' && studioEditor) {
      midiDestinations.set(midi, 'studio-melody')
      studioEditor.midiAttack(midi,receivedAt)
      return
    }
    if (workspace.dataset.workspaceView === 'mixer' && workspace.dataset.mixerPart === 'bass' && studioBassEditor) {
      midiDestinations.set(midi, 'studio-bass')
      studioBassEditor.midiAttack(midi,receivedAt)
      return
    }
    midiDestinations.set(midi,part)
    if(part==='melody') magicVoice.attack(midi)
    else if(part==='chord') chordInstrument.attack(midi)
    else if(part==='bass') {const time=chordInstrument.context?.currentTime;if(time!==undefined)bass.playAt(midi,time+.01,.5,.8)}
    else {
      const gm = /** @type {Record<number,number>} */ ({35:0,36:0,38:1,40:1,42:2,44:2,46:3,41:4,43:4,45:4,47:6,48:6,50:6,49:7,51:5})
      const index=gm[midi] ?? ((midi%8)+8)%8
      if (workspace.dataset.workspaceView === 'mixer' && workspace.dataset.mixerPart === 'drums') {
        void playAccompanimentPad('drums', index)
        return
      }
      const time=chordInstrument.context?.currentTime
      if(time!==undefined)drums.hitPadAt(index,time+.01,.85)
    }
  },
  release:(midi,receivedAt)=>{const frame=voicingMidiNotes.get(midi);if(frame){voicingMidiNotes.delete(midi);chordInstrument.release(midi);frame.contentWindow?.dispatchEvent(new CustomEvent('oto-voicing',{detail:{type:'oto-voicing-note',midi,down:false}}));return}const part=midiDestinations.get(midi);midiDestinations.delete(midi);if(part==='studio-melody')studioEditor?.midiRelease(midi,receivedAt);else if(part==='studio-bass')studioBassEditor?.midiRelease(midi,receivedAt);else if(part==='melody')magicVoice.release(midi);else if(part==='chord')chordInstrument.release(midi)},
})
document.addEventListener('oto-pad-input',event=>{
  const frame = event.target
  if (!(frame instanceof HTMLIFrameElement) || frame.title !== 'コード入力Pad') return
  const type = /** @type {CustomEvent} */(event).detail?.type
  if (type === 'oto-voicing-close') {
    for (const [midi, owner] of voicingMidiNotes) {
      if (owner !== frame) continue
      chordInstrument.release(midi)
      voicingMidiNotes.delete(midi)
    }
    return
  }
  if (frame !== voicingMidiFrame()) return
  if (type === 'oto-voicing-open') {
    void chordInstrument.ready().catch(()=>{})
    if (!desktopApi) return
  } else if (type !== 'oto-voicing-connect') return
  /** @param {string} message */
  const reply = message=>frame.contentWindow?.dispatchEvent(new CustomEvent('oto-voicing',{detail:{type:'oto-voicing-status',message}}))
  void midiInput.connect().then(reply,()=>reply('MIDIに接続できませんでした。'))
})
buddyController = mountBuddy({
  progression, instrument, drums,
  getNotes: () => playableNotes,
  refreshTransport: updateTransport,
  onModeChange: mode => {
    const preset = mode === 'preset'
    const presetChanged = progression.presetMelody !== preset
    if (presetChanged) instrument.silence()
    progression.presetMelody = preset
    melodyMode.value = ['pc', 'you'].includes(mode) ? 'session' : mode
    melodyMode.dispatchEvent(new Event('part-sync'))
    if (presetChanged) rememberSectionParts()
  },
  onPlayStyleChange: style => setJazzSwing(style === 'jazz'),
  notesAt: (bar, beat, absoluteBar) => {
    const {section, bar:localBar} = progression.positionAt(absoluteBar)
    bar = localBar
    const {slots, beatSlots} = progression.sections[section]
    let chord = slots[bar]
    for (let i = 1; i <= Math.min(progression.chordBeatsForBar(bar) - 1, Math.floor(beat / progression.chordBeatLength(bar))); i++) chord = beatSlots[bar]?.[i] ?? chord
    // Otto follows the sounding harmony, independently of the human keyboard view.
    const key = progression.keyForBar(bar, section)
    const scalePitches = new Set(melodyPalette(key, chord, key, 'key').map(note => note.midi % 12))
    const palette = melodyPalette(key, chord, key, 'chord')
      .filter(note => !note.clash && (note.category === 'chord' || scalePitches.has(note.midi % 12)))
    return palette.flatMap(note => Array.from({length:8}, (_,octave) => 24 + octave * 12 + ((note.midi % 12 + 12) % 12))
      .filter(midi => midi <= 108)
      .map(midi => ({...note,midi,...melodyRole(midi,chord,key)})))
      .filter((note,index,all) => all.findIndex(other => other.midi === note.midi) === index)
      .sort((a,b) => a.midi-b.midi)
  },
  reportNote: midi => {
    showHumanPlaying()
    lastMelodyMidi = midi
    lastMelodyDegree = melodyRole(midi, activeChord, activeKey).degree
    refreshMelody()
  },
  reveal: () => {
    /** @type {HTMLButtonElement} */ (document.querySelector('[data-track="melody"]')).click()
    document.querySelector('#detail-melody')?.scrollIntoView({behavior: 'smooth', block: 'start'})
  },
})

let restoringSectionParts = false

/** @param {HTMLInputElement | HTMLSelectElement} control */
function savedControlValue(control) {
  if (control.id === 'rhythm-pattern') return progression.rhythm
  if (control.id === 'bass-pattern') return progression.bassPattern
  return control.value
}

function readSectionParts() {
  return Object.fromEntries(sectionControlIds.map(id => {
    const control = /** @type {HTMLSelectElement} */ (document.getElementById(id))
    return [id, savedControlValue(control)]
  }))
}

function rememberSectionParts() {
  if (restoringSectionParts) return
  const section = progression.sections[progression.selectedSection]
  const settings = readSectionParts()
  const inherited = progression.songMode && progression.selectedSection > 0 && !section.style
    ? progression.sections[0].partSettings : undefined
  section.partSettings = inherited
    ? Object.fromEntries(Object.entries(settings).filter(([id, value]) => value !== inherited[id]))
    : settings
}

function restoreSectionParts() {
  const section = progression.sections[progression.selectedSection]
  const settings = progression.songMode && progression.selectedSection > 0 && !section.style
    ? {...progression.sections[0].partSettings, ...section.partSettings} : section.partSettings
  if (!settings) return
  const currentPerformance = progression.sections[progression.selectedSection].performance
  const performance = currentPerformance ? {...currentPerformance} : undefined
  restoringSectionParts = true
  try {
    partSettings.restore(sectionControlIds, settings)
  } finally {
    progression.sections[progression.selectedSection].performance = performance
    restoringSectionParts = false
  }
}
for (const id of sectionControlIds) document.getElementById(id)?.addEventListener('change', rememberSectionParts)
progression.onScheduleSection = (/** @type {number} */ section) => {
  if (section === progression.selectedSection) return
  applySectionSound(section)
  const scheduled = progression.sections[section]
  requestAnimationFrame(() => {
    if (progression.selectedSection === section && progression.sections[section] === scheduled && editingSection.value !== section) {
      refreshSectionView(section)
    }
  })
}

/** @param {number} section */
function applySectionSound(section) {
  progression.selectedSection = section
  const style = progression.styleForSection(section)
  const item = style && genres.find(item => item.id === style)
  if (item) {
    progression.genre = item.id
    progression.swing = 0
  }
  restoreSectionParts()
}

/** @param {number} section */
function editSection(section) {
  applySectionSound(section)
  refreshSectionView(section)
}

/** @param {number} section @param {boolean} [refreshPosition] */
function refreshSectionView(section, refreshPosition = true) {
  editingSection.value = section
  queueMicrotask(() => document.dispatchEvent(new Event('reference-timing-refresh')))
  const timing = /** @type {HTMLInputElement | null} */ (document.querySelector('.reference-timing-control input[type=range]:not([aria-label])'))
  if (timing) {
    timing.value = String(referenceTrack.getTiming(section))
    const output = document.querySelector('.reference-timing-control output')
    if (output) output.textContent = Number(timing.value).toFixed(2) + ' 秒'
  }
  const style = progression.styleForSection(section)
  if (style) {
    void chooseStyle(style, false)
    swing.value = String(progression.swing)
    renderSwing()
    refreshBuddyLook()
  }
  sectionContextRevision.value++
  if (refreshPosition) refreshSectionControls()
  backingEditorRevision.value++
  const captured = progression.sections[section].performance
  rhythmSelect.value = captured?.drums ? 'reference' : progression.rhythm
  bassPattern.value = captured?.bass ? 'reference' : progression.bassPattern
  syncCapturedChoices()
  qualityOrigins.splice(0, qualityOrigins.length, ...progression.slots.map((chord, bar) =>
    progression.beatSlots[bar].map(change => change ?? chord)))
  const match = matchSectionPreset()
  const rate = match?.rate ?? 1
  const preset = match?.preset
  chordRate.value = String(rate)
  chordRate.disabled = !preset
  chordRate.options[2].disabled = !!preset?.modulation.some(Boolean)
  setPreset(preset?.id ?? 'custom')
  if (refreshPosition) refreshLabels()
  if (!progression.running) updateChordMonitor(0, progression.slots[0], 0)
}

const maxSongBars = 200

watch(scorePage, refreshVisibleChordPage)

// A new song starts with one tonic chord per bar and only kick and chord accompaniment.
partSettings.apply(rhythmSelect, 'off') // The Studio drum editor supplies the four kick notes.
partSettings.apply(bassPattern, 'off')
partSettings.apply(backingSelect, 'whole')
for (const track of ornamentTracks) {
  const pattern = /** @type {HTMLSelectElement} */ (document.getElementById(`${track.id}-pattern`))
  partSettings.apply(pattern, 'off')
}
progression.slots = progression.slots.map(() => 'C')
progression.beatSlots = progression.beatSlots.map(row => row.map(() => null))
progression.modulation = progression.modulation.map(() => 0)
setPreset('custom')
while (progression.slots.length < 200) {
  progression.slots = [...progression.slots, ...progression.slots]
  progression.beatSlots = [...progression.beatSlots, ...progression.beatSlots.map(row => [...row])]
  progression.modulation = [...progression.modulation, ...progression.modulation]
}
progression.sections = [{
  ...progression.sections[0],
  partSettings: readSectionParts(),
  style: genreSelect.value,
  name: 'A',
  barCount: 8,
  bpm:120,
  startBar: 0,
  endBar: 8,
}]
progression.songMode=true
sectionContextRevision.value++
progression.maxLoopBars=15
progression.loopSong=true
tempo.value = '120'
tempo.dispatchEvent(new Event('input'))
backingDetail.mount()
refreshLabels()

// Adapt version 1 control IDs to the current UI.
const savedControls = new Map(arrangementControlIds.map(id =>
  [id, /** @type {HTMLInputElement | HTMLSelectElement} */ (document.getElementById(id))]))
const savedMix = new Map(arrangementMixIds.map(id =>
  [id, /** @type {HTMLButtonElement} */ (document.getElementById(id))]))

function captureArrangement() {
  tempoNumber.blur()
  const controls = [...savedControls.values()].map(el => ({
    id: el.id, value: savedControlValue(el), checked: el instanceof HTMLInputElement && el.checked,
  }))
  const mix = [...savedMix.values()].map(el => ({id: el.id, pressed: el.getAttribute('aria-pressed') === 'true'}))
  const {slots, beatSlots, modulation} = progression.sections[0]
  const {bassFeel, bassTones, drumSteps, drumAccents, drumPitch, sections, drumRate, barSettings} = progression
  const beatsPerBar = Number(meterInput.value)
  const studioAccompaniment = {
    pickupChord:pickupChord.value,
    backing: studioAccompanimentEditors.backing?.getNotes() ?? [],
    backingTechniques: studioAccompanimentEditors.backing?.getBassTechniques(),
    backingPageInheritance: studioAccompanimentEditors.backing?.getBackingPageInheritance(),
    drums: studioAccompanimentEditors.drums?.getNotes() ?? defaultDrumNotes(progression.barCount()),
    drumScore: explicitDrumScore || Object.keys(studioAccompanimentEditors.drums?.getBassTechniques() ?? {}).length > 0,
    drumsTechniques: studioAccompanimentEditors.drums?.getBassTechniques(),
  }
  return encodeArrangement(controls, mix, {studioSheets:true, studioAccompaniment, slots, beatSlots, modulation, bassFeel, bassTones, drumSteps, drumAccents, drumPitch, beatsPerBar, drumRate, barSettings}, sections)
}

function captureStudioSong() {
  return JSON.stringify({
    arrangement:captureArrangement(),
    chordNotation:notationMode(),
    showChordNumbers:showChordNumbers.value,
    ...(studioChordPad.inheritance() ? {chordPageInheritance:studioChordPad.inheritance()} : {}),
    studioSheets:true,
    melody:studioEditor?.getNotes() ?? [],
    melodyTechniques:studioEditor?.getBassTechniques(),
    bass:studioBassEditor?.getNotes() ?? [],
    bassTechniques:studioBassEditor?.getBassTechniques(),
    electricBass:bass.electricModel,
    bassAccent:studioBassEditor?.getBassAccent() ?? 'front',
  })
}

/** @param {string} json @param {import('./studio-song-files.js').StudioAudio} [audio] @param {boolean} [preserveAudio] */
async function restoreStudioSong(json, audio, preserveAudio = false) {
  await installStudioSong(decodeStudioStyle(json), audio, preserveAudio)
}

/** @param {ReturnType<typeof decodeStudioStyle>} song @param {import('./studio-song-files.js').StudioAudio|undefined} audio @param {boolean} preserveAudio @param {number} [sheet] */
async function installStudioSong(song, audio, preserveAudio, sheet = 0) {
  const {arrangement, melody, melodyTechniques, bass: bassNotes, bassTechniques, bassAccent = 'front', scorePageBreaks: breaks = [], studioSheets, chordPageInheritance, showChordNumbers: savedNumbers, electricBass} = song
  const decoded = decodeArrangement(arrangement, arrangementControlRules(savedControls.values()))
  showChordNumbers.value = savedNumbers ?? false
  const installAudio = audio && await referenceTrack.prepareSnapshot(audio)
  await applyArrangement(decoded, preserveAudio, breaks, studioSheets, sheet)
  bass.electricModel = readElectricBass(electricBass)
  document.dispatchEvent(new Event('electric-bass-restored'))
  if (!preserveAudio && (referenceView.filename || referenceView.importing)) referenceTrack.remove()
  installAudio?.()
  if (!preserveAudio) {
    loopedSheet.value = null
    progression.loopSong = !installAudio
  }
  playbackHeads.clear()
  waveformStartBeats.clear()
  studioChordPad.setInheritance(chordPageInheritance)
  studioEditor?.setNotes(melody)
  studioEditor?.setBassTechniques(melodyTechniques ?? {})
  studioBassEditor?.setNotes(bassNotes)
  studioBassEditor?.setBassAccent(bassAccent)
  studioBassEditor?.setBassTechniques(bassTechniques ?? {})
}

function saveArrangement() {
  const url = URL.createObjectURL(new Blob([captureArrangement()], {type: 'application/json'}))
  const link = document.createElement('a')
  link.href = url
  link.download = `oto-${genreSelect.value}.json`
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  return '設定ファイルを書き出しました。'
}

/** @param {File} file */
async function loadArrangement(file) {
  try {
    if (file.size > 16 * 1024 * 1024) throw new Error('size')
    const json = await file.text()
    const imported = await studioSongs?.importArrangement(JSON.stringify({arrangement:json, studioSheets:JSON.parse(json)?.studioSheets === true || undefined, melody:[], bass:[]}))
    if (!imported) return ''
    return '保存した設定を読み込みました。'
  } catch (error) {
    return '読み込めませんでした。otoで保存した設定ファイルを選んでください。'
  }
}

/** @param {ReturnType<typeof decodeArrangement>} arrangement @param {boolean} preserveEmptyDrums @param {number[]} breaks @param {boolean} studioSheets @param {number} sheet */
async function applyArrangement(arrangement, preserveEmptyDrums, breaks, studioSheets = false, sheet = 0) {
  await restoreArrangement(arrangement, {
    stop() { buddyController?.stop(); progression.stop() },
    chooseStyle: async id => {
      restoringArrangementStyle = true
      try { await chooseStyle(id) } finally { restoringArrangementStyle = false }
    },
    applyControl(saved) {
      const el = savedControls.get(saved.id)
      if (!el) return
      if (el instanceof HTMLSelectElement && partSettings.apply(el, saved.value)) {
        rememberSectionParts()
        return
      }
      applySavedControl(el, saved)
    },
    applyMix({id, pressed}) {
      const el = savedMix.get(id)
      if (el && (el.getAttribute('aria-pressed') === 'true') !== pressed) el.click()
    },
    applyScore(score, sections) {
      progression.barSettings = score.barSettings ?? {}
      progression.drumRate = score.drumRate ?? 1
      const selectedRate = /** @type {HTMLInputElement | null} */ (document.querySelector(`input[name="drum-rate"][value="${progression.drumRate}"]`))
      if (selectedRate) selectedRate.checked = true
      progression.beatsPerBar = score.beatsPerBar ?? 4
      refreshMeter()
      const restoredSections = restoreStudioSheets(sections, readSectionParts(), breaks, studioSheets, progression.barSettings)
      const restoredPage = Math.max(0, Math.min(sheet, restoredSections.length - 1))
      progression.selectedSection = Math.min(progression.selectedSection, restoredSections.length - 1)
      editingSection.value = restoredPage
      scorePage.value = restoredPage
      progression.sections = restoredSections
      const primary = restoredSections[0]
      primary.style ??= genreSelect.value
      for (const [index, section] of restoredSections.entries()) {
        if (!index || (section.style && section.style !== primary.style)) continue
        const ownSettings = studioSheets ? sections[index]?.partSettings : section.partSettings
        section.partSettings = Object.fromEntries(Object.entries(ownSettings ?? {})
          .filter(([id, value]) => value !== primary.partSettings?.[id]))
        if (section.style) {
          if (section.bpm === primary.bpm) delete section.bpm
          if (section.useStylePatterns === primary.useStylePatterns) delete section.useStylePatterns
          delete section.style
        }
      }
      sectionContextRevision.value++
      progression.songMode = true
      scorePage.value = restoredPage
      progression.bassFeel = score.bassFeel
      progression.bassTones = score.bassTones
      studioAccompanimentLoad = score.studioAccompaniment
      pickupChord.value = studioAccompanimentLoad?.pickupChord ?? null
      studioAccompanimentEditors.backing?.setNotes(studioAccompanimentLoad?.backing ?? [])
      studioAccompanimentEditors.backing?.setBassTechniques(studioAccompanimentLoad?.backingTechniques ?? {})
      studioAccompanimentEditors.backing?.setBackingPageInheritance(studioAccompanimentLoad?.backingPageInheritance)
      restoreStudioDrums(preserveEmptyDrums)
      progression.drumSteps = score.drumSteps
      progression.drumAccents = score.drumAccents ?? []
      progression.drumPitch = score.drumPitch ?? {}
      drumGrid.refreshSettings()
      editSection(scorePage.value)
      renderDrumSteps()
      buddyController?.styleChanged()
    },
  })
}

let restoringArrangementStyle = false
const songOpen = /** @type {HTMLButtonElement} */ (document.querySelector('#song-open'))
/** @type {Promise<ReturnType<import('./song-dialog.js').mountSongDialog>> | undefined} */
let songDialogPromise
songOpen.addEventListener('click', async () => {
  songOpen.disabled = true
  try {
    songDialogPromise ??= import('./song-dialog.js').then(({ mountSongDialog }) =>
      mountSongDialog({
        save: saveArrangement,
        load: loadArrangement,
        onClose: () => document.getElementById('settings-open')?.focus(),
      }))
    const dialog = await songDialogPromise
    dialog.open()
  } catch {
    songDialogPromise = undefined
    if (progressionStatus) progressionStatus.textContent = '設定画面を開けませんでした。もう一度お試しください。'
  } finally {
    songOpen.disabled = false
  }
})

mountTimbreSteppers()

/** @param {{bpm:number,key:number}} result */
async function applyReferenceArrangement(result) {
  buddyController?.stop()
  progression.stop()
  tempo.value = String(result.bpm)
  tempo.dispatchEvent(new Event('input', {bubbles:true}))
  keySelect.value = String(result.key)
  keySelect.dispatchEvent(new Event('change', {bubbles:true}))
}

const playheadActions = {
  current: () => resumeMelodyBar, count: () => progression.barCount(), seek: seekMelodyBar,
}
const { updateTimingPreview, playhead: referencePlayhead } = mountReferenceTiming(referenceTimingHost, {
  reference: referenceView, player: referenceTrack, progression, tempo, keySelect,
  section: () => editingSection.value, preset: () => selectedPreset.value, choosePreset,
  playbackHeads, waveformStartBeats, playFromBar, bindKnobDrag, playhead: playheadActions,
})
referenceBarInput = referencePlayhead?.input

// Meter changes preserve quarter-note tempo and the current accompaniment transport.
meterInput.addEventListener('input', () => {
  progression.beatsPerBar = /** @type {3|4|5} */ (Number(meterInput.value))
  if(progression.songMode)progression.songMeter=progression.beatsPerBar
  refreshMeter()
  refreshLabels()
  drumGrid.refreshSettings()
  renderDrumSteps()
  buddyController?.styleChanged()
  updateTimingPreview()
})

import { mountScorePad } from './score-pad.js'
const studioChordPad = mountScorePad({
 sidebar:true,
 keyboardEnabled:()=>!!desktopApi && chordStripActive.value && !backingPaletteActive.value,
 onTarget: target => { chordStripTarget.value = target },
 onChordChange:(before,after)=>{
  const beats = /** @type {number[]} */ ([])
  after.forEach((row,bar)=>row.forEach((chord,beat)=>{
   if (beat === 0 || !chord || chord === before[bar]?.[beat]) return
   const previous = row.slice(0,beat).reverse().find(value => value !== null)
   const same = previous && JSON.stringify(chordConfig(previous)) === JSON.stringify(chordConfig(chord)) && !previous.startsWith('v:') && !chord.startsWith('v:')
   if (previous !== chord && !same) beats.push(bar * 4 + beat * progression.chordBeatLength(bar))
  }))
  return studioAccompanimentEditors.backing?.splitBackingAt(beats)
 },
 undoChordChange:token=>{
  if (token && typeof token === 'object' && 'historyLength' in token && 'notes' in token) {
   studioAccompanimentEditors.backing?.undoPageIfUnchanged(/** @type {{historyLength:number,notes:string}} */ (token))
  }
 },
 onRestore:(bar,beat)=>{
  const gridBeat=beat*progression.chordBeatLength(bar)
  seekMelodyBar(bar,false,gridBeat)
  studioEditor?.setChordPlaybackCursor(bar*4+gridBeat)
 },
 label:(bar,id)=>{const value=displayParts(id,progression.keyForBar(bar));return value.main+value.suffix},
 key:bar=>progression.keyForBar(bar), notation:notationMode, section:()=>progression.selectedSection,
 reveal:bar=>{const page=chordPageForBar(bar);if(scorePage.value!==page){scorePage.value=page;refreshLabels()}},
 pages:()=>chordPages(),
 bars:()=>progression.barCount(), beats:bar=>progression.chordBeatsForBar(bar ?? 0),
 beatLength:bar=>progression.chordBeatLength(bar),
 play:bar=>{if(desktopApi)togglePlayback();else if(progression.running)progression.stop();else playFromBar(bar)},
 preview:(bar,beat,id)=>{void previewChord(bar,beat,id)},
 read:(bar,beat)=>beat===0?progression.slots[bar]:progression.beatSlots[bar][beat],
 write:(bar,beat,id)=>{
  if(id!==null)chordConfig(id)
  if(beat===0){if(!id)return;progression.slots[bar]=id}
  else progression.beatSlots[bar][beat]=id
  if(id)qualityOrigins[bar][beat]=id
  setPreset('custom');chordRate.disabled=true;refreshChordCell(bar,beat)
 },
})


mountMelodyLayout(melodyVoiceLabel)
const melodyNavigation = mountPlayhead(playheadActions)
melodyPlayhead = melodyNavigation.element
const melodyBarInput = melodyNavigation.input
/** @param {number} target @param {boolean} [pickup] @param {number} [gridBeat] @param {number} [sheet] */
function seekMelodyBar(target, pickup = false, gridBeat = 0, sheet){
 const running=progression.running || buddyController?.active
 const bar=Math.max(0,Math.min(progression.barCount()-1,Math.round(target)))
 if(buddyController?.active)buddyController.stop();else if(running)progression.stop()
 const section = progression.songSectionAt(bar)
 const sectionChanged = section !== progression.selectedSection || (sheet !== undefined && section !== editingSection.value)
 if (sectionChanged) applySectionSound(section)
 const beat = pickup && bar === 0 ? -1 : studioGridToSeekBeat(gridBeat, progression.meterSignatureForBar(bar), progression.meterForBar(bar))
 resumeMelodyBar=bar;playbackHeads.set(progression.selectedSection,bar);waveformStartBeats.set(progression.selectedSection,beat)
 if (sheet !== undefined) {
   studioAccompanimentEditors.drums?.showBar(bar)
   scorePage.value = sheet
 }
 if (sectionChanged) refreshSectionView(section, false)
 refreshSectionControls()
 if (sectionChanged) refreshLabels()
 else {
   refreshScoreStart()
   refreshHarmonyViews()
 }
 melodyBarInput.value=String(bar+1)
 if (referenceBarInput) referenceBarInput.value = String(bar+1)
 studioSongs?.positionChanged()
 if(running){if(buddyController?.autoPlay && progression.studioMelody() === undefined)void buddyController.start(false,bar,beat);else void progression.start(bar,beat)}
}
let lastMiniFrame=0,averageEnergy=.08,expressionBar=-1,barEnergy=0,barSamples=0
 document.addEventListener('reference-position',event=>{
 const {playing}=/** @type {CustomEvent<{playing:boolean}>} */(event).detail
 const now=performance.now();if(playing&&now-lastMiniFrame<100)return;lastMiniFrame=now
 const {energy: previewEnergy}=referenceTrack.livePreview()
 const faces=document.querySelectorAll('#buddy-inline .talk-avatar')
 if(!playing){
  expressionBar=-1;barEnergy=0;barSamples=0;manualMatchTotal=0;manualMatchCount=0;manualMatchRate=0
  document.querySelector('#detail-melody')?.removeAttribute('data-manual-match')
  faces.forEach(face=>face.removeAttribute('data-energy-mood'))
  return
 }
 if(melodyExpressionBar>=0 && melodyExpressionBar!==expressionBar){
  if(barSamples){
   const energy=barEnergy/barSamples
   const manual=!!document.querySelector('#detail-melody .otto-play-mode input[value="manual"]:checked')
   if(manual){
    manualMatchRate=manualMatchCount?manualMatchTotal/manualMatchCount:manualMatchRate*.45
    const panel=document.querySelector('#detail-melody')
    panel?.setAttribute('data-manual-match',String(Math.round(manualMatchRate*100)))
    if(panel instanceof HTMLElement)panel.style.setProperty('--otto-match-bounce',`${2+manualMatchRate*9}px`)
   }
   manualMatchTotal=0;manualMatchCount=0
   const mood=manual ? (manualMatchRate>.8?'excited':manualMatchRate>.55?'happy':'') : energy>.09 && energy>averageEnergy*1.2 ? (energy>averageEnergy*1.6?'excited':'happy') : ''
   faces.forEach(face=>{if(mood)face.setAttribute('data-energy-mood',mood);else face.removeAttribute('data-energy-mood')})
   averageEnergy=averageEnergy*.8+energy*.2
  }
  expressionBar=melodyExpressionBar;barEnergy=0;barSamples=0
 }
 barEnergy+=previewEnergy;barSamples++
 })

refreshSectionControls = mountSectionControls({
  workspace, progression, editingSection, mixerKey, meterInput, tempo, keySelect, currentBar: () => resumeMelodyBar,
  contextChanged: () => { sectionContextRevision.value++ },
  harmonyChanged: () => { backingEditorRevision.value++; refreshLabels() },
  transposeSong: transposeStudioSong,
})

mountMobileLayout()


if (desktopApi) {
  const lengthControl = document.getElementById('score-length-host')
  const headerActions = document.querySelector('.player-actions')
  if (lengthControl && headerActions) headerActions.prepend(lengthControl)
  const display = document.querySelector('#player-display .lcd-screen')
  const sectionControls = document.querySelector('.studio-default-settings')?.parentElement
  if (display && sectionControls) {
    const controls = document.createElement('div')
    controls.className = 'studio-display-controls'
    controls.setAttribute('role', 'group')
    controls.setAttribute('aria-label', '小節・テンポ・キー')
    controls.append(melodyNavigation.element, sectionControls)
    const shuffle = document.querySelector('#swing-toggle')?.parentElement
    if (shuffle) controls.append(shuffle)
    display.append(controls)
  }
  document.body.dataset.appMode = 'free'
  document.body.classList.add('otto-studio-desktop')
  document.title = 'OttoStudio'
  mountShortcutTooltips()
  const logo = document.querySelector('.player-brand .logo')
  if (logo) {
    const brand = document.createElement('span')
    brand.className = 'logo'
    brand.append(...Array.from(logo.childNodes), 'Studio')
    logo.replaceWith(brand)
  }
}

/** @type {{before:string, after:string, bar:number}|null} */
let barEditUndo = null
const barEditBusy = ref(false)

function studioBarTiming() {
  return {
    meters:Array.from({length:progression.barCount()}, (_, index) => progression.meterSignatureForBar(index)),
    bpms:Array.from({length:progression.barCount()}, (_, index) => progression.bpmForBar(index)),
    baseMeter:Number(meterInput.value), baseBpm:Number(tempo.value),
  }
}
function studioBarKeys() {
  return Array.from({length:progression.barCount()}, (_, index) => progression.keyForBar(index))
}

/** @param {number} index @param {number} [bar] */
function selectStudioSheet(index, bar = chordPages()[index]?.start ?? 0) {
  if (!progression.sections[index]) return
  // The pitched editors share scorePage, so they advance together.
  seekMelodyBar(bar, false, 0, index)
}

/** @param {number} bar @param {'insert'|'delete'} operation @param {number} [sheet] */
async function editSongBar(bar, operation, sheet = chordPageForBar(bar)) {
  if (operation === 'insert' && progression.barCount() >= maxSongBars) throw new Error('これ以上小節を追加できません。')
  const range = chordPages()[sheet]
  if (operation === 'delete' && range.end - range.start <= 1) throw new Error('シートには1小節以上必要です。')
  const before = captureStudioSong()
  const after = editStudioSongBars(before, bar, operation, studioBarKeys(), progression.key, studioBarTiming(), range)
  await applyStudioSheetEdit(before, after, sheet, bar)
}

/** @param {string} before @param {string} after @param {number} sheet @param {number} [bar] */
async function applyStudioSheetEdit(before, after, sheet, bar) {
  if (barEditBusy.value) throw new Error('処理中です。')
  // Validate the complete result before replacing the open song.
  const validated = decodeStudioStyle(after)
  barEditBusy.value = true
  try {
    await installStudioSong(validated, undefined, true, sheet)
    const range = chordPages()[sheet]
    selectStudioSheet(sheet, Math.max(range.start, Math.min(bar ?? range.start, range.end - 1)))
    await new Promise(resolve => requestAnimationFrame(() => resolve(undefined)))
    barEditUndo = {before, after:captureStudioSong(), bar:bar ?? resumeMelodyBar}
  } catch (error) {
    await restoreStudioSong(before, undefined, true)
    throw error
  } finally {barEditBusy.value = false}
}
async function undoSongBarEdit() {
  const undo = barEditUndo
  if (!undo || captureStudioSong() !== undo.after) throw new Error('小節編集後に変更があるため、元に戻せません。')
  await restoreStudioSong(undo.before, undefined, true)
  barEditUndo = null
  const bar = Math.min(undo.bar, progression.barCount() - 1)
  selectStudioSheet(chordPageForBar(bar), bar)
}

// Section looping is a playback control for the currently open song.
const loopedSheet = ref(/** @type {string|null} */ (null))
progression.sectionLoop = () => loopedSheet.value === null ? undefined
  : chordPages().find(sheet => sheet.name === loopedSheet.value)

const studioSheetHost = document.getElementById('studio-sheets')
if (studioSheetHost) mountStudioSheets(studioSheetHost, {
  sheets:chordPages,
  looped:()=>loopedSheet.value,
  toggleLoop:name=>{ loopedSheet.value = loopedSheet.value === name ? null : name },
  selected:()=>scorePage.value,
  select:selectStudioSheet,
  busy:()=>barEditBusy.value,
  maxBars:maxSongBars,
  async add() {
    if (progression.barCount() + 8 > maxSongBars) return
    const source = Math.max(0, scorePage.value)
    const start = chordPages()[source].start
    const name = nextStudioSheetName(new Set(progression.sections.map(section=>section.name)))
    const before = captureStudioSong()
    const after = appendStudioSongSheet(before, source, name, {
      meter:progression.meterSignatureForBar(start), key:progression.keyForBar(start),
    })
    await applyStudioSheetEdit(before, after, progression.sections.length)
  },
  async move(from, to) {
    const before = captureStudioSong()
    const after = reorderStudioSongSheets(before, from, to, studioBarKeys(), progression.key, studioBarTiming())
    await applyStudioSheetEdit(before, after, to)
  },

})
mountStudioToolsDock(workspace)

mountStudioPageMenu({
 editBar:editSongBar,
 undoBarEdit:undoSongBarEdit,
 canUndoBarEdit:()=>!!barEditUndo && captureStudioSong() === barEditUndo.after,
 sectionLabel:bar=>progression.barSettings[bar]?.sectionLabel,
 setSectionLabel:(bar,label)=>setBarSetting(bar, 'sectionLabel', label),
 bpm:bar=>progression.bpmForBar(bar),
 setBpm:(bar,value)=>setBarSetting(bar, 'bpm', value),
 meter:bar=>progression.barSettings[bar]?.meter ?? progression.inheritedBarSetting(bar,'meter') ?? progression.beatsPerBar,
 key:bar=>progression.keyForBar(bar),
 keyLabel:barKeyLabel,
 setKey:(bar,value,onlyOne)=>{
  const next = bar+1
  const count = progression.barCount()
  const previous = progression.barSettings
  const before = Array.from({length:count},(_,index)=>progression.keyForBar(index))
  const settings = {...previous,[bar]:{...previous[bar],key:value}}
  if (onlyOne && next<count && previous[next]?.key===undefined) {
    settings[next] = {...previous[next],key:before[next]}
  }
  progression.barSettings = settings
  let accepted = false
  try {
    const shifts = before.map((key,index)=>(progression.keyForBar(index)-key+18)%12-6)
    accepted = studioEditor?.transposeMelody(beat=>shifts[Math.max(0,Math.floor(beat/4))] ?? 0) ?? true
  } finally {
    if (!accepted) progression.barSettings = previous
  }
  if (!accepted) return 'メロディが入力できる音域を超えるため、転調できません。'
  refreshLabels()

 },
 setMeter:(bar,value,onlyOne)=>{
  const next=bar+1
  const restore=onlyOne && next<progression.barCount() && progression.barSettings[next]?.meter===undefined
   ? progression.meterSignatureForBar(next) : undefined
  setBarSetting(bar,'meter',/** @type {import('./progression.js').BarMeter} */ (value))
  if(restore!==undefined)setBarSetting(next,'meter',/** @type {import('./progression.js').BarMeter} */ (restore))
 },
 show(bar){
  scorePage.value=chordPageForBar(bar);refreshLabels()
  studioEditor?.showBar(bar);studioBassEditor?.showBar(bar)
  studioAccompanimentEditors.backing?.showBar(bar);studioAccompanimentEditors.drums?.showBar(bar)
 },
})
/** @type {NonNullable<Parameters<typeof mountStudioEditors>[0]['desktopPages']>} */
const sharedMelodyPages = {
    breaks: () => scorePageBreaks.value,
    ranges: chordPages,
    sectionLabel: bar => { melodyChordsRevision.value; return progression.barSettings[bar]?.sectionLabel },
    keyChangeLabel(bar) {
      melodyChordsRevision.value
      const key = progression.keyForBar(bar)
      return key !== keyBeforeBar(bar) ? barKeyLabel(bar, key) : undefined
    },
    skipped: bar => { melodyChordsRevision.value; return progression.barSettings[bar]?.skip === true },
    meter: bar => { melodyChordsRevision.value; return progression.meterSignatureForBar(bar) },
  }
/** @type {{backing:NonNullable<ReturnType<NonNullable<typeof studioEditor>['pastePage']>>, chord:ReturnType<typeof studioChordPad.historyToken>, chordState:ReturnType<typeof studioChordPad.currentSnapshot>}|null} */
let sharedPageUndo = null
document.addEventListener('keydown', event => {
  if (!sharedPageUndo || !chordStripActive.value || !event.metaKey || event.shiftKey || event.ctrlKey ||
      event.altKey || event.isComposing || event.repeat || event.code !== 'KeyZ' || document.querySelector('dialog[open]')) return
  if (event.target instanceof HTMLElement && (event.target.isContentEditable || event.target.closest('input, textarea, select, [contenteditable]'))) return
  const editor = studioAccompanimentEditors.backing
  const {backing, chord, chordState} = sharedPageUndo
  if (!editor?.canUndoPage(backing) || (chord ? !studioChordPad.canUndoToken(chord) : !studioChordPad.matchesSnapshot(chordState))) return
  event.preventDefault()
  event.stopImmediatePropagation()
  sharedPageUndo = null
  editor.undoPageIfUnchanged(backing)
  if (chord) studioChordPad.undoToken(chord)
}, true)
const studioEditorsReady = mountStudioEditors({
  progression, seekMelodyBar, togglePlayback, displayParts, bassTimbre,
  pageState: scorePage,
  desktopPages: sharedMelodyPages,
  melodyPages: sharedMelodyPages,
  readChordRevision: () => melodyChordsRevision.value,
  chordStrip: {
    active:()=>chordStripActive.value,
    showNumbers:()=>showChordNumbers.value,
    toggleNumbers:()=>{showChordNumbers.value = !showChordNumbers.value},
    backingMode:()=>backingPaletteActive.value,
    setBackingMode:active=>{backingPaletteActive.value = active},
    target:()=>chordStripTarget.value,
    select:(bar,beat)=>studioChordPad.select(bar,beat),
    openFromMelody:desktopApi ? (bar, beat)=>{
      if (!(chordPreviewButton instanceof HTMLElement)) return
      chordPreviewButton.click()
      if (!chordStripActive.value) return
      studioChordPad.select(bar,beat)
    } : undefined,
    preview:(bar,beat)=>{
      const beats = progression.beatSlots[bar]
      for (let index = beat; index > 0; index--) {
        const chord = beats?.[index]
        if (chord) { void previewChord(bar,index,chord); return }
      }
      const chord = progression.slots[bar]
      if (chord) void previewChord(bar,0,chord)
    },
    beats:bar=>Math.min(progression.chordBeatsForBar(bar),Math.ceil(4/progression.chordBeatLength(bar))),
    beatLength:bar=>progression.chordBeatLength(bar),
    copyBars:bar=>{if(studioChordPad.copyBars(bar))chordClipboardRevision.value++},
    canPasteBars:bar=>{chordClipboardRevision.value;return studioChordPad.canPasteBars(bar)},
    pasteBars:bar=>studioChordPad.pasteBars(bar),
    copyPage:(start,end)=>{
      const editor = studioAccompanimentEditors.backing
      if (!editor || !studioChordPad.copyPage(start,end)) return
      copiedBackingPage = editor.exportPage(start * 4,end * 4)
      chordClipboardRevision.value++
    },
    canPastePage:(start,end)=>{
      chordClipboardRevision.value
      return !!copiedBackingPage && studioChordPad.canPastePage(start,end)
    },
    pastePage:(start,end)=>{
      const editor = studioAccompanimentEditors.backing
      if (!editor || !copiedBackingPage || !studioChordPad.canPastePage(start,end)) return
      const chordBefore = studioChordPad.historyToken()
      const backingToken = editor.pastePage(start * 4,end * 4,copiedBackingPage)
      studioChordPad.pastePage(start,end)
      const chordAfter = studioChordPad.historyToken()
      if (backingToken) {
        sharedPageUndo = {backing:backingToken, chord:chordAfter === chordBefore ? null : chordAfter, chordState:studioChordPad.currentSnapshot()}
      }
    },
    applyPreset:(id,start,end)=>{
      const slots = presetSlots(id)
      const changes = presetBeatSlots(id)
      const rows = Array.from({length:end - start}, (_, offset) => {
        const count = progression.chordBeatsForBar(start + offset)
        const source = offset % slots.length
        const row = Array.from({length:count}, (_, beat) => beat === 0 ? slots[source] : null)
        if (count > 1) changes[source].forEach((chord, beat) => {
          if (chord && beat > 0) row[Math.max(1, Math.min(count - 1, Math.round(beat * count / 4)))] = chord
        })
        return row
      })
      studioChordPad.replaceBars(start, rows)
      refreshLabels()
      buddyController?.harmonyChanged()
    },
  },
  previewTimbre: () => instrument.timbre,
  previewDrum: id => { void playAccompanimentPad('drums', id, false) },
  previewBass: {
    ready: async () => {
      await chordInstrument.ready()
      return chordInstrument.context
    },
    playAt: (midi, time) => bass.playAt(midi, time, .24, .85),
  },
  onMelodyMounted: editor => { studioEditor = editor },
  onBassMounted: editor => { studioBassEditor = editor },
  onAccompanimentMounted(part, editor) {
    studioAccompanimentEditors[part] = editor
    if (part === 'backing') {
      editor.setNotes(studioAccompanimentLoad?.backing ?? [])
      editor.setBassTechniques(studioAccompanimentLoad?.backingTechniques ?? {})
      editor.setBackingPageInheritance(studioAccompanimentLoad?.backingPageInheritance)
    } else if (studioAccompanimentLoad) restoreStudioDrums()
    progression[part === 'backing' ? 'studioBacking' : 'studioDrums'] = () => {
      const notes = editor.getNotes(part === 'backing')
      if (part === 'backing') return notes
      if (part === 'drums' && explicitDrumScore) return notes
      return notes.length || Object.keys(editor.getBassTechniques()).length ? notes : undefined
    }
  },
})

const blankStudioSong = studioEditorsReady.then(captureStudioSong)
function initializeNewStudioSong() {
  studioChordPad.setInheritance({detached:[]})
  studioEditor?.initializeMelodyRhythm()
  partSettings.apply(timbreSelect, 'piano')
  rememberSectionParts()
  studioAccompanimentEditors.backing?.initializeBacking()
  studioAccompanimentEditors.backing?.setBackingPageInheritance({detached:[]})
}
const desktopCore = desktopApi?.core
const openStudioMidi = mountStudioMidi(progression, part => {
  const index = ['drums','bass','chord','melody','bell','pluck','phrase','fx'].indexOf(part)
  return mixer.effectiveVolume(index) > 0 ? 1 : 0
}, async (name,bytes) => {
  if (desktopCore) return desktopCore.invoke('studio_save_midi',/** @type {ArrayBuffer} */ (/** @type {unknown} */ ({name,data:Array.from(bytes)})))
  const url = URL.createObjectURL(new Blob([bytes],{type:'audio/midi'}))
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  setTimeout(()=>URL.revokeObjectURL(url),1000)
  return true
})
document.getElementById('studio-midi-open')?.addEventListener('click', () => {
  document.getElementById('settings-menu')?.removeAttribute('open')
  openStudioMidi(document.querySelector('.lcd-style-name')?.textContent ?? 'OttoStudio')
})
studioSongs = mountStudioSongs({
  capture: captureStudioSong,
  ready: blankStudioSong.then(() => { if (desktopCore) initializeNewStudioSong() }),
  restore: restoreStudioSong,
  async reset() {
    await restoreStudioSong(await blankStudioSong)
    initializeNewStudioSong()
    progression.accompanimentModes = {drums:'auto', bass:'auto', chord:'auto'}
    updateQuickMixer()
    seekMelodyBar(0)
  },
  title: playerDisplay.setSongTitle,
  restart: desktopCore && (() => desktopCore.invoke('desktop_restart')),
  audio: referenceTrack.snapshot,
  stop() { buddyController?.stop(); progression.stop() },
  position: () => ({bar: resumeMelodyBar, section: progression.selectedSection, notation: /** @type {'chord'|'number'|'roman'} */ (notationMode()), ...(chordStripActive.value ? {view: /** @type {const} */ ('backing')} : {})}),
  seek({bar, view, notation: savedNotation}) {
    if (savedNotation) {
      const choice = /** @type {HTMLInputElement|null} */ (notation.querySelector(`input[value="${savedNotation}"]`))
      const actualChoice = savedNotation === 'number' ? /** @type {HTMLInputElement|null} */ (notation.querySelector('input[value="chord"]')) : choice
      if (savedNotation === 'number') showChordNumbers.value = true
      if (actualChoice) { actualChoice.checked = true; actualChoice.dispatchEvent(new Event('change', {bubbles:true})) }
    }
    selectStudioSheet(chordPageForBar(bar), bar)
    refreshLabels()
    if (view === 'backing') /** @type {HTMLButtonElement|null} */ (chordPreviewButton)?.click()
  },
})

if (desktopCore) {
  studioSongs.enter()
  const { mountStudioSuno } = await import('./studio-suno.js')
  mountStudioSuno({
    save: wav => desktopCore.invoke('studio_suno_save_wav', wav),
    guide: () => desktopCore.invoke('studio_suno_open_guide'),
    async play(signal, begin) {
      const count = progression.barCount()
      let duration = 0
      for (let bar = 0; bar < count; bar++) {
        duration += progression.meterForBar(bar) * 60 / progression.bpmForBar(bar)
      }
      if (duration >= 300) throw new Error('書き出せる長さは5分までです。')
      signal.throwIfAborted()
      buddyController?.stop()
      progression.stop()
      const { onStart, onScheduleBar, loopSong, sectionLoop, recordingCountIn } = progression
      const bar = resumeMelodyBar
      const page = scorePage.value
      let started = false
      progression.onStart = () => { started = true }
      progression.onScheduleBar = (...args) => {
        begin()
        onScheduleBar(...args)
      }
      progression.loopSong = false
      progression.sectionLoop = () => undefined
      progression.recordingCountIn = false
      const abort = () => progression.stop()
      signal.addEventListener('abort', abort, {once:true})
      const timeout = setTimeout(abort, (duration + 30) * 1000)
      try {
        await progression.start()
        while (progression.running) await new Promise(resolve => setTimeout(resolve, 30))
        signal.throwIfAborted()
        if (!started || progression.nextStep < count || audioContext().currentTime < progression.nextTime) {
          throw new Error('曲の最後まで書き出せませんでした。')
        }
      } finally {
        clearTimeout(timeout)
        signal.removeEventListener('abort', abort)
        if (progression.running) progression.stop()
        progression.onStart = onStart
        progression.onScheduleBar = onScheduleBar
        progression.loopSong = loopSong
        progression.sectionLoop = sectionLoop
        progression.recordingCountIn = recordingCountIn
        seekMelodyBar(bar)
        scorePage.value = page
        refreshLabels()
      }
    },
  })
}
