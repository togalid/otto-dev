import { Instrument } from '../dist/audio.js'
import { midiKey, mountKeyboard, mountMidiInput } from '../dist/keyboard.js'
import { mountMelodyVoiceChoice } from '../dist/part-steppers.js'

/** @param {HTMLElement} host @param {HTMLElement} status @param {HTMLSelectElement} voices */
export function mountMock(host, status, voices) {
  const listen = host.querySelector('#mock-listen')
  const voice = host.querySelector('#mock-voice')
  const midi = host.querySelector('#mock-midi')
  if (!(listen instanceof HTMLButtonElement) || !(voice instanceof HTMLElement) || !(midi instanceof HTMLElement)) {
    throw new Error('Missing mock controls')
  }

  const instrument = new Instrument()
  /** @type {Map<number, symbol>} */
  const midiNotes = new Map()
  let generation = 0

  /** @param {unknown} error */
  function showAudioError(error) {
    if (!host.hidden) status.textContent = error instanceof Error ? error.message : '音声を開始できませんでした。'
  }

  const keyboard = mountKeyboard({
    ready: () => instrument.ready(),
    attack: (note, glide) => {
      if (!host.hidden) instrument.attack(note, glide)
    },
    release: note => instrument.release(note),
    stop: () => instrument.silence(),
    onError: showAudioError,
  })
  voice.append(mountMelodyVoiceChoice(voices).element)
  instrument.setTimbre(voices.value)
  voices.addEventListener('change', () => {
    stop()
    instrument.setTimbre(voices.value)
  })

  function releaseMidi() {
    for (const note of midiNotes.keys()) instrument.release(note)
    midiNotes.clear()
  }

  function stop() {
    generation++
    keyboard.release()
    releaseMidi()
    instrument.silence()
    status.textContent = ''
  }

  mountMidiInput({
    ready: () => instrument.ready().catch(showAudioError),
    attack: note => {
      if (host.hidden || midi.hidden) return
      const ticket = Symbol()
      midiNotes.set(note, ticket)
      void instrument.ready().then(() => {
        if (host.hidden || midiNotes.get(note) !== ticket) return
        instrument.attack(note)
        status.textContent = `MIDI · ${midiKey(note).label}`
      }).catch(showAudioError)
    },
    release: note => {
      if (midiNotes.delete(note)) instrument.release(note)
    },
  }, midi)

  listen.addEventListener('click', async () => {
    const ticket = ++generation
    listen.disabled = true
    try {
      await instrument.ready()
      if (ticket !== generation || host.hidden || listen.hidden || !instrument.context) return
      instrument.playAt([60], instrument.context.currentTime + .01, .4)
      status.textContent = '試聴 · C4'
    } catch (error) {
      showAudioError(error)
    } finally {
      listen.disabled = false
    }
  })
  listen.disabled = false

  for (const input of Array.from(host.querySelectorAll('input[data-mock-part]'))) {
    if (!(input instanceof HTMLInputElement)) continue
    const part = document.getElementById(input.dataset.mockPart ?? '')
    if (!part) continue
    input.addEventListener('change', () => {
      part.hidden = !input.checked
      if (input.checked) return
      if (part.id === 'piano-scroll') keyboard.release()
      if (part === midi) releaseMidi()
      if (part === listen) generation++
    })
  }
  window.addEventListener('pagehide', stop)
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop() })
  return stop
}
