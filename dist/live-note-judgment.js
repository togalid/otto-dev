/** @param {readonly number[][]} notes @param {number} pitch @param {number} tick @param {ReadonlySet<number>} hits @param {number} windowTicks @param {(tick:number)=>number} atSongTick */
export function nearestLiveNote(notes, pitch, tick, hits, windowTicks, atSongTick) {
  let closest = -1
  let distance = windowTicks
  notes.forEach(([start, , target], index) => {
    const delta = Math.abs(atSongTick(start) - tick)
    if (target % 12 === pitch % 12 && !hits.has(index) && delta < distance) {
      closest = index
      distance = delta
    }
  })
  return closest
}
