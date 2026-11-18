import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createFaustPiano} from '../dist/faust-stk-piano.js'

test('compiled Faust piano produces audible bounded PCM and resets between notes', async () => {
  const render = await createFaustPiano(await readFile(new URL('../dist/vendor/faust-stk-piano.wasm',import.meta.url)))
  const low = render(48,.5,.2,.8)
  const high = render(72,.5,.2,.8)
  assert.notDeepEqual(low.samples,high.samples)
  assert.notDeepEqual(low.samples,render(48,.5,.8,.8).samples)
  assert.deepEqual(low.samples,render(48,.5,.2,.8).samples)
  for (const settings of [
    {hardness:.8,stiffness:.28,detuning:.1,reverb:0},
    {hardness:.1,stiffness:.5,detuning:.1,reverb:0},
    {hardness:.1,stiffness:.28,detuning:.8,reverb:0},
    {hardness:.1,stiffness:.28,detuning:.1,reverb:.2},
  ]) {
    const result = render(48,.5,.2,.8,settings)
    assert.ok(result.samples.every(Number.isFinite))
    assert.notDeepEqual(result.samples,low.samples)
  }
  for (const {samples,sampleRate} of [low,high]) {
    assert.equal(samples.length,Math.round(1.4*sampleRate))
    assert.ok(samples.every(Number.isFinite))
    assert.ok(samples.some(value=>Math.abs(value)>.01))
    assert.equal(Math.abs(samples.at(-1)),0)
  }
})
