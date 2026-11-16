import test from 'node:test'
import assert from 'node:assert/strict'
import {ottoPart,userPart} from '../dist/cradle-parts.js'

test('the pickup precedes the first displayed bar and preserves both parts', () => {
  assert.equal(ottoPart.length,44)
  assert.equal(userPart.length,46)
  assert.equal(ottoPart[0][0],0)
  assert.equal(userPart[0][0],8*480)
  assert.ok([...ottoPart,...userPart].every(([tick,duration,midi])=>tick>=0&&duration>0&&midi>=0&&midi<=127))
})
