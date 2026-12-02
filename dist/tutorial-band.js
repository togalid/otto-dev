import {audioContext} from './audio.js'

// Desktop and the static tutorial ship the same lab renderer and recordings.
const runtime = './research-audio/genre-samples.js'
/** @typedef {ReturnType<typeof import('../experiments/genre-samples.js').createGenreBand>} Band */
/** @typedef {import('./composition-accompaniment.js').PhraseNote} Note */
export function tutorialBand() {
  /** @type {Band | undefined} */
  let band
  let version = 0
  function stop() {
    version++
    band?.stop()
  }
  /** @param {string} id @param {readonly Note[]} melody @param {readonly {root:number,upper:number[]}[]} chords */
  async function prepare(id, melody, chords) {
    const request = version
    const context = audioContext()
    const [module] = await Promise.all([
      /** @type {Promise<typeof import('../experiments/genre-samples.js')>} */ (import(runtime)),
      context.state === 'running' ? undefined : context.resume(),
    ])
    if (request !== version) return
    band ??= module.createGenreBand(() => {})
    const player = await band.prepare(id)
    if (request !== version) return
    if (!player) throw new Error('Genre unavailable')
    const bars = chords.map((chord,i) => ({...chord,nextRoot:chords[(i+1)%chords.length].root,
      notes:melody.filter(n=>Math.floor(n.beat/4)===i).map(n=>({...n,beat:n.beat%4}))}))
    return {...player, schedule(/** @type {number} */ bar, /** @type {number} */ time) {
      player.playBar(bar%player.bars,time,player.seconds,bars[bar%bars.length])
    }}
  }
  return {prepare,stop}
}
