import {audioContext} from '../dist/audio.js'
import {playGuitarStroke, recordedStrokes, sampledBacking} from './lab-sampled-voices.js'
import {createSalamanderPreview} from './salamander-preview.js'

/** @typedef {[beat:number, gate:number, accent:number, muted?:boolean]} Stroke */
/** @type {Record<'strum'|'cutting', Stroke[]>} */
const patterns = {
  strum: [[0,.75,.88],[1,.38,.72],[1.5,.34,.60],[2,.72,.83],[3,.36,.72],[3.5,.33,.63]],
  cutting: [[0,.26,.89],[.5,.18,.61,true],[.75,.16,.70],[1.25,.16,.59,true],[1.5,.24,.82],
    [2,.24,.87],[2.5,.16,.61,true],[2.75,.16,.68],[3.25,.16,.57,true],[3.5,.24,.78]],
}
const chords = [
  {sample:45, notes:[45,52,57,60,64]},
  {sample:50, notes:[50,57,62,65]},
]

const beatSeconds = .5
const leadTime = .04

/** @param {Stroke[]} strokes @param {boolean} real */
async function renderVariant(strokes, real) {
  const sampleRate = 44100
  const context = new OfflineAudioContext(1, Math.ceil(sampleRate * (chords.length * 4 * beatSeconds + .12)), sampleRate)
  const player = real ? createSalamanderPreview(context, recordedStrokes) : sampledBacking(context, 'green')
  await player.ready()
  for (const [bar, chord] of chords.entries()) {
    for (const [index, [beat, gate, accent, muted]] of strokes.entries()) {
      const time = leadTime + (bar * 4 + beat) * beatSeconds
      if (real) {
        player.playAt([muted ? 0 : chord.sample], time, gate * beatSeconds, accent, {release:.025})
      } else {
        playGuitarStroke(player, 'green', null, chord.notes, index, time, gate * beatSeconds,
          muted ? accent * .7 : accent, true, muted ? .028 : .06)
      }
    }
  }
  return context.startRendering()
}

/** @param {AudioBuffer} buffer */
function levels(buffer) {
  const samples = buffer.getChannelData(0)
  let squared = 0
  let peak = 0
  for (const sample of samples) {
    peak = Math.max(peak, Math.abs(sample))
    squared += sample * sample
  }
  return {rms: Math.sqrt(squared / samples.length), peak}
}

/** @param {keyof typeof patterns} mode */
async function renderPair(mode) {
  const buffers = await Promise.all([renderVariant(patterns[mode], false), renderVariant(patterns[mode], true)])
  const signal = buffers.map(levels)
  if (signal.some(({rms, peak}) => !Number.isFinite(rms) || !Number.isFinite(peak) || rms <= 0 || peak <= 0)) {
    throw new Error('ギターの試奏音がありません。')
  }
  const commonRms = Math.min(.085, ...signal.map(({rms, peak}) => rms * .7 / peak))
  return buffers.map((buffer, index) => ({buffer, volume:commonRms / signal[index].rms}))
}

const choices = /** @type {HTMLFormElement} */ (document.querySelector('#guitar-comparison-choices'))
const toggle = /** @type {HTMLButtonElement} */ (document.querySelector('#guitar-comparison-play'))
const status = /** @type {HTMLElement} */ (document.querySelector('#guitar-comparison-status'))
/** @type {Map<keyof typeof patterns, ReturnType<typeof renderPair>>} */
const renders = new Map()
/** @type {AudioBufferSourceNode | undefined} */
let playing
let active = false
let generation = 0

function stop() {
  generation++
  active = false
  if (playing) {
    const source = playing
    playing = undefined
    source.stop()
  }
  toggle.textContent = '再生'
  status.textContent = ''
}

async function play() {
  stop()
  const request = generation
  const data = new FormData(choices)
  const mode = data.get('technique') === 'cutting' ? 'cutting' : 'strum'
  const real = data.get('source') === 'recorded'
  active = true
  toggle.textContent = '停止'
  status.textContent = '音源を準備中…'
  try {
    const context = audioContext()
    await context.resume()
    if (request !== generation) return
    let render = renders.get(mode)
    if (!render) {
      render = renderPair(mode).catch(error => {
        renders.delete(mode)
        throw error
      })
      renders.set(mode, render)
    }
    const pair = await render
    if (request !== generation) return
    const {buffer, volume} = pair[real ? 1 : 0]
    const source = context.createBufferSource()
    const gain = context.createGain()
    source.buffer = buffer
    gain.gain.value = volume
    source.connect(gain).connect(context.destination)
    source.onended = () => {
      source.disconnect()
      gain.disconnect()
      if (playing === source) {
        playing = undefined
        stop()
      }
    }
    playing = source
    source.start()
    status.textContent = ''
  } catch {
    if (request !== generation) return
    stop()
    status.textContent = '再生できませんでした。再生ボタンでもう一度試せます。'
  }
}

toggle.onclick = () => { if (active) stop(); else void play() }
choices.onchange = () => { if (active) void play() }
window.addEventListener('pagehide', stop)
