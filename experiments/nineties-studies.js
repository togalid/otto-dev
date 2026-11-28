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
const disco = study({
  id:'hello-project-disco', title:'ハロプロ初期のディスコ歌謡', bpm:124,
  chords:'Am7 Dm7 Am7 E7 F G Am7 E7'.split(' '),variants:[['サビを長調に開く','Am7 Dm7 Am7 E7 C G Am7 E7'],['最初の呼び声を留める','Am7 Am7 Dm7 E7 F G Am7 E7']],
  voices:voices('lead-reed','green','electric','house-core'),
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
  kicks:[quarters],hats:[offbeats],openHats:[[],[7]],
  score:[phrase(discoCall,[69,72,76,74,72]),phrase(discoReply,[69,65,69,74,74]),
    phrase(discoCall,[72,76,79,76,72]),phrase(discoReply,[71,68,64,68,71]),
    phrase(discoReply,[72,77,76,77,77]),phrase([[.5,.3],[1,.66],[2,.42],[3,.22,.95],[3.5,.31,.91]],[74,79,77,79,79]),
    phrase(discoCall,[81,79,76,74,72]),phrase(discoReply,[71,68,64,71,68])],
})

const clipped = [[.25,.19],[.5,.26],[1,.29],[1.75,.19],[2,.42],[3,.66]]
const anthem = [[0,1.85],[2,.46],[2.75,.61],[3.5,.42]]
const pulseVerse = [[0,.23,.73],[.75,.16,.62],[1.5,.19,.71],[2,.26,.7],[2.75,.14,.6],[3.5,.2,.7]]
const pulseHook = [[0,1.43,.83],[1.5,.38,.64],[2,1.86,.78]]
const offbeatSaw = [[1,0,.28,.81],[3,0,.28,.74],[5,12,.22,.69],[6.5,0,.16,.56],[7,0,.28,.77]]
const komuro = study({
  id:'komuro-dance-pop', title:'小室系ダンスポップ・90年代のダンスボーカル', bpm:128,
  chords:'Am G F G C G F E7'.split(' '),variants:[['サビを短調へ','Am G F G Am G F E7'],['前半をラに留める','Am Am F G C G F E7']],
  voices:voices('lead-supersaw','pulse-stack','synth','house-core'),
  improv:{scale:'a-minor',timing:'anticipate',count:6},
  motifs:[motif('言葉を刻む',[-.25,.25,.5,.25,.75]),motif('サビの伸ばし',[2])],
  backing:[pulseVerse,pulseVerse,pulseVerse,pulseVerse.slice(0,-1),pulseHook,pulseHook,pulseHook,[[0,1.29,.77],[1.5,.33,.61],[2,.83,.73]]],
  bass:[...Array(7).fill(offbeatSaw),offbeatSaw.slice(0,3)],
  kicks:[quarters],hats:[offbeats],
  score:[phrase(clipped,[64,69,69,67,69,72]),phrase(clipped,[67,67,71,69,67,62]),
    phrase(clipped,[65,69,69,67,69,72]),phrase(clipped,[71,74,74,72,74,79]),
    phrase(anthem,[79,76,74,72]),phrase(anthem,[83,81,79,74]),
    phrase([[0,1.68],[1.75,.4],[2.5,.55],[3.25,.54]],[81,77,76,72]),phrase([[0,1.4],[1.5,.42],[2,.91]],[80,76,71])],
})

const rising = [[.5,.37],[1,.68],[1.75,.21],[2,.85],[3.25,.51]]
const arch = [[0,2],[2.25,.46],[2.75,.58],[3.5,.42]]
const visualVerse = [[.5,.36,.74],[1,.38,.78],[1.5,.36,.75],[2,.82,.89],[3,.60,.79]]
const visualHook = [[0,1.80,.95],[2,.38,.79],[2.5,.38,.80],[3,.62,.84]]
const pickedVerse = strums(.18,.78).map((hit,i) => [...hit,[0,1,0,2][i%4]])
const wideStrings = [[0,1.28,.94],[1.5,.22,.67],[2,.87,.88],[3,.23,.73],[3.5,.22,.7]]
const visualBass = [[0,0,.86],[2,0,.42],[3,7,.39],[4,0,.85],[6,0,.46],[7,12,.38]]
const visual = study({
  id:'visual-kei-rock',title:'90年代後半のヴィジュアル系・メロディックロック',bpm:148,
  chords:'Am F C G F G Am E7'.split(' '),variants:[['サビを短調から','Am F C G Am G Am E7'],['属和音を引く','Am F C G F G Am Em']],voices:voices('lead-bowed','black','big-little','black-pearl'),
  improv:{scale:'a-minor',timing:'straight',count:5},motifs:[motif('裏拍から3音、長く着地',[-.5,.5,.5,.5,1]),motif('サビの長音から8分で返す',[2,.5,.5,1])],
  backing:[pickedVerse,pickedVerse,pickedVerse,pickedVerse.slice(0,7),wideStrings,wideStrings,wideStrings,[[0,1.47,.85],[1.5,.24,.71],[2,1.46,.83]]],
  bass:[...Array(5).fill(visualBass),[[0,0,.86],[2,0,.42],[3,7,.39],[4,0,.85],[6,7,.36],[7,1,.34]],visualBass,visualBass],
  kicks:[[0,3,4],[0,3,4,7]],hats:[eighths],openHats:[[],[],[],[7],[0],[],[7],[]],
  score:[phrase(visualVerse,[64,69,71,72,76]),phrase(visualVerse,[72,69,67,65,69]),
    phrase(visualVerse,[67,72,74,76,79]),phrase([[.5,.36,.73],[1,.38,.78],[1.5,.37,.75],[2,1.15,.86]],[74,71,69,74]),
    phrase(visualHook,[81,79,77,76]),phrase(visualHook,[83,81,79,74]),
    phrase(visualHook,[84,83,81,76]),phrase([[0,1.32,.90],[1.5,.37,.77],[2,.38,.80],[2.5,.70,.84]],[80,76,74,71])],
})

const punk = study({
  id:'melodic-punk',title:'メロコア・インディーズパンク',bpm:188,
  chords:'Am G F C Am F Dm G'.split(' '),backingTechnique:'power-chord',variants:[['前半をAmから','Am G C F F G C G'],['サビをCで受ける','C G Am F C G Am G']],voices:voices('lead-reed','recorded-strums','big-little','black-pearl'),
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
const folk = study({
  id:'acoustic-folk-duo',title:'アコースティック・フォークデュオ',bpm:132,
  chords:'G C D G Em C D G'.split(' '),variants:[['サビもGから','G C D G G C D G'],['最後をDに残す','G C D G Em C D D']],voices:voices('lead-flute','green','electric','acoustic'),
  improv:{scale:'g-pentatonic',timing:'straight',count:5},motifs:[motif('弾き語りの取り出し',[-.5,.5,1]),motif('二声の伸ばし',[2])],
  backing:[folkStroke,folkAnswer,folkStroke,folkAnswer.slice(0,-1),[[0,.83,.85],[1,.43,.91],[1.5,.27,.55],[2,.42,.67],[2.5,.32,.52],[3,.48,.9],[3.5,.30,.55]],folkAnswer,folkStroke,[[0,.92,.64],[1,.44,.88],[2,.8,.61],[3,.53,.85]]],
  bass:halves([],[[0,0,1.18]]),kicks:[[]],snares:[[]],hats:[[],[],[],[],offbeats,offbeats,offbeats,[1,3]],
  score:[phrase(folkLine,[67,71,69,67,62]),phrase(folkLine,[64,67,69,67,64]),
    phrase(folkLine,[66,69,71,74,69]),phrase([[0,1.41],[1.5,.39],[2,.95]],[71,69,67]),
    phrase(folkHold,[79,78,76]),phrase(folkLine,[72,76,74,72,67]),phrase(folkHold,[78,76,74]),
    phrase([[0,.91],[1,.42],[1.5,.43],[2,1.65]],[71,69,66,67])],
})

// The supplied MIDI anticipates three sustained notes on beat four-and.
const sampleMelody = study({
  id:'singer-songwriter-pop-90s',title:'90年代末のシンガーソングライター・ポップ',bpm:74,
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

const collage = [[.5,.35],[1.25,.2],[1.5,.67],[2.5,.33],[3.25,.51]]
const shibuya = study({
  id:'shibuya-kei',title:'渋谷系',bpm:116,
  chords:'Cmaj7 Am7 Dm7 G7 Cmaj7 Am7 Dm7 G7'.split(' '),
  variants:[['短調から切り出す','Am7 Dm7 G7 Cmaj7 Am7 Dm7 G7 Cmaj7'],['終わりをドへ','Cmaj7 Am7 Dm7 G7 Cmaj7 Am7 G7 Cmaj7']],voices:voices('lead-marimba','electric','electric','acoustic'),
  improv:{scale:'c-major',timing:'offbeat',count:5},motifs:[motif('裏拍の合いの手',[-.5,.5,-.25,.25,.5]),motif('短い返答',[.5,-.5,.5,.5])],
  backing:[[[.5,.29,.67],[1.75,.21,.58],[2.5,.67,.73]],[[0,.74,.68],[1.5,.22,.61],[2.75,.24,.68],[3.5,.26,.62]],
    [[.5,.31,.68],[1.75,.2,.57],[2.5,.59,.72]],[[0,.74,.67],[1.5,.24,.57]],
    [[0,1.18,.72],[1.75,.19,.56],[2.5,.69,.74]],[[.5,.52,.68],[1.5,.22,.61],[2.75,.33,.69],[3.5,.22,.62]],
    [[.5,.36,.67],[1.75,.2,.55],[2.5,.61,.72]],[[0,.82,.71],[1.5,.42,.6]]],
  bass:[[[0,0,.71],[2.5,7,.36],[4,12,.42],[5,7,.26],[6.5,0,.46]],[[0,0,.91],[3,7,.31],[4,0,.64],[6,7,.39],[7,12,.28]]],
  kicks:[[0,3,5],[0,4,7]],hats:[[0,1,2,3,4,5,6,7.5]],openHats:[[],[5]],
  score:[phrase(collage,[71,72,76,74,71]),phrase(collage,[69,72,76,79,76]),phrase(collage,[69,72,77,76,72]),
    phrase([[.5,.44],[1.25,.53],[3,.18,.98]],[71,67,74]),phrase(collage,[79,81,83,79,76]),
    phrase([[.5,.36],[1,.28],[1.5,.87],[2.75,.41],[3.5,.34]],[76,79,81,79,76]),phrase([[.25,.47],[1.25,.19],[1.5,1.04],[2.75,.37],[3.25,.58]],[77,79,81,77,74]),
    phrase([[.5,.33],[1.25,.67],[2.75,.2,.95],[3,.36,.89],[3.5,.25,.97]],[74,71,77,74,71])],
})

const being = study({
  id:'being-pop-rock',title:'ビーイング系ポップロックとタイアップ',bpm:118,
  chords:'C G Am Em F G C G'.split(' '),
  variants:[['短調から歌い出す','Am G F Em F G C G'],['サビをCから開く','C G Am Em C G F G']],voices:voices('lead-reed','green','electric','black-pearl'),
  improv:{scale:'c-major',timing:'straight',count:5},motifs:[motif('サビの助走',[.5,.5,1]),motif('二拍のフック',[2])],
  backing:[strums(.27,.75),strums(.24,.72),strums(.26,.74),strums(.24,.72).slice(0,7),
    [[0,1.32,.83],[1.5,.31,.65],[2,1.41,.81],[3.5,.36,.66]],[[0,1.26,.77],[1.5,.29,.61],[2,1.52,.76]],
    [[0,1.29,.82],[1.5,.36,.7,2],[2,1.34,.78],[3.5,.31,.64,1]],[[0,1.25,.77],[1.5,.31,.65],[2,1.14,.73]]],
  bass:[[[0,0,.68],[2,0,.32],[3,7,.32],[4,0,.67],[6,7,.31],[7,0,.33]],[[0,0,.82],[3,7,.3],[4,0,.81],[6,7,.35]],[[0,0,.69],[2,0,.31],[3,7,.31],[4,0,.79],[6,7,.3],[7,0,.27]],[[0,0,.86],[3,7,.3],[4,0,.71],[6,0,.27]]],
  kicks:[[0,3,4],[0,4,5.5]],hats:[eighths],openHats:[[],[],[],[],[0],[],[],[]],
  score:[phrase(folkLine,[67,72,71,69,67]),phrase(folkLine,[67,71,74,71,69]),phrase(folkLine,[69,72,76,74,72]),
    phrase(rising,[71,74,76,79,78]),phrase(arch,[81,79,77,76]),phrase(anthem,[79,77,74,71]),
    phrase(arch,[84,83,79,76]),phrase([[0,1.45],[1.5,.47],[2.25,.41],[2.75,.65]],[74,71,69,67])],
})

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
