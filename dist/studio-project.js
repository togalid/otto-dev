import {decodeArrangement} from './arrangement-file.js'

/** @typedef {ReturnType<typeof import('./studio-style.js').decodeStudioStyle>} StudioSong */
/** @typedef {import('./studio-song-files.js').StudioAudio} StudioAudio */
/** @typedef {ReturnType<typeof import('./melody-arrange.js').mountMelodyEditor>} ScoreEditor */

/**
 * Preserve the version-1 song envelope while the editor provides the live snapshot.
 * @param {string} arrangement
 * @param {{chordNotation:string, showChordNumbers:boolean, chordPageInheritance?:StudioSong['chordPageInheritance'], melody?:Pick<ScoreEditor,'getNotes'|'getBassTechniques'>, bass?:Pick<ScoreEditor,'getNotes'|'getBassTechniques'|'getBassAccent'>, electricBass:StudioSong['electricBass']}} snapshot
 */
export function encodeStudioSnapshot(arrangement, {chordNotation, showChordNumbers, chordPageInheritance, melody, bass, electricBass}) {
  return JSON.stringify({
    arrangement,
    chordNotation,
    showChordNumbers,
    chordPageInheritance,
    studioSheets:true,
    melody:melody?.getNotes() ?? [],
    melodyTechniques:melody?.getBassTechniques(),
    bass:bass?.getNotes() ?? [],
    bassTechniques:bass?.getBassTechniques(),
    electricBass,
    bassAccent:bass?.getBassAccent() ?? 'front',
  })
}

/**
 * Validate the stored arrangement and prepare optional audio before applying the score.
 * @param {StudioSong} song
 * @param {StudioAudio|undefined} audio
 * @param {boolean} preserveAudio
 * @param {number} sheet
 * @param {{controlRules:()=>Parameters<typeof decodeArrangement>[1], setChordNumbers:(visible:boolean)=>void, prepareAudio:(audio:StudioAudio)=>Promise<()=>void>, applyArrangement:(arrangement:ReturnType<typeof decodeArrangement>,preserveAudio:boolean,breaks:number[],studioSheets:boolean|undefined,sheet:number)=>Promise<void>, finish:(song:StudioSong,installAudio:(()=>void)|undefined,preserveAudio:boolean)=>void}} actions
 */
export async function applyStudioSnapshot(song, audio, preserveAudio, sheet, actions) {
  const {arrangement, scorePageBreaks = [], studioSheets, showChordNumbers = false} = song
  const score = decodeArrangement(arrangement, actions.controlRules())
  actions.setChordNumbers(showChordNumbers)
  const installAudio = audio && await actions.prepareAudio(audio)
  await actions.applyArrangement(score, preserveAudio, scorePageBreaks, studioSheets, sheet)
  actions.finish(song, installAudio, preserveAudio)
}

/**
 * Adapt the legacy arrangement-only dialog to the Studio song import path.
 * @param {HTMLButtonElement} songOpen
 * @param {{capture:()=>string, style:()=>string, importArrangement:(json:string)=>Promise<boolean>|undefined, report:(message:string)=>void}} actions
 */
export function mountStudioArrangementSettings(songOpen, actions) {
  function saveArrangement() {
    const url = URL.createObjectURL(new Blob([actions.capture()], {type: 'application/json'}))
    const link = document.createElement('a')
    link.href = url
    link.download = `oto-${actions.style()}.json`
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    return '設定ファイルを書き出しました。'
  }

  /** @param {File} file */
  async function loadArrangement(file) {
    try {
      if (file.size > 16 * 1024 * 1024) throw new Error('size')
      const json = await file.text()
      const imported = await actions.importArrangement(JSON.stringify({arrangement:json, studioSheets:JSON.parse(json)?.studioSheets === true || undefined, melody:[], bass:[]}))
      if (!imported) return ''
      return '保存した設定を読み込みました。'
    } catch (error) {
      return '読み込めませんでした。otoで保存した設定ファイルを選んでください。'
    }
  }

  /** @type {Promise<ReturnType<import('./song-dialog.js').mountSongDialog>> | undefined} */
  let songDialogPromise
  songOpen.addEventListener('click', async () => {
    songOpen.disabled = true
    try {
      songDialogPromise ??= import('./song-dialog.js').then(({ mountSongDialog }) =>
        mountSongDialog({
          save: saveArrangement,
          load: loadArrangement,
          onClose: () => document.getElementById('settings-open')?.focus(),
        }))
      const dialog = await songDialogPromise
      dialog.open()
    } catch {
      songDialogPromise = undefined
      actions.report('設定画面を開けませんでした。もう一度お試しください。')
    } finally {
      songOpen.disabled = false
    }
  })
}

/**
 * Restore the native project session or consume an experiment draft on the current page.
 * @param {ReturnType<typeof import('./studio-songs.js').mountStudioSongs>} studioSongs
 * @param {Promise<string>} blankSong
 * @param {boolean} nativeHost
 */
export async function startStudioProject(studioSongs, blankSong, nativeHost) {
  const labTicket = new URLSearchParams(window.location?.search).get('lab')
  if (labTicket !== null) {
    const feedback = document.getElementById('studio-song-status')
    try {
      if (!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(labTicket)) throw new Error('Invalid lab ticket')
      const key = 'otto.lab.' + labTicket
      const payload = sessionStorage.getItem(key)
      if (!payload) throw new Error('Missing lab draft')
      const {labStudioSong} = await import('./studio-lab-song.js')
      const {json, message} = labStudioSong(payload, await blankSong)
      if (await studioSongs.importArrangement(json)) {
        if (feedback) feedback.textContent = message
        const url = new URL(location.href)
        url.searchParams.delete('lab')
        url.searchParams.set('studio','1')
        history.replaceState(null,'',url)
        sessionStorage.removeItem(key)
      }
    } catch {
      if (feedback) feedback.textContent = '実験室の曲を開けませんでした。実験室に戻って、もう一度引き継いでください。'
    }
  } else if (nativeHost) {
    await studioSongs.enter()
  }
}
