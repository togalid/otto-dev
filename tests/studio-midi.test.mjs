import test from 'node:test'
import assert from 'node:assert/strict'
import { Progression } from '../dist/progression.js'
import { captureStudioMidi, encodeStudioMidi, midiSectionRanges } from '../dist/studio-midi.js'

test('MIDI capture runs the playback scheduler across section tempo and meter changes', async () => {
  const player = new Progression({},()=>{},()=>{})
  player.songMode = true
  const base = {...player.sections[0],barCount:3}
  player.sections = [
    {...base,name:'A',startBar:0,endBar:1,bpm:120,meter:4},
    {...base,name:'B',startBar:1,endBar:2,bpm:90,meter:'6/8'},
    {...base,name:'C',startBar:2,endBar:3,bpm:80,meter:4},
  ]
  player.studioBass = ()=>[{beat:4,duration:1,midi:41,velocity:.85}]
  player.studioBacking = ()=>[]
  const bass = await captureStudioMidi(player,'bass')
  assert.deepEqual(bass.measures.map(({bar,bpm,meter})=>[bar,Math.round(bpm),meter]),[[0,120,4],[1,90,'6/8'],[2,80,4]])
  assert.equal(bass.notes[0].pitch,41)
  assert.equal(player.running,false)
  assert.equal(player.selectedSection,0)
  const backing = await captureStudioMidi(player,'chord')
  assert.ok(backing.notes.length>3)
  const bytes = encodeStudioMidi(bass,'bass',1,3)
  assert.equal(Buffer.from(bytes.subarray(0,4)).toString(),'MThd')
  const track = Buffer.from(bytes.subarray(22))
  assert.ok(track.includes(Buffer.from([0,255,88,4,6,3,24,8])))
  assert.ok(track.includes(Buffer.from([0,144,41,108])))
})

test('score section markers are available in a song with one internal section', () => {
  const song = new Progression({},()=>{},()=>{})
  song.sections = [{...song.sections[0],name:'A',startBar:0,barCount:8}]
  song.barSettings = {2:{sectionLabel:'B'},5:{sectionLabel:'C'}}
  assert.deepEqual(midiSectionRanges(song),[
    {label:'A',start:0,end:2},{label:'B',start:2,end:5},{label:'C',start:5,end:8},
  ])
})

test('checked parts share one MIDI file with separate tracks', async () => {
  const {readFile} = await import('node:fs/promises')
  const {JSDOM} = await import('jsdom')
  const {mountStudioMidi} = await import('../dist/studio-midi.js')
  const html = await readFile(new URL('../dist/index.html',import.meta.url),'utf8')
  const {window} = new JSDOM(html)
  const previousDocument = globalThis.document
  globalThis.document = window.document
  try {
    const dialog = document.querySelector('#studio-midi')
    dialog.showModal = () => { dialog.open = true }
    const song = new Progression({},()=>{},()=>{})
    song.sections = [{...song.sections[0],name:"A",startBar:0}]
    song.barSettings = {2:{sectionLabel:'B'}}
    const files = []
    mountStudioMidi(song,()=>1,async(filename,bytes)=>{
      files.push([filename,bytes])
      return true
    })('テスト')
    for (const input of dialog.querySelectorAll('[name=midi-part]')) {
      input.checked = ['melody','bass'].includes(input.value)
    }
    await dialog.querySelector('.studio-song-actions').onsubmit(new window.Event('submit',{cancelable:true}))
    assert.deepEqual(files.map(([filename])=>filename),['テスト-A-B-MIDI.mid'])
    const midi = Buffer.from(files[0][1])
    assert.equal(midi.subarray(0,4).toString(),'MThd')
    assert.equal(midi.readUInt16BE(8),1)
    assert.equal(midi.readUInt16BE(10),2)
    assert.equal(midi.subarray(14,18).toString(),'MTrk')
    const second = 22+midi.readUInt32BE(18)
    assert.equal(midi.subarray(second,second+4).toString(),'MTrk')
    assert.ok(midi.includes(Buffer.from('メロディ')))
    assert.ok(midi.includes(Buffer.from('ベース')))
  } finally {
    globalThis.document = previousDocument
    window.close()
  }
})
