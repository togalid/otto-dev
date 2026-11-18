import test from 'node:test'
import assert from 'node:assert/strict'
import {defaultBassModel, renderPhysiGuitarBass} from '../dist/physiguitar-bass.js'

test('bass model controls and effects change the rendered tone without invalid samples', () => {
  const render = patch => renderPhysiGuitarBass(40,.4,.8,{...defaultBassModel,...patch}).samples
  const dry = render({})
  for (const patch of [
    {material:0},{pluck:.05},{width:1},{decay:.8},{damping:.8},{pickup:.4},
    {harmonics:true},{drive:1},{compression:1},{pluck:0,pickup:0,width:0},
  ]) {
    const samples = render(patch)
    assert.ok(samples.every(x => Number.isFinite(x) && Math.abs(x) <= 1))
    assert.ok(samples.some((x,i) => Math.abs(x-dry[i]) > 1e-6),JSON.stringify(patch))
    assert.equal(Math.abs(samples.at(-1)),0)
  }
})
