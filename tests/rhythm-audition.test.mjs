import test from 'node:test'
import assert from 'node:assert/strict'
import {createRhythmAudition} from '../dist/rhythm-audition.js'

test('audition repeats the scaled rhythm with its rests and stops queued notes', async t => {
  t.mock.timers.enable({apis:['setInterval']})
  const context = {currentTime:1, state:'running'}
  const attacks = []
  let silenced = 0
  const audition = createRhythmAudition({
    context, async ready() {},
    playAt: ([midi], time, length) => attacks.push([midi, Math.round(time * 1000), length]),
    silence: () => { silenced++ },
  })

  await audition.start(60, [-.5,.5,1], () => 120)
  assert.deepEqual(attacks, [])
  context.currentTime = 1.22
  t.mock.timers.tick(25)
  context.currentTime = 1.47
  t.mock.timers.tick(25)
  assert.deepEqual(attacks, [[60,1270,.25], [60,1520,.5]])
  context.currentTime = 2.02
  t.mock.timers.tick(25)
  context.currentTime = 2.22
  t.mock.timers.tick(25)
  context.currentTime = 2.47
  t.mock.timers.tick(25)
  assert.deepEqual(attacks.slice(2), [[60,2270,.25], [60,2520,.5]])
  audition.stop()
  context.currentTime = 3
  t.mock.timers.tick(25)
  assert.equal(attacks.length, 4)
  assert.equal(silenced, 2)
})

test('leaving while audio initializes prevents stale audition from starting', async () => {
  let ready
  const audition = createRhythmAudition({
    context: {currentTime:1, state:'running'},
    ready: () => new Promise(resolve => { ready = resolve }),
    playAt: () => assert.fail('Canceled audition scheduled a note'),
    silence() {},
  })
  const pending = audition.start(60, [1], () => 120)
  audition.stop()
  ready()
  await pending
})
