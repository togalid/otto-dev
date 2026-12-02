import {tutorialBand} from './tutorial-band.js'
import { readWebTutorialProgress, saveWebTutorialProgress } from './tutorial-resume.js'
import { audioContext, Instrument } from './audio.js'
import { compositionBarBeats as barBeats, compositionChords, compositionEvents, compositionStyles, researchCompositionStyle } from './composition-accompaniment.js'
import { BassSynth } from './groove.js'
import { DrumSynth } from './rhythm.js'
import { TutorialArrowButtons, TutorialCompanion, TutorialHeader } from './tutorial-view.js'
import { tutorialPitchSymbol } from './score-navigation.js'
import { createApp, h, nextTick, ref, watch } from './vendor/vue.runtime.esm-browser.prod.js'

const phraseBeats = barBeats * 2
const secondsPerBeat = 60 / 100
const durations = [
  { length: .5, label: '8分音符' },
  { length: 1, label: '4分音符' },
  { length: 2, label: '2分音符' },
]
const keys = [{ midi: 60, label: 'ド' }, { midi: 62, label: 'レ' }, { midi: 64, label: 'ミ' }, { midi: 67, label: 'ソ' }]

/** @typedef {import('./composition-accompaniment.js').PhraseNote} PhraseNote */

async function loadResearchChoices() {
  const {studioResearchGenres, studioResearchPatterns} = await import('./studio-research-styles.js')
  const groups = new Map()
  for (const genre of studioResearchGenres) {
    const group = genre.group.replace('ジャンル研究 · ', '')
    const choice = researchCompositionStyle(genre, studioResearchPatterns[genre.id])
    const entries = groups.get(group) ?? []
    entries.push(choice)
    groups.set(group, entries)
  }
  return /** @type {Map<string, ReturnType<typeof researchCompositionStyle>[]>} */ (groups)
}

/** @param {number} length */
const noteSymbol = length => tutorialPitchSymbol({midi:60, duration:length, ledger:false})

/** @param {HTMLElement} root @param {() => void} back @param {(notes:import('./composition-accompaniment.js').PitchedNote[]) => void} nextCourse */
export function mountCompositionTutorial(root, back, nextCourse) {
  const ensemble = tutorialBand()
  const voice = new Instrument('melody')
  const backing = new Instrument('chord')
  const rhythm = new Instrument()
  const bass = new BassSynth(rhythm)
  const drums = new DrumSynth(rhythm)
  backing.setVolume(.23)
  bass.setVolume(.29)
  drums.setVolume(.28)
  const notes = ref(/** @type {PhraseNote[]} */ ([]))
  const stage = ref(/** @type {'rhythm'|'pitch'|'arrangement'|'complete'} */ ('rhythm'))
  const preview = ref(/** @type {'idle'|'loading'|'playing'} */ ('idle'))
  const selectedStyle = ref('solo')
  const researchChoices = ref(/** @type {Awaited<ReturnType<typeof loadResearchChoices>> | null} */ (null))
  const researchStatus = ref('')
  let researchRequest = false
  const loopStyle = ref('')
  const activeNote = ref(-1)
  const error = ref('')
  const saving = ref(false)
  const saveStatus = ref('')
  const exportFormat = ref(/** @type {'mp3'|'mid'} */ ('mp3'))
  /** @type {AbortController | undefined} */
  let recording
  const usedBeats = () => notes.value.reduce((sum, note) => sum + note.length, 0)
  const nextPitch = () => notes.value.findIndex(note => note.midi === null)
  const canReview = () => stage.value === 'rhythm' ? usedBeats() === phraseBeats : nextPitch() === -1
  let version = 0
  /** @type {ReturnType<typeof setInterval>|undefined} */
  let timer

  function stop() {
    version++
    if (recording && !root.hidden) saveStatus.value = 'MP3の作成を中止しました。'
    recording?.abort()
    recording = undefined
    clearInterval(timer)
    timer = undefined
    ensemble.stop()
    voice.silence()
    backing.silence()
    bass.silence()
    drums.silence()
    loopStyle.value = ''
    preview.value = 'idle'
    activeNote.value = -1
  }

  function chosenStyle() {
    const choices = researchChoices.value ? [...researchChoices.value.values()].flat() : []
    return [...compositionStyles, ...choices].find(choice => choice.id === selectedStyle.value)
  }

  /** @param {boolean} [exportMp3] */
  async function playLoop(exportMp3 = false) {
    stop()
    const token = version
    const controller = exportMp3 ? new AbortController() : undefined
    recording = controller
    error.value = ''
    preview.value = 'loading'
    try {
      const arranged = stage.value === 'arrangement' || stage.value === 'complete'
      const phrase = notes.value.slice()
      const loopBeats = usedBeats()
      const styleId = arranged ? selectedStyle.value : ''
      const style = arranged ? chosenStyle() : undefined
      const player = style && 'pattern' in style
        ? await ensemble.prepare(style.id, phrase, style.chords.map(id => compositionChords[id]))
        : undefined
      if (token !== version || root.hidden) return
      if (!player) await Promise.all([voice.ready(), ...(arranged ? [backing.ready(), rhythm.ready()] : [])])
      if (token !== version || root.hidden) return
      const context = audioContext()
      /** @type {Awaited<ReturnType<typeof import('./composition-export.js').prepareCompositionMp3>>|undefined} */
      let capture
      if (controller) {
        const {prepareCompositionMp3} = await import('./composition-export.js')
        capture = await prepareCompositionMp3(context, controller.signal)
        controller.signal.throwIfAborted()
        if (context.state !== 'running') throw new Error('Audio is suspended')
      }
      const secondsPerBeat = player?.seconds ?? 60 / 100
      const loopLength = loopBeats * secondsPerBeat
      let loopStart = context.currentTime + (capture ? .15 : .04)
      let playbackStart = loopStart
      let index = 0

      if (style && !player) {
        backing.setTimbre(style.preset.chord)
        drums.timbre = style.preset.drum
        bass.timbre = style.preset.bass
      }
      loopStyle.value = styleId
      const events = player ? [] : compositionEvents(phrase, style)
      let researchBar = 0
      let changeAt = loopStart + loopLength
      const tick = () => {
        if (context.state !== 'running') { stop(); return }
        const now = context.currentTime
        if (!capture && arranged && now >= changeAt) {
          if (loopStyle.value !== selectedStyle.value) { void playLoop(); return }
          changeAt += loopLength
        }
        if (player && (researchBar < 2 || !capture) && playbackStart + researchBar*4*secondsPerBeat < now+.1) {
          researchBar = Math.max(researchBar, Math.floor((now-playbackStart)/(4*secondsPerBeat)))
          player.schedule(researchBar, Math.max(now+.005,playbackStart+researchBar*4*secondsPerBeat))
          researchBar++
        }
        if (!player && !capture && loopStart + loopLength < now - .12) {
          playbackStart = loopStart = now + .04
          index = 0
          changeAt = loopStart + loopLength
        }
        while (!player && index < events.length && loopStart + events[index].beat * secondsPerBeat < now + .1) {
          if (!capture && index === 0 && arranged && loopStyle.value !== selectedStyle.value) break
          const event = events[index]
          const when = loopStart + event.beat * secondsPerBeat
          if (when >= now - .05) {
            if (event.kind === 'drum') {
              const {sound, velocity, duration, pitch} = event.hit
              drums.hitAt(sound, when, velocity, duration, pitch)
            } else if (event.kind === 'bass') {
              bass.playAt(event.note.midi, when, event.note.duration * secondsPerBeat, event.note.velocity, event.note.slideFrom)
            } else if (event.kind === 'keys') {
              backing.playAt(event.note.notes, when, event.note.duration * secondsPerBeat, event.note.level)
            } else if (event.note.midi === null) voice.playUnpitchedAt(when)
            else voice.playAt([event.note.midi], when, event.note.length * secondsPerBeat * .85)
          }
          index++
          if (!capture && index === events.length) {
            index = 0
            loopStart += loopLength
          }
        }
        const beat = (now - playbackStart) / secondsPerBeat
        const position = beat < 0 ? -1 : beat % loopBeats
        activeNote.value = phrase.findIndex(note => note.beat <= position && position < note.beat + note.length)
      }
      preview.value = 'playing'
      tick()
      if (preview.value === 'playing') timer = setInterval(tick, 25)
      if (capture) {
        // Keep the release tail after the last bar and never schedule a second pass.
        const file = await capture(playbackStart, loopLength + .75)
        if (token !== version) return
        const {downloadComposition} = await import('./composition-export.js')
        if (token !== version) return
        downloadComposition(file, 'Otto-作曲.mp3')
        stop()
        saveStatus.value = 'MP3のダウンロードを開始しました。'
      }
    } catch {
      if (token !== version) return
      stop()
      if (exportMp3) throw new Error('MP3を保存できませんでした。')
      error.value = '音を鳴らせませんでした。「再生」で試してみてね。'
    }
  }

  /** @param {string} selector */
  async function focus(selector) {
    await nextTick()
    if (!root.hidden) /** @type {HTMLElement|null} */ (root.querySelector(selector))?.focus()
  }

  /** @param {number} length */
  function addRhythm(length) {
    const beat = usedBeats()
    if (beat + length > phraseBeats) return
    if (preview.value !== 'idle') stop()
    notes.value.push({ beat, length, midi: null })
    if (canReview()) {
      void focus('button.tutorial-message')
      void playLoop()
    } else if (document.activeElement instanceof HTMLButtonElement &&
      Number(document.activeElement.dataset.duration) > phraseBeats - usedBeats()) {
      void focus('[data-duration]')
    }
  }

  /** @param {number} midi */
  async function addPitch(midi) {
    const index = nextPitch()
    if (index < 0) return
    if (preview.value !== 'idle') stop()
    notes.value[index] = {...notes.value[index], midi}
    if (canReview()) {
      void focus('button.tutorial-message')
      void playLoop()
      return
    }
    const token = ++version
    try {
      await voice.ready()
      if (token === version && !root.hidden && voice.context) {
        voice.playAt([midi], voice.context.currentTime + .01, .25)
        error.value = ''
      }
    } catch {
      if (token === version) error.value = '試聴の音を鳴らせませんでした。'
    }
  }

  function retry() {
    stop()
    error.value = ''
    notes.value = stage.value === 'rhythm' ? [] : notes.value.map(note => ({...note, midi:null}))
    void focus(stage.value === 'rhythm' ? '[data-duration]' : '[data-pitch]')
  }

  function accept() {
    if (stage.value === 'rhythm') {
      stop()
      error.value = ''
      stage.value = 'pitch'
      void focus(canReview() ? '#composition-title' : '[data-pitch]')
    } else {
      stage.value = 'arrangement'
      void focus('#composition-genre')
      void ensureResearchChoices()
      void playLoop()
    }
  }

  function previousStep() {
    stop()
    error.value = ''
    if (stage.value === 'complete') {
      editArrangement()
    } else {
      stage.value = stage.value === 'pitch' ? 'rhythm' : 'pitch'
      void focus('#composition-title')
    }
  }

  async function ensureResearchChoices() {
    if (researchChoices.value || researchRequest) return
    researchRequest = true
    researchStatus.value = 'ジャンルを読み込み中…'
    try {
      researchChoices.value = await loadResearchChoices()
      researchStatus.value = ''
    } catch {
      researchStatus.value = 'ジャンルを読み込めませんでした。'
    } finally {
      researchRequest = false
    }
  }

  function startOver() {
    stop()
    stage.value = 'rhythm'
    notes.value = []
    selectedStyle.value = 'solo'
    error.value = ''
    saveStatus.value = ''
    void focus('#composition-title')
  }

  async function saveSong() {
    if (saving.value) return
    saving.value = true
    const format = exportFormat.value
    saveStatus.value = format === 'mp3' ? 'MP3を作成中。曲を一度再生します。' : 'MIDIを作成中…'
    try {
      if (format === 'mp3') {
        await playLoop(true)
      } else {
        const events = compositionEvents(notes.value, chosenStyle())
        const {compositionMidi, downloadComposition} = await import('./composition-export.js')
        if (root.hidden || stage.value !== 'complete') return
        const style = chosenStyle()
        const data = compositionMidi(events, barBeats, style && 'pattern' in style ? 60/style.preset.bpm : secondsPerBeat)
        downloadComposition(new Blob([data], {type:'audio/midi'}), 'Otto-作曲.mid')
        saveStatus.value = 'MIDIのダウンロードを開始しました。'
      }
    } catch {
      if (!root.hidden && stage.value === 'complete')
        saveStatus.value = format === 'mp3' ? 'MP3を保存できませんでした。' : 'MIDIを保存できませんでした。'
    } finally {
      saving.value = false
    }
  }

  function finish() {
    stage.value = 'complete'
    void focus('#composition-title')
  }

  function editArrangement() {
    stage.value = 'arrangement'
    void focus('#composition-genre')
  }

  /** @param {number} bar */
  function scoreBar(bar) {
    const start = bar * barBeats
    const pitchCursor = stage.value === 'pitch' ? nextPitch() : -1
    return h('div', {class:'composition-bar'}, [
      h('strong', `${bar + 1}小節目`),
      h('div', {class:'composition-grid'}, [
        ...Array.from({length:barBeats * 2}, (_, index) => h('i', {
          class: index % 2 ? 'composition-offbeat' : undefined, 'aria-hidden':'true',
          style:{gridColumn:index + 1, gridRow:1},
        })),
        ...notes.value.flatMap((note, index) => {
          const left = Math.max(start, note.beat)
          const right = Math.min(start + barBeats, note.beat + note.length)
          if (right <= left) return []
          const duration = durations.find(duration => duration.length === note.length)
          const label = keys.find(key => key.midi === note.midi)?.label
          const continuation = left > note.beat
          return [h('span', {
            key:index,
            class:'composition-note',
            'data-active':activeNote.value === index ? '' : undefined,
            'data-next':pitchCursor === index ? '' : undefined,
            'aria-label': continuation ? '前の小節から続く音' :
              `${duration?.label}${label ? ' ' + label : ''}`,
            style:{gridColumn:`${(left - start) * 2 + 1} / span ${(right - left) * 2}`, gridRow:1},
          }, continuation ? '↪' : label ?? noteSymbol(note.length))]
        }),
      ]),
    ])
  }

  const app = createApp({render: () => {
    const rhythm = stage.value === 'rhythm'
    const arranged = stage.value === 'arrangement'
    const complete = stage.value === 'complete'
    const review = canReview()
    const next = nextPitch()
    const advance = complete ? (saving.value ? undefined : () => nextCourse(notes.value.flatMap(n => n.midi===null ? [] : [{...n,midi:n.midi}]))) : arranged ? finish : review ? accept : undefined
    const advanceLabel = complete ? '作曲編 2 へ →' : arranged ? '曲を完成させる →' : '次のステップ →'
    const hint = complete ? '作曲できたね！ きみのリズムとメロディが、ひとつの曲になったよ。'
      : arranged ? 'きみのメロディに伴奏をつけよう。ジャンルを変えると、曲の感じも変わるよ。'
      : review ? rhythm ? 'リズムができたね。次は音の高さを選ぼう。'
        : 'メロディができたね。次は伴奏をつけよう。'
      : rhythm ? '音符を好きな順に押して、2小節のリズムを作ろう。'
      : '鍵盤を押して、左から順番にリズムへ音の高さをつけよう。'
    return [
      h(TutorialHeader, {
        onBack:back, onPlay:() => void playLoop(),
        onStop:preview.value !== 'idle' ? stop : undefined,
        playDisabled:saving.value || !notes.value.length,
        content:h('div', {class:'part-choice-picker'}, [
          h('h1', {id:'composition-title', class:'composition-step-title', tabindex:-1},
            complete ? '作曲編 · 完了' : arranged ? '3 / 3　伴奏をつけよう'
              : rhythm ? '1 / 3　リズムを作ろう' : '2 / 3　音の高さを選ぼう'),
          h(TutorialArrowButtons, {
            previous:rhythm || saving.value ? undefined : previousStep,
            next:complete ? undefined : advance,
            previousLabel:'前のステップ', nextLabel:arranged ? '曲を完成させる' : '次のステップ',
          }),
        ]),
      }),
      h(TutorialCompanion, {look:'beret',
        line:hint, announce:true, error:error.value, happy:complete, perfect:complete,
        onNext:advance, nextLabel:advanceLabel,
        actions:review ? [
          complete ? h('button', {type:'button', disabled:saving.value, onClick:editArrangement}, '伴奏を選び直す')
            : arranged ? h('button', {type:'button', onClick:() => { stage.value = 'pitch'; retry() }}, '音の高さを選び直す')
              : h('button', {type:'button', onClick:retry}, 'やり直す'),
          complete ? h('button', {type:'button', disabled:saving.value, onClick:startOver}, '最初から') : null,
        ] : undefined,
      }),
      h('section', {class:'composition-score', 'aria-label':'2小節のフレーズ'}, [scoreBar(0), scoreBar(1)]),
      complete ? null : arranged ? h('div', {class:'composition-style'}, [
        h('label', {for:'composition-genre'}, '伴奏ジャンル'),
        h('div', {class:'tutorial-selector'}, [h('div', {class:'part-choice-picker'}, [
          h('select', {id:'composition-genre', value:selectedStyle.value,
            onChange:(/** @type {Event} */ event) => { selectedStyle.value = /** @type {HTMLSelectElement} */ (event.target).value }}, [
            h('option', {value:'solo'}, 'メロディだけ'),
            h('optgroup', {label:'基本スタイル'}, compositionStyles.map(({id,label}) => h('option', {value:id}, label))),
            ...Array.from(researchChoices.value ?? [], ([label, choices]) => h('optgroup', {label},
              choices.map(choice => h('option', {value:choice.id}, choice.label)))),
          ]),
        ])]),
        h('span', {class:'composition-style-status', role:'status'}, researchStatus.value ||
          (preview.value === 'playing' && loopStyle.value !== selectedStyle.value ? '次の繰り返しから切り替え' : '')),
        !researchChoices.value && researchStatus.value === 'ジャンルを読み込めませんでした。'
          ? h('button', {type:'button', onClick:ensureResearchChoices}, 'ジャンルを再読み込み') : null,
      ]) : h('p', {class:'composition-progress', role:'status'}, rhythm
        ? `リズム ${usedBeats()} / ${phraseBeats}拍`
        : `音の高さ ${next < 0 ? notes.value.length : next} / ${notes.value.length}音`),
      !review ? rhythm
        ? h('div', {class:'composition-choices', role:'group', 'aria-label':'音符の長さ'}, durations.map(({length,label}) =>
          h('button', {key:length, type:'button', 'data-duration':length,
            disabled:usedBeats() + length > phraseBeats, onClick:() => addRhythm(length)},
          [noteSymbol(length), label])))
        : h('div', {class:'composition-keys', role:'group', 'aria-label':'音の高さ'}, keys.map(({midi,label}) =>
          h('button', {key:midi, type:'button', 'data-pitch':midi, onClick:() => void addPitch(midi)}, label)))
        : null,
      complete ? h('div', {class:'composition-actions'}, [
        h('button', {type:'button', disabled:saving.value, onClick:() =>
          /** @type {HTMLDialogElement|null} */ (root.querySelector('#composition-save'))?.showModal()}, '曲を保存'),
      ]) : null,
      complete ? h('span', {class:'composition-style-status', role:'status'}, saveStatus.value) : null,
      complete ? h('dialog', {id:'composition-save', class:'appearance-dialog', 'aria-labelledby':'composition-save-title'}, [
        h('form', {method:'dialog', onSubmit:() => void saveSong()}, [
          h('h2', {id:'composition-save-title'}, '曲を保存'),
          h('div', {class:'composition-actions'}, [
            h('select', {'aria-label':'保存形式', value:exportFormat.value,
              onChange:(/** @type {Event} */ event) => {
                exportFormat.value = /** @type {'mp3'|'mid'} */ (/** @type {HTMLSelectElement} */ (event.target).value)
              }}, [h('option', {value:'mp3'}, 'MP3'), h('option', {value:'mid'}, 'MIDI')]),
            h('button', {type:'submit'}, '保存'),
            h('button', {type:'button', onClick:() =>
              /** @type {HTMLDialogElement|null} */ (root.querySelector('#composition-save'))?.close()}, 'キャンセル'),
          ]),
        ]),
      ]) : null,
    ]
  }})
  app.mount(root)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && !recording) stop()
  })
  const snapshot=()=>({stage:stage.value,notes:notes.value,style:selectedStyle.value})
  watch(snapshot, progress=>{
    if(!root.hidden) saveWebTutorialProgress('composition', progress)
  }, {deep:true})
  return {
    stop,
    open(restore=false){
      const saved=/** @type {ReturnType<typeof snapshot>|undefined} */ (restore?readWebTutorialProgress('composition'):undefined)
      if(saved && ['rhythm','pitch','arrangement','complete'].includes(saved.stage)){
        stop()
        stage.value=saved.stage
        notes.value=saved.notes
        selectedStyle.value=saved.style
        if(saved.stage==='arrangement') void ensureResearchChoices()
        void focus('#composition-title')
      }else startOver()
    },
  }
}
