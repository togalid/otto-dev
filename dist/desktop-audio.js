// Both hosts use the same PCM framing and sample playback. Only the transport differs.
/** @typedef {{invoke:<T>(command:string,args?:Record<string,unknown>|ArrayBuffer,options?:{headers:Record<string,string>})=>Promise<T>}} NativeCore */
const desktop = /** @type {typeof globalThis & {__TAURI__?:{core:NativeCore}}} */ (globalThis).__TAURI__?.core
const drumKitHeaders = {'X-Otto-Local':'1'}

/** @returns {Promise<{id:string,name:string,samples:{id:number,label:string,file:string}[],skipped:number}[]>} */
export async function loadLocalDrumKits() {
  if (desktop) return desktop.invoke('desktop_drum_kits')
  const response = await fetch('./api/drum-kits', {headers:drumKitHeaders})
  return response.ok ? response.json() : []
}

/** @param {ArrayBuffer|number[]} bytes */
function toAudioBytes(bytes) {
  return bytes instanceof ArrayBuffer ? bytes : Uint8Array.from(bytes).buffer
}

/** @param {{id:string,bundled?:boolean}} kit @param {string} file @returns {Promise<ArrayBuffer>} */
export async function loadDrumSample(kit, file) {
  if (desktop && !kit.bundled) return toAudioBytes(await desktop.invoke('desktop_drum_sample', {kit:kit.id, file}))
  const url = kit.bundled
    ? new URL(`./samples/${encodeURIComponent(kit.id)}/${encodeURIComponent(file)}`, import.meta.url)
    : new URL('./api/drum-kit-sample', location.href)
  if (!kit.bundled) {
    url.searchParams.set('kit', kit.id)
    url.searchParams.set('file', file)
  }
  const response = await fetch(url, kit.bundled ? undefined : {headers:drumKitHeaders})
  if (!response.ok) throw new Error('WAVを読み込めませんでした')
  return response.arrayBuffer()
}

/** @param {ArrayBuffer} wav @param {AbortSignal} signal @returns {Promise<ArrayBuffer>} */
export async function requestStemSeparation(wav, signal) {
  signal.throwIfAborted()
  if (!desktop) {
    const response = await fetch('/api/stems', {method:'POST', headers:{'Content-Type':'audio/wav'}, body:wav, signal})
    if (!response.ok) throw new Error(response.status === 404 ? '分離サーバーを起動してください。' : await response.text())
    return response.arrayBuffer()
  }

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
