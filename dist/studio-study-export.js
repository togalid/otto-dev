import {compositionMidi, downloadComposition, prepareCompositionMp3} from './composition-export.js'

/**
 * @param {'mp3'|'midi'} format
 * @param {{preset:{id:string,bpm:number}, phrase:import('./composition-accompaniment.js').PhraseNote[],
 *   harmony:{root:number,upper:number[]}[], events:import('./composition-accompaniment.js').CompositionEvent[]}} chart
 * @param {AbortSignal} signal
 * @param {ReturnType<typeof import('./tutorial-band.js').tutorialBand>} ensemble
 * @param {(start:number, secondsPerBeat:number)=>void} [onStart]
 */
export async function saveStudioStudy(format, chart, signal, ensemble, onStart) {
  signal.throwIfAborted()
  if (format === 'midi') {
    const data = compositionMidi(chart.events, 4, 60 / chart.preset.bpm)
    downloadComposition(new Blob([data], {type:'audio/midi'}), 'Otto-Studio.mid')
    return
  }

  const recording = new AbortController()
  let stopped = false
  function stopBand() {
    if (stopped) return
    stopped = true
    ensemble.stop()
  }
  function cancel() {
    recording.abort(signal.reason)
    stopBand()
  }
  signal.addEventListener('abort', cancel, {once:true})
  try {
    const player = await ensemble.prepare(chart.preset.id, chart.phrase, chart.harmony)
    signal.throwIfAborted()
    if (!player) throw new Error('伴奏を準備できませんでした。')
    const {context, seconds} = player
    const checkAudio = () => {
      if (context.state !== 'running') recording.abort(new Error('録音中に音声が中断されました。'))
    }
    context.addEventListener('statechange', checkAudio)
    try {
      checkAudio()
      recording.signal.throwIfAborted()
      const capture = await prepareCompositionMp3(context, recording.signal)
      recording.signal.throwIfAborted()
      const start = context.currentTime + .15
      const barLength = 4 * seconds
      for (let bar = 0; bar < chart.harmony.length; bar++)
        player.schedule(bar, start + bar * barLength)
      onStart?.(start, seconds)
      const audio = await capture(start, chart.harmony.length * barLength + .75)
      recording.signal.throwIfAborted()
      downloadComposition(audio, 'Otto-Studio.mp3')
    } finally {
      context.removeEventListener('statechange', checkAudio)
    }
  } finally {
    signal.removeEventListener('abort', cancel)
    stopBand()
  }
}
