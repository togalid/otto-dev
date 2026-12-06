import {sharedMelody} from './sample-melody.js'
import { study, voices, motif } from './research-study.js'

const eighths = [0,1,2,3,4,5,6,7]
const quarters = [0,2,4,6]
const offbeats = [1,3,5,7]
const backbeat = [2,6]

/** @param {number[][]} rhythm beat, gate and optional velocity @param {number[]} pitches */
function phrase(rhythm, pitches) {
  return rhythm.map(([beat, gate, velocity = .84], i) => [beat,pitches[i],gate,velocity])
}
/** @template T @param {T} verse @param {T} hook */
const halves = (verse,hook) => [verse,verse,verse,verse,hook,hook,hook,hook]
/** @param {number} gate @param {number} accent */
const strums = (gate,accent) => eighths.map(p => [p/2,gate,p%4 === 2 ? accent : accent * (p%2 ? .65 : .84)])
/** @param {number} gate */
const rootEighths = gate => eighths.map(p => [p,0,gate])

const discoCall = [[0,.45],[.75,.18],[1,.55],[1.75,.2],[2,.7]]
const discoReply = [[.5,.28],[1,.6],[2,.44],[3,.28,.96],[3.5,.34,.9]]
const discoChops = [[.5,.23,.66],[1.5,.19,.55],[2.5,.25,.69],[3.5,.21,.55]]
const discoAnswer = [[.5,.23,.62],[1.5,.20,.52],[2.5,.24,.65],[3.25,.16,.34],[3.5,.21,.48]]
const discoBass = [[0,0,.39,.84],[1,12,.22,.61],[2,0,.32,.76],[4,0,.43,.81],[5,7,.22,.58],[6,12,.27,.73],[7,7,.22,.59]]
const discoShaker = Array.from({length:8}, () => [0,1,2,3,4,5,6,7].map(p => ({pulse:p, sound:'shaker', velocity:p % 2 ? .32 : .54, duration:.055})))
const discoBase = study({
  id:'hello-project-disco', title:'ハロプロ初期のディスコ歌謡', bpm:126,
  chords:'Am7 Dm7 Am7 E7 F G Am7 E7'.split(' '),variants:[['サビを長調に開く','Am7 Dm7 Am7 E7 C G Am7 E7'],['最初の呼び声を留める','Am7 Am7 Dm7 E7 F G Am7 E7']],
  voices:{voice:'lead-round',backing:'green',bass:'big-little',drums:'house-core',
    drumFeel:'funk',bassFeel:'funk',backingFeel:'funk'},
  improv:{scale:'a-minor',timing:'offbeat',count:5},
  motifs:[motif('歌の呼びかけ',[.75,.25,.5,.5]),motif('掛け声',[-1,.5,.5])],
  backingTechnique:'guitar-shell',
  backing:[
    discoChops, discoAnswer,
    [[.5,.25,.67],[1.5,.19,.53],[2.5,.26,.67],[3.5,.21,.54]],
    [[.5,.22,.65],[1.5,.19,.51],[2.5,.23,.61]],
    [[.5,.25,.68],[1.5,.21,.57],[2.5,.24,.71],[3.5,.19,.53]],
    discoAnswer,
    [[0,.29,.75],[1.5,.21,.59],[2.5,.25,.68],[3.5,.22,.55]],
    [[.5,.23,.65],[1.5,.19,.51],[2.5,.25,.62]],
  ],
  bass:[...Array(5).fill(discoBass),[...discoBass.slice(0,5),[6,7,.25,.73],[7,0,.31,.76]],discoBass,discoBass.slice(0,-1)],
  kicks:[quarters],hats:[offbeats],openHats:[[],[7],[],[7],[0],[7],[0],[7]],
  percussion:discoShaker,
  score:[phrase(discoCall,[69,72,76,74,72]),phrase(discoReply,[69,65,69,74,74]),
    phrase(discoCall,[72,76,79,76,72]),phrase(discoReply,[71,68,64,68,71]),
    phrase(discoReply,[72,77,76,77,77]),phrase([[.5,.3],[1,.66],[2,.42],[3,.22,.95],[3.5,.31,.91]],[74,79,77,79,79]),
    phrase(discoCall,[81,79,76,74,72]),phrase(discoReply,[71,68,64,71,68])],
})
const disco = {
  ...discoBase,
  pattern:{
    ...discoBase.pattern,
    stringsByBar:[
      [[0,1.6,.32],[2,1.6,.34]],[[0,1.6,.32],[2,1.6,.34]],
      [[0,1.6,.34],[2,1.6,.36]],[[0,3.2,.36]],
      [[0,1.6,.42],[2,1.6,.44]],[[0,1.6,.42],[2,1.6,.44]],
      [[0,1.6,.44],[2,1.6,.46]],[[0,2.8,.40]],
    ],
  },
}

const clipped = [[.25,.19],[.5,.26],[1,.29],[1.75,.19],[2,.42],[3,.66]]
const anthem = [[0,1.85],[2,.46],[2.75,.61],[3.5,.42]]
const pulseVerse = [[0,.23,.73],[.75,.16,.62],[1.5,.19,.71],[2,.26,.7],[2.75,.14,.6],[3.5,.2,.7]]
const pulseHook = [[0,1.43,.83],[1.5,.38,.64],[2,1.86,.78]]
const offbeatSaw = [[1,0,.28,.81],[3,0,.28,.74],[5,12,.22,.69],[6.5,0,.16,.56],[7,0,.28,.77]]
const komuroBase = study({
  id:'komuro-dance-pop', title:'小室系ダンスポップ・ダンスボーカル', bpm:132,
  chords:'Am G F G C G F E7'.split(' '),variants:[['サビを短調へ','Am G F G Am G F E7'],['前半をラに留める','Am Am F G C G F E7']],
  voices:voices('lead-supersaw','pulse-stack','synth','house-core'),
  improv:{scale:'a-minor',timing:'anticipate',count:6},
  motifs:[motif('言葉を刻む',[-.25,.25,.5,.25,.75]),motif('サビの伸ばし',[2])],
  backing:[pulseVerse,pulseVerse,pulseVerse,pulseVerse.slice(0,-1),pulseHook,pulseHook,pulseHook,[[0,1.29,.77],[1.5,.33,.61],[2,.83,.73]]],
  bass:[...Array(7).fill(offbeatSaw),offbeatSaw.slice(0,3)],
  kicks:[quarters],hats:[eighths],openHats:[offbeats,offbeats,offbeats,[1,3,5],offbeats,offbeats,offbeats,[1,3]],
  score:[phrase(clipped,[64,69,69,67,69,72]),phrase(clipped,[67,67,71,69,67,62]),
    phrase(clipped,[65,69,69,67,69,72]),phrase(clipped,[71,74,74,72,74,79]),
    phrase(anthem,[79,76,74,72]),phrase(anthem,[83,81,79,74]),
    phrase([[0,1.68],[1.75,.4],[2.5,.55],[3.25,.54]],[81,77,76,72]),phrase([[0,1.4],[1.5,.42],[2,.91]],[80,76,71])],
})
const komuro = {
  ...komuroBase,
  pattern:{
    ...komuroBase.pattern,
    stringsByBar:[
      [[0,3.6,.24]],[[0,3.6,.26]],[[0,3.6,.28]],[[0,3.0,.30]],
      [[0,3.6,.42]],[[0,3.6,.44]],[[0,3.6,.46]],[[0,2.8,.40]],
    ],
  },
}

const visualVerse = [[.5,.36,.74],[1,.38,.78],[1.5,.36,.75],[2,.82,.89],[3,.60,.79]]
const visualHook = [[0,1.80,.95],[2,.38,.79],[2.5,.38,.80],[3,.62,.84]]
const pickedVerse = strums(.18,.78).map((hit,i) => [...hit,[0,1,0,2][i%4]])
const wideStrings = [[0,1.28,.94],[1.5,.22,.67],[2,.87,.88],[3,.23,.73],[3.5,.22,.7]]
const visualBass = [[0,0,.86],[2,0,.42],[3,7,.39],[4,0,.85],[6,0,.46],[7,12,.38]]
const visualArp = [[0,.26,.54,0],[.5,.24,.48,2],[1,.26,.52,1],[1.5,.24,.50,3],[2,.26,.54,0],[2.5,.24,.48,2],[3,.26,.52,1],[3.5,.24,.52,3]]
const visualBase = study({
  id:'visual-kei-rock',title:'ヴィジュアル系・メロディックロック',bpm:148,
  chords:'Am F C G F G Am E7'.split(' '),variants:[['サビを短調から','Am F C G Am G Am E7'],['属和音を引く','Am F C G F G Am Em']],
  voices:{voice:'lead-round',backing:'black',bass:'big-little',drums:'black-pearl',
    drumFeel:'rock',bassFeel:'rock',backingFeel:'rock'},
  improv:{scale:'a-minor',timing:'straight',count:5},motifs:[motif('裏拍から3音、長く着地',[-.5,.5,.5,.5,1]),motif('サビの長音から8分で返す',[2,.5,.5,1])],
  backing:[pickedVerse,pickedVerse,pickedVerse,pickedVerse.slice(0,7),wideStrings,wideStrings,wideStrings,[[0,1.47,.85],[1.5,.24,.71],[2,1.46,.83]]],
  bass:[...Array(5).fill(visualBass),[[0,0,.86],[2,0,.42],[3,7,.39],[4,0,.85],[6,7,.36],[7,1,.34]],visualBass,visualBass],
  kicks:[[0,3,4],[0,3,4,7]],hats:[eighths],openHats:[[],[],[],[7],[0],[],[7],[]],
  score:[phrase(visualVerse,[64,69,71,72,76]),phrase(visualVerse,[72,69,67,65,69]),
    phrase(visualVerse,[67,72,74,76,79]),phrase([[.5,.36,.73],[1,.38,.78],[1.5,.37,.75],[2,1.15,.86]],[74,71,69,74]),
    phrase(visualHook,[81,79,77,76]),phrase(visualHook,[83,81,79,74]),
    phrase(visualHook,[84,83,81,76]),phrase([[0,1.32,.90],[1.5,.37,.77],[2,.38,.80],[2.5,.70,.84]],[80,76,74,71])],
})
const visual = {
  ...visualBase,
  pattern:{
    ...visualBase.pattern,
    guitar:{
      voice:'green',
      byBar:[visualArp,visualArp,visualArp,visualArp.slice(0,6),visualArp,visualArp,visualArp,visualArp.slice(0,4)],
    },
    stringsByBar:[
      [[0,3.6,.18]],[[0,3.6,.20]],[[0,3.6,.22]],[[0,3.0,.24]],
      [[0,3.6,.40]],[[0,3.6,.42]],[[0,3.6,.44]],[[0,2.8,.36]],
    ],
  },
}

const punk = study({
  id:'melodic-punk',title:'メロコア・インディーズパンク',bpm:188,
  chords:'Am G F C Am F Dm G'.split(' '),backingTechnique:'power-chord',variants:[['前半をAmから','Am G C F F G C G'],['サビをCで受ける','C G Am F C G Am G']],
  voices:{voice:'lead-round',backing:'recorded-strums',bass:'big-little',drums:'black-pearl',
    drumFeel:'rock',bassFeel:'rock',backingFeel:'rock'},
  improv:{scale:'c-pentatonic',timing:'straight',count:6},motifs:[motif('走る歌',[.5,.5,1]),motif('サビの着地',[1.5,.5])],
  backing:[...halves(strums(.38,.86).map((hit,i) => i % 2 ? [hit[0],.19,hit[2]] : hit),[[0,.87,.94],[1,.39,.79],[1.5,.38,.76],[2,1.37,.95],[3.5,.36,.78]]).slice(0,7),[[0,.85,.9],[1,.38,.79],[1.5,.35,.76],[2,.34,.98]]],
  bass:[rootEighths(.33),[[0,0,.8],[2,0,.38],[3,7,.38],[4,0,.86],[6,12,.4],[7,7,.34]],
    rootEighths(.33),[[0,0,1.35],[3,7,.38],[4,0,.8],[6,7,.34],[7,12,.32]],
    rootEighths(.39),[[0,0,.82],[2,0,.4],[3,7,.34],[4,0,1.35],[7,7,.32]],
    rootEighths(.35),[[0,0,.85],[2,7,.4],[3,12,.32],[4,0,.42]]],
  kicks:[[0,3,4],[0,4,5],[0,3,4],[0,4],[0,3,4],[0,4,5],[0,3,4],[0,4]],
  snares:[backbeat,backbeat,backbeat,[2,6,7.5],backbeat,backbeat,backbeat,[2,4]],
  hats:[...Array(7).fill(eighths),[0,1,2,3,4]],openHats:[[],[7],[],[7],[],[7],[],[]],
  score:sharedMelody,
})

const folkLine = [[.5,.42],[1,.96],[2,.43],[2.5,.42],[3,.88]]
const folkHold = [[0,1.83],[2,.92],[3,.84]]
const folkStroke = strums(.42,.94)
const folkAnswer = [[0,.88,.61],[1,.46,.92],[1.5,.21,.49],[2,.41,.67],[2.5,.23,.52],[3,.49,.93],[3.5,.28,.53]]
const folkShaker = Array.from({length:8}, () => [0,1,2,3,4,5,6,7].map(p => ({pulse:p, sound:'shaker', velocity:p % 2 ? .28 : .48, duration:.055})))
const folk = study({
  id:'acoustic-folk-duo',title:'アコースティック・フォークデュオ',bpm:132,
  chords:'G C D G Em C D G'.split(' '),variants:[['サビもGから','G C D G G C D G'],['最後をDに残す','G C D G Em C D D']],voices:voices('lead-round','acoustic-guitar','big-little','acoustic'),
  improv:{scale:'g-pentatonic',timing:'straight',count:5},motifs:[motif('弾き語りの取り出し',[-.5,.5,1]),motif('二声の伸ばし',[2])],
  backing:[folkStroke,folkAnswer,folkStroke,folkAnswer.slice(0,-1),[[0,.83,.85],[1,.43,.91],[1.5,.27,.55],[2,.42,.67],[2.5,.32,.52],[3,.48,.9],[3.5,.30,.55]],folkAnswer,folkStroke,[[0,.92,.64],[1,.44,.88],[2,.8,.61],[3,.53,.85]]],
  bass:halves([[0,0,1.15,.68],[4,7,.75,.58]],[[0,0,1.25,.82],[3,7,.42,.70],[4,0,1.25,.80],[7,7,.38,.68]]),
  kicks:halves([],[0,4]),snares:halves([],[2,6]),hats:[[],[],[],[],offbeats,offbeats,offbeats,[1,3]],
  percussion:folkShaker,
  score:[phrase(folkLine,[67,71,69,67,62]),phrase(folkLine,[64,67,69,67,64]),
    phrase(folkLine,[66,69,71,74,69]),phrase([[0,1.41],[1.5,.39],[2,.95]],[71,69,67]),
    phrase(folkHold,[79,78,76]),phrase(folkLine,[72,76,74,72,67]),phrase(folkHold,[78,76,74]),
    phrase([[0,.91],[1,.42],[1.5,.43],[2,1.65]],[71,69,66,67])],
})

// The supplied MIDI anticipates three sustained notes on beat four-and.
const sampleMelody = study({
  id:'singer-songwriter-pop-90s',title:'シンガーソングライター・ポップ',bpm:74,
  chords:'C Cmaj7/E Fmaj7 A♭maj7/B♭ Am7 D7 Dm9 G7'.split(' '),
  chordChanges:[{bar:0,beat:2,symbol:'Dm7'},{bar:7,beat:3,symbol:'Gadd9'}],
  variants:[],
  voices:voices('lead-round','salamander','big-little','black-pearl'), improv:{scale:'c-major',timing:'anticipate',count:5}, motifs:[motif('歌い出し',[1.5,.5]),motif('長い語尾',[.5,3.5])],
  score:sharedMelody,
  backing:[[]], bass:[[]],
  kicks:[[0,4,5.67],[0,3.67,4],[0,4,7],[0,4],[0,4,5.67],[0,3.67,4],[0,4,7],[0,4]],
  hats:[eighths],openHats:[[],[],[],[7],[],[],[],[]],
  percussion:[[],[],[],[{pulse:5.67,sound:'snare',velocity:.29}],[],[],[],
    [{pulse:6.67,sound:'snare',velocity:.35},{pulse:7.67,sound:'snare',velocity:.56}]],
})

// MIDI ticks relative to each bar, then pitch, gate in ticks and note-on velocity.
const pianoMidi = [
  [[0,48,615,78],[0,55,672,80],[0,60,739,81],[0,64,711,75],[960,38,728,82],[960,50,733,84],[960,57,706,87],[960,60,788,85],[960,65,783,79]],
  [[0,40,1989,64],[0,52,1079,77],[0,55,830,72],[0,60,822,73],[960,55,327,92],[960,60,319,94],[1200,52,233,92],[1440,55,89,90],[1440,60,100,92],[1680,52,245,88]],
  [[0,41,646,73],[0,53,623,73],[0,57,686,84],[0,60,714,81],[0,64,686,91],[960,41,169,59],[960,53,229,74],[960,57,157,77],[960,60,271,69],[960,64,261,78],[1200,41,247,90],[1200,57,226,91],[1440,53,39,85],[1440,64,55,98],[1680,46,156,86],[1680,56,685,93],[1680,60,687,78],[1680,63,727,87],[1680,67,654,79]],
  [[240,34,63,103],[720,46,484,90],[720,56,547,91],[720,60,552,90],[720,65,568,82],[1440,46,127,95],[1440,56,118,91],[1440,60,118,80],[1440,67,147,78]],
  [[0,45,559,84],[0,55,809,91],[0,60,809,84],[0,62,809,86],[0,64,792,91],[720,45,310,91],[960,55,265,92],[960,60,290,80],[960,62,293,91],[960,64,288,94],[1200,45,86,98],[1680,38,600,86],[1680,50,600,50],[1680,52,600,49],[1680,54,600,85],[1680,57,600,80],[1680,60,600,80],[1680,64,600,60]],
  [[720,38,299,92],[720,50,301,72],[720,52,298,73],[720,54,775,92],[720,57,790,84],[720,60,766,84],[720,64,779,84],[1200,38,518,96],[1440,52,256,76],[1680,54,57,83],[1680,57,60,71],[1680,60,62,73],[1680,64,120,57]],
  [[0,38,383,86],[0,50,380,58],[0,52,378,66],[0,53,1242,92],[0,57,1278,85],[0,60,1234,88],[0,64,1275,85],[720,38,646,96],[960,45,253,92],[1200,52,119,87],[1440,53,85,90],[1440,57,53,72],[1440,60,57,78],[1440,64,64,83],[1680,43,188,90],[1680,53,1253,90],[1680,57,1284,82],[1680,60,1261,86],[1680,62,1184,92]],
  [[240,31,240,88],[480,43,235,92],[720,38,244,90],[960,43,156,93],[1440,35,480,96],[1440,47,480,95],[1440,55,480,97],[1440,57,480,96],[1440,62,480,101]],
]
const songwriterMidiPattern = {
  ...sampleMelody.pattern,
  backingNotesByBar:pianoMidi.map(row => row.map(([tick, pitch, gate, velocity]) => ({
    beat:tick / 480, length:gate / 480, velocity:velocity / 127, notes:[pitch],
  }))),
}
const songwriterMidi = {...sampleMelody, pattern:songwriterMidiPattern}

const shibuyaEpA = [[0,.68,.72],[1.5,.42,.64],[2.5,.68,.74],[3.5,.36,.62]]
const shibuyaEpB = [[0,.68,.72],[1,.36,.60],[2,.68,.72],[3.5,.36,.64]]
const shibuyaCut = [[.5,.16,.52,2],[1,.14,.46,1],[1.5,.16,.54,3],[2.5,.16,.52,2],[3,.14,.46,1],[3.5,.16,.56,3]]
const shibuyaBassA = [[0,0,.44,.86],[1.5,7,.28,.72],[2.5,12,.38,.78],[4,0,.44,.84],[5.5,7,.28,.72],[6.5,9,.34,.76],[7.5,7,.24,.72]]
const shibuyaBassB = [[0,0,.44,.86],[2,7,.36,.74],[3,10,.30,.72],[4,0,.44,.84],[6,7,.36,.76],[7,12,.30,.76]]
const shibuyaShaker = Array.from({length:8}, () => [0,1,2,3,4,5,6,7].map(p => ({pulse:p, sound:'shaker', velocity:p % 2 ? .32 : .54, duration:.055})))
const shibuyaBase = study({
  id:'shibuya-kei',title:'渋谷系',bpm:122,
  chords:'Cmaj7 E7 Am7 Gm7 Fmaj7 Em7 Dm7 G7'.split(' '),
  variants:[['王道ジャズ循環','Cmaj7 Am7 Dm7 G7 Em7 A7 Dm7 G7'],['短調から切り出す','Am7 Dm7 G7 Cmaj7 Fmaj7 Bm7 E7 Am7']],
  voices:{voice:'lead-flute',backing:'electric',bass:'big-little',drums:'house-core',
    drumFeel:'funk',bassFeel:'funk',backingFeel:'funk'},
  improv:{scale:'c-major',timing:'offbeat',count:5},
  motifs:[motif('裏拍の合いの手',[-.5,.5,-.25,.25,.5]),motif('ボッサ風の返し',[.5,-.5,.5,.5])],
  backing:[shibuyaEpA,shibuyaEpB,shibuyaEpA,shibuyaEpB,shibuyaEpA,shibuyaEpB,shibuyaEpA,[[0,.72,.72],[1.5,.42,.64],[2.5,.72,.74]]],
  bass:[shibuyaBassA,shibuyaBassB,shibuyaBassA,shibuyaBassB,shibuyaBassA,shibuyaBassB,shibuyaBassA,[[0,0,.62,.86],[3,7,.36,.76],[4,0,.62,.84],[6,7,.36,.78]]],
  kicks:[[0,3,5],[0,3,4,7],[0,3,5],[0,3,4],[0,3,5],[0,3,4,7],[0,3,5],[0,3,4]],
  snares:[[2,6],[2,6],[2,6],[2,6],[2,6],[2,6],[2,6],[2,6]],
  hats:[eighths,eighths,eighths,[0,1,2,3,4,5],eighths,eighths,eighths,[0,1,2,3,4,5]],
  openHats:[[],[7],[],[6],[],[7],[],[6]],
  percussion:shibuyaShaker,
  score:[
    [[.5,76,.40,.84],[1,79,.42,.88],[1.5,83,.85,.92],[2.5,81,.40,.84],[3,79,.40,.82],[3.5,76,.36,.80]],
    [[0,80,.82,.88],[1,83,.42,.90],[1.5,80,.42,.86],[2,76,.82,.88],[3,74,.70,.84]],
    [[.5,72,.40,.84],[1,76,.42,.88],[1.5,79,.85,.92],[2.5,76,.40,.84],[3,72,.40,.82],[3.5,74,.36,.80]],
    [[0,77,.82,.88],[1,74,.42,.86],[1.5,70,.42,.84],[2,74,.85,.88],[3,76,.70,.84]],
    [[.5,76,.42,.86],[1,79,.42,.90],[1.5,81,.88,.94],[2.5,79,.40,.86],[3,76,.42,.84],[3.5,72,.36,.80]],
    [[0,74,.82,.88],[1,76,.42,.88],[1.5,79,.42,.90],[2,83,.85,.94],[3,79,.72,.86]],
    [[.5,77,.40,.86],[1,81,.42,.90],[1.5,84,.88,.96],[2.5,81,.40,.86],[3,77,.42,.84],[3.5,76,.36,.82]],
    [[0,74,.85,.90],[1,77,.42,.88],[1.5,79,.42,.90],[2,76,1.15,.92]],
  ],
})
const shibuya = {
  ...shibuyaBase,
  pattern:{
    ...shibuyaBase.pattern,
    guitar:{
      voice:'green',
      byBar:[shibuyaCut,shibuyaCut,shibuyaCut,shibuyaCut.slice(0,4),shibuyaCut,shibuyaCut,shibuyaCut,shibuyaCut.slice(0,4)],
    },
    stringsByBar:[
      [[0,3.6,.24]],[[0,3.6,.26]],[[0,3.6,.24]],[[0,3.2,.28]],
      [[0,3.6,.34]],[[0,3.6,.36]],[[0,3.6,.36]],[[0,2.8,.30]],
    ],
  },
}

const beingDrive = [[0,.32,.86],[.5,.20,.64],[1,.32,.82],[1.5,.20,.66],[2,.34,.88],[2.5,.20,.64],[3,.32,.84],[3.5,.20,.68]]
const beingAnthem = [[0,1.28,.90],[1.5,.34,.74],[2,1.32,.88],[3.5,.34,.74]]
const beingArp = [[0,.26,.54,0],[.5,.24,.48,2],[1,.26,.52,1],[1.5,.24,.50,3],[2,.26,.54,0],[2.5,.24,.48,2],[3,.26,.52,1],[3.5,.24,.52,3]]
const beingCut = [[0,.22,.56,2],[.5,.18,.48,1],[1.5,.24,.58,3],[2,.22,.56,2],[2.5,.18,.48,1],[3.5,.24,.58,3]]
const beingBassA = [[0,0,.42,.88],[1,0,.36,.74],[2,7,.40,.80],[3,0,.36,.76],[4,0,.42,.88],[5,0,.36,.74],[6,7,.40,.80],[7,9,.34,.76]]
const beingBassFill = [[0,0,.42,.88],[2,7,.40,.80],[4,0,.42,.86],[5,2,.36,.78],[6,4,.36,.80],[7,5,.34,.82]]
const beingBase = study({
  id:'being-pop-rock',title:'ビーイング系ポップロックとタイアップ',bpm:134,
  chords:'C G Am7 Em7 F G C G7'.split(' '),
  variants:[['短調から歌い出す','Am7 G F Em7 F G C G7'],['サビをCから開く','C G Am7 Em7 C G F G7']],
  voices:{voice:'lead-round',backing:'recorded-strums',bass:'big-little',drums:'black-pearl',
    drumFeel:'rock',bassFeel:'rock',backingFeel:'rock'},
  improv:{scale:'c-major',timing:'straight',count:5},
  motifs:[motif('サビの助走',[-.5,.5,.5,1]),motif('突き抜けるフック',[1,.5,.5,1.5])],
  backing:[beingDrive,beingDrive,beingDrive,[[0,.44,.88],[1,.44,.86],[2,.86,.92],[3.5,.36,.78]],
    beingAnthem,beingAnthem,beingAnthem,[[0,1.25,.88],[1.5,.34,.74],[2,1.18,.86]]],
  bass:[beingBassA,beingBassA,beingBassA,beingBassFill,beingBassA,beingBassA,beingBassA,[[0,0,.88,.88],[4,7,.85,.84],[6,11,.42,.82],[7,12,.36,.82]]],
  kicks:[[0,3,4],[0,3,4],[0,3,4],[0,3,4,6],[0,3,4],[0,3,4,6],[0,3,4],[0,3,4]],
  snares:[[2,6],[2,6],[2,6],[2,6,7],[2,6],[2,6],[2,6],[2,5,6,7]],
  hats:[eighths,eighths,eighths,[0,1,2,3,4,5],eighths,eighths,eighths,[0,1,2,3]],
  openHats:[[],[],[],[6],[0],[],[0],[6]],
  score:[
    [[.5,67,.40,.86],[1,72,.42,.90],[1.5,76,.88,.94],[2.5,74,.40,.86],[3,72,.40,.84],[3.5,71,.38,.82]],
    [[0,74,.88,.90],[1,71,.42,.86],[1.5,74,.42,.88],[2,79,.88,.94],[3,74,.75,.86]],
    [[.5,72,.40,.86],[1,76,.42,.90],[1.5,79,.88,.94],[2.5,76,.40,.86],[3,74,.40,.84],[3.5,72,.38,.82]],
    [[0,71,.42,.88],[.5,74,.42,.90],[1,76,.88,.94],[2,79,.88,.96],[3,78,.78,.90]],
    [[0,81,1.32,.98],[1.5,79,.42,.90],[2,77,.88,.94],[3,76,.42,.88],[3.5,77,.38,.88]],
    [[0,79,1.32,.96],[1.5,77,.42,.88],[2,74,.88,.92],[3,76,.42,.88],[3.5,79,.38,.90]],
    [[0,84,1.32,1.0],[1.5,83,.42,.92],[2,79,.88,.94],[3,76,.78,.88]],
    [[0,74,.88,.92],[1,76,.42,.88],[1.5,79,.42,.92],[2,74,1.25,.92]],
  ],
})
const being = {
  ...beingBase,
  pattern:{
    ...beingBase.pattern,
    guitar:{
      voice:'green',
      byBar:[beingArp,beingArp,beingArp,beingArp.slice(0,6),beingCut,beingCut,beingCut,beingCut.slice(0,4)],
    },
    stringsByBar:[
      [[0,3.6,.18]],[[0,3.6,.20]],[[0,3.6,.22]],[[0,3.0,.24]],
      [[0,3.6,.36]],[[0,3.6,.38]],[[0,3.6,.40]],[[0,2.8,.32]],
    ],
  },
}

const grunge = study({
  id:'grunge-1990s',title:'グランジ',bpm:112,
  chords:'Dm F C G Dm F C G'.split(' '),backingTechnique:'power-chord',
  variants:[['レに居残る','Dm Dm C G Dm F C G'],['後半をファへ開く','Dm F C G F C G Dm']],voices:voices('lead-reed','black','big-little','black-pearl'),
  improv:{scale:'c-major',timing:'straight',count:4},motifs:[motif('重い着地',[1.5,-.5]),motif('短い追撃',[-.5,.5,1])],
  backing:halves([[0,.52,.48,0],[1.5,.25,.39,0],[2,.89,.5,0]],[[0,1.28,.95],[1.5,.26,.76],[2,1.26,.92],[3.5,.28,.79]]),
  bass:[[[0,0,1.38],[3,0,.31],[4,0,1.8]],[[0,0,1.74],[4,7,1.21],[7,0,.38]]],
  kicks:[[0,3,4],[0,4,7],[0,3,4],[0,4],[0,3,4],[0,4,7],[0,3,4],[0,4]],hats:halves(quarters,eighths),openHats:[[],[],[],[],[0],[],[],[]],
  score:[phrase([[.5,.46],[1,.83],[2.5,.63]],[62,65,62]),phrase([[.5,.49],[1,.88],[2.5,.68]],[65,65,60]),
    phrase([[.5,.46],[1,.83],[2.5,.63]],[60,64,62]),phrase([[.5,.49],[1,1.34]],[62,67]),
    phrase([[0,1.33],[1.5,.4],[2,1.46]],[69,67,65]),phrase([[0,1.78,.9],[2,.46,.72],[2.75,.93,.77]],[72,69,65]),
    phrase([[0,1.33],[1.5,.4],[2,1.46]],[67,64,60]),phrase([[0,1.65],[2,1.33]],[67,62])],
})

const bristol = study({
  id:'bristol-trip-hop',title:'ブリストルのトリップホップ',bpm:78,
  chords:'Dm9 Dm9 Gm7 Dm9 Dm9 Bbmaj7 Gm7 Dm9'.split(' '), variants:[],
  voices:voices('lead-flute','electric','synth','black-pearl'),
  improv:{scale:'d-minor',timing:'offbeat',count:4},
  motifs:[motif('息を吸って入る',[-.75,.25,1.5]),motif('語尾だけ残す',[.5,-.5,2])],
  backing:[[[.5,.21,.58],[2.75,.39,.48]],[[.5,.21,.54],[2.75,.39,.47]],
    [[.5,.21,.56],[2.75,.39,.48]],[[.5,.22,.55]]],
  bass:[[[0,0,1.38,.9],[3.5,7,.19,.61],[5,0,.86,.81]],[[0,0,2.18,.86],[6,7,.44,.68]]],
  kicks:[[0,3.5,5],[0,4.5],[0,3.5,5],[0,4.5,7]],snares:[[2,6]],
  hats:[[0,1,3,4,5,7],[0,1,3,4,7,7.5]],openHats:[[]],
  score:[
    [[.75,65,.22],[1,69,1.64],[3.25,64,.46]],[[.75,65,.22],[1,64,1.16],[2.75,62,.85]],
    [[.75,65,.22],[1,67,1.64],[3.25,70,.46]],[[.75,69,.72],[2,65,1.46]],
    [[.75,65,.22],[1,69,1.64],[3.25,72,.46]],[[.75,74,.22],[1,72,.72],[2,69,1.48]],
    [[.75,70,.22],[1,67,1.64],[3.25,65,.46]],[[.75,64,.22],[1,62,1.95]],
  ],
})

export const styles = [disco,komuro,visual,punk,folk,songwriterMidi,shibuya,being,grunge,bristol]
