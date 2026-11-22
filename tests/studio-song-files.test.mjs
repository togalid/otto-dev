import test from 'node:test'
import assert from 'node:assert/strict'
import {listStudioSongs, readStudioPosition, readStudioSong, writeStudioPosition, writeStudioSong} from '../dist/studio-song-files.js'

function testDirectory() {
  const files = new Map()
  return {
    files,
    failWrite: '',
    async *keys() { yield* files.keys() },
    async removeEntry(name) { files.delete(name) },
    async getFileHandle(name, {create = false} = {}) {
      if (!files.has(name)) {
        if (!create) throw new DOMException('Missing test file', 'NotFoundError')
        files.set(name, new File([], name))
      }
      return {
        async getFile() { return files.get(name) },
        createWritable: async () => {
          let pending
          return {
            async write(content) { pending = content },
            close: async () => {
              if (name === this.failWrite) throw new Error('Write failed')
              files.set(name, new File([pending], name))
            },
            async abort() {},
          }
        },
      }
    },
  }
}

test('a folder stores song data, reference audio and independent playback metadata', async () => {
  const directory = testDirectory()
  assert.equal(await readStudioPosition(directory), null)
  const audio = {file:new File(['audio data'], 'original.mp3'), offset:.75}
  const first = await writeStudioSong(directory, null, {name:'練習曲', json:'{"notes":[60]}', audio})
  const second = await writeStudioSong(directory, null, {name:'練習曲', json:'{"notes":[62]}'})
  assert.notEqual(first, second)
  await writeStudioPosition(directory, {file:first, bar:12, section:2})
  assert.deepEqual(await readStudioPosition(directory), {file:first, bar:12, section:2})
  await writeStudioPosition(directory, {file:first, bar:12, section:2, view:'backing'})
  assert.deepEqual(await readStudioPosition(directory), {file:first, bar:12, section:2, view:'backing'})
  for (const notation of ['chord', 'number', 'roman']) {
    await writeStudioPosition(directory, {file:first, bar:12, section:2, view:'backing', notation})
    assert.deepEqual(await readStudioPosition(directory), {file:first, bar:12, section:2, view:'backing', notation})
  }
  assert.equal((await listStudioSongs(directory)).length, 2)

  const reopened = await readStudioSong(directory, first)
  assert.equal(reopened.audio.file.name, 'original.mp3')
  assert.equal(await reopened.audio.file.text(), 'audio data')
  assert.equal(reopened.audio.offset, .75)
  assert.equal(await writeStudioSong(directory, first, {...reopened, name:'練習曲（編集）'}), first)
  assert.equal([...directory.files.keys()].filter(name => name.endsWith('.oto-audio')).length, 1)
  assert.equal((await readStudioSong(directory, first)).name, '練習曲（編集）')
})

test('a failed song rewrite preserves the prior song and its reference audio', async () => {
  const directory = testDirectory()
  const audio = {file:new File(['first'], 'reference.mp3'), offset:1}
  const file = await writeStudioSong(directory, null, {name:'曲', json:'{}', audio})
  directory.failWrite = file
  await assert.rejects(writeStudioSong(directory, file, {
    name:'差し替え', json:'{}', audio:{file:new File(['second'], 'new.mp3'), offset:0},
  }), /Write failed/)
  assert.equal(await (await readStudioSong(directory, file)).audio.file.text(), 'first')
  assert.equal([...directory.files.keys()].filter(name => name.endsWith('.oto-audio')).length, 1)
})

test('the desktop bridge restores its folder and round trips song audio and position', async () => {
  const fileBytes = new Map()
  const picked = {id:1, name:'テスト曲フォルダ'}
  let remembered = null
  let chooseResult = picked
  const previousWindow = globalThis.window
  globalThis.window = {__TAURI__:{core:{async invoke(command, args, options) {
    switch (command) {
      case 'studio_folder_pick': return chooseResult
      case 'studio_folder_current': return remembered
      case 'studio_folder_access': return args.folder === picked.id
      case 'studio_folder_remember': assert.equal(args.folder, picked.id); remembered = picked; return
      case 'studio_files_list': assert.equal(args.folder, picked.id); return [...fileBytes.keys()]
      case 'studio_file_read':
        assert.equal(args.folder, picked.id)
        if (!fileBytes.has(args.name)) throw 'NotFoundError'
        return fileBytes.get(args.name)
      case 'studio_file_write':
        assert.ok(args instanceof ArrayBuffer)
        assert.equal(options.headers['x-oto-studio-folder'], String(picked.id))
        fileBytes.set(options.headers['x-oto-studio-name'], args)
        return
      default: assert.fail('Unexpected command: ' + command)
    }
  }}}}
  try {
    const desktop = await import('../dist/studio-song-files.js?desktop-bridge')
    assert.equal(await desktop.rememberedStudioDirectory(), undefined)
    const folder = await desktop.studioDirectoryPicker({id:'oto-studio', mode:'readwrite'})
    assert.equal(folder.name, picked.name)
    assert.equal(await folder.queryPermission(), 'granted')
    assert.equal(await desktop.readStudioPosition(folder), null)
    await desktop.rememberedStudioDirectory(folder)

    const audio = {file:new File([new Uint8Array([0, 255, 128])], 'reference.mp3'), offset:.25}
    const song = await desktop.writeStudioSong(folder, null, {name:'試奏', json:'{}', audio})
    const position = {file:song, bar:4, section:0}
    await desktop.writeStudioPosition(folder, position)
    const restored = await desktop.rememberedStudioDirectory()
    assert.ok(await desktop.isSameStudioDirectory(folder, restored))
    assert.deepEqual(await desktop.readStudioPosition(restored), position)
    assert.deepEqual(await desktop.listStudioSongs(restored), [{file:song, name:'試奏'}])
    await desktop.writeStudioPosition(folder, {...position, recentFiles:[song, 'invalid', song]})
    assert.deepEqual(await desktop.readStudioPosition(restored), {...position, recentFiles:[song]})
    const reopened = await desktop.readStudioSong(restored, song)
    assert.equal(reopened.audio.file.name, audio.file.name)
    assert.equal(reopened.audio.offset, audio.offset)
    assert.deepEqual(await reopened.audio.file.bytes(), await audio.file.bytes())

    chooseResult = null
    await assert.rejects(desktop.studioDirectoryPicker({id:'oto-studio', mode:'readwrite'}), {name:'AbortError'})
  } finally {
    if (previousWindow === undefined) delete globalThis.window
    else globalThis.window = previousWindow
  }
})
