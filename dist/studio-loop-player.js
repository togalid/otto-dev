import { loadUtauSamples, renderVoicevox, singingNotes, utauVoice, voicevoxVoice } from './studio-loop-singing.js'
import { renderPhysiGuitarBass } from './physiguitar-bass.js'
import { swungBassBeat } from './groove.js'
import { Instrument } from './audio.js'
import { playSketchDrum } from './rhythm.js'
import { loopNotes, loopTracks } from './studio-loop-patterns.js'

/** @typedef {{voice:number, pattern:number, rhythm:number[]|null, volume:number, colour:number}} LoopPart */


/** @typedef {{parts:LoopPart[],bars:number,bpm:number,key:number,harmony:number,swing:boolean,lyrics:string,voicevoxStyle:number|null,utauFiles:File[],utauPitch:number,pianoSettings:import('./faust-stk-piano.js').PianoSettings,bassModel:import('./physiguitar-bass.js').BassModel,piano:Awaited<ReturnType<typeof import('./faust-stk-piano.js').loadFaustPiano>>|null}} LoopSettings */

/** @param {() => LoopSettings} read
 * @param {(bar:number) => void} position
 * @param {() => void} onError */
export function createStudioLoopPlayer(read, position, onError) {
  const instruments = Array.from({length:3}, () => new Instrument())
  /** @type {{gain:GainNode, filter:BiquadFilterNode}[]} */
  let drums = []
  /** @type {GainNode|undefined} */
  let sampleOutput
  /** @type {Set<AudioScheduledSourceNode>} */
  const sources = new Set()
  /** @type {ReturnType<typeof setInterval>|undefined} */
  let timer
  let generation = 0
  /** @type {AbortController|undefined} */
  let pending

  function stop() {
    generation++
    pending?.abort()
    pending = undefined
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
    sampleOutput?.disconnect()
    sampleOutput = undefined
    position(-1)
  }

  async function start() {
    const request = ++generation
    await Promise.all(instruments.map(instrument => instrument.ready()))
    if (request !== generation) return
    const context = instruments[0].context
    if (!context) throw new Error('音声を開始できませんでした。')
    const ctx = context
    const settings = read()
    const mode = settings.parts[1].voice
    const singing = mode === voicevoxVoice || mode === utauVoice
    const notes = singing ? singingNotes(settings) : []
    if (singing && !notes.length) throw new Error('メロディに音符を追加してください。')
    const controller = new AbortController()
    pending = controller
    const vocal = mode === voicevoxVoice
      ? await renderVoicevox(notes,settings.bars*240/settings.bpm,controller.signal,settings.voicevoxStyle) : null
    const vocalBuffer = vocal ? await ctx.decodeAudioData(vocal.wav) : null
    const utau = mode === utauVoice
      ? await loadUtauSamples(ctx,settings.utauFiles,notes.map(note=>note.lyric)) : null
    if (request !== generation) return
    pending = undefined
    drums = [0,1,2].map(() => {
      const gain = ctx.createGain()
      const filter = ctx.createBiquadFilter()
      filter.type = 'lowpass'
      filter.connect(gain).connect(ctx.destination)
      return {gain,filter}
    })
    const sampleOutputBus = ctx.createGain()
    sampleOutputBus.connect(ctx.destination)
    sampleOutput = sampleOutputBus
    /** @type {Map<string, AudioBuffer>} */
    const renderedNotes = new Map()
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
        const {parts,bars,bpm,key,harmony,swing,bassModel,piano,pianoSettings} = read()
        const quarter = 60 / bpm
        const bar = (previousBar + 1) % bars
        previousBar = bar
        audibleBar = bar
        boundary = start
        time += 4 * quarter
        if (vocalBuffer && vocal) {
          const offset = vocal.offset + bar*4*quarter
          const duration = Math.min(4*quarter,vocalBuffer.duration-offset)
          if (duration > 0) events.push({time:start,play:()=>{
            playSample(vocalBuffer,start,duration,offset,1,parts[1].volume*.75)
          }})
        }
        if (utau) {
          const barStart = bar*4*quarter
          for (const note of notes) {
            if (note.start < barStart-1e-7 || note.start >= barStart+4*quarter-1e-7) continue
            const sample = utau.get(note.lyric)
            if (!sample) continue
            const rate = 2 ** ((note.pitch-settings.utauPitch)/12)
            const when = start+note.start-barStart
            const length = Math.min(sample.end-sample.start,(note.end-note.start)*rate)
            events.push({time:when,play:()=>{
              playSample(sample.buffer,when,length,sample.start,rate,parts[1].volume*.65,.012)
            }})
          }
        }
        parts.forEach((state,row) => {
          if (singing && row === 1) return
          const part = {...state}
          const track = loopTracks[row]
          const rhythm = part.rhythm ?? track.patterns[part.pattern].rhythm
          for (const note of loopNotes(row,part.pattern,harmony,bar,rhythm,key)) {
            const beat = swing ? swungBassBeat(note.beat * 2, 100) : note.beat
            const end = note.beat + note.duration
            const duration = (swing ? swungBassBeat(end * 2, 100) : end) - beat
            const when = start + beat * quarter
            if (row === 0 && piano && part.voice === track.voices.length) {
              const ticks = Math.max(1,Math.round(duration*480*.85))
              const tone = Math.round(part.colour*20)/20
              const velocity = note.emphasis ? .8 : .6
              const level = part.volume*.55/Math.sqrt(note.pitches.length)
              for (const pitch of note.pitches) {
                const id = [row,pitch,ticks,bpm,tone,velocity,JSON.stringify(pianoSettings)].join(':')
                const sample = sampleBuffer(id,()=>piano(pitch,ticks/480*quarter,tone,velocity,pianoSettings))
                events.push({time:when,play:()=>playSample(sample,when,sample.duration,0,1,level)})
              }
              continue
            }
            const pitch = note.pitches[0]
            const customVoice = row === 2 && part.voice === track.voices.length
            if (customVoice) {
              const ticks = Math.max(1, Math.round(duration * 480 * .92))
              const tone = Math.round(part.colour * 20) / 20
              const id = [row,pitch,ticks,bpm,tone,JSON.stringify(bassModel)].join(':')
              const sample = sampleBuffer(id,()=>renderPhysiGuitarBass(pitch - 24,ticks / 480 * quarter,tone,bassModel))
              const level = part.volume * (note.emphasis ? .48 : .39)
              events.push({time:when,play:()=>playSample(sample,when,sample.duration,0,1,level)})
              continue
            }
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

    /** @param {string} id @param {()=>{samples:Float32Array,sampleRate:number}} render */
    function sampleBuffer(id,render) {
      const cached = renderedNotes.get(id)
      if (cached) return cached
      const {samples,sampleRate} = render()
      const buffer = ctx.createBuffer(1,samples.length,sampleRate)
      buffer.copyToChannel(new Float32Array(samples),0)
      if (renderedNotes.size >= 64) {
        const oldest = renderedNotes.keys().next().value
        if (oldest !== undefined) renderedNotes.delete(oldest)
      }
      renderedNotes.set(id,buffer)
      return buffer
    }

    /** @param {AudioBuffer} buffer @param {number} when @param {number} length
     * @param {number} offset @param {number} rate @param {number} level @param {number} [fade] */
    function playSample(buffer,when,length,offset,rate,level,fade=0) {
      const voice = ctx.createBufferSource()
      const gain = ctx.createGain()
      const end = when+length/rate
      voice.buffer = buffer
      voice.playbackRate.value = rate
      gain.gain.setValueAtTime(level,when)
      if (fade) {
        gain.gain.setValueAtTime(level,Math.max(when,end-fade))
        gain.gain.linearRampToValueAtTime(0,end)
      }
      voice.connect(gain).connect(sampleOutputBus)
      voice.start(when,offset,length)
      sources.add(voice)
      voice.addEventListener('ended',()=>{
        sources.delete(voice)
        voice.disconnect()
        gain.disconnect()
      },{once:true})
    }

    function playPending() {
      try {
        tick()
      } catch {
        onError()
      }
    }
    timer = setInterval(playPending,20)
    playPending()
  }

  return {start,stop}
}
