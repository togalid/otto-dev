import { chorusPreset, chorusPitches, chorusVolume } from './lab-chorus.js'
import { createBackingEffects } from './backing-effects.js'
import { audioContext, Instrument } from '../dist/audio.js'
import { BassSynth } from '../dist/groove.js'
import { DrumSynth } from '../dist/rhythm.js'
import { sampledKits, loadLabDrumSamples } from './lab-drum-samples.js'
import { drivenGuitar, playGuitarStroke, sampledBass, sampledBacking } from './lab-sampled-voices.js'
import { grooveAt } from './groove-profiles.js'
import { researchStyles, isResearchStyle } from './research-styles.js'
import { styleBacking, styleBass, styleDrums, touhouPattern, touhouVoices } from './lab-style-sample.js'

/** @type {Record<string,{label:string,style:string,editUrl:string,bpm:number,bars:number}>} */
export const genreSamples = {
  ...Object.fromEntries(Object.entries(researchStyles).map(([style, {title, pattern}]) => [style, {
    label:title, style, editUrl:'./composition-lab.html?sample=' + style + '#idea-d',
    bpm:pattern.bpm, bars:pattern.melody.length,
  }])),
  'touhou-early-windows': {
    label:'東方', style:'touhou', editUrl:'./composition-lab.html?sample=touhou#idea-d',
    bpm:touhouPattern.bpm, bars:touhouPattern.melody.length,
  },
}

/** @typedef {'idle'|'loading'|'playing'|'blocked'|'error'} PreviewState */
/** @param {(state:PreviewState)=>void} onState */
export function createGenrePreview(onState) {
  const melody = new Instrument()
  const chorus = new Instrument()
  chorus.polyphonic = true
  chorus.setVolume(chorusVolume)
  const drums = new DrumSynth(new Instrument())
  const bass = new BassSynth(drums.instrument)
  const keys = new Instrument()
  keys.polyphonic = true
  /** @type {Map<string,ReturnType<typeof sampledBacking>>} */
  const samplers = new Map()
  /** @type {Map<string, Promise<Map<number,AudioBuffer>>>} */
  const kits = new Map()
  /** @type {ReturnType<typeof setInterval> | undefined} */
  let timer
  /** @type {ReturnType<typeof createBackingEffects> | undefined} */
  let guitarEffects
  let generation = 0

  function stop() {
    generation++
    clearInterval(timer)
    guitarEffects?.active(false)
    keys.silence()
    samplers.forEach(player => player.silence())
    melody.silence()
    chorus.silence()
    bass.silence()
    drums.silence()
    onState('idle')
  }

  /** @param {string} reportId */
  async function play(reportId) {
    stop()
    if (!genreSamples[reportId]) return
    const request = generation
    onState('loading')
    try {
      const context = audioContext()
      if (context.state !== 'running') {
        // A browser may leave resume() pending for the first user gesture.
        const resume = context.resume()
        if (!navigator.userActivation?.isActive) onState('blocked')
        await resume
      }
      if (request !== generation) return
      onState('loading')
      const style = genreSamples[reportId].style
      const touhou = style === 'touhou'
      const choir = chorusPreset(style)
      if (choir) chorus.setTimbre(choir.voice)
      const {pattern, voices} = isResearchStyle(style) ? researchStyles[style] : {pattern:touhouPattern, voices:touhouVoices}
      const pianoLead = voices.voice === 'salamander'
      if (pianoLead && !samplers.has('melody-piano')) samplers.set('melody-piano', sampledBacking(context, 'salamander'))
      const lead = pianoLead ? samplers.get('melody-piano') : melody
      if (!pianoLead) melody.setTimbre(voices.voice)
      const backingId = voices.backing
      const guitar = backingId === 'black' || backingId === 'green'
      const driven = drivenGuitar(style)
      if (driven) {
        guitarEffects ??= createBackingEffects(context)
        guitarEffects.set({drive:true, comp:false, delay:false, reverb:false})
      }
      const backingKey = driven ? 'drive-' + backingId : backingId
      if ((guitar || backingId === 'salamander' || backingId === 'akwf') && !samplers.has(backingKey)) {
        samplers.set(backingKey, sampledBacking(context, backingId, driven ? guitarEffects?.input : undefined))
      }
      const backing = samplers.get(backingKey) ?? keys
      if (backing === keys) keys.setTimbre(backingId)
      if (voices.bass !== 'electric' && !samplers.has(voices.bass)) {
        samplers.set(voices.bass, sampledBass(context, voices.bass))
      }
      const bassPlayer = samplers.get(voices.bass)
      const kit = voices.drums
      const sampledKit = sampledKits.find(item => item.id === kit)
      if (sampledKit && !kits.has(kit)) {
        kits.set(kit, loadLabDrumSamples(context, sampledKit.directory ?? 'live-drums/' + kit).catch(error => {
          kits.delete(kit)
          throw error
        }))
      }
      const [samples] = await Promise.all([kits.get(kit), lead?.ready(), drums.instrument.ready(), backing.ready(), bassPlayer?.ready(), choir ? chorus.ready() : undefined])
      if (request !== generation) return
      guitarEffects?.active(driven)
      drums.setVolume(kit === 'house-core' ? .74 : .35)
      drums.samplesEnabled = !!samples
      if (samples) drums.samples = samples
      else drums.timbre = kit
      const seconds = 60 / pattern.bpm
      drums.quarterSeconds = seconds
      let bar = 0
      let next = context.currentTime + .04
      function schedule() {
        if (next > context.currentTime + .1) return
        next = Math.max(next, context.currentTime + .01)
        const following = (bar + 1) % pattern.melody.length
        const chord = {beat:0, notes:pattern.chords[bar], root:pattern.roots[bar]}
        const harmony = () => chord
        const drumHits = styleDrums(pattern, touhou, bar)
        for (const [beat, pitch, length, , velocity] of pattern.melody[bar]) {
          const time = next + beat * seconds
          const gate = length * .9 * seconds
          lead?.playAt([pitch], time, gate, velocity)
          if (choir) {
            const pitches = chorusPitches(choir, '0', bar, beat, pitch, length, [chord.root, ...chord.notes])
            if (pitches.length) chorus.playAt(pitches, time, gate, (velocity ?? .85) * .8)
          }
        }
        for (const [stroke, {beat, length, velocity, notes}] of styleBacking(pattern, touhou, harmony, bar).entries()) {
          const backingFeel = voices.backingFeel === 'follow' ? voices.drumFeel : voices.backingFeel
          const groove = grooveAt(backingFeel, 'hat', beat * 2)
          const time = next + groove.beat * seconds
          const level = Math.min(1, velocity * groove.strength)
          if (guitar) {
            const player = samplers.get(backingKey)
            if (player) playGuitarStroke(player, backingId, style, notes, stroke, time, length * seconds, level, true)
          } else backing.playAt(notes, time, length * seconds, level)
        }
        for (const [pulse, pitch, length] of styleBass(pattern, style, bar, harmony, pattern.roots[following])) {
          const followsKick = drumHits.some(hit => hit.sound === 'kick' && hit.pulse === pulse)
          const {beat, strength} = grooveAt(voices.bassFeel === 'follow' ? voices.drumFeel : voices.bassFeel, followsKick ? 'kick' : 'hat', pulse)
          const time = next + beat * seconds
          const velocity = Math.min(1, .72 * strength)
          if (bassPlayer) bassPlayer.playAt([pitch], time, length * seconds, velocity)
          else bass.playAt(pitch, time, length * seconds, velocity)
        }
        for (const hit of drumHits) {
          const {beat, strength} = grooveAt(voices.drumFeel, hit.sound, hit.pulse)
          drums.hitAt(hit.sound, next + beat * seconds, hit.velocity * strength, hit.duration)
        }
        next += seconds * 4
        bar = following
      }
      schedule()
      timer = setInterval(schedule, 30)
      onState('playing')
    } catch (error) {
      if (request !== generation) return
      stop()
      onState(error instanceof DOMException && error.name === 'NotAllowedError' ? 'blocked' : 'error')
    }
  }
  window.addEventListener('pagehide', stop)
  return {play, stop}
}
