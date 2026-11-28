// サンプルメロ.mid, 480 ticks per quarter. Each bar stores onset, pitch and note-on to note-off duration.
const ticksPerBeat = 480
const bars = [
  [[0,76,716], [720,76,236], [960,77,236], [1200,76,236], [1440,77,236], [1680,79,2156]],
  [],
  [[0,81,716], [720,81,236], [960,81,236], [1200,79,236], [1440,77,236], [1680,72,2156]],
  [],
  [[0,76,716], [720,76,236], [960,76,236], [1200,76,476], [1680,81,476]],
  [[240,76,236], [480,74,236], [720,72,1196]],
  [[0,74,716], [720,74,236], [960,74,236], [1200,72,236], [1440,76,236], [1680,74,2156]],
  [],
]

export const sharedMelody = bars.map(bar => bar.map(([tick, pitch, gate]) =>
  [tick / ticksPerBeat, pitch, gate / ticksPerBeat]))
