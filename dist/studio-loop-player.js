import { swungBassBeat } from './groove.js'
import { Instrument } from './audio.js'
import { playSketchDrum } from './rhythm.js'
import { loopNotes, loopTracks } from './studio-loop-patterns.js'

/** @typedef {{voice:number, pattern:number, rhythm:number[]|null, volume:number, colour:number}} LoopPart */


/** @param {() => {parts:LoopPart[], bars:number,bpm:number,key:number,harmony:number,swing:boolean}} read
 * @param {(bar:number) => void} position */
export function createStudioLoopPlayer(read, position) {
  const instruments = Array.from({length:3}, () => new Instrument())
  /** @type {{gain:GainNode, filter:BiquadFilterNode}[]} */
  let drums = []
  /** @type {Set<AudioScheduledSourceNode>} */
  const sources = new Set()
  /** @type {ReturnType<typeof setInterval>|undefined} */
  let timer
  let generation = 0

  function stop() {
    generation++
    clearInterval(timer)
    timer = undefined
    instruments.forEach(instrument => instrument.silence())
    for (const source of sources) source.stop()
    sources.clear()
    for (const {gain,filter} of drums) {
      gain.disconnect()
      filter.disconnect()
    }
    drums = []
    position(-1)
  }

  async function start() {
    const request = ++generation
    await Promise.all(instruments.map(instrument => instrument.ready()))
    if (request !== generation) return
    const ctx = instruments[0].context
    if (!ctx) throw new Error('音声を開始できませんでした。')
    drums = [0,1,2].map(() => {
      const gain = ctx.createGain()
      const filter = ctx.createBiquadFilter()
      filter.type = 'lowpass'
      filter.connect(gain).connect(ctx.destination)
      return {gain,filter}
    })
    let time = ctx.currentTime + .06
    let previousBar = -1
    let audibleBar = -1
    let boundary = Infinity
    /** @type {{time:number, play:()=>void}[]} */
    let events = []

    function tick() {
      if (!ctx || ctx.state !== 'running') return
      const now = ctx.currentTime
      if (now >= boundary) {
        position(audibleBar)
        boundary = Infinity
      }
      if (time <= now + .08) {
        if (time < now - .08) time = now + .03
        const start = time
        const {parts,bars,bpm,key,harmony,swing} = read()
        const quarter = 60 / bpm
        const bar = (previousBar + 1) % bars
        previousBar = bar
        audibleBar = bar
        boundary = start
        time += 4 * quarter
        parts.forEach((state,row) => {
          const part = {...state}
          const track = loopTracks[row]
          const rhythm = part.rhythm ?? track.patterns[part.pattern].rhythm
          for (const note of loopNotes(row,part.pattern,harmony,bar,rhythm,key)) {
            const beat = swing ? swungBassBeat(note.beat * 2, 100) : note.beat
            const end = note.beat + note.duration
            const duration = (swing ? swungBassBeat(end * 2, 100) : end) - beat
            const when = start + beat * quarter
            events.push({time:when, play:() => {
              const instrument = instruments[row]
              if (instrument) {
                instrument.setTimbre(track.voices[part.voice])
                instrument.setVolume(part.volume * (row === 0 ? .64 : .8))
                instrument.setFilterControl('cutoff',500 + part.colour * 11500)
                instrument.playAt(note.pitches,when,duration * quarter * .85,.85)
              } else {
                const {gain,filter} = drums[row - 3]
                gain.gain.setValueAtTime(part.volume,when)
                filter.frequency.setValueAtTime([12000,4500,2200][part.voice] * (.35 + part.colour * .65),when)
                playSketchDrum(ctx,filter,[2,1,0][row-3],when,quarter,note.emphasis ? .9 : .62,source => {
                  sources.add(source)
                  source.addEventListener('ended',() => { sources.delete(source) },{once:true})
                })
              }
            }})
          }
        })
        events.sort((a,b) => a.time-b.time)
      }
      while (events.length && events[0].time <= now + .08) {
        const event = events.shift()
        if (event && event.time >= now - .03) event.play()
      }
    }

    timer = setInterval(tick,20)
    tick()
  }

  return {start,stop}
}
