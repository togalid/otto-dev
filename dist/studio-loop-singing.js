import { swungBassBeat } from './groove.js'
import { loopNotes, loopTracks } from './studio-loop-patterns.js'

export const voicevoxVoice = loopTracks[1].voices.length
export const utauVoice = voicevoxVoice + 1

/** @param {string} text */
export function lyricMorae(text) {
  const kana = text.normalize('NFKC').replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0)-96))
  const lyrics = kana.match(/[ぁ-ゖ][ゃゅょぁぃぅぇぉゎ]?|ー/g) ?? []
  if (!lyrics.length || kana.replace(/[ぁ-ゖー\s、。,.]/g, ''))
    throw new Error('歌詞はひらがなかカタカナで入力してください。')
  return lyrics
}

/** @param {import('./studio-loop-player.js').LoopSettings} settings */
export function singingNotes(settings) {
  const {parts,bars,bpm,key,harmony,swing,lyrics} = settings
  const morae = lyricMorae(lyrics)
  const melody = parts[1]
  const rhythm = melody.rhythm ?? loopTracks[1].patterns[melody.pattern].rhythm
  const seconds = 60 / bpm
  /** @param {number} beat */
  const timing = beat => swing ? swungBassBeat(beat * 2,100) : beat
  let syllable = 0
  return Array.from({length:bars}, (_,bar) => loopNotes(1,melody.pattern,harmony,bar,rhythm,key)
    .map(note => ({
      pitch:note.pitches[0], lyric:morae[syllable++ % morae.length],
      start:(bar*4 + timing(note.beat))*seconds,
      end:(bar*4 + timing(note.beat+note.duration))*seconds,
    }))).flat()
}

/** @param {AbortSignal} signal */
function voicevoxRequest(signal) {
  const base = 'http://127.0.0.1:50021'
  /** @param {string} path @param {unknown} [body] */
  return async (path,body) => {
    let response
    try {
      response = await fetch(base+path,body === undefined ? {signal} : {
        signal, method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(body),
      })
    } catch (error) {
      if (signal.aborted) throw error
      throw new Error('VOICEVOX に接続できません。VOICEVOX を起動してから再生してください。起動済みなら、エンジン設定で Otto の接続を確認してください。')
    }
    if (!response.ok) throw new Error('VOICEVOX の歌唱処理に失敗しました（'+response.status+'）。歌詞を確認してください。')
    return response
  }
}

/** @typedef {{id:number,name:string,type:string}} VoicevoxStyle */
/** @param {AbortSignal} signal */
async function voicevoxSingers(signal) {
  /** @type {{speaker_uuid:string,name:string,styles:VoicevoxStyle[]}[]} */
  const singers = await (await voicevoxRequest(signal)('/singers')).json()
  return singers
}

/** @param {AbortSignal} signal */
export async function voicevoxChoices(signal) {
  const singers = await voicevoxSingers(signal)
  const voices = singers.map(singer=>({
    id:singer.speaker_uuid,name:singer.name,
    styles:singer.styles.filter(style=>style.type === 'frame_decode'),
  })).filter(singer=>singer.styles.length)
  if (!voices.length) throw new Error('VOICEVOX に歌声のスタイルが見つかりません。')
  return voices
}

/** @param {ReturnType<typeof singingNotes>} notes @param {number} duration
 * @param {AbortSignal} signal @param {number|null} [styleId] */
export async function renderVoicevox(notes,duration,signal,styleId=null) {
  const request = voicevoxRequest(signal)
  const singers = await voicevoxSingers(signal)
  const styles = singers.flatMap(singer=>singer.styles)
  const voice = styles.find(style=>style.type === 'frame_decode' && (styleId === null || style.id === styleId))
  if (!voice) throw new Error('選んだ歌声が見つかりません。歌声一覧を更新してください。')
  const isTeacher = (/** @type {VoicevoxStyle} */ style) => style.type === 'singing_teacher' || style.type === 'sing'
  const teacher = singers.find(singer=>singer.styles.includes(voice))?.styles.find(isTeacher) ?? styles.find(isTeacher)
  if (!teacher) throw new Error('VOICEVOX に歌唱クエリ対応のスタイルが見つかりません。')
  const manifest = await (await request('/engine_manifest')).json()
  const frameRate = Number(manifest.frame_rate ?? 93.75)
  if (!Number.isFinite(frameRate) || frameRate <= 0) throw new Error('VOICEVOX のフレームレートが無効です。')
  const padding = 12
  /** @type {{key:number|null,lyric:string,frame_length:number}[]} */
  const score = [{key:null,lyric:'',frame_length:padding}]
  let frame = 0
  for (const note of notes) {
    const start = Math.max(frame,Math.round(note.start*frameRate))
    const end = Math.max(start+1,Math.round(note.end*frameRate))
    if (start > frame) score.push({key:null,lyric:'',frame_length:start-frame})
    score.push({key:note.pitch,lyric:note.lyric,frame_length:end-start})
    frame = end
  }
  score.push({key:null,lyric:'',frame_length:Math.max(0,Math.round(duration*frameRate)-frame)+padding})
  const query = await (await request('/sing_frame_audio_query?speaker='+teacher.id,{notes:score})).json()
  const wav = await (await request('/frame_synthesis?speaker='+voice.id,query)).arrayBuffer()
  return {wav,offset:padding/frameRate}
}

/** @param {AudioContext} ctx @param {File[]} files @param {string[]} lyrics */
export async function loadUtauSamples(ctx,files,lyrics) {
  /** @type {Map<string,{buffer:AudioBuffer,start:number,end:number}>} */
  const samples = new Map()
  const paths = new Map(files.map(file=>[file.webkitRelativePath || file.name,file]))
  if (!files.length) throw new Error('先に UTAU の単独音フォルダを選んでください。')
  const configs = [...paths].filter(([path]) => /(^|\/)oto\.ini$/i.test(path))
  if (!configs.length) throw new Error('選んだフォルダに oto.ini がありません。単独音の WAV と oto.ini が入ったフォルダを選んでください。')
  const wanted = new Set(lyrics)
  for (const [path,ini] of configs) {
    const bytes = await ini.arrayBuffer()
    let content
    try { content = new TextDecoder('utf-8',{fatal:true}).decode(bytes) }
    catch { content = new TextDecoder('shift_jis').decode(bytes) }
    const prefix = path.slice(0,path.lastIndexOf('/')+1)
    for (const line of content.split(/\r?\n/)) {
      const separator = line.indexOf('=')
      if (separator < 0) continue
      const name = line.slice(0,separator).trim()
      const [alias,offset,,cutoff] = line.slice(separator+1).split(',')
      const lyric = (alias.trim() || name.replace(/\.wav$/i,'')).normalize('NFKC')
        .replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96))
      if (!wanted.has(lyric) || samples.has(lyric)) continue
      const wav = paths.get(prefix+name)
      if (!wav || wav.size > 16*1024*1024) continue
      const buffer = await ctx.decodeAudioData(await wav.arrayBuffer())
      const start = Math.max(0,Number(offset)/1000)
      const right = Number(cutoff)/1000
      const end = Math.min(buffer.duration,right < 0 ? start-right : buffer.duration-right)
      if (end > start) samples.set(lyric,{buffer,start,end})
    }
    if (samples.size === wanted.size) break
  }
  const missing = [...wanted].filter(lyric=>!samples.has(lyric))
  if (missing.length) throw new Error('UTAU 音源に単独音がありません: '+missing.join('、'))
  return samples
}
