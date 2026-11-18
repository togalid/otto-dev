import test from 'node:test'
import assert from 'node:assert/strict'
import {chordRange} from '../dist/chord-range.js'

test('a half note starting on beat two covers beats two and three',()=>{
 assert.deepEqual(chordRange(0,1,2,2,()=>4,()=>1),{cells:[{bar:0,beat:1},{bar:0,beat:2}],end:{bar:0,beat:3}})
})
test('a whole note crosses a bar and stops at its original duration',()=>{
 assert.deepEqual(chordRange(0,2,4,2,()=>4,()=>1),{cells:[{bar:0,beat:2},{bar:0,beat:3},{bar:1,beat:0},{bar:1,beat:1}],end:{bar:1,beat:2}})
})
test('compound meter uses eighth-note slot lengths and clips at song end',()=>{
 assert.deepEqual(chordRange(0,3,2,1,()=>6,()=>.5),{cells:[{bar:0,beat:3},{bar:0,beat:4},{bar:0,beat:5}],end:null})
})

test('whole note input stops before the next existing chord and may replace its starting cell', () => {
 for (const distance of [1,2,3,4]) {
  const range = chordRange(0,0,4,2,()=>4,()=>1,(bar,beat)=>bar*4+beat===distance || bar*4+beat===0)
  assert.equal(range.cells.length,distance)
  assert.deepEqual(range.end,{bar:Math.floor(distance/4),beat:distance%4})
 }
})
