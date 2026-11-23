import test from 'node:test'
import assert from 'node:assert/strict'
import {editBarNotes, editBarSettings, editBarBreaks} from '../dist/studio-bar-edit.js'

test('bar insertion and deletion preserve notes around the cut', () => {
 const notes = [{beat:-1,duration:1,midi:60}, {beat:2,duration:4,midi:62,notationSplit:2}, {beat:8,duration:1,midi:64}]
 const inserted = editBarNotes(notes, 1, 'insert')
 assert.deepEqual(inserted.map(({beat,duration})=>[beat,duration]), [[-1,1],[2,2],[8,2],[12,1]])
 assert.deepEqual(editBarNotes(inserted, 1, 'delete').map(({beat,duration})=>[beat,duration]), [[-1,1],[2,2],[4,2],[8,1]])
 assert.throws(()=>editBarNotes([{beat:2,duration:4,tuplet:3}],1,'insert'),/連符/)
 assert.deepEqual(editBarSettings({0:{meter:4},2:{meter:2}},1,'insert'),{0:{meter:4},3:{meter:2}})
 assert.deepEqual(editBarBreaks([4,8],4,'delete'),[4,7])
})

test('song bar edits move all parts, metadata, section ranges, and retain hidden score', async () => {
 const {editStudioSongBars} = await import('../dist/studio-bar-edit.js')
 const {encodeArrangement, decodeArrangement, arrangementMixIds} = await import('../dist/arrangement-file.js')
 const {decodeStudioStyle} = await import('../dist/studio-style.js')
 const {genres} = await import('../dist/groove.js')
 const controls=[{id:'genre',value:genres[0].id,checked:false},{id:'genre-group',value:genres[0].group,checked:false}]
 const mix=arrangementMixIds.map(id=>({id,pressed:false}))
 const score={slots:['FM7','G','Em7','Am7','FM7','G','Em7','Am7'],beatSlots:Array.from({length:8},()=>[null,null,null,null]),modulation:[0,0,0,0],bassFeel:'straight',bassTones:[],drumSteps:null,barSettings:{2:{meter:2}},studioAccompaniment:{backing:[{beat:8,duration:1,midi:60}],drums:[{beat:8,duration:.25,midi:0}]}}
 const sections=[{...score,startBar:0,endBar:3,barCount:4,advance:false},{...score,startBar:3,endBar:4,barCount:4,advance:false}]
 const original=JSON.stringify({arrangement:encodeArrangement(controls,mix,score,sections),melody:[{beat:8,duration:1,midi:60}],bass:[{beat:8,duration:1,midi:36}],scorePageBreaks:[2]})
 const result=decodeStudioStyle(editStudioSongBars(original, 1, 'insert', [0,0,0,0]))
 const decoded=decodeArrangement(result.arrangement,controls.map(({id})=>({id})))
 assert.deepEqual(decoded.score.slots.slice(0,5),['FM7','FM7','G','Em7','Am7'])
 assert.equal(decoded.score.slots[8], 'Am7')
 assert.equal(decoded.score.barSettings[3].meter,2)
 assert.ok(Object.values(decoded.score.barSettings).every(settings=>settings.key === undefined))
 assert.deepEqual(decoded.sections.map(({startBar,endBar})=>[startBar,endBar]),[[0,4],[4,5]])
 assert.deepEqual(result.melody.map(n=>n.beat),[12])
 assert.deepEqual(result.bass.map(n=>n.beat),[12])
 assert.equal(decoded.score.studioAccompaniment.backing[0].beat,12)
 assert.ok(decoded.score.studioAccompaniment.drums.some(n=>n.beat===12))
 assert.deepEqual(result.scorePageBreaks,[3])
 const removed=decodeStudioStyle(editStudioSongBars(original,3,'delete',[0,0,0,0]))
 const removedScore=decodeArrangement(removed.arrangement,controls.map(({id})=>({id})))
 assert.deepEqual(removedScore.sections.map(({startBar,endBar})=>[startBar,endBar]),[[0,3]])
})

test('bar menu exposes insert and delete for the selected measure', async () => {
 const {JSDOM} = await import('jsdom')
 const dom = new JSDOM('<button data-page-bar="3">4</button>')
 const globals=['window','document','Element','HTMLElement']
 const previous=globals.map(name=>Object.getOwnPropertyDescriptor(globalThis,name))
 globals.forEach(name=>Object.defineProperty(globalThis,name,{configurable:true,writable:true,value:dom.window[name]}))
 try {
  dom.window.HTMLDialogElement.prototype.showModal=function(){this.open=true}
  dom.window.HTMLDialogElement.prototype.close=function(){this.open=false}
  const {mountStudioPageMenu}=await import('../dist/studio-page-menu.js')
  const calls=[]
  mountStudioPageMenu({breaks:()=>[],sectionLabel:()=>undefined,setSectionLabel(){},toggle(){},show(){},bpm:()=>120,setBpm(){},meter:()=>4,setMeter(){},key:()=>0,keyLabel:(bar,key)=>`${bar}:${key}`,setKey(){},async editBar(bar,operation){calls.push([bar,operation])}})
  const open=()=>document.querySelector('[data-page-bar]').dispatchEvent(new dom.window.MouseEvent('contextmenu',{bubbles:true,cancelable:true}))
  open()
  const buttons=[...document.querySelectorAll('dialog button')]
  buttons.find(button=>button.textContent==='この小節の前に挿入').click()
  await Promise.resolve()
  open()
  buttons.find(button=>button.textContent==='この小節を削除').click()
  await Promise.resolve()
  assert.deepEqual(calls,[[3,'insert'],[3,'delete']])
 } finally {
  globals.forEach((name,index)=>previous[index] ? Object.defineProperty(globalThis,name,previous[index]) : delete globalThis[name])
  dom.window.close()
 }
})

test('saving a measure label closes the menu without affecting the sheet range', async () => {
 const {JSDOM} = await import('jsdom')
 const dom = new JSDOM('<button data-page-bar="3">4</button><button data-page-bar="0">1</button>')
 const globals=['window','document','Element','HTMLElement']
 const previous=globals.map(name=>Object.getOwnPropertyDescriptor(globalThis,name))
 globals.forEach(name=>Object.defineProperty(globalThis,name,{configurable:true,writable:true,value:dom.window[name]}))
 try {
  dom.window.HTMLDialogElement.prototype.showModal=function(){this.open=true}
  dom.window.HTMLDialogElement.prototype.close=function(){this.open=false}
  const {mountStudioPageMenu}=await import('../dist/studio-page-menu.js')
  const breaks=[], labels=[], shown=[], keyChanges=[], bpmChanges=[]
  mountStudioPageMenu({breaks:()=>breaks,sectionLabel:()=>undefined,
   setSectionLabel:(bar,label)=>labels.push([bar,label]),toggle:bar=>breaks.push(bar),show:bar=>shown.push(bar),bpm:()=>120,setBpm:(...args)=>bpmChanges.push(args),meter:()=>4,setMeter(){},key:()=>0,keyLabel:(bar,key)=>`${bar}:${key}`,setKey:(...args)=>keyChanges.push(args)})
  const open=bar=>document.querySelector(`[data-page-bar="${bar}"]`).dispatchEvent(new dom.window.MouseEvent('contextmenu',{bubbles:true,cancelable:true}))
  const dialog=document.querySelector('dialog')
  const save=[...dialog.querySelectorAll('button')].find(button=>button.textContent==='セクション名を保存')
  open(3)
  assert.doesNotMatch(dialog.textContent,/この小節から改ページ|この小節を飛ばす/)
  assert.equal(dialog.querySelector('[aria-label="拍子の適用範囲"]').value,'single')
  assert.equal(dialog.querySelector('[aria-label="転調の適用範囲"]').value,'following')
  const keySelect=dialog.querySelectorAll('select')[2]
  assert.equal(keySelect.selectedOptions[0].textContent,'3:0')
  assert.equal(keySelect.options[2].textContent,'3:2')
  keySelect.value='2'
  ;[...dialog.querySelectorAll('button')].find(button=>button.textContent==='転調する').click()
  assert.deepEqual(keyChanges,[[3,2,false]])
  open(3)
  const bpmInput=dialog.querySelector('[aria-label="BPM"]')
  assert.equal(bpmInput.value,'120')
  bpmInput.value='145'
  ;[...dialog.querySelectorAll('button')].find(button=>button.textContent==='BPMを変更').click()
  assert.deepEqual(bpmChanges,[[3,145]])
  open(3)
  dialog.querySelector('input').value='サビ'
  save.click()
  assert.equal(dialog.open,false)
  assert.deepEqual(breaks,[])
  open(3)
  save.click()
  open(0)
  save.click()
  assert.deepEqual(breaks,[])
  assert.deepEqual(labels,[[3,'サビ'],[3,undefined],[0,undefined]])
  assert.deepEqual(shown,[3,3,0])
 } finally {
  globals.forEach((name,index)=>previous[index] ? Object.defineProperty(globalThis,name,previous[index]) : delete globalThis[name])
  dom.window.close()
 }
})

test('deleting the start of a meter and tempo change preserves following bars', async () => {
 const {editStudioSongBars}=await import('../dist/studio-bar-edit.js')
 const slots=Array(8).fill('C'), beatSlots=Array.from({length:8},()=>[null,null,null,null])
 beatSlots[0][2]='G'
 const score={slots,beatSlots,modulation:[0,0,0,0],barSettings:{1:{meter:2,bpm:96}},sections:[{slots,beatSlots,modulation:[0,0,0,0],startBar:0,endBar:4,barCount:4}]}
 const song=JSON.stringify({arrangement:JSON.stringify(score),melody:[],bass:[]})
 const timing={meters:[4,2,2,2],bpms:[120,96,96,96],baseMeter:4,baseBpm:120}
 const removed=JSON.parse(JSON.parse(editStudioSongBars(song,1,'delete',[0,0,0,0],0,timing)).arrangement)
 assert.deepEqual(removed.barSettings[1],{meter:2,bpm:96})
 const inserted=JSON.parse(JSON.parse(editStudioSongBars(song,1,'insert',[0,0,0,0],0,timing)).arrangement)
 assert.equal(inserted.slots[1], 'G')
})

function sheetSong() {
 const slots=['C','Dm','Em','F','G','Am','Bdim','C']
 const beatSlots=slots.map(()=>[null,null,null,null])
 const modulation=[0,0,0,0]
 const common={slots,beatSlots,modulation,barCount:8,advance:false,meter:4,key:0}
 const arrangement={
   slots,beatSlots,modulation,barSettings:{1:{bpm:126,sectionLabel:'Verse'},5:{meter:3}},
   sections:[
     {...common,name:'A',startBar:0,endBar:4,bpm:120},
     {...common,name:'B',startBar:4,endBar:8,bpm:100,partSettings:{'bass-pattern':'off'},performance:{key:0}},
   ],
   studioAccompaniment:{
     backing:[{beat:16,duration:1,midi:60}],
     drums:[{beat:20,duration:.25,midi:0}],
     drumAssignments:[0,1,0,0,3,2],
     backingPageInheritance:{detached:[]},
   },
 }
 return JSON.stringify({
   studioSheets:true, arrangement:JSON.stringify(arrangement), melody:[{beat:15,duration:2,midi:60}],
   bass:[{beat:4,duration:1,midi:36}], bassTechniques:{0:'straight4',1:'previous'},
   chordPageInheritance:{detached:[]},
 })
}

test('moving a sheet preserves part events, timing, extensions and technique links', async () => {
 const {reorderStudioSongSheets}=await import('../dist/studio-bar-edit.js')
 const timing={meters:[4,4,4,4,4,3,3,3],bpms:[120,126,126,126,100,100,100,100],baseMeter:4,baseBpm:120}
 const song=JSON.parse(reorderStudioSongSheets(sheetSong(),1,0,[0,0,0,0,0,0,0,0],0,timing))
 const score=JSON.parse(song.arrangement)
 assert.deepEqual(score.sections.map(({name,startBar,endBar})=>[name,startBar,endBar]),[['B',0,4],['A',4,8]])
 assert.equal(score.sections[0].partSettings['bass-pattern'],'off')
 assert.deepEqual(score.slots,['G','Am','Bdim','C','C','Dm','Em','F'])
 assert.deepEqual(song.melody.map(({beat,duration})=>[beat,duration]),[[0,1],[31,1]])
 assert.deepEqual(song.bass.map(({beat})=>beat),[20])
 assert.deepEqual(song.bassTechniques,{0:'page:1',1:'straight4'})
 assert.deepEqual(song.chordPageInheritance,{detached:[4]})
 assert.deepEqual(score.studioAccompaniment.backingPageInheritance,{detached:[4]})
 assert.deepEqual(score.studioAccompaniment.drumAssignments,[3,2,0,0,0,1,0,0])
 assert.equal(score.barSettings[1].meter,3)
 assert.deepEqual(score.barSettings[5],{bpm:126,sectionLabel:'Verse'})
})

test('adding a sheet inherits style, and edge inserts resize the specified owner', async () => {
 const {appendStudioSongSheet,editStudioSongBars}=await import('../dist/studio-bar-edit.js')
 const added=JSON.parse(appendStudioSongSheet(sheetSong(),1,'C',{bpm:110,meter:'6/8',key:2}))
 const score=JSON.parse(added.arrangement)
 const sheet=score.sections.at(-1)
 assert.deepEqual([sheet.name,sheet.startBar,sheet.endBar,sheet.bpm],['C',8,16,110])
 assert.equal(sheet.partSettings,undefined)
 assert.equal(sheet.style,undefined)
 assert.equal(sheet.performance,undefined)
 assert.deepEqual(score.barSettings[8],{key:2,meter:'6/8'})
 assert.ok(score.slots.slice(8).every(chord=>chord==='C'))
 assert.ok(added.melody.every(note=>note.beat<32))
 assert.deepEqual(score.studioAccompaniment.backing,[{beat:16,duration:1,midi:60}])
 assert.deepEqual(score.studioAccompaniment.drums[0],{beat:20,duration:.25,midi:0})
 assert.equal(score.studioAccompaniment.drums.filter(note=>note.beat>=32).length,32)
 const keys=Array(8).fill(0)
 const getScore=json=>JSON.parse(JSON.parse(json).arrangement)
 const early=getScore(editStudioSongBars(sheetSong(),4,'insert',keys,0,undefined,{start:0,end:4}))
 assert.deepEqual(early.sections.map(({startBar,endBar})=>[startBar,endBar]),[[0,5],[5,9]])
 const late=getScore(editStudioSongBars(sheetSong(),4,'insert',keys,0,undefined,{start:4,end:8}))
 assert.deepEqual(late.sections.map(({startBar,endBar})=>[startBar,endBar]),[[0,4],[4,9]])
 const end=getScore(editStudioSongBars(sheetSong(),8,'insert',keys,0,undefined,{start:4,end:8}))
 assert.deepEqual(end.sections.map(({startBar,endBar})=>[startBar,endBar]),[[0,4],[4,9]])
})

test('a sheet retains at least one bar and a full legacy score is never truncated', async () => {
 const {appendStudioSongSheet,editStudioSongBars}=await import('../dist/studio-bar-edit.js')
 const song=JSON.parse(sheetSong())
 const score=JSON.parse(song.arrangement)
 score.sections[0].endBar=1
 score.sections[1].startBar=1
 song.arrangement=JSON.stringify(score)
 assert.throws(()=>editStudioSongBars(JSON.stringify(song),0,'delete',Array(8).fill(0),0,undefined,{start:0,end:1}),/編集できません/)
 score.slots=Array(1024).fill('C')
 score.beatSlots=score.slots.map(()=>[null,null,null,null])
 score.modulation=Array(512).fill(0)
 song.arrangement=JSON.stringify(score)
 assert.throws(()=>appendStudioSongSheet(JSON.stringify(song),0,'C'),/追加できません/)
 assert.throws(()=>editStudioSongBars(JSON.stringify(song),0,'insert',Array(8).fill(0),0,undefined,{start:0,end:1}),/追加できません/)
})
