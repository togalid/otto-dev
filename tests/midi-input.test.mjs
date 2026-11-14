import test from 'node:test'
import assert from 'node:assert/strict'
import { JSDOM } from 'jsdom'
import { mountMidiInput } from '../dist/keyboard.js'

test('repeated note-on while held produces one attack, and a new press works after note-off', async () => {
  const dom = new JSDOM('<div id="midi"></div>', {url:'http://localhost', pretendToBeVisual:true})
  const names = ['window', 'document', 'navigator', 'localStorage']
  const previous = names.map(name => Object.getOwnPropertyDescriptor(globalThis, name))
  names.forEach(name => Object.defineProperty(globalThis, name, {configurable:true, writable:true, value:dom.window[name]}))
  try {
    const input = {id:'keyboard', state:'connected', onmidimessage:null}
    Object.defineProperty(navigator, 'requestMIDIAccess', {configurable:true, value:async () => ({inputs:new Map([[input.id, input]])})})
    const events = []
    const midi = mountMidiInput({ready:async()=>{}, attack:note=>events.push(['on',note]), release:note=>events.push(['off',note])}, document.querySelector('#midi'))
    await midi.connect()
    const send = (status, note, velocity) => input.onmidimessage({data:[status,note,velocity], timeStamp:0})
    send(0x90, 60, 100)
    send(0x90, 60, 100)
    send(0x80, 60, 0)
    send(0x90, 60, 100)
    send(0x90, 60, 0)
    assert.deepEqual(events, [['on',60],['off',60],['on',60],['off',60]])
  } finally {
    names.forEach((name, index) => previous[index] ? Object.defineProperty(globalThis, name, previous[index]) : delete globalThis[name])
    dom.window.close()
  }
})
