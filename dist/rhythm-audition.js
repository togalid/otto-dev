/**
 * Loop one rhythm on its own instrument so canceling also drops notes already
 * queued on the audio clock.
 * @param {Pick<import('./audio.js').Instrument, 'context'|'ready'|'playAt'|'silence'>} voice
 */
export function createRhythmAudition(voice) {
  let generation = 0
  /** @type {ReturnType<typeof setInterval>|undefined} */
  let timer

  function stop() {
    generation++
    clearInterval(timer)
    timer = undefined
    voice.silence()
  }

  /** @param {number} midi @param {number[]} durations @param {() => number} tempo @param {() => boolean} [active] */
  async function start(midi, durations, tempo, active = () => true) {
    stop()
    if (!durations.some(duration => duration > 0)) return
    const request = generation
    try { await voice.ready() } catch { return }
    const context = voice.context
    if (request !== generation || !context || context.state !== 'running') return
    let next = context.currentTime + .02
    let index = 0
    const schedule = () => {
      if (context.state !== 'running' || !active()) { stop(); return }
      const now = context.currentTime
      if (next > now + .06) return
      const bpm = tempo()
      if (!Number.isFinite(bpm) || bpm <= 0) { stop(); return }
      const secondsPerBeat = 60 / bpm
      if (next < now - .1) next = now + .01
      while (next <= now + .06) {
        const duration = durations[index]
        if (duration > 0) voice.playAt([midi], next, duration * secondsPerBeat, .65)
        next += Math.abs(duration) * secondsPerBeat
        index = (index + 1) % durations.length
      }
    }
    timer = setInterval(schedule, 25)
    schedule()
  }

  return {start, stop}
}
