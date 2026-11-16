import test from 'node:test'
import assert from 'node:assert/strict'
import {nearestLiveNote} from '../dist/live-note-judgment.js'

test('accepts matching pitch class in any octave only near an unhit note', () => {
  const notes=[[0,480,60],[480,480,62],[960,480,60]]
  const find=(pitch,tick,hits=new Set())=>nearestLiveNote(notes,pitch,tick,hits,144,x=>x+1920)
  assert.equal(find(72,1920),0)
  assert.equal(find(48,2880),2)
  assert.equal(find(61,1920),-1)
  assert.equal(find(72,2070),-1)
  assert.equal(find(72,1920,new Set([0])),-1)
})
