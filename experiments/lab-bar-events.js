import {grooveAt} from './groove-profiles.js'

/** @typedef {{beat:number,length:number,velocity:number,notes:number[]}} BarCompingNote */
/** @typedef {{pulse:number,sound:string,velocity?:number,duration?:number,pitch?:number}} BarDrumHit */

/** @param {number} length @param {boolean} sustain */
export const melodyGate = (length, sustain) => length * (sustain ? 1 : .9)

/** @param {string} feel @param {{beat:number}[]} chords */
export function compingEvent(feel, chords = []) {
  /** @param {BarCompingNote} event @param {number} stroke */
  return (event, stroke) => {
    const {beat, strength} = grooveAt(feel, 'hat', event.beat * 2)
    const boundary = chords.find(chord => chord.beat > event.beat)?.beat ?? (chords.length ? 4 : Infinity)
    return {...event, beat, sourceBeat:event.beat, stroke, length:Math.min(event.length, boundary - event.beat),
      velocity:Math.min(1, event.velocity * strength)}
  }
}

/** @param {number[][]} notes @param {BarDrumHit[]} drumHits @param {string} feel @param {{beat:number}[]} chords */
export function bassBarEvents(notes, drumHits, feel, chords = []) {
  return notes.map(([pulse, pitch, duration, level = .72, slideFrom]) => {
    const kick = drumHits.some(hit => hit.sound === 'kick' && hit.pulse === pulse)
    const {beat, strength} = grooveAt(feel, kick ? 'kick' : 'hat', pulse)
    const boundary = chords.find(chord => chord.beat * 2 > pulse)?.beat ?? (chords.length ? 4 : Infinity)
    return {beat, pitch, duration:Math.min(duration, boundary - pulse / 2), velocity:Math.min(1, level * strength), slideFrom}
  })
}

/** @param {string} feel */
export function drumEvent(feel) {
  /** @param {BarDrumHit} hit */
  return hit => {
    const {beat, strength} = grooveAt(feel, hit.sound, hit.pulse)
    return {...hit, beat, velocity:(hit.velocity ?? .6) * strength}
  }
}
