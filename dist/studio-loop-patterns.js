// Each rhythm fills four beats. Negative values are rests.
export const loopTracks = /** @type {const} */ ([
  {id:'backing', label:'バッキング', voices:['piano','soft','electric'], patterns:[
    {name:'全音符で支える', rhythm:[4]},
    {name:'裏拍を混ぜる', rhythm:[1,-.5,.5,1,-.5,.5]},
    {name:'2拍ずつ', rhythm:[2,2]},
    {name:'オフビート', rhythm:[-.5,.5,-.5,.5,-.5,.5,-.5,.5]},
  ]},
  {id:'melody', label:'メロディ', voices:['soft','piano','electric'], patterns:[
    {name:'口ずさむ', rhythm:[1,.5,.5,2]},
    {name:'問いかけ', rhythm:[-.5,.5,1,1,1]},
    {name:'余韻', rhythm:[2,-1,1]},
  ]},
  {id:'bass', label:'ベース', voices:['soft','piano','electric'], patterns:[
    {name:'ルート', rhythm:[2,2]},
    {name:'ルートと5度', rhythm:[1,-.5,.5,1,1]},
    {name:'オクターブ', rhythm:[.5,.5,-1,.5,.5,-1]},
  ]},
  {id:'hat', label:'ハイハット', voices:[], patterns:[
    {name:'8ビート', rhythm:[.5,.5,.5,.5,.5,.5,.5,.5]},
    {name:'裏拍', rhythm:[-.5,.5,-.5,.5,-.5,.5,-.5,.5]},
    {name:'4ビート', rhythm:[1,1,1,1]},
  ]},
  {id:'snare', label:'スネア', voices:[], patterns:[
    {name:'2拍・4拍', rhythm:[-1,1,-1,1]},
    {name:'ハーフタイム', rhythm:[-2,1,-1]},
    {name:'ゴースト入り', rhythm:[-1,1,-.5,.5,1]},
  ]},
  {id:'kick', label:'ドラム（キック）', voices:[], patterns:[
    {name:'1拍・3拍', rhythm:[1,-1,1,-1]},
    {name:'四つ打ち', rhythm:[1,1,1,1]},
    {name:'シンコペーション', rhythm:[1,-.5,.5,1,-1]},
  ]},
])

export const loopKeys = ['C','D♭','D','E♭','E','F','F♯','G','A♭','A','B♭','B']

/** @param {number} harmony @param {number} bar @param {number} key */
export function loopChordName(harmony,bar,key) {
  const [root,suffix] = harmonyChords[harmony][bar]
  return loopKeys[(root + key) % 12] + suffix
}

const harmonyChords = /** @type {readonly (readonly (readonly [number,string])[])[]} */ (
  /** @type {const} */ ([[[0,''],[7,''],[9,'m'],[5,'']],[[2,'m7'],[7,'7'],[0,'maj7'],[9,'m7']],
    [[5,'maj7'],[4,'m7'],[2,'m7'],[7,'7']],[[0,'m7'],[8,'maj7'],[3,'maj7'],[10,'']]])
)
export const loopHarmonies = ['ポップ','ジャズ','ソウル','マイナー']

export const loopPresets = /** @type {const} */ ([
  {name:'ポップ', bpm:104, key:11, swing:false, harmony:0, patterns:[0,0,0,0,0,0]},
  {name:'ジャズスウィング', bpm:132, key:5, swing:true, harmony:1, patterns:[1,1,1,1,0,0]},
  {name:'ローファイ・ヒップホップ', bpm:82, key:9, swing:true, harmony:3, patterns:[2,2,1,0,1,2]},
  {name:'ディスコ', bpm:122, key:7, swing:false, harmony:2, patterns:[3,1,2,1,0,1]},
])

const chords = [
  [[60,64,67],[59,62,67],[60,64,69],[60,65,69]],
  [[60,62,65,69],[59,62,65,67],[59,60,64,67],[60,64,67,69]],
  [[60,64,65,69],[59,62,64,67],[60,62,65,69],[59,62,65,67]],
  [[60,63,67,70],[60,63,67,68],[58,62,63,67],[58,62,65]],
]


/** @param {number} row @param {number} pattern @param {number} harmony @param {number} bar @param {readonly number[]} rhythm */
export function loopNotes(row, pattern, harmony, bar, rhythm, key = 0) {
  const chord = chords[harmony][bar]
  const root = 60 + harmonyChords[harmony][bar][0]
  const transpose = key > 6 ? key - 12 : key
  const melodyOrders = [[1,2,1,0],[0,1,2,1],[2,0,1,0]]
  const bassSteps = [[0],[0,7,0,7],[0,12]]
  let beat = 0
  let note = 0
  return rhythm.flatMap(value => {
    const start = beat
    beat += Math.abs(value)
    if (value <= 0 || start >= 4) return []
    const order = melodyOrders[pattern]
    const steps = bassSteps[pattern]
    const pitches = row === 0 ? chord
      : row === 1 ? [chord[order[(note + bar) % order.length] % chord.length] + 12]
      : row === 2 ? [root + steps[note % steps.length]] : []
    return [{beat:start, duration:Math.min(value,4-start), pitches:pitches.map(pitch => pitch + transpose), emphasis:note++ % 2 === 0}]
  })
}
