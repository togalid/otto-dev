import assert from 'node:assert/strict'
import test from 'node:test'
import {arrangementMixIds, arrangementControlIds, decodeArrangement} from '../dist/arrangement-file.js'
import {decodeStudioStyle} from '../dist/studio-style.js'
import {labStudioSong} from '../dist/studio-lab-song.js'
import {studioLeadTimbre} from '../dist/studio-timbre-fallbacks.js'

const controls = arrangementControlIds.map(id => ({id,value:'',checked:false}))
const blank = JSON.stringify({arrangement:JSON.stringify({format:'oto-arrangement',version:1,controls,
  mix:arrangementMixIds.map(id=>({id,pressed:false})), bassFeel:'straight',bassTones:['root'],drumSteps:null})})
function draft() {
  const voices = {melody:'lead-glass',backing:'electric',guitar:'black',bass:'electric',drums:'black-pearl',chorus:'',strings:'',brass:'',percussion:''}
  return {style:'touhou',bpm:158,rows:[['C',null,'x:5:min:none:0',null],['G',null,null,null]],
    melody:[{beat:1.5,duration:1,midi:97}], bass:[{beat:0,duration:.5,midi:36}],backing:[],drums:[],
    racks:Object.fromEntries(Object.entries(voices).map(([part,voice])=>[part,{
      voice, enabled:['melody','bass','guitar','drums'].includes(part), muted:false, solo:false,volume:1}]))}
}
test('lab draft round-trips through Studio including a short score and mid-bar changes',()=>{
  const lab = draft()
  lab.racks.bass.muted = true
  lab.racks.guitar.solo = true
  lab.racks.guitar.volume = .75
  const {json,message} = labStudioSong(JSON.stringify(lab),blank)
  const song = decodeStudioStyle(json)
  const data = decodeArrangement(song.arrangement,controls.map(({id})=>({id})))
  assert.equal(data.style,'touhou-early-windows')
  assert.equal(data.sections[0].barCount,2)
  assert.equal(data.sections[0].bpm,158)
  assert.deepEqual(data.score.beatSlots[0], [null,null,'x:5:min:none:0',null])
  assert.deepEqual(data.score.slots.slice(0,2), ['C','G'])
  assert.deepEqual(song.melody,lab.melody)
  assert.deepEqual(song.bass,lab.bass)
  assert.deepEqual(data.score.studioAccompaniment.drums, [])
  assert.equal(data.score.studioAccompaniment.drumScore,true)
  assert.equal(data.sections[0].partSettings['chord-timbre'],'pluck')
  assert.equal(data.controls.find(item=>item.id==='chord-volume').value,'30')
  assert.equal(data.mix.find(item=>item.id==='chord-solo').pressed,true)
  assert.equal(data.mix.find(item=>item.id==='bass-mute').pressed,true)
  assert.match(message,/ギター/)
})
test('rejects malformed notes, missing racks, and unintended tempos before importing',()=>{
  for(const edit of [lab=>{lab.bpm=NaN},lab=>{lab.melody[0].midi=400},lab=>{delete lab.racks.drums},lab=>{lab.rows[0][0]=null}]){
    const lab = draft()
    edit(lab)
    assert.throws(()=>labStudioSong(JSON.stringify(lab),blank))
  }
})
test('an empty player melody stays silent and the authored drum level reaches the mixer',()=>{
  const lab = draft()
  lab.melody = []
  lab.drumBaseVolume = .85
  lab.hasEffects = true
  const {json,message} = labStudioSong(JSON.stringify(lab),blank)
  const data = decodeArrangement(decodeStudioStyle(json).arrangement,controls.map(({id})=>({id})))
  assert.equal(data.mix.find(item=>item.id==='melody-mute').pressed,true)
  assert.equal(data.controls.find(item=>item.id==='drum-volume').value,'85')
  assert.match(message,/エフェクト/)
})

test('sample-only leads preserve the distinct Studio preset and Lab handoff sounds',()=>{
  for (const [voice, expected] of [['salamander','lead-glass'], ['black','lead-chip']]) {
    const lab = draft()
    lab.racks.melody.voice = voice
    const {json} = labStudioSong(JSON.stringify(lab),blank)
    const data = decodeArrangement(decodeStudioStyle(json).arrangement,controls.map(({id})=>({id})))
    assert.equal(data.sections[0].partSettings['melody-timbre'],expected)
    assert.equal(studioLeadTimbre(voice,'research-preset'),'lead-round')
  }
})
