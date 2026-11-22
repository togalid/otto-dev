// File handles are stored per browser origin. Song content and session metadata live in the chosen folder.
/** @typedef {FileSystemDirectoryHandle & {
 * queryPermission(options:{mode:'readwrite'}):Promise<PermissionState>,
 * requestPermission(options:{mode:'readwrite'}):Promise<PermissionState>,
 * keys():AsyncIterableIterator<string>
 * }} BrowserStudioDirectory */
/** @typedef {BrowserStudioDirectory|NativeStudioDirectory} StudioDirectory */
/** @typedef {{file:string, bar:number, section:number, view?:'backing', notation?:'chord'|'number'|'roman', recentFiles?:string[]}} StudioPosition */
/** @typedef {{file:File, offset:number}} StudioAudio */
/** @typedef {{name:string, json:string, audio?:StudioAudio}} StudioSong */
/** @typedef {{file:string, name:string, offset:number}} AudioRecord */
const audioFilePattern = /^[0-9a-f-]{36}\.oto-audio$/
const metadataFile = '.oto-studio.json'
const songSuffix = '.oto-song.json'
const songFilePattern = /^[0-9a-f-]{36}\.oto-song\.json$/

/** @typedef {{id:number, name:string}} NativeFolderHandle */
/** @typedef {<T>(command:string, args?:Record<string, unknown>|ArrayBuffer,
 * options?:{headers:Record<string,string>})=>Promise<T>} NativeInvoke */
const appWindow = typeof window === 'undefined' ? undefined : /** @type {Window & {
  __TAURI__?:{core:{invoke:NativeInvoke}}, showDirectoryPicker?:(options:{mode:'readwrite',id:string})=>Promise<BrowserStudioDirectory>
} } */ (window)
const nativeInvoke = appWindow?.__TAURI__?.core.invoke

/** @template T @param {string} command @param {Record<string, unknown>|ArrayBuffer} [args]
 * @param {{headers:Record<string,string>}} [options] @returns {Promise<T>} */
async function invokeStudio(command, args, options) {
  if (!nativeInvoke) throw new Error('Native Studio storage unavailable')
  try { return await nativeInvoke(command, args, options) }
  catch (error) {
    if (error === 'NotFoundError' || error === 'NotAllowedError') {
      throw new DOMException('The Studio file is inaccessible', error)
    }
    throw error
  }
}

class NativeStudioDirectory {
  /** @param {NativeFolderHandle} folder */
  constructor({id, name}) {
    this.id = id
    this.name = name
  }

  /** @returns {Promise<PermissionState>} */
  async queryPermission() {
    const accessible = await invokeStudio('studio_folder_access', {folder:this.id})
    return accessible ? 'granted' : 'denied'
  }

  requestPermission() { return this.queryPermission() }

  async *keys() {
    const names = /** @type {string[]} */ (await invokeStudio('studio_files_list', {folder:this.id}))
    yield* names
  }

  /** @param {string} name @param {FileSystemGetFileOptions} [_options] */
  async getFileHandle(name, _options) {
    const folder = this.id
    return {
      async getFile() {
        const bytes = /** @type {ArrayBuffer|number[]} */ (await invokeStudio('studio_file_read', {folder, name}))
        return new File([Array.isArray(bytes) ? Uint8Array.from(bytes) : bytes], name)
      },
      async createWritable() {
        let content = /** @type {Blob|undefined} */ (undefined)
        return {
          /** @param {string|Blob} data */
          async write(data) { content = typeof data === 'string' ? new Blob([data]) : data },
          async close() {
            if (!content) throw new Error('Missing Studio file content')
            await invokeStudio('studio_file_write', await content.arrayBuffer(), {
              headers:{'x-oto-studio-folder':String(folder), 'x-oto-studio-name':name},
            })
            content = undefined
          },
          async abort() { content = undefined },
        }
      },
    }
  }

  /** @param {string} name */
  removeEntry(name) { return invokeStudio('studio_file_remove', {folder:this.id, name}) }
}

/** @param {StudioDirectory} first @param {StudioDirectory} second */
export async function isSameStudioDirectory(first, second) {
  if (first instanceof NativeStudioDirectory && second instanceof NativeStudioDirectory) return first.id === second.id
  if (first instanceof NativeStudioDirectory || second instanceof NativeStudioDirectory) return false
  return first.isSameEntry(second)
}

/** @param {StudioDirectory} [directory] @returns {Promise<StudioDirectory|undefined>} */
export async function rememberedStudioDirectory(directory) {
  if (nativeInvoke) {
    if (directory instanceof NativeStudioDirectory) {
      await invokeStudio('studio_folder_remember', {folder:directory.id})
      return directory
    }
    const folder = /** @type {NativeFolderHandle|null} */ (await invokeStudio('studio_folder_current'))
    return folder ? new NativeStudioDirectory(folder) : undefined
  }
  const db = await /** @type {Promise<IDBDatabase>} */ (new Promise((resolve, reject) => {
    const request = indexedDB.open('oto-studio', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('settings')
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  }))
  try {
    return await /** @type {Promise<BrowserStudioDirectory|undefined>} */ (new Promise((resolve, reject) => {
      const transaction = db.transaction('settings', directory ? 'readwrite' : 'readonly')
      const settings = transaction.objectStore('settings')
      const request = directory ? settings.put(directory, 'directory') : settings.get('directory')
      transaction.oncomplete = () => resolve(directory ?? request.result)
      transaction.onabort = () => reject(transaction.error)
    }))
  } finally { db.close() }
}

export const studioDirectoryPicker = nativeInvoke ? async (/** @type {{mode:'readwrite', id:string}} */ _options) => {
  const folder = /** @type {NativeFolderHandle|null} */ (await invokeStudio('studio_folder_pick'))
  if (!folder) throw new DOMException('Studio folder selection cancelled', 'AbortError')
  return new NativeStudioDirectory(folder)
} : appWindow?.showDirectoryPicker?.bind(appWindow)

function studioFileId() {
  // WebKit's custom app protocol can omit randomUUID even though random bytes are available.
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  bytes[6] = (bytes[6] & 15) | 64
  bytes[8] = (bytes[8] & 63) | 128
  const hex = [...bytes].map(byte => byte.toString(16).padStart(2, '0')).join('')
  return `${hex.slice(0,8)}-${hex.slice(8,12)}-${hex.slice(12,16)}-${hex.slice(16,20)}-${hex.slice(20)}`
}

/** @param {StudioDirectory} directory @param {string} filename */
async function readJson(directory, filename) {
  const file = await (await directory.getFileHandle(filename)).getFile()
  if (file.size > 16 * 1024 * 1024) throw new Error('File too large')
  return JSON.parse(await file.text())
}

/** @param {StudioDirectory} directory @param {string} filename @param {string|Blob} content */
async function writeFile(directory, filename, content) {
  const handle = await directory.getFileHandle(filename, {create:true})
  const stream = await handle.createWritable()
  try {
    await stream.write(content)
    await stream.close()
  } catch (error) {
    await stream.abort().catch(() => {})
    throw error
  }
}

/** @param {StudioDirectory} directory @param {string} filename @param {unknown} data */
async function writeJson(directory, filename, data) {
  const content = new Blob([JSON.stringify(data)], {type:'application/json'})
  if (content.size > 16 * 1024 * 1024) throw new Error('File too large')
  await writeFile(directory, filename, content)
}

/** @param {StudioDirectory} directory @param {string} file
 * @returns {Promise<{name:string, json:string, audio?:AudioRecord}>} */
async function readSongRecord(directory, file) {
  if (!songFilePattern.test(file)) throw new Error('Invalid song filename')
  const song = await readJson(directory, file)
  if (song?.version !== 1 || typeof song.name !== 'string' || !song.name.trim() || typeof song.json !== 'string') {
    throw new Error('Invalid song')
  }
  const audio = song.audio
  if (audio !== undefined && (!audio || typeof audio.file !== 'string' || !audioFilePattern.test(audio.file) ||
      typeof audio.name !== 'string' || !Number.isFinite(audio.offset))) throw new Error('Invalid reference audio')
  return {name:song.name, json:song.json, audio}
}

/** @param {StudioDirectory} directory @param {string} file @returns {Promise<StudioSong>} */
export async function readStudioSong(directory, file) {
  const {name, json, audio} = await readSongRecord(directory, file)
  if (!audio) return {name, json}
  const source = await (await directory.getFileHandle(audio.file)).getFile()
  if (source.size > 100 * 1024 * 1024) throw new Error('Audio file too large')
  const original = new File([source], audio.name, {lastModified:source.lastModified})
  audioSources.set(original, {directory, file:audio.file})
  return {name, json, audio:{file:original, offset:audio.offset}}
}

/** @type {WeakMap<File, {directory:StudioDirectory,file:string}>} */
const audioSources = new WeakMap()

/** @param {StudioDirectory} directory @param {string|null} file @param {StudioSong} song */
export async function writeStudioSong(directory, file, {name, json, audio}) {
  const filename = file ?? studioFileId() + songSuffix
  if (!songFilePattern.test(filename)) throw new Error('Invalid song filename')
  let previousAudio
  if (file) previousAudio = (await readSongRecord(directory, file)).audio
  const existing = audio && audioSources.get(audio.file)
  const audioFile = audio && existing?.directory === directory && existing.file === previousAudio?.file
    ? existing.file : audio ? studioFileId() + '.oto-audio' : undefined
  const newAudio = audioFile && audioFile !== previousAudio?.file ? audioFile : undefined
  try {
    if (audio && newAudio) await writeFile(directory, newAudio, audio.file)
    await writeJson(directory, filename, {
      version:1, name, json, audio:audioFile && audio ? {file:audioFile, name:audio.file.name, offset:audio.offset} : undefined,
    })
  } catch (error) {
    if (newAudio) await directory.removeEntry(newAudio).catch(() => {})
    throw error
  }
  // Keep older sidecars available for copied song records.
  if (audio && audioFile) audioSources.set(audio.file, {directory, file:audioFile})
  return filename
}

/** @param {StudioDirectory} directory */
export async function listStudioSongs(directory) {
  const files = []
  for await (const file of directory.keys()) if (songFilePattern.test(file)) files.push(file)
  return Promise.all(files.map(async file => {
    try { return {file, name:(await readSongRecord(directory, file)).name} }
    catch { return {file, name:null} }
  }))
}

/** @param {StudioDirectory} directory @returns {Promise<StudioPosition|null>} */
export async function readStudioPosition(directory) {
  try {
    const data = await readJson(directory, metadataFile)
    if (data?.version !== 1 || typeof data.file !== 'string' || !songFilePattern.test(data.file) ||
        !Number.isSafeInteger(data.bar) || data.bar < 0 || !Number.isSafeInteger(data.section) || data.section < 0) {
      throw new Error('Invalid session metadata')
    }
    const recent = Array.isArray(data.recentFiles) ? [...new Set(data.recentFiles.filter(
      (/** @type {unknown} */ file) => typeof file === 'string' && songFilePattern.test(file),
    ))].slice(0, 20) : []
    return {file:data.file, bar:data.bar, section:data.section, ...(recent.length ? {recentFiles:recent} : {}), ...(data.view === 'backing' ? {view:'backing'} : {}), ...(['chord','number','roman'].includes(data.notation) ? {notation:data.notation} : {})}
  } catch (error) {
    if (error instanceof DOMException && error.name === 'NotFoundError') return null
    throw error
  }
}

/** @param {StudioDirectory} directory @param {StudioPosition} position */
export function writeStudioPosition(directory, position) {
  return writeJson(directory, metadataFile, {version:1, ...position})
}

/** @param {StudioDirectory} directory @param {string} file @param {string} name */
export async function renameStudioSong(directory, file, name) {
  const record = await readSongRecord(directory, file)
  await writeJson(directory, file, {version:1, ...record, name})
}

/** @param {StudioDirectory} directory @param {string} file */
export async function deleteStudioSong(directory, file) {
  if (!songFilePattern.test(file)) throw new Error('Invalid song filename')
  const position = await readStudioPosition(directory).catch(() => null)
  await directory.removeEntry(file)
  // Shared audio sidecars are retained.
  return position?.file !== file || await directory.removeEntry(metadataFile).then(() => true, () => false)
}
