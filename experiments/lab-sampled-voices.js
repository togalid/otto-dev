import { createSalamanderPreview } from './salamander-preview.js'

/** @param {AudioContext} context @param {string} id @param {AudioNode} [output] */
export function sampledBacking(context, id, output) {
  const guitarFiles = new Map([[57,'a3'], [60,'c4'], [64,'e4'], [67,'g4']].map(([pitch, note]) =>
    [Number(pitch), `./samples/backing-guitar/${id}/${note}.wav`]))
  return id === 'salamander' ? createSalamanderPreview(context, undefined, undefined, output)
    : id === 'akwf'
      ? createSalamanderPreview(context, new Map([55, 60, 65, 70].map(pitch => [pitch, `./samples/akwf/${pitch}.mp3`])), .19, output)
      : createSalamanderPreview(context, guitarFiles, .19, output)
}

/** @param {AudioContext} context @param {string} id */
export function sampledBass(context, id) {
  const files = id === 'akwf-sub'
    ? new Map([36, 41, 46, 51].map(pitch => [pitch, `./samples/akwf-bass/${pitch}.wav`]))
    : new Map([[36,'./samples/big-little-bass/c2.wav'], [40,'./samples/big-little-bass/e2.wav'],
      [43,'./samples/big-little-bass/g2.wav'], [45,'./samples/big-little-bass/a2.wav']])
  return createSalamanderPreview(context, files, id === 'akwf-sub' ? .3 : .32)
}

/** @param {string|null} style */
export const drivenGuitar = style => style === 'mixture-rock' || style === 'seishun-punk'

/** @param {ReturnType<typeof sampledBacking>} player @param {string} guitar @param {string|null} style @param {number[]} notes @param {number} stroke @param {number} time @param {number} duration @param {number} velocity @param {boolean} sustain */
export function playGuitarStroke(player, guitar, style, notes, stroke, time, duration, velocity, sustain) {
  // The Black multisamples have a quiet ~21 ms lead-in before the pick transient.
  const tight = style === 'mixture-rock'
  const offset = tight && guitar === 'black' ? .018 : 0
  const spread = tight ? .003 : .012
  const strings = stroke % 2 ? [...notes].reverse() : notes
  strings.forEach((note, i) => player.playAt([note], time + i * spread,
    sustain ? duration : Math.min(.16, duration), velocity, {offset, release:tight && duration < .3 ? .035 : .16}))
}
