import assert from 'node:assert/strict'
import test from 'node:test'

test('desktop MIDI input forwards native ports and note events through one connection', async () => {
  const listeners = new Map()
  let invokes = 0
  globalThis.window = {__TAURI__: {
    core: {async invoke(command) {
      assert.equal(command, 'desktop_connect_midi')
      invokes++
      listeners.get('otto-midi-ports')({payload:['keyboard']})
    }},
    event: {async listen(name, receive) {
      assert.equal(listeners.has(name), false)
      listeners.set(name, receive)
      return () => listeners.delete(name)
    }},
  }}
  try {
    const {createDesktopMidi} = await import('../dist/desktop-platform.js')
    const received = []
    const refreshes = []
    const connect = createDesktopMidi((port, data, time) => received.push({port,data,time}),
      ports => refreshes.push(ports), error => assert.fail(error))
    await Promise.all([connect(), connect()])
    assert.equal(invokes, 1)
    listeners.get('otto-midi-message')({payload:{port:'keyboard',bytes:[0x90,60,100]}})
    listeners.get('otto-midi-message')({payload:{port:'keyboard',bytes:[0x80,60,0]}})
    listeners.get('otto-midi-ports')({payload:[]})
    assert.deepEqual(refreshes, [['keyboard'], []])
    assert.deepEqual(received.map(({port,data}) => [port,data]), [
      ['keyboard',[0x90,60,100]], ['keyboard',[0x80,60,0]],
    ])
    assert.ok(received.every(({time}) => Number.isFinite(time)))
  } finally { delete globalThis.window }
})
