import { studioPagePresetGroups } from './presets.js'
import { studioScorePages, studioPageForBar } from './studio-score-pages.js'
import { desktopApi } from './desktop-platform.js'
import { rhythmScaleChoices, rhythmPatterns, rhythmPalette, rhythmPaletteChoice, rhythmPaletteButton, isOmittedMelodyPattern, noteIcon, restIcon, rhythmDisplaySegments, rhythmPreviewGlyph, rhythmButtonNotation, tupletWrittenDuration, tupletButtonNotation } from './studio-rhythm.js'
import { encodeScoreMidi } from './score-midi.js'
import { studioPitchRange, defaultDrumNotes, pageTechniqueSource } from './studio-style.js'
import * as Vue from './vendor/vue.runtime.esm-browser.prod.js'
const {createApp, h, ref, Teleport, nextTick, watch, computed} = Vue
const showStudioDegrees = ref(false)
const drumGenres = [
  {label:'キック4つ', patterns:[
    {label:'基本', hits:[[0,4,8,12]]},
    {label:'変化', hits:[[0,4,8,12],[],[2,6,10,14]]},
    {label:'フィルイン', hits:[[0,4,8,12],[12,13,14,15]]},
  ]},
  {label:'4つ打ち', patterns:[
    {label:'基本', hits:[[0,4,8,12],[4,12],[2,6,10,14]]},
    {label:'変化', hits:[[0,4,8,12],[4,12],[2,6,10],[14]]},
    {label:'フィルイン', hits:[[0,4,8,12],[4,12,13,14,15],[2,6,10]]},
  ]},
  {label:'8ビート', patterns:[
    {label:'基本', hits:[[0,8],[4,12],[0,2,4,6,8,10,12,14]]},
    {label:'変化', hits:[[0,8,10],[4,12],[2,6,10,14]]},
    {label:'フィルイン', hits:[[0,8],[4,12,13,14,15],[0,2,4,6,8,10]]},
  ]},
  {label:'16ビート', patterns:[
    {label:'基本', hits:[[0,6,8,10],[4,12],Array.from({length:16}, (_, i) => i)]},
    {label:'変化', hits:[[0,8],[4,12],[0,2,4,6,8,10,12],[14]]},
    {label:'フィルイン', hits:[[0,8],[4],[0,2,4,6,8,10],[],[14,15],[],[12,13]]},
  ]},
]
const drumPatternSignature = (/** @type {string[]} */ hits) => hits.sort().join(',')
const drumPatterns = drumGenres.flatMap(({label:genre, patterns}) =>
  patterns.map(pattern => ({...pattern, genre, category:pattern.label})))
const drumPatternsByHits = new Map(drumPatterns.map(pattern => [
  drumPatternSignature(pattern.hits.flatMap((steps, pad) => steps.map(step => `${pad}:${step}`))), pattern,
]))

import { Instrument, audioContext } from './audio.js'
import { DrumSynth, drumPadSound, studioDrumLayout } from './rhythm.js'
import { genres } from './groove.js'
import { midiKey, pianoWhiteLabel } from './keyboard.js'
import { bindTempoKnob } from './main-controls.js'
import { drumPadNames, drumPadState, drumPadPlayable, octaveControl } from './part-steppers.js'
import { scoreNavigation, scorePagination, scoreNote, scoreAccidental, scoreAccidentalGlyph, scoreAccidentalForNote, scoreKeyFifths, scoreKeySignature, scoreKeyedNotes, scoreRhythmGroups, scoreBeamLayout, scoreTrebleTop, scoreStaffStep, scoreStemDown, scoreLedgerOffsets, tutorialStaffLines, tutorialPitchSymbol } from './score-navigation.js'

/**
 * @param {HTMLElement} host
 * @param {{empty?:boolean, chordStrip?:{active:()=>boolean, showNumbers:()=>boolean, toggleNumbers:()=>void, backingMode:()=>boolean, setBackingMode:(active:boolean)=>void, target:()=>{bar:number,beat:number,cells:{bar:number,beat:number}[],label:string|null}|null, select:(bar:number,beat:number)=>void, openFromMelody?:(bar:number,beat:number)=>void, preview:(bar:number,beat:number)=>void, beats:(bar:number)=>number, beatLength:(bar:number)=>number, copyPage:(start:number,end:number)=>void, canPastePage:(start:number,end:number)=>boolean, pastePage:(start:number,end:number)=>void, copyBars:(bar:number)=>void, canPasteBars:(bar:number)=>boolean, pasteBars:(bar:number)=>void, applyPreset:(id:string,start:number,end:number)=>void}, pageState?:{value:number}, desktopPages?:{breaks:()=>number[],ranges?:()=>{start:number,end:number}[],skipped?:(bar:number)=>boolean,sectionLabel?:(bar:number)=>string|undefined,keyChangeLabel?:(bar:number)=>string|undefined,meter?:(bar:number)=>number|string}, patternNotes?:(bar:number)=>{beat:number,duration:number,midi:number}[], hideKeyboardControls?:boolean, rhythmPalette?:boolean, rhythmNotationSpacing?:number, defaultKeyboardOctaves?:1|2, barCount?:()=>number, previewTimbre?:()=>string, previewDrum?:(id:number)=>void, part?:'bass'|'backing'|'drums', previewBass?:{ready:()=>Promise<AudioContext|undefined>,playAt:(midi:number,time:number)=>void}, keyForBar?:(bar:number)=>number, rootForBeat?:(beat:number)=>number|null, bassChordForBeat?:(beat:number)=>number[], chordChanges?:(bar:number)=>{beat:number,position:number,label:string,number?:string}[], togglePlayback?:()=>void, selectBar?:(bar:number, pickup?:boolean, beat?:number)=>void, paginationTarget?:string, backingRhythm?:()=>import('./studio-style.js').StudioNote[], chordTechniquePages?:()=>{pages:{start:number,end:number}[],index:number}|undefined, sharedBackingPage?:()=>number|undefined, backingCursor?:()=>number|null, backingPreview?:()=>{start:number, durations:number[], tuplet:3|5|6|7|9|11|null, rest:number}|null, selectBackingBeat?:(beat:number)=>void, backingBoundaries?:()=>import('./studio-style.js').StudioNote[], resizeBacking?:(event:PointerEvent|KeyboardEvent,beat:number,laneBeats:number)=>void, moveBacking?:(event:PointerEvent,beat:number,laneBeats:number)=>void, backingDrop?:()=>{beat:number,length:number}|null, connectBacking?:()=>void, cutBacking?:(beat:number)=>void}} [options]
 */
export function mountMelodyEditor(host, options = {}) {
// [beat, length in beats, MIDI pitch]
const original = [
  [0,1,65],[1,.5,67],[1.5,.5,69],[2,1,72],[3,1,69],
  [4,1,67],[5,.5,69],[5.5,.5,71],[6,1,72],[7,1,71],
  [8,1,67],[9,1,64],[10,.5,67],[10.5,.5,69],[11,1,71],
  [12,1,72],[13,1,67],[14,2,69],
]
const style = genres.find(genre => genre.id === 'vocal_sky')
const bpm = ref(style?.bpm ?? 128)
const isBass = options.part === 'bass'
const isDrums = options.part === 'drums'
const isBacking = options.part === 'backing'
const bassAccent = ref(/** @type {'front'|'back'} */ ('front'))
const isAccompaniment = isDrums || isBacking
const partLabel = {bass:'ベース', melody:'メロディ', backing:'バッキング', drums:'ドラム'}[options.part ?? 'melody']
const baseOctave = isBass ? 3 : 4
const minOctaveOffset = isBass ? -2 : -1
const compactKeyboard = !!options.desktopPages && !options.part
const {min: minMidi, max: maxMidi} = !options.part && !compactKeyboard ? {min:53, max:84} : studioPitchRange[options.part ?? 'melody']
const octave = ref(compactKeyboard ? 2 : baseOctave + (isBass ? -1 : 0))
const keyboardOctaves = ref(/** @type {number} */ (compactKeyboard ? 5 : options.defaultKeyboardOctaves ?? 1))
const keyboardKeys = computed(() => Array.from({length:keyboardOctaves.value * 12 + 1}, (_, index) => midiKey((octave.value + 1) * 12 + index)))
const scorePage = options.pageState ?? ref(0)
const copiedPage = ref(/** @type {{length:number,notes:ArrangeNote[]}|null} */ (null))
const backingPageInheritance = ref(/** @type {{detached:number[]}|undefined} */ (undefined))
const pageTechniques = ref(/** @type {Record<number,string>} */ ({}))
const drumBar = ref(0)
const selectedDrumBoundary = ref(/** @type {number|null} */ (null))
const drumPadBank = ref(0)
const clefs = [
  {label:'ト音記号', bass:false, octave:false, stepOffset:0},
  {label:'ト音記号 8va', bass:false, octave:true, stepOffset:-7},
  {label:'ヘ音記号', bass:true, octave:false, stepOffset:12},
  {label:'ヘ音記号 8vb', bass:true, octave:true, stepOffset:19},
]
const clefIndex = ref(isBass ? 2 : 0)
const desktopPages = options.desktopPages
const drumScore = isDrums && !!desktopPages && (!desktopPages.ranges || !!desktopApi)
if (drumScore) host.classList.add('studio-drum-score-editor')
const drumDetailOpen = ref(false)
const totalBars = () => Math.max(desktopPages ? 1 : 4, options.barCount?.() ?? 4)
const displayPages = computed(() => desktopPages?.ranges?.() ?? studioScorePages(totalBars(), desktopPages?.breaks() ?? [], desktopPages ? 8 : 4))

/** @param {number} beat */
function pageForBeat(beat) {
  if (beat < 0) return -1
  const page = displayPages.value.findIndex(({end}) => beat < end * 4)
  return page < 0 ? displayPages.value.length - 1 : page
}

if (desktopPages) watch(displayPages, (pages, previous) => {
  if (scorePage.value < 0) return
  const bar = previous[scorePage.value]?.start ?? 0
  const index = pages.findIndex(page => bar < page.end)
  scorePage.value = index < 0 ? pages.length - 1 : index
}, {flush:'sync'})
const totalBeats = () => totalBars() * 4
const chords = [[53,57,60,64],[55,59,62],[52,55,59],[57,60,64]]
const lead = new Instrument('melody')
const backing = new Instrument('chord')
const bass = new Instrument('bass')
const preview = new Instrument('melody')
preview.polyphonic = true
const drums = new DrumSynth(backing)
lead.timbre = preview.timbre = style?.melody ?? 'lead-round'
backing.timbre = style?.chord ?? 'supersaw'
drums.timbre = style?.drum ?? 'electronic'
bass.timbre = 'lead-bass-round'
lead.setVolume(.75)
backing.setVolume(.23)
bass.setVolume(.45)
drums.setVolume(.23)

if (options.empty) original.length = 0
/** @typedef {{beat:number,length:number,midi:number,role?:'R',backingTechnique?:'hold'|'strumUp'|'strumDown'|'arpeggio'|'arpeggioDown',unpitched?:boolean,notationSplit?:number,tuplet?:3|5|6|7|9|11,tupletRest?:number,tupletPitches?:Array<number|null>}} ArrangeNote */

/** @param {ArrangeNote} note */
function validNotationSplit({notationSplit, length}) {
  return notationSplit !== undefined && notationSplit > 0 && notationSplit < length ? notationSplit : undefined
}
const notes = ref(/** @type {ArrangeNote[]} */ (isDrums
  ? defaultDrumNotes(totalBars()).map(({beat, duration, midi}) => ({beat, length:duration, midi}))
  : original.map(([beat, length, midi]) => ({beat, length, midi}))))

/** @param {ArrangeNote} note */
function soundingMidi(note) {
  const root = isBass && note.role === 'R' ? options.rootForBeat?.(note.beat) : null
  return root == null ? note.midi : Math.floor(note.midi / 12) * 12 + root
}

const scoreNotes = () => isBass
  ? notes.value.map(note => ({...note, midi:soundingMidi(note)}))
  : notes.value

// Unpitched rhythm notes use a stable visual position without changing saved pitches.
const rhythmPlaceholderMidi = 67 // G4
const bassRootMidi = (/** @type {number} */ beat) => 36 + (options.rootForBeat?.(beat) ?? 0)

/** @param {number} beat @param {number} midi */
function bassDegree(beat, midi) {
  const root = options.rootForBeat?.(beat)
  if (root == null) return ''
  const base = 36 + root
  const difference = midi - base
  if (difference === 0) return 'R'
  if (difference === 12) return '8↑'
  if (difference === -12) return '8↓'
  const names = ['R', '♭2', '2', '♭3', '3', '4', '♭5', '5', '♭6', '6', '♭7', '7']
  return names[((difference % 12) + 12) % 12]
}

/** @param {ArrangeNote} note @param {number} midi */
function setFixedPitch(note, midi) {
  if (note.tupletPitches) {
    const delta = midi - note.midi
    note.tupletPitches = note.tupletPitches.map(pitch => pitch === null ? null : Math.max(minMidi, Math.min(maxMidi, pitch + delta)))
  }
  note.midi = midi
  delete note.role
  delete note.unpitched
}
const studioMelody = !options.part && host.classList.contains('studio-melody-editor')
/** @param {number} beat */
function previousPitchedNote(beat) {
  return notes.value.flatMap(soundingEvents).reduce((latest, note) =>
    note.beat < beat && !note.unpitched && (!latest || latest.beat < note.beat) ? note : latest,
    /** @type {ArrangeNote | undefined} */ (undefined))
}

const selected = ref(-1)
const tupletSlot = ref(0)
const showNoteBars = ref(!host.classList.contains('studio-melody-editor') || (!desktopApi && !!options.part))
const selection = ref(/** @type {number[]} */ ([]))
const selectionBox = ref(/** @type {{left:number,top:number,right:number,bottom:number}|null} */ (null))
/** @type {{pointer:number,x:number,y:number}|null} */
let selectionStart = null
let suppressSelectionClick = false

/** @param {number} index */
function selectNote(index) {
  selected.value = index
  tupletSlot.value = notes.value[index]?.tupletRest === 0 ? 1 : 0
  selection.value = []
}

/** @param {PointerEvent} event */
function startSelection(event) {
  suppressSelectionClick = false
  if (!event.isPrimary || event.button !== 0 || event.pointerType !== 'mouse' ||
      !(event.target instanceof Element) ||
      !event.target.closest('.arrange-staff') ||
      (event.target.closest('button:not(.arrange-beat)') &&
        !(event.shiftKey && event.target.closest('.arrange-note')))) return
  selectionStart = {pointer:event.pointerId, x:event.clientX, y:event.clientY}
}

/** @param {PointerEvent} event */
function moveSelectionBox(event) {
  const start = selectionStart
  const score = event.currentTarget
  if (!start || start.pointer !== event.pointerId || !(score instanceof HTMLElement)) return
  if (!selectionBox.value) {
    if (Math.hypot(event.clientX - start.x, event.clientY - start.y) < 5) return
    score.setPointerCapture(event.pointerId)
    score.focus({preventScroll:true})
  }
  event.preventDefault()
  selectionBox.value = {
    left:Math.min(start.x,event.clientX), right:Math.max(start.x,event.clientX),
    top:Math.min(start.y,event.clientY), bottom:Math.max(start.y,event.clientY),
  }
}

/** @param {PointerEvent} event */
function finishSelection(event) {
  if (selectionStart?.pointer !== event.pointerId) return
  const box = selectionBox.value
  cancelSelection()
  if (!box || event.type !== 'pointerup') return
  suppressSelectionClick = true
  const indices = new Set()
  const hitTargets = showNoteBars.value
    ? '.arrange-note[data-note-index]'
    : '.arrange-note[data-note-index] .tutorial-note-symbol ellipse'
  for (const target of Array.from(host.querySelectorAll(hitTargets))) {
    const {left,right,top,bottom} = target.getBoundingClientRect()
    if (right <= left || bottom <= top) continue
    if (right >= box.left && left <= box.right && bottom >= box.top && top <= box.bottom) {
      indices.add(Number(target.closest('.arrange-note')?.getAttribute('data-note-index')))
    }
  }
  stepCursor.value = null
  selectNote(-1)
  selection.value = [...indices]
}

/** @param {MouseEvent} event */
function consumeSelectionClick(event) {
  if (!suppressSelectionClick || event.detail === 0) return false
  suppressSelectionClick = false
  return true
}

/** @param {PointerEvent} [event] */
function cancelSelection(event) {
  if (event && selectionStart?.pointer !== event.pointerId) return
  selectionStart = null
  selectionBox.value = null
}

/** @param {number} delta */
function canTransposeSelection(delta) {
  return selection.value.length > 0 && selection.value.every(index => {
    const midi = soundingMidi(notes.value[index]) + delta
    return midi >= minMidi && midi <= maxMidi
  })
}

/** @param {number} delta */
function transposeSelection(delta) {
  if (!canTransposeSelection(delta)) return
  remember()
  for (const index of selection.value) setFixedPitch(notes.value[index], soundingMidi(notes.value[index]) + delta)
}

/** @param {{index:number,beat:number,length:number}[]} group @param {number} delta */
function boundedGroupOffset(group, delta) {
  const indices = new Set(group.map(note => note.index))
  let min = -Infinity, max = Infinity
  for (const note of group) {
    min = Math.max(min, pickupStart - note.beat)
    max = Math.min(max, totalBeats() - note.beat - note.length)
    for (const [index, other] of notes.value.entries()) {
      if (indices.has(index)) continue
      if (other.beat + other.length <= note.beat) min = Math.max(min, other.beat + other.length - note.beat)
      else if (other.beat >= note.beat + note.length) max = Math.min(max, other.beat - note.beat - note.length)
    }
  }
  return Math.max(min, Math.min(max, delta))
}

/** @param {number} delta */
function moveSelection(delta) {
  const group = selection.value.map(index => ({index, ...notes.value[index]}))
  const offset = boundedGroupOffset(group, delta)
  if (!offset) return
  remember()
  for (const note of group) notes.value[note.index].beat = note.beat + offset
}
const stepCursor = ref(/** @type {number|null} */ (options.empty ? 0 : null))
const chordPlaybackCursor = ref(/** @type {number|null} */ (null))
const rhythmPreview = ref(/** @type {number[]|null} */ (null))
const rhythmScale = ref(isBacking && options.sharedBackingPage ? 4 : isBass || isBacking ? 2 : 1)
const showTuplets = ref(false)
const paletteBelow = ref(!options.part && !!desktopPages?.ranges && !!options.rhythmPalette)
const canDockPalette = !!desktopPages?.ranges && !!options.rhythmPalette && !isDrums
const paletteId = `${host.id || options.part || 'melody'}-rhythm-palette`
const showPaletteSwitch = () => canDockPalette && !options.chordStrip?.active() && options.sharedBackingPage?.() === undefined
const previewTupletRest = ref(-1)
const previewTuplet = ref(/** @type {3|5|6|7|9|11|null} */ (null))
const stepDuration = ref(.5)
const swingStep = ref(0)
const swingStepLabels = new Map([[.125, "32分"], [.25, "16分"], [.375, "付点16分"], [.5, "8分"], [.75, "付点8分"], [1.5, "付点4分"]])
const inputEnabled = ref(false)
const playbackStart = ref(0)
const pickupStart = -4
const playing = ref(false)
const loading = ref(false)
const error = ref('')
const position = ref(-Infinity)
const playbackDrumStep = computed(() => Math.floor(position.value * 4))
/** @param {(note:ArrangeNote, index:number, beat:number) => number|undefined} project */
function playbackHighlights(project) {
  return computed(/** @param {Set<number>} [previous] */ previous => {
    const beat = position.value
    const next = new Set()
    if (Number.isFinite(beat)) {
      for (const [index, note] of notes.value.entries()) {
        const value = project(note, index, beat)
        if (value !== undefined) next.add(value)
      }
    }
    return previous && next.size === previous.size && [...next].every(value => previous.has(value))
      ? previous : next
  })
}
const playingNoteIndices = playbackHighlights((note, index, beat) =>
  note.beat <= beat && beat < note.beat + note.length ? index : undefined)
const playingKeyboardPitches = playbackHighlights((note, _index, beat) =>
  note.beat <= beat && beat < note.beat + note.length * .9 ? soundingMidi(note) : undefined)
const ScorePlayhead = {
  props: {start: {type:Number, required:true}, length: {type:Number, required:true}},
  setup(/** @type {{start:number,length:number}} */ props) {
    return () => {
      const beat = position.value - props.start
      return beat >= 0 && beat < props.length
        ? h('span', {class:'tutorial-playhead', style:{left:`${beat / props.length * 100}%`}})
        : null
    }
  },
}

/** @type {{bar:number, beat:number, time:number, secondsPerBeat:number, meter:number}[]} */
const scheduledBars = []
let playbackFrame = 0
/** @type {AudioContext | null} */
let playbackContext = null
/** @param {number} [receivedAt] */
function recordingTime(receivedAt) {
  if (!playbackContext) return undefined
  const age = receivedAt === undefined ? 0 : performance.now() - receivedAt
  return playbackContext.currentTime - (Number.isFinite(age) ? Math.max(0, age) / 1000 : 0)
}
/** @param {number} time */
function playbackBarAt(time) {
  for (let i = scheduledBars.length - 1; i >= 0; i--) {
    if (scheduledBars[i].time <= time) return scheduledBars[i]
  }
}
/** @type {Map<number,{beat:number,time:number,secondsPerGridBeat:number}>} */
const liveHeldNotes = new Map()
let recordedDuringPlayback = false
const liveNoteInput = () => (!options.part || isBass) && !!options.togglePlayback && playbackContext !== null

function updatePlaybackPosition() {
  if (!playbackContext || !scheduledBars.length) { playbackFrame = 0; return }
  const now = playbackContext.currentTime
  while (scheduledBars.length > 2 && scheduledBars[1].time < now - 1) scheduledBars.shift()
  const current = playbackBarAt(now)
  if (current && now >= current.time) {
    const beat = current.beat + (now - current.time) / current.secondsPerBeat
    position.value = current.bar < 0 ? -4 + Math.min(beat / current.meter, .999999) * 4 : current.bar * 4 + Math.min(beat / current.meter, 0.999999) * (desktopPages?.meter?.(current.bar) === 2 ? 2 : 4)
    scorePage.value = pageForBeat(current.bar * 4)
    if (isDrums) drumBar.value = current.bar
  }
  playbackFrame = requestAnimationFrame(updatePlaybackPosition)
}
function stopPlaybackPosition() {
  for (const midi of liveHeldNotes.keys()) finishLiveNote(midi)
  liveHeldNotes.clear()
  if (recordedDuringPlayback) inputEnabled.value = false
  recordedDuringPlayback = false
  cancelAnimationFrame(playbackFrame)
  playbackFrame = 0
  playbackContext = null
  scheduledBars.length = 0
  position.value = -Infinity
}
/** @typedef {{notes:ArrangeNote[],cursor:number|null,selected:number,selection:number[],tupletSlot:number,page:number,swingStep:number,bassTechniques:Record<number,string>,backingPageInheritance?:{detached:number[]}}} EditSnapshot */
const history = ref(/** @type {EditSnapshot[]} */ ([]))
const redoHistory = /** @type {EditSnapshot[]} */ ([])

function exportMidi() {
  const bytes = encodeScoreMidi(notes.value.flatMap(soundingEvents).map(note => ({...note, midi:soundingMidi(note)})), bpm.value, -pickupStart)
  const url = URL.createObjectURL(new Blob([bytes],{type:'audio/midi'}))
  const link = document.createElement('a')
  link.href = url
  link.download = 'oto-melody.mid'
  link.click()
  setTimeout(()=>URL.revokeObjectURL(url),1000)
}

function captureEdit() {
  return {
    notes:notes.value.map(note => ({...note})),
    cursor:stepCursor.value,
    selected:selected.value,
    selection:[...selection.value],
    tupletSlot:tupletSlot.value,
    swingStep:swingStep.value,
    page:desktopPages ? pageBounds()[0] : scorePage.value,
    bassTechniques:{...pageTechniques.value},
    backingPageInheritance:backingPageInheritance.value ? {detached:[...backingPageInheritance.value.detached]} : undefined,
  }
}

/** @param {Pick<EditSnapshot, 'cursor'|'selected'|'selection'|'tupletSlot'>} [priorSelection] */
function remember(priorSelection) {
  history.value.push({...captureEdit(), ...priorSelection})
  if (history.value.length > 100) history.value.shift()
  redoHistory.length = 0
}

/** @param {EditSnapshot} snapshot */
function restoreEdit(snapshot) {
  pendingRhythmTie.value = null
  notes.value = snapshot.notes
  pageTechniques.value = snapshot.bassTechniques
  backingPageInheritance.value = snapshot.backingPageInheritance ? {detached:[...snapshot.backingPageInheritance.detached]} : undefined
  syncTechniquePages()
  stepCursor.value = snapshot.cursor
  swingStep.value = snapshot.swingStep
  scorePage.value = desktopPages ? pageForBeat(snapshot.page) : snapshot.page
  if (isDrums && snapshot.cursor !== null) drumBar.value = Math.floor(snapshot.cursor / 4)
  if (snapshot.cursor !== null && snapshot.cursor < 0) options.selectBar?.(0, true)
  selected.value = snapshot.selected
  selection.value = [...snapshot.selection]
  tupletSlot.value = snapshot.tupletSlot
}

function undo() {
  if (drag?.backingMove) clearDrag()
  const previous = history.value.pop()
  if (!previous) return
  redoHistory.push(captureEdit())
  restoreEdit(previous)
  if (options.sharedBackingPage?.() !== undefined) {
    void nextTick(() => {
      const score = document.querySelector('#detail-melody .arrange-score')
      const target = score?.querySelector('.studio-backing-hit[aria-pressed="true"]') ??
        score?.querySelector('.studio-backing-input-position')
      if (target instanceof HTMLElement) target.focus()
    })
  }
}

function undoLabel() {
  return [h('svg', {class:'arrange-undo-icon', viewBox:'0 0 24 24', 'aria-hidden':'true'}, [
    h('path', {d:'M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-2', fill:'none', stroke:'currentColor', 'stroke-width':2, 'stroke-linecap':'round', 'stroke-linejoin':'round'}),
  ]), 'やり直し']
}

function pageBounds() {
  if (scorePage.value < 0) return [pickupStart, 0]
  if (!desktopPages) return [scorePage.value * 16, (scorePage.value + 1) * 16]
  const page = displayPages.value[scorePage.value] ?? displayPages.value.at(-1)
  return page ? [page.start * 4, page.end * 4] : [0, 0]
}

const stopSharedBackingWatch = options.sharedBackingPage ? watch(options.sharedBackingPage, (bar, previous) => {
  if (bar !== undefined && previous !== undefined) setStepCursor(Math.max(0, bar * 4))
}) : undefined

const stopSharedPageWatch = options.pageState ? watch(() => scorePage.value, () => {
  const [start, end] = pageBounds()
  const cursor = stepCursor.value
  if (cursor === null || cursor < start || cursor >= end) {
    const selectedNote = notes.value[selected.value]
    if (selectedNote && selectedNote.beat >= start && selectedNote.beat < end) stepCursor.value = selectedNote.beat
    else setStepCursor(start)
  }
}) : undefined

function pageNavigation() {
  if (desktopPages?.ranges) return null
  const [start, end] = pageBounds()
  const navigation = scorePagination({
    page:scorePage.value, pageSize:desktopPages ? 8 : 4, totalBars:totalBars(), label:drumScore ? 'ドラムのページ' : '楽譜のページ', leadingLabel:'page', minPage:-1, hideRange:true,
    barRange:desktopPages ? {first:start / 4 + 1, last:end / 4} : undefined,
    onPageChange:page=>{
      scorePage.value = page
      if (desktopPages && (page >= 0 || drumScore)) setStepCursor(pageBounds()[0])
    },
  })
  return navigation
}

function displayedLanes() {
  const [start, end] = pageBounds()
  if (start < 0) return [start]
  if (!desktopPages) {
    const step = options.rhythmPalette ? 4 : 8
    return Array.from({length:(end - start) / step}, (_, offset) => start + offset * step)
  }
  const lanes = []
  for (let beat = start; beat < end; beat += 8) lanes.push(beat)
  return lanes
}

const bassTechniques = /** @type {const} */ ([['none','なし'], ['previous','前ページと同じ'], ['straight8','8分刻み'], ['straight4','4分刻み'], ['straight16','16分刻み'], ['offbeat','裏拍'], ['support_hold','ロングトーン']])
/** @param {string} technique @param {number} start @param {number} end */
function makeBassTechnique(technique, start, end) {
  const step = technique === 'straight16' ? .25 : technique === 'straight4' ? 1 : technique === 'support_hold' ? 4 : .5
  const result = /** @type {ArrangeNote[]} */ ([])
  for (let beat = start; beat < end; beat += step) {
    if (technique === 'offbeat' && Math.floor(beat * 2) % 2 === 0) continue
    if (isBacking) {
      result.push({beat, length:Math.min(step, end - beat), midi:rhythmPlaceholderMidi, unpitched:true})
      continue
    }
    const root = options.rootForBeat?.(beat)
    if (root == null && technique !== 'straight8') continue
    result.push({beat, length:Math.min(step, end - beat), midi:36 + (root ?? 0),
      ...(technique === 'straight8' ? {role:'R'} : {})})
  }
  return result
}

const beatsPerTechniquePage = isDrums ? 32 : 16

/** @param {typeof notes.value} source @param {number} page */
function techniquePageNotes(source, page) {
  const start = page * beatsPerTechniquePage
  return notesInBeatRange(source, start, start + beatsPerTechniquePage)
}

/** @param {ArrangeNote[]} source @param {number} start @param {number} end */
function notesInBeatRange(source, start, end) {
  return source.flatMap(note => {
    const beat = Math.max(start, note.beat)
    const length = Math.min(end, note.beat + note.length) - beat
    return length > 0 ? [{...note, beat, length}] : []
  })
}

/** @param {typeof notes.value} source @param {number} page @param {typeof notes.value} replacement */
function replaceTechniquePage(source, page, replacement) {
  const start = page * beatsPerTechniquePage
  return replaceBeatRange(source, start, start + beatsPerTechniquePage, replacement)
}

/** @param {ArrangeNote[]} source @param {number} start @param {number} end @param {ArrangeNote[]} replacement */
function replaceBeatRange(source, start, end, replacement) {
  const retained = source.flatMap(note => {
    const noteEnd = note.beat + note.length
    if (noteEnd <= start || note.beat >= end) return [note]
    return [note.beat < start ? {...note, length:start - note.beat} : null, noteEnd > end ? {...note, beat:end, length:noteEnd - end} : null].filter(note => note !== null)
  })
  return [...retained, ...replacement].sort((a,b) => a.beat - b.beat)
}

/** @type {typeof notes.value} */
let pageEditBaseline = notes.value.map(note => ({...note}))

function syncTechniquePages() {
  let updated = notes.value
  if (isBacking && desktopPages && backingPageInheritance.value) {
    const [source, ...pages] = displayPages.value
    if (source) {
      const sourceStart = source.start * 4
      const sourceEnd = source.end * 4
      const length = sourceEnd - sourceStart
      const pattern = notesInBeatRange(updated, sourceStart, sourceEnd)
      for (const page of pages) {
        if (backingPageInheritance.value.detached.includes(page.start)) continue
        const start = page.start * 4
        const end = page.end * 4
        const copied = []
        for (let offset = start; offset < end; offset += length) {
          for (const note of pattern) {
            const beat = offset + note.beat - sourceStart
            if (beat < end) copied.push({...note, beat, length:Math.min(note.length, end - beat)})
          }
        }
        if (JSON.stringify(copied) !== JSON.stringify(notesInBeatRange(updated, start, end))) {
          updated = replaceBeatRange(updated, start, end, copied)
        }
      }
    }
  }
  const visited = new Set()
  /** @param {number} page */
  function resolve(page) {
    if (visited.has(page)) return
    visited.add(page)
    const technique = pageTechniques.value[page]
    const source = technique === 'previous' ? page - 1 : pageTechniqueSource(technique, page)
    const limit = totalBars() * 4
    if (source === undefined || source < 0 || source * beatsPerTechniquePage >= limit || page * beatsPerTechniquePage >= limit) return
    resolve(source)
    const offset = (page - source) * beatsPerTechniquePage
    const copied = techniquePageNotes(updated, source).flatMap(note => {
      const beat = note.beat + offset
      return beat < limit ? [{...note, beat, length:Math.min(note.length, limit - beat)}] : []
    })
    if (JSON.stringify(copied) !== JSON.stringify(techniquePageNotes(updated, page))) {
      updated = replaceTechniquePage(updated, page, copied)
    }
  }
  Object.keys(pageTechniques.value).forEach(page => resolve(Number(page)))
  if (desktopPages) {
    pageTechniques.value = isBacking
      ? Object.fromEntries(Object.entries(pageTechniques.value).filter(([, value]) =>
          value !== 'previous' && !value.startsWith('page:')))
      : {}
  }
  if (updated !== notes.value) {
    const prior = notes.value
    selected.value = updated.indexOf(prior[selected.value])
    selection.value = selection.value.map(index => updated.indexOf(prior[index])).filter(index => index >= 0)
    notes.value = updated
  }
  pageEditBaseline = notes.value.map(note => ({...note}))
}

const stopBackingPageWatch = desktopPages && isBacking ? watch(displayPages, (pages, previous) => {
  if (!backingPageInheritance.value) return
  const original = previous.filter(page => backingPageInheritance.value?.detached.includes(page.start))
  backingPageInheritance.value.detached = pages.slice(1)
    .filter(page => original.some(range => page.start < range.end && page.end > range.start))
    .map(page => page.start)
  syncTechniquePages()
}, {flush:'sync'}) : undefined

const stopTechniquePageWatch = watch(notes, () => {
  if (desktopPages && !isBacking) { pageEditBaseline = notes.value.map(note => ({...note})); return }
  if (isBacking && desktopPages && backingPageInheritance.value) {
    for (const page of displayPages.value.slice(1)) {
      const start = page.start * 4
      const end = page.end * 4
      if (!backingPageInheritance.value.detached.includes(page.start) &&
          JSON.stringify(notesInBeatRange(notes.value, start, end)) !== JSON.stringify(notesInBeatRange(pageEditBaseline, start, end))) {
        backingPageInheritance.value.detached.push(page.start)
      }
    }
    syncTechniquePages()
    return
  }
  const pages = Math.ceil(totalBars() * 4 / beatsPerTechniquePage)
  for (let page = 0; page < pages; page++) {
    const technique = pageTechniques.value[page]
    if (technique !== 'custom' && JSON.stringify(techniquePageNotes(notes.value, page)) !== JSON.stringify(techniquePageNotes(pageEditBaseline, page))) {
      pageTechniques.value[page] = 'custom'
    }
  }
  syncTechniquePages()
}, {deep:true})

/** @param {number} page */
function hasOriginalTechnique(page) {
  const technique = pageTechniques.value[page]
  if (technique && technique !== 'custom') return false
  const hits = techniquePageNotes(notes.value, page)
  if (!isDrums) return hits.length > 0
  if (technique === 'custom') return true
  const firstBeat = page * beatsPerTechniquePage
  const endBeat = Math.min(firstBeat + beatsPerTechniquePage, totalBars() * 4)
  return hits.length > 0 && (hits.length !== endBeat - firstBeat ||
    hits.some((note, i) => note.beat !== firstBeat + i || note.midi !== 0 || note.length !== .25))
}

/** @param {number} page @param {string} technique */
function applyPageTechnique(page, technique) {
  const source = pageTechniqueSource(technique, page)
  if (source === undefined || !hasOriginalTechnique(source) || liveNoteInput()) return
  remember()
  selectNote(-1)
  pageTechniques.value[page] = technique
  syncTechniquePages()
}

/** @param {number} page */
function canUsePreviousPage(page) {
  const visited = new Set([page])
  if (page <= 0) return false
  let source = /** @type {number|undefined} */ (page - 1)
  while (source !== undefined) {
    if (visited.has(source)) return false
    visited.add(source)
    source = pageTechniques.value[source] === 'previous' ? source - 1 : pageTechniqueSource(pageTechniques.value[source], source)
  }
  return true
}

/** @param {number} page */
function pageTechniquePicker(page) {
  const builtIn = isBass || isBacking ? bassTechniques : []
  const current = pageTechniques.value[page]
  const source = pageTechniqueSource(current, page)
  const sourceLabel = (/** @type {number} */ index) => desktopPages ? `${index * 4 + 1}〜${Math.min(totalBars(), index * 4 + 4)}小節` : `ページ ${index + 1}`
  const label = source === undefined
    ? builtIn.find(([id]) => id === current)?.[1] ?? 'オリジナル'
    : sourceLabel(source)
  return h('label', {class:isDrums ? 'arrange-drum-technique' : 'arrange-bass-technique'}, [
    h('span', '奏法'),
    h('select', {'aria-label':desktopPages ? `${sourceLabel(page)}に適用する${partLabel}の奏法` : `表示中のページに適用する${partLabel}の奏法`, value:'', disabled:liveNoteInput() || page < 0,
      onChange:(/** @type {Event} */ event)=>{
        const select = /** @type {HTMLSelectElement} */ (event.currentTarget)
        if (select.value.startsWith('page:')) applyPageTechnique(page, select.value)
        else applyBassTechnique(select.value, page)
        select.value = ''
      }},
    [h('option', {value:'', disabled:true}, label),
      ...builtIn.map(([id, text])=>h('option', {value:id, disabled:id === 'previous' && !canUsePreviousPage(page)}, text)),
      ...Array.from({length:Math.ceil(totalBars() * 4 / beatsPerTechniquePage)}, (_, index) => index !== page && hasOriginalTechnique(index)
        ? h('option', {value:`page:${index}`}, sourceLabel(index)) : null)]),
  ])
}

/** @param {string} technique @param {number} page */
function applyBassTechnique(technique, page) {
  if (!bassTechniques.some(([id]) => id === technique) || page < 0 || (technique === 'previous' && !canUsePreviousPage(page))) return
  const start = page * beatsPerTechniquePage
  const pageEnd = start + beatsPerTechniquePage
  const generated = technique === 'custom' ? techniquePageNotes(notes.value, page) : technique === 'none' || technique === 'previous' ? [] : makeBassTechnique(technique, start, Math.min(pageEnd, totalBeats()))
  remember()
  selectNote(-1)
  notes.value = replaceTechniquePage(notes.value, page, generated)
  pageTechniques.value[page] = technique
  syncTechniquePages()
}

/** @param {{pages:{start:number,end:number,name?:string}[],index:number}} score */
function scoreTechniquePicker({pages, index}) {
  const page = pages[index]
  const start = (page?.start ?? 0) * 4
  const end = (page?.end ?? 0) * 4
  const pageLabel = (/** @type {{start:number,end:number,name?:string}} */ range) => range.name ?? (range.end === range.start + 1
    ? `${range.end}小節` : `${range.start + 1}〜${range.end}小節`)
  const current = notesInBeatRange(notes.value, start, end)
  const presets = isBass || isBacking ? bassTechniques.filter(([id]) => id !== 'none' && id !== 'previous') : []
  const linked = isBacking && !!page && page.start > 0 && !!backingPageInheritance.value &&
    !backingPageInheritance.value.detached.includes(page.start)
  const label = linked ? '先頭シートと同じ' : presets.find(([id]) => {
    const pattern = makeBassTechnique(id, start, end)
    return current.length === pattern.length && current.every((note, i) =>
      note.unpitched === pattern[i].unpitched && note.role === pattern[i].role &&
      note.midi === pattern[i].midi && !note.tuplet && !note.backingTechnique &&
      note.beat === pattern[i].beat && note.length === pattern[i].length)
  })?.[1] ?? 'オリジナル'
  return h('div', {class:'part-choice-picker studio-page-choice'}, [
    h('select', {
      'aria-label':page ? `${pageLabel(page)}に適用する${partLabel}の奏法` : `${partLabel}の奏法`,
      value:'', disabled:!page || liveNoteInput(),
      onChange:(/** @type {Event} */ event) => {
        const select = /** @type {HTMLSelectElement} */ (event.currentTarget)
        const technique = select.value
        select.value = ''
        if (!page || !technique) return
        const source = technique.startsWith('score:') ? pages[Number(technique.slice(6))] : undefined
        const generated = /** @type {ArrangeNote[]} */ ([])
        if (source) {
          const sourceStart = source.start * 4
          const span = (source.end - source.start) * 4
          const pattern = notesInBeatRange(notes.value, sourceStart, source.end * 4)
          for (let offset = start; offset < end; offset += span) {
            for (const note of pattern) {
              const beat = offset + note.beat - sourceStart
              if (beat < end) generated.push({...note, beat, length:Math.min(note.length, end - beat)})
            }
          }
        } else if (technique !== 'none') generated.push(...makeBassTechnique(technique, start, end))
        remember()
        selectNote(-1)
        if (isBacking && backingPageInheritance.value && page.start > 0 &&
            !backingPageInheritance.value.detached.includes(page.start)) {
          backingPageInheritance.value.detached.push(page.start)
        }
        for (let block = Math.floor(start / beatsPerTechniquePage); block * beatsPerTechniquePage < end; block++) {
          delete pageTechniques.value[block]
        }
        notes.value = replaceBeatRange(notes.value, start, end, generated)
      },
    }, [
      h('option', {value:'', disabled:true}, label),
      ...presets.map(([id, text]) => h('option', {value:id}, text)),
      ...pages.flatMap((range, i) => i === index || !notes.value.some(note =>
        note.beat < range.end * 4 && note.beat + note.length > range.start * 4) ? [] : [
        h('option', {value:`score:${i}`}, `${pageLabel(range)}の奏法をコピー`),
      ]),
      h('option', {value:'none', disabled:current.length === 0}, 'シートの譜面を空にする'),
    ]),
  ])
}

function copyPage() {
  const [start, end] = pageBounds()
  copiedPage.value = {
    length:end - start,
    notes:notesInBeatRange(notes.value, start, end).map(note => ({...note, beat:note.beat - start})),
  }
}

function pastePage() {
  const page = copiedPage.value
  if (!page) return
  const [start, end] = pageBounds()
  const targetEnd = Math.min(end, start + page.length)
  const pasted = page.notes.flatMap(note => {
    const beat = start + note.beat
    return beat < targetEnd ? [{...note, beat, length:Math.min(note.length, targetEnd - beat)}] : []
  })
  remember()
  notes.value = replaceBeatRange(notes.value, start, targetEnd, pasted)
  selectNote(-1)
}

function renderClearAllNotes() {
  return h('button', {
    type:'button',
    class:'arrange-clear-page',
    title:`${partLabel}の全セクションからノートを削除`,
    disabled:liveNoteInput() || notes.value.length === 0,
    onClick:() => {
      if (liveNoteInput() || !notes.value.length) return
      remember()
      pendingRhythmTie.value = null
      notes.value = []
      pageTechniques.value = {}
      selectNote(-1)
    },
  }, studioMelody ? '曲全体のノートを削除' : '全ノートを削除')
}

function canClearPage() {
  const [start, end] = pageBounds()
  return notes.value.some(note => note.beat < end && note.beat + note.length > start)
}

function clearPage() {
  if (!canClearPage()) return
  const [start, end] = pageBounds()
  remember()
  notes.value = notes.value.flatMap(note => {
    const noteEnd = note.beat + note.length
    if (note.beat >= end || noteEnd <= start) return [note]
    return [
      ...(note.beat < start ? [{...note, length:start - note.beat}] : []),
      ...(noteEnd > end ? [{...note, beat:end, length:noteEnd - end}] : []),
    ]
  })
  selectNote(-1)
}

function redo() {
  const next = redoHistory.pop()
  if (!next) return
  history.value.push(captureEdit())
  restoreEdit(next)
}

/** @param {Event} event */
function changeTempo(event) {
  const input = /** @type {HTMLInputElement} */ (event.target)
  const next = Number(input.value)
  if (next === bpm.value) return
  const wasPlaying = playing.value || loading.value
  const currentBeat = Number.isFinite(position.value) ? Math.floor(position.value * 8) / 8 : playbackStart.value
  if (wasPlaying) stop()
  bpm.value = next
  if (wasPlaying) { playbackStart.value = currentBeat; void play() }
}
let timer = 0
let generation = 0
let previewGeneration = 0

function stop() {
  generation++
  previewGeneration++
  clearInterval(timer)
  playing.value = loading.value = false
  position.value = -Infinity
  lead.silence()
  backing.silence()
  bass.silence()
  preview.silence()
  drums.silence()
}

async function play() {
  if (options.togglePlayback) { options.togglePlayback(); return }
  if (playing.value || loading.value) { stop(); return }
  const request = ++generation
  loading.value = true
  error.value = ''
  try {
    await Promise.all([lead.ready(), backing.ready(), bass.ready()])
    if (request !== generation || !lead.context) return
    const context = lead.context
    const origin = context.currentTime + .06
    const initialBeat = playbackStart.value === 0 && notes.value.some(note => note.beat < 0)
      ? pickupStart : playbackStart.value
    const beatSeconds = 60 / bpm.value
    let step = 0
    playing.value = true
    const tick = () => {
      const now = context.currentTime
      position.value = now >= origin ? (initialBeat + (now - origin) / beatSeconds) % totalBeats() : -Infinity
      step = Math.max(step, Math.ceil((now - origin - .04) * 8 / beatSeconds))
      const events = notes.value.flatMap(soundingEvents)
      while (origin + step * beatSeconds / 8 < now + .1) {
        const beat = (initialBeat + step / 8) % totalBeats()
        const time = origin + step * beatSeconds / 8
        const chord = chords[Math.floor(beat / 4) % chords.length]
        if (beat >= 0 && Number.isInteger(beat)) {
          drums.hitAt('kick', time, .65)
          if (beat % 2 === 1) drums.hitAt('snare', time, .45)
        } else if (beat % 1 === .5) {
          drums.hitAt('hat', time, .32)
          backing.playAt(chord, time, beatSeconds * .38)
          bass.playAt([chord[0]], time, beatSeconds * .43)
        }
        for (const note of events) {
          const offset = note.beat - beat
          if (offset < -1e-9 || offset >= .125 - 1e-9) continue
          const noteTime = time + offset * beatSeconds
          if (note.unpitched) lead.playUnpitchedAt(noteTime)
          else lead.playAt([note.midi], noteTime, beatSeconds * note.length * .9)
        }
        step++
      }
    }
    tick()
    timer = window.setInterval(tick, 25)
  } catch {
    if (request === generation) {
      stop()
      error.value = '音声を開始できませんでした。もう一度お試しください。'
    }
  } finally {
    if (request === generation) loading.value = false
  }
}

/** @param {number} midi @param {boolean} held */
function setPitchHeld(midi, held) {
  heldPitches.value = held ? [...new Set([...heldPitches.value, midi])] : heldPitches.value.filter(pitch => pitch !== midi)
}

/** @param {number} midi @param {number} [receivedAt] */
function choosePitch(midi, receivedAt, fromBassPad = false, fromMidi = false) {
  if (midi < minMidi || midi > maxMidi) return
  const index = selected.value
  if (liveNoteInput()) {
    const now = recordingTime(receivedAt)
    const bar = now === undefined ? undefined : playbackBarAt(now)
    if (inputEnabled.value && bar && now !== undefined && now >= bar.time) {
      const beat = (bar.beat + (now - bar.time) / bar.secondsPerBeat) * 4 / bar.meter
      if (beat < 4) {
        const offset = Math.max(0, Math.min(3.75, Math.round(beat * 4) / 4))
        finishLiveNote(midi, receivedAt)
        const start = (bar.bar < 0 ? -4 : bar.bar * 4) + offset
        if (writeStep([midi], start, true)) {
          recordedDuringPlayback = true
          liveHeldNotes.set(midi, {beat:start, time:now, secondsPerGridBeat:bar.secondsPerBeat * bar.meter / 4})
        }
      }
    }
  } else if (options.rhythmPalette && index >= 0 && (!isBass || notes.value[index].tuplet || fromBassPad)) {
    const note = notes.value[index]
    remember()
    if (note.tuplet) {
      const pitches = note.tupletPitches?.slice() ?? Array.from({length:note.tuplet}, (_, slot) =>
        slot === note.tupletRest || note.unpitched || note.role === 'R' ? null : note.midi)
      pitches[tupletSlot.value] = midi
      note.tupletPitches = pitches
      let nextSlot = tupletSlot.value + 1
      if (nextSlot === note.tupletRest) nextSlot++
      if (nextSlot < note.tuplet) {
        tupletSlot.value = nextSlot
        previewPitch(midi, fromMidi)
        return
      }
      delete note.unpitched
    } else setFixedPitch(note, midi)
    const next = notes.value.map((candidate, nextIndex) => ({candidate, nextIndex}))
      .filter(({candidate}) => candidate.beat > note.beat)
      .sort((a, b) => a.candidate.beat - b.candidate.beat)[0]
    selectNote(next?.nextIndex ?? -1)
    if (next) scorePage.value = pageForBeat(next.candidate.beat)
  } else if (inputEnabled.value && stepCursor.value !== null) writeStep([midi])
  else if (inputEnabled.value && index >= 0 && (notes.value[index].role || notes.value[index].midi !== midi)) {
    if (!drag) remember()
    setFixedPitch(notes.value[index], midi)
  }
  previewPitch(midi, fromMidi)
}

/** @param {number} midi */
function previewPitch(midi, fromMidi = false) {
  const request = ++previewGeneration
  const ready = options.previewBass
    ? options.previewBass.ready()
    : preview.ready().then(() => preview.context)
  void ready.then(context => {
    if ((!fromMidi && request !== previewGeneration) || !context) return
    const time = context.currentTime + .01
    if (options.previewBass) {
      options.previewBass.playAt(midi, time)
      return
    }
    if (options.previewTimbre) preview.setTimbre(options.previewTimbre())
    preview.playAt([midi], time, .24)
  }).catch(() => {
    if (request === previewGeneration) error.value = '鍵盤の音を再生できませんでした。'
  })
}

function reset() {
  remember()
  notes.value = original.map(([beat, length, midi]) => ({beat, length, midi}))
  selectNote(-1)
  stepCursor.value = options.empty ? 0 : null
  playbackStart.value = 0
}

function deleteSelectedNote() {
  if (selected.value < 0 && !selection.value.length) return
  remember()
  const indices = new Set(selection.value.length ? selection.value : [selected.value])
  const firstBeat = Math.min(...[...indices].map(index => notes.value[index]?.beat ?? Infinity))
  notes.value = notes.value.filter((_, index) => !indices.has(index))
  let previous = -1
  for (let index = 0; index < notes.value.length; index++) {
    if (notes.value[index].beat < firstBeat && (previous < 0 || notes.value[index].beat >= notes.value[previous].beat)) previous = index
  }
  selectNote(previous)
  if (previous >= 0) {
    const beat = notes.value[previous].beat
    const [start, end] = pageBounds()
    if (beat < start || beat >= end) scorePage.value = pageForBeat(beat)
  }
  void nextTick(() => {
    const score = host.querySelector('.arrange-score')
    if (score instanceof HTMLElement) score.focus()
  })
}

/** @param {number} midi @param {number} [receivedAt] */
function finishLiveNote(midi, receivedAt) {
  const held = liveHeldNotes.get(midi)
  if (!held) return
  liveHeldNotes.delete(midi)
  const note = notes.value.find(item => item.beat === held.beat && item.midi === midi)
  const now = recordingTime(receivedAt)
  if (!note || now === undefined) return
  const length = Math.max(.25, Math.round((now - held.time) / held.secondsPerGridBeat * 4) / 4)
  const end = Math.min(totalBeats(), note.beat + length)
  notes.value = notes.value.flatMap(other => {
    if (other === note || other.beat >= end || other.beat + other.length <= note.beat) return [other]
    const otherEnd = other.beat + other.length
    return otherEnd > end ? [{...other, beat:end, length:otherEnd - end}] : []
  })
  note.length = end - note.beat
}

/** @param {readonly number[]} pitches @param {number|null} start @param {boolean} realtime */
function writeStep(pitches, start = stepCursor.value, realtime = false) {
  if (start === null || start >= totalBeats()) return false
  remember()
  const base = stepDuration.value
  const pairBeatsRemaining = Math.abs(swingStep.value) === 2
    ? base * (swingStep.value < 0 ? 1.5 : .5)
    : base * 2
  const paired = !realtime && pitches.length > 0 && swingStep.value !== 0 &&
    swingStepLabels.has(base * .5) && swingStepLabels.has(base * 1.5) &&
    start + pairBeatsRemaining <= totalBeats()
  const duration = paired ? stepDuration.value * (swingStep.value === 1 || swingStep.value === -2 ? 1.5 : .5) : stepDuration.value
  const end = Math.min(totalBeats(), start + duration)
  const updated = []
  for (const note of notes.value) {
    const noteEnd = note.beat + note.length
    if ((isDrums && pitches.length && !pitches.includes(note.midi)) || noteEnd <= start || note.beat >= end) {
      updated.push(note)
      continue
    }
    if (note.beat < start) updated.push({...note, length:start - note.beat})
    if (noteEnd > end) updated.push({...note, beat:end, length:noteEnd - end})
  }
  for (const midi of new Set(pitches)) updated.push({beat:start, length:end - start, midi})
  notes.value = updated.sort((a,b) => a.beat - b.beat)
  selectNote(-1)
  if (realtime) return true
  if (paired) swingStep.value = Math.abs(swingStep.value) === 1 ? swingStep.value * 2 : 0
  stepCursor.value = end
  if (isDrums && end < totalBeats()) drumBar.value = Math.floor(end / 4)
  if (end >= 0 && end < totalBeats() && pageForBeat(Math.max(0, start)) !== pageForBeat(end)) {
    scorePage.value = pageForBeat(end)
  }
  return true
}

function extensionTarget() {
  if (selection.value.length) return null
  const selectedNote = notes.value[selected.value]
  if (!selectedNote && !inputEnabled.value) return null
  const cursor = selectedNote ? selectedNote.beat + selectedNote.length : stepCursor.value
  if (cursor === null) return null
  const index = selectedNote ? selected.value : notes.value.findIndex(note => Math.abs(note.beat + note.length - cursor) < 1e-7)
  if (index < 0) return null
  const indices = isBacking ? notes.value.flatMap((note, i) => Math.abs(note.beat - notes.value[index].beat) < 1e-7 && Math.abs(note.beat + note.length - cursor) < 1e-7 ? [i] : []) : [index]
  const next = notes.value.reduce((earliest, note, other) => {
    if (indices.includes(other) || note.beat + note.length <= cursor) return earliest
    return Math.min(earliest, Math.max(cursor, note.beat))
  }, totalBeats())
  const end = Math.min(cursor + stepDuration.value, next)
  return end > cursor + 1e-7 ? {indices, cursor, end} : null
}

function extendPreviousNote() {
  const target = extensionTarget()
  if (!target) return
  remember()
  for (const index of target.indices) notes.value[index].length += target.end - target.cursor
  if (selected.value >= 0) return
  stepCursor.value = target.end
  if (target.end < totalBeats()) scorePage.value = pageForBeat(Math.max(0, target.end))
}

const bassShortening = .25

function bassShorteningTarget() {
  const indices = selection.value.length ? selection.value : selected.value >= 0 ? [selected.value]
    : inputEnabled.value ? [notes.value.findIndex(note => Math.abs(note.beat + note.length - (stepCursor.value ?? Infinity)) < 1e-7)] : []
  return indices.filter(index => notes.value[index]?.length > bassShortening + 1e-7)
}

function shortenBassNote() {
  const indices = bassShorteningTarget()
  if (!indices.length) return
  remember()
  for (const index of indices) {
    const note = notes.value[index]
    note.length -= bassShortening
    if (note.notationSplit !== undefined && note.notationSplit >= note.length) delete note.notationSplit
  }
  if (selected.value >= 0 || selection.value.length) return
  const note = notes.value[indices[0]]
  stepCursor.value = note.beat + note.length
  scorePage.value = pageForBeat(Math.max(0, stepCursor.value))
}

function nextSelectedNote() {
  const current = notes.value[selected.value]
  if (!current || selection.value.length) return -1
  return notes.value.reduce((next, note, index) =>
    note.beat > current.beat && (next < 0 || note.beat < notes.value[next].beat) ? index : next, -1)
}

function connectTarget() {
  const next = nextSelectedNote()
  const first = notes.value[selected.value]
  const second = notes.value[next]
  return second && first.role === second.role && soundingMidi(first) === soundingMidi(second) ? next : -1
}

function extendSelectedOrPrevious() {
  if (connectTarget() >= 0) connectSelectedNote()
  else extendPreviousNote()
}

function backingConnectTarget() {
  const first = notes.value[selected.value]
  if (!isBacking || !first || first.tuplet) return null
  const end = first.beat + first.length
  const next = notes.value.find(note => Math.abs(note.beat - end) < 1e-7)
  if (!next || next.tuplet) return null
  const firstGroup = notes.value.filter(note => Math.abs(note.beat - first.beat) < 1e-7 && Math.abs(note.length - first.length) < 1e-7)
  const nextGroup = notes.value.filter(note => Math.abs(note.beat - next.beat) < 1e-7 && Math.abs(note.length - next.length) < 1e-7)
  if (firstGroup.length !== nextGroup.length || firstGroup.some(note => !nextGroup.some(other => note.midi === other.midi && note.unpitched === other.unpitched))) return null
  // Compare the effective chord throughout both blocks, including bar boundaries.
  if (options.chordChanges) {
    let chord
    for (let bar = 0; bar <= Math.floor((next.beat + next.length - 1e-7) / 4); bar++) {
      for (const change of options.chordChanges(bar)) {
        const beat = bar * 4 + change.position
        if (beat <= first.beat + 1e-7) chord = change.label
        else if (beat < next.beat + next.length - 1e-7 && change.label !== chord) return null
      }
    }
  }
  return {firstGroup, nextGroup, end:next.beat + next.length}
}

function connectBackingBlocks() {
  const target = backingConnectTarget()
  if (!target) return
  remember()
  for (const note of target.firstGroup) note.length = target.end - note.beat
  notes.value = notes.value.filter(note => !target.nextGroup.includes(note))
  selectNote(notes.value.indexOf(target.firstGroup[0]))
  if (target.firstGroup.length > 1) selection.value = target.firstGroup.map(note => notes.value.indexOf(note))
}

/** Split all ordinary notes crossing the chosen position into separate attacks.
 * @param {number|null} beat */
function cutAt(beat) {
  if (beat === null || !Number.isFinite(beat) || liveNoteInput()) return
  const crossing = notes.value.filter(note => !note.tuplet && note.beat < beat - 1e-7 && note.beat + note.length > beat + 1e-7)
  if (!crossing.length) return
  remember()
  notes.value = notes.value.flatMap(note => {
    if (!crossing.includes(note)) return [note]
    const {notationSplit, ...rest} = note
    return [{...rest, length:beat - note.beat}, {...rest, beat, length:note.beat + note.length - beat}]
  }).sort((a,b) => a.beat - b.beat)
  selectNote(-1)
  stepCursor.value = beat
}

function untieSelectedNote() {
  const note = notes.value[selected.value]
  if (!note) return
  const split = validNotationSplit(note) ?? (Math.floor(note.beat / 4 + 1) * 4 - note.beat)
  if (split <= 0 || split >= note.length || note.tuplet) return
  remember()
  const {notationSplit, ...rest} = note
  notes.value.splice(selected.value, 1,
    {...rest, length:split},
    {...rest, beat:note.beat + split, length:note.length - split})
}

function connectSelectedNote() {
  const next = connectTarget()
  if (next < 0) return
  remember()
  const current = notes.value[selected.value]
  current.length = Math.max(current.beat + current.length, notes.value[next].beat + notes.value[next].length) - current.beat
  notes.value.splice(next, 1)
  if (next < selected.value) selected.value--
  void nextTick(() => {
    const score = host.querySelector('.arrange-score')
    if (score instanceof HTMLElement) score.focus()
  })
}

/** @param {number} direction */
function selectAdjacentNote(direction) {
  const ordered = notes.value.map((note, index) => ({beat:note.beat, index})).sort((a,b) => a.beat - b.beat || a.index - b.index)
  const position = ordered.findIndex(note => note.index === selected.value)
  const adjacent = ordered[position + direction]
  if (position < 0 || !adjacent) return
  selectNote(adjacent.index)
  const [start, end] = pageBounds()
  if (adjacent.beat < start || adjacent.beat >= end) scorePage.value = pageForBeat(adjacent.beat)
  void nextTick(() => {
    const score = host.querySelector('.arrange-score')
    if (score instanceof HTMLElement) score.focus()
  })
}

function selectedRhythmPairs() {
  const indices = new Set(selection.value)
  const pairs = []
  for (const index of [...indices].sort((a, b) => a - b)) {
    if (!indices.has(index) || !indices.has(index + 1)) continue
    const first = notes.value[index]
    const second = notes.value[index + 1]
    if (!first || !second || first.length !== second.length ||
        first.beat + first.length !== second.beat ||
        !swingStepLabels.has(first.length * .5) || !swingStepLabels.has(first.length * 1.5)) continue
    pairs.push([first, second])
    indices.delete(index + 1)
  }
  return pairs
}

/** @param {number} beat */
function setStepCursor(beat) {
  if (pendingRhythmTie.value !== beat) pendingRhythmTie.value = null
  swingStep.value = 0
  selectNote(-1)
  stepCursor.value = beat
  if (isDrums) drumBar.value = beat < 0 ? -1 : Math.floor(beat / 4)
  playbackStart.value = beat
  if (playing.value || loading.value) {
    stop()
    void play()
  }
}

/** @param {number} index */
function timingBounds(index) {
  if (isAccompaniment) {
    const note = notes.value[index]
    const peers = isDrums ? notes.value.filter(other => other.midi === note.midi) : notes.value
    return {
      earliest: peers.filter(other => other.beat < note.beat).reduce((end, other) => Math.max(end, other.beat + other.length), pickupStart),
      latest: peers.filter(other => other.beat > note.beat).reduce((start, other) => Math.min(start, other.beat), totalBeats()),
    }
  }
  const previous = notes.value[index - 1]
  return {
    earliest: previous ? previous.beat + previous.length : pickupStart,
    latest: notes.value[index + 1]?.beat ?? totalBeats(),
  }
}

/** @param {number} duration */
function canSetDuration(duration) {
  const index = selected.value
  return index < 0 || notes.value[index].beat + duration <= timingBounds(index).latest
}

async function playRestClick() {
  const request = ++previewGeneration
  try {
    const context = audioContext()
    if (context.state !== 'running') await context.resume()
    if (request !== previewGeneration || context.state !== 'running') return
    const time = context.currentTime
    const oscillator = context.createOscillator()
    const gain = context.createGain()
    oscillator.type = 'sine'
    oscillator.frequency.value = 850
    gain.gain.setValueAtTime(.07, time)
    gain.gain.exponentialRampToValueAtTime(.001, time + .035)
    oscillator.connect(gain)
    gain.connect(context.destination)
    oscillator.onended = () => { oscillator.disconnect(); gain.disconnect() }
    oscillator.start(time)
    oscillator.stop(time + .04)
  } catch {
    // Audio can be unavailable while the score remains editable.
  }
}

/** @param {number} duration @param {boolean} rest */
function useDuration(duration, rest) {
  swingStep.value = 0
  if (rest) {
    const note = studioMelody ? notes.value[selected.value] : undefined
    if (note) {
      remember()
      notes.value = notes.value.filter((_, index) => index !== selected.value)
      selectNote(-1)
      stepCursor.value = note.beat + note.length
      void playRestClick()
      return
    }
    if (!inputEnabled.value || stepCursor.value === null || stepCursor.value >= totalBeats()) return
    stepDuration.value = duration
    if (writeStep([])) void playRestClick()
    return
  }
  if (!canSetDuration(duration)) return
  const note = notes.value[selected.value]
  if (note && note.length !== duration) {
    remember()
    note.length = duration
  }
  stepDuration.value = duration
}

/** @type {{pointer:number,index:number,x:number,y:number,width:number,beats:number,beat:number,length:number,pitchAnchor:number,originRow:number,priorSelection:Pick<EditSnapshot, 'cursor'|'selected'|'selection'|'tupletSlot'>,sharedEnd:number|null,group:{index:number,midi:number,beat:number,length:number}[],changed:boolean,axis:'length'|'time'|'pitch'|null,backingMove?:{score:Element,grab:number}}|null} */
let drag = null
const backingDrop = ref(/** @type {{beat:number,length:number}|null} */ (null))
const heldPitches = ref(/** @type {number[]} */ ([]))
const dragPitch = ref(/** @type {number|null} */ (null))

/** @param {PointerEvent} event @param {number} index @param {'length'|'pitch'|'backing-time'|null} axis @param {number} [visibleBeats] */
function startDrag(event, index, axis, visibleBeats) {
  if ((!isDrums && axis === null && event.shiftKey) || drag || !event.isPrimary || event.button !== 0 || !(event.currentTarget instanceof HTMLElement)) return
  const track = event.currentTarget.closest('.arrange-staff')
  const rect = track?.getBoundingClientRect()
  const width = rect?.width
  if (!track || !width) return
  const score = axis === 'backing-time' ? track.closest('.arrange-score') : null
  const capture = visibleBeats === undefined ? event.currentTarget : track
  capture.setPointerCapture(event.pointerId)
  window.addEventListener('pointermove', moveDrag)
  window.addEventListener('pointerup', endDrag)
  window.addEventListener('pointercancel', endDrag)
  const priorSelection = {cursor:stepCursor.value, selected:selected.value, selection:[...selection.value], tupletSlot:tupletSlot.value}
  stepCursor.value = null
  const {beat, length} = notes.value[index]
  const midi = soundingMidi(notes.value[index])
  const previous = studioMelody ? previousPitchedNote(beat) : undefined
  const pitchAnchor = previous ? soundingMidi(previous) : midi
  const originRow = Array.from(host.querySelectorAll('.arrange-staff')).indexOf(/** @type {Element} */ (track))
  const group = !isDrums && axis === null && event.pointerType === 'mouse' && selection.value.length > 1 && selection.value.includes(index)
    ? selection.value.map(index => ({index, ...notes.value[index], midi:soundingMidi(notes.value[index])}))
    : []
  drag = {pointer:event.pointerId, index, x:event.clientX, y:event.clientY, width, beats:visibleBeats ?? (beat < 0 || options.rhythmPalette ? 4 : 8), beat, length, pitchAnchor, originRow,
    changed:false, priorSelection, sharedEnd: axis === 'length' ? sharedBoundaryEnd(index) : null, group,
    axis:axis === 'backing-time' ? 'time' : axis,
    ...(score && rect && visibleBeats ? {backingMove:{score, grab:(event.clientX - rect.left) * visibleBeats / width - (beat - Number(track.getAttribute('data-start-beat')))}} : {}),
  }
  if (!group.length) selectNote(index)
}

/** @param {number} index */
function sharedBoundaryEnd(index) {
  if (isAccompaniment) return null
  const note = notes.value[index]
  const next = notes.value[index + 1]
  const barEnd = (Math.floor(note.beat / 4) + 1) * 4
  return next && next.beat < barEnd && next.beat === note.beat + note.length ? next.beat + next.length : null
}

/** @param {number} index @param {number} end @param {number|null} sharedEnd */
function boundaryLength(index, end, sharedEnd) {
  const beat = notes.value[index].beat
  const limit = sharedEnd === null ? timingBounds(index).latest : sharedEnd - .125
  return Math.max(beat + .125, Math.min(limit, end)) - beat
}

/** @param {number} index @param {number} end @param {number|null} sharedEnd @param {number} originalBoundary */
function moveBoundary(index, end, sharedEnd, originalBoundary) {
  const note = notes.value[index]
  note.length = boundaryLength(index, end, sharedEnd)
  const boundary = note.beat + note.length
  if (sharedEnd !== null) {
    const next = notes.value[index + 1]
    next.beat = Math.max(originalBoundary, boundary)
    next.length = sharedEnd - next.beat
  }
}

/** @param {PointerEvent} event */
function moveDrag(event) {
  if (!drag || drag.pointer !== event.pointerId) return
  const {index, x, y, width, beats, beat, length} = drag
  const dx = event.clientX - x
  const dy = event.clientY - y
  if (drag.backingMove) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) >= 5 || drag.changed) {
      drag.changed = true
      const {score, grab} = drag.backingMove
      backingDrop.value = null
      for (const staff of Array.from(score.querySelectorAll('.arrange-staff[data-lane-beats]'))) {
        const rect = staff.getBoundingClientRect()
        if (event.clientY < rect.top || event.clientY >= rect.bottom || event.clientX < rect.left || event.clientX > rect.right) continue
        const start = Number(staff.getAttribute('data-start-beat'))
        const laneBeats = Number(staff.getAttribute('data-lane-beats'))
        const target = start + Math.round(((event.clientX - rect.left) * laneBeats / rect.width - grab) * 8) / 8
        if (target < 0 || target + length > totalBeats() ||
            notes.value.some(note => note.beat !== beat && target < note.beat + note.length && target + length > note.beat)) return
        backingDrop.value = {beat:target, length}
        break
      }
    }
    return
  }
  if (drag.group.length) {
    if (!drag.axis) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 8) return
      drag.axis = Math.abs(dy) > Math.abs(dx) ? 'pitch' : 'time'
    }
    if (drag.axis === 'time') {
      const staffs = Array.from(host.querySelectorAll('.arrange-staff'))
      const target = staffs.find(staff => { const rect = staff.getBoundingClientRect(); return event.clientY >= rect.top && event.clientY <= rect.bottom })
      const rowOffset = target ? Number(target.getAttribute('data-start-beat')) - Number(staffs[drag.originRow]?.getAttribute('data-start-beat')) : 0
      const offset = boundedGroupOffset(drag.group, Math.round((dx * beats / width + rowOffset) * 8) / 8)
      if (drag.group.every(note => notes.value[note.index].beat === note.beat + offset)) return
      if (!drag.changed) { remember(drag.priorSelection); drag.changed = true }
      for (const note of drag.group) notes.value[note.index].beat = note.beat + offset
      return
    }
    const pitches = drag.group.map(note => note.midi)
    const delta = Math.max(minMidi - Math.min(...pitches), Math.min(maxMidi - Math.max(...pitches), Math.round(-dy / 20)))
    if (drag.group.every(({index,midi}) => soundingMidi(notes.value[index]) === midi + delta)) return
    if (!drag.changed) { remember(drag.priorSelection); drag.changed = true }
    for (const {index,midi} of drag.group) setFixedPitch(notes.value[index], midi + delta)
    return
  }
  if (!drag.axis) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 8) return
    drag.axis = Math.abs(dy) > Math.abs(dx) ? 'pitch' : 'time'
  }
  if (isDrums && drag.axis === 'pitch') return
  if (isBacking && drag.axis === 'length') {
    const end = beat + length + Math.round(dx * beats / width * 8) / 8
    if (notes.value[index].length === boundaryLength(index, end, null)) return
    if (!drag.changed) { remember(drag.priorSelection); drag.changed = true }
    moveBoundary(index, end, null, beat + length)
    return
  }
  if (drag.axis === 'pitch') {
    const steps = Math.sign(-dy) * Math.round(Math.abs(dy) / 20)
    if (!drag.changed && !steps) return
    const nextPitch = Math.max(minMidi, Math.min(maxMidi, drag.pitchAnchor + steps))
    if (soundingMidi(notes.value[index]) !== nextPitch || notes.value[index].unpitched) {
      if (!drag.changed) { remember(drag.priorSelection); drag.changed = true }
      dragPitch.value = nextPitch
      setFixedPitch(notes.value[index], nextPitch)
      previewPitch(nextPitch)
    }
    return
  }
  if (!drag.changed) { remember(drag.priorSelection); drag.changed = true }
  const staffs = Array.from(host.querySelectorAll('.arrange-staff'))
  const targetRow = staffs.findIndex(staff => {
    const rect = staff.getBoundingClientRect()
    return event.clientY >= rect.top && event.clientY <= rect.bottom
  })
  const rowOffset = drag.axis === 'time' && targetRow >= 0 ? Number(staffs[targetRow].getAttribute('data-start-beat')) - Number(staffs[drag.originRow]?.getAttribute('data-start-beat')) : 0
  const delta = Math.round((dx * beats / width + rowOffset) * 8) / 8
  const {earliest, latest} = timingBounds(index)
  const note = notes.value[index]
  if (drag.axis === 'length') moveBoundary(index, beat + length + delta, drag.sharedEnd, beat + length)
  else note.beat = Math.max(earliest, Math.min(latest - length, beat + delta))
}

/** @param {PointerEvent} event */
function endDrag(event) {
  if (drag?.pointer !== event.pointerId) return
  if (drag.backingMove && event.type === 'pointerup') {
    moveDrag(event)
    const target = backingDrop.value?.beat
    if (target !== undefined && target !== drag.beat) {
      const moved = notes.value[drag.index]
      remember(drag.priorSelection)
      for (const note of notes.value) if (note.beat === drag.beat) note.beat = target
      notes.value.sort((left, right) => left.beat - right.beat)
      selectNote(notes.value.indexOf(moved))
      const score = drag.backingMove.score
      void nextTick(() => {
        const target = score.querySelector('.studio-backing-hit[aria-pressed="true"]')
        if (target instanceof HTMLElement) target.focus()
      })
    }
  }
  clearDrag()
}

function clearDrag() {
  drag = null
  backingDrop.value = null
  dragPitch.value = null
  window.removeEventListener('pointermove', moveDrag)
  window.removeEventListener('pointerup', endDrag)
  window.removeEventListener('pointercancel', endDrag)
}

/** @param {number} index @param {'length'|'pitch'|null} axis @param {number} [visibleBeats] */
function dragEvents(index, axis, visibleBeats) {
  return {
    onPointerdown:(/** @type {PointerEvent} */ event)=>startDrag(event, index, axis, visibleBeats),
  }
}

/** @param {number} midi */
const noteName = midi => isDrums ? (drumPadNames.value[midi] ?? drumPadSound(midi)[0]) : ((midi % 12 === 3 || midi % 12 === 10) ? pianoWhiteLabel(midi + 1) + '♭' : pianoWhiteLabel(midi) || pianoWhiteLabel(midi - 1) + '♯') + Math.floor(midi / 12 - 1)

const noteKeys = 'QWERTYU'
const restKeys = 'ASDFGHJ'
const durations = [[.25,'16分'],[.5,'8分'],[.75,'付点8分'],[1,'4分'],[1.5,'付点4分'],[2,'2分']]
const selectableDurations = durations.filter(([value]) => value !== .75 && value !== 1.5)

/** @param {number} bar */
function selectDrumBar(bar) {
  const earliest = -1
  const next = Math.max(earliest, Math.min(totalBars() - 1, bar))
  setStepCursor(next < 0 ? pickupStart : next * 4)
  if (drumScore) scorePage.value = pageForBeat(next * 4)
}

/** @param {number} id @param {number} beat */
function toggleDrumStep(id, beat) {
  const current = notes.value
  const matches = current.filter(note => note.midi === id && Math.abs(note.beat - beat) < 1e-7)
  remember()
  if (matches.length) {
    notes.value = current.filter(note => !matches.includes(note))
  } else {
    notes.value = [...current, {beat, length:.25, midi:id}].sort((a,b) => a.beat - b.beat)
    if (drumPadPlayable(id)) options.previewDrum?.(id)
  }
  setStepCursor(beat)
}

/** @type {{pointerId:number, id:number, step:number, bar:number, add:boolean}|undefined} */
let drumStroke

/** @param {EventTarget|null} target @param {HTMLElement} grid */
function drumStrokeCell(target, grid) {
  const cell = target instanceof Element ? target.closest('button.drum-step[data-pad-index][data-step]') : null
  if (!(cell instanceof HTMLElement) || cell.hasAttribute('disabled') || !grid.contains(cell)) return
  return {id:Number(cell.dataset.padIndex), step:Number(cell.dataset.step)}
}

/** @param {number} id @param {number} first @param {number} last */
function paintDrumStroke(id, first, last) {
  if (!drumStroke) return
  const next = [...notes.value]
  for (let step = Math.min(first,last); step <= Math.max(first,last); step++) {
    const beat = drumStroke.bar * 4 + step / 4
    if (beat < pickupStart) continue
    const matches = next.filter(note => note.midi === id && Math.abs(note.beat - beat) < 1e-7)
    if (drumStroke.add && !matches.length) {
      next.push({beat, length:.25, midi:id})
      if (drumPadPlayable(id)) options.previewDrum?.(id)
    } else if (!drumStroke.add && matches.length) {
      for (const note of matches) next.splice(next.indexOf(note), 1)
    }
  }
  notes.value = next.sort((a,b)=>a.beat-b.beat)
  setStepCursor(drumStroke.bar * 4 + last / 4)
}

/** @param {PointerEvent} event */
function startDrumStroke(event) {
  if (drumStroke || !event.isPrimary || event.button !== 0) return
  const grid = /** @type {HTMLElement} */ (event.currentTarget)
  const cell = drumStrokeCell(event.target, grid)
  if (!cell) return
  const bar = Number(grid.dataset.bar)
  const beat = bar * 4 + cell.step / 4
  const add = !notes.value.some(note => note.midi === cell.id && Math.abs(note.beat - beat) < 1e-7)
  remember()
  drumStroke = {pointerId:event.pointerId, bar, add, ...cell}
  grid.setPointerCapture(event.pointerId)
  event.preventDefault()
  paintDrumStroke(cell.id, cell.step, cell.step)
}

/** @param {PointerEvent} event */
function moveDrumStroke(event) {
  if (!drumStroke || drumStroke.pointerId !== event.pointerId) return
  const grid = /** @type {HTMLElement} */ (event.currentTarget)
  const cell = drumStrokeCell(document.elementFromPoint(event.clientX, event.clientY), grid)
  if (!cell) return
  paintDrumStroke(cell.id, cell.id === drumStroke.id ? drumStroke.step : cell.step, cell.step)
  Object.assign(drumStroke, cell)
}

/** @param {PointerEvent} event */
function endDrumStroke(event) {
  if (drumStroke?.pointerId === event.pointerId) drumStroke = undefined
}

/** @param {{id:number,name:string}} pad */
function drumRowName(pad) {
  const name = drumPadNames.value[pad.id] ?? pad.name
  if (/ハイハット|クローズHH|オープンHH|hi[ -]?hat|\bHH\b/i.test(name)) {
    if (/オープン|open|\bOP\b/i.test(name) || pad.id === 3) return 'OP HH'
    return 'CL HH'
  }
  /** @type {Record<string,string>} */
  const names = {'キック':'KICK', 'スネア':'SNARE', 'クラップ':'CLAP', 'パーカッション':'PERC',
    'ブロック':'BLOCK', 'クラッシュ':'CRASH', 'ハイタム':'HI TOM', 'フロアタム':'FLOOR TOM', 'ライド':'RIDE'}
  return names[name] ?? (/^[a-z0-9 _-]+$/i.test(name) ? name.toUpperCase() : `FLEX ${pad.id + 1}`)
}

/** @param {number} bar */
function drumGrid(bar) {
  const start = bar * 4
  const viewNotes = notes.value.filter(note => note.beat >= start && note.beat < start + 4)
  const offGrid = viewNotes.filter(note => Math.abs(note.beat * 4 - Math.round(note.beat * 4)) > 1e-7).length
  return [
    h('div', {class:'segmented-control arrange-drum-bank', role:'group', 'aria-label':'表示するドラムパッド'}, ['1–4', '5–8'].map((label, bank) => h('label', [
      h('input', {type:'radio', name:'studio-drum-pad-bank', checked:drumPadBank.value === bank, onChange:()=>{ drumPadBank.value = bank }}),
      h('span', label),
    ]))),
    offGrid ? h('p', {class:'arrange-drum-offgrid', role:'status'}, `16分の位置以外に${offGrid}音あります。`) : null,
    h('div', {class:['drum-sequencer arrange-drum-grid', {'arrange-drum-pickup':bar < 0}], 'data-bar':bar, role:'group', 'aria-label':bar < 0 ? '0小節目の16ステップ' : `${bar + 1}小節目の16ステップ`,
      onPointerdown:startDrumStroke, onPointermove:moveDrumStroke, onPointerup:endDrumStroke, onPointercancel:endDrumStroke, onLostpointercapture:endDrumStroke}, [
      ...[...studioDrumLayout.slice(4), ...studioDrumLayout.slice(0, 4)].reverse().flatMap(pad => {
        const hidden = (pad.id < 4 ? 0 : 1) !== drumPadBank.value
        return [
        h('button', {type:'button', class:['drum-row-label arrange-drum-name', {'arrange-drum-bank-hidden':hidden}], 'data-loading':drumPadState.value.status === 'loading' ? '' : undefined,
          'aria-label':`${drumRowName(pad)}を試聴${drumPadState.value.status === 'loading' ? '（ロード中）' : drumPadState.value.status === 'error' ? '（読込失敗）' : !drumPadPlayable(pad.id) ? '（未設定）' : ''}`,
          title:drumRowName(pad), disabled:!options.previewDrum || !drumPadPlayable(pad.id),
          onClick:()=>options.previewDrum?.(pad.id)}, drumRowName(pad)),
        ...Array.from({length:16}, (_, step) => {
          const beat = start + step / 4
          const on = viewNotes.some(note => note.midi === pad.id && Math.abs(note.beat - beat) < 1e-7)
          const current = playbackDrumStep.value === start * 4 + step
          return h('button', {
            type:'button', class:['drum-step', {'beat-start':step % 4 === 0, playing:current, 'arrange-drum-bank-hidden':hidden}],
            'data-step':step, 'data-pad-index':pad.id,
            'aria-label':`${drumRowName(pad)}、${bar < 0 ? '0小節目' : `${bar + 1}小節目`}、${(Math.floor(step / 4) + 1)}拍目の${step % 4 + 1}ステップ`,
            'aria-pressed':on, disabled:beat < pickupStart,
            onClick:(/** @type {MouseEvent} */ event)=>{ if (event.detail === 0) toggleDrumStep(pad.id, beat) },
          })
        }),
        ]
      }),
    ]),
  ]
}

/** @param {number} bar */
function drumPatternAt(bar) {
  const start = bar * 4
  const hits = notes.value.filter(note => start <= note.beat && note.beat < start + 4)
  if (!hits.length) return {genre:'休み', category:'休み'}
  return drumPatternsByHits.get(drumPatternSignature(hits.map(note =>
    `${note.midi}:${(note.beat - start) * 4}`))) ?? {genre:'オリジナル', category:'オリジナル'}
}

/** @param {number} start @param {number} laneBeats */
function drumPatternStrip(start, laneBeats) {
  return h('div', {class:'arrange-chord-strip studio-drum-pattern-strip', role:'group', 'aria-label':'小節のドラムパターン'},
    Array.from({length:laneBeats / 4}, (_, index) => {
      const bar = start / 4 + index
      const pattern = drumPatternAt(bar)
      return h('div', {class:'studio-page-choice studio-drum-pattern-field', style:{width:`${400 / laneBeats}%`}}, [
        h('select', {class:'studio-drum-pattern-select', 'aria-label':`${bar + 1}小節目のパターン`,
        value:pattern.genre,
        onChange:(/** @type {Event} */ event)=>{
          const genre = drumGenres.find(item => item.label === (/** @type {HTMLSelectElement} */ (event.currentTarget).value))
          const choice = genre?.patterns[0]
          if (!choice) return
          selectDrumBar(bar)
          applyDrumPattern(bar, choice)
        }},
      [
        drumGenres.some(genre => genre.label === pattern.genre) ? null : h('option', {value:pattern.genre, disabled:true}, pattern.genre),
        ...drumGenres.map(({label}) => h('option', {value:label}, label)),
      ])])
    }))
}

/** @param {number} bar @param {{hits:number[][]}} pattern */
function applyDrumPattern(bar, pattern, endBar = bar + 1) {
  const start = bar * 4
  const end = endBar * 4
  const hits = Array.from({length:endBar - bar}, (_, offset) =>
    pattern.hits.flatMap((steps, midi) => steps.map(step => ({beat:start + offset * 4 + step / 4, length:.25, midi})))).flat()
  remember()
  notes.value = [...notes.value.filter(note => note.beat < start || note.beat >= end), ...hits]
    .sort((left, right) => left.beat - right.beat)
}

function drumScoreNavigation() {
  const [start, end] = pageBounds()
  const bar = Math.max(start / 4, Math.min(end / 4 - 1, drumBar.value))
  const pagination = pageNavigation()
  const currentPattern = drumPatternAt(bar)
  const genre = drumGenres.find(item => item.label === currentPattern.genre) ?? drumGenres[0]
  const detailToggle = h('button', {type:'button', class:'melody-deep-toggle', 'aria-expanded':drumDetailOpen.value,
    'aria-controls':'studio-drum-step-editor', onClick:()=>{drumDetailOpen.value = !drumDetailOpen.value}}, 'こだわる')
  const detailHost = options.paginationTarget ? document.getElementById('drum-score-detail') : null
  return [
    detailHost ? h(Teleport, {to:detailHost}, detailToggle) : detailToggle,
    detailHost ? h(Teleport, {to:'#drum-page-pattern'}, [
      h('div', {class:'part-choice-picker studio-page-choice'}, [
        h('select', {'aria-label':'表示中のシートにドラムパターンを適用', value:'',
          onChange:(/** @type {Event} */ event)=>{
            const select = /** @type {HTMLSelectElement} */ (event.currentTarget)
            const pattern = drumGenres.find(item => item.label === select.value)?.patterns[0]
            select.value = ''
            if (pattern) applyDrumPattern(Math.max(0, start / 4), pattern, end / 4)
          }}, [
          h('option', {value:'', disabled:true}, 'シートのパターン'),
          ...drumGenres.map(genre => h('option', {value:genre.label}, genre.label)),
        ]),
      ]),
    ]) : null,
    options.paginationTarget ? h(Teleport, {to:options.paginationTarget}, [pagination]) : pagination,
    h('div', {class:'arrange-score-and-rhythms'}, [
      renderStaff(),
      h('aside', {class:'arrange-rhythm-columns', 'aria-label':'ドラムパターン'}, [
        h('div', {class:'arrange-rhythm-group'}, [
          h('div', {class:'arrange-rhythm-group-columns studio-drum-pattern-choices'}, [
            h('ul', {class:'arrange-rhythm-list'}, genre.patterns.map(pattern => h('li', [
              h('button', {type:'button', 'aria-pressed':currentPattern.genre === genre.label && currentPattern.category === pattern.label,
                onClick:()=>applyDrumPattern(bar, pattern)}, pattern.label),
            ]))),
          ]),
        ]),
      ]),
    ]),
    h('div', {class:'arrange-rhythm-toolbar studio-drum-page-actions'}, [
      h('button', {type:'button', class:'melody-deep-toggle', disabled:!notes.value.some(note => note.beat >= start && note.beat < end), onClick:clearPage}, 'シートを消す'),
      renderClearAllNotes(),
      h('button', {type:'button', class:'melody-deep-toggle', disabled:history.value.length === 0, onClick:undo}, undoLabel()),
    ]),
    h('section', {id:'studio-drum-step-editor', class:'tutorial-navigation arrange-drum-navigation',
      hidden:!drumDetailOpen.value, 'aria-label':'ドラムのステップシーケンサー'},
    drumDetailOpen.value ? drumGrid(bar) : []),
  ]
}

function drumNavigation() {
  const bar = Math.max(0, Math.min(totalBars() - 1, drumBar.value))
  const page=desktopPages?.ranges ? Math.max(0,scorePage.value) : desktopPages ? studioPageForBar(displayPages.value,bar) : Math.floor(bar/8)
  const bounds=desktopPages?displayPages.value[page]:{start:page*8,end:Math.min(totalBars(),page*8+8)}
  const pagination = scorePagination({
    page, pageSize:8, totalBars:totalBars(), label:'ドラムのページ', leadingLabel:'page',
    ...(desktopPages?{barRange:{first:bounds.start+1,last:bounds.end}}:{}),
    onPageChange:page=>selectDrumBar(desktopPages?(displayPages.value[page]?.start ?? 0):page*8),
  })
  return h('section', {class:'tutorial-navigation arrange-drum-navigation', 'aria-label':'ドラムのステップシーケンサー'}, [
    !desktopPages?.ranges ? (options.paginationTarget ? h(Teleport, {to:options.paginationTarget}, pagination) : h('div', {class:'arrange-drum-pagination'}, [pagination])) : null,
    desktopPages ? null : pageTechniquePicker(drumBar.value < 0 ? -1 : Math.floor(bar / 8)),
    h('div', {class:'arrange-drum-header', 'aria-label':'小節バー'}, [
      h('div', {class:'arrange-drum-bars', role:'group', 'aria-label':'ドラムを編集する小節'},
        Array.from({length:bounds.end-bounds.start}, (_, index) => {
          const target = bounds.start + index
          const sounding = Math.floor(playbackDrumStep.value / 16) === target
          return h('div', {class:['arrange-drum-bar', {playing:sounding}], key:target}, [
            h('button', {type:'button', class:'arrange-drum-boundary', 'aria-label':`${target + 1}小節目から再生`, 'aria-pressed':selectedDrumBoundary.value === target,
              onClick:()=>{selectedDrumBoundary.value = target; selectDrumBar(target); options.selectBar?.(target)}}, h('span', {'aria-hidden':true})),
            h('button', {type:'button', class:'arrange-drum-choice', ...(desktopPages ? {'data-page-bar':target,'aria-keyshortcuts':'Shift+F10'} : {}), 'aria-label':`${target + 1}小節目を編集`, 'aria-pressed':drumBar.value === target,
              onClick:()=>selectDrumBar(target)}, String(target + 1)),
          ])
        })),
    ]),
    h('div', {class:'arrange-drum-edit-actions'}, [
      h('button', {type:'button', 'aria-label':'0小節目を編集', 'aria-pressed':drumBar.value < 0, onClick:()=>selectDrumBar(-1)}, '0小節目'),
      h('button', {type:'button', class:'arrange-drum-undo', disabled:history.value.length === 0, onClick:undo}, undoLabel()),
    ]),
    ...drumGrid(drumBar.value < 0 ? -1 : bar),
  ])
}

const pendingRhythmTie = ref(/** @type {number|null} */ (null))

/** @param {number} insertionStart @param {number[]} durations @param {number} phraseLength @param {ArrangeNote} [selectedNote] @param {3|5|6|7|9|11} [tuplet] @param {number} [tupletRest] @param {number[]} [backingPitches] @param {boolean} [tieNext] @param {number} [tupletSegment] */
function insertRhythm(insertionStart, durations, phraseLength, selectedNote, tuplet, tupletRest = -1, backingPitches, tieNext = false, tupletSegment = -1) {
  const start = insertionStart
  const editsMelody = !options.part && options.rhythmPalette
  if (editsMelody && notes.value.some(note => note.tuplet &&
    note.beat < start + phraseLength && note.beat + note.length > start &&
    (note.beat < start || note.beat + note.length > start + phraseLength) &&
    soundingEvents(note).some(event => !event.unpitched))) {
    error.value = '連符全体が収まる長さのリズムを選んでください。'
    return
  }
  const melodyPitches = editsMelody
    ? notes.value.flatMap(soundingEvents)
      .filter(note => !note.unpitched && note.beat >= start && note.beat < start + phraseLength)
      .sort((a,b) => a.beat - b.beat)
      .map(note => note.midi)
    : []
  error.value = ''
  const tieFromPrevious = !melodyPitches.length && !tuplet && durations[0] > 0 && pendingRhythmTie.value === start && stepCursor.value === start
  pendingRhythmTie.value = null
  const pitch = selectedNote?.midi ?? 76
  const chord = isBacking && selectedNote
    ? notes.value.filter(note => note.beat === selectedNote.beat && note.length === selectedNote.length)
    : []
  remember()
  notes.value = notes.value.flatMap(note => {
    const end = note.beat + note.length
    if (end <= start || note.beat >= start + phraseLength) return [note]
    return [
      ...(note.beat < start ? [{...note, length:start - note.beat}] : []),
      ...(end > start + phraseLength ? [{...note, beat:start + phraseLength, length:end - start - phraseLength}] : []),
    ]
  })
  let beat = start
  const displaySegments = rhythmDisplaySegments(durations)
  let displayIndex = 0
  let attackIndex = 0
  for (const [durationIndex, length] of durations.entries()) {
    const segmentTuplet = tupletSegment === durationIndex ? 3 : tuplet
    const segment = displaySegments[displayIndex++]
    const notationSplit = segment.tieNext ? segment.duration : undefined
    const previous = tieFromPrevious && beat === start
      ? notes.value.filter(note => !note.tuplet && Math.abs(note.beat + note.length - start) < 1e-7)
      : []
    for (const note of previous) {
      note.notationSplit ??= note.length
      note.length += length
    }
    if (segment.tieNext) displayIndex++
    const preservedPitch = length > 0 ? melodyPitches[Math.min(attackIndex++, melodyPitches.length - 1)] : undefined
    const tupletPitches = segmentTuplet && melodyPitches.length ? Array.from({length:segmentTuplet}, (_, index) =>
      index === tupletRest ? null : melodyPitches[Math.min(attackIndex - 1 + index, melodyPitches.length - 1)]) : undefined
    if (segmentTuplet && melodyPitches.length) attackIndex += segmentTuplet - 1
    if (length > 0 && !previous.length) for (const midi of isBacking ? [rhythmPlaceholderMidi] : backingPitches ?? (chord.length ? chord.map(note => note.midi) : [preservedPitch ?? pitch])) notes.value.push({beat, length, midi:isBass ? bassRootMidi(beat) : midi, ...(segmentTuplet ? {tuplet:segmentTuplet, ...(tupletRest >= 0 ? {tupletRest} : {}), ...(tupletPitches ? {tupletPitches} : {})} : {}), ...(notationSplit !== undefined ? {notationSplit} : {}), ...(isBass ? {role:'R'} : isBacking || (preservedPitch === undefined && (!selectedNote || selectedNote.unpitched)) ? {unpitched:true} : {})})
    beat += Math.abs(length)
  }
  notes.value.sort((a,b) => a.beat - b.beat)
  selectNote(-1)
  stepCursor.value = start + phraseLength
  if (stepCursor.value >= 0 && stepCursor.value < totalBeats() &&
      pageForBeat(Math.max(0, start)) !== pageForBeat(stepCursor.value)) {
    scorePage.value = pageForBeat(stepCursor.value)
  }
  if (tieNext && (durations.at(-1) ?? 0) > 0) pendingRhythmTie.value = stepCursor.value
  swingStep.value = 0
}

/** @param {number} length @param {3|5|6|7|9|11} count @param {number} midi @param {number} clefOffset @param {number} [rest] @param {Array<number|null>} [pitches] @param {number} [active] @param {boolean} [unpitched] @param {ReturnType<typeof scoreBeamLayout>} [sharedBeam] */
function tupletNotation(length, count, midi, clefOffset, rest = -1, pitches, active = -1, unpitched = false, sharedBeam) {
  const nominal = tupletWrittenDuration(length,count)
  const headScale = count >= 11 ? .55 : count >= 9 ? .62 : count >= 6 ? .72 : 1
  /** @type {Array<[number, number]>} */
  const beams = []
  const offsets = Array.from({length:count}, (_, i) => (scoreStaffStep(midi) - scoreStaffStep(pitches?.[i] ?? midi)) * 3)
  const topOffset = Math.min(...offsets)
  if (nominal < 1) {
    for (let start = 0; start < count;) {
      if (start === rest) { start++; continue }
      /** @type {number} */
      let end = start + 1
      while (end < count && end !== rest) end++
      if (end - start > 1) beams.push([start, end - 1])
      start = end
    }
  }
  return [
    ...Array.from({length:count}, (_, index) => {
      const pitch = pitches?.[index] ?? midi
      const offset = offsets[index]
      const beamed = !!sharedBeam || beams.some(([start,end]) => index >= start && index <= end)
      return h('span', {
        class:['arrange-tuplet-symbol', {'arrange-tuplet-slot-active':index === active}],
        style:{left:`${index * 100 / count}%`, marginTop:`calc(${offset}px * var(--tutorial-staff-scale))`, width:`${100 / count}%`},
      }, [index === rest ? h('span', {class:'arrange-tuplet-rest'}, [restIcon(nominal)]) : tutorialPitchSymbol({midi:pitch, duration:nominal, beam:beamed, headScale, slash:isBacking && unpitched, unpitched:!isBacking && (pitches ? pitches[index] === null : unpitched), stemLength:sharedBeam?.stemLengths[index] ?? (beamed ? 17 + offset - topOffset : undefined), stemDown:sharedBeam?.down ?? false, ledgerOffsets:scoreLedgerOffsets(pitch, clefOffset)})])
    }),
    ...(sharedBeam ? [] : beams).map(([start,end]) => h('span', {class:['arrange-tuplet-beam', {'arrange-tuplet-beam-double':nominal < .5, 'arrange-tuplet-beam-triple':nominal < .25}], style:{marginTop:`calc(${topOffset}px * var(--tutorial-staff-scale))`,marginLeft:`${start * 100 / count}%`,width:`${(end - start) * 100 / count}%`}})),
    (nominal >= 1 || rest >= 0) ? h('span', {class:'arrange-tuplet-bracket', style:{marginTop:`calc(${topOffset}px * var(--tutorial-staff-scale))`,width:`${(count - 1) * 100 / count}%`}}) : null,
    h('span', {class:'arrange-tuplet-number', style:{marginTop:`calc(${topOffset}px * var(--tutorial-staff-scale))`,left:`${(count - 1) * 50 / count}%`}}, String(count)),
  ]
}

/** @param {ArrangeNote} note */
function tupletDisplayPitches(note) {
  if (!isBass || note.role !== 'R' || !note.tuplet) return note.tupletPitches
  const count = note.tuplet
  return Array.from({length:count}, (_, slot) => note.tupletPitches?.[slot] ?? bassRootMidi(note.beat + slot * note.length / count))
}

/** @param {ArrangeNote} note */
function soundingEvents(note) {
  const count = note.tuplet ?? 1
  const length = note.length / count
  return Array.from({length:count}, (_, index) => ({...note, beat:note.beat + index * length, length, ...(note.tupletPitches ? {midi:note.tupletPitches[index] ?? note.midi, role:note.tupletPitches[index] === null ? note.role : undefined, unpitched:note.role !== 'R' && note.tupletPitches[index] === null} : {})})).filter((_, index) => index !== note.tupletRest)
}

const backingTechniqueChoices = /** @type {const} */ ([
  ['白玉','hold'], ['ストラム↑','strumUp'], ['ストラム↓','strumDown'],
  ['アルペジオ↑','arpeggio'], ['アルペジオ↓','arpeggioDown'],
])

/** @param {NonNullable<ArrangeNote['backingTechnique']>} technique @param {boolean} [keepSelection] */
function chooseBackingTechnique(technique, keepSelection = false) {
  const index = selected.value
  if (index < 0 || liveNoteInput()) return
  const note = notes.value[index]
  const targets = keepSelection && selection.value.length ? selection.value.map(i => notes.value[i]) : [note]
  if (keepSelection && targets.every(target => (target.backingTechnique ?? 'hold') === technique)) return
  remember()
  for (const target of targets) target.backingTechnique = technique
  if (keepSelection) return
  const next = notes.value.map((candidate, nextIndex) => ({candidate, nextIndex}))
    .filter(({candidate}) => candidate.beat > note.beat)
    .sort((a, b) => a.candidate.beat - b.candidate.beat)[0]
  selectNote(next?.nextIndex ?? -1)
  if (next) scorePage.value = pageForBeat(next.candidate.beat)
}

function rhythmChoices(palette = false, scaleOverride = 0) {
  const rhythmPairs = selectedRhythmPairs()
  const editingRhythm = selection.value.length > 0
  const scale = palette ? (scaleOverride || rhythmScale.value) : 1
  const {paletteIndices, pairs} = palette ? rhythmPalette : rhythmPatterns
  return (palette ? paletteIndices.flatMap(index => pairs.has(index) ? [index, pairs.get(index)] : [index]) : [1, -1]).map(direction => {
              if (palette) {
                const choice = rhythmPaletteChoice(direction, scale)
                const {durations, phraseLength} = choice
                const selectedNote = selected.value >= 0 ? notes.value[selected.value] : undefined
                const insertionStart = selectedNote?.beat ?? stepCursor.value
                return rhythmPaletteButton(choice, {
                  key:direction,
                  disabled:insertionStart === null || insertionStart + phraseLength > totalBeats() || liveNoteInput(),
                  onPointerenter:()=>{ rhythmPreview.value = durations },
                  onPointerleave:()=>{ rhythmPreview.value = null },
                  onFocus:()=>{ rhythmPreview.value = durations },
                  onBlur:()=>{ rhythmPreview.value = null },
                  onClick:()=>{
                                      if (insertionStart === null || insertionStart + phraseLength > totalBeats() || liveNoteInput()) return
                    insertRhythm(insertionStart, durations, phraseLength, selectedNote)
                  },
                }, options.rhythmNotationSpacing)
              }
              const label = direction === 1 ? 'タータ' : 'タカー'
              const active = Math.sign(swingStep.value) === direction
              const short = swingStepLabels.get(stepDuration.value * .5)
              const long = swingStepLabels.get(stepDuration.value * 1.5)
              const first = direction === 1 ? long : short
              const second = direction === 1 ? short : long
              return h('button', {key:direction, type:'button', class:'arrange-swing-step',
                'aria-label':label, title:editingRhythm ? '選択した音符のリズムを変更' : short && long ? `${first} → ${second}` : "4分・8分・16分で使えます", 'aria-pressed':!editingRhythm && active,
                disabled:editingRhythm ? rhythmPairs.length === 0 || liveNoteInput() : !inputEnabled.value || stepCursor.value === null ||
                  (!active && (!short || !long || stepCursor.value + stepDuration.value * 2 > totalBeats())) || liveNoteInput(),
                onClick:()=>{
                  if (editingRhythm) {
                    remember()
                    const selectedNotes = selection.value.map(index => notes.value[index])
                    for (const [firstNote, secondNote] of rhythmPairs) {
                      const shift = firstNote.length * direction * .5
                      firstNote.length += shift
                      secondNote.beat += shift
                      secondNote.length -= shift
                    }
                    notes.value.sort((a, b) => a.beat - b.beat)
                    selection.value = selectedNotes.map(note => notes.value.indexOf(note))
                  } else swingStep.value = active ? 0 : direction
                  const score = host.querySelector('.arrange-score')
                  if (score instanceof HTMLElement) score.focus()
                }}, label)
  })
}

const staffNotation = computed(() => {
  const scoreEntries = drumScore ? [] : notes.value
  const mixedPairs = scoreEntries.flatMap((note, index) => {
    const next = scoreEntries[index + 1]
    return Number.isInteger(note.beat) && note.length === .5 && next?.beat === note.beat + .5 &&
      next.length === .5 && ((note.tuplet === 3 && !next.tuplet && note.tupletRest === undefined) ||
        (next.tuplet === 3 && !note.tuplet && next.tupletRest === undefined)) ? [[index, index + 1]] : []
  })
  const beamNotes = scoreEntries.flatMap((note, sourceIndex) => {
    if (note.tuplet && mixedPairs.some(pair => pair.includes(sourceIndex))) {
      return soundingEvents(note).map(event => ({...event, length:.25, sourceIndex}))
    }
    const split = validNotationSplit(note)
    if (split === undefined) return [{...note, sourceIndex}]
    return [
      {...note, length:split, sourceIndex},
      {...note, beat:note.beat + split, length:note.length - split, sourceIndex},
    ]
  })
  const mixedGroups = mixedPairs.map(pair => beamNotes.flatMap((note, index) => pair.includes(note.sourceIndex) ? [index] : []))
  const rhythmGroups = isDrums ? [] : [
    ...scoreRhythmGroups(beamNotes).filter(group => !mixedGroups.some(mixed => group.some(index => mixed.includes(index)))),
    ...mixedGroups,
  ]
  const displayedNotes = scoreNotes()
  const keyed = options.keyForBar ? scoreKeyedNotes(displayedNotes, options.keyForBar) : null
  const indexed = (drumScore ? [] : displayedNotes).map((note, index) => ({...note, index}))
  /** @type {Map<string, typeof indexed>} */
  const lanes = new Map()
  return {mixedPairs, beamNotes, mixedGroups, rhythmGroups, displayedNotes, keyed,
    laneNotes(/** @type {number} */ start, /** @type {number} */ length) {
      const key = `${start}:${length}`
      let result = lanes.get(key)
      if (!result) {
        result = indexed.filter(note => note.beat < start + length && note.beat + note.length > start)
        if (lanes.size >= 104) lanes.delete(lanes.keys().next().value ?? key)
        lanes.set(key, result)
      }
      return result
    }}
})

/** Shared notation renderer. Reference scores have no editable DOM exposed.
 * @param {number} [referenceBar] */
function renderStaff(referenceBar) {
  const chordStrip = referenceBar === undefined && options.chordStrip?.active() ? options.chordStrip : null
  const melodyHoverBars = referenceBar === undefined && !options.part && !chordStrip && host.classList.contains('studio-melody-editor')
  const hoverNoteBars = melodyHoverBars || (
    referenceBar === undefined && (isBass || isBacking) && host.classList.contains('studio-melody-editor')
  )
  const lanes = referenceBar === undefined ? displayedLanes() : [referenceBar * 4]
  const backingMode = chordStrip?.backingMode() ?? false
  const backingCursor = backingMode ? options.backingCursor?.() : null
  const sharedPreview = backingMode ? options.backingPreview?.() : null
  const drop = backingMode ? options.backingDrop?.() : null
  const backingRhythm = chordStrip ? options.backingRhythm?.() ?? [] : []
  /** @type {Map<number, import('./studio-style.js').StudioNote>} */
  const backingAttacks = new Map()
  /** @type {Map<number, import('./studio-style.js').StudioNote>} */
  const backingBoundaries = new Map()
  for (const note of chordStrip ? options.backingBoundaries?.() ?? [] : []) {
    if (note.duration > (backingBoundaries.get(note.beat)?.duration ?? 0)) backingBoundaries.set(note.beat, note)
  }
  for (const note of backingRhythm) {
    if (note.duration > (backingAttacks.get(note.beat)?.duration ?? 0)) backingAttacks.set(note.beat, note)
  }
  const notation = staffNotation.value
  const {mixedPairs, beamNotes, mixedGroups, rhythmGroups, displayedNotes, keyed} = notation
  const score = scoreNavigation({attrs:{
    class:['tutorial-navigation-advanced arrange-score', {'arrange-hide-note-bars':isDrums || !showNoteBars.value, 'arrange-pickup-page':scorePage.value < 0, 'arrange-hover-note-bars':hoverNoteBars}], 'aria-label':partLabel + 'の楽譜', tabindex:-1,
    onPointerdown:chordStrip || drumScore ? undefined : startSelection, onPointermove:moveSelectionBox, onPointerup:finishSelection,
    onPointercancel:cancelSelection, onLostpointercapture:cancelSelection,
    onPointerleave:()=>{ if (!selectionBox.value) cancelSelection() },
  }, header:[selectionBox.value ? h('div', {
    class:'arrange-selection-box', 'aria-hidden':'true',
    style:{
      left:`${selectionBox.value.left}px`, top:`${selectionBox.value.top}px`,
      width:`${selectionBox.value.right - selectionBox.value.left}px`,
      height:`${selectionBox.value.bottom - selectionBox.value.top}px`,
    },
  }) : null], lanes, lane:start => {
    const clef = clefs[clefIndex.value]
    const noteTop = (/** @type {number} */ midi) => isDrums ? scoreTrebleTop([65,72,81,83,69,79,76,86][midi]) : scoreTrebleTop(midi, clef.stepOffset)
    const usesPreviewGlyphs = (/** @type {number[]} */ group) =>
      group.every(index => !beamNotes[index].tuplet) &&
      group.some((index, slot) => beamNotes[index].sourceIndex === beamNotes[group[slot + 1]]?.sourceIndex)

    const pickup = start < 0
    const laneBeats = referenceBar !== undefined ? 4 : pickup ? 4 : desktopPages
      ? (lanes[lanes.indexOf(start) + 1] ?? pageBounds()[1]) - start
      : options.rhythmPalette ? 4 : 8
    const techniqueStart = !desktopPages && !pickup && start % beatsPerTechniquePage === 0
    const percent = 100 / laneBeats
    const gridDuration = notes.value[selected.value]?.length ?? stepDuration.value
    const gridStep = drumScore || chordStrip && !pickup ? .5 : gridDuration === .25 || gridDuration === .75 ? .25 : gridDuration === .5 || gridDuration === 1.5 ? .5 : 1
    const keyForBar = options.keyForBar
    const staffMidi = (/** @type {number} */ index) => isBacking && displayedNotes[index].unpitched ? 71 : options.rhythmPalette && displayedNotes[index].unpitched

      ? rhythmPlaceholderMidi : keyed?.[index].staffMidi ?? displayedNotes[index].midi
    const beamMidi = (/** @type {number} */ index) => {
      const note = beamNotes[index]
      return note.tuplet && !note.unpitched && mixedPairs.some(pair => pair.includes(note.sourceIndex)) ? note.midi : staffMidi(note.sourceIndex)
    }

    const accidental = (/** @type {number} */ index) => isDrums ? '' : keyed?.[index].sign ?? scoreAccidentalForNote(displayedNotes, index)
    const firstBar = Math.max(0, start / 4)
    const fifths = !isDrums && keyForBar ? scoreKeyFifths(keyForBar(firstBar)) : 0
    const nextFifths = !isDrums && keyForBar && !pickup && laneBeats > 4 && firstBar + 1 < totalBars()
      ? scoreKeyFifths(keyForBar(firstBar + 1)) : fifths
    const signature = scoreKeySignature(fifths, clef.bass)
    const change = nextFifths === fifths ? [] : nextFifths === 0
      ? signature.map(entry => ({...entry, sign:'♮'})) : scoreKeySignature(nextFifths, clef.bass)
    const signatureSpacing = 6
    const signatureShift = (/** @type {number} */ beat) => beat === start + 4 ? change.length * signatureSpacing : 0
    const previewChordStrip = !!desktopPages && !!options.rhythmPalette && (!options.part || isBass || isBacking)
    const chordChanges = referenceBar === undefined && !pickup && (!desktopPages || isBacking || isBass || previewChordStrip) && options.chordChanges
      ? Array.from({length:laneBeats / 4}, (_, offset) => offset).flatMap(offset => options.chordChanges?.(start / 4 + offset)
        .map(change => ({...change, position: offset * 4 + change.position, bar: start / 4 + offset + 1})) ?? [])
      : null
    const chordInput = chordStrip ?? (previewChordStrip && !options.part && options.chordStrip?.openFromMelody
      ? options.chordStrip : null)
    const laneNotes = notation.laneNotes(start, laneBeats)
    const farthestStep = Math.max(0, ...laneNotes.map(({index}) => Math.abs(scoreStaffStep(staffMidi(index)) + clef.stepOffset - 6)))
    const lowNoteOffset = Math.max(0, ...laneNotes.map(({index}) => (3 - (scoreStaffStep(staffMidi(index)) + clef.stepOffset) / 2) * 9))
    const minHeight = compactKeyboard
      ? `max(var(--studio-staff-height, 110px), ${Math.ceil((lowNoteOffset + 12) / .58)}px)`
      : options.rhythmPalette
      ? `${Math.max(110, Math.ceil((lowNoteOffset + 18) / .51))}px`
      : clefIndex.value && farthestStep > 8 ? `${farthestStep * 9 + 88}px` : undefined
    return {
    attrs:{class:['arrange-staff tutorial-pitch-lane', {'arrange-drum-lane':isDrums}], role:'group', style:{minHeight, '--arrange-clef-clearance':clef.bass ? '36px' : '42px', '--arrange-sign-width':`${signature.length * signatureSpacing}px`}, 'data-start-beat':start, 'data-lane-beats':laneBeats, 'aria-label':pickup ? '0' : laneBeats === 4 ? `${start / 4 + 1}小節` : `${start / 4 + 1}〜${start / 4 + 2}小節`}, before:[
      chordStrip && !backingMode && laneBeats === 8 && start >= 0 ? h('div', {class:'studio-chord-row-actions', role:'group', 'aria-label':`${start / 4 + 1}〜${start / 4 + 2}小節のコード操作`}, [
        h('button', {type:'button', 'aria-label':`${start / 4 + 1}〜${start / 4 + 2}小節のコードをコピー`, title:'コピー', onClick:()=>chordStrip.copyBars(start / 4)}, [h('svg', {viewBox:'0 0 24 24', 'aria-hidden':'true'}, [h('path', {d:'M8 7V4h11v13h-3M5 7h11v13H5z'})])]),
        h('button', {type:'button', disabled:!chordStrip.canPasteBars(start / 4), 'aria-label':`${start / 4 + 1}〜${start / 4 + 2}小節にコードをペースト`, title:'ペースト', onClick:()=>chordStrip.pasteBars(start / 4)}, [h('svg', {viewBox:'0 0 24 24', 'aria-hidden':'true'}, [h('path', {d:'M9 4H6v16h12V4h-3M9 3h6v3H9zM9 11h6M9 15h6'})])]),
      ]) : null,
      ...Array.from({length:laneBeats / gridStep}, (_, i) => { const offset = i * gridStep; const beat = start + offset; const whole = Number.isInteger(offset)
        if (drumScore && offset % 4 !== 0) return h('span', {
          class:['arrange-beat', 'studio-backing-grid', {'arrange-grid-subdivision':!whole}],
          style:{left:`${offset * percent}%`, width:`${gridStep * percent}%`, pointerEvents:'none'}, 'aria-hidden':'true',
        })
        const barStart = !pickup && offset % 4 === 0
        const sectionLabel = barStart ? desktopPages?.sectionLabel?.(beat / 4) : undefined
        const keyChange = barStart && !isDrums ? desktopPages?.keyChangeLabel?.(beat / 4) : undefined
        const barLabel = sectionLabel ? h('span', {class:'studio-section-label', title:sectionLabel}, sectionLabel)
          : pickup ? (i === 0 ? '0' : '') : barStart ? String(beat / 4 + 1) : ''
        return h('button', {
        type:'button', class:['arrange-beat', {'arrange-grid-subdivision':!whole, 'arrange-cursor-beat':!chordStrip && stepCursor.value === beat, 'studio-backing-input-position':backingMode && backingCursor === beat, 'studio-backing-grid':!!chordStrip && !pickup, 'studio-measure-boundary':!!desktopPages && !pickup && laneBeats === 8 && offset === 4}], ...(desktopPages && !pickup && whole && offset % 4 === 0 ? {'data-page-bar':Math.floor(beat/4), 'aria-keyshortcuts':'Shift+F10'} : {}),
        style:{left:`${offset * percent}%`, width:`${gridStep * percent}%`}, 'aria-label':drumScore ? `${Math.floor(beat / 4) + 1}小節目から再生` : pickup ? `0小節目の${offset + 1}拍から入力` : `${Math.floor(beat / 4) + 1}小節目 ${offset % 4 + 1}拍から${chordStrip ? 'バッキングを入力' : '入力'}`,
        onClick:(/** @type {MouseEvent} */ event)=>{
          if (consumeSelectionClick(event)) return
          if (drumScore) {
            const bar = Math.floor(beat / 4)
            selectDrumBar(bar)
            options.selectBar?.(Math.max(0, bar), pickup)
            return
          }
          if (chordStrip && !pickup) {
            chordStrip.setBackingMode(true)
            options.selectBackingBeat?.(beat)
            chordPlaybackCursor.value = beat
            options.selectBar?.(Math.floor(beat / 4), false, beat % 4)
            return
          }
          if (chordStrip) chordPlaybackCursor.value = beat
          else setStepCursor(beat)
          if (pickup) options.selectBar?.(0, true)
          else options.selectBar?.(Math.floor(beat / 4), false, beat % 4)
        },
      }, keyChange ? h('span', {class:'studio-measure-heading', style:{width:`calc(${400 / gridStep}% - 8px)`}}, [
        barLabel, h('span', {class:'studio-measure-key', title:`転調先 ${keyChange}`},
          sectionLabel ? `${beat / 4 + 1} · ${keyChange}` : `· ${keyChange}`),
      ]) : barLabel) }),
      ...(melodyHoverBars && desktopPages && !pickup
        ? Array.from({length:laneBeats / 4}, (_, index) => {
          const beat = start + index * 4
          return h('button', {
            type:'button', class:'studio-melody-bar-line', 'data-page-bar':Math.floor(beat / 4), 'aria-keyshortcuts':'Shift+F10',
            style:{left:`${index * 4 * percent}%`},
            'aria-label':`${Math.floor(beat / 4) + 1}小節目から入力`,
            onClick:()=>{
              setStepCursor(beat)
              options.selectBar?.(Math.floor(beat / 4))
            },
          })
        }) : []),
      techniqueStart ? h('div', {class:['arrange-chord-strip arrange-bass-technique-strip', {'arrange-backing-technique-strip':!isBass && chordChanges?.[0]?.position === 0}]}, [
        isBass ? h('span', {class:'arrange-bass-bar-number', 'aria-hidden':'true'}, String(start / 4 + 1)) : null,
        !isBass && chordChanges?.[0]?.position === 0 ? h('span', {class:'arrange-backing-first-chord', title:chordChanges[0].label}, chordChanges[0].label) : null,
        pageTechniquePicker(start / beatsPerTechniquePage),
      ]) : isBass && !pickup && !previewChordStrip ? h('div', {class:'arrange-chord-strip', 'aria-hidden':'true'}) : null,
      drumScore ? drumPatternStrip(start, laneBeats) : (!isBass || previewChordStrip) && chordChanges ? h('div', {class:['arrange-chord-strip', {'arrange-backing-first-chords':techniqueStart, 'studio-preview-chord-strip':previewChordStrip}], role:'group', 'aria-label':'コード進行'},
        chordChanges.map(({bar, beat, position, label}, index) => techniqueStart && position === 0 ? null : h('span', {
          class:['arrange-chord-change', {'arrange-chord-on-downbeat': beat === 0}],
          style:{left:`${position * percent}%`, width:`${((chordChanges[index + 1]?.position ?? laneBeats) - position) * percent}%`},
          title:label,
          'data-chord-position':position,
          'aria-label':`${bar}小節目 ${beat + 1}拍目 ${label}`,
        }, label)).concat(chordInput ? Array.from({length:laneBeats / 4}, (_, offset) => {
          const bar = start / 4 + offset
          const beatLength = chordInput.beatLength(bar)
          const target = chordStrip?.target()
          const beatCount = chordInput.beats(bar)
          return Array.from({length:beatCount}, (_, beat) => {
            const remaining = 4 - beat * beatLength
            const selected = !backingMode && target?.bar === bar && target.beat === beat
            const preview = !backingMode && !!target?.label && target.cells.some(cell => cell.bar === bar && cell.beat === beat)
            return h('button', {
              type:'button', class:['studio-chord-beat', {preview}],
              style:{left:`${(offset * 4 + beat * beatLength) * percent}%`, width:`${(beat === beatCount - 1 ? remaining : Math.min(beatLength, remaining)) * percent}%`},
              'aria-label':`${bar + 1}小節目 ${beat + 1}拍目にコードを入力`,
              'aria-pressed':chordStrip ? selected : undefined,
              onPointerdown:chordStrip ? undefined : (/** @type {PointerEvent} */ event)=>event.stopPropagation(),
              onDblclick:chordStrip ? undefined : (/** @type {MouseEvent} */ event)=>{
                event.stopPropagation()
                chordInput.openFromMelody?.(bar,beat)
              },
              onContextmenu:chordStrip ?(/** @type {MouseEvent} */ event)=>{
                event.preventDefault()
                chordStrip.preview(bar,beat)
              } : undefined,
              onClick:(/** @type {MouseEvent} */ event)=>{
                if (!chordStrip) {
                  if (event.detail === 0) chordInput.openFromMelody?.(bar,beat)
                  return
                }
                chordStrip.setBackingMode(false)
                chordStrip.select(bar,beat)
                options.selectBar?.(bar, false, beat * beatLength)
              },
            }, selected && preview ? target.label ?? '' : '')
          })
        }).flat() : [])) : null,
      ...(chordStrip?.active() && chordStrip.showNumbers() && chordChanges ? chordChanges.map(({position, number}, index) => number ? h('span', {
        class:'studio-chord-number', 'aria-label':`度数 ${number}`,
        style:{left:`${position * percent}%`, width:`${((chordChanges[index + 1]?.position ?? laneBeats) - position) * percent}%`},
      }, `(${number})`) : null) : []),
      ...(options.patternNotes && start >= 0 ? Array.from({length:laneBeats / 4}, (_, offset) => {
        const barStart = start + offset * 4
        if (notes.value.some(note => note.beat < barStart + 4 && note.beat + note.length > barStart)) return null
        return (options.patternNotes?.(barStart / 4) ?? []).map(({beat, duration, midi}) =>
          scoreNote('span', {class:['arrange-note', 'arrange-pattern-note'], 'aria-hidden':'true'},
            [tutorialPitchSymbol({midi,duration,slash:isBacking,ledgerOffsets:scoreLedgerOffsets(midi, clef.stepOffset)})],
            {beat:beat - start, duration, laneBeats, top:noteTop(midi)}))
      }).flat() : []),
      !playbackContext && stepCursor.value !== null && stepCursor.value >= start && stepCursor.value < start + laneBeats
        ? h('span',{class:'arrange-step-cursor',style:{left:`${(stepCursor.value-start)*percent}%`},'aria-hidden':'true'}) : null,
      chordStrip && chordPlaybackCursor.value !== null && chordPlaybackCursor.value >= start && chordPlaybackCursor.value < start + laneBeats
        ? h('span',{class:'arrange-chord-playback-cursor',style:{left:`${(chordPlaybackCursor.value-start)*percent}%`},'aria-hidden':'true'}) : null,
      ...(!pickup && desktopPages?.meter ? Array.from({length:laneBeats / 4}, (_, index) => {
        const bar = start / 4 + index
        if (desktopPages.meter?.(bar) !== 2) return null
        return h('span', {class:'studio-short-meter-area', style:{left:`${(index * 4 + 2) * percent}%`, width:`${2 * percent}%`}, 'aria-label':`${bar + 1}小節目は2/4拍子`}, [h('span', '2/4')])
      }) : []),
      tutorialStaffLines(),
      ...Array.from({length:laneBeats / 4}, (_, index) =>
        desktopPages?.skipped?.(start / 4 + index)
          ? h('span', {class:'studio-skipped-bar', role:'img', 'aria-label':'再生を飛ばす小節',
            style:{left:`${index * 4 * percent}%`, width:`${4 * percent}%`}})
          : null),
      ...(drumScore ? Array.from({length:laneBeats / 4}, (_, index) => {
        const bar = start / 4 + index
        const {category} = drumPatternAt(bar)
        const barLabel = bar < 0 ? '0小節目' : `${bar + 1}小節目`
        return h('button', {type:'button', class:'studio-backing-rhythm studio-backing-hit studio-drum-pattern-block',
          style:{left:`${index * 4 * percent}%`, width:`${4 * percent}%`, top:'49%'},
          'aria-label':`${barLabel}のドラム、${category}`, 'aria-pressed':drumBar.value === bar,
          onClick:()=>selectDrumBar(bar)},
        h('span', {class:'studio-backing-notation'}, category))
      }) : []),
      ...Array.from(backingAttacks.values(), ({beat, duration, backingTechnique = 'hold'}) => {
        if (beat >= start + laneBeats || beat + duration <= start) return null
        const from = Math.max(beat, start)
        const to = Math.min(beat + duration, start + laneBeats)
        const selectable = !!chordStrip && beat >= start
        const techniqueLabel = backingTechniqueChoices.find(([, value]) => value === backingTechnique)?.[0] ?? ''
        const direction = techniqueLabel.slice(-1)
        const spread = backingTechnique !== 'hold'
        const sound = backingTechnique === 'hold'
          ? duration >= 2 ? 'ジャーン' : duration >= .5 ? 'ジャン' : 'ジャ'
          : backingTechnique === 'strumUp' || backingTechnique === 'strumDown'
            ? duration >= 2 ? 'ジャララン' : duration >= .5 ? 'ジャラン' : 'ジャッ'
            : duration >= 2 ? 'ポロロロン' : duration >= .5 ? 'ポロロン' : 'ポロ'
        const label = beat >= start
          ? `バッキング、${Math.floor(beat / 4) + 1}小節目、${(beat % 4 + 4) % 4 + 1}拍目、長さ${duration}拍、${techniqueLabel}`
          : 'バッキングの伸ばし'
        return h(selectable ? 'button' : 'span', {key:beat,
          type:selectable ? 'button' : undefined, role:selectable ? undefined : 'img',
          'aria-pressed':selectable ? backingMode && backingCursor === beat : undefined,
          onClick:selectable ? () => { chordStrip?.setBackingMode(true); options.selectBackingBeat?.(beat); options.selectBar?.(Math.floor(beat / 4), false, beat % 4) } : undefined,
          onPointerdown:selectable && options.moveBacking ? (/** @type {PointerEvent} */ event) => {
            if (!event.isPrimary || event.button !== 0) return
            chordStrip?.setBackingMode(true)
            options.moveBacking?.(event, beat, laneBeats)
          } : undefined,
          class:['studio-backing-rhythm', {'studio-backing-attack':beat >= start, 'studio-backing-hit':selectable}],
          'aria-label':label,
          title:selectable ? label : undefined,
          style:{left:`${(from - start) * percent}%`, width:`${(to - from) * percent}%`, top:noteTop(71)}},
          beat >= start ? [h('span', {class:['studio-backing-notation', {'studio-backing-whole-note':duration >= 4}], 'aria-hidden':'true'}, [
            noteIcon(duration),
            h('span', {class:'studio-backing-sound'}, sound + (spread ? direction : '')),
            h('span', {class:'studio-backing-sound-compact'}, spread ? direction : 'ジャ'),
          ])] : [])
      }),
      drop && drop.beat < start + laneBeats && drop.beat + drop.length > start ? h('span', {
        class:'studio-backing-drop', 'aria-hidden':'true',
        style:{
          left:`${(Math.max(drop.beat, start) - start) * percent}%`,
          width:`${(Math.min(drop.beat + drop.length, start + laneBeats) - Math.max(drop.beat, start)) * percent}%`,
          top:noteTop(71),
        },
      }) : null,
      ...Array.from(backingBoundaries.values()).flatMap(({beat, duration}) => {
        const end = beat + duration
        if (end <= start || end > start + laneBeats) return []
        /** @param {PointerEvent|KeyboardEvent} event */
        const resize = event => {
          if (event instanceof KeyboardEvent && !['ArrowLeft', 'ArrowRight'].includes(event.key)) return
          chordStrip?.setBackingMode(true)
          options.resizeBacking?.(event, beat, laneBeats)
        }
        return [h('button', {
          key:`backing-end-${beat}`, type:'button', class:'arrange-score-boundary studio-backing-boundary',
          style:{left:`${(end - start) * percent}%`, top:noteTop(71)},
          'aria-label':`バッキングの右端を移動、${Math.floor(beat / 4) + 1}小節目、${beat % 4 + 1}拍目、長さ${duration}拍`,
          onPointerdown:resize, onKeydown:resize,
        })]
      }),
      ...(() => {
        if (!sharedPreview) return []
        const end = sharedPreview.start + sharedPreview.durations.reduce((sum, duration) => sum + Math.abs(duration), 0)
        if (end > totalBeats()) return []
        if (sharedPreview.tuplet && sharedPreview.start >= start && end <= start + laneBeats) {
          return [h('span', {class:'arrange-rhythm-preview arrange-tuplet-preview studio-backing-preview', 'aria-hidden':'true',
            style:{left:`${(sharedPreview.start - start) * percent}%`, width:`${(end - sharedPreview.start) * percent}%`, top:noteTop(71)}},
          tupletNotation(end - sharedPreview.start, sharedPreview.tuplet, 71, clef.stepOffset, sharedPreview.rest, undefined, undefined, true))]
        }
        let current = sharedPreview.start
        const segments = rhythmDisplaySegments(sharedPreview.durations)
        const pattern = segments.map(segment => segment.duration)
        return pattern.flatMap((duration, index) => {
          const begin = current
          current += Math.abs(duration)
          const from = Math.max(begin, start)
          const to = Math.min(current, start + laneBeats)
          if (from >= to) return []
          const beamed = duration > 0 && duration <= .75 && ((index > 0 && pattern[index - 1] > 0 && pattern[index - 1] <= .75) || (index + 1 < pattern.length && pattern[index + 1] > 0 && pattern[index + 1] <= .75))
          const next = beamed && index + 1 < pattern.length && pattern[index + 1] > 0 && pattern[index + 1] <= .75 && current < start + laneBeats
          return [h('span', {class:['arrange-rhythm-preview', 'studio-backing-preview', {'arrange-rhythm-preview-rest':duration < 0}],
            'aria-hidden':'true', style:{left:`${(from - start) * percent}%`, width:`calc(${(to - from) * percent}% - 2px)`, top:noteTop(71)}},
          duration > 0 && begin >= start ? rhythmPreviewGlyph(duration, beamed, segments[index].tieNext, next, pattern[index + 1], true) : [])]
        })
      })(),
      ...(() => {
        if (!desktopPages || !laneNotes.length) return []
        const rests = []
        for (let bar = start; bar < start + laneBeats; bar += 4) {
          const occupied = laneNotes.filter(note => note.beat < bar + 4 && note.beat + note.length > bar)
          if (!occupied.length) continue
          let cursor = bar
          for (const note of occupied.sort((a, b) => a.beat - b.beat)) {
            const end = Math.min(bar + 4, note.beat)
            while (cursor < end - 1e-7) {
              const duration = [1, .75, .5, .375, .25, .1875, .125].find(value => value <= end - cursor + 1e-7 && cursor + value <= Math.floor(cursor + 1 + 1e-7) + 1e-7) ?? Math.min(.125, end - cursor)
              rests.push(h('span', {class:'arrange-score-rest', style:{left:`calc(${(cursor - start) * percent}% + 5px)`}, 'aria-label':`休符 ${duration}拍`}, [restIcon(duration)]))
              cursor += duration
            }
            cursor = Math.max(cursor, Math.min(bar + 4, note.beat + note.length))
          }
          const end = bar + 4
          while (cursor < end - 1e-7) {
            const duration = [1, .75, .5, .375, .25, .1875, .125].find(value => value <= end - cursor + 1e-7 && cursor + value <= Math.floor(cursor + 1 + 1e-7) + 1e-7) ?? Math.min(.125, end - cursor)
            rests.push(h('span', {class:'arrange-score-rest', style:{left:`calc(${(cursor - start) * percent}% + 5px)`}, 'aria-label':`休符 ${duration}拍`}, [restIcon(duration)]))
            cursor += duration
          }
        }
        return rests
      })(),
      ...(() => {
        const selectedNote = selected.value >= 0 ? notes.value[selected.value] : undefined
        const previewStart = selectedNote?.beat ?? stepCursor.value
        const previewMidi = isBacking ? 71 : isBass ? bassRootMidi(previewStart ?? 0) : !selectedNote || selectedNote.unpitched ? rhythmPlaceholderMidi : selectedNote.midi
        if (!options.rhythmPalette || !rhythmPreview.value || previewStart === null) return []
        const end = previewStart + rhythmPreview.value.reduce((sum, duration) => sum + Math.abs(duration), 0)
        if (liveNoteInput() || end > totalBeats()) return []
        let beat = previewStart
        const previewSegments = rhythmDisplaySegments(rhythmPreview.value)
        if (previewTuplet.value && previewStart >= start && end <= start + laneBeats) {
          return [h('span', {class:'arrange-rhythm-preview arrange-tuplet-preview', 'aria-hidden':'true',
            style:{left:`${(previewStart - start) * percent}%`, width:`${(end - previewStart) * percent}%`, top:noteTop(previewMidi)}},
          tupletNotation(end - previewStart, previewTuplet.value, previewMidi, clef.stepOffset, previewTupletRest.value))]
        }
        const pattern = previewSegments.map(segment => segment.duration)
        return pattern.flatMap((duration, index) => {
          const current = beat
          beat += Math.abs(duration)
          const visibleStart = Math.max(current, start)
          const visibleEnd = Math.min(beat, start + laneBeats)
          if (visibleStart >= visibleEnd) return []
          const beamed = duration > 0 && duration <= .75 && ((index > 0 && pattern[index - 1] > 0 && pattern[index - 1] <= .75) || (index + 1 < pattern.length && pattern[index + 1] > 0 && pattern[index + 1] <= .75))
          const nextBeamed = beamed && index + 1 < pattern.length && pattern[index + 1] > 0 && pattern[index + 1] <= .75 && beat < start + laneBeats
          return [h('span', {class:['arrange-rhythm-preview', {'arrange-rhythm-preview-rest':duration < 0}], 'aria-hidden':'true', style:{left:`${(visibleStart - start) * percent}%`, width:`calc(${(visibleEnd - visibleStart) * percent}% - 2px)`, top:noteTop(isBass ? bassRootMidi(current) : previewMidi)}}, duration > 0 && current >= start ? rhythmPreviewGlyph(duration, beamed, previewSegments[index].tieNext, nextBeamed, pattern[index + 1], isBacking) : [])]
        })
      })(),
      options.togglePlayback && (!isDrums || drumScore) ? h('span', {
        class:'arrange-clef', role:'img', 'aria-label':clef.label,
        style:{top:scoreTrebleTop(clef.bass ? 74 : 67)},
      }, [h('svg', {viewBox:'0 0 28 84', 'aria-hidden':'true'}, [
        clef.bass ? h('g', [
          h('path', {d:'M3 39C3 28 20 27 20 38C20 48 10 54 2 57C10 52 16 46 16 38C16 31 8 30 5 36Z'}),
          h('circle', {cx:6, cy:39, r:3.5}),
          h('circle', {cx:24, cy:34.5, r:1.6}),
          h('circle', {cx:24, cy:43.5, r:1.6}),
        ]) : h('text', {x:2, y:39, class:'arrange-treble-glyph'}, '\uE050'),
        clef.octave ? h('text', {x:clef.bass ? 8 : 11, y:clef.bass ? 65 : 1, 'font-size':10}, '8') : null,
      ])]) : null,
      ...[signature, change].flatMap((entries, group) => entries.map(({midi, sign}, index) =>
        h('span', {class:'arrange-key-sign', 'aria-hidden':'true', style:{
          left:group === 0 ? `${(index - entries.length) * signatureSpacing - 7}px` : `calc(50% + ${index * signatureSpacing}px)`,
          top:scoreTrebleTop(midi, clef.bass ? 12 : 0),
        }}, [scoreAccidentalGlyph(sign)]))),
      pickup || laneBeats === 4 ? null : h('span', {class:'tutorial-measure-divider'}),
      h('span', {class:'tutorial-measure-divider arrange-end-barline', 'aria-hidden':'true'}),
      ...rhythmGroups.flatMap(group => {
        const firstIndex = group[0]
        const lastIndex = group[group.length - 1]
        const first = beamNotes[firstIndex]
        const last = beamNotes[lastIndex]
        if (first.beat < start || last.beat >= start + laneBeats || usesPreviewGlyphs(group)) return []
        const layout = scoreBeamLayout(group.map(index => ({midi:beamMidi(index)})), clef.stepOffset)
        if (isBacking && group.every(index => beamNotes[index].unpitched)) layout.down = false
        const stemX = (/** @type {number} */ index) => `calc(8px + ${layout.down ? .9 : 6.6}px * var(--tutorial-staff-scale) + ${(!beamNotes[index].unpitched && beamNotes[index].beat === notes.value[beamNotes[index].sourceIndex].beat && accidental(beamNotes[index].sourceIndex) ? 4 : 0) + signatureShift(beamNotes[index].beat)}px)`
        const offset = layout.down ? 'var(--tutorial-stem-rise)' : 'calc(-1 * var(--tutorial-stem-rise))'
        const beamTop = noteTop(beamMidi(group[layout.referenceIndex]))
        const stemLeft = (/** @type {number} */ index) =>
          `calc(${(beamNotes[index].beat - start) * percent}% + ${stemX(index)})`
        const beamWidth = (/** @type {number} */ from, /** @type {number} */ to) =>
          `calc(${(beamNotes[to].beat - beamNotes[from].beat) * percent}% + ${stemX(to)} - ${stemX(from)} + 1px)`
        const beamStyle = {
          '--beam-start':beamTop, '--beam-end':beamTop,
          '--beam-start-offset':offset, '--beam-end-offset':offset,
          opacity:!isBacking && group.every(index => beamNotes[index].unpitched) ? .45 : 1,
        }
        const secondaryOffset = layout.down ? '-5px' : '5px'
        const beams = [h('span', {
          class:'tutorial-slide-beam arrange-note-beam', 'aria-hidden':'true',
          style:{...beamStyle, left:stemLeft(firstIndex), width:beamWidth(firstIndex,lastIndex)},
        })]
        for (let slot = 0; slot < group.length;) {
          const from = slot++
          if (beamNotes[group[from]].length > .375) continue
          while (slot < group.length && beamNotes[group[slot]].length <= .375) slot++
          const fromIndex = group[from]
          const toIndex = group[slot - 1]
          let left = stemLeft(fromIndex)
          let width = beamWidth(fromIndex,toIndex)
          if (fromIndex === toIndex) {
            // A lone sixteenth gets a short hook pointing into the group.
            const towardLeft = slot === group.length
            const neighbor = group[towardLeft ? from - 1 : slot]
            const gap = Math.abs(beamNotes[neighbor].beat - beamNotes[fromIndex].beat) * percent
            width = `min(10px, ${gap / 2}%)`
            if (towardLeft) left = `calc(${left} - ${width} + 1px)`
          }
          beams.push(h('span', {
            class:'tutorial-slide-beam tutorial-slide-beam-secondary arrange-note-beam',
            'aria-hidden':'true',
            style:{...beamStyle, left, width, '--beam-second-start':secondaryOffset, '--beam-second-end':secondaryOffset},
          }))
        }
        for (let slot = 0; slot < group.length; slot++) {
          const index = group[slot]
          if (beamNotes[index].length > .1875) continue
          const towardLeft = slot === group.length - 1
          const width = '5px'
          beams.push(h('span', {
            class:'tutorial-slide-beam tutorial-slide-beam-secondary arrange-note-beam', 'aria-hidden':'true',
            style:{...beamStyle, left:towardLeft ? `calc(${stemLeft(index)} - ${width} + 1px)` : stemLeft(index), width,
              '--beam-second-start':layout.down ? '-10px' : '10px', '--beam-second-end':layout.down ? '-10px' : '10px'},
          }))
        }
        return beams
      }),
      ], notes:laneNotes,
      note:({beat,length,midi,role,unpitched,index}) => {
        const end = beat + length
        const top = noteTop(staffMidi(index))
        const rendered = []
        const laneEnd = start + laneBeats
        const split = validNotationSplit(notes.value[index])
        const splitAt = split === undefined ? Infinity : beat + split
        for (let segmentStart = Math.max(beat, start); segmentStart < Math.min(end, laneEnd);) {
          const segmentEnd = Math.min(end, laneEnd, (Math.floor(segmentStart / 4) + 1) * 4, splitAt > segmentStart + 1e-9 ? splitAt : Infinity)
          const beamIndex = beamNotes.findIndex(note => note.sourceIndex === index && note.beat === segmentStart)
          const group = rhythmGroups.find(group => group.includes(beamIndex))
          const beamLayout = group ? scoreBeamLayout(group.map(noteIndex => ({midi:beamMidi(noteIndex)})), clef.stepOffset) : undefined
          if (beamLayout && isBacking && unpitched) beamLayout.down = false
          const sharedTupletBeam = group && beamLayout && mixedGroups.includes(group)
            ? {...beamLayout, stemLengths:beamLayout.stemLengths.slice(group.indexOf(beamIndex), group.indexOf(beamIndex) + 3)} : undefined
          const stemDown = beamLayout?.down ?? (clefIndex.value ? scoreStaffStep(staffMidi(index)) + clef.stepOffset >= 6 : scoreStemDown(staffMidi(index)))
          const active = playingNoteIndices.value.has(index)
          const tieFirst = Math.abs(segmentEnd - splitAt) < 1e-9 && segmentEnd < laneEnd
          const tieContinuation = Math.abs(segmentStart - splitAt) < 1e-9 && segmentStart > start
          const sign = !unpitched && segmentStart === beat ? accidental(index) : ''
          const shift = signatureShift(segmentStart)
          const headOffset = 8 + (sign ? 4 : 0) + shift
          const incoming = segmentStart === start && beat < start
          const outgoing = segmentEnd < end
          // At a system break, draw the two halves at the edges of their respective rows.
          const tie = (/** @type {number} */ left, /** @type {number} */ right, /** @type {number} */ from, /** @type {number} */ to) => h('svg', {
            key:`tie-${index}-${segmentStart}-${left === right ? 'in' : 'out'}`, class:['arrange-note-tie', {'score-unpitched-tie':unpitched && !isBacking}], 'aria-hidden':'true', viewBox:'0 0 100 20', preserveAspectRatio:'none',
            style:{left:`calc(${left}% + ${from}px)`, width:`max(0px, calc(${right - left}% + ${to - from}px))`, top},
          }, [h('path', {
            d:stemDown ? 'M0 6 Q50 -3 100 6 Q50 1 0 6Z' : 'M0 14 Q50 23 100 14 Q50 19 0 14Z',
            fill:'currentColor',
          })])
          const previewGroup = group && usesPreviewGlyphs(group) ? group : undefined
          if (previewGroup) {
            const next = beamNotes[previewGroup[previewGroup.indexOf(beamIndex) + 1]]
            // Keep both beams at the height of the highest note's stem.
            const highestStep = Math.max(...previewGroup.map(slot => scoreStaffStep(staffMidi(beamNotes[slot].sourceIndex))))
            const stemExtension = (highestStep - scoreStaffStep(staffMidi(index))) * 3
            rendered.push(h('span', {
              key:`rhythm-${index}-${segmentStart}`,
              class:['arrange-rhythm-preview arrange-rhythm-placed', {'arrange-rhythm-placed-unpitched':unpitched && !isBacking}],
              'aria-hidden':'true',
              style:{left:`${(segmentStart - start) * percent}%`, width:`calc(${(segmentEnd - segmentStart) * percent}% - 2px)`, top,
                '--stem-extension':`calc(${stemExtension}px * var(--tutorial-staff-scale))`,
              },
            }, rhythmPreviewGlyph(segmentEnd - segmentStart, true, tieFirst, !!next, next?.length, isBacking && unpitched)))
          }
          if (incoming) rendered.push(tie(0, 0, 0, headOffset + 1))
          if (outgoing && tieFirst && !previewGroup) {
            // Match the preview's curved line between the two noteheads.
            rendered.push(h('span', {
              key:`tie-${index}-${segmentStart}`, class:['arrange-note-tie', 'arrange-note-tie-curve', {'arrange-note-tie-above':stemDown, 'score-unpitched-tie':unpitched && !isBacking}], 'aria-hidden':'true',
              style:{left:`calc(${(segmentStart - start) * percent}% + ${headOffset + 1}px)`, width:`calc(${(segmentEnd - segmentStart) * percent}% + ${signatureShift(segmentEnd) - shift}px)`, top},
            }))
          } else if (outgoing && !previewGroup) rendered.push(tie(
            (segmentStart - start) * percent, (segmentEnd - start) * percent,
            headOffset + 9, segmentEnd === laneEnd ? 0 : 9 + signatureShift(segmentEnd),
          ))
          rendered.push(scoreNote('button', {
            key:`note-${index}-${segmentStart}`, type:'button', inert:!!chordStrip, class:['tutorial-pitch-note', 'arrange-note', {active, 'arrange-tie-first':tieFirst, 'arrange-tie-continuation':tieContinuation, 'tutorial-accidental-note':!!sign}], 'data-note-index':index, 'aria-pressed':selected.value === index || selection.value.includes(index),
            style:{'--arrange-signature-shift':`${signatureShift(segmentStart)}px`},
            'aria-label':`${beat < 0 ? '0小節目' : `${Math.floor(beat / 4) + 1}小節目、${beat % 4 + 1}拍`}、${unpitched ? (isBacking ? 'コードに追従' : '音程未指定') : noteName(midi)}${role === 'R' ? '、ルートに追従' : ''}、長さ${length}拍`,
            onClick:(/** @type {MouseEvent} */ event)=>{
              if (consumeSelectionClick(event)) return
              stepCursor.value = null
              if (!isDrums && event.shiftKey) {
                const indices = new Set(selection.value.length ? selection.value : selected.value >= 0 ? [selected.value] : [])
                if (indices.has(index)) indices.delete(index)
                else indices.add(index)
                selectNote(-1)
                selection.value = [...indices]
              } else if (!selection.value.includes(index)) selectNote(index)
            },
            ...dragEvents(index, null),
          }, [
            scoreAccidental(sign),
            previewGroup ? h('span', {class:'arrange-placed-ledgers'}, [tutorialPitchSymbol({midi:staffMidi(index), duration:segmentEnd - segmentStart, ledgerOffsets:scoreLedgerOffsets(staffMidi(index), clef.stepOffset)})]) : notes.value[index].tuplet ? h('span', {class:'arrange-tuplet-content', style:sharedTupletBeam ? {right:0} : undefined,'aria-hidden':'true'}, tupletNotation(segmentEnd - segmentStart, notes.value[index].tuplet, staffMidi(index), clef.stepOffset, notes.value[index].tupletRest, tupletDisplayPitches(notes.value[index]), selected.value === index ? tupletSlot.value : -1, unpitched, sharedTupletBeam)) : isDrums ? h('span', {class:['arrange-drum-symbol', {'arrange-drum-cymbal':[2,3,5,7].includes(midi)}], 'aria-hidden':'true'}, [h('span', {class:'arrange-drum-head'}), h('span', {class:'arrange-drum-stem'}), segmentEnd - segmentStart <= .5 ? h('span', {class:'arrange-drum-flag'}) : null, segmentEnd - segmentStart <= .25 ? h('span', {class:'arrange-drum-flag arrange-drum-flag-second'}) : null]) : tutorialPitchSymbol({midi:staffMidi(index), duration:segmentEnd - segmentStart, beam:!!group, stemDown:isBacking && unpitched ? false : stemDown, slash:isBacking && unpitched, unpitched:!isBacking && unpitched, stemLength:beamLayout && group ? beamLayout.stemLengths[group.indexOf(beamIndex)] : undefined, ledgerOffsets:scoreLedgerOffsets(staffMidi(index), clef.stepOffset)}),
            isBacking && notes.value[index].backingTechnique ? h('span', {class:'arrange-note-role', 'aria-hidden':'true'}, ({hold:'白玉',strumUp:'↑',strumDown:'↓',arpeggio:'分散↑',arpeggioDown:'分散↓'})[notes.value[index].backingTechnique]) : null,
            (desktopApi || !host.classList.contains('studio-melody-editor')) && (!desktopPages || showStudioDegrees.value) && !isAccompaniment && (isBass || !unpitched) && bassDegree(beat, midi) ? h('span', {class:'arrange-note-role', 'aria-hidden':'true'}, bassDegree(beat, midi)) : null,
            unpitched ? null : h('span', {class:'tutorial-note-label'}, noteName(midi).replace(/\d+$/, '')),
          ], {beat:segmentStart - start, duration:segmentEnd - segmentStart, laneBeats, top}))
          segmentStart = segmentEnd
        }
        return [...rendered, ...(!isDrums && (showNoteBars.value || (melodyHoverBars && (selected.value === index || selection.value.includes(index)))) && beat + length <= start + laneBeats ? [h('button', {
          key:`boundary-${index}`, type:'button', inert:!!chordStrip, class:'arrange-score-boundary',
          style:{left:`${(beat + length - start) * percent}%`,top:noteTop(staffMidi(index))},
          'aria-label':`${beat < 0 ? '0小節目' : `${Math.floor(beat / 4) + 1}小節目`}、${noteName(midi)}の右端を移動`,
          ...dragEvents(index, 'length', melodyHoverBars ? laneBeats : undefined),
          onKeydown:(/** @type {KeyboardEvent} */ event)=>{
            if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
            event.preventDefault()
            selectNote(index)
            const delta = event.key === 'ArrowLeft' ? -.125 : .125
            remember()
            moveBoundary(index, beat + length + delta, sharedBoundaryEnd(index), beat + length)
          },
        })] : [])]
      }, after:[
      h(ScorePlayhead, {start, length:laneBeats}),
    ]}
    },
  })
  return referenceBar === undefined ? score : h('div', {class:'studio-reference-score melody-arrange tutorial-screen studio-melody-editor', inert:true, 'aria-hidden':'true'}, [score])
}

const app = createApp({ render: () => [
  h('button', {type:'button', onClick:exportMidi}, 'MIDIを書き出す'),
  h('div', {class:'arrange-controls'}, [
    options.togglePlayback ? null : h('button', {type:'button', class:'tutorial-start', onClick:play}, playing.value || loading.value ? '■ 停止' : '▶ 伴奏と聴く'),
    h('label', {class:'arrange-tempo'}, [
      h('span', 'テンポ'),
      h('span', {class:'volume-knob', style:{'--angle':`${(bpm.value - 120) * 1.6875}deg`}}, [
        h('span'), h('input', {type:'range', min:40, max:200, value:bpm.value, 'aria-label':'テンポ', onInput:changeTempo, ref:bindTempoKnob}),
      ]),
      h('output', `${bpm.value} BPM`),
    ]),
    options.togglePlayback ? null : h('button', {type:'button', disabled:notes.value.length === original.length && notes.value.every(({beat,length,midi}, index) => beat === original[index][0] && length === original[index][1] && midi === original[index][2]), onClick:reset}, 'お手本に戻す'),
  ]),
  error.value ? h('p', {role:'alert'}, error.value) : null,
  isDrums ? drumScore ? drumScoreNavigation() : drumNavigation() : (() => {
  const score = renderStaff()
  if (!options.rhythmPalette) return score
  const cursor = stepCursor.value
  const insideNote = cursor !== null && notes.value.some(note => note.beat <= cursor && note.beat + note.length > cursor)
  const barEnd = cursor === null ? 0 : (Math.floor(cursor / 4) + 1) * 4
  const nextNote = cursor === null ? undefined : notes.value
    .filter(note => note.beat > cursor && note.beat < barEnd)
    .sort((a, b) => a.beat - b.beat)[0]
  const gapLength = !insideNote && selected.value < 0 && cursor !== null && nextNote ? nextNote.beat - cursor : null
  const patterns = rhythmChoices(true, gapLength === null ? 0 : 1).filter(choice => {
    const values = String(choice.props?.['data-rhythm-values'] ?? '')
    return values !== '0.75,0.125,0.125' && values !== '3,0.5,0.5' &&
      !(studioMelody && isOmittedMelodyPattern(Number(choice.key)))
  })
  const mixedTuplets = rhythmScale.value === 1 && gapLength === null ? [0, 1].map(tupletSegment => {
    const note = notes.value[selected.value]
    const start = note?.beat ?? cursor
    const label = tupletSegment === 1 ? '8分音符・16分3連符' : '16分3連符・8分音符'
    return h('li', [h('button', {type:'button', class:'arrange-swing-step', 'aria-label':label,
      disabled:start === null || start + 1 > totalBeats() || liveNoteInput(),
      onClick:()=>{if (start !== null) insertRhythm(start, [.5,.5], 1, note, undefined, -1, undefined, false, tupletSegment)},
    }, [h('span', {class:'arrange-rhythm-notation', 'aria-hidden':'true'},
      tupletSegment === 1 ? rhythmButtonNotation([.5,.25,.25,.25], 16, 1) : rhythmButtonNotation([.25,.25,.25,.5], 16, 0))])])
  }) : []
  const palette = h('aside', {
    id:canDockPalette ? paletteId : undefined,
    class:['arrange-rhythm-columns', {'arrange-rhythm-below':showPaletteSwitch() && paletteBelow.value}],
    'aria-label':'リズムパターン',
  }, [
    h('div', {class:'arrange-rhythm-toolbar'}, [
    h('div', {class:'segmented-control arrange-rhythm-scale', role:'radiogroup', 'aria-label':'リズムの長さ'}, rhythmScaleChoices.map(([scale, label]) => h('label', [
      h('input', {type:'radio', name:isBass ? 'bass-rhythm-scale' : isBacking ? 'backing-rhythm-scale' : 'rhythm-scale', value:scale, checked:rhythmScale.value === scale, onChange:()=>{rhythmScale.value = scale; rhythmPreview.value = null}}),
      h('span', label),
    ]))),
    h('button', {type:'button', class:'melody-deep-toggle', 'aria-pressed':showTuplets.value,
      onClick:()=>{showTuplets.value = !showTuplets.value; rhythmPreview.value = null; previewTuplet.value = null}}, '連符'),
    ]),
    ...(showTuplets.value ? [h('div', {class:'arrange-rhythm-list arrange-tuplet-list', role:'group', 'aria-label':'連符'}, ([{count:3,rest:-1},{count:3,rest:0},{count:3,rest:1},{count:3,rest:2},{count:5,rest:-1},{count:6,rest:-1},{count:7,rest:-1},{count:9,rest:-1},{count:11,rest:-1}]).map(value => {
      const count = /** @type {3|5|6|7|9|11} */ (value.count)
      const rest = value.rest
      const length = rhythmScale.value
      const note = notes.value[selected.value]
      const beat = note?.beat ?? cursor
      const disabled = beat === null || liveNoteInput() || beat + length > totalBeats() ||
        beat + length > (Math.floor(beat / 4) + 1) * 4 || (gapLength !== null && length > gapLength)
      const preview = () => {previewTuplet.value = count; previewTupletRest.value = rest; rhythmPreview.value = [length]}
      const clear = () => {previewTuplet.value = null; rhythmPreview.value = null}
      return h('button', {key:`${count}-${rest}`,type:'button',class:['arrange-swing-step',{'arrange-tuplet-wide':count>=5}],'aria-label':`${count}連符${rest >= 0 ? ` ${rest + 1}音目が休符` : ''}`,disabled,
        onPointerenter:preview, onPointerleave:clear, onFocus:preview,onBlur:clear,
        onClick:()=>{if (!disabled && beat !== null) insertRhythm(beat, [length], length, note, count, rest); clear()},
      }, [h('span', `${count}連`), tupletButtonNotation(length,count,rest)])
    }))] : gapLength !== null && cursor !== null ? [h('div', {class:'arrange-rhythm-list arrange-rhythm-gap-list', role:'group', 'aria-label':'空きに収まる音符'}, [
      ...[[2,'2分音符'], [1,'4分音符'], [.5,'8分音符'], [.25,'16分音符']]
        .filter(([length]) => Number(length) <= gapLength + 1e-9)
        .map(([length, label]) => {
          const duration = Number(length)
          return h('button', {type:'button', class:'arrange-swing-step', 'aria-label':String(label),
            disabled:liveNoteInput(),
            onPointerenter:()=>{rhythmPreview.value = [duration]},
            onPointerleave:()=>{rhythmPreview.value = null},
            onFocus:()=>{rhythmPreview.value = [duration]}, onBlur:()=>{rhythmPreview.value = null},
            onClick:()=>{
                          if (liveNoteInput()) return
              insertRhythm(cursor, [duration], duration)
              rhythmPreview.value = null
            },
          }, [noteIcon(duration)])
        }),
      ...(gapLength >= 1 ? [h('button', {type:'button', class:'arrange-swing-step', 'aria-label':'8分休符・8分音符', disabled:liveNoteInput(),
        onPointerenter:()=>{rhythmPreview.value = [-.5,.5]},
            onPointerleave:()=>{rhythmPreview.value = null},
        onFocus:()=>{rhythmPreview.value = [-.5,.5]}, onBlur:()=>{rhythmPreview.value = null},
        onClick:()=>{
                  if (liveNoteInput()) return
          insertRhythm(cursor, [-.5, .5], 1)
          rhythmPreview.value = null
        },
      }, [h('span', {class:'arrange-rhythm-notation', 'aria-hidden':'true'}, rhythmButtonNotation([-.5,.5]))])] : []),
      ...patterns.filter(choice => Number(choice.props?.['data-rhythm-length']) <= gapLength + 1e-9 && Number(choice.props?.['data-rhythm-group']) !== 4 && choice.props?.['data-rhythm-values'] !== '-0.5,0.5'),
    ])] : [...[4, 8, 16].map(group => h('section', {class:'arrange-rhythm-group'}, [
      h('div', {class:'arrange-rhythm-group-columns'}, [false, true].map(rest =>
        h('ul', {class:'arrange-rhythm-list', 'aria-label':rest ? `${group / rhythmScale.value}分・休符から始まる` : `${group / rhythmScale.value}分・音符から始まる`},
          patterns.filter(choice => !choice.props?.['data-starts-with-rest'] && choice.props?.['data-rhythm-group'] === group)
            .map(choice => {
              const item = rest ? patterns.find(partner => partner.props?.['data-starts-with-rest'] && partner.props?.['data-rhythm-pair'] === choice.props?.['data-rhythm-pair']) : choice
              const values = String(item?.props?.['data-rhythm-values'] ?? '').split(',').map(Number)
              const canTie = desktopPages && !options.part && (values.at(-1) ?? 0) > 0
              const start = notes.value[selected.value]?.beat ?? stepCursor.value
              return h('li', {class:canTie ? 'arrange-tie-choice' : undefined}, [item,
                canTie ? h('button', {type:'button', class:'arrange-tie-input', 'aria-label':'最後の音符を次のパターンへタイでつなぐ',
                  disabled:start === null || start + values.reduce((sum, value) => sum + Math.abs(value), 0) > totalBeats() || liveNoteInput(),
                  onClick:() => {
                    if (start === null) return
                    const length = values.reduce((sum, value) => sum + Math.abs(value), 0)
                    insertRhythm(start, values, length, notes.value[selected.value], undefined, -1, undefined, true)
                  }}, '−') : null])
            })))),
    ])), ...(mixedTuplets.length ? [h('ul', {class:'arrange-rhythm-list arrange-rhythm-gap-list arrange-mixed-tuplet-list', 'aria-label':'16分3連符の組み合わせ'}, mixedTuplets)] : [])]),
  ])
  const sharedBackingPalette = options.sharedBackingPage?.() !== undefined
  const chordStrip = options.chordStrip
  const backingMode = chordStrip?.backingMode() ?? false
  return h('div', {class:'arrange-score-and-rhythms'}, [
    chordStrip ? h('div', {class:'studio-shared-score'}, [
      score,
      h('div', {id:'studio-chord-page-actions', class:'arrange-rhythm-toolbar'}, (() => {
        const [start, end] = pageBounds()
        return [
          h('span', {id:'studio-chord-delete-host'}),
          h('button', {type:'button', onClick:()=>chordStrip.copyPage(start / 4, end / 4)}, 'シートコピー'),
          h('button', {type:'button', disabled:!chordStrip.canPastePage(start / 4, end / 4), onClick:()=>chordStrip.pastePage(start / 4, end / 4)}, 'ペースト'),
          h('button', {type:'button', class:['melody-deep-toggle','studio-chord-number-toggle'], 'aria-pressed':chordStrip.showNumbers(), onClick:chordStrip.toggleNumbers}, '数字表記'),
        ]
      })()),
      h('div', {id:'studio-shared-backing-techniques'}),
    ]) : score,
    sharedBackingPalette && selected.value >= 0 ? h(Teleport, {to:'#studio-shared-backing-techniques'}, [
      h('div', {class:'studio-backing-note-techniques arrange-rhythm-toolbar', role:'group', 'aria-label':'選んだバッキング音の奏法'},
        backingTechniqueChoices.map(([label, technique]) => h('button', {
          type:'button', class:'melody-deep-toggle',
          'aria-pressed':(selection.value.length ? selection.value : [selected.value]).every(index =>
            (notes.value[index]?.backingTechnique ?? 'hold') === technique),
          onClick:()=>chooseBackingTechnique(technique, true),
        }, label))),
    ]) : null,
    sharedBackingPalette ? h(Teleport, {to:'#studio-shared-backing-palette'}, [
      h('div', {class:'studio-backing-palette-tools'}, [
        h('button', {type:'button', class:'melody-deep-toggle', disabled:!backingConnectTarget(), 'aria-keyshortcuts':'X', title:'次のブロックにつなぐ (X)', onClick:connectBackingBlocks}, '→繋'),
        h('button', {type:'button', class:'melody-deep-toggle', disabled:selected.value < 0, onClick:deleteSelectedNote}, '音を消す'),
        h('button', {type:'button', class:'melody-deep-toggle', disabled:history.value.length === 0, onClick:undo}, 'やり直し'),
      ]),
      palette,
    ]) : palette,
    chordStrip ? h('div', {class:'studio-chord-preview-palette'}, [
      h('div', {class:'studio-chord-palette-host', hidden:backingMode}),
      h('div', {id:'studio-shared-backing-palette', hidden:!backingMode}),
    ]) : null,
  ])
  })(),
  h('div', {class:['arrange-input-dock', {'arrange-palette-active':showPaletteSwitch() && paletteBelow.value}]}, [
  showPaletteSwitch() ? h('button', {type:'button', class:'melody-deep-toggle arrange-palette-toggle',
    'aria-pressed':paletteBelow.value, 'aria-controls':paletteId,
    onClick:()=>{
      paletteBelow.value = !paletteBelow.value
      rhythmPreview.value = null
      previewTuplet.value = null
    }}, '音価パレット') : null,
  h('div', {class:'arrange-entry-row'}, [
  isDrums ? null : h('section', {class:'arrange-step-controls', 'aria-label':'ステップ入力'}, [
    stepCursor.value === null ? null : h('div', {class:'arrange-step-status',role:'status'}, pendingRhythmTie.value === stepCursor.value && stepCursor.value < totalBeats() ? 'タイ待ち · 次の音価を選択' : stepCursor.value >= totalBeats() ? '入力終了' : `${stepCursor.value < 0 ? '0小節目' : `${Math.floor(stepCursor.value / 4) + 1}小節目 · ${stepCursor.value % 4 + 1}拍目`}から入力`),
    (() => {
      const current = notes.value[selected.value]?.length ?? stepDuration.value
      const [duration, label] = selectableDurations.find(([value]) => value === current)
        ?? selectableDurations.find(([value]) => value === stepDuration.value)
        ?? [.5, '8分']
      return h('div', {class:'arrange-duration-picker', role:'group', 'aria-label':'音価'}, [
        h('div', {class:'arrange-duration-values'}, [
          h('label', {class:'arrange-duration-select'}, [
            noteIcon(Number(duration)),
            h('select', {'aria-label':'音価を選択', value:String(duration),
              onChange:(/** @type {Event} */ event)=>{
                useDuration(Number((/** @type {HTMLSelectElement} */ (event.currentTarget)).value), false)
                const score = host.querySelector('.arrange-score')
                if (score instanceof HTMLElement) score.focus()
              }},
              selectableDurations.map(([value, name]) => h('option', {value:String(value), disabled:!canSetDuration(Number(value))}, `${name}音符`))),
          ]),
          h('div', {class:'arrange-step-row'}, [
            h('button', {type:'button', 'aria-label':`${label}休符`, title:isBass ? `${label}休符` : `${label}休符 (Z)`, 'aria-keyshortcuts':isBass ? undefined : 'Z',
              disabled:!(studioMelody && selected.value >= 0) && (!inputEnabled.value || stepCursor.value === null || stepCursor.value >= totalBeats()),
              onClick:()=>useDuration(Number(duration), true)}, restIcon(Number(duration))),
            isBass ? h('button', {type:'button', 'aria-label':'音を16分音符ぶん短くする', title:'音を16分音符ぶん短くする (Z)', 'aria-keyshortcuts':'Z', disabled:bassShorteningTarget().length === 0, onClick:shortenBassNote}, '←縮') : null,
            h('button', {type:'button', 'aria-label':connectTarget() >= 0 ? '次の同じ音につなぐ' : '直前の音を伸ばす', title:connectTarget() >= 0 ? '次の同じ音につなぐ (X)' : '直前の音を選択した音価分伸ばす (X)', 'aria-keyshortcuts':'X', disabled:connectTarget() < 0 && !extensionTarget(), onClick:extendSelectedOrPrevious}, connectTarget() >= 0 ? '→繋' : '→伸'),
            !options.part && options.rhythmPalette ? h('button', {type:'button', class:'arrange-clear-page',
              'aria-label':'タイを解除', disabled:selected.value < 0 || !!notes.value[selected.value]?.tuplet ||
                !(selected.value >= 0 && (validNotationSplit(notes.value[selected.value]) !== undefined ||
                  notes.value[selected.value]?.beat + notes.value[selected.value]?.length > (Math.floor(notes.value[selected.value]?.beat / 4) + 1) * 4)),
              onClick:untieSelectedNote}, 'タイを解除') : null,
            options.rhythmPalette ? null : rhythmChoices(),
            isBacking || (studioMelody && desktopApi) ? null : h('button', {type:'button', class:'arrange-clear-page', 'aria-label':desktopPages?.ranges ? '表示中のシートのノートを消す' : '表示中のページのノートを消す', disabled:!notes.value.some(note => { const [start, end] = pageBounds(); return note.beat < end && note.beat + note.length > start }), onClick:clearPage}, 'シートを消す'),
            desktopPages?.ranges ? renderClearAllNotes() : null,
            !options.part && options.desktopPages ? h('button', {type:'button', class:'arrange-page-action', onClick:copyPage}, 'シートコピー') : null,
            !options.part && options.desktopPages ? h('button', {type:'button', class:'arrange-page-action', disabled:!copiedPage.value || pageBounds()[1] <= pageBounds()[0], onClick:pastePage}, 'ペースト') : null,
          ]),
        ]),
      ])
    })(),
  ]),
  h('div', {class:'arrange-entry-actions'}, [
    options.chordStrip?.active() ? (() => {
      const chordStrip = options.chordStrip
      const [start, end] = pageBounds()
      const first = start / 4
      const last = Math.min(totalBars(), end / 4)
      return h(Teleport, {to:'#studio-chord-page-preset'}, [
        h('div', {class:'part-choice-picker studio-page-choice'}, [
          h('select', {'aria-label':'表示中のシートにコード進行を適用', disabled:first < 0 || first >= last,
            value:'', onChange:(/** @type {Event} */ event)=>{
              const select = /** @type {HTMLSelectElement} */ (event.currentTarget)
              const id = select.value
              select.value = ''
              if (id) chordStrip.applyPreset(id, first, last)
            }},
          [h('option', {value:'', disabled:true}, 'コード進行'),
            ...studioPagePresetGroups.map(({label, choices}) => h('optgroup', {label},
              choices.map(({id, name}) => h('option', {value:id}, name))))]),
        ]),
      ])
    })() : null,
    (() => {
      const chordScore = options.chordTechniquePages?.()
      if (chordScore) return h(Teleport, {to:'#studio-chord-backing-technique'}, [scoreTechniquePicker(chordScore)])
      return desktopPages?.ranges && !isAccompaniment && !isBass && !isDrums && !options.chordStrip?.active()
        ? scoreTechniquePicker({pages:displayPages.value,index:scorePage.value})
        : null
    })(),
    isDrums || desktopPages?.ranges ? null : options.paginationTarget ? h(Teleport, {to:options.paginationTarget}, [pageNavigation()]) : pageNavigation(),
  ]),
  ]),
  h('div', {class:'arrange-keyboard-toolbar'}, [
    compactKeyboard || isAccompaniment || isBass || options.hideKeyboardControls ? null : octaveControl(octave.value - baseOctave, delta => { octave.value += delta }, {min:compactKeyboard ? -2 : minOctaveOffset,max:compactKeyboard ? 1 : (isBass ? 1 : 2) - keyboardOctaves.value}),
    compactKeyboard || isAccompaniment || isBass || options.hideKeyboardControls ? null : h('div', {class:'arrange-octave-display'}, [
    h('div', {class:'segmented-control arrange-octave-width', role:'group', 'aria-label':'鍵盤の表示範囲'}, [1,2].map(count =>
      h('label', [
        h('input', {type:'radio', name:isBass ? 'bass-arrange-octaves' : 'arrange-octaves', value:count, 'aria-label':`${count}オクターブ`, checked:keyboardOctaves.value === count,
          onChange:()=>{
            octave.value = Math.min(octave.value, baseOctave + (isBass ? 1 : 2) - count)
            keyboardOctaves.value = count
          }}),
        h('span', `${count}oct`),
      ]))),
    ]),
    isDrums || options.hideKeyboardControls ? null : h('button', {type:'button', class:'arrange-bar-toggle', 'aria-pressed':showNoteBars.value, onClick:()=>{ showNoteBars.value = !showNoteBars.value }}, 'バー'),
    desktopApi && desktopPages && !isAccompaniment ? h('button', {type:'button', class:'arrange-bar-toggle', 'aria-pressed':showStudioDegrees.value,
      onClick:()=>{ showStudioDegrees.value = !showStudioDegrees.value }}, '度数') : null,
    isDrums || (studioMelody && desktopApi) ? null : h('div', {class:'part-mix arrange-record'}, [
      h('button', {type:'button', class:'mix-button', 'aria-label':partLabel + '入力', title:partLabel + '入力 (R)', 'aria-keyshortcuts':'R', 'aria-pressed':inputEnabled.value, onClick:()=>{ inputEnabled.value = !inputEnabled.value }}, [
        h('span', {'aria-hidden':'true'}, '●'), ' Rec',
      ]),
    ]),
    isDrums ? null : h('button', {type:'button', class:'arrange-undo', 'aria-keyshortcuts':'Meta+Z', disabled:history.value.length === 0, onClick:undo}, undoLabel()),
  ]),
  isBass ? h('div', {class:'arrange-bass-pads', role:'group', 'aria-label':'ベースの音を選ぶ'}, (() => {
    const beat = notes.value[selected.value]?.beat ?? stepCursor.value ?? playbackStart.value
    const root = bassRootMidi(beat)
    const chord = options.bassChordForBeat?.(beat) ?? []
    const intervals = chord.map(midi => ((midi - root) % 12 + 12) % 12)
    const third = intervals.includes(3) ? 3 : intervals.includes(4) ? 4 : 4
    const seventh = intervals.includes(11) ? 11 : intervals.includes(9) && !intervals.includes(10) ? 9 : 10
    return /** @type {Array<[string,number,string]>} */ ([['8↓',root - 12,'A'], ['R',root,'S'], ['8↑',root + 12,'D'], ['5th',root + 7,'F'], ['3rd',root + third,'G'], ['7th',root + seventh,'H']]).map(([label,midi,key]) =>
      h('button', {type:'button', class:'drum-tutorial-pad', 'aria-label':label, 'aria-keyshortcuts':key, 'data-bass-pad-key':key, disabled:midi < minMidi || midi > maxMidi,
        onClick:()=>choosePitch(midi, undefined, true)}, [h('span', label), h('kbd', key)]))
  })()) : null,
  isBacking ? h('div', {class:'arrange-backing-pads', role:'group', 'aria-label':'バッキングの奏法'},
    backingTechniqueChoices.map(([label, technique]) =>
      h('button', {type:'button', class:'drum-tutorial-pad', disabled:selected.value < 0 || liveNoteInput(), onClick:()=>chooseBackingTechnique(technique)}, [h('span', label)]))) : null,
  isAccompaniment || isBass ? null : h('div', {class:['tutorial-keyboard arrange-keyboard', {'arrange-keyboard-compact':compactKeyboard}], style:{'--tutorial-key-count':String(keyboardOctaves.value * 7 + 1)},role:'group','aria-label':partLabel + 'を試す鍵盤'}, keyboardKeys.value.map(key => h('button', {
    type:'button', class:[key.black ? 'tutorial-black' : 'tutorial-white', {active:heldPitches.value.includes(key.midi) || dragPitch.value === key.midi || (playing.value && playingKeyboardPitches.value.has(key.midi))}],
    style:key.black ? {left:`${keyboardKeys.value.filter(note => !note.black && note.midi < key.midi).length * (100 / (keyboardOctaves.value * 7 + 1))}%`} : undefined,
    'aria-label':key.label + (isBass && options.rootForBeat?.(Number.isFinite(position.value) ? position.value : stepCursor.value ?? notes.value[selected.value]?.beat ?? playbackStart.value) === key.midi % 12 ? '（ルート）' : ''), disabled:key.midi < minMidi || key.midi > maxMidi,
    onPointerdown:(/** @type {PointerEvent} */ event)=>{
      if (event.button !== 0) return
      setPitchHeld(key.midi, true)
      if (liveNoteInput()) {
        event.preventDefault()
        choosePitch(key.midi)
      }
    },
    onPointerup:()=>{ finishLiveNote(key.midi); setPitchHeld(key.midi, false) },
    onPointercancel:()=>{ finishLiveNote(key.midi); setPitchHeld(key.midi, false) },
    onLostpointercapture:()=>{ finishLiveNote(key.midi); setPitchHeld(key.midi, false) },
    onPointerleave:(/** @type {PointerEvent} */ event)=>{if (event.buttons) { finishLiveNote(key.midi); setPitchHeld(key.midi, false) }},
    onClick:(/** @type {MouseEvent} */ event)=>{ if (!liveNoteInput() || event.detail === 0) choosePitch(key.midi) },
  }, [isBass && options.rootForBeat?.(Number.isFinite(position.value) ? position.value : stepCursor.value ?? notes.value[selected.value]?.beat ?? playbackStart.value) === key.midi % 12 ? h('span', {class:'arrange-root-mark', 'aria-label':'ルート'}, 'R') : null,
    key.black || key.midi % 12 !== 0 ? '' : `C${Math.floor(key.midi / 12) - 1}`]))),
  ]),
] })
app.mount(host)

const handleKey = (/** @type {KeyboardEvent} */ event) => {
  if (!isDrums && options.empty && (event.code === 'KeyR' || event.key.toLowerCase() === 'r') &&
      !event.defaultPrevented && !event.shiftKey && !event.repeat && !event.isComposing &&
      !event.ctrlKey && !event.metaKey && !event.altKey && !document.querySelector('dialog[open]')) {
    const target = event.target
    const workspace = host.closest('main[data-mixer-layout="simple"]')
    const editable = target instanceof HTMLElement && (target.isContentEditable || target.closest('input, textarea, select, [contenteditable]'))
    const activePart = !workspace || (workspace.getAttribute('data-mixer-part') ?? 'melody') === (options.part ?? 'melody')
    const staffVisible = !host.hidden && !!host.getClientRects().length
    const rollVisible = studioMelody && !!host.parentElement?.querySelector('.studio-piano-roll:not([hidden])')?.getClientRects().length
    if (!editable && activePart && (staffVisible || rollVisible) && !host.closest('[data-studio-chord-preview]') &&
        !workspace?.hasAttribute('data-studio-tone')) {
      event.preventDefault()
      event.stopImmediatePropagation()
      inputEnabled.value = !inputEnabled.value
      return
    }
  }
  if (!options.part && (host.hidden || host.closest('[data-studio-chord-preview]'))) return
  if (studioMelody && event.metaKey && !event.ctrlKey && !event.altKey && !event.isComposing &&
      (event.code === 'KeyZ' || event.code === 'KeyY') && !drag && !event.defaultPrevented &&
      host.querySelector('.arrange-score')?.getClientRects().length && !document.querySelector('dialog[open]') &&
      !(event.target instanceof HTMLElement && (event.target.isContentEditable || event.target.closest('input, textarea, select, [contenteditable]')))) {
    event.preventDefault()
    event.stopImmediatePropagation()
    if (!event.repeat) {
      if (event.shiftKey || event.code === 'KeyY') redo()
      else {
        undo()
        void nextTick(() => {
          const note = host.querySelector('.arrange-note[aria-pressed="true"]')
          if (note instanceof HTMLElement) note.focus({preventScroll:true})
        })
      }
    }
    return
  }
  if (!options.part && document.querySelector('main')?.getAttribute('data-workspace-view') === 'score') return
  const target = event.target
  const sharedBacking = options.sharedBackingPage?.() !== undefined
  if (sharedBacking && (event.key === 'Delete' || event.key === 'Backspace') &&
      !event.repeat && !event.isComposing && !event.ctrlKey && !event.metaKey && !event.altKey &&
      !document.querySelector('dialog[open]') &&
      !(target instanceof HTMLElement && (target.isContentEditable || target.closest('input, textarea, select, [contenteditable]'))) &&
      (selected.value >= 0 || selection.value.length > 0)) {
    event.preventDefault()
    event.stopImmediatePropagation()
    deleteSelectedNote()
    return
  }
  if (sharedBacking && event.metaKey && !event.shiftKey && !event.ctrlKey && !event.altKey &&
      !event.isComposing && !document.querySelector('dialog[open]') &&
      !(target instanceof HTMLElement && (target.isContentEditable || target.closest('input, textarea, select, [contenteditable]'))) &&
      (event.code === 'KeyZ' || event.code === 'KeyY')) {
    event.preventDefault()
    event.stopImmediatePropagation()
    if (!event.repeat) {
      if (event.code === 'KeyZ') undo()
      else redo()
    }
    return
  }
  if (event.metaKey && !event.shiftKey && !event.ctrlKey && !event.altKey && !event.isComposing &&
      (event.code === 'KeyZ' || event.code === 'KeyY') && !drag &&
      host.getClientRects().length > 0 && !document.querySelector('dialog[open]') &&
      !(target instanceof HTMLElement && (target.isContentEditable || target.closest('input, textarea, select, [contenteditable]')))) {
    event.preventDefault()
    if (!event.repeat) {
      if (event.code === 'KeyZ') undo()
      else redo()
    }
    return
  }
  if (isBass && !event.repeat && !event.shiftKey && !event.ctrlKey && !event.metaKey && !event.altKey && !event.isComposing &&
      host.getClientRects().length > 0 && !document.querySelector('dialog[open]') &&
      !(target instanceof HTMLElement && (target.isContentEditable || target.closest('input, textarea, select, [contenteditable]')))) {
    const key = /^Key([ASDFGH])$/.exec(event.code)?.[1]
    const pad = key && host.querySelector(`[data-bass-pad-key="${key}"]`)
    if (pad instanceof HTMLElement && !(/** @type {HTMLButtonElement} */ (pad)).disabled) {
      event.preventDefault()
      event.stopImmediatePropagation()
      pad.click()
      return
    }
  }
  const durationShortcut = !isDrums && options.empty && document.body.dataset.appMode === 'free' &&
    host.getClientRects().length > 0 && (event.code === 'KeyA' || event.code === 'KeyS')
  if (options.chordStrip?.active() && options.chordStrip.backingMode() && event.code === 'KeyC' && !event.repeat && !event.shiftKey && !event.ctrlKey && !event.metaKey && !event.altKey && !event.isComposing && !document.querySelector('dialog[open]') && !(target instanceof HTMLElement && (target.isContentEditable || target.closest('input, textarea, select, [contenteditable]')))) {
    if (chordPlaybackCursor.value !== null) {
      event.preventDefault()
      event.stopImmediatePropagation()
      options.cutBacking?.(chordPlaybackCursor.value)
    }
    return
  }
  if (options.chordStrip?.active() && options.chordStrip.backingMode() && event.code === 'KeyX' && !event.repeat && !event.shiftKey && !event.ctrlKey && !event.metaKey && !event.altKey && !event.isComposing && !document.querySelector('dialog[open]') && !(target instanceof HTMLElement && (target.isContentEditable || target.closest('input, textarea, select, [contenteditable]')))) {
    event.preventDefault()
    event.stopImmediatePropagation()
    options.connectBacking?.()
    return
  }
  const workspace = host.closest('main[data-mixer-layout="simple"]')
  const activePart = options.part ?? 'melody'
  const recordingShortcut = (inputEnabled.value || (studioMelody && selected.value >= 0)) && !isDrums &&
    (event.code === 'KeyZ' || event.code === 'KeyX') &&
    workspace?.getAttribute('data-mixer-part') === activePart &&
    !workspace.hasAttribute('data-studio-tone') &&
    !!host.querySelector('.arrange-score')?.getClientRects().length
  if (!host.contains(document.activeElement) && !durationShortcut && !recordingShortcut) return
  if (event.defaultPrevented || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return
  if (target instanceof HTMLElement && (target.isContentEditable || target.closest('input, textarea, select, dialog'))) return
  if (!event.shiftKey && !event.isComposing && !document.querySelector('dialog[open]')) {
    if (!isDrums && (event.code === 'KeyA' || event.code === 'KeyS')) {
      event.preventDefault()
      event.stopPropagation()
      const current = notes.value[selected.value]?.length ?? stepDuration.value
      const values = selectableDurations.map(([value]) => Number(value))
      const next = event.code === 'KeyA' ? values.filter(value => value < current).at(-1) : values.find(value => value > current)
      if (next !== undefined) useDuration(next, false)
      return
    }
    if (!options.part && event.code === 'KeyC') {
      event.preventDefault()
      cutAt(stepCursor.value)
      return
    }
    if (!isDrums && event.code === 'KeyZ') {
      event.preventDefault()
      if (isBass && !inputEnabled.value) shortenBassNote()
      else useDuration(notes.value[selected.value]?.length ?? stepDuration.value, true)
      return
    }
    if (!isDrums && event.code === 'KeyX') {
      event.preventDefault()
      extendSelectedOrPrevious()
      return
    }
    const key = /^Key([A-Z])$/.exec(event.code)?.[1]
    if (key) {
      const noteIndex = noteKeys.indexOf(key)
      const restIndex = restKeys.indexOf(key)
      const duration = durations[Math.max(noteIndex, restIndex)]
      if (duration) {
        event.preventDefault()
        useDuration(Number(duration[0]), restIndex >= 0)
        return
      }
    }
  }
  if (!isDrums && selection.value.length && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) {
    event.preventDefault()
    moveSelection(event.key === 'ArrowLeft' ? -.125 : .125)
  } else if (!isDrums && selected.value >= 0 && !selection.value.length && (event.key === 'ArrowLeft' || event.key === 'ArrowRight') && !(target instanceof Element && target.closest('.arrange-score-boundary'))) {
    event.preventDefault()
    selectAdjacentNote(event.key === 'ArrowLeft' ? -1 : 1)
  } else if ((event.key === 'Delete' || event.key === 'Backspace') && (selected.value >= 0 || selection.value.length)) {
    event.preventDefault()
    deleteSelectedNote()
  } else if (!isDrums && (selected.value >= 0 || selection.value.length) && (event.key === 'ArrowUp' || event.key === 'ArrowDown')) {
    event.preventDefault()
    const delta = event.key === 'ArrowUp' ? 1 : -1
    if (selection.value.length) transposeSelection(delta)
    else {
      const note = notes.value[selected.value]
      if (note && soundingMidi(note) + delta >= minMidi && soundingMidi(note) + delta <= maxMidi) {
        remember()
        setFixedPitch(note, soundingMidi(note) + delta)
      }
    }
  } else if (event.code === 'Space') {
    event.preventDefault()
    void play()
  }
}
document.addEventListener('keydown', handleKey, true)
window.addEventListener('pagehide', stop)
return {
  /** @param {number} startBar @param {number} endBar */
  prepareStaffPage(startBar, endBar) {
    for (let beat = startBar * 4; beat < endBar * 4; beat += 8) {
      staffNotation.value.laneNotes(beat, Math.min(8, endBar * 4 - beat))
    }
  },
  renderReferenceBar: (/** @type {number} */ bar) => renderStaff(bar),
  /** @param {number} beat */
  setChordPlaybackCursor(beat) { chordPlaybackCursor.value = beat },
  initializeMelodyRhythm() {
    if (options.part) return
    rhythmScale.value = 4
    rhythmPreview.value = null
  },
  isRecordingEnabled() { return inputEnabled.value },
  toggleRecording() { inputEnabled.value = !inputEnabled.value },
  /** @param {number} bar */
  showBar(bar) { if(isDrums) selectDrumBar(bar); else scorePage.value = pageForBeat(bar * 4) },
  visibleBar() { return pageBounds()[0] / 4 },
  scorePages() { return {pages:displayPages.value, index:scorePage.value} },
  rhythmPreviewState() {
    const start = notes.value[selected.value]?.beat ?? stepCursor.value
    return start === null || !rhythmPreview.value ? null
      : {start, durations:rhythmPreview.value, tuplet:previewTuplet.value, rest:previewTupletRest.value}
  },
  inputPosition() { return notes.value[selected.value]?.beat ?? stepCursor.value },
  /** @param {number} beat */
  selectInputPosition(beat) {
    if (beat < 0 || beat >= totalBeats()) return
    setStepCursor(beat)
    const indices = notes.value.flatMap((note, index) => Math.abs(note.beat - beat) < 1e-7 ? [index] : [])
    if (indices.length) {
      selectNote(indices[0])
      if (indices.length > 1) selection.value = indices
    }
  },
  connectBacking() { connectBackingBlocks() },
  /** @param {number} beat */
  cutBacking(beat) { if (isBacking) cutAt(beat) },
  backingDrop() { return backingDrop.value },
  /** @param {PointerEvent} event @param {number} beat @param {number} laneBeats */
  moveBacking(event, beat, laneBeats) {
    const index = notes.value.reduce((longest, note, i) => {
      const containsBeat = note.beat === beat || (note.tuplet && beat >= note.beat && beat < note.beat + note.length)
      return containsBeat && (longest < 0 || note.length > notes.value[longest].length) ? i : longest
    }, -1)
    if (index >= 0) startDrag(event, index, 'backing-time', laneBeats)
  },
  /** @param {PointerEvent|KeyboardEvent} event @param {number} beat @param {number} laneBeats */
  resizeBacking(event, beat, laneBeats) {
    if (!isBacking || liveNoteInput()) return
    const index = notes.value.reduce((longest, note, i) =>
      note.beat === beat && (longest < 0 || note.length > notes.value[longest].length) ? i : longest, -1)
    if (index < 0) return
    if (event instanceof PointerEvent) {
      startDrag(event, index, 'length', laneBeats)
      return
    }
    event.preventDefault()
    const length = notes.value[index].length
    const end = beat + length + (event.key === 'ArrowLeft' ? -.125 : .125)
    if (length === boundaryLength(index, end, null)) return
    remember()
    stepCursor.value = null
    selectNote(index)
    moveBoundary(index, end, null, beat + length)
  },
  /** @param {number[]} beats */
  splitBackingAt(beats) {
    if (!isBacking || !beats.length) return
    const cuts = [...new Set(beats)].sort((a,b) => a-b)
    const changed = notes.value.some(note => !note.tuplet && cuts.some(beat => beat > note.beat && beat < note.beat + note.length))
    if (!changed) return
    remember()
    notes.value = notes.value.flatMap(note => {
      if (note.tuplet) return [note]
      const end = note.beat + note.length
      const points = [note.beat, ...cuts.filter(beat => beat > note.beat && beat < end), end]
      if (points.length === 2) return [note]
      return points.slice(0,-1).map((beat, index) => {
        const {notationSplit, ...rest} = note
        return {...rest, beat, length:points[index + 1] - beat}
      })
    })
    selectNote(-1)
    return {historyLength:history.value.length, notes:JSON.stringify(notes.value)}
  },
  /** @param {number} start @param {number} end */
  exportPage(start, end) {
    return {length:end - start, notes:notesInBeatRange(notes.value, start, end).map(note => ({...note, beat:note.beat - start}))}
  },
  /** @param {number} start @param {number} end @param {{length:number,notes:ArrangeNote[]}} page */
  pastePage(start, end, page) {
    const targetEnd = Math.min(end, start + page.length)
    const pasted = page.notes.flatMap(note => {
      const beat = start + note.beat
      return beat < targetEnd ? [{...note, beat, length:Math.min(note.length, targetEnd - beat)}] : []
    })
    remember()
    if (backingPageInheritance.value && start > 0 && !backingPageInheritance.value.detached.includes(start / 4)) {
      backingPageInheritance.value.detached.push(start / 4)
    }
    notes.value = replaceBeatRange(notes.value, start, targetEnd, pasted)
    selectNote(-1)
    syncTechniquePages()
    return {historyLength:history.value.length, notes:JSON.stringify(notes.value)}
  },
  /** @param {{historyLength:number,notes:string}} token */
  canUndoPage(token) {
    return history.value.length === token.historyLength && JSON.stringify(notes.value) === token.notes
  },
  /** @param {{historyLength:number,notes:string}} token */
  undoPageIfUnchanged(token) {
    if (history.value.length !== token.historyLength || JSON.stringify(notes.value) !== token.notes) return false
    undo()
    return true
  },
  getBackingPageInheritance() {
    return backingPageInheritance.value ? {detached:[...backingPageInheritance.value.detached]} : undefined
  },
  /** @param {{detached:number[]}|undefined} inheritance */
  setBackingPageInheritance(inheritance) {
    backingPageInheritance.value = inheritance ? {detached:[...inheritance.detached]} : undefined
    syncTechniquePages()
  },
  getBassTechniques() { return {...pageTechniques.value} },
  /** @param {Record<number,string>} techniques */
  setBassTechniques(techniques) { pageTechniques.value = techniques; syncTechniquePages() },
  getBassAccent() { return bassAccent.value },
  initializeBacking() {
    if (!isBacking || notes.value.length) return
    notes.value = makeBassTechnique('support_hold', 0, totalBeats())
    syncTechniquePages()
  },
  /** @param {'front'|'back'} value */
  setBassAccent(value) { bassAccent.value = value },
  initializeBass() {
    if (isBass && options.rootForBeat && !notes.value.length) {
      notes.value = makeBassTechnique('straight8', 0, Math.min(16, totalBeats()))
      pageTechniques.value = Object.fromEntries(Array.from({length:Math.ceil(totalBars() / 4)}, (_, page) => [page, page === 0 ? 'straight8' : 'previous']))
      syncTechniquePages()
    }
  },
  /** @param {number} bar @param {number} beat @param {number} time @param {number} secondsPerBeat @param {number} meter @param {AudioContext} context */
  schedulePlaybackBar(bar, beat, time, secondsPerBeat, meter, context) {
    playbackContext = context
    scheduledBars.push({bar, beat, time, secondsPerBeat, meter})
    if (!playbackFrame) playbackFrame = requestAnimationFrame(updatePlaybackPosition)
  },
  stopPlaybackPosition,
  /** @param {import('./studio-style.js').StudioNote[]} saved */
  setNotes(saved) {
    clearDrag()
    pendingRhythmTie.value = null
    stop()
    notes.value = saved.map(note => ({beat:note.beat, length:note.duration, midi:note.midi,
      ...(options.rhythmPalette && note.tuplet ? {tuplet:note.tuplet, ...(note.tupletRest !== undefined ? {tupletRest:note.tupletRest} : {}), ...(note.tupletPitches ? {tupletPitches:[...note.tupletPitches]} : {})} : {}), ...(isBass && note.role === 'R' ? {role:note.role} : {}), ...(isBacking && note.backingTechnique ? {backingTechnique:note.backingTechnique} : {}), ...(options.rhythmPalette && note.unpitched ? {unpitched:true} : {}), ...(options.rhythmPalette && note.notationSplit !== undefined ? {notationSplit:note.notationSplit} : {})}))
    swingStep.value = 0
    history.value = []
    backingPageInheritance.value = undefined
    pageTechniques.value = isBacking && !saved.length
      ? Object.fromEntries(Array.from({length:Math.max(0, Math.ceil(totalBars() / 4) - 1)}, (_, index) => [index + 1, 'previous']))
      : {}
    syncTechniquePages()
    redoHistory.length = 0
    selectNote(-1)
    stepCursor.value = 0
    playbackStart.value = 0
    scorePage.value = 0
    drumBar.value = 0
    selectedDrumBoundary.value = null
  },
  async readyForMidi() { await preview.ready() },
  /** @param {number} midi @param {number} [receivedAt] */
  midiAttack(midi, receivedAt) {
    if (midi < minMidi || midi > maxMidi) return
    setPitchHeld(midi, true)
    choosePitch(midi, receivedAt, false, true)
  },
  /** @param {number} midi @param {number} [receivedAt] */
  midiRelease(midi, receivedAt) { finishLiveNote(midi, receivedAt); setPitchHeld(midi, false) },
  /** @param {readonly number[]} pitches */
  recordStep(pitches) {
    if (liveNoteInput()) return false
    if (isDrums && inputEnabled.value && stepCursor.value === null && selected.value >= 0) {
      stepCursor.value = notes.value[selected.value].beat
    }
    if (inputEnabled.value && stepCursor.value !== null && pitches.length &&
        pitches.every(midi => Number.isInteger(midi) && midi >= minMidi && midi <= maxMidi)) {
      const selectedNote = notes.value[selected.value]
      const beat = selectedNote?.beat ?? stepCursor.value
      const tuplet = isBacking ? notes.value.find(note => note.beat === beat && note.tuplet) : undefined
      if (tuplet) {
        insertRhythm(beat, [tuplet.length], tuplet.length, {...tuplet, midi:pitches[0], unpitched:false}, tuplet.tuplet, tuplet.tupletRest, [...new Set(pitches)])
        return true
      }
      return writeStep(pitches)
    }
    return false
  },
  /** @param {number|((beat:number)=>number)} transpose */
  transposeMelody(transpose) {
    const shifts = notes.value.map(note=>typeof transpose === 'number' ? transpose : transpose(note.beat))
    if (!shifts.some(Boolean)) return true
    const inRange = (/** @type {number} */ midi) => midi >= minMidi && midi <= maxMidi
    if (notes.value.some((note,index) => {
      const delta = shifts[index]
      return delta !== 0 && ((!note.unpitched && !inRange(note.midi + delta))
        || note.tupletPitches?.some(pitch => pitch !== null && !inRange(pitch + delta)))
    })) return false
    notes.value = notes.value.map((note,index) => {
      const delta = shifts[index]
      if (!delta) return note
      return {
        ...note,
        midi:note.unpitched ? note.midi : note.midi + delta,
        ...(note.tupletPitches ? {tupletPitches:note.tupletPitches.map(pitch=>pitch === null ? null : pitch+delta)} : {}),
      }
    })
    history.value = []
    redoHistory.length = 0
    return true
  },
  getPlaybackNotes() {
    const result = (isBass ? notes.value.flatMap(soundingEvents) : notes.value).map(note => {
      const fraction = ((note.beat % 1) + 1) % 1
      const onBeat = Math.abs(fraction) < 1e-7 || Math.abs(fraction - 1) < 1e-7
      const offBeat = Math.abs(fraction - .5) < 1e-7
      const velocity = !isBass || !onBeat && !offBeat ? .8 : (bassAccent.value === 'front' ? onBeat : offBeat) ? .95 : .65
      return {beat:note.beat, duration:note.length, midi:soundingMidi(note), velocity}
    })
    return isAccompaniment ? result.sort((a,b) => a.beat - b.beat) : result
  },
  /** @param {number|undefined} index @param {{beat:number,length:number,midi:number}|null} edit */
  editPianoRollNote(index, edit) {
    const note = index === undefined ? undefined : notes.value[index]
    if (!edit && !note) return
    if (edit && (edit.midi < minMidi || edit.midi > maxMidi || edit.beat < -4 ||
      edit.length <= 0 || edit.beat + edit.length > totalBeats())) return
    if (index !== undefined) selectNote(index)
    remember()
    if (!edit && index !== undefined) notes.value.splice(index, 1)
    else if (edit && note) {
      if (note.midi !== edit.midi) setFixedPitch(note, edit.midi)
      note.beat = edit.beat
      note.length = edit.length
    } else if (edit) notes.value.push(edit)
    notes.value.sort((a, b) => a.beat - b.beat)
    selectNote(-1)
  },
  clearPage,
  canClearPage,
  undoPianoRollEdit(redoEdit = false) {
    if (redoEdit) redo()
    else undo()
  },
  /** @param {number} index @param {'z'|'x'} key */
  editSelectedRollNote(index, key) {
    if (!notes.value[index]) return
    selectNote(index)
    stepCursor.value = null
    if (key === 'z') useDuration(notes.value[index].length, true)
    else extendSelectedOrPrevious()
  },
  selectedNoteIndex() { return selected.value },
  /** @param {number} index */
  previousNotePitch(index) {
    const note = notes.value[index]
    const previous = note && previousPitchedNote(note.beat)
    return previous ? soundingMidi(previous) : undefined
  },
  pitchRange() { return {min:minMidi, max:maxMidi} },
  playbackPosition() { return position.value },
  getNotes(expandTuplets = false) {
    const result = (expandTuplets ? notes.value.flatMap(soundingEvents) : notes.value).map(note => ({beat:note.beat, duration:note.length, midi:soundingMidi(note), velocity:.8, ...(note.role ? {role:note.role} : {}), ...(note.backingTechnique ? {backingTechnique:note.backingTechnique} : {}), ...(note.unpitched ? {unpitched:true} : {}), ...(!expandTuplets && note.notationSplit !== undefined && note.notationSplit < note.length ? {notationSplit:note.notationSplit} : {}), ...(note.tuplet ? {tuplet:note.tuplet, ...(note.tupletRest !== undefined ? {tupletRest:note.tupletRest} : {}), ...(!expandTuplets && note.tupletPitches ? {tupletPitches:[...note.tupletPitches]} : {})} : {})}))
    return isAccompaniment ? result.sort((a,b) => a.beat - b.beat) : result
  },
  destroy() {clearDrag();stopBackingPageWatch?.();stopSharedBackingWatch?.();stopSharedPageWatch?.();stopTechniquePageWatch?.();stopPlaybackPosition();stop();app.unmount();document.removeEventListener('keydown', handleKey, true);window.removeEventListener('pagehide',stop)}}
}
