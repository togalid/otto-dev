/** @typedef {{
 * core: {invoke:<T>(command:string, args?:ArrayBuffer)=>Promise<T>},
 * event: {listen:<T>(name:string, handler:(event:{payload:T})=>void)=>Promise<()=>void>}
 * }} DesktopApi */
export const desktopApi = typeof window === 'undefined' ? undefined :
  /** @type {Window & {__TAURI__?:DesktopApi}} */ (window).__TAURI__

// The web entrance uses the Studio editor with browser MIDI and file APIs.
const entry = typeof window === 'undefined' ? null : new URLSearchParams(window.location?.search)
export const studioLayout = Boolean(desktopApi || entry?.get('studio') === '1' || entry?.has('lab'))

/**
 * @param {(id:string, data:number[], receivedAt:number)=>void} receive
 * @param {(ports:string[])=>void} refresh
 * @param {(message:string)=>void} onError
 */
export function createDesktopMidi(receive, refresh, onError) {
  if (!desktopApi) return undefined
  const {core, event} = desktopApi
  /** @type {Promise<void>|undefined} */
  let connecting
  /** @type {(() => void)[]} */
  const stopListeners = []
  async function connect() {
    if (!stopListeners.length) {
      try {
        stopListeners.push(await event.listen('otto-midi-ports', ({payload}) => refresh(/** @type {string[]} */ (payload))))
        stopListeners.push(await event.listen('otto-midi-message', ({payload}) => {
          const {port, bytes} = /** @type {{port:string,bytes:number[]}} */ (payload)
          receive(port, bytes, performance.now())
        }))
        stopListeners.push(await event.listen('otto-midi-error', ({payload}) => onError(String(payload))))
      } catch (error) {
        stopListeners.splice(0).forEach(stop => stop())
        throw error
      }
    }
    await core.invoke('desktop_connect_midi')
  }
  return () => connecting ??= connect().finally(() => { connecting = undefined })
}
