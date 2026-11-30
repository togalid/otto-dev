/**
 * Keeps bar starts on the audio clock while reserving each bar shortly before its onset.
 * On a late timer wake-up, resume at the same bar without firing expired events.
 * @param {BaseAudioContext} context
 * @param {()=>number} barCount
 * @param {(bar:number,time:number)=>number} scheduleBar returns seconds per beat for the reserved bar.
 */
export function startLabBarClock(context, barCount, scheduleBar) {
  let next = context.currentTime + .04
  let bar = 0

  function tick() {
    const now = context.currentTime
    if (next > now + .05) return
    if (next < now) next = now + .02
    const count = barCount()
    bar %= count
    next += 4 * scheduleBar(bar, next)
    bar = (bar + 1) % count
  }

  tick()
  const timer = setInterval(tick, 20)
  return () => clearInterval(timer)
}
