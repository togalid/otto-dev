import test from 'node:test'
import assert from 'node:assert/strict'
import {studioScorePages,studioPageForBar} from '../dist/studio-score-pages.js'
test('breaks and ordinary page limits share the same ordered boundaries',()=>{
 const pages=studioScorePages(20,[11,3,3,0,30])
 assert.deepEqual(pages,[{start:0,end:3},{start:3,end:11},{start:11,end:19},{start:19,end:20}])
 assert.equal(studioPageForBar(pages,3),1)
 assert.equal(studioPageForBar(pages,19),3)
})
