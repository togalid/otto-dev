import { audioContext } from './audio.js'
import { encodeClip } from './reference-import.js'
import { meterParts, partMeter } from './tone-engine.js'

const maxSeconds = 300

/** @param {AudioContext} context @param {(begin:()=>void) => Promise<void>} play */
async function captureWav(context, play) {
  const recorder = context.createScriptProcessor(2048, 2, 2)
  const meters = meterParts.map(part => partMeter(context, part))
  /** @type {Float32Array<ArrayBuffer>[][]} */
  const blocks = []
  let frames = 0
  let capturing = false
  recorder.onaudioprocess = ({inputBuffer}) => {
    if (!capturing || frames >= maxSeconds * context.sampleRate) return
    blocks.push([inputBuffer.getChannelData(0).slice(), inputBuffer.getChannelData(1).slice()])
    frames += inputBuffer.length
  }
  meters.forEach(meter => meter.connect(recorder))
  recorder.connect(context.destination)
  try {
    await play(() => { capturing = true })
    if (frames >= maxSeconds * context.sampleRate) throw new Error('書き出せる長さは5分までです。')
    if (!frames) throw new Error('演奏を録音できませんでした。')
    const buffer = context.createBuffer(2, frames, context.sampleRate)
    let offset = 0
    for (const [left, right] of blocks) {
      buffer.copyToChannel(left, 0, offset)
      buffer.copyToChannel(right, 1, offset)
      offset += left.length
    }
    return encodeClip(buffer, 0, buffer.duration)
  } finally {
    recorder.onaudioprocess = null
    recorder.disconnect()
    meters.forEach(meter => meter.disconnect(recorder))
  }
}

/** @param {{play:(signal:AbortSignal, begin:()=>void)=>Promise<void>, save:(wav:ArrayBuffer)=>Promise<boolean>, guide:()=>Promise<void>}} actions */
export function mountStudioSuno(actions) {
  const entry = /** @type {HTMLButtonElement} */ (document.getElementById('studio-suno-open'))
  const dialog = /** @type {HTMLDialogElement} */ (document.getElementById('studio-suno'))
  const record = /** @type {HTMLButtonElement} */ (dialog.querySelector('[data-export]'))
  const cancel = /** @type {HTMLButtonElement} */ (dialog.querySelector('[data-cancel]'))
  const guide = /** @type {HTMLButtonElement} */ (dialog.querySelector('[data-guide]'))
  const copy = /** @type {HTMLButtonElement} */ (dialog.querySelector('[data-copy]'))
  const mode = /** @type {HTMLSelectElement} */ (dialog.querySelector('select'))
  const status = /** @type {HTMLElement} */ (dialog.querySelector('[role=status]'))
  /** @type {AbortController|undefined} */
  let recording
  entry.hidden = false
  entry.onclick = () => {
    document.getElementById('settings-menu')?.removeAttribute('open')
    dialog.showModal()
  }
  dialog.onclose = () => document.getElementById('settings-open')?.focus()
  dialog.oncancel = event => { if (record.disabled) event.preventDefault() }
  dialog.querySelector('form')?.addEventListener('submit', event => {
    if (record.disabled) event.preventDefault()
  })
  cancel.onclick = () => recording?.abort()
  guide.onclick = async () => {
    try { await actions.guide() }
    catch { status.textContent = 'Sunoの接続ガイドを開けませんでした。' }
  }
  copy.onclick = async () => {
    const instruction = mode.value === 'cover'
      ? '添付のWAVをSunoにアップロードし、Coverでアレンジを作ってください。元のメロディと曲構成を活かし、歌詞やボーカルは加えずインストゥルメンタルにしてください。'
      : '添付のWAVをSunoにアップロードし、Extendで続きを作ってください。元のメロディとリズムを活かし、歌詞やボーカルは加えずインストゥルメンタルにしてください。'
    try {
      await navigator.clipboard.writeText(instruction)
      status.textContent = '指示をコピーしました。連携済みのチャットにWAVを添付し、指示を貼り付けてください。'
    } catch {
      const field = /** @type {HTMLTextAreaElement} */ (dialog.querySelector('textarea'))
      field.hidden = false
      field.value = instruction
      field.select()
      status.textContent = '選択された指示をコピーしてください。'
    }
  }
  record.onclick = async () => {
    const controller = new AbortController()
    recording = controller
    record.disabled = true
    cancel.hidden = false
    status.textContent = 'ソングを先頭から再生して書き出しています。'
    try {
      const context = audioContext()
      await context.resume()
      const wav = await captureWav(context, begin => actions.play(controller.signal, begin))
      controller.signal.throwIfAborted()
      recording = undefined
      cancel.hidden = true
      status.textContent = await actions.save(wav) ? 'WAVを保存しました。' : '保存をキャンセルしました。'
    } catch (error) {
      status.textContent = controller.signal.aborted ? '書き出しを中止しました。' :
        error instanceof Error ? error.message : String(error || 'WAVを保存できませんでした。')
    } finally {
      recording = undefined
      record.disabled = false
      cancel.hidden = true
    }
  }
}
