import test from 'node:test'
import assert from 'node:assert/strict'
import {liveScorePages, liveScorePageAt} from '../dist/live-score-pages.js'
import {ottoPart,userPart,liveTickAt} from '../dist/otto-live-parts.js'

test('a full empty bar after the user moves the next page to Otto’s restart', () => {
  const pages=liveScorePages(ottoPart,userPart,liveTickAt(0,8),1920)
  assert.deepEqual(pages.slice(0,2),[7,12])
  assert.equal(liveScorePageAt(pages,11),0)
  assert.equal(liveScorePageAt(pages,12),1)
})

test('continuous call and response keeps four-bar pages', () => {
  const pages=liveScorePages([[0,100],[7680,100]],[[3840,100],[11520,100]],0,1920)
  assert.deepEqual(pages,[0,4])
})

test('a longer silent passage advances to the next Otto phrase', () => {
  const pages=liveScorePages([[0,100],[8*1920,100]],[[2*1920,100],[3*1920,100],[10*1920,100]],0,1920)
  assert.deepEqual(pages,[0,8])
  assert.equal(liveScorePageAt(pages,7),0)
  assert.equal(liveScorePageAt(pages,8),1)
})
