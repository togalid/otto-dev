/** @type {Record<string, {waveform:string, cutoff:number, q:number, envelope:number, decay:number, sub:number, rate?:number, sweep?:number, resonanceDepth?:number}>} */
const bassTones = {
  'bristol-trip-hop': {waveform:'triangle', cutoff:230, q:.85, envelope:.56, decay:.14, sub:.24},
  'japanese-rap-2000s': {waveform:'triangle', cutoff:340, q:1.1, envelope:.78, decay:.10, sub:.20},
  chiptune: {waveform:'triangle', cutoff:560, q:.8, envelope:.35, decay:.045, sub:0},
  'vtuber-original-pop': {waveform:'triangle', cutoff:470, q:1.2, envelope:.9, decay:.08, sub:.18},
  'hi-tech-full-on': {waveform:'sawtooth', cutoff:235, q:3.4, envelope:2, decay:.032, sub:.27},
  'japanese-dancehall-reggae': {waveform:'triangle', cutoff:190, q:.8, envelope:.45, decay:.22, sub:.38},
  'chicago-acid-house': {waveform:'sawtooth', cutoff:280, q:8, envelope:2.5, decay:.075, sub:.04, rate:122/60/16, sweep:110, resonanceDepth:1.8},
  'j-pop-2step': {waveform:'triangle', cutoff:290, q:1.3, envelope:.7, decay:.095, sub:.29},
  'avex-dance-pop': {waveform:'sawtooth', cutoff:395, q:1.6, envelope:1.3, decay:.061, sub:.19},
  'techno-pop-revival': {waveform:'square', cutoff:370, q:1.8, envelope:1.35, decay:.034, sub:.18},
  'japan-technopop-1980s': {waveform:'square', cutoff:420, q:1.5, envelope:1.1, decay:.030, sub:.12},
  'synth-pop-1980s': {waveform:'sawtooth', cutoff:460, q:1.6, envelope:1.2, decay:.042, sub:.18},
  'eighties-pop-funk-1980s': {waveform:'sawtooth', cutoff:460, q:2.4, envelope:2.0, decay:.038, sub:.26},
  'early-hip-hop-1980s': {waveform:'triangle', cutoff:240, q:1.0, envelope:.85, decay:.12, sub:.34},
  'japanese-piano-house': {waveform:'triangle', cutoff:360, q:1.2, envelope:.65, decay:.08, sub:.17},
  'psychedelic-trance': {waveform:'sawtooth', cutoff:220, q:5, envelope:2.2, decay:.042, sub:.32, rate:3.6, sweep:75, resonanceDepth:2.8},
  'cyber-trance': {waveform:'sawtooth', cutoff:300, q:2.2, envelope:1.8, decay:.058, sub:.24},
  'ive-game-song': {waveform:'sawtooth', cutoff:280, q:2.7, envelope:1.7, decay:.047, sub:.22},
  'akiba-denpa': {waveform:'sawtooth', cutoff:380, q:1.9, envelope:1.3, decay:.040, sub:.20},
  'hime-trance': {waveform:'square', cutoff:480, q:1.4, envelope:1.15, decay:.038, sub:.19},
  'j-core': {waveform:'sawtooth', cutoff:440, q:1.6, envelope:1.5, decay:.028, sub:.25},
  edm: {waveform:'sawtooth', cutoff:270, q:1.6, envelope:1.4, decay:.065, sub:.35},
}

export const labDanceMix = /** @type {Record<string, {drumLevel?:number, spread?:number, leadDelay?:number, leadReverb?:number, backingReverb?:number, backingDelay?:number, backingDrive?:boolean, bassLevel?:number, backingRelease?:number, bassRelease?:number}>} */ ({
  'singer-songwriter-pop-90s': {drumLevel:.85, backingReverb:.07},
  'surf-instrumental-1960s': {backingReverb:.2, backingDelay:.06, leadReverb:.21},
  'japan-band-boom-1980s': {backingDrive:true, backingReverb:.09},
  'idol-kayo': {bassLevel:.86, bassRelease:.045, backingReverb:.07},
  'melodic-punk': {backingReverb:.14, leadReverb:.10, drumLevel:.96, bassLevel:.92, bassRelease:.045},
  'neo-shibuya': {bassLevel:1.12, backingRelease:.037, bassRelease:.035},
  'chakuuta-jpop': {leadReverb:.07, backingReverb:.13},
  'theater-idol-pop': {leadReverb:.08, backingReverb:.05},
  'hi-tech-full-on': {spread:23, leadDelay:.06},
  'visual-kei-rock': {backingDrive:true, drumLevel:.94, leadDelay:.10, leadReverb:.18, backingReverb:.12},
  'shoegaze-early-1990s': {backingDrive:true, backingReverb:.24, backingDelay:.12, leadReverb:.12},
  'bristol-trip-hop': {backingDelay:.13, backingReverb:.12, leadReverb:.08},
  'grunge-1990s': {backingDrive:true},
  'guitar-rock-2000s': {backingDrive:true},
  'screen-pop-2010s': {drumLevel:.38, bassLevel:.86, leadReverb:.1, backingReverb:.08},
  'dance-rock-2010s': {drumLevel:.5, bassLevel:.94, bassRelease:.045, backingRelease:.055, backingReverb:.06},
  'net-guitar-pop-2010s': {drumLevel:.47, bassLevel:.88, bassRelease:.055, backingDrive:true, backingReverb:.1},
  'glam-rock-1970s': {backingDrive:true, leadReverb:.08},
  'punk-rock-1970s': {backingDrive:true, leadReverb:.05, bassLevel:.86, bassRelease:.035},
  'hard-rock-early-metal': {backingDrive:true, leadReverb:.07},
  'southern-rock-1970s': {leadReverb:.1},
  'west-coast-soft-rock-1970s': {leadReverb:.09, backingReverb:.08, bassLevel:.81, bassRelease:.09},
  'psychedelic-rock-1960s': {leadDelay:.21, leadReverb:.17, backingReverb:.13},
  'krautrock-1970s': {leadDelay:.14, leadReverb:.18, backingReverb:.1},
  'vocal-j-rnb': {drumLevel:.88, leadReverb:.22, leadDelay:.07, backingReverb:.16, backingDelay:.05, bassLevel:.98},
  'british-beat-1960s': {backingReverb:.10, leadReverb:.10},
  'showa-pop-1960s': {backingReverb:.14, leadReverb:.14},
  'disco-1970s': {drumLevel:.92, backingReverb:.10, leadReverb:.12},
  'new-music-folk-1970s': {backingReverb:.12, leadReverb:.12},
  'shichi-ju-kayo-1970s': {backingReverb:.12, leadReverb:.14},
  'synth-pop-1980s': {leadDelay:.10, leadReverb:.18, backingDelay:.08, backingReverb:.16},
  'eighties-pop-funk-1980s': {drumLevel:.95, leadDelay:.06, leadReverb:.14, backingReverb:.10, backingRelease:.035},
  'japanese-fusion-1980s': {drumLevel:.90, leadDelay:.06, leadReverb:.12, backingReverb:.10},
  'bossa-nova-modern-jazz-1960s': {drumLevel:.72, leadReverb:.14, backingReverb:.12},
  'early-hip-hop-1980s': {drumLevel:.94, backingReverb:.08, leadReverb:.08},
  'jpop-million-drama-1990s': {drumLevel:.90, leadDelay:.08, leadReverb:.16, backingReverb:.14},
  'anime-hero-rock-1990s': {backingDrive:true, drumLevel:.96, leadDelay:.07, leadReverb:.12, backingReverb:.08},
  'being-pop-rock': {backingDrive:true, drumLevel:.94, leadDelay:.09, leadReverb:.16, backingReverb:.12},
  'shibuya-kei': {drumLevel:.88, leadDelay:.08, leadReverb:.16, backingReverb:.16},
  'hello-project-disco': {drumLevel:.94, leadDelay:.06, leadReverb:.14, backingReverb:.10},
  'komuro-dance-pop': {spread:24, drumLevel:.94, leadDelay:.14, leadReverb:.18, backingDelay:.10, backingReverb:.14},
  'acoustic-folk-duo': {drumLevel:.78, leadReverb:.14, backingReverb:.14},
  'late-90s-j-rnb': {drumLevel:.90, leadDelay:.08, leadReverb:.20, backingReverb:.16, bassLevel:.96},
  'britpop-uk-rock-1990s': {backingDrive:true, drumLevel:.94, leadDelay:.09, leadReverb:.18, backingReverb:.14},
  'late-90s-teen-pop-1990s': {drumLevel:.94, leadDelay:.08, leadReverb:.18, backingReverb:.14, bassLevel:.96},
  'big-beat-electronica-1990s': {spread:26, backingDrive:true, drumLevel:.98, leadDelay:.10, leadReverb:.12, backingReverb:.08, bassLevel:.98},
  'late-90s-j-idol-pop-1990s': {drumLevel:.94, leadDelay:.07, leadReverb:.15, backingReverb:.12},
  'yakousei-net-pop-2020s': {drumLevel:.84, leadDelay:.08, leadReverb:.14, backingReverb:0, backingRelease:.015, bassLevel:.96, bassRelease:.028},
  'streaming-jpop-2020s': {drumLevel:.82, leadDelay:.08, leadReverb:.16, backingReverb:.14},
  'kpop-y2k-garage-2020s': {drumLevel:.76, leadDelay:.10, leadReverb:.20, backingReverb:.18, bassLevel:.98},
  'global-synth-bedroom-pop-2020s': {spread:24, drumLevel:.80, leadDelay:.12, leadReverb:.20, backingDelay:.08, backingReverb:.16, bassLevel:.98},
  'gakumas-hybrid-pop': {drumLevel:.84, leadDelay:.08, leadReverb:.16, backingReverb:.12, bassLevel:.96},
  'urban-jpop-citypop-revival-2010s': {drumLevel:.82, leadDelay:.08, leadReverb:.16, backingReverb:.14},
  'festival-jrock-2010s': {backingDrive:true, drumLevel:.88, leadDelay:.08, leadReverb:.14, backingReverb:.10},
  'festival-edm-2010s': {spread:28, drumLevel:.84, leadDelay:.14, leadReverb:.20, backingReverb:.14, bassLevel:.98},
  'trap-alt-rnb-2010s': {drumLevel:.80, leadDelay:.12, leadReverb:.22, backingReverb:.18, bassLevel:1.0},
  'global-funk-pop-2010s': {drumLevel:.84, leadDelay:.07, leadReverb:.14, backingReverb:.12},
  'j-pop-2step': {leadReverb:.07, backingDelay:.08},
  'avex-dance-pop': {leadDelay:.11, leadReverb:.16, backingReverb:.09},
  'techno-pop-revival': {backingReverb:.06},
  'japanese-piano-house': {leadReverb:.13, backingReverb:.17},
  'psychedelic-trance': {spread:28, leadDelay:.17, leadReverb:.08, backingDelay:.12},
  'cyber-trance': {spread:38, leadDelay:.23, leadReverb:.21, backingDelay:.13},
  'ive-game-song': {spread:22, leadDelay:.14, leadReverb:.13, backingReverb:.08, drumLevel:.92},
  'akiba-denpa': {leadDelay:.08, leadReverb:.10, backingReverb:.07, drumLevel:.90},
  'hime-trance': {leadReverb:.12, backingReverb:.09},
  'j-core': {spread:30, leadReverb:.09, backingReverb:.05},
  edm: {spread:40, leadDelay:.16, leadReverb:.19, backingDrive:true, backingDelay:.27, backingReverb:.25},
})

/** @param {import('../dist/groove.js').BassSynth} bass @param {string} style */
export function setLabBassTone(bass, style) {
  const tone = bassTones[style] ?? {waveform:'sawtooth', cutoff:500, q:1, envelope:1, decay:.042, sub:0}
  bass.subLevel = tone.sub
  bass.oscillators[0].waveform = tone.waveform
  Object.assign(bass.toneSettings, {cutoff:tone.cutoff, resonance:tone.q})
  Object.assign(bass.toneSettings.amp, {attack:.002, decay:.08, sustain:.65, release:.018})
  Object.assign(bass.toneSettings.filter, {attack:.003, decay:tone.decay, sustain:.15, release:.025, amount:tone.envelope})
  Object.assign(bass.lfo, {rate:tone.rate ?? 2.4, depth:tone.sweep ?? 0, cutoff:true, resonanceDepth:tone.resonanceDepth ?? 0})
  if (bass.timbre === 'synth') bass.applyToneSettings()
}

/** @param {string} style @param {string} kit */
export function labDrumBaseVolume(style, kit) {
  return labDanceMix[style]?.drumLevel ?? (kit === 'house-core' ? .74 : .35)
}
