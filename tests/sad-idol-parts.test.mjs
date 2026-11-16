import test from 'node:test'
import assert from 'node:assert/strict'
import {ottoPart,userPart} from '../dist/sad-idol-parts.js'
import {liveTickAt} from '../dist/otto-live-parts.js'

test('Sad_Idol preserves the source MIDI positions and both parts', () => {
  assert.equal(ottoPart.length,68)
  assert.equal(userPart.length,58)
  assert.equal(liveTickAt(ottoPart[0][0],5),16*480)
  assert.equal(liveTickAt(userPart[0][0],5),24*480)
  assert.ok([...ottoPart,...userPart].every(([tick,duration,midi])=>tick>=0 && duration>0 && midi>=0 && midi<=127))
})
