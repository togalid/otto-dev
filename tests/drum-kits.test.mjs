import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, mkdir, writeFile, rm, symlink } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { EventEmitter } from 'node:events'
import { discoverDrumKits } from '../server/drum-kits.mjs'
import { createStaticHandler } from '../server/static.mjs'
import { bundledDrumKits } from '../dist/drum-kit-manifest.js'

function response() {
  return Object.assign(new EventEmitter(), {
    writeHead(status, headers = {}) { this.status = status; this.headers = headers; return this },
    end(body) { this.body = body; return this },
  })
}
test('drum kit discovery reads new WAVs, skips symlinks, and assigns pads', async () => {
  const root = await mkdtemp(join(tmpdir(), 'oto-kits-'))
  try {
    assert.deepEqual(await discoverDrumKits(root), [])
    await mkdir(join(root, '04_Microhouse'))
    await writeFile(join(root, '04_Microhouse', 'kick.wav'), 'kick')
    await writeFile(join(root, '04_Microhouse', 'snare.wav'), 'snare')
    await symlink(join(root, '04_Microhouse', 'kick.wav'), join(root, '04_Microhouse', 'other.wav'))
    const kits = await discoverDrumKits(root)
    assert.deepEqual(kits[0].samples.map(({id,file}) => [id,file]), [[0,'kick.wav'], [1,'snare.wav']])

    await mkdir(join(root, '05_New'))
    await writeFile(join(root, '05_New', 'hat.wav'), 'hat')
    assert.deepEqual((await discoverDrumKits(root)).map(kit => kit.name), ['04_Microhouse', '05_New'])
  } finally {
    await rm(root, {recursive:true, force:true})
  }
})

test('removed audio is absent from the bundled list and static routes', async () => {
  assert.ok(!bundledDrumKits.some(kit => kit.id === '04_Microhouse'))
  const serve = createStaticHandler()
  for (const url of ['/otto-session-demo.mp3', '/samples/04_Microhouse/68_Kick_SP_06.wav']) {
    const res = response()
    await serve({url, method:'GET', headers:{}}, res)
    assert.notEqual(res.status, 200)
  }
})
