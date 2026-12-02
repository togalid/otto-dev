import { renameStudioSong, deleteStudioSong, isSameStudioDirectory, listStudioSongs, readStudioPosition, readStudioSong, rememberedStudioDirectory, studioDirectoryPicker, writeStudioPosition, writeStudioSong } from './studio-song-files.js'
import { studioLayout } from './desktop-platform.js'
import { decodeStudioStyle } from './studio-style.js'

/** @typedef {import('./studio-song-files.js').StudioDirectory} StudioDirectory */
/** @typedef {import('./studio-song-files.js').StudioPosition} StudioPosition */
/** @typedef {import('./studio-song-files.js').StudioAudio} StudioAudio */
/** @typedef {{ready:Promise<void>, capture:()=>string, reset:()=>Promise<void>, restore:(json:string,audio?:StudioAudio)=>Promise<void>, audio:()=>StudioAudio|undefined, title:(name:string)=>void,
 * restart?:()=>Promise<unknown>, stop:()=>void, position:()=>Omit<StudioPosition,'file'>, seek:(position:Omit<StudioPosition,'file'>)=>void}} StudioActions */

/** @param {HTMLDetailsElement} saveMenu @param {HTMLElement} headerSave */
export function bindStudioSaveMenu(saveMenu, headerSave) {
  function closeSaveMenu() {
    saveMenu.open = false
    headerSave.focus()
  }
  document.addEventListener('pointerdown', event => {
    if (saveMenu.open && event.target instanceof Node && !saveMenu.contains(event.target)) saveMenu.open = false
  })
  saveMenu.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !saveMenu.open) return
    event.preventDefault()
    closeSaveMenu()
  })
  return closeSaveMenu
}

/** @param {StudioActions} actions */
export function mountStudioSongs(actions) {
  const dialog = /** @type {HTMLDialogElement} */ (document.getElementById('studio-songs'))
  const confirmation = /** @type {HTMLDialogElement} */ (document.getElementById('studio-song-confirm'))
  const launcher = /** @type {HTMLButtonElement} */ (document.getElementById('studio-song-open'))
  const restartButton = /** @type {HTMLButtonElement} */ (document.getElementById('studio-restart'))
  const saveMenu = /** @type {HTMLDetailsElement} */ (document.getElementById('studio-save-menu'))
  const headerSave = /** @type {HTMLElement} */ (document.getElementById('studio-song-save'))
  const overwrite = /** @type {HTMLButtonElement} */ (saveMenu.querySelector('[data-save-action=overwrite]'))
  const saveAs = /** @type {HTMLButtonElement} */ (saveMenu.querySelector('[data-save-action=copy]'))
  const rename = /** @type {HTMLButtonElement} */ (saveMenu.querySelector('[data-save-action=rename]'))
  const name = /** @type {HTMLInputElement} */ (dialog.querySelector('[data-song-save] input'))
  const heading = /** @type {HTMLElement} */ (dialog.querySelector('h2'))
  const choices = /** @type {HTMLElement} */ (dialog.querySelector('.studio-project-choices'))
  const newPanel = /** @type {HTMLElement} */ (dialog.querySelector('#studio-project-new'))
  const recentPanel = /** @type {HTMLElement} */ (dialog.querySelector('#studio-project-recent'))
  const newChoice = button('new')
  const recentChoice = button('recent')
  const status = /** @type {HTMLElement} */ (dialog.querySelector('[role=status]'))
  const feedback = /** @type {HTMLElement} */ (document.getElementById('studio-song-status'))
  const directoryLabel = /** @type {HTMLElement} */ (dialog.querySelector('[data-song-directory]'))
  const list = /** @type {HTMLElement} */ (dialog.querySelector('[data-song-list]'))
  const legacy = /** @type {HTMLElement} */ (dialog.querySelector('[data-song-legacy]'))
  const folderButton = button('folder')
  const reconnectButton = button('reconnect')
  const saveButton = button('save')
  const closeButton = button('close')
  const edit = /** @type {HTMLDialogElement} */ (document.getElementById('studio-song-edit'))
  const editTitle = /** @type {HTMLElement} */ (edit.querySelector('h2'))
  const editName = /** @type {HTMLInputElement} */ (edit.querySelector('input'))
  const deleteMessage = /** @type {HTMLElement} */ (edit.querySelector('[data-song-delete-message]'))
  const editAction = /** @type {HTMLButtonElement} */ (edit.querySelector('[value=apply]'))
  const editCancel = /** @type {HTMLButtonElement} */ (edit.querySelector('[value=cancel]'))
  /** @type {StudioDirectory|undefined} */
  let directory
  /** @type {StudioDirectory|undefined} */
  let remembered
  /** @type {string|null} */
  let file = null
  let title = '無題のソング'
  let baseline = ''
  /** @type {StudioAudio|undefined} */
  let baselineAudio
  let saveDraft = false
  /** @type {'choose'|'new'|'recent'} */
  let projectView = 'choose'
  /** @type {StudioPosition|null} */
  let savedPosition = null
  /** @type {string[]} */
  let recentFiles = []
  let busy = false
  let started = false
  let lastPosition = ''
  let positionWrite = Promise.resolve()
  const unsupported = 'フォルダ保存には Chrome または Edge でこのページを開いてください。'

  /** @param {string} action */
  function button(action) {
    return /** @type {HTMLButtonElement} */ (dialog.querySelector(`[data-action=${action}]`))
  }

  /** @param {string} message */
  function report(message) {
    status.textContent = message
    feedback.textContent = dialog.open ? '' : message
  }

  function updateControls() {
    directoryLabel.textContent = directory ? `保存フォルダ　${directory.name}` : '保存フォルダを選んでください。'
    folderButton.closest('[data-project-folder]')?.toggleAttribute('hidden', !saveDraft && projectView === 'choose')
    heading.textContent = saveDraft ? 'プロジェクトを保存' : 'プロジェクトを開く'
    choices.hidden = saveDraft
    newPanel.hidden = !directory || (!saveDraft && projectView !== 'new')
    recentPanel.hidden = !directory || saveDraft || projectView !== 'recent'
    newChoice.disabled = recentChoice.disabled = busy
    newChoice.setAttribute('aria-expanded', String(!newPanel.hidden))
    recentChoice.setAttribute('aria-expanded', String(!recentPanel.hidden))
    folderButton.disabled = busy || !studioDirectoryPicker
    reconnectButton.hidden = !remembered || !!directory
    reconnectButton.disabled = busy
    saveButton.disabled = busy || !directory
    name.disabled = busy || !directory
    closeButton.disabled = busy
    launcher.disabled = busy || !studioLayout
    saveButton.textContent = saveDraft ? '保存' : '作成'
    saveButton.hidden = !name.value.trim()
    saveMenu.hidden = !studioLayout
    headerSave.setAttribute('aria-disabled', String(busy))
    overwrite.disabled = rename.disabled = busy || !directory || !file
    saveAs.disabled = busy
    restartButton.disabled = busy
    dialog.querySelectorAll('button[data-song-item]').forEach(item => {
      /** @type {HTMLButtonElement} */ (item).disabled = busy
    })
  }

  /** @param {()=>Promise<void>} action @param {string} errorMessage */
  async function run(action, errorMessage) {
    if (busy) return
    busy = true
    updateControls()
    report('')
    try { await action() }
    catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) report(errorMessage)
    } finally {
      busy = false
      updateControls()
    }
  }

  /** @param {number} [section] */
  function persistPosition(section) {
    if (!directory || !file) return positionWrite
    const target = directory
    if (recentFiles[0] !== file) recentFiles = [file, ...recentFiles.filter(item=>item !== file)].slice(0, 20)
    const position = {file, ...actions.position(), recentFiles}
    savedPosition = position
    if (section !== undefined) position.section = section
    const signature = JSON.stringify(position)
    if (lastPosition === signature) return positionWrite
    lastPosition = signature
    positionWrite = positionWrite.then(() => writeStudioPosition(target, position)).catch(() => {
      if (directory === target && lastPosition === signature) lastPosition = ''
      report('再生位置を保存できませんでした。フォルダへのアクセスを確認してください。')
    })
    return positionWrite
  }

  /** @param {string} label @param {string|null} filename */
  function setCurrent(label, filename) {
    title = label
    file = filename
    name.value = ''
    baseline = actions.capture()
    baselineAudio = actions.audio()
    actions.title(label)
  }

  /** @param {StudioDirectory} target @param {string} filename @param {StudioPosition|null} position */
  async function load(target, filename, position) {
    const song = await readStudioSong(target, filename)
    await actions.restore(song.json, song.audio)
    const savedNotation = decodeStudioStyle(song.json).chordNotation
    actions.seek({...position ?? {bar:0, section:0}, ...(savedNotation ? {notation:savedNotation} : {})})
    setCurrent(song.name, filename)
  }

  async function save(label = title, filename = file) {
    if (!directory) throw new Error('No directory')
    const json = actions.capture()
    const audio = actions.audio()
    file = await writeStudioSong(directory, filename, {name:label, json, audio})
    setCurrent(label, file)
    baseline = json
    baselineAudio = audio
    await persistPosition()
  }

  function hasUnsavedEdits() {
    const audio = actions.audio()
    return actions.capture() !== baseline ||
      audio?.file !== baselineAudio?.file || audio?.offset !== baselineAudio?.offset
  }

  async function allowSwitch(operation = '切り替え') {
    if (!hasUnsavedEdits()) return true
    confirmation.returnValue = ''
    const answer = new Promise(resolve => confirmation.addEventListener('close', () => resolve(confirmation.returnValue), {once:true}))
    const saveChoice = /** @type {HTMLButtonElement} */ (confirmation.querySelector('[value=save]'))
    saveChoice.disabled = !directory
    saveChoice.textContent = `保存して${operation}`
    const discardChoice = confirmation.querySelector('[value=discard]')
    if (discardChoice) discardChoice.textContent = `保存せず${operation}`
    confirmation.showModal()
    const choice = await answer
    if (choice === 'save') await save(file ? title : name.value.trim() || title)
    return choice === 'save' || choice === 'discard'
  }

  /** @param {HTMLElement} host @param {string} label @param {()=>void} onClick */
  function addSongButton(host, label, onClick) {
    const item = document.createElement('button')
    item.type = 'button'
    item.dataset.songItem = ''
    item.textContent = label
    item.addEventListener('click', onClick)
    host.append(item)
    return item
  }

  /** @param {string} label @param {boolean} removing */
  async function editSong(label, removing) {
    editTitle.textContent = removing ? 'ソングを削除しますか？' : 'ソング名を編集'
    deleteMessage.hidden = !removing
    deleteMessage.textContent = removing ? `「${label}」を削除します。現在開いている曲の場合は、編集内容も閉じます。` : ''
    const field = editName.closest('label')
    if (field) field.hidden = removing
    editName.disabled = removing
    editName.value = label
    editAction.textContent = removing ? '削除' : '保存'
    edit.returnValue = ''
    const answer = new Promise(resolve => edit.addEventListener('close', () => resolve(edit.returnValue), {once:true}))
    edit.showModal()
    if (removing) editCancel.focus()
    else { editName.focus(); editName.select() }
    return await answer === 'apply' ? editName.value.trim() : null
  }

  /** @param {HTMLElement} row @param {string} label @param {string} icon @param {()=>void} action */
  function addAction(row, label, icon, action) {
    const item = addSongButton(row, icon, action)
    item.className = 'studio-song-icon'
    item.setAttribute('aria-label', label)
    item.title = label
  }

  /** @param {string} filename @param {string} label */
  function requestRename(filename, label) {
    void run(async () => {
      const next = await editSong(label, false)
      if (!next || next === label || !directory) return
      if ((await listStudioSongs(directory)).some(item => item.file !== filename && item.name === next)) {
        report('同じ名前のソングがあります。')
        return
      }
      await renameStudioSong(directory, filename, next)
      if (file === filename) { title = next; actions.title(next) }
      if (dialog.open) await refreshSongs()
      report('ソング名を変更しました。')
    }, 'ソング名を変更できませんでした。')
  }

  async function refreshSongs() {
    list.replaceChildren()
    legacy.replaceChildren()
    if (!directory) return
    const songs = await listStudioSongs(directory)
    const order = new Map(recentFiles.map((filename, index)=>[filename, index]))
    songs.sort((a,b) => (order.get(a.file) ?? Infinity) - (order.get(b.file) ?? Infinity) ||
      (a.name ?? a.file).localeCompare(b.name ?? b.file, 'ja'))
    for (const song of songs) {
      const row = document.createElement('div')
      row.className = 'studio-song-row'
      list.append(row)
      const label = song.name ?? '読み込めないソング'
      const open = addSongButton(row, label, () => void run(async () => {
        if (!directory || !await allowSwitch()) return
        void persistPosition()
        report(`「${label}」を開いています…`)
        await load(directory, song.file, savedPosition?.file === song.file ? savedPosition : null)
        report('')
        dialog.close()
        void persistPosition()
      }, 'ソングを開けませんでした。'))
      if (song.file === file) open.setAttribute('aria-current', 'true')
      if (song.name) addAction(row, `${label}の名前を編集`, '✎', () => requestRename(song.file, label))
      addAction(row, `${label}を削除`, '🗑', () => void run(async () => {
        if (await editSong(label, true) === null || !directory) return
        await positionWrite
        const positionCleared = await deleteStudioSong(directory, song.file)
        recentFiles = recentFiles.filter(filename => filename !== song.file)
        if (savedPosition?.file === song.file) savedPosition = null
        if (song.file === file) {
          file = null
          lastPosition = ''
          await actions.reset()
          setCurrent('無題のソング', null)
        }
        await refreshSongs()
        report(positionCleared ? 'ソングを削除しました。' : 'ソングを削除しました。再生位置の記録を消去できませんでした。')
      }, 'ソングを削除できませんでした。'))
    }
    if (!songs.length) list.textContent = 'このフォルダに保存済みのプロジェクトはありません。'
    try {
      const items = JSON.parse(localStorage.getItem('oto-studio-styles-v1') ?? '[]')
      if (!Array.isArray(items)) return
      for (const item of items) {
        if (typeof item?.name !== 'string' || typeof item.json !== 'string') continue
        addSongButton(legacy, item.name, () => void run(async () => {
          if (!await allowSwitch()) return
          await actions.restore(item.json)
          actions.seek({bar:0, section:0})
          setCurrent(item.name, null)
          // Importing is explicit. Keep the original browser record for compatibility.
          await save()
          await refreshSongs()
          report('ブラウザに保存されていた曲をソングとして保存しました。')
        }, '以前の曲を取り込めませんでした。'))
      }
    } catch { /* A missing or malformed legacy list does not prevent opening folder songs. */ }
  }

  /** @param {StudioDirectory} target @param {{keepDraft?:boolean, resume?:boolean}} [options] */
  async function attach(target, {keepDraft = false, resume = false} = {}) {
    let warning = ''
    await rememberedStudioDirectory(target)
    directory = remembered = target
    savedPosition = null
    recentFiles = []
    try {
      savedPosition = await readStudioPosition(target)
      if (savedPosition) recentFiles = [...new Set([savedPosition.file, ...savedPosition.recentFiles ?? []])].slice(0, 20)
    } catch { warning = '前回の再生位置を読み込めませんでした。' }
    let restored = false
    if (resume && savedPosition) {
      try {
        await load(target, savedPosition.file, savedPosition)
        restored = true
      } catch { warning = '前回のプロジェクトを開けませんでした。' }
    }
    if (!keepDraft && !restored) {
      await actions.reset()
      setCurrent('無題のソング', null)
    }
    lastPosition = restored ? JSON.stringify(savedPosition) : ''
    await refreshSongs()
    if (warning) report(warning)
  }

  folderButton.addEventListener('click', () => void run(async () => {
    if (!studioDirectoryPicker) return
    const target = await studioDirectoryPicker({mode:'readwrite', id:'oto-studio'})
    if (directory && await isSameStudioDirectory(target, directory)) {
      return
    }
    const keepDraft = !directory && hasUnsavedEdits()
    if (!keepDraft && !await allowSwitch()) return
    await persistPosition()
    await attach(target, {keepDraft})
  }, '保存フォルダを開けませんでした。'))
  reconnectButton.addEventListener('click', () => void run(async () => {
    if (!remembered || await remembered.requestPermission({mode:'readwrite'}) !== 'granted') {
      report('保存フォルダへのアクセスを許可してください。')
      return
    }
    await attach(remembered, {keepDraft:hasUnsavedEdits()})
  }, '保存フォルダに接続できませんでした。'))
  newChoice.addEventListener('click', () => {
    projectView = 'new'
    updateControls()
    if (directory) name.focus()
    else folderButton.focus()
  })
  recentChoice.addEventListener('click', () => {
    projectView = 'recent'
    updateControls()
    if (!directory) folderButton.focus()
  })
  name.addEventListener('input', updateControls)
  dialog.querySelector('[data-song-save]')?.addEventListener('submit', event => {
    event.preventDefault()
    void run(async () => {
      const label = name.value.trim()
      if (!label || !directory) return
      if ((await listStudioSongs(directory)).some(song => song.name === label)) {
        report('同じ名前のソングがあります。')
        return
      }
      if (!saveDraft) {
        if (!await allowSwitch('新規作成')) return
        await persistPosition()
        const previousJson = actions.capture()
        const previousAudio = actions.audio()
        const previousTitle = title
        const previousFile = file
        const previousPosition = actions.position()
        try {
          await actions.reset()
          actions.seek({bar:0, section:0})
          await save(label, null)
        } catch (error) {
          await actions.restore(previousJson, previousAudio)
          actions.seek(previousPosition)
          setCurrent(previousTitle, previousFile)
          throw error
        }
      } else {
        await save(label, null)
      }
      await refreshSongs()
      dialog.close()
      report('ソングを保存しました。')
    }, 'ソングを保存できませんでした。')
  })
  closeButton.addEventListener('click', () => dialog.close())
  dialog.addEventListener('cancel', event => { if (busy) event.preventDefault() })
  function openLibrary(forSave = false) {
    if (!studioLayout) return
    if (dialog.open || busy) return
    saveDraft = forSave
    projectView = 'choose'
    name.value = ''
    updateControls()
    actions.stop()
    void persistPosition()
    dialog.showModal()
    void run(async () => {
      await initialized
      if (!directory && remembered && await remembered.queryPermission({mode:'readwrite'}) === 'granted') {
        await attach(remembered, {keepDraft:true})
      }
      if (!studioDirectoryPicker) report(unsupported)
      await refreshSongs()
      if (directory && saveDraft) name.focus()
    }, 'ソング一覧を読み込めませんでした。')
  }
  launcher.addEventListener('click', () => openLibrary())
  headerSave.addEventListener('click', event => { if (busy) event.preventDefault() })
  const closeSaveMenu = bindStudioSaveMenu(saveMenu, headerSave)
  overwrite.addEventListener('click', () => {
    closeSaveMenu()
    void run(async () => {
      await save(title)
      report('ソングを上書き保存しました。')
    }, 'ソングを保存できませんでした。')
  })
  saveAs.addEventListener('click', () => {
    closeSaveMenu()
    openLibrary(true)
  })
  rename.addEventListener('click', () => {
    closeSaveMenu()
    if (file) requestRename(file, title)
  })
  const restart = actions.restart
  if (restart) {
    restartButton.hidden = false
    restartButton.addEventListener('click', () => void run(async () => {
      if (!await allowSwitch('再起動')) return
      actions.stop()
      await persistPosition()
      report('ビルドして再起動しています…')
      try { await restart() } catch (error) {
        report(typeof error === 'string' ? error : error instanceof Error ? error.message : 'ビルドして再起動できませんでした。')
      }
    }, 'アプリを再起動できませんでした。'))
  }
  window.addEventListener('pagehide', () => { void persistPosition() })
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') void persistPosition()
  })
  const initialized = actions.ready.then(() => setCurrent(title, null))
  void initialized.catch(() => {})
  updateControls()
  return {
    ready: initialized,
    /** @param {string} json */
    async importArrangement(json) {
      if (busy) return false
      busy = true
      updateControls()
      try {
        await initialized
        if (!await allowSwitch()) return false
        await persistPosition()
        await actions.restore(json)
        actions.seek({bar:0, section:0})
        setCurrent('無題のソング', null)
        baseline = ''
        return true
      } finally {
        busy = false
        updateControls()
      }
    },
    /** @param {number} [section] */
    positionChanged(section) { if (!busy && document.body.dataset.appMode === 'free') void persistPosition(section) },
    enter() {
      if (started) return
      started = true
      return run(async () => {
        await initialized
        if (studioDirectoryPicker) {
          try { remembered = await rememberedStudioDirectory() }
          catch {
            if (document.body.dataset.appMode === 'free' && !dialog.open) dialog.showModal()
            report('前回の保存フォルダを確認できませんでした。フォルダを選んでください。')
            return
          }
          if (remembered && await remembered.queryPermission({mode:'readwrite'}) === 'granted') {
            await attach(remembered, {resume:true})
            if (file) return
          }
        }
        if (document.body.dataset.appMode !== 'free') return
        if (!dialog.open) dialog.showModal()
        if (!studioDirectoryPicker) report(unsupported)
      }, '保存フォルダを復元できませんでした。')
    },
  }
}
