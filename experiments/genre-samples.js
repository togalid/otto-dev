import { setLabBassTone, labDanceMix, labDrumBaseVolume } from './lab-bass-tone.js'
import { chorusPreset, chorusPitches, chorusVolume } from './lab-chorus.js'
import { createBackingEffects } from './backing-effects.js'
import { partMeter } from '../dist/tone-engine.js'
import { audioContext, Instrument } from '../dist/audio.js'
import { BassSynth } from '../dist/groove.js'
import { DrumSynth } from '../dist/rhythm.js'
import { sampledKits, loadLabDrumSamples } from './lab-drum-samples.js'
import { isSampledLabLead, sampledLabLead, createRecordedGuitarAmp, drivenGuitar, playGuitarStroke, sampledBass, sampledBacking } from './lab-sampled-voices.js'
import { isGuitarVoice, isKitHit, layeredGuitarEvents, stringEvents } from './lab-band-parts.js'
import {bassBarEvents, compingEvent, drumEvent, melodyGate} from './lab-bar-events.js'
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
export function createGenreBand(onState) {
  const melody = new Instrument()
  const chorus = new Instrument('melody')
  chorus.polyphonic = true
  chorus.setVolume(chorusVolume)
  const drums = new DrumSynth(new Instrument())
  const percussion = new DrumSynth(new Instrument())
  percussion.timbre = 'electronic'
  const bass = new BassSynth(drums.instrument)
  const keys = new Instrument()
  keys.polyphonic = true
  const strings = new Instrument('chord')
  strings.polyphonic = true
  strings.setVolume(.52)
  /** @type {Map<string,ReturnType<typeof sampledBacking>>} */
  const samplers = new Map()
  /** @type {Map<string, Promise<Map<number,AudioBuffer>>>} */
  const kits = new Map()
  /** @type {ReturnType<typeof createBackingEffects> | undefined} */
  let backingEffects
  /** @type {ReturnType<typeof createBackingEffects> | undefined} */
  let melodyEffects
  /** @type {ReturnType<typeof createRecordedGuitarAmp> | undefined} */
  let guitarAmp
  let generation = 0

  function stop() {
    generation++
    backingEffects?.active(false)
    melodyEffects?.active(false)
    keys.silence()
    strings.silence()
    guitarAmp?.silence()
    samplers.forEach(player => player.silence())
    melody.silence()
    chorus.silence()
    bass.silence()
    drums.silence()
    percussion.silence()
    onState('idle')
  }

  /** @param {string} reportId */
  async function prepare(reportId, guitarSound = 'double') {
    stop()
    if (!genreSamples[reportId]) return
    const request = generation
    onState('loading')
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
    const authored = isResearchStyle(style) ? researchStyles[style].pattern : undefined
    const changes = authored?.chordChanges
    const stringsByBar = authored?.stringsByBar
    if (stringsByBar) strings.setTimbre('strings')
    const mix = labDanceMix[style]
    const seconds = 60 / pattern.bpm
    melodyEffects ??= createBackingEffects(context, partMeter(context,'melody'))
    backingEffects ??= createBackingEffects(context, partMeter(context,'chord'))
    melodyEffects.set({comp:false, drive:false, delay:!!mix?.leadDelay, reverb:!!mix?.leadReverb,
      delayMix:mix?.leadDelay, reverbMix:mix?.leadReverb})
    backingEffects.set({comp:false, drive:!!mix?.backingDrive || drivenGuitar(style),
      delay:!!mix?.backingDelay, reverb:!!mix?.backingReverb, delayMix:mix?.backingDelay, reverbMix:mix?.backingReverb})
    melodyEffects.tempo(seconds)
    backingEffects.tempo(seconds)
    melody.output = melodyEffects.input
    keys.output = backingEffects.input
    const sampledLead = isSampledLabLead(voices.voice)
    const leadKey = 'lead/' + voices.voice
    if (sampledLead && !samplers.has(leadKey)) samplers.set(leadKey, sampledLabLead(context, voices.voice, melodyEffects.input))
    const lead = sampledLead ? samplers.get(leadKey) : melody
    melody.supersawSpread = mix?.spread ?? 15
    if (!sampledLead) melody.setTimbre(voices.voice)
    const backingId = voices.backing
    const guitar = isGuitarVoice(backingId)
    const ampEnabled = style === 'melodic-punk' && guitarSound !== 'room'
    if (ampEnabled) guitarAmp ??= createRecordedGuitarAmp(context, backingEffects.input)
    const amp = ampEnabled ? guitarAmp : undefined
    const double = guitarSound === 'double'
    const backingKey = backingId
    if (!amp && (guitar || backingId === 'salamander' || backingId === 'akwf') && !samplers.has(backingKey)) {
      samplers.set(backingKey, sampledBacking(context, backingId, backingEffects.input))
    }
    const extraGuitar = isResearchStyle(style) ? researchStyles[style].pattern.guitar : undefined
    const guitarKey = extraGuitar ? 'guitar/' + extraGuitar.voice : ''
    if (extraGuitar && !samplers.has(guitarKey)) {
      samplers.set(guitarKey, sampledBacking(context, extraGuitar.voice, backingEffects.input))
    }
    const guitarPlayer = samplers.get(guitarKey)
    const backingFeel = voices.backingFeel === 'follow' ? voices.drumFeel : voices.backingFeel
    const sampledKeys = amp?.recorded ?? samplers.get(backingKey)
    const backing = sampledKeys ?? keys
    if (backing === keys) keys.setTimbre(backingId)
    bass.timbre = voices.bass === 'synth' ? 'synth' : 'electric'
    bass.toneEdited = false
    if (bass.timbre === 'synth') setLabBassTone(bass, style)
    if (voices.bass !== 'electric' && voices.bass !== 'synth' && !samplers.has(voices.bass)) {
      samplers.set(voices.bass, sampledBass(context, voices.bass, partMeter(context,'bass')))
    }
    const bassPlayer = samplers.get(voices.bass)
    bassPlayer?.setLevel(mix?.bassLevel ?? 1)
    const kit = voices.drums
    const sampledKit = sampledKits.find(item => item.id === kit)
    if (sampledKit && !kits.has(kit)) {
      kits.set(kit, loadLabDrumSamples(context, sampledKit.directory ?? 'live-drums/' + kit).catch(error => {
        kits.delete(kit)
        throw error
      }))
    }
    const hasPercussion = isResearchStyle(style) && researchStyles[style].pattern.percussionByBar?.some(hits => hits.length)
    const [samples] = await Promise.all([kits.get(kit), lead?.ready(), drums.instrument.ready(), hasPercussion ? percussion.instrument.ready() : undefined, backing.ready(), double ? amp?.second.ready() : undefined, guitarPlayer?.ready(), stringsByBar ? strings.ready() : undefined, bassPlayer?.ready(), choir ? chorus.ready() : undefined])
    if (request !== generation) return
    melodyEffects.active(true)
    backingEffects.active(true)
    drums.setVolume(labDrumBaseVolume(style, kit))
    drums.samplesEnabled = !!samples
    if (samples) drums.samples = samples
    else drums.timbre = kit
    drums.quarterSeconds = seconds
    /** @param {number} bar @param {number} next @param {number} seconds
     * @param {{notes:{beat:number,midi:number|null,length:number}[],root:number,upper:number[],nextRoot:number}} [lesson] */
    function playBar(bar, next, seconds, lesson) {
      const following = (bar + 1) % pattern.melody.length
      const chord = lesson ? {root:lesson.root, notes:lesson.upper} : {root:pattern.roots[bar], notes:pattern.chords[bar]}
      const changesInBar = lesson ? undefined : changes?.filter(change => change.bar === bar)
      /** @param {number} beat */
      const harmony = beat => changesInBar?.filter(change => change.beat <= beat).at(-1) ?? chord
      const wide = double
      amp?.position(next, wide)
      const drumHits = styleDrums(pattern, touhou, bar)
      const phrase = lesson ? lesson.notes.flatMap(n => n.midi === null ? [] : [/** @type {import('./lab-phrase-arrange.js').Note} */ ([n.beat,n.midi,n.length,false,.85])]) : pattern.melody[bar]
      for (const [beat, pitch, length, , velocity] of phrase) {
        const time = next + beat * seconds
        const gate = melodyGate(length, !!authored?.fixedMelody) * seconds
        lead?.playAt([pitch], time, gate, velocity)
        if (choir) {
          const chord = harmony(beat)
          const pitches = chorusPitches(choir, '0', bar, beat, pitch, length, [chord.root, ...chord.notes])
          if (pitches.length) chorus.playAt(pitches, time, gate, (velocity ?? .85) * (choir.velocityScale ?? .8))
        }
      }
      const backingEvents = styleBacking(lesson && authored?.backingNotesByBar ? {...pattern,backingNotesByBar:undefined} : pattern, touhou, harmony, bar).map(compingEvent(backingFeel))
      for (const {stroke, beat, sourceBeat, length, velocity:level, notes} of backingEvents) {
        const time = next + beat * seconds
        if (guitar) {
          const player = sampledKeys
          if (player) playGuitarStroke(player, backingId, style, notes, stroke, time, length * seconds, level, true, undefined, harmony(sourceBeat).notes)
          if (amp && wide && length * seconds >= .09) {
            playGuitarStroke(amp.second, 'black', style, [...notes].reverse(), stroke, time + .009, length * seconds * .87, level, true, .045)
          }
        } else if (sampledKeys) sampledKeys.playAt(notes, time, length * seconds, level, {release:mix?.backingRelease})
        else keys.playAt(notes, time, length * seconds, level)
      }
      if (stringsByBar) {
        for (const event of stringEvents(stringsByBar, bar, harmony)) {
          strings.playAt(event.notes, next + event.beat * seconds, event.length * seconds, event.velocity)
        }
      }
      if (extraGuitar && guitarPlayer) {
        const guitarEvents = layeredGuitarEvents(extraGuitar, bar, harmony).map(compingEvent(backingFeel))
        for (const {stroke, notes, beat, length, velocity} of guitarEvents) {
          playGuitarStroke(guitarPlayer, extraGuitar.voice, style, notes, stroke,
            next + beat * seconds, length * seconds, velocity, true, extraGuitar.release ?? .045)
        }
      }
      const bassLine = styleBass(pattern, style, bar, harmony, lesson?.nextRoot ?? pattern.roots[following])
      const bassFeel = voices.bassFeel === 'follow' ? voices.drumFeel : voices.bassFeel
      for (const {pitch, beat, duration:length, velocity, slideFrom} of bassBarEvents(bassLine, drumHits, bassFeel)) {
        const time = next + beat * seconds
        if (bassPlayer) bassPlayer.playAt([pitch], time, length * seconds, velocity, {release:mix?.bassRelease})
        else bass.playAt(pitch, time, length * seconds, velocity, slideFrom)
      }
      for (const {beat, sound, velocity, duration, pitch} of drumHits.map(drumEvent(voices.drumFeel))) {
        const performer = isKitHit(sound) ? drums : percussion
        performer.hitAt(sound, next + beat * seconds, velocity, duration, pitch)
      }
    }
    return {playBar, seconds, bars:pattern.melody.length, context}
  }
  return {prepare,stop}
}

/** @param {(state:PreviewState)=>void} onState */
export function createGenrePreview(onState) {
  const band = createGenreBand(onState)
  /** @type {ReturnType<typeof setInterval> | undefined} */
  let timer
  let generation = 0
  function stop() {
    generation++
    clearInterval(timer)
    band.stop()
  }
  /** @param {string} id */
  async function play(id, guitarSound = 'room') {
    stop()
    const request = generation
    try {
      const player = await band.prepare(id, guitarSound)
      if (!player || request !== generation) return
      let bar = 0
      let next = player.context.currentTime + .04
      function schedule() {
        if (!player || next > player.context.currentTime + .1) return
        next = Math.max(next, player.context.currentTime + .01)
        player.playBar(bar, next, player.seconds)
        next += player.seconds * 4
        bar = (bar + 1) % player.bars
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
  return {play,stop}
}
