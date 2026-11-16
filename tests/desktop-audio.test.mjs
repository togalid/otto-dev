import assert from 'node:assert/strict'
import test from 'node:test'

test('native audio uses binary IPC and forwards the active Stem abort', async () => {
  const commands = []
  let finish
  globalThis.__TAURI__ = {core:{invoke(command, args, options) {
    commands.push({command, args, options})
    return command === 'desktop_separate_stems'
      ? new Promise(resolve => { finish = resolve })
      : Promise.resolve({desktop_drum_kits:[], desktop_drum_sample:[0, 1]}[command])
  }}}
  try {
    const {loadLocalDrumKits, loadDrumSample, requestStemSeparation} = await import('../dist/desktop-audio.js')
    assert.deepEqual(await loadLocalDrumKits(), [])
    assert.deepEqual(new Uint8Array(await loadDrumSample({id:'kit'}, 'Kick.wav')), new Uint8Array([0, 1]))
    const controller = new AbortController()
    const wav = new ArrayBuffer(44)
    const separation = requestStemSeparation(wav, controller.signal)
    assert.equal(commands.at(-1).args, wav)
    const id = commands.at(-1).options.headers['X-Oto-Stem-Job']
    controller.abort()
    assert.deepEqual(commands.at(-1).args, {id:Number(id)})
    finish(new ArrayBuffer(0))
    await assert.rejects(separation, {name:'AbortError'})
  } finally {
    delete globalThis.__TAURI__
  }
})
