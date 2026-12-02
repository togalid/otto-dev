import test from 'node:test'
import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import { createAppServer } from '../server.mjs'
import { createStaticHandler } from '../server/static.mjs'

function response() {
  return Object.assign(new EventEmitter(), {
    writeHead(status, headers = {}) { this.status = status; this.headers = headers; return this },
    end(body) { this.body = body; this.writableEnded = true; return this },
  })
}
function request(url = '/', headers = {}, method = 'GET') { return { url, headers, method } }

test('public Web serves tutorial lessons and rejects Studio entry points and APIs', async () => {
  const [serve] = createAppServer().listeners('request')
  for (const path of ['/', '/index.html']) {
    const res = response()
    await serve(request(path), res)
    assert.equal(res.status, 200)
    assert.match(res.body.toString(), /src="\.\/tutorial-web\.js(?:\?[^"]*)?"/)
  }
  for (const path of ['/tutorial-web.js', '/tutorial-view.js', '/drum-tutorial.js', '/composition-tutorial.js', '/composition-accompaniment.js', '/backing.js', '/tutorial-band.js', '/research-audio/genre-samples.js', '/research-audio/samples/backing-guitar/black/c4.wav']) {
    const res = response()
    await serve(request(path, {}, 'HEAD'), res)
    assert.equal(res.status, 200)
  }
  for (const path of ['/app.js', '/studio-editors.js', '/studio-loop.css', '/studio-tools-dock.js', '/song-session.js', '/song-sketch.js', '/otto-live.mp3', '/staff-placement.html', '/vue-transport/index.html', '/chord-pad.html', '/api/drum-kits', '/api/stems']) {
    const res = response()
    await serve(request(path, {}, path === '/api/stems' ? 'POST' : 'GET'), res)
    assert.equal(res.status, 404)
  }
})

test('static reloads revalidate without rereading or retransmitting; edits invalidate cache', async () => {
  let reads = 0, version = 1
  const serve = createStaticHandler({
    read: async () => { reads++; return Buffer.from(`version ${version}`) },
    metadata: async () => ({ mtimeMs: version, ctimeMs: version, size: 9, ino: 1 }),
  })
  const first = response(), parallel = response()
  await Promise.all([serve(request(), first), serve(request('/index.html'), parallel)])
  assert.equal(reads, 1)
  assert.equal(first.status, 200)
  const second = response()
  await serve(request('/', { 'if-none-match': `W/${first.headers.ETag}` }), second)
  assert.equal(second.status, 304)
  assert.equal(second.body, undefined)
  assert.equal(reads, 1)
  version++
  const edited = response()
  await serve(request('/', { 'if-none-match': first.headers.ETag }), edited)
  assert.equal(edited.status, 200)
  assert.equal(reads, 2)
  assert.notEqual(edited.headers.ETag, first.headers.ETag)
})

test('static handler rejects private paths and writes, serves HEAD without body, recovers failed reads', async () => {
  let fail = true, reads = 0
  const serve = createStaticHandler({
    read: async () => { reads++; if (fail) throw Error('transient'); return Buffer.from('ok') },
    metadata: async () => ({ mtimeMs: 1, ctimeMs: 1, size: 2, ino: 1 }),
  })
  for (const path of ['/server.mjs', '/../package.json', '/.env']) {
    const res = response(); await serve(request(path), res); assert.equal(res.status, 404)
  }
  const post = response(); await serve(request('/', {}, 'POST'), post); assert.equal(post.status, 405)
  assert.equal(reads, 0)
  const failed = response(); await serve(request(), failed); assert.equal(failed.status, 500)
  fail = false
  const head = response(); await serve(request('/', {}, 'HEAD'), head)
  assert.equal(head.status, 200); assert.equal(head.body, undefined); assert.equal(reads, 2)
})
