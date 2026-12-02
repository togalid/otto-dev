import {studioGenres} from './studio-genres.js'
import {studioBackingTimbre, studioBassTimbre, studioDrumTimbre, studioLeadTimbre} from './studio-timbre-fallbacks.js'
import {decodeStudioStyle, decodeStudioAccompaniment} from './studio-style.js'
import {sectionControlIds} from './arrangement-file.js'

const labStyles = new Map([['touhou','touhou-early-windows'], ['indie','studio_indie'], ['soul','studio_soul'], ['edm','dance_house'], ['custom','pop']])
const partLabels = {melody:'メロディ', backing:'鍵盤', guitar:'ギター', bass:'ベース', drums:'ドラム', percussion:'パーカッション', brass:'ブラス', chorus:'コーラス', strings:'ストリングス'}

/** @typedef {import('./studio-style.js').StudioNote} StudioNote */
/** @typedef {{enabled:boolean,muted:boolean,solo:boolean,volume:number,voice:string}} Rack */
/** @typedef {{style:string,bpm:number,source?:'studio-tutorial',rows:(string|null)[][],melody:StudioNote[],bass:StudioNote[],backing:StudioNote[],drums:StudioNote[],racks:Record<string,Rack>,hasEffects?:boolean,hasSynthEdits?:boolean,drumBaseVolume?:number}} LabSong */

/** Convert against Studio's own blank document so the project follows the normal
 * validation, editing, and version-1 save path.
 * @param {string} payload @param {string} blank */
export function labStudioSong(payload, blank) {
  /** @type {LabSong} */
  const lab = JSON.parse(payload)
  const {rows,racks,bpm} = lab
  const genre = studioGenres.find(item => item.id === (labStyles.get(lab.style) ?? lab.style))
  if (!genre || !Number.isFinite(bpm) || bpm < 40 || bpm > 200 ||
      !Array.isArray(rows) || !rows.length || rows.length > 1024 ||
      rows.some(row => !Array.isArray(row) || row.length !== 4 || typeof row[0] !== 'string' ||
        row.some(id => id !== null && typeof id !== 'string'))) throw new Error('Invalid lab progression')
  for (const part of Object.keys(partLabels)) {
    const rack = racks?.[part]
    if (!rack || typeof rack.enabled !== 'boolean' || typeof rack.muted !== 'boolean' || typeof rack.solo !== 'boolean' ||
        typeof rack.voice !== 'string' || !Number.isFinite(rack.volume) || rack.volume < 0 || rack.volume > 1.25) throw new Error('Invalid lab rack')
  }
  const anySolo = Object.values(racks).some(rack => rack.solo)
  /** @param {string} id */
  const audible = id => racks[id].enabled && !racks[id].muted && racks[id].volume > 0 && (!anySolo || racks[id].solo)
  const chordSource = audible('guitar') && !audible('backing') ? 'guitar' : 'backing'
  const chordVoice = racks[chordSource].voice
  const drumVoice = racks.drums.voice
  const lead = racks.melody.voice
  const song = JSON.parse(blank)
  const arrangement = JSON.parse(song.arrangement)
  /** @type {Record<string,string>} */
  const values = {
    genre:genre.id, 'genre-group':genre.group, tempo:String(bpm), 'tempo-value':String(bpm), swing:'0', key:'0',
    'melody-mode':'all-you', 'melody-timbre':studioLeadTimbre(lead,'lab-handoff'),
    'chord-timbre':studioBackingTimbre(chordVoice,chordSource === 'guitar'),
    'bass-timbre':studioBassTimbre(racks.bass.voice),
    'drum-timbre':studioDrumTimbre(drumVoice),
    'rhythm-pattern':genre.rhythm, 'bass-pattern':'off', 'chord-backing':'whole',
  }
  /** @type {Record<string,boolean>} */
  const pressed = {}
  const missingLayers = Object.keys(partLabels).filter(id => !['bass','drums','melody',chordSource].includes(id) && audible(id))
  const unavailableSolo = anySolo && !['bass','drums','melody',chordSource].some(id => racks[id].solo)
  const drumLevel = lab.drumBaseVolume ?? (drumVoice === 'house-core' ? .74 : .35)
  if (!Number.isFinite(drumLevel) || drumLevel < 0 || drumLevel > 1) throw new Error('Invalid lab drum level')
  for (const [track,part,baseLevel] of /** @type {const} */ ([['melody','melody',40], ['bass','bass',50], ['drum','drums',drumLevel * 100], ['chord',chordSource,40]])) {
    values[track + '-volume'] = String(Math.min(100, Math.round(racks[part].volume * baseLevel)))
    pressed[track + '-mute'] = !racks[part].enabled || racks[part].muted || unavailableSolo || (part === 'melody' && !lab.melody.length)
    pressed[track + '-solo'] = racks[part].solo
  }
  for (const track of ['bell','pluck','phrase','fx']) {
    values[track + '-pattern'] = 'off'
    pressed[track + '-mute'] = true
  }
  for (const control of arrangement.controls) if (Object.hasOwn(values,control.id)) control.value = values[control.id]
  for (const item of arrangement.mix) item.pressed = pressed[item.id] ?? false
  const count = rows.length
  const paddedCount = Math.max(8, Math.ceil(count / 2) * 2)
  const score = {
    slots:Array.from({length:paddedCount}, (_,i) => rows[i]?.[0] ?? 'C'),
    beatSlots:Array.from({length:paddedCount}, (_,i) => [null, ...(rows[i]?.slice(1) ?? [null,null,null])]),
    modulation:Array(paddedCount / 2).fill(0),
  }
  const partSettings = Object.fromEntries(arrangement.controls.filter((/** @type {{id:string}} */ c) => sectionControlIds.includes(c.id)).map((/** @type {{id:string,value:string}} */ c) => [c.id,c.value]))
  const accompaniment = decodeStudioAccompaniment({backing:lab.backing, drums:lab.drums, drumScore:true, backingTechniques:{0:'custom'}})
  Object.assign(arrangement,score,{studioSheets:true,barSettings:{},beatsPerBar:4,studioAccompaniment:accompaniment,
    sections:[{...score,name:'A',barCount:count,startBar:0,endBar:count,bpm,style:genre.id,advance:false,useStylePatterns:false,partSettings}]})
  const sorted = (/** @type {StudioNote[]} */ notes) => notes.slice().sort((a,b) => a.beat - b.beat)
  const json = JSON.stringify({arrangement:JSON.stringify(arrangement),studioSheets:true,melody:sorted(lab.melody),bass:sorted(lab.bass)})
  decodeStudioStyle(json)
  const substitutes = [['melody','melody'],['bass','bass'],['drums','drum'],[chordSource,'chord']].filter(([part,track]) => audible(part) && racks[part].voice !== values[track+'-timbre']).map(([id])=>Reflect.get(partLabels,id))
  const notices = [lab.source === 'studio-tutorial' ? 'Studio編で作った曲を読み込みました。' : '実験室の曲を読み込みました。']
  if (substitutes.length) notices.push(substitutes.join('・') + 'はStudioの音色で再生します。')
  if (missingLayers.includes('guitar')) notices.push('鍵盤とギターのうち、鍵盤を伴奏トラックに引き継ぎました。')
  const labOnly = missingLayers.filter(part => part !== 'guitar')
  if (labOnly.length) notices.push(labOnly.map(id=>Reflect.get(partLabels,id)).join('・') + 'は実験室専用です。')
  if (lab.hasEffects || lab.hasSynthEdits) notices.push([lab.hasEffects && 'エフェクト',lab.hasSynthEdits && '音色の細部設定'].filter(Boolean).join('・') + 'は実験室専用です。')
  return {json, message:notices.join('')}
}
