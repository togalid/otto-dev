import { recordedChord, rootPitch } from './chord-harmony.js'
import {padChordNotes, customChord, qualityGroups, rememberChordQuality, displayChordParts, chordConfig} from './music.js'
import {createChoiceMenu} from './choice-menu.js'
const degrees=['I','II','III','IV','V','VI','VII','♯I','♭III','♯IV','♭VI','♭VII']
const numericDegrees=['1','2','3','4','5','6','7','♯1','♭3','♯4','♭6','♭7']
/** @type {'number'|'chord'|'roman'} */
let notation='roman'
const degreeRoots=[0,1,2,3,4,5,6,0,2,3,5,6]
const names=['C','D♭','D','E♭','E','F','F♯','G','A♭','A','B♭','B']
const key=/** @type {HTMLSelectElement} */(document.querySelector('#pad-key'))
names.forEach((name,i)=>key.add(new Option(name,String(i))))
const status=/** @type {HTMLElement} */(document.querySelector('#result-voicing'))
const resultChord=/** @type {HTMLElement} */(document.querySelector('#result-chord'))
let context=/** @type {AudioContext | undefined} */(undefined)
let active=/** @type {{index:number,zone:string,button:HTMLButtonElement,pointer?:number}|null} */(null)
/** @type {Map<string,{quality:string,extension:string,label:string}>} */
const assignments=new Map(Object.entries({
 '1:bl':{quality:'sus4',extension:'7',label:'7sus4'}, '1:br':{quality:'min',extension:'9',label:'m9'},
 '2:bl':{quality:'sus4',extension:'7',label:'7sus4'}, '2:br':{quality:'maj',extension:'s9_b13',label:'7(♯9,♭13)'},
 '3:center':{quality:'maj',extension:'maj9',label:'△9'},
 '3:bl':{quality:'slash',extension:'v_over_iv',label:'V/VI'},
 '4:bl':{quality:'sus4',extension:'7',label:'7sus4'}, '4:tr':{quality:'maj',extension:'b13',label:'7(♭13)'},
 '5:bl':{quality:'sus4',extension:'7',label:'7sus4'}, '5:br':{quality:'min',extension:'9',label:'m9'},
 '6:bl':{quality:'slash',extension:'v_over_7',label:'V/7'},
 '7:center':{quality:'maj',extension:'maj7',label:'△7'},
 '8:center':{quality:'dim',extension:'dim7',label:'dim7'},
 '9:center':{quality:'dim',extension:'7',label:'m7♭5'},
 '10:center':{quality:'dim',extension:'dim7',label:'dim7'},
 '11:center':{quality:'maj',extension:'7',label:'7'},
}))
// Curated upper structures: [upper pitch class, upper quality], bass stays on the Pad.
const slashDefaults=[
 [[2,'maj'],[7,'maj']], [[0,'maj7'],[9,'min7']], [[2,'min7'],[0,'maj']],
 [[7,'maj'],[0,'maj']], [[5,'maj'],[9,'min7']], [[7,'maj'],[5,'maj7']],
 [[9,'maj'],[5,'maj']], [[4,'maj'],[9,'maj']], [[1,'maj'],[10,'maj']],
 [[4,'maj7'],[8,'maj']], [[6,'maj'],[3,'maj']], [[8,'maj'],[5,'maj']],
]
const pitchDegrees=['I','♭II','II','♭III','III','IV','♯IV','V','♭VI','VI','♭VII','VII']
const bassPitches=[0,2,4,5,7,9,11,1,3,6,8,10]
slashDefaults.forEach((choices,index)=>choices.forEach(([upper,quality],choice)=>{
 const bass=bassPitches[index],offset=(Number(upper)-bass+12)%12
 const suffix=quality==='maj7'?'△7':quality==='min7'?'m7':''
 assignments.set(`${index}:${choice===0?'tl':'bl'}`,{quality:'slash',extension:`pad_${offset}_${quality}`,label:`${pitchDegrees[Number(upper)]}${suffix}/${degrees[index]}`})
}))
const params=new URLSearchParams(location.search)
const backing=params.has('backing')
const embedded=params.has('embedded')&&window.parent!==window
const palette=embedded&&params.has('palette')
document.body.classList.add(palette?'score-palette':'keyboard-pad')
if(backing) document.body.classList.add('backing-pad')
/** @param {object} detail */
function sendToScore(detail) {
 window.frameElement?.dispatchEvent(new CustomEvent('oto-pad-input',{detail,bubbles:true}))
}
if(embedded){
 document.documentElement.classList.add('embedded-pad-root')
 document.body.classList.add('embedded-pad')
 /** @param {MessageEvent['data']} data */
 function receivePadState(data){
  if(backing && data?.type==='oto-pad-clear'){clearChordFlash();return}
  if(!Number.isInteger(data?.key) || data.key<0 || data.key>=12)return
  if(backing && data.type==='oto-pad-hit' && typeof data.chord==='string'){
   flashChord(data.chord)
  } else if(data.type==='oto-pad-key'){
   clearChordFlash()
   key.value=String(data.key)
   if(['milk','toy','soda'].includes(data.skin))document.documentElement.dataset.skin=data.skin
   notation=data.notation==='number'?'number':data.notation==='chord'?'chord':'roman'
   refreshPadLabels()
  }
 }
 window.addEventListener('oto-pad-state',event=>receivePadState(/** @type {CustomEvent} */(event).detail))
 window.addEventListener('message',event=>{
  if(event.origin===location.origin && event.source===parent)receivePadState(event.data)
 })
 document.addEventListener('keydown',event=>{
  if((event.metaKey||event.ctrlKey)&&!event.shiftKey&&!event.altKey&&event.code==='KeyZ'){event.preventDefault();sendToScore({type:'oto-pad-undo'});return}
  if(event.key==='Escape' && !document.querySelector('#pad-voicing[open]'))sendToScore({type:'oto-pad-close'})
  if(event.code==='Space'&&!event.repeat&&!event.ctrlKey&&!event.metaKey&&!event.altKey&&!(event.target instanceof Element&&event.target.closest(palette?'dialog[open], button':'dialog[open]'))){
   event.preventDefault();sendToScore({type:'oto-pad-play'})
  }
 })
}
const recordingStorageKey = 'oto.chord-pad.voicings.v1'
/** @typedef {{choices:string[],selected:string|null}} RecordingSlot */
/** @returns {Map<string,RecordingSlot>} */
function loadRecordings() {
 try {
  const entries = JSON.parse(localStorage.getItem(recordingStorageKey) ?? '{}')
  const slots = new Map()
  for (const [slot,value] of Object.entries(entries ?? {})) {
   if (!/^(?:[0-9]|1[01]):(?:tl|tr|bl|br)$/.test(slot) || !value || typeof value !== 'object') continue
   const entry = /** @type {Partial<RecordingSlot>} */ (value)
   if (!Array.isArray(entry.choices)) continue
   const choices = entry.choices.filter(id=>typeof id === 'string' && recordedChord(id))
   slots.set(slot,{choices,selected:entry.selected && choices.includes(entry.selected) ? entry.selected : null})
  }
  return slots
 } catch { return new Map() }
}
let recordings = loadRecordings()
/** @param {string} slot @param {string|null} selected */
function selectRecording(slot,selected) {
 const latest = loadRecordings()
 const choices = [...new Set([...(latest.get(slot)?.choices ?? []),...(recordings.get(slot)?.choices ?? []),...(selected ? [selected] : [])])]
 latest.set(slot,{choices,selected})
 for (const [key,value] of recordings) if (!latest.has(key)) latest.set(key,value)
 recordings = latest
 try { localStorage.setItem(recordingStorageKey,JSON.stringify(Object.fromEntries(recordings))) }
 catch { status.textContent = 'ボイシングを端末に保存できませんでした。' }
}
window.addEventListener('storage',event=>{
 if (event.key !== recordingStorageKey) return
 recordings = loadRecordings()
 refreshPadLabels()
})
const paletteHistoryKey = 'oto.chord-pad.history.v1'
const historyZones = ['tl','tr','bl','br']
/** @returns {Record<string,string[]>} */
function paletteHistory() {
 try {
  const stored = JSON.parse(localStorage.getItem(paletteHistoryKey) ?? '{}')
  if (!stored || typeof stored !== 'object' || Array.isArray(stored)) return {}
  return /** @type {Record<string,string[]>} */ (Object.fromEntries(Object.entries(stored).filter(([key,values]) => /^([0-9]|1[01])$/.test(key) && Array.isArray(values)).map(([key,values]) => [key, /** @type {unknown[]} */(values).filter((/** @type {unknown} */ value) => {
   if (typeof value !== 'string') return false
   try { chordConfig(value); return rootPitch(value) === Number(key) } catch { return false }
  }).slice(0, 4)])))
 } catch { return {} }
}
/** @param {string} id */
function rememberPaletteChord(id) {
 let pitch
 try { pitch = rootPitch(id) } catch { return }
 const index = bassPitches.indexOf(pitch)
 const main = index < 0 ? null : chord(index,'center').id
 const mainId = main && (recordedChord(main) ? main : customChord(chordConfig(main)))
 const value = recordedChord(id) ? id : customChord(chordConfig(id))
 if (value === mainId) return
 const history = paletteHistory()
 const key = String(pitch)
 const canonical = recordedChord(id) ? id : customChord(chordConfig(id))
 history[key] = [canonical,...(history[key] ?? []).filter(value=>value !== canonical)].slice(0,4)
 try { localStorage.setItem(paletteHistoryKey,JSON.stringify(history)) } catch { status.textContent = '履歴を端末に保存できませんでした。' }
 refreshPadLabels()
}
/** @param {number} index @returns {string[]} */
function historyForPad(index) {
 const main = chord(index,'center').id
 const canonical = recordedChord(main) ? main : customChord(chordConfig(main))
 return (paletteHistory()[String(bassPitches[index])] ?? []).filter(id=>id!==canonical).slice(0,4)
}
window.addEventListener('oto-pad-history',event=>{
 const id = /** @type {CustomEvent} */(event).detail?.id
 if (palette && typeof id === 'string') rememberPaletteChord(id)
})
window.addEventListener('storage',event=>{if(event.key===paletteHistoryKey)refreshPadLabels()})
const voicing = document.createElement('dialog')
voicing.id = 'pad-voicing'
voicing.className = 'appearance-dialog'
voicing.setAttribute('aria-label','コードのボイシング')
voicing.innerHTML = `<form method="dialog">
  <div class="dialog-heading"><h2>ボイシング</h2><button type="button" class="dialog-close" data-cancel aria-label="閉じる">×</button></div>
  <div class="studio-song-actions studio-song-create"><label>コード名 <input name="name" required maxlength="80" placeholder="C/D"></label></div>
  <div class="voicing-keys" role="group" aria-label="鍵盤"></div>
  <output aria-live="polite"></output>
  <div class="studio-song-actions voicing-actions"><button type="button" data-midi>MIDI接続</button>
  <button type="button" data-clear>音を消す</button>
  <button type="button" data-cancel>キャンセル</button><button type="submit">登録</button></div>
</form>`
document.body.append(voicing)
const nameInput = /** @type {HTMLInputElement} */ (voicing.querySelector('input'))
const keyboard = /** @type {HTMLElement} */ (voicing.querySelector('.voicing-keys'))
const midiStatus = /** @type {HTMLOutputElement} */ (voicing.querySelector('output'))
const captured = new Set(/** @type {number[]} */ ([]))
const heldMidi = new Set(/** @type {number[]} */ ([]))
/** @type {{index:number,zone:string,button:HTMLButtonElement}|{id:string,button:HTMLElement}|null} */
let edit = null
let replaceOnMidi = true
let originalParent = /** @type {HTMLElement|null} */ (null)
let overlay = /** @type {HTMLDialogElement|null} */ (null)
/** @param {number} midi */
const midiName = midi => names[midi % 12] + (Math.floor(midi / 12) - 1)
function refreshKeys() {
 const notes = [...captured].sort((a,b)=>a-b)
 const first = Math.min(48, Math.floor((notes[0] ?? 48)/12)*12)
 const last = Math.min(127, Math.max(72,notes.at(-1) ?? 72))
 const start = first
 const keys = document.createElement('div')
 keys.className = 'voicing-keybed'
 let whiteKeys = 0
 const buttons = Array.from({length:last-start+1},(_,offset)=>{
  const midi = start+offset
  const button = document.createElement('button')
  button.type = 'button'
  button.textContent = midi % 12 === 0 ? midiName(midi) : ''
  button.setAttribute('aria-label',midiName(midi))
  button.setAttribute('aria-pressed',String(captured.has(midi)))
  const black = names[midi%12].length > 1
  if (black) {
   button.classList.add('voicing-black')
   button.style.gridColumn = String(whiteKeys)
  } else {
   whiteKeys++
   button.style.gridColumn = String(whiteKeys)
  }
  button.classList.toggle('voicing-held',heldMidi.has(midi))
  button.onclick = ()=>{
   replaceOnMidi = false
   if (captured.has(midi)) captured.delete(midi); else captured.add(midi)
   refreshKeys()
   keyboard.querySelectorAll('button')[offset]?.focus()
  }
  return button
 })
 keys.style.setProperty('--voicing-white-keys',String(whiteKeys))
 keys.append(...buttons)
 keyboard.replaceChildren(keys)
 midiStatus.textContent = notes.map(midiName).join(' · ')
}
/** @param {number} index @param {string} zone @param {HTMLButtonElement} button */
function editVoicing(index,zone,button) {
 edit = {index,zone,button}
 showVoicing(chord(index,zone).id,Number(key.value))
}
/** @param {string} id @param {number} activeKey */
function showVoicing(id,activeKey) {
 replaceOnMidi = true
 const existing = recordedChord(id)
 const parts = displayChordParts(id,activeKey,'chord')
 nameInput.value = existing?.name ?? parts.main+parts.suffix
 captured.clear()
 heldMidi.clear()
 padChordNotes(id,activeKey).forEach(note=>captured.add(note))
 refreshKeys()
 if (embedded) {
  const owner = window.parent.document
  overlay = owner.createElement('dialog')
  overlay.className = 'appearance-dialog pad-voicing-overlay'
  overlay.setAttribute('aria-label','コードのボイシング')
  originalParent = voicing.parentElement
  overlay.append(voicingForm)
  owner.body.append(overlay)
  overlay.addEventListener('cancel',event=>{event.preventDefault();overlay?.close()})
  overlay.addEventListener('close',()=>{
   if (originalParent && overlay) originalParent.append(/** @type {HTMLFormElement} */ (overlay.querySelector('form')))
   sendToScore({type:'oto-voicing-close'})
   overlay?.remove()
   overlay = null
   edit?.button.focus()
   edit=null
   heldMidi.clear()
  },{once:true})
  overlay.showModal()
  sendToScore({type:'oto-voicing-open'})
 } else voicing.showModal()
 nameInput.focus()
}
const voicingForm = /** @type {HTMLFormElement} */ (voicing.querySelector('form'))
voicingForm.querySelector('[data-midi]')?.addEventListener('click',()=>sendToScore({type:'oto-voicing-connect'}))
voicingForm.querySelector('[data-clear]')?.addEventListener('click',()=>{captured.clear();heldMidi.clear();refreshKeys()})
voicingForm.querySelectorAll('[data-cancel]').forEach(button=>button.addEventListener('click',()=>{if(overlay)overlay.close();else voicing.close()}))
voicing.addEventListener('close',()=>{edit?.button.focus();edit=null;heldMidi.clear()})
voicingForm.addEventListener('submit',event=>{
 event.preventDefault()
 if (!edit) return
 const name = nameInput.value.trim()
 if (!name || !captured.size) {
  midiStatus.textContent = 'コード名と鍵盤の音を入力してください。'
  return
 }
 if ('id' in edit) {
  const current = edit.id
  const id = 'v:'+JSON.stringify([recordedChord(current)?.base ?? current,name,[...captured].sort((a,b)=>a-b)])
  sendToScore({type:'oto-voicing-apply',id})
 } else {
  const {index,zone} = edit
  const current = chord(index,zone).id
  const id = 'v:'+JSON.stringify([recordedChord(current)?.base ?? current,name,[...captured].sort((a,b)=>a-b)])
  selectRecording(index+':'+zone,id)
  if (embedded) sendToScore({type:'oto-pad-chord',id})
  refreshPadLabels()
 }
 if(overlay)overlay.close();else voicing.close()
})
window.addEventListener('oto-voicing',event=>{
 const data = /** @type {CustomEvent} */ (event).detail
 if (embedded &&
     data?.type === 'oto-voicing-edit' && typeof data.id === 'string' &&
     Number.isInteger(data.key) && data.key >= 0 && data.key < 12 && !overlay?.open) {
  edit = {id:data.id,button:/** @type {HTMLElement} */ (document.querySelector('#pads'))}
  showVoicing(data.id,data.key)
  return
 }
 if (!(voicing.open || overlay?.open)) return
 if (data?.type === 'oto-voicing-status' && typeof data.message === 'string') midiStatus.textContent = data.message
 if (data?.type !== 'oto-voicing-note' || !Number.isInteger(data.midi) || data.midi<0 || data.midi>127) return
 if (data.down) {
  if (replaceOnMidi) captured.clear()
  replaceOnMidi = false
  captured.add(data.midi);heldMidi.add(data.midi)
 }
 else heldMidi.delete(data.midi)
 refreshKeys()
})
const menu=createChoiceMenu('quality')
/** @param {number} index @param {string} zone @param {HTMLButtonElement} button */
function openChoices(index,zone,button){
 if(menu.busy)return
 const source=document.createElement('select')
 source.className='pad-menu-source'
 source.setAttribute('aria-label',degrees[index]+' のコード種類')
 document.body.append(source)
 const slot=index+':'+zone
 const saved=recordings.get(slot)
 const config=assignments.get(slot)
 const centerConfig=zone==='center' ? (index===6?'dim:7':[1,2,5].includes(index)?'min:7':index===4?'maj:7':'maj:maj7') : ''
 const standard=config ? config.quality+':'+config.extension : (new Map([['tl','dim:dim7'],['tr','maj:7'],['bl','sus2:none'],['br','min:7']])).get(zone) ?? centerConfig
 const current=saved?.selected ?? standard
 const groups=qualityGroups(chord(index,'center').id,chord(index,zone).id).map(group=>({heading:group.label,choices:group.options.map(option=>{
  source.add(new Option(option.label,option.value))
  return {label:option.label,value:option.value,selected:option.value===current}
 })}))
 if (saved?.choices.length) groups.splice(groups[0]?.heading === '履歴' ? 1 : 0,0,{heading:'登録したボイシング',choices:saved.choices.map(value=>{
  const label=recordedChord(value)?.name ?? ''
  source.add(new Option(label,value))
  return {label,value,selected:value===current}
 })})
 source.add(new Option('カスタム','__custom__'))
 groups.splice(groups[0]?.heading === '履歴' ? 1 : 0,0,{heading:'',choices:[{label:'カスタム',value:'__custom__',selected:false}]})
 source.value=current
 source.addEventListener('change',()=>{
  if (source.value === '__custom__') {
   setTimeout(()=>editVoicing(index,zone,button),0)
   return
  }
  if (saved?.choices.includes(source.value)) {
   selectRecording(slot,source.value)
   renderPadLabel(index,zone,button)
   return
  }
  if (saved?.selected) selectRecording(slot,null)
  const [quality,extension]=source.value.split(':');const label=source.selectedOptions[0]?.textContent
  if(quality && extension && label){rememberChordQuality(source.value);assignments.set(index+':'+zone,{quality,extension,label});renderPadLabel(index,zone,button)}
 })
 source.addEventListener('focus',()=>{source.remove();button.focus({preventScroll:true})})
 const rect=button.getBoundingClientRect(), width=Math.min(240,window.innerWidth-16)
 const left=Math.max(8,Math.min(rect.left,window.innerWidth-width-8))
 const top=Math.max(8,Math.min(rect.top-30,window.innerHeight-Math.min(150,window.innerHeight-16)-8))
 void menu.open(source,'コードの響きを選択',groups,{left,top,width,height:Math.min(260,window.innerHeight-top-8)})
}
/** @param {number} index @param {string} zone @returns {{id:string,label:string}} */
function chord(index,zone){
 if (palette && zone !== 'center') {
  const id = historyForPad(index)[historyZones.indexOf(zone)]
  if (id) {const parts=displayChordParts(id,Number(key.value),notation);return {id,label:parts.main+parts.suffix}}
 }
 const recording = recordings.get(index+':'+zone)?.selected
 if (recording) return {id:recording,label:recordedChord(recording)?.name ?? ''}
 const minor=[1,2,5].includes(index)
 const assigned=assignments.get(index+':'+zone)
 const quality=assigned?.quality ?? (zone==='tl'?'dim':zone==='br'?'min':zone==='bl'?'sus2':zone==='tr'?'maj':index===6?'dim':minor?'min':'maj')
 const extension=assigned?.extension ?? (zone==='tl'?'dim7':zone==='bl'?'none':zone==='tr'||zone==='br'?'7':index===0||index===3?'maj7':'7')
 return {id:customChord({root:degreeRoots[index],quality,extension,alter:index===7||index===9?1:index>=7?11:0}),label:assigned?.quality==='slash' ? assigned.label : degrees[index]+(assigned?.label ?? (zone==='tl'?'dim7':zone==='bl'?'sus2':zone==='tr'?'7':zone==='br'?'m7':index===6?'m7♭5':minor?'m7':index===4?'7':'△7'))}
}
/** @param {string} label */
function numberLabel(label){
 return label.replace(/VII|VI|IV|III|II|V|I/g,roman=>String({I:1,II:2,III:3,IV:4,V:5,VI:6,VII:7}[/** @type {'I'|'II'|'III'|'IV'|'V'|'VI'|'VII'} */(roman)]))
}
/** @param {number} index @param {string} zone @param {HTMLButtonElement} button */
function renderPadLabel(index,zone,button){
 if (palette && zone !== 'center') {
  const id = historyForPad(index)[historyZones.indexOf(zone)]
  button.hidden = !id
  if (!id) return
  const parts = displayChordParts(id,Number(key.value),notation)
  button.textContent = parts.main+parts.suffix
  button.setAttribute('aria-label',button.textContent)
  return
 }
 const assignment=assignments.get(index+':'+zone)
 const raw=zone==='center'?chord(index,zone).label:(assignment?.label ?? ({tl:'dim7',tr:'7',bl:'sus2',br:'m7'}[/** @type {'tl'|'tr'|'bl'|'br'} */(zone)] ?? ''))
 const parts=notation==='chord'?displayChordParts(chord(index,zone).id,Number(key.value),'chord'):null
 const label=parts?parts.main+parts.suffix:notation==='number'?numberLabel(raw):raw
 button.replaceChildren()
 const recording = recordedChord(chord(index,zone).id)
 if(recording){button.textContent=recording.name;button.setAttribute('aria-label',recording.name);return}
 if(zone==='center'&&assignment?.quality!=='slash'){
  const prefix=parts?parts.main:notation==='number'?numericDegrees[index]:degrees[index]
  const degree=document.createElement('span');degree.className='pad-degree';degree.textContent=prefix
  const quality=document.createElement('span');quality.className='pad-quality';quality.textContent=label.slice(prefix.length)
  button.append(degree,quality)
 }else button.textContent=label
 button.setAttribute('aria-label',zone==='center'?label:(notation==='chord'?'':(notation==='number'?numericDegrees[index]:degrees[index])+' ')+label)
}
function refreshPadLabels(){
 document.querySelectorAll('.chord-pad').forEach(pad=>{
  const index=Number(/** @type {HTMLElement} */(pad).dataset.degree)
  pad.querySelectorAll(/** @type {'button'} */ ('button[data-zone]')).forEach(button=>renderPadLabel(index,button.classList.contains('pad-center')?'center':['tl','tr','bl','br'].find(zone=>button.classList.contains(zone)) ?? '',button))
 })
}
/** @type {{button:HTMLButtonElement, timer:ReturnType<typeof setTimeout>}|undefined} */
let chordFlash
function clearChordFlash(){
 if(!chordFlash)return
 clearTimeout(chordFlash.timer)
 chordFlash.button.classList.remove('sequencer-hit')
 chordFlash=undefined
}
/** @param {string} id */
function flashChord(id){
 clearChordFlash()
 const canonical=customChord(chordConfig(id))
 const button=Array.from(document.querySelectorAll('button[data-zone]')).find(node=>{
  const candidate=/** @type {HTMLButtonElement} */(node)
  return chord(Number(candidate.closest('.chord-pad')?.getAttribute('data-degree')),candidate.dataset.zone ?? '').id===canonical
 })
 if(!(button instanceof HTMLButtonElement))return
 button.classList.add('sequencer-hit')
 chordFlash={button,timer:setTimeout(clearChordFlash,150)}
}
/** @param {number} index @param {string} zone */
function sound(index,zone){try{context??=new AudioContext();void context.resume();const now=context.currentTime;for(const midi of padChordNotes(chord(index,zone).id,Number(key.value))){const osc=context.createOscillator();const gain=context.createGain();osc.type='triangle';osc.frequency.value=440*2**((midi-69)/12);gain.gain.setValueAtTime(0,now);gain.gain.linearRampToValueAtTime(.07,now+.015);gain.gain.exponentialRampToValueAtTime(.001,now+.65);osc.connect(gain).connect(context.destination);osc.start(now);osc.stop(now+.7)}}catch{status.textContent='音声を開始できません。Padは記録できます。'}}
/** @param {string} zone */
function choose(zone){if(!active)return;active.zone=zone}
/** @param {boolean} commit */
function finish(commit){
 if(!active)return
 if(commit){
  const selected=chord(active.index,active.zone)
  const config=chordConfig(selected.id)
  if (!recordedChord(selected.id)) rememberChordQuality(config.quality+':'+config.extension)
  const notes=padChordNotes(selected.id,Number(key.value))
  if(embedded)sendToScore({type:'oto-pad-chord',id:selected.id})
  resultChord.textContent=selected.label
  status.textContent=notes.map(midi=>names[(midi%12+12)%12]+(Math.floor(midi/12)-1)).join('  ·  ')
  if(!backing) sound(active.index,active.zone)
 }
 active=null
}
const padOrder = palette ? [0,7,1,8,2,3,9,4,10,5,11,6] : [...degrees.keys()]
padOrder.forEach(index=>{
 const pad=document.createElement('div'); pad.className='chord-pad'+(index>=7?' chromatic-pad':'')
 pad.dataset.degree=String(index)
 for(const zone of palette ? ['center','tl','tr','bl','br'] : ['tl','tr','center','bl','br']) {
  const button=document.createElement('button'); button.type='button'; button.className=zone==='center'?'pad-center':'corner '+zone
  button.dataset.zone=zone
  if(palette){
   const preview = (/** @type {boolean} */ active)=>sendToScore({type:'oto-pad-preview',active,...(active?{id:chord(index,zone).id}:{})})
   button.addEventListener('pointerenter',()=>preview(true))
   button.addEventListener('pointerleave',()=>preview(false))
   button.addEventListener('focus',()=>preview(true))
   button.addEventListener('blur',()=>preview(false))
  }
  renderPadLabel(index,zone,button)
  let timer=/** @type {ReturnType<typeof setTimeout>|undefined} */(undefined)
  let held=false
  if (!palette || zone === 'center') {
   button.addEventListener('pointerdown',event=>{if(event.button!==0)return;held=false;timer=setTimeout(()=>{timer=undefined;held=true;openChoices(index,zone,button)},550)})
   const cancel=()=>{if(timer!==undefined){clearTimeout(timer);timer=undefined}}
   button.addEventListener('pointerup',cancel);button.addEventListener('pointercancel',cancel);button.addEventListener('pointerleave',cancel)
   button.addEventListener('contextmenu',event=>{event.preventDefault();cancel();if(!menu.busy){held=true;openChoices(index,zone,button)}})
   button.addEventListener('keydown',event=>{if(event.key==='F10'&&event.shiftKey){event.preventDefault();openChoices(index,zone,button)}})
  }
  button.addEventListener('click',()=>{if(held){held=false;return}active={index,zone,button};choose(zone);finish(true)})
  pad.append(button)
 }
 document.querySelector('#pads')?.append(pad)
})
window.addEventListener('oto-pad-degree',event=>{
 const detail = /** @type {CustomEvent} */(event).detail
 const degree = detail?.degree
 if (!Number.isInteger(degree) || degree < 1 || degree > 7 || ![0,1,11].includes(detail.alter)) return
 const main = chord(degree-1,'center').id
 const id = detail.alter === 0 ? main : customChord({...chordConfig(main),root:degree-1,alter:detail.alter})
 sendToScore({type:'oto-pad-chord',id,advance:false})
})
document.addEventListener('keydown',event=>{
 if((voicing.open || overlay?.open) || event.repeat || event.target instanceof HTMLSelectElement || event.target instanceof HTMLButtonElement || !/^[1-7]$/.test(event.key))return
 const index=Number(event.key)-1
 const button=/** @type {HTMLButtonElement} */(document.querySelector('[data-degree="'+index+'"] .pad-center'))
 active={index,zone:'center',button};choose('center');finish(true)
})
