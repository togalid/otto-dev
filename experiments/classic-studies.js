import {sharedMelody} from './sample-melody.js'
import {study, voices, motif} from './research-study.js'

// Melody and chord attacks are in beats. Bass and drums use eighth-note pulses.
const eighths = [0,1,2,3,4,5,6,7]
const four = [0,2,4,6]
const backbeat = [[2,6]]
const rock = 'black-pearl'
/** @param {number[]} beats @param {number} gate */
const strokes = (beats,gate) => beats.map((beat,i) => [beat,gate,i%2 ? .58 : .81])
const strum = strokes(eighths.map(p => p/2),.32)
const pedal = [[0,0,1.7],[4,0,1.7]]
const base = {variants:[],hats:[eighths],snares:backbeat,openHats:[[]]}

// Seven attacks on a sixteen-step grid; the last pitch slides up from below.
const acidPulse = [[0,.23,.94],[1.5,.12,.62],[2.5,.14,.72],[3.5,.14,.67],
  [4.5,.31,.94],[6,.14,.62],[7,.45,.78]]
/** @param {number[]} intervals @param {number} from */
function acidBassBar(intervals, from) {
  return intervals.map((interval,i) => {
    const [pulse,gate,level] = acidPulse[i]
    const note = [pulse,interval,gate,level]
    if (i === 6) note.push(from)
    return note
  })
}
const acid = study({...base,
  improv:{scale:'d-minor',count:6,timing:'anticipate'},
  motifs:[motif('15番から滑る',[.25,-.5,.25,.25,-.25,.5]),motif('頭を空けて返す',[-.5,.25,-.25,.5,.5])],
  id:'chicago-acid-house',title:'初期シカゴ・アシッドハウス',bpm:122,
  chords:'Dm9 Dsus4 F6 C6 Am7 C6 Dm7 Gsus4'.split(' '),
  voices:voices('lead-round','pulse-stack','synth','electronic'),
  backing:[[],[],[],[[2.5,.14,.43]],[],[],[],[[2.5,.18,.47]]],
  bass:[acidBassBar([0,12,7,10,0,7,12],7),acidBassBar([0,12,7,5,0,7,12],5),
    acidBassBar([0,12,7,4,0,9,7],4),acidBassBar([0,12,7,9,0,7],0),
    acidBassBar([0,12,7,3,0,7,12],7),acidBassBar([0,12,7,4,0,7,12],4),
    acidBassBar([0,12,7,10,0,3,12],7),acidBassBar([0,12,7,5,0,7],0)],
  kicks:[four],hats:[[1,3,5,7],[1,3,5,6,7],[1,3,5,7],[1,3,5]],
  openHats:[[1,3,5,7],[1,3,5,7],[1,3,5,7],[1,3,5]],
  score:sharedMelody,
})
const funk = study({...base,
  id:'funk-1970s',title:'70年代ファンク',bpm:100,
  chords:'C9 C9 F6 F9 C9 Am7 G9 G9'.split(' '),backingTechnique:'guitar-shell',
  chordChanges:[{bar:0,beat:2,symbol:'Gm7'},{bar:6,beat:2,symbol:'Gsus4'}],
  improv:{scale:'c-major',count:5,timing:'offbeat'},
  motifs:[motif('6・10・14番を切る',[-1.25,.25,-.75,.25,-.75,.25,-.5]),motif('語尾の後ろに返す',[-1.5,.25,-.75,.5])],
  voices:{...voices('lead-romantic-brass','green','big-little',rock),drumFeel:'funk',backingFeel:'funk'},
  backing:Array.from({length:8}, (_,bar) => {
    const cuts = bar === 2 || bar === 6 ? [[1.25,.13,.76],[3.25,.14,.7]]
      : [[1.25,.13,.76],[2.25,.10,.46],[3.25,.14,.7]]
    return cuts
  }),
  bass:[
    [[0,0,.48,.94],[1.5,12,.12,.49],[3,7,.22,.8],[5,0,.26,.82],[7,0,.14,.55]],
    [[0,0,.49,.94],[1.5,12,.13,.49],[3,7,.24,.8],[5,0,.24,.82],[7,0,.14,.51]],
    [[0,0,.48,.94],[1.5,12,.12,.48],[3,7,.23,.84],[5,0,.26,.83],[7,0,.14,.55]],
    [[0,0,.49,.95],[1.5,12,.12,.49],[3,7,.23,.8],[5,0,.25,.82],[7,12,.14,.56]],
  ],
  kicks:[[0,3,5]],hats:[eighths,[0,1,2,3,4,5,6,7,7.5]],openHats:[[],[],[],[7]],
  score:sharedMelody,
})
const prog = study({...base,
  id:'progressive-rock-1970s',title:'プログレッシブ・ロック',bpm:88,
  chords:'Am7 Ebmaj7 Dm7 Abmaj7 Am7 Fmaj7/A Gsus4 Bbmaj7'.split(' '),
  chordChanges:[{bar:0,beat:2,symbol:'Dsus4'},{bar:7,beat:3,symbol:'G'}],
  voices:voices('salamander','black','big-little',rock),
  improv:{scale:'a-minor',count:4,timing:'straight'},
  motifs:[motif('歌を伸ばして拍を割る',[1.5,.5,1,1]),motif('2・2・3の入り',[1,1,1.5,-.5])],
  backing:[
    [[.5,.44,.51],[2,.49,.58],[3.5,.28,.49]],[[.5,.47,.5],[2.5,.68,.59]],
    [[0,.4,.78],[1,.35,.7],[2,.62,.8],[3.5,.37,.85]],[[.5,.38,.72],[1.5,.38,.69],[2.5,.75,.83]],
    [[.75,.49,.63,0],[2,.39,.67,2],[3.5,.34,.6,1]],
    [[.75,.55,.61,2],[2.5,.39,.65,0],[3.5,.33,.58,1]],
    [[.5,.67,.6],[2.5,.58,.69]],[[.5,.41,.58],[1.5,.34,.56],[3,.58,.74]],
  ],
  bass:[[[0,0,2.61,.86],[6,7,.75,.65]],[[0,0,2.58,.83],[6,7,.72,.68]],
    [[0,0,.72,.87],[2,7,.68,.71],[4,12,1.08,.82],[7,2,.44,.93]],
    [[1,0,.69,.78],[3,7,.69,.77],[5,0,1.31,.9]],
    [[0,0,2.62,.83],[6,7,.74,.71]],[[0,0,2.57,.85],[6,7,.72,.7]],
    [[0,0,2.61,.86],[6,7,.72,.69]],[[0,0,1.61,.86],[4,7,.83,.71],[6,4,.73,.78]]],
  kicks:[[0,4],[0,3,6],[0,2,4,7],[1,3,5],[0,4],[0,3,6],[0,4],[0,4,6]],
  snares:[[2,6],[2,6],[2,7],[3,5],[2,6],[2,6],[2,6],[2,6]],
  score:sharedMelody,
})
const boogie = [[0,0,.43,.91],[1,7,.28,.64],[2,9,.41,.82],[3,7,.28,.62],
  [4,0,.44,.89],[5,7,.29,.66],[6,9,.41,.83],[7,7,.27,.62]]
const glam = study({...base,
  id:'glam-rock-1970s',title:'グラムロック',bpm:112,
  chords:'C G F C Am Dm7 Gsus4 G'.split(' '),backingTechnique:'power-chord',
  chordChanges:[{bar:0,beat:2,symbol:'G'},{bar:7,beat:2,symbol:'D'}],
  improv:{scale:'c-major',count:5,timing:'straight'},
  motifs:[motif('裏から伸ばす',[-.5,.5,1,2]),motif('長い歌と返事',[2,-.5,.5,1])],
  voices:{...voices('lead-reed','black','big-little',rock),drumFeel:'rock',bassFeel:'follow'},
  backing:[
    [[0,.36,.84],[.5,.21,.58,1],[1,.34,.76],[2,.37,.8],[2.5,.22,.6,1],[3,.3,.69]],
    [[0,.34,.79],[1,.33,.73],[1.5,.23,.62,1],[2,.38,.79],[3,.29,.73]],
    [[0,.38,.84],[.5,.23,.55,2],[1,.32,.76],[2,.37,.8],[2.5,.22,.56,2],[3,.3,.72]],
    [[0,.35,.79],[1,.31,.73],[1.5,.24,.6,1],[2,.38,.8],[3,.28,.69]],
    [[.5,.38,.65],[2.5,.36,.68]],[[.5,.36,.65],[2,.34,.72],[3,.22,.79,1]],
    [[0,.36,.84],[.5,.21,.57,1],[1,.34,.76],[2,.37,.8],[2.5,.22,.6,1],[3,.3,.69]],
    [[0,.33,.81],[.5,.22,.58,2],[1,.3,.72],[1.5,.22,.61,2],[2,.4,.89]],
  ],
  bass:[[...boogie.slice(0,6),[6,12,.41,.83],boogie[7]],boogie,boogie,boogie,pedal,[[0,0,1.7,.83],[4,0,.82,.79],[6,0,.34,.88]],boogie,boogie.slice(0,5)],
  kicks:[[0,4],[0,3,4],[0,4],[0,3,4],[0,4],[0,3,4],[0,4],[0,3,4]],
  snares:[[2,6],[2,6],[2,6],[2,6],[2,6],[2,6],[2,6],[2,4]],
  hats:[eighths,eighths,eighths,eighths,[0,2,4,6],eighths,eighths,[0,1,2,3,4]],
  score:sharedMelody,
})
const punkDownstrokes = [[0,.34,.93],[.5,.27,.72],[1,.31,.85],[1.5,.24,.68],
  [2,.35,.9],[2.5,.26,.7],[3,.32,.84],[3.5,.25,.72]]
const punkRoots = eighths.map(pulse => [pulse,0,pulse % 2 ? .29 : .39,pulse % 2 ? .74 : .9])
const punk = study({...base,
  id:'punk-rock-1970s',title:'70年代パンクロック',bpm:174,
  chords:'C G F C Am C Dsus4 Bb'.split(' '),backingTechnique:'power-chord',
  chordChanges:[{bar:7,beat:2,symbol:'G'}],
  voices:voices('lead-reed','recorded-strums','big-little',rock),
  improv:{scale:'c-major',count:3,timing:'straight'},
  motifs:[motif('同音から裏へ',[1.5,.5,.5,.5,.5,.5]),motif('着地をまたぐ',[.5,2,-.5])],
  backing:[punkDownstrokes,punkDownstrokes,[...punkDownstrokes.slice(0,7),[3.5,.15,.78]],
    punkDownstrokes.slice(0,6),punkDownstrokes,punkDownstrokes,punkDownstrokes,punkDownstrokes],
  bass:[punkRoots,punkRoots,punkRoots,punkRoots.slice(0,6),punkRoots,punkRoots,punkRoots,[[0,0,.65,.91],[2,0,.36,.81],[3,7,.23,.7],[4,0,.75,.93],[6,0,.37,.82],[7,7,.26,.69]]],
  kicks:[[0,4,5],[0,3,4],[0,4,5],[0,2,4],[0,3,4],[0,4,7],[0,3,4],[0,4,5]],
  snares:[[2,6],[2,6],[2,6],[2],[2,6],[2,6],[2,6],[2,6]],
  hats:[eighths,eighths,eighths,eighths.slice(0,6),eighths,eighths,eighths,eighths],
  score:sharedMelody,
})
// Pitches are root-relative for both the bass and the movable fifth above it.
const heavyRiff = [[0,0,.72],[2.5,7,.22],[3,2,.31],[4,5,.26],[5,2,.37],[6,7,.64]]
/** @param {number[][]} line */
const fifthRiff = line => line.map(([pulse,interval,gate]) => [pulse/2,gate*.83,.82,0,interval])
const heavyThird = [[0,0,.72],[2.5,7,.22],[3,0,.31],[4,5,.26],[5,5,1.23]]
const heavy = study({...base,
  id:'hard-rock-early-metal',title:'英国ハードロック・初期ヘヴィメタル',bpm:102,
  chords:'C G Dm Ab Am C Dm Bb'.split(' '),backingTechnique:'power-chord',
  chordChanges:[{bar:7,beat:2,symbol:'G'}],
  voices:voices('organ','black','big-little','red-zeppelin'),
  improv:{scale:'a-minor',count:4,timing:'anticipate'},
  motifs:[motif('五度が折り返す',[.75,-.5,.25,.5,.5,.5,1]),motif('歌だけで入る',[1.5,-.5,.5,1])],
  backing:[fifthRiff(heavyRiff),[[1.5,.38,.84],[2.5,.27,.72,0,3],[3,.68,.84,0,5]],
    fifthRiff(heavyThird),[[1.5,.4,.81],[2.75,.23,.77,0,2],[3.25,.52,.88]],
    [[0,1.05,.86],[2.5,.76,.77]],[[.75,.58,.74],[2,.76,.81],[3.5,.25,.72]],
    fifthRiff(heavyThird),[[0,.8,.86],[1.75,.32,.77],[2.5,1.04,.88]]],
  bass:[heavyRiff,[[3,0,.48],[5,3,.34],[6,5,.79]],heavyThird,[[3,0,.55],[5.5,2,.29],[6.5,0,.61]],
    [[0,0,1.35],[5,7,.89]],[[1.5,0,.69],[4,0,.93],[7,7,.35]],heavyThird,[[0,0,1.03],[3.5,7,.39],[5,0,1.23]]],
  kicks:[[0,3,4],[3,6],[0,3,5],[3,6.5],[0,5],[1.5,4,7],[0,3,4],[0,5]],
  snares:[[2,6]],hats:[[0,2,4,6],[2,4,6],[0,2,4,6],[2,4,6],[0,2,4,6,7],[0,2,4,6],[0,2,4,6],[0,2,4,6]],
  openHats:[[],[],[],[],[0],[],[],[6]],
  score:sharedMelody,
})
const southern = study({...base,
  id:'southern-rock-1970s',title:'サザンロック',bpm:108,chords:'C7 C7 F6 F7 C6 Am7 Dm7 G7'.split(' '),
  chordChanges:[{bar:0,beat:2,symbol:'Csus2'}],
  voices:voices('lead-bowed','black','big-little',rock),
  improv:{scale:'c-major',count:5,timing:'offbeat'},
  motifs:[motif('三連の最後から',[-2/3,1/3,1,1]),motif('相棒へ渡す',[1.5,-.5,2/3,1/3,1])],
  backing:[
    [[0,.57,.75,0],[2,.41,.73,2],[2+2/3,.24,.63,1],[3+2/3,.21,.58,0]],
    [[0,1.63,.69,1],[2,1.59,.67,2]],[[0,1.48,.72,1],[2,.62,.67,2],[3+2/3,.21,.60,1]],
    [[0,.54,.77,0],[1+2/3,.24,.66,2],[2,.59,.73,1],[3+2/3,.22,.62,2]],
    [[0,1.35,.60],[2,.66,.66,1],[3+2/3,.20,.55,0]],[[0,1.4,.65],[2,.67,.65,2],[3+2/3,.21,.58,1]],
    [[0,1.62,.71,2],[2+2/3,.24,.68,0],[3,.40,.73,1]],[[0,.63,.74,1],[1+2/3,.23,.58,2],[2,.62,.72,0],[3,.49,.66,1]],
  ],
  bass:[
    [[0,0,.84],[2,7,.65],[4,0,.85],[6,7,.53],[7+1/3,10,.23]],
    [[0,0,.9],[2,7,.76],[4,9,.71],[6,7,.52],[7+1/3,5,.23]],
    [[0,0,.83],[2,7,.72],[4,0,.82],[6,7,.69]],[[0,0,.88],[2,7,.66],[4,9,.72],[6,7,.48],[7+1/3,5,.23]],
    [[0,0,.90],[2,7,.75],[4,0,.83],[6,7,.56]],[[0,0,.84],[2,7,.72],[4,9,.79],[6,7,.48],[7+1/3,10,.25]],
    [[0,0,.87],[2,7,.77],[4,10,.72],[6,7,.51]],[[0,0,.86],[2,7,.78],[4,10,.67],[6,7,.54],[7+1/3,5,.25]],
  ],
  kicks:[[0,4],[0,4,7+1/3]],snares:[[2,6]],hats:[[0,4/3,2,2+4/3,4,4+4/3,6,6+4/3]],openHats:[[],[6]],
  score:sharedMelody,
})
const motorScore = study({...base,
  id:'krautrock-1970s',title:'クラウトロック・西ドイツの実験ロック',bpm:124,
  chords:'C Csus2 Fmaj7/C C Am7 Fmaj7/C Gsus4 G'.split(' '),
  chordChanges:[{bar:0,beat:2,symbol:'Csus2'}],
  voices:voices('lead-glass','pulse-stack','electric','acoustic'),
  improv:{scale:'c-major',count:3,timing:'straight'},
  motifs:[motif('一歩を二つに',[.5,.5,.5,.5]),motif('遠くの反射',[-2.5,1.5])],
  backing:[
    [[0,1.72,.46,2],[2,1.65,.47,2]],[[0,3.76,.47,0]],
    [[0,2.71,.48,1],[3,.76,.45,2]],[[0,3.74,.48,2]],
    [[0,1.68,.5,0],[2.5,1.22,.45,2]],[[0,1.29,.5,1],[1.5,2.14,.44,2]],
    [[0,2.68,.49,1],[3,.77,.45,2]],[[0,3.75,.48,1]],
  ],
  bass:[eighths.map(pulse=>[pulse,0,pulse%2 ? .31 : .41,pulse%2 ? .58 : .77])],
  kicks:[four],hats:[eighths],snares:[[2,6]],
  score:sharedMelody,
})
// The guitar gives each sustained electronic pitch a picked front edge.
const motor = {...motorScore, pattern:{...motorScore.pattern,
  guitar:{voice:'green', release:.09, byBar:motorScore.pattern.backingByBar.map(bar =>
    bar.map(([beat,,level,tone]) => [beat,.24,level,tone]))},
}}

// Open fifths ring over the vocal pickup. The short upbeat triggers the muted stroke.
const ringingStrum = [[0,.82,.82],[1,.36,.68],[1.5,.17,.55],[2,.79,.78],[3,.38,.65],[3.5,.2,.54]]
const powerRoot = [[0,0,.78,.81],[2,0,.31,.71],[3,0,.25,.57],[4,0,.82,.78],[6,0,.35,.68],[7,0,.28,.54]]
const power = study({...base,
  id:'power-pop-1970s',title:'パワーポップ',bpm:142,
  chords:'Am G F C C Am Gsus4 Fadd9'.split(' '),backingTechnique:'power-chord',
  chordChanges:[{bar:0,beat:2,symbol:'Csus2'},{bar:7,beat:2,symbol:'G'}],
  voices:voices('lead-round','recorded-strums','big-little',rock),improv:{scale:'c-major',count:5,timing:'anticipate'},
  motifs:[motif('題名を刻む',[1.5,.5,.5,.5,1]),motif('最後の裏から',[3,-.5,.5])],
  backing:[ringingStrum,strum,ringingStrum,ringingStrum.slice(0,4),
    ringingStrum,[[0,.77,.78],[1,.31,.65],[1.5,.2,.55],[2,1.12,.81],[3.5,.3,.58]],
    [[0,.77,.81],[1,.32,.68],[1.5,.31,.53],[2,1.33,.78],[3.5,.26,.56]],
    [[0,1.2,.8],[1.5,.28,.6],[2,.9,.77],[3,.34,.65],[3.5,.27,.55]]],
  bass:[powerRoot,[[0,0,.88,.79],[2,0,.66,.68],[4,7,.8,.79],[6,0,.63,.66]],
    powerRoot,[[0,0,.79,.8],[2,0,.59,.7],[4,0,.79,.77],[6,7,.59,.61]],
    powerRoot,powerRoot,powerRoot,powerRoot],kicks:[[0,3,4],[0,4,7],[0,3,4],[0,4]],
  openHats:[[],[7],[],[],[],[7],[],[]],
  score:sharedMelody,
})
const angularBass = [[0,0,.69,.86],[2,12,.21,.75],[2.5,15,.16,.62],[4,7,.63,.79],[6,12,.28,.72]]
const angular = study({...base,
  id:'post-punk-new-wave-1970s',title:'ポストパンク／ニューウェーブの初期',bpm:148,
  chords:'Em7 Em7 Dm7 Dm7 Am7 Am7 Dsus4 Gsus2'.split(' '),
  chordChanges:[{bar:0,beat:2,symbol:'Dsus2'},{bar:7,beat:2,symbol:'G'}],
  voices:voices('lead-pulse','green','big-little',rock),improv:{scale:'a-minor',count:4,timing:'offbeat'},
  motifs:[motif('裏の刃',[-1.5,.25,-1.75,.5]),motif('頭から伸ばす',[2.75,-1.25])],
  backing:[[[1.5,.12,.76,0],[3.5,.14,.67,1]],[[1.5,.13,.71],[3.5,.11,.76]],
    [[1.5,.12,.76],[3.5,.14,.67]],[[1.5,.13,.71],[3.5,.11,.76]],
    [[1.5,.12,.76],[3.5,.14,.67]],[[1.5,.13,.71],[3.5,.11,.76]],
    [[1.5,.12,.76],[3.5,.14,.67]],[[1.5,.13,.71],[3.5,.11,.76]]],
  bass:[angularBass,[[0,0,.69,.86],[2,12,.22,.74],[2.5,7,.17,.6],[4,15,.65,.76],[6,0,.32,.75]],
    angularBass,angularBass,angularBass,angularBass,
    [[0,0,.69,.85],[2,12,.21,.74],[2.5,7,.17,.63],[4,7,.64,.79],[6,12,.3,.72]],
    [[0,0,.69,.86],[2,12,.21,.75],[2.5,14,.16,.62],[4,7,.61,.78],[6,4,.31,.73]]],
  kicks:[[0,4.5],[0,4,5]],hats:[eighths,[0,2,3,4,5,6]],snares:[[2,6]],
  score:sharedMelody,
})
const pickedStrings = [[0,.77,.66,0],[.5,.49,.5,1],[1,.77,.61,2],[1.5,.37,.43,1],[2,.75,.62,0],[2.5,.65,.53,2],[3,.49,.55,1],[3.5,.4,.48,2]]
const heldStrings = [[0,1.25,.64],[1.5,.49,.45,2],[2,.79,.58,0],[2.5,.63,.47,1],[3,.82,.6,2]]
const coast = study({...base,
  id:'west-coast-soft-rock-1970s',title:'ウエストコースト・ロックとソフトロック',bpm:96,
  chords:'C Em7 Fadd9 Dm7 Am7 Fmaj7/A Dm7 Gsus4'.split(' '),
  chordChanges:[{bar:0,beat:2,symbol:'Dm7'},{bar:7,beat:2,symbol:'G'}],
  voices:voices('lead-round','acoustic-guitar','big-little',rock),improv:{scale:'c-major',count:4,timing:'straight'},
  motifs:[motif('語尾を次の小節へ',[1.5,.5,.5,.5,.5,.5]),motif('息継ぎで弦が返す',[-.5,.5,1,-2])],
  backing:[pickedStrings,pickedStrings.slice(0,7),pickedStrings,pickedStrings.slice(0,5),
    heldStrings,pickedStrings.slice(0,7),heldStrings,[[0,1.28,.61],[1.5,.35,.46,1],[2,.89,.59],[3,.63,.46,1]]],
  bass:[[[0,0,1.7,.75],[4,0,1.19,.65],[7,0,.35,.52]],[[0,0,1.81,.72],[4,7,1.22,.6]],
    [[0,0,1.82,.73],[4,7,1.1,.62]],[[0,0,1.82,.73],[4,7,1.18,.6]],
    [[0,0,1.77,.76],[4,7,1.1,.61]],[[0,0,1.78,.72],[4,3,1.1,.59]],
    [[0,0,1.72,.73],[4,7,1.12,.59]],[[0,0,1.78,.74],[4,0,1.29,.62],[7,7,.35,.53]]],
  kicks:[[0,4]],hats:[[0,2,3,4,6,7],[0,2,4,5,6]],snares:[[2,6]],
  score:sharedMelody,
})
const psychScore = study({...base,
  id:'psychedelic-rock-1960s',title:'60年代サイケデリック・ロック',bpm:98,
  chords:'Dsus2 Dsus4 Dm7 Am7/D Dsus2 Dm7 Gsus4 Dsus4'.split(' '),
  voices:voices('lead-bowed','green','big-little','acoustic'),
  improv:{scale:'d-minor',count:3,timing:'offbeat'},
  motifs:[motif('膨らむ同音',[-.5,.5,2,-1]),motif('短音のこだま',[-.5,.25,-.25,.25,-.75,.5,-1.5])],
  backing:[
    [[0,.64,.44,2],[1,.17,.57,1],[1.5,.15,.37,1],[2,.18,.61,0],[3,.52,.48,1]],
    [[0,.65,.50,0],[2.5,.23,.53,1],[3,.17,.36,1],[3.5,.18,.48,1]],
    [[0,.18,.53,0],[.5,.16,.38,0],[1,.18,.58,2],[3.5,.33,.44,1]],
    [[0,1.27,.46,4],[2.5,.17,.49,0],[3,.14,.35,0],[3.5,.18,.43,0]],
    [[0,2.65,.55,0],[3,.41,.51,1]],
    [[0,.67,.43,1],[1.5,.18,.50,2],[2,.15,.38,1],[2.5,.17,.52,2]],
    [[0,.23,.45,1],[.5,.17,.40,0],[1,.18,.33,1]],
    [[0,1.32,.46,0],[2,.19,.48,1],[2.5,.13,.33,1],[3,.56,.40,2]],
  ],
  bass:[[[0,0,2.56,.77],[6,0,.36,.59],[7,12,.39,.62]],[[0,0,2.89,.75],[7,0,.38,.6]]],
  kicks:[[0,4.5],[0,3,4]],hats:[[0,2,3,4,6],[0,2,4,5,6,7]],
  score:sharedMelody,
})

// The fifth bar trades the short front-of-mix pick for a held middle voice.
const psych = {...psychScore, pattern:{...psychScore.pattern,
  stringsByBar:[[],[],[],[],[[.25,2.35,.46,0]],[],[],[]],
}}

export const styles = [acid,funk,prog,glam,punk,heavy,southern,motor,power,angular,coast,psych]
