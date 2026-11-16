import test from 'node:test'
import assert from 'node:assert/strict'
import {liveTickAt, ottoPart, userPart} from '../dist/otto-live-parts.js'

test('live MIDI starts with Otto and alternates two-bar phrases after the source offset', () => {
  assert.equal(ottoPart[0][0], 0)
  assert.equal(userPart[0][0], 3840)
  assert.equal(ottoPart.length, 80)
  assert.equal(userPart.length, 80)
  const ottoBars = new Set(ottoPart.map(([tick]) => Math.floor(tick / 1920)))
  const userBars = new Set(userPart.map(([tick]) => Math.floor(tick / 1920)))
  assert.ok([...ottoBars].every(bar => !userBars.has(bar)))
  for (const part of [ottoPart, userPart]) {
    for (const [tick, duration, midi] of part) {
      assert.ok(tick >= 0 && duration > 0 && midi >= 0 && midi <= 127)
    }
  }
})

test('development MIDI placement keeps Otto then user two bars apart', () => {
  assert.equal(liveTickAt(ottoPart[0][0], 8), 7 * 1920)
  assert.equal(liveTickAt(userPart[0][0], 8), 9 * 1920)
  assert.equal(liveTickAt(ottoPart[0][0], 1), 0)
  assert.equal(liveTickAt(ottoPart[0][0], 8, 3), 7 * 1920 + 2 * 480)
  assert.equal(liveTickAt(userPart[0][0], 8, 3) - liveTickAt(ottoPart[0][0], 8, 3), 3840)
})
