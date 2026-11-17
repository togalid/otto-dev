import { drumPads, padIcon } from './drum-tutorial.js'
import { ottoLiveBpm, ottoLiveDrums } from './otto-live.js'
import { liveTickAt, ottoPart as originalOtto, userPart as originalUser } from './otto-live-parts.js'
import { ottoPart as sadOtto, userPart as sadUser } from './sad-idol-parts.js'
import { ottoPart as cradleOtto, userPart as cradleUser } from './cradle-parts.js'
import { liveScorePages, liveScorePageAt } from './live-score-pages.js'
import { nearestLiveNote } from './live-note-judgment.js'
import { createApp, h, ref } from './vendor/vue.runtime.esm-browser.prod.js'
import { Instrument } from './audio.js'
import { capturePianoPointer, pianoKey, pianoKeyAtPointer, pianoNotes, pianoWhiteLabel } from './keyboard.js'
import { DrumSynth } from './rhythm.js'
import { octaveControl } from './part-steppers.js'
import { melodyTimbres } from './timbres.js'
import { scoreNavigation, scoreNote, scoreTrebleClefGlyph, scoreTrebleTop, scoreLedgerOffsets, scoreKeySignature, scoreKeyedNotes, scoreAccidental, scoreAccidentalGlyph, scoreRhythmGroups, scoreBeamLayout, tutorialStaffLines, tutorialSubdivisions, tutorialPitchSymbol } from './score-navigation.js'

export const liveSongs = {
  otto:{title:'Otto_Live', bpm:ottoLiveBpm, key:10, keyName:'B♭メジャー', fifths:-2, midiStartBar:8,
    url:'./otto-live.mp3', otto:originalOtto, user:originalUser, pickupBeats:0,
    description:'イントロでOttoの案内を聞いてから、鍵盤でフレーズを交代しよう。'},
  sad:{title:'Sad_Idol', bpm:132, key:7, keyName:'Gメジャー', fifths:1, midiStartBar:5,
    url:'./sad-idol.mp3', otto:sadOtto, user:sadUser, pickupBeats:0,
    description:'Ottoが弾いたフレーズに、鍵盤で応えよう。'},
  cradle:{title:'1億年のゆりかご', bpm:89, key:7, keyName:'Gメジャー', fifths:1, midiStartBar:1,
    url:'./cradle.mp3', otto:cradleOtto, user:cradleUser, pickupBeats:2,
    description:'アウフタクトから始まる曲。Ottoのフレーズを聴いて、次の出番に合わせよう。'},
}

/** @param {string} id @returns {id is keyof typeof liveSongs} */
export function isLiveSong(id) { return Object.hasOwn(liveSongs, id) }

const ticksPerBeat = 480
const beatsPerBar = 4
const barTicks = ticksPerBeat * beatsPerBar
const drumBars = Math.ceil((ottoLiveDrums.at(-1)?.[0] ?? 0) / barTicks)
const loopTicks = barTicks * drumBars
// ドッタッ ドドタッ: the second kick on beat three is the only offbeat.
const easyPattern = /** @type {const} */ ([[0,'kick'], [1,'snare'], [2,'kick'], [2.5,'kick'], [3,'snare']])
const lastChartTick = ottoLiveDrums.at(-1)?.[0] ?? 0
const easyDrums = Array.from({length:drumBars}, (_, bar) =>
  easyPattern.map(([beat,sound]) => /** @type {[number, 'kick'|'snare']} */ ([bar * barTicks + beat * ticksPerBeat, sound])))
  .flat().filter(([tick]) => tick <= lastChartTick)
const liveSounds = /** @type {const} */ (['kick','snare','hat','open'])
/** @typedef {[number, string]} ChartNote */
const chartStorageKey = 'otto-live-user-chart-v1'

/** @returns {ChartNote[]} */
function readCustomChart() {
  try {
    const saved = JSON.parse(localStorage.getItem(chartStorageKey) ?? '[]')
    if (Array.isArray(saved)) return saved.filter(note => Array.isArray(note) &&
      Number.isInteger(note[0]) && note[0] >= 0 && note[0] <= lastChartTick && liveSounds.includes(note[1]))
  } catch {}
  return []
}
const midiPadLabels = ['F♯', 'D', 'E', 'F♯', 'G♯', 'B', 'C', 'G♯']
/** @type {Partial<Record<number, 'kick'|'snare'|'hat'|'open'>>} */
const drumSoundByPitchClass = {11:'kick', 0:'kick', 2:'snare', 4:'snare', 6:'hat', 8:'open'}
const pitchNames = ['ド','ド♯','レ','レ♯','ミ','ファ','ファ♯','ソ','ソ♯','ラ','ラ♯','シ']
/** @param {number} midi */
const pitchName = midi => `${pitchNames[midi % 12]}${Math.floor(midi / 12) - 1}`

/** @param {HTMLElement} host @param {string} [trackUrl] */
export function mountSongSession(host, trackUrl) {
  let bpm = ottoLiveBpm
  let ottoPart = originalOtto, userPart = originalUser
  let songName = 'Otto_Live', songKey = 10, songFifths = -2
  let audioOffsetTicks = 0
  const audioTick = () => audio.currentTime * bpm / 60 * ticksPerBeat - audioOffsetTicks
  const songVersion = ref(0)
  const ottoDuration = (/** @type {number} */ ticks) => Math.max(ticksPerBeat * bpm / 60 * .05, ticks * .5)
  const audio = document.createElement('audio')
  const ottoDrawing = document.querySelector('#oto-buddy svg')?.outerHTML ?? ''
  if (trackUrl) audio.src = trackUrl
  audio.loop = false
  audio.preload = 'metadata'
  const metadataVersion = ref(0)
  const playing = ref(false)
  const midiStartBar = ref(8)
  const midiStartBeat = ref(1)
  const playbackBar = ref(1)
  const atSongTick = (/** @type {number} */ tick) => liveTickAt(tick, midiStartBar.value, midiStartBeat.value)
  const pages = () => liveScorePages(ottoPart,userPart,atSongTick(0),barTicks)
  const completed = ref(false)
  const counting = ref(0)
  const octave = ref(0)
  const error = ref('')
  const part = ref('melody')
  const position = ref(0)
  const hits = ref(new Set())
  const midiHeld = ref(new Set())
  const heldKey = ref(/** @type {number|null} */ (null))
  let pointer = -1
  let keyRevision = 0
  let soundingKey = /** @type {number|null} */ (null)
  let frame = 0
  let monitoredThrough = -1
  let shownUserBar = -1
  const auditionedNotes = new Set()
  let ottoTimer = 0
  let nextOtto = 0

  /** @param {number} midi */
  const instrumentPitch = midi => part.value === 'bass' ? midi + 12 : midi

  function releaseKey() {
    keyRevision++
    if (soundingKey !== null) voice.release(instrumentPitch(soundingKey))
    soundingKey = null
    heldKey.value = null
  }

  function updateScore() {
    const tick = part.value === 'melody' ? Math.max(0,audioTick()) : Math.min(loopTicks - 0.001, audio.currentTime * bpm / 60 * ticksPerBeat)
    if (tick < position.value) hits.value = new Set()
    if (editing.value && voice.context) {
      const now = voice.context.currentTime
      for (const [at, sound] of customDrums.value) {
        if (at <= monitoredThrough || at > tick) continue
        if (!auditionedNotes.delete(`${at}:${sound}`)) soundDrum(sound, now)
      }
    }
    monitoredThrough = tick
    position.value = tick
    const bar = Math.floor(tick / barTicks)
    if (bar !== shownUserBar) {
      shownUserBar = bar
      scorePage.value = liveScorePageAt(pages(),bar)
      const upcoming = [...ottoPart, ...userPart].filter(([at]) => atSongTick(at) >= bar * barTicks && atSongTick(at) < (bar + 1) * barTicks)
      if (upcoming.length) octave.value = Math.max(-1, Math.min(2, Math.floor((Math.min(...upcoming.map(note => note[2])) - 48) / 12)))
    }
    frame = requestAnimationFrame(updateScore)
  }

  function scheduleOtto() {
    if (!voice.context || audio.paused) return
    const now = voice.context.currentTime
    const through = audioTick() + 0.12 * bpm / 60 * ticksPerBeat
    while (nextOtto < ottoPart.length && atSongTick(ottoPart[nextOtto][0]) <= through) {
      const [tick, duration, midi, velocity] = ottoPart[nextOtto++]
      const delay = ((atSongTick(tick) + audioOffsetTicks) / ticksPerBeat * 60 / bpm) - audio.currentTime
      voice.playAt([midi], Math.max(now + 0.005, now + delay), ottoDuration(duration) / ticksPerBeat * 60 / bpm, velocity * 0.75)
    }
  }

  function resetScore() {
    cancelAnimationFrame(frame)
    position.value = 0
    scorePage.value = 0
    octave.value = 0
    shownUserBar = -1
    hits.value = new Set()
    auditionedNotes.clear()
  }
  const voice = new Instrument()
  const melodyTimbre = ref('lead-round')
  const melodyVolume = ref(1)
  voice.setTimbre(melodyTimbre.value)
  voice.setVolume(melodyVolume.value)
  const drums = new DrumSynth(voice)
  drums.setVolume(1)
  const difficulty = ref('easy')
  const editing = ref(false)
  const hoverTick = ref(/** @type {number | null} */ (null))
  const editTick = ref(0)
  const customDrums = ref(readCustomChart())
  const saveFailed = ref(false)
  const barsPerPage = ref(2)
  const chart = () => difficulty.value === 'custom' ? customDrums.value
    : difficulty.value === 'easy' ? easyDrums : ottoLiveDrums

  /** @param {number} tick @param {string} sound @param {boolean} [toggle] */
  function editNote(tick, sound, toggle = false) {
    if (!editing.value || tick < 0 || tick > lastChartTick || !liveSounds.some(item => item === sound)) return
    const existing = customDrums.value.some(([at, instrument]) => at === tick && instrument === sound)
    if (existing && !toggle) return
    customDrums.value = existing ? customDrums.value.filter(([at, instrument]) => at !== tick || instrument !== sound)
      : [...customDrums.value, /** @type {ChartNote} */ ([tick, sound])].sort((a,b) => a[0] - b[0])
    try {
      localStorage.setItem(chartStorageKey, JSON.stringify(customDrums.value))
      saveFailed.value = false
    } catch { saveFailed.value = true }
  }
  const litPads = ref(new Set())
  const padTimers = new Map()

  /** @param {number} index */
  function flashPad(index) {
    clearTimeout(padTimers.get(index))
    litPads.value.add(index)
    padTimers.set(index, setTimeout(() => {
      litPads.value.delete(index)
      padTimers.delete(index)
    }, 115))
  }

  /** @param {number} index */
  function strikePad(index) {
    flashPad(index)
    void playNote(drumPads[index].sound)
  }
  const drumVolume = ref(drums.volume)
  const trackVolume = ref(0.6)
  audio.volume = trackVolume.value
  const parts = [
    { id: 'melody', label: 'メロディ', icon: '♪' },
  ]
  const keys = pianoNotes.slice(0, 25).map(pianoKey)
  let whiteCount = 0
  const positions = keys.map(key => key.black ? whiteCount : whiteCount++)
  const scorePage = ref(0)
  let generation = 0

  function stop() {
    clearInterval(ottoTimer)
    if (editing.value && playing.value) editTick.value = Math.min(lastChartTick, position.value)
    generation++
    for (const timer of padTimers.values()) clearTimeout(timer)
    padTimers.clear()
    litPads.value.clear()
    releaseKey()
    pointer = -1
    counting.value = 0
    audio.pause()
    resetScore()
    if (audio.readyState > 0) audio.currentTime = 0
    voice.silence()
    midiHeld.value.clear()
  }

  async function togglePlayback() {
    if (!trackUrl) return
    if (!audio.paused || counting.value) { stop(); return }
    const request = ++generation
    error.value = ''
    if (completed.value) { audio.currentTime = 0; resetScore(); completed.value = false }
    const startTick = editing.value ? editTick.value : (playbackBar.value - 1) * barTicks
    counting.value = 1
    try {
      await voice.ready()
      if (request !== generation || !voice.context) return
      monitoredThrough = startTick - 1e-6
      audio.currentTime = (startTick === 0 ? 0 : startTick + audioOffsetTicks) * 60 / (bpm * ticksPerBeat)
      await audio.play()
      if (request === generation) counting.value = 0
    } catch {
      if (request === generation) {
        counting.value = 0
        error.value = '曲を再生できませんでした。もう一度お試しください。'
      }
    }
  }

  audio.addEventListener('playing', () => {
    playing.value = true
    nextOtto = ottoPart.findIndex(note => atSongTick(note[0]) >= audioTick() - 1)
    if (nextOtto < 0) nextOtto = ottoPart.length
    clearInterval(ottoTimer)
    scheduleOtto()
    ottoTimer = window.setInterval(scheduleOtto, 25)
    cancelAnimationFrame(frame)
    updateScore()
  })
  audio.addEventListener('pause', () => {
    clearInterval(ottoTimer)
    playing.value = false
    cancelAnimationFrame(frame)
  })
  audio.addEventListener('ended', () => { clearInterval(ottoTimer); playing.value = false; cancelAnimationFrame(frame); completed.value = true })
  audio.addEventListener('error', () => {
    playing.value = false
    error.value = '曲を読み込めませんでした。'
  })
  audio.addEventListener('loadedmetadata', () => { metadataVersion.value++ })

  /** @param {string} sound @param {number} time */
  function soundDrum(sound, time) {
    drums.hitAt(sound === 'open' ? 'hat' : sound, time, undefined, sound === 'open' ? .3 : undefined)
  }

  /** @param {number|string} note @param {(() => boolean)|undefined} stillHeld */
  async function playNote(note, stillHeld = undefined, glide = false, auditionOnly = false) {
    const request = generation
    const selected = part.value
    if (!auditionOnly && selected === 'melody' && playing.value && typeof note === 'number') {
      const beat = audioTick() / ticksPerBeat
      const closest = nearestLiveNote(userPart,note,beat*ticksPerBeat,hits.value,0.3*ticksPerBeat,atSongTick)
      if (closest >= 0) hits.value.add(closest)
    }
    if (!auditionOnly && selected === 'drums' && playing.value && typeof note === 'string') {
      const tick = audio.currentTime * bpm / 60 * ticksPerBeat
      if (editing.value) {
        const stepTicks = ticksPerBeat / 4
        const at = Math.round(tick / stepTicks) * stepTicks
        if (at > monitoredThrough) auditionedNotes.add(`${at}:${note}`)
        editNote(at, note)
      } else {
        let closest = -1
        let distance = (difficulty.value === 'normal' ? .12 : .3) * bpm / 60 * ticksPerBeat
        chart().forEach(([start, sound], index) => {
          const delta = Math.abs(start - tick)
          if (sound === note && !hits.value.has(index) && delta <= distance) {
            closest = index
            distance = delta
          }
        })
        if (closest >= 0) hits.value.add(closest)
      }
    }
    try {
      await voice.ready()
      if (request !== generation || selected !== part.value || !voice.context) return
      const time = voice.context.currentTime + 0.01
      if (typeof note === 'string') {
        soundDrum(note, time)
      } else {
        const pitch = instrumentPitch(note)
        if (stillHeld) {
          if (stillHeld()) voice.attack(pitch, glide)
        } else voice.playAt([pitch], time, 0.35)
      }
    } catch {
      if (request === generation) error.value = '楽器の音を準備できませんでした。'
    }
  }

  /** @param {number} midi */
  function holdKey(midi, glide = false) {
    const previous = heldKey.value
    if (previous === midi) return
    const revision = ++keyRevision
    heldKey.value = midi
    void playNote(midi, () => {
      if (revision !== keyRevision) return false
      if (soundingKey !== null) voice.release(instrumentPitch(soundingKey))
      soundingKey = midi
      return true
    }, glide)
  }

  /** @param {PointerEvent} event */
  function liftPointer(event) {
    if (pointer !== event.pointerId) return
    pointer = -1
    releaseKey()
  }

  /** @param {number} delta */
  function shiftOctave(delta) {
    releaseKey()
    pointer = -1
    octave.value += delta
  }

  /** @param {string} id */
  function selectPart(id) {
    if (!parts.some(item => item.id === id)) return
    releaseKey()
    pointer = -1
    voice.silence()
    midiHeld.value.clear()
    part.value = id
  }

  /** @param {KeyboardEvent} event */
  function handleDrumKey(event) {
    if (host.hidden || part.value !== 'drums' || event.repeat || event.isComposing ||
        event.ctrlKey || event.metaKey || event.altKey ||
        (event.target instanceof Element && event.target.closest('input,select,textarea,[contenteditable]'))) return false
    const index = drumPads.findIndex(pad => pad.key === event.key.toLowerCase())
    if (index < 0) return false
    strikePad(index)
    return true
  }
  /** @param {number} tick */
  function chooseEditStart(tick) {
    if (tick > lastChartTick) return
    if (!audio.paused || playing.value || counting.value) stop()
    editTick.value = tick
  }

  createApp({ render: () => {
    void songVersion.value
    if (part.value === 'melody') {
      const bar = Math.floor(position.value / barTicks)
      const scorePages = pages()
      const pageStart = scorePages[scorePage.value] ?? scorePages[0]
      const knownDuration = metadataVersion.value > 0 && Number.isFinite(audio.duration) && audio.duration > 0
      const songTicks = knownDuration ? Math.max(0,audio.duration * bpm / 60 * ticksPerBeat - audioOffsetTicks) : Infinity
      const liveBars = knownDuration ? Math.ceil(songTicks / barTicks) : null
      const turn = playing.value && audioTick()<0 ? '曲を聴こう' : userPart.some(([tick])=>atSongTick(tick)>=bar*barTicks&&atSongTick(tick)<(bar+1)*barTicks) ? 'あなたの番' : ottoPart.some(([tick])=>atSongTick(tick)>=bar*barTicks&&atSongTick(tick)<(bar+1)*barTicks) ? 'Ottoの番' : '曲を聴こう'
      const intro = songName !== 'Otto_Live' ? '' : bar < 2 ? 'ライブモードへようこそ。ここではぼくが弾く、あなたが弾く、を繰り返していくよ。'
        : bar < 4 ? '僕が弾いたらピンクで音符が塗られて、あなたがタイミングよく弾けたら黄色く塗られるよ。'
        : bar < 7 ? 'このセッション、楽しみ！さあ、じゃあぼくから弾くね！' : ''
      const displayPitch = (/** @type {number} */ midi) => midi < 60 ? midi + 12 : midi
      const ottoKeys = playing.value && audioTick() >= 0 ? ottoPart.filter(([tick,duration]) => position.value >= atSongTick(tick) && position.value < atSongTick(tick) + ottoDuration(duration)).map(([, , midi]) => midi) : []
      const pressedPitches = [...new Set([...(heldKey.value === null ? [] : [heldKey.value]), ...midiHeld.value])]
      return [
        h('div', {class:'song-session-transport'}, [h('strong',`♪ ${songName}`), h('button',{type:'button',class:'tutorial-start',onClick:togglePlayback},playing.value || counting.value ? '■ 停止':'▶ 再生')]),
        h('label',{class:'live-midi-start'},['再生開始小節',h('input',{type:'number',min:1,max:liveBars ?? 100,step:1,value:playbackBar.value,disabled:playing.value||counting.value>0,
          onChange:(/** @type {Event} */ event)=>{const input=/** @type {HTMLInputElement} */(event.currentTarget);const value=Number(input.value);if(Number.isInteger(value)&&value>=1&&value<=Math.min(100,liveBars ?? 100)){playbackBar.value=value;completed.value=false;resetScore();position.value=(value-1)*barTicks;scorePage.value=liveScorePageAt(scorePages,value-1)}else input.value=String(playbackBar.value)}})]),
        counting.value ? h('p',{role:'status',class:'song-session-count'},'再生を準備中…') : null,
        h('div',{class:'live-volume-controls'},[
          h('label',['MP3音量',h('input',{type:'range',min:0,max:100,value:Math.round(trackVolume.value*100),onInput:(/** @type {Event} */ event)=>{trackVolume.value=(/** @type {HTMLInputElement} */ (event.currentTarget)).valueAsNumber/100;audio.volume=trackVolume.value}}),h('output',`${Math.round(trackVolume.value*100)}%`)]),
          h('label',['演奏音量',h('input',{type:'range',min:0,max:100,value:Math.round(melodyVolume.value*100),onInput:(/** @type {Event} */ event)=>{
            melodyVolume.value=(/** @type {HTMLInputElement} */ (event.currentTarget)).valueAsNumber/100; voice.setVolume(melodyVolume.value)
          }}),h('output',`${Math.round(melodyVolume.value*100)}%`)]),
        ]),
        h('div',{class:'live-melody-controls'},[
          h('div',{class:'part-choice-field'},[h('span','演奏の音色'),h('div',{class:'part-choice-picker'},[
            h('select',{'aria-label':'演奏の音色',value:melodyTimbre.value,onChange:(/** @type {Event} */ event)=>{
              const value=(/** @type {HTMLSelectElement} */ (event.currentTarget)).value
              if (melodyTimbres.some(item=>item.id===value)) { releaseKey(); melodyTimbre.value=value; voice.setTimbre(value) }
            }},melodyTimbres.map(item=>h('option',{value:item.id},item.label))),
          ])]),
        ]),
        h('div',{class:'live-companion',style:{'--otto-beat-duration':`${60/bpm}s`}},[
          h('div',{class:'talk-face','aria-hidden':'true','data-speaking':String(playing.value && turn === 'Ottoの番'),'data-listening':String(playing.value && turn === 'あなたの番'),'data-message':String(!(playing.value && (turn === 'Ottoの番' || turn === 'あなたの番')))},[
            h('span',{class:'talk-avatar','data-look':'headphones',innerHTML:ottoDrawing}),
            h('span',{class:'otto-floating-notes'},['♪','♫','♪'].map((note,index)=>h('span',{class:'otto-floating-note',style:{'--note-index':index}},note))),
          ]),
          h('p',{role:'status'}, completed.value ? '最後まで演奏できたね！' : intro || (turn === 'あなたの番' ? 'あなたの番。曲に合わせて弾いてみよう！' : turn === 'Ottoの番' ? 'Ottoの番。フレーズを聴いてみよう！' : '曲を聴こう。'))]),
        scoreNavigation({attrs:{class:'tutorial-navigation-advanced live-score-navigation','aria-label':'メロディ譜面'},header:[
          h('div',{class:'tutorial-caption tutorial-navigation-header'},[
            h('strong',{class:'live-turn-label'},turn),
            h('span',`${bar+1} / ${liveBars ?? '…'} 小節 · ${bpm} BPM`),
            h('div',{class:'tutorial-score-pagination',role:'group','aria-label':'楽譜のページ'},[
              h('div',{class:'style-stepper part-choice-steps'},[
                h('button',{type:'button','aria-label':'前の4小節',disabled:playing.value||counting.value>0||scorePage.value===0,onClick:()=>{scorePage.value--}},'←'),
                h('button',{type:'button','aria-label':'次の4小節',disabled:playing.value||counting.value>0||scorePage.value+1>=scorePages.length||(liveBars !== null && scorePages[scorePage.value+1]>=liveBars),onClick:()=>{scorePage.value++}},'→'),
              ])]),
          ]),
        ],laneContainer:{class:'tutorial-lanes tutorial-lanes-double tutorial-lanes-advanced'},lanes:[pageStart,pageStart+2],lane:laneBar=>{
          const laneStart = laneBar * barTicks
          const laneEnd = laneStart + 2 * barTicks
          const notes = [
            ...ottoPart.map(([tick,duration,midi],index)=>({tick:atSongTick(tick),duration,midi,index,owner:'otto'})),
            ...userPart.map(([tick,duration,midi],index)=>({tick:atSongTick(tick),duration,midi,index,owner:'user'})),
          ].filter(note=>note.tick>=laneStart&&note.tick<laneEnd&&note.tick<songTicks).sort((a,b)=>a.tick-b.tick)
          const keyed = scoreKeyedNotes(notes.map(note=>({beat:note.tick / ticksPerBeat,midi:displayPitch(note.midi)})),()=>songKey)
          const beamNotes = notes.map((note,index)=>{
            const beat = (note.tick-laneStart)/ticksPerBeat
            const next = notes[index+1]
            const gap = next && next.owner===note.owner ? (next.tick-note.tick)/ticksPerBeat : Infinity
            const raw = note.duration/ticksPerBeat
            const length = Math.abs(gap-raw)<.3 ? gap : raw
            return {beat,length:Math.max(.125,Math.round(length*4)/4),midi:keyed[index].staffMidi}
          })
          const groups = scoreRhythmGroups(beamNotes)
          const owner = notes.some(note=>note.owner==='user') ? 'user' : notes.some(note=>note.owner==='otto') ? 'otto' : 'rest'
          const ownerLabel = owner==='user' ? 'あなたが弾く' : owner==='otto' ? 'Ottoが弾く' : '曲を聴く'
          return {attrs:{class:['tutorial-pitch-lane tutorial-clef-lane live-staff-lane',owner],style:{'--live-sign-width':`${Math.abs(songFifths)*12}px`},'aria-label':`${laneBar+1}〜${laneBar+2}小節 ${ownerLabel}`},before:[
            h('div',{class:'live-lane-owner','aria-hidden':'true'},[h('strong',ownerLabel),h('small',`${laneBar+1}〜${laneBar+2}小節`)]),
            tutorialStaffLines(),
            h('svg',{class:'tutorial-treble-clef',viewBox:'0 0 28 84',style:{top:scoreTrebleTop(67)},'aria-hidden':'true'},[scoreTrebleClefGlyph()]),
            ...scoreKeySignature(songFifths).map(({midi,sign},index)=>h('span',{class:'live-key-sign','aria-hidden':'true',style:{left:`${(index-Math.abs(songFifths))*12-4}px`,top:scoreTrebleTop(midi)}},[scoreAccidentalGlyph(sign)])),
            ...Array.from({length:8},(_,beat)=>h('span',{class:'tutorial-beat-grid',style:{left:`${beat*12.5}%`,width:'12.5%'}},beat===4?String(laneBar+2):'')),
            ...tutorialSubdivisions(8),
            h('span',{class:'tutorial-measure-divider'}),
            ...groups.map(group=>{
              const first=group[0], last=group[group.length-1]
              const layout=scoreBeamLayout(group.map(index=>({midi:keyed[index].staffMidi})))
              const top=scoreTrebleTop(keyed[group[layout.referenceIndex]].staffMidi)
              const stem=layout.down?.9:6.6
              return h('span',{class:'tutorial-slide-beam arrange-note-beam','aria-hidden':'true',style:{
                left:`calc(${beamNotes[first].beat*12.5}% + 8px + ${stem}px * var(--tutorial-staff-scale))`,
                width:`${(beamNotes[last].beat-beamNotes[first].beat)*12.5}%`,
                '--beam-start':top,'--beam-end':top,'--beam-start-offset':layout.down?'var(--tutorial-stem-rise)':'calc(-1 * var(--tutorial-stem-rise))','--beam-end-offset':layout.down?'var(--tutorial-stem-rise)':'calc(-1 * var(--tutorial-stem-rise))',
              }})
            }),
          ],notes,note:(n,index)=>{
            const shown = keyed[index].staffMidi
            const duration = n.duration / ticksPerBeat
            const group=groups.find(item=>item.includes(index))
            const layout=group?scoreBeamLayout(group.map(i=>({midi:keyed[i].staffMidi}))):undefined
            return scoreNote('span',{class:['tutorial-pitch-note','live-score-note',n.owner,{'tutorial-accidental-note':!!keyed[index].sign,'live-score-hit':n.owner==='user'&&hits.value.has(n.index),'live-otto-played':n.owner==='otto' && (playing.value || completed.value) && position.value >= n.tick+ottoDuration(n.duration)}],title:`${n.owner==='otto'?'Otto':'あなた'} ${pitchName(n.midi)}`},[
              scoreAccidental(keyed[index].sign),
              tutorialPitchSymbol({midi:shown,duration:beamNotes[index].length,beam:!!group,stemDown:layout?.down,stemLength:layout && group ? layout.stemLengths[group.indexOf(index)] : undefined,ledgerOffsets:scoreLedgerOffsets(shown)}),
              n.tick % barTicks === 0 ? h('span',{class:'tutorial-note-label'},pitchNames[n.midi % 12]) : null,
            ],{beat:(n.tick-laneStart)/ticksPerBeat,duration:Math.max(.25,duration),laneBeats:8,top:scoreTrebleTop(shown)})
          },after:[
            ...(playing.value&&bar>=laneBar&&bar<laneBar+2?[h('span',{class:'tutorial-playhead',style:{left:`${(position.value-laneStart)/ (2*barTicks)*100}%`}})]:[]),
            ...pressedPitches.map(midi=>{
              const shown=scoreKeyedNotes([{beat:0,midi:displayPitch(midi)}],()=>songKey)[0]
              const left=playing.value && position.value>=laneStart && position.value<laneEnd ? (position.value-laneStart)/(2*barTicks)*100 : 0
              return h('span',{class:'live-pressed-pitch','aria-hidden':'true',style:{left:`${left}%`,top:scoreTrebleTop(shown.staffMidi)},title:pitchName(midi)},[
                scoreAccidental(shown.sign),
                tutorialPitchSymbol({midi:shown.staffMidi,duration:4,ledgerOffsets:scoreLedgerOffsets(shown.staffMidi)}),
              ])
            }),
          ]}
        }}),
        h('div',{class:'song-session-keyboard-dock'},[
          octaveControl(octave.value,shiftOctave),
          h('div',{class:'tutorial-keyboard song-session-keys',role:'group','aria-label':`C${3+octave.value}からC${5+octave.value}の鍵盤`,style:{gridTemplateColumns:`repeat(${whiteCount}, minmax(0, 1fr))`}},
            keys.map((key,i)=>h('button',{type:'button',class:[key.black?'tutorial-black':'tutorial-white',{active:heldKey.value===key.midi+octave.value*12||midiHeld.value.has(key.midi+octave.value*12)||ottoKeys.includes(key.midi+octave.value*12)}],
              'aria-label':`${key.label.replace(/\d+$/,String(Math.floor((key.midi+octave.value*12)/12)-1))}を鳴らす`,
              style:key.black?{left:`${positions[i]*100/whiteCount}%`,width:'calc(56% / var(--tutorial-key-count))','--keyboard-surface':'#222'}:undefined,
              'data-midi':key.midi+octave.value*12,
              onPointerdown:(/** @type {PointerEvent} */ event)=>{if(pointer!==-1||!capturePianoPointer(event,/** @type {HTMLElement} */ (event.currentTarget)))return;pointer=event.pointerId;holdKey(key.midi+octave.value*12)},
              onPointermove:(/** @type {PointerEvent} */ event)=>{if(pointer!==event.pointerId)return;const board=(/** @type {HTMLElement} */ (event.currentTarget)).parentElement;const midi=board?pianoKeyAtPointer(event,board):undefined;if(midi!==undefined)holdKey(midi,true)},
              onPointerup:liftPointer,onPointercancel:liftPointer,onLostpointercapture:liftPointer,
              onKeydown:(event)=>{if(![' ','Enter'].includes(event.key)||event.repeat)return;event.preventDefault();holdKey(key.midi+octave.value*12)},
              onKeyup:(event)=>{if([' ','Enter'].includes(event.key)){event.preventDefault();releaseKey()}},
              onBlur:()=>{if(pointer===-1)releaseKey()},
            },key.black?'':pianoWhiteLabel(key.midi))))
        ]),
        error.value ? h('p',{role:'alert'},error.value):null,
      ]
    }
    const chartTick = editing.value && !playing.value ? editTick.value : position.value
    const bar = Math.floor(chartTick / barTicks)
    const chartSounds = new Set(chart().map(([,sound]) => sound))
    const pageStart = Math.floor(bar / barsPerPage.value) * barsPerPage.value
    const pageEnd = Math.min(pageStart + barsPerPage.value, drumBars)
    const pageTicks = (pageEnd - pageStart) * barTicks
    const stepTicks = ticksPerBeat / 4
    const pageProgress = Math.min(1, (chartTick - pageStart * barTicks + stepTicks / 2) / pageTicks)
    const visibleNotes = chart().flatMap(([tick, sound], index) => {
      const offset = tick - pageStart * barTicks
      return offset >= 0 && offset < pageTicks ? [{index, sound, left: (offset + stepTicks / 2) / pageTicks * 100}] : []
    })
    return [
    h('div', { class: 'song-session-transport' }, [
      h('strong', '♪ Otto_Live'),
      h('button', { type: 'button', class: 'tutorial-start', onClick: togglePlayback },
        playing.value || counting.value ? '■ 停止' : '▶ 再生'),
    ]),
    counting.value ? h('p', { role: 'status', class: 'song-session-count' }, '再生を準備中…') : null,
    h('div', { class: 'song-session-parts', role: 'group', 'aria-label': '演奏パート' }, parts.map(item =>
      h('button', {
        type: 'button', 'aria-pressed': part.value === item.id,
        onClick: () => selectPart(item.id),
      }, [h('span', { 'aria-hidden': 'true' }, item.icon), item.label]),
    )),
    h('div', {class:'live-volume-controls', role:'group', 'aria-label':'音量'}, [
      h('label', ['ドラム音量', h('input', {type:'range', min:0, max:100, value:Math.round(drumVolume.value * 100),
        onInput:(/** @type {Event} */ event)=>{
          drumVolume.value = (/** @type {HTMLInputElement} */ (event.currentTarget)).valueAsNumber / 100
          drums.setVolume(drumVolume.value)
        }}), h('output', `${Math.round(drumVolume.value * 100)}%`)]),
      h('label', ['MP3音量', h('input', {type:'range', min:0, max:100, value:Math.round(trackVolume.value * 100),
        onInput:(/** @type {Event} */ event)=>{
          trackVolume.value = (/** @type {HTMLInputElement} */ (event.currentTarget)).valueAsNumber / 100
          audio.volume = trackVolume.value
        }}), h('output', `${Math.round(trackVolume.value * 100)}%`)]),
    ]),
    h('label', {class:'live-difficulty'}, ['難易度', h('select', {
      value:difficulty.value, disabled:editing.value || playing.value || counting.value > 0,
      onChange:(/** @type {Event} */ event)=>{
        stop()
        completed.value = false
        difficulty.value = (/** @type {HTMLSelectElement} */ (event.currentTarget)).value
      },
    }, [h('option', {value:'easy'}, 'かんたん'), h('option', {value:'normal'}, 'ふつう'), h('option', {value:'custom'}, '自作譜面')])]),
    h('div', {class:'live-chart-tools'}, [
      h('button', {type:'button', 'aria-pressed':editing.value, disabled:counting.value > 0,
        onClick:()=>{
          editing.value = !editing.value
          hits.value = new Set()
          difficulty.value = 'custom'
          editTick.value = Math.min(lastChartTick, position.value)
        }}, editing.value ? '編集を終了' : '譜面編集'),
      editing.value && !playing.value ? h('button', {type:'button', disabled:pageStart === 0,
        onClick:()=>{editTick.value = (pageStart - barsPerPage.value) * barTicks}}, '前のページ') : null,
      editing.value && !playing.value ? h('button', {type:'button', disabled:pageEnd === drumBars,
        onClick:()=>{editTick.value = pageEnd * barTicks}}, '次のページ') : null,
      editing.value ? h('small', '再生中に叩くと録音。マスを押すと追加・削除。') : null,
      saveFailed.value ? h('small', {role:'alert'}, 'このブラウザーに譜面を保存できませんでした。') : null,
    ]),
    h('div', {class:'segmented-control live-page-size', role:'group', 'aria-label':'1ページに表示する小節数'},
      [2,4].map(size => h('button', {type:'button', 'aria-pressed':barsPerPage.value === size,
        onClick:()=>{barsPerPage.value = size}}, `${size}小節`))),
    h('section', {class:'drum-lesson-guide', 'aria-label':'ドラム譜面'}, [
      h('p', {class:'song-session-score-status'}, `${bar + 1} / ${drumBars} 小節 · ${bpm} BPM · HIT ${hits.value.size} / ${chart().length}${completed.value ? ' · 演奏終了' : ''}`),
      h('div', {class:'live-drum-chart', onPointerleave:()=>{hoverTick.value = null}, style:{'--live-bars':String(pageEnd - pageStart), '--live-steps':String((pageEnd - pageStart) * beatsPerBar * 4)}}, [
        h('div', {class:'live-drum-row'}, [h('small', '小節'), h('div', {class:'live-measure-labels'},
          Array.from({length:pageEnd - pageStart}, (_, index) => {
            const measure = pageStart + index
            return editing.value ? h('button', {type:'button', 'aria-label':`${measure + 1}小節目から再生`,
              onClick:()=>chooseEditStart(measure * barTicks)}, String(measure + 1)) : h('span', String(measure + 1))
          }))]),
        editing.value ? h('div', {class:'live-drum-row'}, [
          h('small', '再生位置'),
          h('div', {class:'live-seek-grid'}, Array.from({length:(pageEnd - pageStart) * beatsPerBar * 4}, (_, step) => {
            const tick = pageStart * barTicks + step * ticksPerBeat / 4
            return h('button', {type:'button', disabled:tick > lastChartTick,
              class:['live-drum-beat', {'live-measure-start':step % (beatsPerBar * 4) === 0, 'live-quarter-start':step % 4 === 0, 'live-eighth-start':step % 4 === 2}],
              'aria-label':`${Math.floor(tick / barTicks) + 1}小節目 ${1 + (tick % barTicks) / ticksPerBeat}拍から再生`,
              onPointerenter:(/** @type {PointerEvent} */ event)=>{if (event.pointerType !== 'touch') hoverTick.value = tick},
              onClick:()=>chooseEditStart(tick)})
          })),
        ]) : null,
        .../** @type {const} */ ([['open','OHH'], ['hat','CHH'], ['snare','スネア'], ['kick','キック']]).map(([sound,label]) =>
          h('div', {class:['live-drum-row', {'live-drum-row-inactive':!chartSounds.has(sound)}], role:'group', 'aria-label':label}, [
            h('small', label),
            h('div', {class:'live-drum-lane', 'aria-hidden':editing.value ? undefined : 'true'}, [
              ...Array.from({length:(pageEnd - pageStart) * beatsPerBar * 4}, (_, step) => {
                const tick = pageStart * barTicks + step * ticksPerBeat / 4
                return h(editing.value ? 'button' : 'span', {
                ...(editing.value ? {type:'button', disabled:tick > lastChartTick,
                  'aria-label':`${label} ${Math.floor(tick / barTicks) + 1}小節目 ${1 + (tick % barTicks) / ticksPerBeat}拍`,
                  'aria-pressed':customDrums.value.some(([at, instrument]) => at === tick && instrument === sound),
                  onPointerenter:(/** @type {PointerEvent} */ event)=>{if (event.pointerType !== 'touch') hoverTick.value = tick},
                  onClick:()=>{
                    const adding = !customDrums.value.some(([at, instrument]) => at === tick && instrument === sound)
                    editNote(tick, sound, true)
                    if (adding) {
                      if (playing.value && tick > monitoredThrough && tick - monitoredThrough < ticksPerBeat / 4) {
                        auditionedNotes.add(`${tick}:${sound}`)
                      }
                      void playNote(sound, undefined, false, true)
                    }
                  }} : {}),
                class:['live-drum-beat', {
                  'live-measure-start':step % (beatsPerBar * 4) === 0,
                  'live-quarter-start':step % 4 === 0,
                  'live-eighth-start':step % 4 === 2,
                }],
              }) }),
              ...visibleNotes.filter(note => note.sound === sound).map(({index,left}) =>
                h('span', {key:index, class:'live-drum-note', 'data-hit':hits.value.has(index) ? '' : undefined, style:{left:`${left}%`}})),
            ]),
          ])),
        playing.value || editing.value ? h('div', {class:'live-drum-cursor-track', 'aria-hidden':'true'}, [
          h('span', {class:'drum-playhead', style:{left:`${pageProgress * 100}%`}}),
          editing.value && hoverTick.value !== null && hoverTick.value >= pageStart * barTicks && hoverTick.value < pageEnd * barTicks
            ? h('span', {class:'drum-playhead live-hover-playhead', style:{left:`${(hoverTick.value - pageStart * barTicks + stepTicks / 2) / pageTicks * 100}%`}}) : null,
        ]) : null,
      ]),
    ]),
    part.value === 'drums'
      ? h('div', {class:'drum-pad-grid live-drum-pads', role:'group', 'aria-label':'左右のドラムパッド'},
        drumPads.map((pad,index) => h('button', {
          type:'button', class:'drum-tutorial-pad', 'data-sound':pad.sound, 'data-lit':litPads.value.has(index) ? '' : undefined,
          'aria-label':`${pad.hand}手 ${pad.name} ${pad.key.toUpperCase()}キー`, 'aria-keyshortcuts':pad.key.toUpperCase(),
          onPointerdown:(/** @type {PointerEvent} */ event)=>{
            if (event.button !== 0) return
            event.preventDefault()
            strikePad(index)
          },
          onClick:(/** @type {MouseEvent} */ event)=>{ if (event.detail === 0) strikePad(index) },
        }, [h('span', {class:'drum-pad-name'}, [padIcon(pad.sound), h('strong', pad.name)]), h('span', {class:'live-pad-keys'}, [h('kbd', pad.key.toUpperCase()), h('small', `MIDI ${midiPadLabels[index]}`)])])))
      : h('div', { class: 'song-session-keyboard-dock' }, [
        octaveControl(octave.value, shiftOctave),
        h('div', {
        class: 'tutorial-keyboard song-session-keys', role: 'group', 'aria-label': `C${3 + octave.value}からC${4 + octave.value}の鍵盤`,
        style: { gridTemplateColumns: `repeat(${whiteCount}, minmax(0, 1fr))` },
      }, keys.map((key, i) => h('button', {
        type: 'button', class: [key.black ? 'tutorial-black' : 'tutorial-white', { active: heldKey.value === key.midi + octave.value * 12 || midiHeld.value.has(key.midi + octave.value * 12) }],
        'aria-label': `${key.label.replace(/\d+$/, String(Math.floor((key.midi + octave.value * 12) / 12) - 1))}を鳴らす`,
        style: key.black ? { left: `${positions[i] * 100 / whiteCount}%` } : undefined,
        'data-midi':key.midi + octave.value * 12,
        onPointerdown:(/** @type {PointerEvent} */ event)=>{
          if (pointer !== -1 || !capturePianoPointer(event, /** @type {HTMLElement} */ (event.currentTarget))) return
          pointer = event.pointerId
          holdKey(key.midi + octave.value * 12)
        },
        onPointermove:(/** @type {PointerEvent} */ event)=>{
          if (pointer !== event.pointerId) return
          const board = /** @type {HTMLElement} */ (event.currentTarget).parentElement
          const midi = board ? pianoKeyAtPointer(event, board) : undefined
          if (midi !== undefined) holdKey(midi, true)
        },
        onPointerup:liftPointer,onPointercancel:liftPointer,onLostpointercapture:liftPointer,
        onKeydown:(/** @type {KeyboardEvent} */ event)=>{
          if (![' ', 'Enter'].includes(event.key) || event.repeat) return
          event.preventDefault()
          holdKey(key.midi + octave.value * 12)
        },
        onKeyup:(/** @type {KeyboardEvent} */ event)=>{ if ([' ', 'Enter'].includes(event.key)) { event.preventDefault(); releaseKey() } },
        onBlur:()=>{ if (pointer === -1) releaseKey() },
        onClick:(/** @type {MouseEvent} */ event)=>{ if (event.detail === 0 && heldKey.value === null) void playNote(key.midi + octave.value * 12) },
      }, key.black ? '' : pianoWhiteLabel(key.midi)))),
      ]),
    error.value ? h('p', { role: 'alert' }, error.value) : null,
    ]
  } }).mount(host)

  return {
    stop,
    /** @param {keyof typeof liveSongs} id */
    selectSong(id) {
      stop()
      const song = liveSongs[id]
      songName = song.title
      bpm = song.bpm
      songKey = song.key
      songFifths = song.fifths
      audioOffsetTicks = song.pickupBeats * ticksPerBeat
      ottoPart = song.otto
      userPart = song.user
      midiStartBar.value = song.midiStartBar
      midiStartBeat.value = 1
      playbackBar.value = 1
      completed.value = false
      metadataVersion.value = 0
      audio.src = song.url
      audio.load()
      resetScore()
      songVersion.value++
    },
    hasTrack: Boolean(trackUrl),
    handleDrumKey,
    togglePlayback,
    selectPart,
    parts,
    /** @param {number} midi */
    midiRelease(midi) { if (midiHeld.value.delete(midi)) voice.release(instrumentPitch(midi)) },
    /** @param {number} midi */
    midiAttack(midi) {
      if (part.value === 'drums') {
        const sound = drumSoundByPitchClass[midi % 12] ?? (midi === 46 ? 'open' : undefined)
        if (!sound) return
        const pitchClass = midi % 12
        const right = pitchClass === 0 || pitchClass === 4
        const index = drumPads.findIndex(pad => pad.sound === sound && pad.hand === (right ? '右' : '左'))
        if (index >= 0) strikePad(index)
        if (sound === 'hat' || sound === 'open') {
          const mirror = drumPads.findIndex(pad => pad.sound === sound && pad.hand === '右')
          if (mirror >= 0) flashPad(mirror)
        }
      } else {
        midiHeld.value.add(midi)
        void playNote(midi, () => midiHeld.value.has(midi))
      }
    },
  }
}
