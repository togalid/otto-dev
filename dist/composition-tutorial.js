import { Instrument } from './audio.js'
import { compositionBarBeats as barBeats, compositionEvents, compositionStyles } from './composition-accompaniment.js'
import { BassSynth } from './groove.js'
import { DrumSynth } from './rhythm.js'
import { tutorialPitchSymbol } from './score-navigation.js'
import { createApp, h, nextTick, ref } from './vendor/vue.runtime.esm-browser.prod.js'

const phraseBeats = barBeats * 2
const secondsPerBeat = 60 / 100
const durations = [
  { length: .5, label: '8分音符' },
  { length: 1, label: '4分音符' },
  { length: 2, label: '2分音符' },
]
const keys = [{ midi: 60, label: 'ド' }, { midi: 62, label: 'レ' }, { midi: 64, label: 'ミ' }, { midi: 67, label: 'ソ' }]

/** @typedef {import('./composition-accompaniment.js').PhraseNote} PhraseNote */

const styleChoices = [{id:'solo', label:'メロディだけ'}, ...compositionStyles]

/** @param {number} length */
const noteSymbol = length => tutorialPitchSymbol({midi:60, duration:length, ledger:false})

/** @param {HTMLElement} root @param {() => void} back */
export function mountCompositionTutorial(root, back) {
  const voice = new Instrument()
  const backing = new Instrument('chord')
  const rhythm = new Instrument()
  const bass = new BassSynth(rhythm)
  const drums = new DrumSynth(rhythm)
  backing.setVolume(.23)
  bass.setVolume(.29)
  drums.setVolume(.28)
  const notes = ref(/** @type {PhraseNote[]} */ ([]))
  const stage = ref(/** @type {'rhythm'|'pitch'|'arrangement'} */ ('rhythm'))
  const preview = ref(/** @type {'idle'|'loading'|'playing'} */ ('idle'))
  const selectedStyle = ref(/** @type {string} */ (compositionStyles[0].id))
  const loopStyle = ref('')
  const activeNote = ref(-1)
  const error = ref('')
  const usedBeats = () => notes.value.reduce((sum, note) => sum + note.length, 0)
  const nextPitch = () => notes.value.findIndex(note => note.midi === null)
  const canReview = () => stage.value === 'rhythm' ? usedBeats() === phraseBeats : nextPitch() === -1
  let version = 0
  /** @type {ReturnType<typeof setInterval>|undefined} */
  let timer

  function stop() {
    version++
    clearInterval(timer)
    timer = undefined
    voice.silence()
    backing.silence()
    bass.silence()
    drums.silence()
    loopStyle.value = ''
    preview.value = 'idle'
    activeNote.value = -1
  }

  async function playLoop() {
    stop()
    const token = version
    error.value = ''
    preview.value = 'loading'
    try {
      const arranged = stage.value === 'arrangement'
      await Promise.all([voice.ready(), ...(arranged ? [backing.ready(), rhythm.ready()] : [])])
      if (token !== version || root.hidden) return
      const context = voice.context
      if (!context) throw new Error('音声を開始できませんでした。')
      const phrase = notes.value.slice()
      const loopLength = phraseBeats * secondsPerBeat
      let loopStart = context.currentTime + .04
      let playbackStart = loopStart
      let index = 0

      function prepareLoop() {
        const style = arranged ? compositionStyles.find(choice => choice.id === selectedStyle.value) : undefined
        if (style) {
          backing.setTimbre(style.preset.chord)
          drums.timbre = style.preset.drum
          bass.timbre = style.preset.bass
        }
        loopStyle.value = arranged ? selectedStyle.value : ''
        return compositionEvents(phrase, style)
      }

      let events = prepareLoop()
      const tick = () => {
        if (context.state !== 'running') { stop(); return }
        const now = context.currentTime
        if (loopStart + loopLength < now - .12) {
          playbackStart = loopStart = now + .04
          index = 0
          events = prepareLoop()
        }
        while (loopStart + events[index].beat * secondsPerBeat < now + .1) {
          if (index === 0 && arranged && loopStyle.value !== selectedStyle.value) events = prepareLoop()
          const event = events[index]
          const when = loopStart + event.beat * secondsPerBeat
          if (when >= now - .05) {
            if (event.kind === 'drum') {
              const {sound, velocity, duration} = event.hit
              drums.hitAt(sound, when, velocity, duration)
            } else if (event.kind === 'bass') {
              bass.playAt(event.note.midi, when, event.note.duration * secondsPerBeat, event.note.velocity)
            } else if (event.kind === 'keys') {
              backing.playAt(event.note.notes, when, event.note.duration * secondsPerBeat, event.note.level)
            } else if (event.note.midi === null) voice.playUnpitchedAt(when)
            else voice.playAt([event.note.midi], when, event.note.length * secondsPerBeat * .85)
          }
          index++
          if (index === events.length) {
            index = 0
            loopStart += loopLength
          }
        }
        const beat = (now - playbackStart) / secondsPerBeat
        const position = beat < 0 ? -1 : beat % phraseBeats
        activeNote.value = phrase.findIndex(note => note.beat <= position && position < note.beat + note.length)
      }
      preview.value = 'playing'
      tick()
      if (preview.value === 'playing') timer = setInterval(tick, 25)
    } catch {
      if (token !== version) return
      stop()
      error.value = '音を鳴らせませんでした。「ループ再生」で試してみてね。'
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
    notes.value.push({ beat, length, midi: null })
    if (canReview()) {
      void focus('[data-accept]')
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
    notes.value[index] = {...notes.value[index], midi}
    if (canReview()) {
      void focus('[data-accept]')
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
      void focus('[data-pitch]')
    } else {
      stage.value = 'arrangement'
      void focus('[data-composition-styles] input:checked')
      void playLoop()
    }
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
    const review = canReview()
    const next = nextPitch()
    const confirmLabel = rhythm ? 'これでOK' : '伴奏をつける'
    const hint = arranged ? '同じメロディに伴奏をつけて、スタイルごとの違いを聴いてみよう。'
      : review ? `くり返し聴いて、これでよければ「${confirmLabel}」を押そう。`
      : rhythm ? '音符を好きな順に押して、2小節のリズムを作ろう。'
      : '鍵盤を押して、左から順番にリズムへ音の高さをつけよう。'
    return [
      h('header', {class:'tutorial-selector'}, [
        h('button', {type:'button', class:'tutorial-back', onClick:back}, '← チュートリアル'),
      ]),
      h('h1', {id:'composition-title', tabindex:-1}, arranged ? 'メロディに伴奏をつけよう' : '作曲編 · 2小節のフレーズ'),
      h('p', {class:'composition-hint'}, hint),
      h('section', {class:'composition-score', 'aria-label':'2小節のフレーズ'}, [scoreBar(0), scoreBar(1)]),
      arranged ? h('div', {class:'composition-style'}, [
        h('strong', {id:'composition-style-label'}, '伴奏スタイル'),
        h('div', {class:'segmented-control', role:'radiogroup', 'aria-labelledby':'composition-style-label', 'data-composition-styles':''},
          styleChoices.map(({id,label}) => h('label', {key:id}, [
            h('input', {type:'radio', name:'composition-style', value:id, checked:selectedStyle.value === id,
              onChange:() => { selectedStyle.value = id }}),
            h('span', label),
          ]))),
        h('span', {class:'composition-style-status', role:'status'},
          preview.value === 'playing' && loopStyle.value !== selectedStyle.value ? '次のループから切り替え' : ''),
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
        : h('div', {class:'composition-actions'}, [
          h('button', {type:'button', disabled:preview.value === 'loading',
            onClick:() => preview.value === 'playing' ? stop() : void playLoop()},
          preview.value === 'playing' ? 'ループを止める' : preview.value === 'loading' ? '再生準備中…' : 'ループ再生'),
          arranged ? h('button', {type:'button', onClick:() => { stage.value = 'pitch'; retry() }}, '音の高さを選び直す')
            : h('button', {type:'button', onClick:retry}, 'もう一度作り直す'),
          arranged ? null : h('button', {type:'button', class:'tutorial-start', 'data-accept':'', onClick:accept}, confirmLabel),
        ]),
      error.value ? h('p', {role:'alert'}, error.value) : null,
    ]
  }})
  app.mount(root)
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop() })
  return { stop, open: () => void focus('h1') }
}
