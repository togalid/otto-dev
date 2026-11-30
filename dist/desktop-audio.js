// Native audio uses Tauri IPC. Bundled samples are static assets in either host.
/** @typedef {{invoke:<T>(command:string,args?:Record<string,unknown>|ArrayBuffer,options?:{headers:Record<string,string>})=>Promise<T>}} NativeCore */
const desktop = /** @type {typeof globalThis & {__TAURI__?:{core:NativeCore}}} */ (globalThis).__TAURI__?.core

/** @returns {Promise<{id:string,name:string,samples:{id:number,label:string,file:string}[],skipped:number}[]>} */
export async function loadLocalDrumKits() {
  return desktop ? desktop.invoke('desktop_drum_kits') : []
}

/** @param {ArrayBuffer|number[]} bytes */
function toAudioBytes(bytes) {
  return bytes instanceof ArrayBuffer ? bytes : Uint8Array.from(bytes).buffer
}

/** @param {{id:string,bundled?:boolean}} kit @param {string} file @returns {Promise<ArrayBuffer>} */
export async function loadDrumSample(kit, file) {
  if (!kit.bundled) {
    if (!desktop) throw new Error('ローカルのドラムキットはデスクトップ版で利用できます。')
    return toAudioBytes(await desktop.invoke('desktop_drum_sample', {kit:kit.id, file}))
  }
  const url = new URL(`./samples/${encodeURIComponent(kit.id)}/${encodeURIComponent(file)}`, import.meta.url)
  const response = await fetch(url)
  if (!response.ok) throw new Error('WAVを読み込めませんでした')
  return response.arrayBuffer()
}

/** @param {ArrayBuffer} wav @param {AbortSignal} signal @returns {Promise<ArrayBuffer>} */
export async function requestStemSeparation(wav, signal) {
  signal.throwIfAborted()
  if (!desktop) throw new Error('Stem分離はデスクトップ版で利用できます。')

  const [id] = crypto.getRandomValues(new Uint32Array(1))
  const cancel = () => { void desktop.invoke('desktop_cancel_stems', {id}).catch(() => {}) }
  signal.addEventListener('abort', cancel, {once:true})
  try {
    const result = toAudioBytes(await desktop.invoke('desktop_separate_stems', wav, {headers:{'X-Oto-Stem-Job':String(id)}}))
    signal.throwIfAborted()
    return result
  } catch (error) {
    signal.throwIfAborted()
    throw error instanceof Error ? error : new Error(String(error))
  } finally {
    signal.removeEventListener('abort', cancel)
  }
}
