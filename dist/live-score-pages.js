/** @param {readonly number[][]} otto @param {readonly number[][]} user @param {number} offset @param {number} barTicks */
export function liveScorePages(otto, user, offset, barTicks) {
  /** @param {readonly number[][]} part */
  const bars = part => new Set(part.flatMap(([tick,duration]) => {
    const first = Math.floor((tick + offset) / barTicks)
    const last = Math.floor((tick + offset + Math.max(1,duration) - 1) / barTicks)
    return Array.from({length:last-first+1}, (_, i) => first+i)
  }))
  const a = bars(otto), b = bars(user)
  const first = Math.floor(offset / barTicks)
  const last = Math.max(first, ...a, ...b)
  const restarts = [...a].filter(bar => {
    if (a.has(bar-1) || b.has(bar-1)) return false
    let previous = bar-1
    while (previous >= first && !a.has(previous) && !b.has(previous)) previous--
    return b.has(previous) && !a.has(previous)
  }).sort((x,y)=>x-y)
  const pages = [first]
  while (pages[pages.length-1] + 4 <= last) {
    const start = pages[pages.length-1]
    const next = start + 4
    const restart = restarts.find(bar => bar > start && bar <= next + 1)
      ?? (a.has(next) || b.has(next) ? undefined : restarts.find(bar => bar > next && ![...a,...b].some(occupied => occupied >= next && occupied < bar)))
    pages.push(restart ?? next)
  }
  return pages
}

/** @param {readonly number[]} pages @param {number} bar */
export function liveScorePageAt(pages, bar) {
  let index = 0
  while (index + 1 < pages.length && pages[index + 1] <= bar) index++
  return index
}
