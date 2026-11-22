import assert from 'node:assert/strict'
import test from 'node:test'
import { decodeStudioStyle, fillEmptyDrumBars } from '../dist/studio-style.js'

test('legacy studio styles without bass retain melody and load an empty bass track', () => {
  const saved = {arrangement:'{}', melody:[{beat:-1, duration:1, midi:53}]}
  assert.deepEqual(decodeStudioStyle(JSON.stringify(saved)), {...saved, bass:[]})
})

test('studio styles preserve an explicit sheet format marker', () => {
  const saved = {arrangement:'{}', melody:[], bass:[], studioSheets:true}
  assert.deepEqual(decodeStudioStyle(JSON.stringify(saved)), saved)
  assert.throws(() => decodeStudioStyle(JSON.stringify({...saved, studioSheets:'true'})), /Invalid Studio style/)
})

test('studio styles preserve and validate unpitched rhythm notes', () => {
  const saved = {arrangement:'{}', melody:[{beat:0, duration:.5, midi:76, unpitched:true, notationSplit:.25}]}
  assert.deepEqual(decodeStudioStyle(JSON.stringify(saved)), {...saved, bass:[]})
  assert.throws(() => decodeStudioStyle(JSON.stringify({...saved, melody:[{...saved.melody[0], unpitched:'yes'}]})), /Invalid Studio style/)
  assert.throws(() => decodeStudioStyle(JSON.stringify({...saved, melody:[{...saved.melody[0], notationSplit:.5}]})), /Invalid Studio style/)
})

test('studio style validation uses separate pitch ranges for melody and bass', () => {
  const note = {beat:0, duration:1, midi:28}
  const saved = {arrangement:'{}', melody:[], bass:[note]}
  assert.deepEqual(decodeStudioStyle(JSON.stringify(saved)), saved)
  const relative = {...saved, bass:[{...note, role:'R'}]}
  assert.deepEqual(decodeStudioStyle(JSON.stringify(relative)), relative)
  assert.throws(() => decodeStudioStyle(JSON.stringify({...saved, bass:[{...note, role:'invalid'}]})), /Invalid Studio style/)
  assert.equal(decodeStudioStyle(JSON.stringify({...saved, bassAccent:'back'})).bassAccent, 'back')
  assert.throws(() => decodeStudioStyle(JSON.stringify({...saved, bassAccent:'invalid'})), /Invalid Studio style/)
  assert.throws(() => decodeStudioStyle(JSON.stringify({...saved, melody:[note]})), /Invalid Studio style/)
  assert.throws(() => decodeStudioStyle(JSON.stringify({...saved, bass:[{...note, midi:61}]})), /Invalid Studio style/)
})

test('Studio accompaniment accepts old files and validates recorded pitches and pad indices', async () => {
  const {decodeStudioAccompaniment} = await import('../dist/studio-style.js')
  assert.deepEqual(decodeStudioAccompaniment(undefined), {backing:[], drums:[]})
  const notes = {backing:[{beat:4, duration:1, midi:33}], drums:[{beat:4, duration:.5, midi:7}]}
  assert.deepEqual(decodeStudioAccompaniment(JSON.parse(JSON.stringify(notes))), notes)
  const fullPickup = {...notes, drums:[{beat:-4,duration:.25,midi:0}]}
  assert.deepEqual(decodeStudioAccompaniment(JSON.parse(JSON.stringify(fullPickup))), fullPickup)
  const patterns = [[{beat:0,duration:.25,midi:0}],null,[],null]
  assert.deepEqual(decodeStudioAccompaniment({...notes, drumPatterns:patterns}).drumPatterns, patterns)
  assert.throws(() => decodeStudioAccompaniment({...notes, drumPatterns:[[{beat:4,duration:.25,midi:0}],null,null,null]}), /Invalid drum patterns/)
  assert.deepEqual(decodeStudioAccompaniment({...notes, drumAssignments:[0,1,2,3]}).drumAssignments, [0,1,2,3])
  assert.throws(() => decodeStudioAccompaniment({...notes, drumAssignments:[4]}), /Invalid drum assignments/)
  assert.throws(() => decodeStudioAccompaniment({...notes, drums:[{...notes.drums[0], midi:8}]}), /Invalid Studio accompaniment/)
})


test('drum playback resolves assigned patterns by bar and preserves legacy recordings', async () => {
  const {drumPlaybackNotes} = await import('../dist/studio-style.js')
  const original = [{beat:-1,duration:.25,midi:1},{beat:4,duration:.25,midi:3}]
  const empty = [null,null,null,null]
  assert.equal(drumPlaybackNotes([], empty, [], 4), undefined)
  assert.deepEqual(drumPlaybackNotes(original, empty, [], 4).map(n => n.beat), [-1,4])
  const patterns = [[{beat:0,duration:.25,midi:0}], [{beat:1,duration:.25,midi:2}], null, []]
  const played = drumPlaybackNotes(original, patterns, [0,1,2,3], 4)
  assert.deepEqual(played.map(({beat,midi}) => ({beat,midi})), [{beat:-1,midi:1},{beat:0,midi:0},{beat:5,midi:2},{beat:8,midi:0}])
  assert.deepEqual(drumPlaybackNotes([], patterns, [], 3).map(n => n.beat), [0,4,8])
  assert.deepEqual(drumPlaybackNotes([], patterns, [2,3], 2).map(n => n.beat), [0])
  assert.deepEqual(drumPlaybackNotes([], [[],null,null,null], [], 4), [])
  assert.deepEqual(drumPlaybackNotes(original, [null,[],null,null], [0,2], 2).map(n=>n.beat), [-1,4])
})


test('new drum scores start with a kick on each beat', async () => {
  const {defaultDrumNotes, decodeStudioAccompaniment} = await import('../dist/studio-style.js')
  assert.deepEqual(defaultDrumNotes(2).map(({beat, midi})=>[beat,midi]),
    Array.from({length:8}, (_, beat)=>[beat,0]))
  assert.equal(decodeStudioAccompaniment({backing:[], drums:[], drumScore:true}).drumScore, true)
})

test('Studio styles preserve bass page links and reject links on the first page', () => {
  const saved = {arrangement:'{}', melody:[], bass:[], bassTechniques:{0:'straight8',1:'previous',2:'none',3:'custom'}}
  assert.deepEqual(decodeStudioStyle(JSON.stringify(saved)), saved)
  assert.throws(() => decodeStudioStyle(JSON.stringify({...saved, bassTechniques:{0:'previous'}})), /Invalid Studio style/)
})

test('original page references round-trip in all four Studio parts', async () => {
  const {decodeStudioAccompaniment} = await import('../dist/studio-style.js')
  const melodyTechniques = {0:'page:3', 3:'custom'}
  const bassTechniques = {0:'straight8', 1:'previous', 2:'custom', 4:'page:2'}
  const drumsTechniques = {1:'custom', 2:'page:1'}
  const backingTechniques = {0:'custom', 2:'page:0'}
  const studioAccompaniment = {backing:[], drums:[], drumsTechniques, backingTechniques}
  const saved = {arrangement:'{}', melody:[], bass:[], melodyTechniques, bassTechniques}
  assert.deepEqual(decodeStudioStyle(JSON.stringify(saved)), saved)
  assert.deepEqual(decodeStudioAccompaniment(JSON.parse(JSON.stringify(studioAccompaniment))), studioAccompaniment)
})

test('cyclic, self and malformed references are rejected before restoring a Studio part', async () => {
  const {decodeStudioAccompaniment} = await import('../dist/studio-style.js')
  for (const map of [{0:'page:0'}, {1:'page:1'}, {1:'page:2', 2:'page:1'}, {2:'page:01'}, {2:'page:-1'}]) {
    for (const field of ['melodyTechniques', 'bassTechniques']) {
      assert.throws(() => decodeStudioStyle(JSON.stringify({arrangement:'{}', melody:[], [field]:map})), /Invalid Studio style/)
    }
    for (const field of ['backingTechniques', 'drumsTechniques']) {
      assert.throws(() => decodeStudioAccompaniment({backing:[], drums:[], [field]:map}), /Invalid .* techniques/)
    }
  }
})

test('Studio songs preserve explicit score page breaks on save and load', () => {
  const saved = {arrangement:'{}', melody:[], bass:[], scorePageBreaks:[12, 5, 12]}
  assert.deepEqual(decodeStudioStyle(JSON.stringify(saved)).scorePageBreaks, [5, 12])
  assert.throws(() => decodeStudioStyle(JSON.stringify({...saved, scorePageBreaks:[0]})), /Invalid Studio style/)
})

test('empty drum bars receive four kicks while authored bars stay intact', () => {
 const notes=[{beat:4.5,duration:.25,midi:1}]
 const result=fillEmptyDrumBars(notes,3)
 assert.deepEqual(result.filter(note=>note.beat<4).map(note=>[note.beat,note.midi]),[[0,0],[1,0],[2,0],[3,0]])
 assert.deepEqual(result.filter(note=>note.beat>=4 && note.beat<8),notes)
 assert.deepEqual(result.filter(note=>note.beat>=8).map(note=>note.beat),[8,9,10,11])
})

test('Studio chord and backing page inheritance round-trips and validates saved page positions', async () => {
  const {decodeStudioAccompaniment} = await import('../dist/studio-style.js')
  const chordPageInheritance = {detached:[8, 16]}
  const backingPageInheritance = {detached:[8]}
  const song = {arrangement:'{}', melody:[], chordPageInheritance}
  assert.deepEqual(decodeStudioStyle(JSON.stringify(song)).chordPageInheritance, chordPageInheritance)
  const accompaniment = {backing:[], drums:[], backingPageInheritance}
  assert.deepEqual(decodeStudioAccompaniment(accompaniment).backingPageInheritance, backingPageInheritance)
  assert.throws(() => decodeStudioStyle(JSON.stringify({...song, chordPageInheritance:{detached:[0]}})), /Invalid Studio style/)
  assert.throws(() => decodeStudioAccompaniment({...accompaniment, backingPageInheritance:{detached:['8']}}), /Invalid backing page inheritance/)
})

test('saved chord notation survives decoding and old or unknown values remain optional', () => {
  const saved = {arrangement:'{}', melody:[], bass:[]}
  for (const chordNotation of ['chord','number','roman']) assert.equal(decodeStudioStyle(JSON.stringify({...saved,chordNotation})).chordNotation, chordNotation)
  assert.equal(decodeStudioStyle(JSON.stringify(saved)).chordNotation, undefined)
  assert.equal(decodeStudioStyle(JSON.stringify({...saved,chordNotation:'unknown'})).chordNotation, undefined)
})

test('Studio saves the optional numeric chord overlay', () => {
  const saved = {arrangement:'{}', melody:[], bass:[], showChordNumbers:true}
  assert.equal(decodeStudioStyle(JSON.stringify(saved)).showChordNumbers, true)
  assert.equal(decodeStudioStyle(JSON.stringify({...saved, showChordNumbers:false})).showChordNumbers, false)
  assert.equal(decodeStudioStyle(JSON.stringify({...saved, showChordNumbers:'invalid'})).showChordNumbers, undefined)
})

test('saved electric bass settings round-trip with defaults for missing controls', () => {
  const song = {arrangement:'{}',melody:[],bass:[],electricBass:{drive:.7,harmonics:true,brightness:.33}}
  const decoded = decodeStudioStyle(JSON.stringify(song))
  assert.equal(decoded.electricBass.drive,.7)
  assert.equal(decoded.electricBass.harmonics,true)
  assert.equal(decoded.electricBass.brightness,.33)
  assert.equal(decoded.electricBass.pluck,.23)
  assert.deepEqual(decodeStudioStyle(JSON.stringify(decoded)),decoded)
})
